import Phaser from 'phaser';
import { audio } from '../audio/AudioManager';
import { GAME_WIDTH, LAYOUT, SCENES } from '../config/constants';
import { UI_COLORS } from '../config/palette';
import { TEXTS2 } from '../config/texts';
import { formatTime } from '../core/LevelClock';
import type { GameMode } from '../core/leaderboard';
import { formatThousands } from '../core/math';
import { barrioProgressPercent, barrioStars, isLevelUnlocked, isTimeTrialUnlocked, levelProgress } from '../core/progress';
import { recordsRepo } from '../core/recordsRepository';
import { saveStore } from '../core/save';
import { getBarrio, type BarrioDef } from '../data/campaign';
import { getEnvironment } from '../data/environments';
import { HOUSE_HEIGHT, HOUSES, houseSetFor } from '../data/houses';
import { addIcon, addPanelImage } from '../graphics/textures/uiTextures';
import { ICON_FRAMES, TEX } from '../graphics/keys';
import { fitToTexture } from '../graphics/renderScale';
import { isTouchPrimary } from '../input/device';
import { Button } from '../ui/Button';
import { showSlowLoading } from '../ui/slowLoading';
import { addText } from '../ui/text';
import { applyArt, queueArt } from '../assets/AssetLoader';
import { especialProgress, isEspecialUnlocked } from '../core/especiales';
import { especialesOf, type EspecialDef } from '../data/especiales';
import { debugFlags } from '../debug/DebugOverlay';
import { GROUND_PERIOD } from '../world/ground/groundMath';
import { addHouse, queueHouses } from '../world/houses/houseArt';
import { CITY_PERIOD, CITY_TOP } from '../world/sky/skyMath';
import { uniqueKeyEvents } from '../input/keyEvents';

const CARD_W = 140;
const CARD_H = 96;
const CARD_Y = 172;
/** El renglón del progreso: entre la postal y la flecha que marca la tarjeta elegida. */
const INFO_Y = 97;
const BUTTONS_Y = 240;
/** Cuánto se achica la cuadra de la postal (así la vereda y la ciudad se repiten cada un número entero de unidades). */
const MINI = 27 / 64;
/** Los niveles especiales van al lado de la postal, que se corre. Si son varios, se reparten el lugar. */
const ESPECIAL = { x: 405, y: 58, w: 124, h: 72, gap: 4, postcardX: 172 };

interface EspecialCard {
  def: EspecialDef;
  container: Phaser.GameObjects.Container;
  frame: Phaser.GameObjects.Image;
  unlocked: boolean;
  /** Dónde lo señala la flecha. */
  edge: number;
}

interface Card {
  container: Phaser.GameObjects.Container;
  frame: Phaser.GameObjects.Image;
  unlocked: boolean;
  completed: boolean;
  levelId: string;
  recordText?: Phaser.GameObjects.BitmapText;
  timeText?: Phaser.GameObjects.BitmapText;
}

export interface BarrioSceneData {
  barrioId?: string;
  focus?: number;
  mode?: GameMode;
  /** Volver con ese nivel especial elegido. */
  especial?: string;
}

/**
 * Pantalla de un barrio: sus tres niveles, estrellas, récords y progreso.
 * Desde acá se elige la modalidad (NORMAL o CONTRARRELOJ, ésta sólo en
 * niveles ya completados) y se abre el ranking del nivel.
 */
export class BarrioScene extends Phaser.Scene {
  private barrio!: BarrioDef;
  private cards: Card[] = [];
  private focus = 0;
  private requestedFocus: number | null = null;
  private mode: GameMode = 'normal';
  private cursor!: Phaser.GameObjects.Image;
  private modeBtn!: Button;
  private rankBtn!: Button;
  private toast?: Phaser.GameObjects.BitmapText;
  /** Los niveles especiales del barrio, si tiene. */
  private especiales: readonly EspecialDef[] = [];
  private especialCards: EspecialCard[] = [];
  /** Cuál está elegido (-1: ninguno, se está en los niveles comunes). */
  private especialFocus = -1;

  constructor() {
    super(SCENES.BARRIO);
  }

  init(data: BarrioSceneData): void {
    this.barrio = getBarrio(data?.barrioId ?? 'san-telmo') ?? getBarrio('san-telmo')!;
    this.cards = [];
    this.mode = data?.mode ?? 'normal';
    this.requestedFocus = typeof data?.focus === 'number' ? data.focus : null;
    this.toast = undefined;
    this.especiales = especialesOf(this.barrio.id);
    this.especialCards = [];
    this.especialFocus = this.especiales.findIndex((e) => e.id === data?.especial);
  }

  preload(): void {
    queueHouses(this, houseSetFor(this.barrio.theme).postcard, false);
    if (this.especiales.length) queueArt(this, 'especiales');
    showSlowLoading(this);
  }

  create(): void {
    const cx = GAME_WIDTH / 2;
    const save = saveStore.get();
    this.cameras.main.setBackgroundColor('#1d1424');
    if (this.especiales.length) applyArt(this, 'especiales');
    this.drawPostcard();
    this.especiales.forEach((def, i) => this.buildEspecial(def, i));

    addText(this, this.especiales.length ? ESPECIAL.postcardX : cx, 6, this.barrio.name, { scale: 2, color: UI_COLORS.yellow, origin: [0.5, 0] });
    const { stars, max } = barrioStars(save, this.barrio);
    // El progreso y, si el recorrido es provisional, el aviso: en un solo renglón (dos no entran sin pisar las tarjetas), cada parte con su color.
    const provisional = this.barrio.provisional === true;
    const progress = addText(this, 0, INFO_Y, `${TEXTS2.barrio.progress} ${barrioProgressPercent(save, this.barrio)}% · ${TEXTS2.results.stars} ${stars}/${max}${provisional ? ' ·' : ''}`, { color: UI_COLORS.cream });
    const note = provisional ? addText(this, 0, INFO_Y, TEXTS2.map.provisional, { color: UI_COLORS.orange }) : null;
    const gap = note ? 4 : 0;
    progress.setX(Math.round(cx - (progress.width + gap + (note?.width ?? 0)) / 2));
    note?.setX(Math.round(progress.x + progress.width + gap));

    // Primer nivel sin completar (o el último) queda enfocado.
    let first = this.barrio.levels.findIndex((l, i) => isLevelUnlocked(save, { barrioId: this.barrio.id, levelIndex: i }) && !levelProgress(save, l.id).completed);
    if (first < 0) first = 0;
    if (this.requestedFocus !== null && this.requestedFocus < this.barrio.levels.length) first = this.requestedFocus;
    this.barrio.levels.forEach((_, i) => this.buildCard(i));
    this.cursor = addIcon(this, 0, 0, ICON_FRAMES.arrowDown).setDepth(10);

    const t = TEXTS2.barrio;
    new Button(this, cx - 150, BUTTONS_Y, t.back, { width: 136, height: 17, depth: 5, onClick: () => this.toMap() });
    this.modeBtn = new Button(this, cx, BUTTONS_Y, '', { width: 150, height: 17, depth: 5, onClick: () => this.toggleMode() });
    this.rankBtn = new Button(this, cx + 150, BUTTONS_Y, `${TEXTS2.ranking.open} (R)`, { width: 136, height: 17, depth: 5, onClick: () => this.openRanking() });
    if (!isTouchPrimary()) addText(this, cx, 254, (this.especiales.length ? TEXTS2.especial.hint : '') + t.keysHint, { outline: false, color: 0x8a7f96, origin: [0.5, 0] });
    const back = this.especialFocus;
    this.setFocus(first, false);
    if (back >= 0) this.focusEspecial(back, false);

    this.input.keyboard?.on('keydown', uniqueKeyEvents((e: KeyboardEvent) => {
      const up = e.code === 'ArrowUp' || e.code === 'KeyW';
      const down = e.code === 'ArrowDown' || e.code === 'KeyS';
      if (this.especialFocus >= 0) {
        const side = e.code === 'ArrowLeft' || e.code === 'KeyA' ? -1 : e.code === 'ArrowRight' || e.code === 'KeyD' ? 1 : 0;
        // Con más de uno, los costados pasan de uno al otro.
        if (side && this.especialCards[this.especialFocus + side]) return this.focusEspecial(this.especialFocus + side, true);
        if (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space') return this.openEspecial();
        if (up) return;
        if (down) return this.setFocus(this.focus, true);
      } else if (up && this.especiales.length) return this.focusEspecial(0, true);
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.setFocus(this.focus - 1, true);
      else if (e.code === 'ArrowRight' || e.code === 'KeyD') this.setFocus(this.focus + 1, true);
      else if (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space') this.choose(this.focus);
      else if (e.code === 'KeyM' || up || down) this.toggleMode();
      else if (e.code === 'KeyR') this.openRanking();
      else if (e.code === 'Escape' || e.code === 'Backspace') this.toMap();
    }));
    audio.playMusic('menu');
    this.cameras.main.fadeIn(220, 18, 12, 24);
  }

  /** La postal: una cuadra del barrio en miniatura, de día. */
  private drawPostcard(): void {
    const w = 300;
    const h = 62;
    const middle = this.especiales.length ? ESPECIAL.postcardX : GAME_WIDTH / 2;
    const left = middle - w / 2;
    const top = 58 - h / 2;
    addPanelImage(this, middle, 58, w + 10, h + 10).setDepth(-1);
    this.add.rectangle(middle, 58, w, h, 0x8fd0f2);
    /**
     * Un dibujo en (x, y) de la postal, achicado y recortado a su ventana. Va en
     * unidades enteras: la cámara las redondea, y quedaría una rayita entre dos.
     * Devuelve dónde termina.
     */
    const put = (img: Phaser.GameObjects.Image, atX: number, atY: number, k = MINI): number => {
      const x = Math.round(atX);
      const y = Math.round(atY);
      img.setOrigin(0).setPosition(left + x, top + y).setScale(img.scaleX * k, img.scaleY * k);
      // El recorte va en píxeles del dibujo.
      const cut = (at: number, size: number, max: number, s: number): [number, number] => {
        const from = Math.max(0, -at);
        return [from / s, Math.max(0, Math.min(size, max - at) - from) / s];
      };
      const [cx, cw] = cut(x, img.displayWidth, w, img.scaleX);
      const [cy, ch] = cut(y, img.displayHeight, h, img.scaleY);
      img.setCrop(cx, cy, cw, ch);
      return x + img.displayWidth;
    };
    const art = (key: string, frame?: string) => fitToTexture(this.add.image(0, 0, key, frame));
    /** Repite un dibujo de punta a punta. */
    const row = (key: string, y: number, period: number, from = 0) => {
      for (let x = from; x < w; x += period * MINI) put(art(key), x, y);
    };
    /** Donde las casas apoyan en la vereda. */
    const base = h - 9;
    if ([TEX.claySky('day'), TEX.clayCity, TEX.claySkyThings].every((k) => this.textures.exists(k))) {
      put(art(TEX.claySky('day')), -70, -8, 1);
      put(art(TEX.claySkyThings, 'nube-3'), 206, 1, 0.7);
      row(TEX.clayCity, base - (LAYOUT.facadeBaseY - CITY_TOP) * MINI, CITY_PERIOD, -40);
    } else put(art(TEX.skyline), -40, h - 100, 1);
    // La vereda empieza apenas por debajo de las casas.
    if (this.textures.exists(TEX.claySidewalk)) row(TEX.claySidewalk, base - 1, GROUND_PERIOD);
    else row(TEX.sidewalk, base - 1, 64);
    const ids = houseSetFor(this.barrio.theme).postcard;
    // Cada casa se monta 1 unidad sobre la anterior. Van centradas: las de las puntas quedan cortadas por el marco.
    let x = (w + ids.length - 1 - ids.reduce((sum, id) => sum + HOUSES[id].w, 0) * MINI) / 2;
    for (const id of ids) x = put(addHouse(this, id, false, 0, 0), x, base - HOUSE_HEIGHT * MINI) - 1;
  }

  /** La tarjeta del nivel especial: cerrada hasta completar el barrio. */
  private buildEspecial(def: EspecialDef, i: number): void {
    const { y, h, gap } = ESPECIAL;
    const n = this.especiales.length;
    const w = (ESPECIAL.w - gap * (n - 1)) / n;
    const x = ESPECIAL.x - ESPECIAL.w / 2 + w / 2 + i * (w + gap);
    const small = n > 1;
    const save = saveStore.get();
    const unlocked = isEspecialUnlocked(save, def.id) || debugFlags.unlockAll;
    const mine = especialProgress(save, def.id);
    const frame = addPanelImage(this, 0, 0, w, h);
    const parts: Phaser.GameObjects.GameObject[] = [frame];
    if (this.textures.exists(TEX.especiales)) {
      const img = fitToTexture(this.add.image(small ? 0 : -24, small ? -7 : 7, TEX.especiales, def.art));
      parts.push(img.setScale(img.scaleX * (small ? Math.min(44 / img.displayHeight, (w - 8) / img.displayWidth) : 54 / img.displayHeight)));
      if (!unlocked) img.setTintFill(0x4a3657);
    }
    if (!small) parts.push(addText(this, 0, -h / 2 + 6, TEXTS2.especial.title, { color: unlocked ? UI_COLORS.orange : UI_COLORS.gray, origin: [0.5, 0] }));
    if (unlocked) for (let s = 0; s < 3; s++) {
      const star = addIcon(this, small ? (s - 1) * Math.min(16, (w - 6) / 3) : 34, small ? 25 : -8 + s * 16, s < mine.stars ? ICON_FRAMES.star : ICON_FRAMES.starEmpty);
      parts.push(star.setScale(star.scaleX * (n > 2 ? 0.7 : 1)));
    } else parts.push(small ? addIcon(this, 0, 24, ICON_FRAMES.lock) : addIcon(this, 34, 6, ICON_FRAMES.lock, 2));
    const container = this.add.container(x, y, parts);
    // Recién abierto y sin jugar, llama la atención.
    if (unlocked && mine.plays === 0) this.tweens.add({ targets: container, scale: 1.04, duration: 420, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    frame.setInteractive({ useHandCursor: true });
    frame.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OVER, () => this.focusEspecial(i, true));
    frame.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, () => {
      this.focusEspecial(i, false);
      this.openEspecial();
    });
    this.especialCards.push({ def, container, frame, unlocked, edge: x - w / 2 });
  }

  /** La flecha que marca lo elegido, moviéndose hacia donde apunta. */
  private pointAt(x: number, y: number, sideways = false): void {
    this.tweens.killTweensOf(this.cursor);
    this.cursor.setPosition(x, y).setAngle(sideways ? -90 : 0);
    this.tweens.add({ targets: this.cursor, [sideways ? 'x' : 'y']: '+=3', duration: 320, yoyo: true, repeat: -1 });
  }

  private focusEspecial(i: number, sound: boolean): void {
    const card = this.especialCards[i];
    if (!card) return;
    if (sound && this.especialFocus !== i) audio.play('click');
    this.setFocus(this.focus, false);
    this.especialFocus = i;
    this.cards[this.focus].frame.setTint(0xffffff);
    this.cards[this.focus].container.setY(CARD_Y);
    card.frame.setTint(0xfff0b0);
    this.pointAt(card.edge - 5, ESPECIAL.y, true);
    // La modalidad y el ranking de abajo son de los niveles comunes.
    this.modeBtn.setEnabled(false);
    this.rankBtn.setEnabled(false);
  }

  private openEspecial(): void {
    const card = this.especialCards[this.especialFocus];
    if (!card) return;
    if (!card.unlocked) {
      audio.play('lifeLost');
      this.showToast(TEXTS2.especial.locked);
      return;
    }
    audio.play('select');
    this.scene.start(SCENES.LLAMADA, { especial: card.def.id, from: 'barrio' });
  }

  private buildCard(i: number): void {
    const save = saveStore.get();
    const level = this.barrio.levels[i];
    const env = getEnvironment(level.environment);
    const ref = { barrioId: this.barrio.id, levelIndex: i };
    const unlocked = isLevelUnlocked(save, ref);
    const lp = levelProgress(save, level.id);
    const x = GAME_WIDTH / 2 + (i - 1) * (CARD_W + 10);
    const frame = addPanelImage(this, 0, 0, CARD_W, CARD_H);
    const parts: Phaser.GameObjects.GameObject[] = [frame];
    const top = -CARD_H / 2;
    const icon = env.id === 'night' ? ICON_FRAMES.moon : env.id === 'autumn' ? ICON_FRAMES.leaf : env.rain ? ICON_FRAMES.rain : env.frost ? ICON_FRAMES.snow : ICON_FRAMES.sun;
    const card: Card = { container: undefined as never, frame, unlocked, completed: unlocked && isTimeTrialUnlocked(save, level.id), levelId: level.id };
    parts.push(addText(this, -CARD_W / 2 + 10, top + 7, `${TEXTS2.barrio.level} ${level.number}`, { color: UI_COLORS.yellow }));
    parts.push(addIcon(this, CARD_W / 2 - 16, top + 11, icon));
    parts.push(addText(this, CARD_W / 2 - 26, top + 7, env.label, { color: UI_COLORS.cream, origin: [1, 0] }));
    const name = addText(this, 0, top + 22, level.name, { color: UI_COLORS.white, origin: [0.5, 0], align: 'center', maxWidth: CARD_W - 16 });
    parts.push(name);
    if (unlocked) {
      for (let s = 0; s < 3; s++) {
        parts.push(addIcon(this, (s - 1) * 18, top + 53, s < lp.stars ? ICON_FRAMES.star : ICON_FRAMES.starEmpty));
      }
      card.recordText = addText(this, 0, top + 65, '', { origin: [0.5, 0] });
      parts.push(card.recordText);
      parts.push(addIcon(this, -44, top + 82, ICON_FRAMES.clock));
      card.timeText = addText(this, -36, top + 78, '', { outline: false });
      parts.push(card.timeText);
    } else {
      // El velo empieza debajo del nombre; si el nombre ocupa dos renglones, el candado se achica para no pisarlo.
      const twoLines = name.height > 14;
      const veil = twoLines ? 48 : 42;
      parts.push(this.add.rectangle(0, top + veil, CARD_W - 8, 88 - veil, 0x120c18, 0.5).setOrigin(0.5, 0));
      parts.push(addIcon(this, 0, top + (twoLines ? 56 : 54), ICON_FRAMES.lock, twoLines ? 1.5 : 2));
      parts.push(addText(this, 0, top + 67, TEXTS2.barrio.locked, { color: UI_COLORS.cream, origin: [0.5, 0], align: 'center', maxWidth: CARD_W - 20 }));
    }
    if (card.completed) {
      parts.push(addIcon(this, CARD_W / 2 - 12, CARD_H / 2 - 12, ICON_FRAMES.check));
    }
    card.container = this.add.container(Math.round(x), CARD_Y, parts);
    if (!unlocked) card.container.setAlpha(0.85);
    frame.setInteractive({ useHandCursor: true });
    frame.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OVER, () => this.setFocus(i, true));
    frame.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, () => this.choose(i));
    this.cards.push(card);
  }

  /** La contrarreloj sólo se habilita en niveles ya completados en modo normal. */
  private modeFor(i: number): GameMode {
    return this.mode === 'timeTrial' && this.cards[i]?.completed ? 'timeTrial' : 'normal';
  }

  /** Actualiza el contenido de las tarjetas y los botones según la modalidad. */
  private refreshMode(): void {
    const save = saveStore.get();
    const me = saveStore.activeProfile().id;
    const t = TEXTS2.barrio;
    this.cards.forEach((card, i) => {
      if (!card.recordText || !card.timeText) return;
      const mode = this.modeFor(i);
      const best = recordsRepo.personalBest(card.levelId, mode, me).time;
      if (mode === 'timeTrial') {
        card.recordText.setText(t.timeTrial).setTint(UI_COLORS.orange);
        card.frame.setTint(i === this.focus ? 0xffd2a0 : 0xffe2c4);
      } else {
        const lp = levelProgress(save, card.levelId);
        card.recordText.setText(lp.bestScore > 0 ? `${t.record} ${formatThousands(lp.bestScore)}` : t.noRecord).setTint(lp.bestScore > 0 ? UI_COLORS.celeste : UI_COLORS.gray);
        card.frame.setTint(i === this.focus ? 0xfff0b0 : 0xffffff);
      }
      card.timeText.setText(formatTime(best?.timeMs ?? null)).setTint(best ? UI_COLORS.white : UI_COLORS.gray);
    });
    const focused = this.cards[this.focus];
    const label = this.modeFor(this.focus) === 'timeTrial' ? t.timeTrial : t.normal;
    this.modeBtn.setText(`${t.mode} (M): ${label}`);
    this.modeBtn.setEnabled(!!focused?.completed);
    this.rankBtn.setEnabled(!!focused?.unlocked);
  }

  private setFocus(i: number, sound: boolean): void {
    const n = this.cards.length;
    const next = ((i % n) + n) % n;
    if (sound && (next !== this.focus || this.especialFocus >= 0)) audio.play('click');
    this.focus = next;
    this.especialFocus = -1;
    this.especialCards.forEach((c) => c.frame.setTint(0xffffff));
    this.cards.forEach((c, k) => {
      c.frame.setTint(k === next ? 0xfff0b0 : 0xffffff);
      c.container.setY(CARD_Y - (k === next ? 3 : 0));
    });
    const c = this.cards[next].container;
    this.pointAt(c.x, c.y - CARD_H / 2 - 8);
    this.refreshMode();
  }

  private toggleMode(): void {
    if (this.especialFocus >= 0) return;
    if (!this.cards[this.focus]?.completed) {
      audio.play('lifeLost');
      this.showToast(TEXTS2.barrio.timeTrialLocked);
      return;
    }
    this.mode = this.mode === 'normal' ? 'timeTrial' : 'normal';
    audio.play('click');
    this.refreshMode();
  }

  private showToast(text: string): void {
    this.toast?.destroy();
    const toast = addText(this, GAME_WIDTH / 2, 226, text, { color: UI_COLORS.orange, origin: [0.5, 0.5], depth: 20 });
    this.toast = toast;
    this.tweens.add({ targets: toast, alpha: 0, delay: 1300, duration: 300, onComplete: () => toast.destroy() });
  }

  private openRanking(): void {
    const card = this.cards[this.focus];
    if (this.especialFocus >= 0 || !card?.unlocked) {
      audio.play('lifeLost');
      return;
    }
    audio.play('select');
    const mode = this.modeFor(this.focus);
    this.scene.start(SCENES.LEADERBOARD, {
      levelRef: { barrioId: this.barrio.id, levelIndex: this.focus },
      mode,
      tab: 'speed',
      back: { scene: SCENES.BARRIO, data: { barrioId: this.barrio.id, focus: this.focus, mode: this.mode } },
    });
  }

  private choose(i: number): void {
    if (!this.cards[i]?.unlocked) {
      audio.play('lifeLost');
      this.tweens.add({ targets: this.cards[i].container, x: '+=4', duration: 50, yoyo: true, repeat: 2 });
      return;
    }
    audio.play('select');
    this.scene.start(SCENES.CHARACTER, { levelRef: { barrioId: this.barrio.id, levelIndex: i }, mode: this.modeFor(i) });
  }

  private toMap(): void {
    audio.play('click');
    this.scene.start(SCENES.WORLD_MAP, { focus: this.barrio.id });
  }
}
