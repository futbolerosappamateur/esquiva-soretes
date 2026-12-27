import Phaser from 'phaser';
import { applyArt, queueArt } from '../assets/AssetLoader';
import { atlasData } from '../assets/atlasData';
import { localPeople, type ArtGroup } from '../assets/manifest';
import { audio } from '../audio/AudioManager';
import { barrioMusicKey } from '../audio/catalog';
import { DEPTH, GAME_WIDTH, SCENES } from '../config/constants';
import { URBAN_ART, URBAN_KEYS } from '../data/urban';
import { COIN_SPIN, FX_FRAMES, TEX } from '../graphics/keys';
import { standUp } from '../graphics/people';
import { fitToTexture } from '../graphics/renderScale';
import { detectArtScale } from '../graphics/renderScaleDetect';
import { addShadow } from '../graphics/shadow';
import { stationAt, SubteRun, type Hazard, type HazardKind, type SubteEvent } from '../subte/SubteRun';
import { GOAL, PITCH, SUBTE } from '../subte/subteTuning';
import { showSlowLoading } from '../ui/slowLoading';
import { addText } from '../ui/text';
import { dropCityArt } from '../world/map/cityArt';
import { queueUrbanAtlas } from '../world/traffic/trafficAssets';
import { EspecialScene, HUD } from './EspecialScene';

const SHEETS = ['yo', 'tren', 'cosas'] as const;
const art = (name: (typeof SHEETS)[number]) => `subte-${name}`;
const WALLS = ['tunel', 'estacion'] as const;
const wall = (name: (typeof WALLS)[number]) => `subte-${name}`;
const WALL_W = 480;
const BARRIO = 'san-nicolas';
const GROUPS: ArtGroup[] = ['people', 'level', ...localPeople(BARRIO)];
/** Dónde apoyan los pies, y dónde queda quien corre en la pantalla. */
const ROOF = 192;
const SCREEN_X = 138;
/** Lo que mide el dibujo del vagón de arriba hasta donde se pisa. */
const ROOF_IN_ART = 10;
/** Las paradas de Corrientes (calles de verdad); después viene la terminal. */
const STOPS = ['CALLAO', 'URUGUAY', 'PELLEGRINI', 'FLORIDA'];
const CROWD = ['lady', 'abuelo', 'librera', 'mate', 'abogada', 'tourist', 'bailarina', 'musico'];
const POOPS = ['sorete-rulo', 'sorete-monton', 'sorete-bollo', 'sorete-rulo-2'];
const SPARKS = [0xff5a4a, 0xffd23f, 0x6fd0e0, 0xffffff, 0xff8fb0];
/** De cada cosa: su cuadro y a qué altura del dibujo está lo que toca (desde el piso del techo). */
const HAZARD_ART: Record<HazardKind, { frame: string; w: number; h: number; bottom: number }> = {
  viga: { frame: 'viga', w: 24, h: 140, bottom: 138.4 },
  techo: { frame: 'ducto', w: 136, h: 140, bottom: 138 },
  valla: { frame: 'valla', w: 26, h: 46, bottom: 15.6 },
};
/** La frenada del final (segundos). */
const BRAKE = 3.2;
const STATION_W = SUBTE.stations.length;
/** El andén, un poco apagado: que se distinga quien corre. */
const DIM = 0xa7a2c4;
/** Hasta dónde llega la cámara, con la trompa del tren entera. */
const LAST_LOOK = GOAL + 124 - (GAME_WIDTH - 40);

const T = {
  title: 'EL ÚLTIMO SUBTE',
  how: 'LLEGÁ A LA CABINA ANTES DE LA TERMINAL Y DESPERTÁ AL MAQUINISTA',
  keys: 'FLECHAS: CORRÉS · ESPACIO: SALTÁS · ABAJO: CUERPO A TIERRA\nEN LA VIDA REAL ESTO NO SE HACE: SE VIAJA SIEMPRE ADENTRO',
  touch: 'IZQUIERDA: CORRÉS, Y ABAJO CUERPO A TIERRA · DERECHA: SALTÁS\nEN LA VIDA REAL ESTO NO SE HACE: SE VIAJA SIEMPRE ADENTRO',
  won: '¡DESPERTATE, CHE!',
  lost: '¡BOING! FIN DEL RECORRIDO',
};

type Img = Phaser.GameObjects.Image;

/**
 * El segundo especial de San Nicolás: por los techos del último subte (suelto,
 * con ?prueba=subte, en desarrollo o con ?debug). La mecánica está en
 * src/subte; acá sólo se dibuja y suena. El tren está quieto en el mundo, y lo
 * que se mueve es el túnel.
 */
export class SubteScene extends EspecialScene {
  private run!: SubteRun;
  private tunnel!: Phaser.GameObjects.TileSprite;
  private stops: { at: number; parts: { obj: Img | Phaser.GameObjects.Sprite | Phaser.GameObjects.TileSprite | Phaser.GameObjects.BitmapText; dx: number }[]; hop: { sprite: Phaser.GameObjects.Sprite; y: number }[] }[] = [];
  private train: { obj: Img; x: number; w: number }[] = [];
  private hazards = new Map<number, Img>();
  private poops: Img[] = [];
  private coinViews: Phaser.GameObjects.GameObject[][] = [];
  private yo!: Phaser.GameObjects.Sprite;
  private shadow!: Img;
  private driver!: Img;
  private snore!: Phaser.GameObjects.BitmapText;
  private warning!: Img;
  private siren!: Img;
  private curveBox!: Phaser.GameObjects.Graphics;
  private curveText!: Phaser.GameObjects.BitmapText;
  private pointer!: Img;
  private bar!: Phaser.GameObjects.Graphics;
  private timeText!: Phaser.GameObjects.BitmapText;
  private coinText!: Phaser.GameObjects.BitmapText;
  private walked = 0;
  private lookX = 0;
  private clack = 0;
  /** Desde que terminó, lo que lleva frenando. */
  private braking = 0;
  private bumped = false;

  constructor() {
    super(SCENES.SUBTE);
  }

  preload(): void {
    const scale = detectArtScale([4, 6]);
    const url = (name: string, ext = 'webp') => `assets/subte/${name}@${scale}.${ext}`;
    for (const name of SHEETS) if (!this.textures.exists(art(name))) this.load.atlas(art(name), url(name), atlasData(url(name, 'json')));
    for (const name of WALLS) if (!this.textures.exists(wall(name))) this.load.image(wall(name), url(name));
    queueArt(this, ...GROUPS);
    queueUrbanAtlas(this, 'urbanos');
    dropCityArt(this.textures);
    showSlowLoading(this);
  }

  create(): void {
    applyArt(this, ...GROUPS);
    for (const key of [...WALLS.map(wall), ...SHEETS.map(art)]) this.textures.get(key).setFilter(Phaser.Textures.FilterMode.LINEAR);
    Object.assign(this, { stops: [], train: [], hazards: new Map(), poops: [], coinViews: [], walked: 0, lookX: 0, clack: 0, braking: 0, bumped: false });
    this.run = new SubteRun(Math.floor(Math.random() * 1e6));
    this.startSpecial();
    this.cameras.main.setBackgroundColor('#1b1828');
    this.createTunnel();
    this.createTrain();
    this.createHud();
    this.showIntro({ ...T, y: 104 });
    audio.playMusic(barrioMusicKey(BARRIO));
    this.draw(0);
  }

  // ---------------------------------------------------------------- armar

  private thing(frame: string, x = 0, y = 0, sheet: 'tren' | 'cosas' = 'cosas'): Img {
    return fitToTexture(this.add.image(x, y, art(sheet), frame));
  }

  private strip(name: (typeof WALLS)[number], width: number): Phaser.GameObjects.TileSprite {
    const src = this.textures.get(wall(name)).getSourceImage();
    const k = WALL_W / src.width;
    return this.add.tileSprite(0, 0, width, src.height * k, wall(name)).setOrigin(0).setTileScale(k);
  }

  private createTunnel(): void {
    this.tunnel = this.strip('tunel', GAME_WIDTH + 24).setDepth(DEPTH.sky);
    STOPS.forEach((name, i) => this.addStation(name, stationAt(i), i));
  }

  /** Una estación: la pared con su guarda, el cartel, la gente del andén y un pilar en cada punta. */
  private addStation(name: string, at: number, seed: number, depth: number = DEPTH.sky + 1): void {
    const parts: (typeof this.stops)[number]['parts'] = [];
    const hop: (typeof this.stops)[number]['hop'] = [];
    parts.push({ obj: this.strip('estacion', STATION_W).setDepth(depth).setTint(DIM), dx: 0 });
    for (const dx of [0, STATION_W]) parts.push({ obj: this.thing('portal').setOrigin(0.5, 0).setDepth(depth + 3), dx });
    for (const dx of [170, 480, 790]) {
      parts.push({ obj: this.thing('cartel', 0, 62).setDepth(depth + 1), dx });
      parts.push({ obj: addText(this, 0, 61, name, { origin: 0.5, depth: depth + 2, color: 0xffffff }), dx });
    }
    for (let i = 0; i < 13; i++) {
      const key = TEX.npc(CROWD[(i * 3 + seed) % CROWD.length]);
      if (!this.textures.exists(key)) continue;
      const y = 186 + (i % 3);
      const sprite = standUp(this.add.sprite(0, y, key, this.textures.get(key).has('quieto') ? 'quieto' : 'walk0'), { x: 0.5, y: 1 }).setDepth(depth + 2 + i * 0.01).setFlipX(i % 2 === 0).setTint(DIM);
      sprite.setScale(sprite.scaleX * 0.88);
      parts.push({ obj: sprite, dx: 60 + i * 70 + ((i * 23 + seed * 11) % 30) });
      hop.push({ sprite, y });
    }
    this.stops.push({ at, parts, hop });
  }

  private createTrain(): void {
    const { run } = this;
    const { cars } = SUBTE;
    const top = ROOF - ROOF_IN_ART;
    for (let i = 0; i < cars.count; i++) {
      const last = i === cars.count - 1;
      const x = i * PITCH;
      this.train.push({ obj: this.thing(last ? 'cabina' : `vagon${i % 3}`, x, top, 'tren').setOrigin(0).setDepth(100), x, w: cars.length + 14 });
      if (!last) this.train.push({ obj: this.thing('fuelle', x + cars.length + cars.gap / 2, top + 10, 'tren').setOrigin(0.5, 0).setDepth(99), x: x + cars.length, w: 30 });
    }
    const cab = (cars.count - 1) * PITCH;
    this.driver = this.thing('duerme0', cab + 192, top + 42).setOrigin(0.5, 1).setDepth(101);
    this.snore = addText(this, cab + 206, top + 14, 'Z', { origin: 0.5, depth: 102, color: 0x5a7fb0 });
    this.poops = run.poops.map((p) => {
      const a = URBAN_ART[POOPS[p.id % POOPS.length]];
      return this.add.image(p.x, ROOF + 1, URBAN_KEYS.urbanos, a.frame).setOrigin(0.5, 0.92).setScale(1 / a.ppu).setDepth(103);
    });
    this.coinViews = run.coinSpots.map((c, i) => [fitToTexture(this.add.sprite(c.x, ROOF - c.z, TEX.coin)).setDepth(104).play({ key: COIN_SPIN.key, startFrame: i % 4 })]);
    this.shadow = addShadow(this, 0, ROOF + 1, 0.7).setDepth(102);
    this.yo = standUp(this.add.sprite(0, 0, art('yo'), 'quieto'), { x: 0.5, y: 1 }).setDepth(110);
    this.pointer = this.thing('flecha', GOAL, ROOF - 34).setRotation(Math.PI).setDepth(105);
  }

  private createHud(): void {
    const g = this.add.graphics().setScrollFactor(0).setDepth(DEPTH.overlay - 1);
    g.fillStyle(0x120c18, 0.6).fillRoundedRect(4, 4, 168, 26, 5).fillRoundedRect(184, 4, 122, 26, 5).fillRoundedRect(382, 4, 56, 26, 5);
    this.bar = this.add.graphics().setScrollFactor(0).setDepth(DEPTH.overlay);
    this.timeText = addText(this, 192, 17, '', { ...HUD, scale: 1, origin: [0, 0.5], color: 0xffd23f });
    fitToTexture(this.add.image(396, 17, TEX.coin, COIN_SPIN.frames[0])).setScrollFactor(0).setDepth(DEPTH.overlay);
    this.coinText = addText(this, 408, 17, '0', { ...HUD, origin: [0, 0.5], color: 0xffe14d });
    this.warning = this.thing('flecha', GAME_WIDTH - 26, 0).setScrollFactor(0).setDepth(DEPTH.overlay).setVisible(false);
    this.curveBox = this.add.graphics().setScrollFactor(0).setDepth(DEPTH.overlay - 1).setVisible(false);
    this.curveBox.fillStyle(0x7a1420, 0.92).fillRoundedRect(GAME_WIDTH / 2 - 92, 34, 184, 24, 6);
    this.siren = this.thing('baliza', GAME_WIDTH / 2 - 76, 45).setScrollFactor(0).setDepth(DEPTH.overlay).setVisible(false);
    this.curveText = addText(this, GAME_WIDTH / 2 + 10, 46, '¡CURVA! CUERPO A TIERRA', { ...HUD, scale: 1, origin: 0.5, color: 0xffe14d }).setVisible(false);
  }

  // ---------------------------------------------------------------- jugar

  protected advance(dt: number, jump: boolean): void {
    for (const e of this.run.step(dt, { x: this.controls.moveX, y: this.controls.moveY, jump })) this.react(e);
    // Las juntas de los rieles.
    this.clack += this.run.speed * dt;
    if (this.clack > 150) {
      this.clack = 0;
      audio.play('drumOff');
    }
  }

  private react(e: SubteEvent): void {
    const { run } = this;
    switch (e.type) {
      case 'jump':
        audio.play('jump');
        break;
      case 'land':
        audio.play('land');
        break;
      case 'fall':
        audio.play('lifeLost');
        this.say('¡CASI!', 0xff9a6a);
        break;
      case 'climb':
        audio.play('dash');
        break;
      case 'hit':
        audio.play('plate');
        this.cameras.main.shake(170, 0.007);
        this.puff(run.x + 30, ROOF - 24, 7);
        this.say(e.kind === 'valla' ? '¡ESO SE SALTA!' : '¡CUERPO A TIERRA!', 0xff7a5a);
        break;
      case 'slip':
        audio.play('splat');
        this.say('¡PUAJ! ¿ACÁ TAMBIÉN?', 0xff7a5a);
        this.poops[e.id].setScale(this.poops[e.id].scaleX * 1.25, this.poops[e.id].scaleY * 0.4);
        break;
      case 'coin':
        audio.play('coin');
        this.coinViews[e.id].forEach((o) => o.destroy());
        this.coinViews[e.id] = [];
        break;
      case 'warn':
        audio.play('warning');
        break;
      case 'curve':
        audio.play('horn');
        this.cameras.main.shake(SUBTE.curves.time * 1000, 0.0035);
        break;
      case 'station':
        audio.play('whistle');
        break;
      case 'win':
        this.finish(true);
        break;
      case 'late':
        this.finish(false);
        break;
    }
  }

  private say(text: string, color: number): void {
    const t = addText(this, this.run.x + 8, ROOF - this.run.z - 50, text, { origin: 0.5, depth: DEPTH.effects, color });
    this.tweens.add({ targets: t, y: t.y - 14, duration: 800, onComplete: () => t.destroy() });
    this.tweens.add({ targets: t, alpha: 0, delay: 560, duration: 240 });
  }

  private puff(x: number, y: number, n: number, frame = 'chispa'): void {
    for (let i = 0; i < n; i++) {
      const s = this.thing(frame, x, y).setDepth(DEPTH.effects);
      const a = Math.random() * Math.PI * 2;
      const far = 12 + Math.random() * 22;
      this.tweens.add({ targets: s, x: x + Math.cos(a) * far - 14, y: y + Math.sin(a) * far * 0.8, angle: 220, alpha: 0, duration: 380 + Math.random() * 260, ease: 'Quad.out', onComplete: () => s.destroy() });
    }
  }

  /** El tren frena en la terminal: despacito si llegó a despertarlo, y contra los colchones si no. */
  private finish(won: boolean): void {
    const { run } = this;
    this.end({ won, stars: run.stars, score: run.score, coins: run.coins, time: run.time });
    // La terminal entra por la derecha mientras frena; tapa a la estación que haya quedado cerca.
    const left = won ? this.cameras.main.scrollX : LAST_LOOK;
    const stop = run.track + (run.speed * BRAKE) / 2;
    this.stops.filter((s) => s.at > run.track + left + 400).forEach((s) => (s.at = -1e6));
    this.addStation('TERMINAL', stop + left + (won ? 230 : -120), 5, DEPTH.sky + 10);
    this.warning.setVisible(false);
    this.hazards.forEach((v) => v.setVisible(false));
    this.pointer.setVisible(false);
    if (won) {
      this.driver.setFrame('despierta', false, false);
      this.snore.setVisible(false);
      this.shout('¡RIIIING!', 0xffe14d);
      audio.play('phone');
      this.time.delayedCall(500, () => audio.play('tangle'));
      this.time.delayedCall(BRAKE * 1000, () => {
        audio.play('victory');
        for (let i = 0; i < 40; i++) {
          const bit = fitToTexture(this.add.image(this.cameras.main.scrollX + Math.random() * GAME_WIDTH, -10, TEX.fx, FX_FRAMES.confetti)).setTint(SPARKS[i % SPARKS.length]).setDepth(DEPTH.effects);
          this.tweens.add({ targets: bit, y: 150 + Math.random() * 100, angle: 500, duration: 1500 + Math.random() * 1300, onComplete: () => bit.destroy() });
        }
      });
    } else audio.play('horn');
    this.time.delayedCall(BRAKE * 1000 + (won ? 900 : 1100), () => this.result(won));
  }

  protected starImage(x: number, y: number): Img {
    return this.thing('estrella', x, y);
  }

  private result(won: boolean): void {
    const { run } = this;
    const detail = won
      ? `SOBRARON ${Math.floor(run.left)} S · GOLPES ${run.hits + run.falls} · MONEDAS ${run.coins}`
      : `LLEGASTE AL VAGÓN ${run.car + 1} DE ${SUBTE.cars.count} · MONEDAS ${run.coins}`;
    this.showResult({ title: won ? T.won : T.lost, color: won ? 0x6fe07a : 0x8fd8ff, stars: run.stars, detail, y: 116 });
  }

  // ---------------------------------------------------------------- dibujar

  /** Cuánto anduvo el tren para el dibujo: antes de largar ya viene en marcha, y al final frena. */
  private get track(): number {
    const { run } = this;
    if (this.state === 'intro') return run.track + (this.clock - 30) * SUBTE.speed[0];
    if (this.state !== 'end') return run.track;
    const t = Math.min(BRAKE, this.braking);
    return run.track + run.speed * (t - (t * t) / (2 * BRAKE));
  }

  protected draw(dt: number): void {
    const { run } = this;
    if (this.state === 'end') this.braking += dt;
    // Si no llegó, la cámara corre hasta la trompa para ver en qué termina.
    const crash = this.state === 'end' && run.phase === 'lost';
    const goal = crash ? LAST_LOOK : Math.min(LAST_LOOK, run.x - SCREEN_X);
    this.lookX += (goal - this.lookX) * (dt ? Math.min(1, dt * (crash ? 2.6 : 9)) : 1);
    const left = Math.max(-20, this.lookX);
    const track = this.track;
    const moving = this.state !== 'end' || this.braking < BRAKE;
    const bob = moving ? 0.5 * Math.sin(this.clock * 17) * Math.sin(this.clock * 5.3) : 0;
    this.cameras.main.setScroll(left, bob);

    const src = this.textures.get(wall('tunel')).getSourceImage();
    this.tunnel.setX(left - 12).setTilePosition((((track + left - 12) % WALL_W) * src.width) / WALL_W, 0);
    for (const s of this.stops) {
      const x = s.at - track;
      const near = x > left - STATION_W - 60 && x < left + GAME_WIDTH + 60;
      for (const { obj, dx } of s.parts) obj.setPosition(x + dx, obj.y).setVisible(near);
      if (near) s.hop.forEach(({ sprite, y }, i) => sprite.setY(y - 3 * Math.abs(Math.sin(this.clock * 7 + i))));
    }
    for (const c of this.train) c.obj.setVisible(c.x + c.w > left - 20 && c.x < left + GAME_WIDTH + 20);
    if (this.state !== 'end') this.drawHazards(track, left);
    this.drawYo(dt);
    this.drawDriver();
    this.drawHud();
    if (this.state === 'end' && run.phase === 'lost' && !this.bumped && this.braking >= BRAKE - 0.25) {
      this.bumped = true;
      audio.play('squeak');
      audio.play('land');
      this.cameras.main.shake(380, 0.012);
      this.driver.setFrame('despierta', false, false);
      this.snore.setVisible(false);
      const c = this.thing('colchon', left + GAME_WIDTH + 60, ROOF + 74).setOrigin(0.5, 1).setDepth(120);
      this.tweens.add({ targets: c, x: (SUBTE.cars.count - 1) * PITCH + 288, duration: 240, ease: 'Quad.out' });
      this.tweens.add({ targets: c, scaleX: c.scaleX * 0.72, delay: 200, duration: 130, yoyo: true });
      this.shout('¡BOING!', 0x8fd8ff, 3);
    }
  }

  private drawHazards(track: number, left: number): void {
    const { run } = this;
    let next: Hazard | null = null;
    for (const h of run.hazards) {
      const x = h.at - track;
      const { frame, w, h: tall, bottom } = HAZARD_ART[h.kind];
      const size = SUBTE.hazards[h.kind];
      let view = this.hazards.get(h.id);
      if (x + size.length < left - 40) {
        view?.destroy();
        this.hazards.delete(h.id);
        continue;
      }
      if (x > left + GAME_WIDTH + 40) {
        if (!next && x < left + GAME_WIDTH + 330) next = h;
        continue;
      }
      if (!view) {
        // Lo que cuelga pasa por adelante; el tope bajo asoma de atrás del vagón.
        view = this.thing(frame).setOrigin(0.5, bottom / tall).setDepth(h.kind === 'valla' ? 98 : 112);
        this.hazards.set(h.id, view);
      }
      view.setPosition(x + size.length / 2, ROOF - size.from + (h.kind === 'valla' ? 1 : 0)).setVisible(w > 0);
    }
    // Antes de que se vea, avisa qué hacer.
    this.warning.setVisible(!!next && this.state === 'ride');
    if (!next) return;
    const up = next.kind === 'valla';
    this.warning.setPosition(GAME_WIDTH - 24, (up ? ROOF - 26 : ROOF - 34) + 3 * Math.sin(this.clock * 14)).setRotation(up ? 0 : Math.PI);
  }

  private drawYo(dt: number): void {
    const { run, yo } = this;
    const going = this.state === 'ride' && Math.abs(run.moving) > 1;
    if (going) this.walked += (Math.abs(run.moving) * dt) / (run.low ? 14 : 58);
    const step = (n: number) => Math.floor((this.walked % 1) * n);
    let frame = going ? `corre${step(8)}` : 'quieto';
    let y = ROOF - run.z;
    let x = run.x;
    if (run.hang > 0) {
      frame = 'cuelga';
      // Colgado del borde, hasta que hace fuerza y sube.
      const up = Phaser.Math.Clamp(1 - run.hang / 0.35, 0, 1);
      x = run.x + 40 - 40 * up;
      y = ROOF + 31 - 31 * up;
    } else if (run.phase === 'won') {
      frame = 'festeja';
      y -= Math.max(0, 9 * Math.sin(this.clock * 8));
    } else if (run.phase === 'lost') frame = 'triste';
    else if (run.stun > 0) frame = 'golpe';
    else if (run.z > 0) frame = run.vz > 0 ? 'sube' : 'baja';
    else if (run.low) frame = `abajo${going ? step(4) : 0}`;
    if (going && run.z === 0 && !run.low) yo.setFlipX(run.moving < 0);
    else if (run.stun || run.low || run.phase !== 'run') yo.setFlipX(false);
    const blink = run.safe > 0 && !run.stun && this.state === 'ride' && this.clock % 0.2 < 0.1;
    // Colgado va detrás de la chapa del vagón de adelante, pero delante del fuelle.
    yo.setFrame(frame, true, false).setPosition(x, y).setAlpha(blink ? 0.5 : 1).setDepth(run.hang > 0 ? 99.5 : 110);
    this.shadow.setPosition(run.x, ROOF + 1).setVisible(!run.hang && !run.overGap()).setAlpha(0.4 - Math.min(0.25, run.z / 130));
  }

  private drawDriver(): void {
    const { run, snore } = this;
    this.pointer.setY(ROOF - 40 + 3 * Math.sin(this.clock * 6));
    if (run.phase === 'won' || this.bumped) return;
    const k = (this.clock % 1.6) / 1.6;
    this.driver.setFrame(k < 0.5 ? 'duerme0' : 'duerme1', false, false);
    const cab = (SUBTE.cars.count - 1) * PITCH;
    snore.setPosition(cab + 203 + 9 * k, ROOF + 13 - 10 * k).setAlpha(1 - k * 0.7);
  }

  private drawHud(): void {
    const { run, bar } = this;
    this.coinText.setText(String(run.coins));
    const left = Math.ceil(run.left);
    this.timeText.setText(`TERMINAL ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`).setTint(left <= 15 && this.clock % 0.5 < 0.25 ? 0xff5a4a : 0xffd23f);
    const { curve } = run;
    const on = this.state === 'ride' && curve !== null;
    this.siren.setVisible(on).setAlpha(this.clock % 0.3 < 0.16 ? 1 : 0.55);
    this.curveText.setVisible(on);
    this.curveBox.setVisible(on);
    // El tren entero, un vagoncito por vagón, y por cuál va.
    bar.clear();
    const { count } = SUBTE.cars;
    for (let i = 0; i < count; i++) {
      const x = 12 + i * 12.8;
      bar.fillStyle(i < run.car ? 0x6fe07a : i === count - 1 ? 0xffd23f : 0xd8434a, 1).fillRoundedRect(x, 13, 11, 9, i === count - 1 ? { tl: 2, tr: 5, bl: 2, br: 2 } : 2);
      if (i === run.car) bar.lineStyle(1.4, 0xffffff, 1).strokeRoundedRect(x - 0.6, 12.4, 12.2, 10.2, 2.4);
    }
  }
}
