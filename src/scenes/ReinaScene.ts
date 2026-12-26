import Phaser from 'phaser';
import { applyArt, queueArt } from '../assets/AssetLoader';
import { atlasData } from '../assets/atlasData';
import type { ArtGroup } from '../assets/manifest';
import { audio } from '../audio/AudioManager';
import { barrioMusicKey } from '../audio/catalog';
import { DEPTH, GAME_WIDTH, SCENES } from '../config/constants';
import { ENVIRONMENTS } from '../data/environments';
import { CLAY_LAMPS, CLAY_TREES, URBAN_ART, URBAN_KEYS } from '../data/urban';
import { COIN_SPIN, FX_FRAMES, TEX } from '../graphics/keys';
import { standUp } from '../graphics/people';
import { fitToTexture } from '../graphics/renderScale';
import { detectArtScale } from '../graphics/renderScaleDetect';
import { addShadow } from '../graphics/shadow';
import { ReinaRun, type ReinaEvent } from '../reina/ReinaRun';
import { REINA } from '../reina/reinaTuning';
import { showSlowLoading } from '../ui/slowLoading';
import { addText } from '../ui/text';
import { dropCityArt } from '../world/map/cityArt';
import { addClaySky, type ClaySky } from '../world/sky/skyView';
import { queueUrbanAtlas } from '../world/traffic/trafficAssets';
import { EspecialScene, HUD } from './EspecialScene';

const ART = { floor: 'reina-piso', things: 'reina-cosas', queen: 'reina-reina', me: 'reina-yo' } as const;
const GROUPS: ArtGroup[] = ['people', 'level'];
/** Dónde empieza el piso, y a qué altura se dibuja la Reina cuando vuela (los pies). */
const FLOOR_TOP = 158;
const HOVER = 150;
/** Los vecinos que miran desde el pasto. */
const CROWD: [look: string, x: number][] = [['vecina', 52], ['abuelo', 118], ['mate', 372], ['musico', 432]];
const STRIDE = 6.4;

const T = {
  title: 'LA PALOMA REINA',
  how: 'JUNTÁ BOMBUCHAS Y MOJALA HASTA QUE SE RINDA',
  keys: 'FLECHAS: CORRÉS · ESPACIO: TIRÁS LA BOMBUCHA PARA ARRIBA\nPONETE JUSTO ABAJO DE ELLA, Y SALÍ DE LOS CÍRCULOS ROJOS',
  touch: 'IZQUIERDA DE LA PANTALLA: CORRÉS · DERECHA: TIRÁS LA BOMBUCHA PARA ARRIBA\nPONETE JUSTO ABAJO DE ELLA, Y SALÍ DE LOS CÍRCULOS ROJOS',
  won: '¡LA PLAZA ES DE TODOS!',
  lost: '¡QUÉ ENCHASTRE!',
};
const HITS = ['¡SPLASH!', '¡EN EL PICO!', '¡AL AGUA, PALOMA!', '¡TOMÁ!', '¡QUÉ PUNTERÍA!'];
const ANGRY = ['¡AHORA SE ENOJÓ!', '¡ESTÁ FURIOSA!'];

type Img = Phaser.GameObjects.Image;

/**
 * La pelea final: la Paloma Reina copó la plaza del Obelisco (suelta, con
 * ?prueba=reina, en desarrollo o con ?debug). La mecánica está en src/reina;
 * acá sólo se dibuja y suena.
 */
export class ReinaScene extends EspecialScene {
  private run!: ReinaRun;
  private sky: ClaySky | null = null;
  private me!: Phaser.GameObjects.Sprite;
  private meShadow!: Img;
  private mark!: Img;
  private queen!: Phaser.GameObjects.Sprite;
  private queenShadow!: Img;
  /** Dónde se la ve (se acomoda de a poco a donde está) y para dónde mira. */
  private seen = { x: 0, y: 0, left: false };
  private lane!: Phaser.GameObjects.Graphics;
  private arrows: Img[] = [];
  private crowd: Phaser.GameObjects.Sprite[] = [];
  private held: Img[] = [];
  /** Lo que aparece y desaparece, por número. */
  private views = new Map<string, Phaser.GameObjects.GameObject[]>();
  private bar!: Phaser.GameObjects.Graphics;
  private hearts: Img[] = [];
  private coinText!: Phaser.GameObjects.BitmapText;
  private ran = 0;
  private threw = 0;
  private cheer = 0;
  private warnedSprint = false;

  constructor() {
    super(SCENES.REINA);
  }

  preload(): void {
    const scale = detectArtScale([4, 6]);
    const url = (name: string, ext = 'webp') => `assets/reina/${name}@${scale}.${ext}`;
    if (!this.textures.exists(ART.floor)) {
      this.load.image(ART.floor, url('piso'));
      for (const [key, name] of [[ART.things, 'cosas'], [ART.queen, 'reina'], [ART.me, 'yo']]) this.load.atlas(key, url(name), atlasData(url(name, 'json')));
    }
    for (const group of GROUPS) queueArt(this, group);
    queueUrbanAtlas(this, 'urbanos');
    dropCityArt(this.textures);
    showSlowLoading(this);
  }

  create(): void {
    applyArt(this, ...GROUPS);
    this.textures.get(ART.floor).customData = { meta: { displayScale: 1 / detectArtScale([4, 6]), smooth: true } };
    for (const key of Object.values(ART)) this.textures.get(key).setFilter(Phaser.Textures.FilterMode.LINEAR);
    Object.assign(this, { ran: 0, threw: 0, cheer: 0, warnedSprint: false, views: new Map(), seen: { x: REINA.queen.home, y: -30, left: false } });
    this.run = new ReinaRun(Math.floor(Math.random() * 1e6));
    this.startSpecial();
    this.cameras.main.setBackgroundColor('#f2b48a');
    this.createPlaza();
    this.createFight();
    this.createHud();
    this.showIntro({ ...T, y: 206 });
    audio.playMusic(barrioMusicKey('san-nicolas'));
    this.draw(0);
  }

  // ---------------------------------------------------------------- armar

  private thing(frame: string, x = 0, y = 0): Img {
    return fitToTexture(this.add.image(x, y, ART.things, frame));
  }

  private createPlaza(): void {
    this.sky = addClaySky(this, ENVIRONMENTS.autumn);
    // El piso va un poco más ancho que la pantalla: cuando tiembla, no asoma el borde.
    const floor = fitToTexture(this.add.image(GAME_WIDTH / 2, FLOOR_TOP, ART.floor)).setOrigin(0.5, 0).setDepth(DEPTH.ground);
    floor.setScale(floor.scale * 1.03);
    const obelisk = this.thing('obelisco', GAME_WIDTH / 2, FLOOR_TOP + 6).setOrigin(0.5, 1).setDepth(FLOOR_TOP - 6);
    obelisk.setScale(obelisk.scale * 0.8);
    // Dos hileras de árboles: tapan el pie de la ciudad y dejan libre el Obelisco.
    const plant = (frame: string, x: number, y: number, k: number, tint = 0xffffff) => {
      const art = URBAN_ART[frame];
      this.add.image(x, y, URBAN_KEYS.urbanos, art.frame).setOrigin(art.foot.x / art.w, art.foot.y / art.h).setScale(k / art.ppu).setDepth(y - 10).setTint(tint);
    };
    for (let i = 0; i < 15; i++) if (Math.abs(i * 34 + 4 - GAME_WIDTH / 2) > 26) plant(CLAY_TREES[1], i * 34 + 4, FLOOR_TOP - 1, 0.52 + (i % 3) * 0.05, 0xb9c4c0);
    [24, 92, 160, 320, 388, 456].forEach((x, i) => plant(CLAY_TREES[(i * 2 + 1) % CLAY_TREES.length], x, FLOOR_TOP + 5, 0.72));
    [196, 284].forEach((x) => plant(CLAY_LAMPS[1], x, FLOOR_TOP + 9, 0.8));
    this.crowd = CROWD.filter(([look]) => this.textures.exists(TEX.npc(look))).map(([look, x]) => {
      addShadow(this, x, FLOOR_TOP + 11, 0.9).setDepth(FLOOR_TOP);
      return standUp(this.add.sprite(x, FLOOR_TOP + 11, TEX.npc(look), 'idle'), { x: 0.5, y: 1 }).setDepth(FLOOR_TOP + 2).setFlipX(x > GAME_WIDTH / 2);
    });
  }

  private createFight(): void {
    this.lane = this.add.graphics().setDepth(DEPTH.ground + 1);
    this.arrows = [0, 1, 2, 3, 4].map(() => this.thing('flecha').setDepth(DEPTH.ground + 2).setVisible(false));
    this.mark = this.thing('marca').setDepth(DEPTH.ground + 2);
    this.meShadow = addShadow(this, 0, 0, 0.8);
    this.me = standUp(this.add.sprite(0, 0, ART.me, 'quieto'), { x: 0.5, y: 57 / 62 });
    this.held = Array.from({ length: REINA.balloon.carry }, () => this.thing('bombucha0').setScale(1).setVisible(false));
    this.queenShadow = addShadow(this, 0, 0, 2.6, 1.3);
    this.queen = standUp(this.add.sprite(0, 0, ART.queen, 'vuela0'), { x: 0.5, y: 94 / 104 });
  }

  private createHud(): void {
    const g = this.add.graphics().setScrollFactor(0).setDepth(DEPTH.overlay - 1);
    g.fillStyle(0x120c18, 0.5).fillRoundedRect(4, 4, 78, 26, 5).fillRoundedRect(134, 4, 212, 26, 5).fillRoundedRect(382, 4, 56, 26, 5);
    const on = <O extends Img>(o: O): O => o.setScrollFactor(0).setDepth(DEPTH.overlay);
    this.hearts = Array.from({ length: REINA.lives }, (_, i) => on(this.thing('corazon', 17 + i * 17, 17)));
    on(this.thing('corona', 148, 16)).setDepth(DEPTH.overlay + 1);
    this.bar = this.add.graphics().setScrollFactor(0).setDepth(DEPTH.overlay);
    on(fitToTexture(this.add.image(396, 17, TEX.coin, COIN_SPIN.frames[0])));
    this.coinText = addText(this, 408, 17, '0', { ...HUD, origin: [0, 0.5], color: 0xffe14d });
  }

  // ---------------------------------------------------------------- jugar

  protected advance(dt: number, jump: boolean): void {
    for (const e of this.run.step(dt, { x: this.controls.moveX, y: this.controls.moveY, jump })) this.react(e);
  }

  private react(e: ReinaEvent): void {
    const { run, seen } = this;
    switch (e.type) {
      case 'pick':
        audio.play('click');
        break;
      case 'throw':
        audio.play('jump');
        this.threw = 0.3;
        break;
      case 'miss':
        audio.play('splash');
        break;
      case 'sprint':
        audio.play('dash');
        this.dust(run.x, run.y, 3);
        // Apretó con las manos vacías: por las dudas, se avisa una vez.
        if (!this.warnedSprint && run.balloons.length) this.floating(run.x, run.y - 56, '¡JUNTÁ UNA BOMBUCHA!');
        this.warnedSprint = true;
        break;
      case 'hit':
        audio.play('splash');
        audio.play('coo');
        this.cheer = 0.9;
        this.splash(seen.x, seen.y - 40, true);
        this.cameras.main.shake(90, 0.004);
        if (e.angry) {
          audio.play('growl');
          this.shout(ANGRY[run.anger - 1] ?? ANGRY[1], 0xff5a4a, 2);
        } else this.floating(seen.x, seen.y - 96, HITS[run.hp % HITS.length], 0x9fe8ff);
        break;
      case 'drop':
        audio.play('flap');
        break;
      case 'splat':
        audio.play('splat');
        break;
      case 'hurt':
        audio.play('lifeLost');
        this.cameras.main.shake(220, 0.006);
        this.floating(run.x, run.y - 56, '¡PUAJ!', 0xdff0c0);
        break;
      case 'coin':
        audio.play('coin', run.coins % 8);
        break;
      case 'warnSwoop':
        audio.play('warning');
        this.shout('¡PASA AL RAS!', 0xff5a4a, 2);
        break;
      case 'swoop':
        audio.play('dash');
        Object.assign(seen, { x: run.queen.x, y: run.queen.y });
        break;
      case 'land':
        audio.play('land');
        Object.assign(seen, { x: run.queen.x, y: -10 });
        this.floating(run.queen.x, 92, '¡ESTÁ CANSADA! ¡APROVECHÁ!', 0x8fe89a);
        break;
      case 'fly':
        audio.play('flap');
        break;
      case 'call':
        audio.play('coo');
        this.shout('¡LLAMÓ A LA BANDADA: BUSCÁ EL HUECO!', 0xff5a4a, 1);
        break;
      case 'win':
        this.finish(true);
        break;
      case 'lose':
        this.finish(false);
        break;
    }
  }

  private dust(x: number, y: number, n: number): void {
    for (let i = 0; i < n; i++) {
      const puff = fitToTexture(this.add.image(x + (Math.random() - 0.5) * 14, y - 2, TEX.fx, FX_FRAMES.dust)).setAlpha(0.7).setDepth(y + 1);
      this.tweens.add({ targets: puff, x: puff.x + (Math.random() - 0.5) * 26, y: puff.y - 8, alpha: 0, duration: 420, onComplete: () => puff.destroy() });
    }
  }

  private splash(x: number, y: number, big: boolean): void {
    const s = this.thing('agua0', x, y).setDepth(DEPTH.effects - 1);
    const k = s.scale;
    s.setScale(k * 0.7);
    this.tweens.add({ targets: s, scale: k * (big ? 1.2 : 0.8), duration: 110, onComplete: () => s.setFrame('agua1', false, false) });
    this.tweens.add({ targets: s, alpha: 0, y: y + 12, delay: 190, duration: 260, onComplete: () => s.destroy() });
  }

  private confetti(n: number): void {
    for (let i = 0; i < n; i++) {
      const bit = fitToTexture(this.add.image(Math.random() * GAME_WIDTH, -10 - Math.random() * 40, TEX.fx, FX_FRAMES.confetti)).setTint([0xff5a4a, 0xffd23f, 0x6fe07a, 0x5fc3e0, 0xf08fb0][i % 5]).setDepth(DEPTH.effects);
      this.tweens.add({ targets: bit, y: 290, angle: 500, duration: 1300 + Math.random() * 1600, onComplete: () => bit.destroy() });
    }
  }

  private floating(x: number, y: number, text: string, color = 0xffd23f): void {
    const t = addText(this, Phaser.Math.Clamp(x, 80, GAME_WIDTH - 80), Math.max(44, y), text, { depth: DEPTH.effects, origin: 0.5, color });
    this.tweens.add({ targets: t, y: t.y - 14, alpha: 0, delay: 600, duration: 450, onComplete: () => t.destroy() });
  }

  private finish(won: boolean): void {
    const { run } = this;
    this.end({ won, stars: run.stars, score: run.score, coins: run.coins, time: run.time });
    if (won) {
      audio.play('victory');
      this.confetti(46);
    } else audio.play('gameOver');
    this.time.delayedCall(won ? 1900 : 1300, () => {
      const detail = won
        ? `TIEMPO ${run.time.toFixed(0)} s · TE ENSUCIÓ ${run.hits} · MONEDAS ${run.coins}`
        : `LE ACERTASTE ${REINA.hp - run.hp} DE ${REINA.hp} · AGUANTASTE ${run.time.toFixed(0)} s · MONEDAS ${run.coins}`;
      this.showResult({ title: won ? T.won : T.lost, color: won ? 0x6fe07a : 0x8fd8ff, stars: run.stars, detail, y: 104 });
    });
  }

  protected starImage(x: number, y: number): Img {
    return this.thing('estrella', x, y);
  }

  // ---------------------------------------------------------------- dibujar

  protected draw(dt: number): void {
    const { run } = this;
    this.sky?.update(dt, 0);
    this.cheer = Math.max(0, this.cheer - dt);
    this.threw = Math.max(0, this.threw - dt);
    this.drawMe(dt);
    this.drawQueen(dt);
    this.drawThings();
    this.crowd.forEach((s, i) => s.setY(FLOOR_TOP + 11 - (this.cheer > 0 || run.phase === 'won' ? 5 * Math.abs(Math.sin(this.clock * 9 + i)) : 0)));
    this.hearts.forEach((h, i) => h.setAlpha(i < run.lives ? 1 : 0.22));
    this.coinText.setText(String(run.coins));
    const left = run.hp / REINA.hp;
    this.bar.clear().fillStyle(0x3a2d49, 1).fillRoundedRect(162, 12, 174, 10, 4);
    if (left > 0) this.bar.fillStyle([0x6fc3f0, 0xffb03a, 0xff4a4a][run.anger], 1).fillRoundedRect(162, 12, 174 * left, 10, 4);
    // Las marcas de cada enojo.
    for (const t of [1, 2]) this.bar.fillStyle(0x120c18, 0.8).fillRect(162 + (174 * t) / 3 - 0.5, 12, 1, 10);
  }

  private drawMe(dt: number): void {
    const { run, me } = this;
    const speed = Math.hypot(run.vx, run.vy);
    if (speed > 12 && run.phase === 'fight') this.ran += speed * dt;
    let frame = speed > 12 ? `corre${Math.floor(this.ran / STRIDE) % 8}` : 'quieto';
    if (run.phase === 'won') frame = `gana${Math.floor(this.clock * 5) % 2}`;
    else if (run.phase === 'lost') frame = 'triste';
    else if (run.stun > 0) frame = 'sentado';
    else if (this.threw > 0) frame = 'tira';
    if (me.frame.name !== frame) me.setFrame(frame, false, false);
    me.setPosition(run.x, run.y).setDepth(run.y).setFlipX(run.facing < 0).setAlpha(run.phase === 'fight' && run.stun === 0 && run.safe > 0 && this.clock % 0.16 < 0.07 ? 0.45 : 1);
    this.meShadow.setPosition(run.x, run.y).setDepth(DEPTH.ground + 3);
    this.mark.setPosition(run.x, run.y).setAlpha(0.65 + 0.25 * Math.sin(this.clock * 6));
    // Las que lleva, flotando arriba de la cabeza.
    this.held.forEach((h, i) => {
      const b = run.carried[i];
      h.setVisible(!!b && run.phase === 'fight');
      if (!b) return;
      h.setFrame(`bombucha${b.look}`, false, false).setScale(fitScale(h) * (i ? 0.62 : 0.8));
      h.setPosition(run.x + (i ? 11 : 0) * -run.facing, run.y - 60 + 1.5 * Math.sin(this.clock * 5 + i) + i * 3).setDepth(run.y + 0.5);
    });
  }

  private drawQueen(dt: number): void {
    const { run, queen, seen } = this;
    const q = run.queen;
    const beat = Math.floor(this.clock * 10);
    let [x, y, frame] = [q.x, HOVER + 4 * Math.sin(this.clock * 3), `vuela${beat % 4}`];
    let pull = 7;
    if (run.phase === 'won') [y, frame] = [REINA.field.minY + 4, 'triste'];
    else if (run.phase === 'lost') frame = `llama${beat % 2}`;
    else if (q.state === 'away') [x, y, pull] = [seen.x, -40, 4];
    else if (q.state === 'swoop') [y, frame, pull] = [q.y, `pasada${beat % 2}`, 1e3];
    else if (q.state === 'tired') [y, frame, pull] = [REINA.field.minY, q.flinch > 0 ? `mojada${beat % 2}` : `cansada${Math.floor(this.clock * 3) % 2}`, 12];
    else if (q.flinch > 0) frame = `mojada${beat % 2}`;
    else if (q.state === 'call') frame = `llama${Math.floor(this.clock * 7) % 2}`;
    const k = dt === 0 ? 0 : Math.min(1, dt * pull);
    // De costado va justo donde está; sube y baja de a poco.
    seen.x = q.state === 'away' ? seen.x : x;
    seen.y += (y - seen.y) * k;
    seen.left = run.phase === 'fight' && (q.state === 'air' || q.state === 'swoop') ? q.dir < 0 : run.x < seen.x;
    if (queen.frame.name !== frame) queen.setFrame(frame, false, false);
    // En la pasada va a la altura de quien juega; en el piso, atrás; volando, adelante de los vecinos.
    queen.setPosition(seen.x, seen.y).setFlipX(seen.left).setDepth(q.state === 'swoop' ? q.y + 1 : q.state === 'tired' || run.phase === 'won' ? REINA.field.minY - 1 : FLOOR_TOP + 4);
    const ground = q.state === 'swoop' ? q.y : REINA.field.minY;
    this.queenShadow.setVisible(q.state !== 'away' || seen.y > 60).setPosition(seen.x, ground).setDepth(DEPTH.ground + 3);
    // Por dónde va a pasar.
    const warning = this.state === 'ride' && q.state === 'away';
    this.lane.clear();
    if (warning) this.lane.fillStyle(0xff4a5a, 0.16 + 0.12 * Math.sin(this.clock * 16)).fillRect(0, q.y - REINA.swoop.ry, GAME_WIDTH, REINA.swoop.ry * 2);
    this.arrows.forEach((a, i) => a.setVisible(warning).setFlipX(q.dir < 0).setPosition((((i * 100 + q.dir * this.clock * 170) % 500) + 500) % 500 - 10, q.y));
  }

  /** Mantiene un dibujo por cada cosa de la lista: los hace, los ubica y los borra. */
  private sync<O extends { id: number }>(kind: string, list: readonly O[], make: (o: O) => Phaser.GameObjects.GameObject[], place: (o: O, parts: Img[]) => void): void {
    const alive = new Set(list.map((o) => `${kind}${o.id}`));
    for (const [key, parts] of this.views) {
      if (!key.startsWith(kind) || alive.has(key)) continue;
      parts.forEach((p) => p.destroy());
      this.views.delete(key);
    }
    for (const o of list) {
      const key = `${kind}${o.id}`;
      if (!this.views.has(key)) this.views.set(key, make(o));
      place(o, this.views.get(key) as Img[]);
    }
  }

  private drawThings(): void {
    const { run } = this;
    const { queen: q } = run;
    this.sync(
      'globo',
      run.balloons,
      (b) => {
        const img = this.thing(`bombucha${b.look}`, b.x, b.y).setOrigin(0.5, 0.92).setDepth(b.y);
        const k = img.scale;
        img.setScale(0);
        this.tweens.add({ targets: img, scale: k, duration: 260, ease: 'Back.out' });
        return [img, addShadow(this, b.x, b.y, 0.5)];
      },
      (b, [img]) => img.setAngle(5 * Math.sin(this.clock * 4 + b.id)),
    );
    this.sync(
      'tiro',
      run.throws,
      (t) => [this.thing(`bombucha${t.look}`)],
      (t, [img]) => {
        const p = 1 - Math.max(0, t.t) / REINA.balloon.flight;
        const top = (q.state === 'tired' ? REINA.field.minY : HOVER) - 40;
        img.setPosition(t.x, t.fromY - 46 + (top - t.fromY + 46) * p - 16 * Math.sin(Math.PI * p)).setAngle(p * 300).setDepth(DEPTH.effects - 2);
      },
    );
    this.sync(
      'cae',
      run.bombs,
      (b) => [this.thing('blanco', b.x, b.y).setDepth(DEPTH.ground + 2), this.thing('pegote').setData({ x: this.seen.x, y: this.seen.y - 26 })],
      (b, [target, drop]) => {
        const p = 1 - Math.max(0, b.t) / b.warn;
        target.setAlpha(0.55 + 0.45 * p).setScale(fitScale(target) * (1.25 - 0.25 * p));
        // Primero sube un poco y después cae a plomo sobre el blanco.
        const from = drop.getData('y') as number;
        drop.setPosition((drop.getData('x') as number) + (b.x - (drop.getData('x') as number)) * Math.min(1, p * 1.5), from + (b.y - 6 - from) * p * p - 46 * Math.sin(Math.PI * Math.min(1, p * 1.15)) * (1 - p)).setDepth(DEPTH.effects - 3);
      },
    );
    this.sync(
      'charco',
      run.puddles,
      (p) => [this.thing(`charco${p.id % 2}`, p.x, p.y).setDepth(DEPTH.ground + 1)],
      (p, [img]) => img.setAlpha(Math.min(1, p.t * 1.6)),
    );
    this.sync(
      'moneda',
      run.coinDrops,
      (c) => [fitToTexture(this.add.sprite(c.x, c.y - 9, TEX.coin)).setDepth(c.y).play(COIN_SPIN.key), addShadow(this, c.x, c.y, 0.5)],
      (c, [img]) => img.setAlpha(c.t < 1.4 && this.clock % 0.24 < 0.1 ? 0.3 : 1),
    );
    const f = run.flock;
    this.sync(
      'paloma',
      f?.birds ?? [],
      (b) => [this.thing('palomita0').setOrigin(0.5, 30 / 36).setFlipX(f!.dir < 0).setDepth(b.y + 1), addShadow(this, b.x, b.y, 0.8), this.thing('flecha', f!.dir > 0 ? 18 : GAME_WIDTH - 18, b.y).setFlipX(f!.dir < 0).setDepth(DEPTH.ground + 2)],
      (b, [img, shadow, arrow]) => {
        img.setFrame(`palomita${[0, 1, 2, 1][Math.floor(this.clock * 12 + b.id) % 4]}`, false, false).setPosition(b.x, b.y - 8);
        shadow.setPosition(b.x, b.y);
        arrow.setVisible(f!.t > 0 && this.clock % 0.3 < 0.2);
      },
    );
  }

  /** Para las pruebas en el navegador. */
  get debugRun(): ReinaRun {
    return this.run;
  }
}

/** El tamaño natural de un dibujo (lo que le puso fitToTexture). */
const fitScale = (img: Img): number => fitToTexture(img).scale;
