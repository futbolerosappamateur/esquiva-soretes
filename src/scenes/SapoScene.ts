import Phaser from 'phaser';
import { applyArt, queueArt } from '../assets/AssetLoader';
import { atlasData } from '../assets/atlasData';
import type { ArtGroup } from '../assets/manifest';
import { audio } from '../audio/AudioManager';
import { barrioMusicKey } from '../audio/catalog';
import { DEPTH, GAME_WIDTH, SCENES } from '../config/constants';
import { ANIMAL_ART, ANIMAL_PPU } from '../data/animals';
import { URBAN_ART, URBAN_KEYS } from '../data/urban';
import { COIN_SPIN, FX_FRAMES, NPC_ANIM, TEX } from '../graphics/keys';
import { standUp } from '../graphics/people';
import { fitToTexture } from '../graphics/renderScale';
import { detectArtScale } from '../graphics/renderScaleDetect';
import { SapoRun, type SapoEvent, type Side, type Tejo } from '../sapo/SapoRun';
import { onScreen, SAPO } from '../sapo/sapoTuning';
import { loadAnimalArt } from '../systems/AnimalSystem';
import { showSlowLoading } from '../ui/slowLoading';
import { addText } from '../ui/text';
import { dropCityArt } from '../world/map/cityArt';
import { queueUrbanAtlas } from '../world/traffic/trafficAssets';
import { EspecialScene, HUD } from './EspecialScene';

const DIR = 'assets/sapo';
const ART = { yo: 'sapo-yo', ella: 'sapo-pancha', things: 'sapo-cosas' } as const;
const FILES: Record<keyof typeof ART, string> = { yo: 'yo', ella: 'pancha', things: 'cosas' };
const IMAGES = { fondo: 'sapo-fondo', mesa: 'sapo-mesa' } as const;
const GROUPS: ArtGroup[] = ['people', 'people-mataderos', 'level'];
const CAT = 'gato-atigrado';
/** El rincón de la mesa, los pies de cada uno, la mano que suelta el tejo y el sapo. */
const TABLE = { x: 108, y: 110 };
const FEET: Record<Side, { x: number; y: number }> = { yo: { x: 58, y: 263 }, ella: { x: 422, y: 263 } };
const HAND: Record<Side, { x: number; y: number }> = { yo: { x: 84, y: 208 }, ella: { x: 396, y: 208 } };
const TOAD = { x: 240, y: 132, mouth: 19 };
const TINT: Record<Side, number> = { yo: 0xffd23f, ella: 0xd9a8ff };
/** Quienes miran, acodados detrás del mostrador (que empieza en `bar`). */
const PUBLIC = [
  { look: 'gaucho', x: 106 },
  { look: 'paisana', x: 374 },
];
const CROWD = { feet: 163, bar: 138.5 };

const T = {
  title: 'EL SAPO',
  how: 'EMBOCÁ LOS TEJOS Y SUMÁ MÁS QUE DOÑA PANCHA',
  keys: 'IZQUIERDA Y DERECHA: APUNTÁS · ESPACIO: SALE EL ARO\nESPACIO OTRA VEZ: CAE AHÍ. ¡LA BOCA DEL SAPO VALE 100!',
  touch: 'IZQUIERDA: APUNTÁS · DERECHA: SALE EL ARO\nDERECHA OTRA VEZ: CAE AHÍ. ¡LA BOCA DEL SAPO VALE 100!',
  won: '¡LE GANASTE A DOÑA PANCHA!',
  lost: '¡GANÓ DOÑA PANCHA!',
  aim: 'APUNTÁ',
  power: 'TIRÁ CUANDO EL ARO PASE POR UN AGUJERO',
};

type Img = Phaser.GameObjects.Image;
const smooth = Phaser.Math.SmoothStep;
/** Lo que sube el aro (y el tejo) cuando apunta a la boca del sapo, que está más alta que la mesa. */
const lift = (x: number, d: number): number => (Math.abs(x) < 0.2 ? TOAD.mouth * smooth(d, 0.78, 0.88) : 0);
const place = (x: number, d: number): { x: number; y: number } => {
  const p = onScreen(x, d);
  return { x: p.x, y: p.y - lift(x, d) };
};

/**
 * El especial de Mataderos: el juego del sapo contra Doña Pancha, en la pulpería
 * (suelto, con ?prueba=sapo, en desarrollo o con ?debug). La mecánica está en
 * src/sapo; acá sólo se dibuja y suena.
 */
export class SapoScene extends EspecialScene {
  private run!: SapoRun;
  private who!: Record<Side, Phaser.GameObjects.Sprite>;
  private crowd: Phaser.GameObjects.Sprite[] = [];
  private tejos = new Map<number, Img>();
  private toad!: Img;
  private vanes!: Img;
  private cat!: Img;
  private dirt: Img | null = null;
  private ring!: Phaser.GameObjects.Graphics;
  private hint!: Phaser.GameObjects.BitmapText;
  private secs!: Phaser.GameObjects.BitmapText;
  private coinText!: Phaser.GameObjects.BitmapText;
  private roundText!: Phaser.GameObjects.BitmapText;
  private pointTexts!: Record<Side, Phaser.GameObjects.BitmapText>;
  private pips!: Record<Side, Img[]>;
  /** Lo que falta para que baje el brazo quien tiró, y para que el sapo termine de tragar (s). */
  private follow = 0;
  private gulp = 0;

  constructor() {
    super(SCENES.SAPO);
  }

  preload(): void {
    const scale = detectArtScale([4, 6]);
    for (const [name, key] of Object.entries(ART)) {
      const path = `${DIR}/${FILES[name as keyof typeof ART]}@${scale}`;
      if (!this.textures.exists(key)) this.load.atlas(key, `${path}.webp`, atlasData(`${path}.json`));
    }
    for (const [name, key] of Object.entries(IMAGES)) if (!this.textures.exists(key)) this.load.image(key, `${DIR}/${name}@${scale}.webp`);
    loadAnimalArt(this, [CAT]);
    queueArt(this, ...GROUPS);
    queueUrbanAtlas(this, 'urbanos');
    dropCityArt(this.textures);
    showSlowLoading(this);
  }

  create(): void {
    applyArt(this, ...GROUPS);
    for (const key of Object.values(IMAGES)) this.textures.get(key).customData = { meta: { displayScale: 1 / detectArtScale([4, 6]), smooth: true } };
    for (const key of [...Object.values(IMAGES), ...Object.values(ART)]) this.textures.get(key).setFilter(Phaser.Textures.FilterMode.LINEAR);
    Object.assign(this, { tejos: new Map(), crowd: [], dirt: null, follow: 0, gulp: 0 });
    this.run = new SapoRun(Math.floor(Math.random() * 1e6));
    this.startSpecial();
    this.createPulperia();
    const player = (side: Side) => standUp(this.add.sprite(FEET[side].x, FEET[side].y, ART[side], 'quieto'), { x: 0.5, y: 1 }).setDepth(500);
    this.who = { yo: player('yo'), ella: player('ella').setFlipX(true) };
    this.ring = this.add.graphics().setDepth(450);
    this.setRound();
    this.createHud();
    this.showIntro({ ...T, y: 96 });
    audio.playMusic(barrioMusicKey('mataderos'));
    this.draw(0);
  }

  // ---------------------------------------------------------------- armar

  private thing(frame: string, x = 0, y = 0, depth = 0): Img {
    return fitToTexture(this.add.image(x, y, ART.things, frame)).setDepth(depth);
  }

  private createPulperia(): void {
    fitToTexture(this.add.image(0, 0, IMAGES.fondo)).setOrigin(0).setDepth(-20);
    for (const { look, x } of PUBLIC) {
      const s = standUp(this.add.sprite(x, CROWD.feet, TEX.npc(look), 'walk0'), { x: 0.5, y: 1 }).setDepth(-4).setFlipX(x > GAME_WIDTH / 2);
      if (this.anims.exists(NPC_ANIM.idle(look))) s.play(NPC_ANIM.idle(look));
      this.crowd.push(s);
    }
    // El mostrador otra vez, por delante de la gente.
    const bar = fitToTexture(this.add.image(0, 0, IMAGES.fondo)).setOrigin(0).setDepth(-3);
    const top = CROWD.bar / bar.scaleY;
    bar.setCrop(0, top, bar.width, bar.height - top);
    fitToTexture(this.add.image(TABLE.x, TABLE.y, IMAGES.mesa)).setOrigin(0).setDepth(0);
    this.toad = this.thing('sapo', TOAD.x, TOAD.y, 5).setOrigin(0.5, 0.84);
    for (const h of SAPO.holes) {
      const p = onScreen(h.x, h.d);
      const at = h.kind === 'sapo' ? { x: TOAD.x + 40, y: TOAD.y - 6 } : { x: p.x, y: p.y + h.rd * 78 + 7 };
      addText(this, at.x, at.y, String(h.points), { depth: 6, origin: 0.5, color: h.kind === 'hoyo' ? 0xf4ead0 : 0xffe14d });
    }
    const m = SAPO.holes.find((h) => h.kind === 'molinete')!;
    const at = onScreen(m.x, m.d);
    this.vanes = this.thing('aspas', at.x, at.y - 13, 7);
    const art = ANIMAL_ART[CAT];
    this.cat = this.add.image(0, 0, art.key, art.anims.caminar.frames[0]).setOrigin(art.anchor.x / art.canvas.w, art.anchor.y / art.canvas.h).setScale(2 / ANIMAL_PPU).setVisible(false);
  }

  /** Lo que cambia en cada ronda: el agujero del sorete. */
  private setRound(): void {
    this.dirt?.destroy();
    const { hole } = this.run.sorete;
    const p = onScreen(hole.x, hole.d);
    const art = URBAN_ART['sorete-rulo'];
    this.dirt = this.add.image(p.x, p.y + 5, URBAN_KEYS.urbanos, art.frame).setOrigin(0.5, 1).setScale(0.85 / art.ppu).setDepth(10);
  }

  private createHud(): void {
    const g = this.add.graphics().setDepth(DEPTH.overlay - 1);
    g.fillStyle(0x120c18, 0.6).fillRoundedRect(4, 4, 54, 26, 5).fillRoundedRect(62, 4, 112, 26, 5).fillRoundedRect(296, 4, 146, 26, 5);
    fitToTexture(this.add.image(16, 17, TEX.coin, COIN_SPIN.frames[0])).setDepth(DEPTH.overlay);
    this.coinText = addText(this, 27, 17, '0', { ...HUD, origin: [0, 0.5], color: 0xffe14d });
    const side = (s: Side, name: string, x: number, first: number, board: number): Phaser.GameObjects.BitmapText => {
      addText(this, x, 17, name, { ...HUD, origin: [0, 0.5], color: TINT[s] });
      this.pips[s] = Array.from({ length: SAPO.each }, (_, i) => {
        const pip = this.thing('gira0', first + i * 13, 17, DEPTH.overlay);
        return pip.setScale(pip.scale * 0.75);
      });
      // Los puntos van en el pizarrón, con tiza.
      addText(this, board, 66, name, { depth: -8, origin: 0.5, color: TINT[s] });
      return addText(this, board, 81, '0', { depth: -8, scale: 2, origin: 0.5, color: 0xfff8e8 });
    };
    this.pips = { yo: [], ella: [] };
    this.pointTexts = { yo: side('yo', 'VOS', 70, 104, 192), ella: side('ella', 'DOÑA PANCHA', 303, 383, 281) };
    this.roundText = addText(this, GAME_WIDTH / 2, 50, '', { depth: -8, origin: 0.5, color: 0xfff8e8 });
    this.hint = addText(this, GAME_WIDTH / 2, 258, '', { ...HUD, origin: 0.5, color: 0xffffff });
    this.secs = addText(this, FEET.yo.x, FEET.yo.y - 98, '', { ...HUD, scale: 2, origin: 0.5, color: 0xff8a7a });
  }

  protected starImage(x: number, y: number): Img {
    return this.thing('estrella', x, y);
  }

  // ---------------------------------------------------------------- jugar

  protected advance(dt: number, press: boolean): void {
    for (const e of this.run.step(dt, { x: this.controls.moveX, press })) this.react(e);
  }

  private react(e: SapoEvent): void {
    const { run } = this;
    switch (e.type) {
      case 'round':
        this.setRound();
        break;
      case 'turn':
        for (const img of this.tejos.values()) img.destroy();
        this.tejos.clear();
        audio.play('select');
        this.shout(e.side === 'ella' ? 'TIRA DOÑA PANCHA' : `RONDA ${run.round + 1}`, TINT[e.side]);
        if (e.side === 'yo') this.warnRound();
        break;
      case 'power':
        audio.play('click');
        break;
      case 'swing':
        audio.play('dodge');
        break;
      case 'throw':
        this.follow = 0.6;
        break;
      case 'land':
        audio.play('plate');
        break;
      case 'miss':
        this.say(e.tejo, e.tejo.side === 'yo' ? '¡CASI!' : '', 0xffffff);
        break;
      case 'out':
        audio.play('land');
        this.say(e.tejo, '¡AFUERA!', 0xffb09a);
        break;
      case 'hole':
        this.scored(e.tejo, e.hole.kind, e.points, e.coins);
        break;
      case 'vane':
        audio.play('drumStick');
        this.say(e.tejo, '¡LO PARÓ EL MOLINETE!', 0xffb09a);
        this.spark(e.tejo);
        break;
      case 'shut':
        audio.play('drumStick');
        this.say(e.tejo, '¡CERRÓ LA BOCA!', 0xffb09a);
        this.spark(e.tejo);
        break;
      case 'cat':
        audio.play('meow');
        this.say(e.tejo, '¡GATO!', 0xffffff);
        break;
      case 'sorete':
        audio.play('splat');
        this.say(e.tejo, `¡PUAJ! ${SAPO.sorete.points}`, 0xffe9b0);
        this.mud(e.tejo);
        break;
      case 'win':
        this.finish(true);
        break;
      case 'lose':
        this.finish(false);
        break;
    }
  }

  /** Lo nuevo de cada ronda, para que nadie se sorprenda. */
  private warnRound(): void {
    const text = this.run.round === SAPO.cat.round ? '¡OJO CON EL GATO!' : '¡OJO: EL SAPO CIERRA LA BOCA!';
    this.floating(GAME_WIDTH / 2, 92, text, 0xffffff, 1300);
  }

  private scored(t: Tejo, kind: string, points: number, coins: number): void {
    const mine = t.side === 'yo';
    if (kind === 'sapo') {
      this.gulp = 0.9;
      this.tweens.add({ targets: this.toad, scaleX: this.toad.scaleX * 1.14, scaleY: this.toad.scaleY * 0.88, duration: 110, yoyo: true, repeat: 1 });
      this.cameras.main.shake(140, 0.004);
      this.shout(mine ? '¡SAPO!' : '¡SAPO DE PANCHA!', mine ? 0x6fe07a : TINT.ella, 3);
      audio.play(mine ? 'missionDone' : 'bleh');
      if (mine) this.cheer();
    } else {
      audio.play(mine ? 'bonus' : 'select');
      const p = place(t.x, t.d);
      this.floating(p.x, p.y - 14, `+${points}`, TINT[t.side]);
    }
    if (coins > 0) this.time.delayedCall(180, () => audio.play('coin', this.run.coins % 8));
  }

  private cheer(): void {
    this.crowd.forEach((s, i) => this.tweens.add({ targets: s, y: CROWD.feet - 6, duration: 130, delay: i * 60, yoyo: true, repeat: 3, ease: 'Quad.out', onComplete: () => s.setY(CROWD.feet) }));
  }

  private say(t: Tejo, text: string, color: number): void {
    const p = place(t.x, Phaser.Math.Clamp(t.d, 0, 1));
    if (text) this.floating(p.x, p.y - 14, text, color);
  }

  private floating(x: number, y: number, text: string, color: number, stay = 600): void {
    const t = addText(this, Phaser.Math.Clamp(x, 90, GAME_WIDTH - 90), y, text, { depth: DEPTH.effects, origin: 0.5, color });
    this.tweens.add({ targets: t, y: y - 10, alpha: 0, delay: stay, duration: 450, onComplete: () => t.destroy() });
  }

  private burst(t: Tejo, n: number, color: number, reach: number): void {
    const p = place(t.x, t.d);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.4;
      const dot = this.add.circle(p.x, p.y, 1.2 + Math.random(), color).setDepth(DEPTH.effects);
      this.tweens.add({ targets: dot, x: p.x + Math.cos(a) * reach, y: p.y + Math.sin(a) * reach * 0.8, alpha: 0, duration: 380, onComplete: () => dot.destroy() });
    }
  }
  private spark(t: Tejo): void {
    this.burst(t, 7, 0xffffff, 16);
  }
  private mud(t: Tejo): void {
    this.burst(t, 11, 0x6f4322, 21);
  }

  private finish(won: boolean): void {
    const { run } = this;
    this.end({ won, stars: run.stars, score: run.score, coins: run.coins, time: run.time });
    audio.play(won ? 'victory' : 'gameOver');
    if (won) {
      this.cheer();
      for (let i = 0; i < 40; i++) {
        const bit = fitToTexture(this.add.image(Math.random() * GAME_WIDTH, -10 - Math.random() * 40, TEX.fx, FX_FRAMES.confetti)).setTint([0xff5a4a, 0xffd23f, 0x6fe07a, 0x5fc3e0, 0xf08fb0][i % 5]).setDepth(DEPTH.effects);
        this.tweens.add({ targets: bit, y: 290, angle: 500, duration: 1300 + Math.random() * 1300, onComplete: () => bit.destroy() });
      }
    }
    this.time.delayedCall(won ? 1700 : 1300, () => {
      this.showResult({ title: won ? T.won : T.lost, color: won ? 0x6fe07a : 0xff8a6a, stars: run.stars, detail: `${run.points.yo} A ${run.points.ella} · SAPOS ${run.sapos} · MONEDAS ${run.coins}`, y: 120 });
    });
  }

  // ---------------------------------------------------------------- dibujar

  protected draw(dt: number): void {
    const { run } = this;
    this.follow = Math.max(0, this.follow - dt);
    this.gulp = Math.max(0, this.gulp - dt);
    this.drawPlayers();
    this.drawTejos();
    this.drawRing();
    this.drawHud();
    // El aspa que apunta para abajo tapa el agujero.
    this.vanes.setRotation((run.vane - (1 + SAPO.molinete.open) / 2) * (Math.PI / 2));
    const face = this.gulp > 0 ? 'traga' : { open: 'sapo', warn: 'avisa', shut: 'cerrada' }[run.mouth];
    if (this.toad.frame.name !== face) this.toad.setFrame(face, false, false);
    this.dirt?.setVisible(!run.sorete.done);
    this.drawCat();
  }

  private drawCat(): void {
    const { cat } = this.run;
    this.cat.setVisible(!!cat);
    if (!cat) return;
    const walk = ANIMAL_ART[CAT].anims.caminar;
    const p = onScreen(cat.x, SAPO.cat.d);
    const i = cat.sit > 0 ? 0 : Math.floor(this.clock * walk.fps) % walk.frames.length;
    // Llega y se va por atrás de la mesa, de un salto.
    const off = Math.max(0, Math.abs(cat.x) - 1);
    this.cat.setPosition(p.x, p.y + 4 + off * 60).setDepth(off > 0 ? -1 : 20).setFlipX(cat.dir < 0).setFrame(walk.frames[i], false, false);
  }

  private drawPlayers(): void {
    const { run } = this;
    for (const side of ['yo', 'ella'] as const) {
      const s = this.who[side];
      const mine = run.turn === side;
      let frame = 'quieto';
      if (run.phase === 'won' || run.phase === 'lost') frame = (run.phase === 'won') === (side === 'yo') ? `gana${Math.floor(this.clock * 5) % 2}` : 'triste';
      else if (this.state === 'intro') frame = 'quieto';
      else if (mine && run.phase === 'swing') frame = 'tira0';
      else if (mine && this.follow > 0) frame = 'tira1';
      else if (mine && (run.phase === 'aim' || run.phase === 'power' || run.phase === 'think')) frame = 'apunta';
      if (s.frame.name !== frame) s.setFrame(frame, false, false);
    }
  }

  private drawTejos(): void {
    for (const t of this.run.tejos) {
      let img = this.tejos.get(t.id);
      if (!img) {
        img = this.thing('gira0');
        this.tejos.set(t.id, img);
      }
      const size = fitToTexture(img).scale;
      if (t.fly < 1) {
        const to = place(t.to.x, t.to.d);
        const k = t.fly;
        const from = HAND[t.side];
        img.setPosition(from.x + (to.x - from.x) * k, from.y + (to.y - from.y) * k - 58 * 4 * k * (1 - k)).setDepth(470);
        img.setScale(size * (1.15 - 0.35 * k)).setFrame(`gira${Math.floor(this.clock * 18) % 4}`, false, false);
        continue;
      }
      const p = place(t.x, t.d);
      img.setFrame(t.muddy ? 'barro' : 'tejo', false, false);
      if (t.hole || t.muddy) {
        // Se lo tragó: se achica y desaparece.
        const left = Math.max(0, (img.getData('sink') ?? 1) - this.game.loop.delta / 260);
        img.setData('sink', left).setPosition(p.x, p.y + 3 * (1 - left)).setScale(size * 0.8 * left).setDepth(12);
      } else if (t.out) {
        const gone = Math.min(1, (img.getData('gone') ?? 0) + this.game.loop.delta / 500);
        img.setData('gone', gone).setPosition(p.x, p.y + 50 * gone * gone).setAlpha(1 - gone).setDepth(-3);
      } else {
        // Rebotado o en la mesa: baja y se acomoda en su lugar.
        const flat = onScreen(t.x, t.d);
        img.setPosition(img.x + (flat.x - img.x) * 0.35, img.y + (flat.y - img.y) * 0.35).setScale(size * 0.8).setDepth(9);
      }
    }
  }

  /** El aro que recorre la mesa, y la línea por donde va. */
  private drawRing(): void {
    const { run, ring } = this;
    ring.clear();
    if (this.state !== 'ride' && this.state !== 'paused') return;
    if (run.turn !== 'yo' || (run.phase !== 'aim' && run.phase !== 'power')) return;
    const m = run.mark;
    for (let i = 0; i <= 12; i++) {
      const p = place(m.x, i / 12);
      ring.fillStyle(0xffffff, run.phase === 'aim' ? 0.85 : 0.45).fillCircle(p.x, p.y, 1.5 - i * 0.04);
    }
    const over = SAPO.holes.some((h) => ((m.x - h.x) / h.r) ** 2 + ((m.d - h.d) / h.rd) ** 2 <= 1);
    const p = place(m.x, m.d);
    const size = 1 - 0.22 * m.d;
    ring.lineStyle(5, 0x1c1014, 0.7).strokeEllipse(p.x, p.y, 25 * size, 14 * size);
    ring.lineStyle(2.6, over ? 0x6fe07a : 0xffffff, 1).strokeEllipse(p.x, p.y, 25 * size, 14 * size);
  }

  private drawHud(): void {
    const { run } = this;
    const playing = this.state !== 'intro' && this.state !== 'end' && run.turn === 'yo';
    this.coinText.setText(String(run.coins));
    this.roundText.setText(`RONDA ${run.round + 1} DE ${SAPO.rounds}`);
    for (const s of ['yo', 'ella'] as const) {
      this.pointTexts[s].setText(String(run.points[s]));
      this.pips[s].forEach((p, i) => p.setAlpha(i < run.left[s] ? 1 : 0.2));
    }
    const aiming = playing && run.phase === 'aim';
    const powering = playing && run.phase === 'power';
    this.secs.setVisible((aiming || powering) && run.clock > 0 && run.clock < 4.5).setText(String(Math.ceil(run.clock)));
    // Con las primeras tiradas ya se entiende.
    this.hint.setVisible((aiming || powering) && run.round === 0 && run.left.yo > 2).setText(aiming ? T.aim : T.power);
  }

  /** Para las pruebas en el navegador. */
  get debugRun(): SapoRun {
    return this.run;
  }
}
