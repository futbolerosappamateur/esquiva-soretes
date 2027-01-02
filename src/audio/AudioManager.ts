import { settings } from '../core/settings';
import { trackFor, type MusicKey } from './catalog';
import { Sequencer } from './music';
import { SFX, type SfxName } from './sfx';
import { createNoiseBuffer, createRainBuffer, type SynthContext } from './synth';

const MUSIC_LEVEL = 0.55;
const RAIN_LEVEL = 0.045;

/**
 * Sistema de audio modular.
 * - El AudioContext se crea/reanuda recién con el primer gesto del usuario
 *   (respeta las políticas de reproducción automática de los navegadores).
 * - Si se pide música antes de ese gesto, queda pendiente y arranca después.
 * - Se suspende cuando la pestaña queda oculta.
 */
class AudioManager {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private sequencer: Sequencer | null = null;
  private currentTrack: MusicKey | null = null;
  private desiredTrack: MusicKey | null = null;
  /** Desde qué segundo arranca el próximo tema que se ponga. */
  private startAt = 0;
  private ducked = false;
  /** La lluvia de fondo: si tiene que sonar y, si está sonando, sus nodos. */
  private raining = false;
  private rain: { source: AudioBufferSourceNode; gain: GainNode } | null = null;
  private initialized = false;
  private readonly lastPlayed = new Map<SfxName, number>();

  init(): void {
    if (this.initialized) return;
    this.initialized = true;
    const unlock = () => this.ensureContext();
    for (const ev of ['pointerdown', 'pointerup', 'touchend', 'keydown', 'click']) {
      window.addEventListener(ev, unlock, { capture: true, passive: true });
    }
    document.addEventListener('visibilitychange', () => {
      if (!this.ctx) return;
      if (document.hidden) void this.ctx.suspend().catch(() => undefined);
      else void this.ctx.resume().catch(() => undefined);
    });
    settings.onChange(() => this.applySettings());
  }

  get isUnlocked(): boolean {
    return this.ctx?.state === 'running';
  }

  private ensureContext(): void {
    if (!this.ctx) {
      const Ctor: typeof AudioContext | undefined =
        window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      try {
        this.ctx = new Ctor();
      } catch {
        return;
      }
      this.master = this.ctx.createGain();
      this.musicBus = this.ctx.createGain();
      this.sfxBus = this.ctx.createGain();
      this.musicBus.connect(this.master);
      this.sfxBus.connect(this.master);
      this.master.connect(this.ctx.destination);
      this.noiseBuffer = createNoiseBuffer(this.ctx);
      this.applySettings();
    }
    if (this.ctx.state !== 'running' && !document.hidden) {
      void this.ctx
        .resume()
        .then(() => this.syncMusic())
        .catch(() => undefined);
    } else {
      this.syncMusic();
    }
  }

  private applySettings(): void {
    if (!this.ctx || !this.master || !this.musicBus || !this.sfxBus) return;
    const s = settings.get();
    const t = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(s.volume, t, 0.02);
    const musicLevel = s.music ? MUSIC_LEVEL * (this.ducked ? 0.35 : 1) : 0;
    this.musicBus.gain.setTargetAtTime(musicLevel, t, 0.05);
    this.sfxBus.gain.setTargetAtTime(s.sfx ? 1 : 0, t, 0.02);
    this.rain?.gain.gain.setTargetAtTime(this.ducked ? 0 : RAIN_LEVEL, t, 0.1);
    this.syncMusic();
  }

  /** Reproduce un efecto. `param` permite variar el sonido (por ejemplo, la racha). */
  play(name: SfxName, param = 0): void {
    if (!this.ctx || !this.sfxBus || !this.noiseBuffer || this.ctx.state !== 'running') return;
    if (!settings.get().sfx) return;
    // Evita amontonar el mismo sonido en el mismo instante.
    const now = this.ctx.currentTime;
    const last = this.lastPlayed.get(name) ?? -1;
    if (now - last < 0.03) return;
    this.lastPlayed.set(name, now);
    const s: SynthContext = { ctx: this.ctx, out: this.sfxBus, noise: this.noiseBuffer, now: now + 0.005 };
    try {
      SFX[name](s, param);
    } catch {
      // Un efecto fallido nunca debe interrumpir el juego.
    }
  }

  /** 'menu', 'game', 'barrio:san-telmo'… (ver audio/catalog.ts). Si ya suena ese, sigue sin cortarse. */
  playMusic(track: MusicKey): void {
    this.desiredTrack = track;
    this.startAt = 0;
    this.syncMusic();
  }

  /** Pone un tema desde un segundo dado, aunque ya esté sonando (los niveles que se juegan al ritmo). */
  playSong(track: MusicKey, at: number): void {
    this.desiredTrack = track;
    this.startAt = at;
    this.currentTrack = null;
    this.syncMusic();
  }

  /** El segundo del tema que se está oyendo (null: no suena nada). */
  get songTime(): number | null {
    return this.sequencer && this.ctx?.state === 'running' ? this.sequencer.time : null;
  }

  stopMusic(): void {
    this.desiredTrack = null;
    this.syncMusic();
  }

  /** Qué tema suena y por qué paso va (null si no suena nada): para la prueba de música. */
  get nowPlaying(): { key: MusicKey; step: number } | null {
    return this.currentTrack && this.sequencer ? { key: this.currentTrack, step: this.sequencer.position } : null;
  }

  /** Baja la música (por ejemplo, durante la pausa). */
  setDucked(ducked: boolean): void {
    this.ducked = ducked;
    this.applySettings();
  }

  /** La lluvia de fondo de un nivel: suena bajito, sin cortarse, hasta que se la apaga (en la pausa calla). */
  setRain(on: boolean): void {
    this.raining = on;
    this.syncRain();
  }

  private syncRain(): void {
    if (!this.ctx || !this.sfxBus) return;
    const t = this.ctx.currentTime;
    if (this.raining && !this.rain && this.ctx.state === 'running') {
      const gain = this.ctx.createGain();
      gain.gain.value = 0;
      gain.gain.setTargetAtTime(this.ducked ? 0 : RAIN_LEVEL, t, 0.5);
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 3400;
      const source = this.ctx.createBufferSource();
      source.buffer = createRainBuffer(this.ctx);
      source.loop = true;
      source.connect(filter).connect(gain).connect(this.sfxBus);
      source.start();
      this.rain = { source, gain };
    } else if (!this.raining && this.rain) {
      this.rain.gain.gain.setTargetAtTime(0, t, 0.15);
      this.rain.source.stop(t + 1);
      this.rain = null;
    }
  }

  private syncMusic(): void {
    this.syncRain();
    const wanted = settings.get().music ? this.desiredTrack : null;
    if (!this.ctx || !this.musicBus || !this.noiseBuffer || this.ctx.state !== 'running') return;
    if (wanted === this.currentTrack && (wanted === null || this.sequencer)) return;
    this.sequencer?.dispose();
    this.sequencer = null;
    this.currentTrack = wanted;
    if (wanted) {
      this.sequencer = new Sequencer(this.ctx, this.musicBus, this.noiseBuffer, trackFor(wanted));
      this.sequencer.start(this.startAt);
    }
  }
}

export const audio = new AudioManager();
