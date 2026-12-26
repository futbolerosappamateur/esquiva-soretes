import Phaser from 'phaser';
import { applyArt, queueArt } from '../assets/AssetLoader';
import { atlasData } from '../assets/atlasData';
import { audio } from '../audio/AudioManager';
import { barrioMusicKey } from '../audio/catalog';
import { DEPTH, GAME_HEIGHT, GAME_WIDTH, LAYOUT, SCENES } from '../config/constants';
import { ANIMAL_ART, ANIMAL_PPU } from '../data/animals';
import { playerSheetFiles } from '../data/playerArt';
import { CLAY_LAMPS, CLAY_TREES, URBAN_ART, URBAN_KEYS } from '../data/urban';
import { COIN_SPIN, FX_FRAMES, NPC_ANIM, TEX } from '../graphics/keys';
import { drawLeash, LEASH_COLORS, paceWalk, personMeta, spotOf, standUp } from '../graphics/people';
import { fitToTexture } from '../graphics/renderScale';
import { detectArtScale } from '../graphics/renderScaleDetect';
import { addShadow } from '../graphics/shadow';
import { PaseoRun, type Dog, type PaseoEvent, type Poop } from '../paseaperros/PaseoRun';
import { PASEO } from '../paseaperros/paseoTuning';
import { loadAnimalArt } from '../systems/AnimalSystem';
import { showSlowLoading } from '../ui/slowLoading';
import { addText } from '../ui/text';
import { queueHouses } from '../world/houses/houseArt';
import type { PlacedHouse } from '../world/houses/housePlan';
import { HouseRow } from '../world/houses/HouseRow';
import { levelHouses } from '../world/houses/levelHouses';
import { buildLevel } from '../world/levelBuilder';
import { dropCityArt } from '../world/map/cityArt';
import { addClaySky, type ClaySky } from '../world/sky/skyView';
import { ENVIRONMENTS } from '../data/environments';
import { queueUrbanAtlas } from '../world/traffic/trafficAssets';
import { EspecialScene, HUD } from './EspecialScene';

const ART = { walker: 'paseo-paseador', things: 'paseo-cosas', floor: 'paseo-piso' } as const;
const BARRIO = 'san-telmo';
/** La plaza de siempre: la misma en todas las vueltas, para aprenderla. */
const SEED = 4041;
const CAT = 'gato-colorado';
const KINDS = 4;
/** La cámara mira para abajo: casi toda la pantalla es plaza. */
const LOOK_DOWN = 44;
const WIDTH = PASEO.plaza.maxX + PASEO.plaza.minX;
const POOPS = ['sorete-rulo', 'sorete-trio', 'sorete-monton', 'sorete-bollo'];

const T = {
  title: 'LA JAURÍA',
  how: 'SE SOLTARON LOS PERROS: ENGANCHALOS A TODOS',
  keys: 'FLECHAS: PARA DÓNDE TIRÁS (NUNCA FRENAN) · ESPACIO: SALTÁS\nNO TE ENREDES CON TU PROPIA FILA',
  touch: 'IZQUIERDA DE LA PANTALLA: PARA DÓNDE TIRÁS · DERECHA: SALTÁS\nNO TE ENREDES CON TU PROPIA FILA',
  won: '¡ESTÁN TODOS!',
  lost: 'VINIERON LOS DUEÑOS',
};
const TANGLED = ['¡QUÉ ENREDO!', '¡ME HICIERON UN NUDO!', '¡LAS CORREAS!'];
const BUMPED = ['¡PERDÓN, SEÑORA!', '¡UY, EL PUESTO!', '¡AY!'];
const CAUGHT = ['¡VENÍ PARA ACÁ!', '¡BUEN PERRO!', '¡TE TENGO!', '¡A LA FILA!'];

interface DogView {
  dog: Dog;
  sprite: Phaser.GameObjects.Sprite;
  shadow: Phaser.GameObjects.Image;
  kind: number;
}

/**
 * El nivel especial de San Telmo: se soltaron los perros en la plaza de la
 * feria y hay que atarlos a todos sin enredarse con la fila, que es cada vez
 * más larga (suelto, con ?prueba=paseaperros, en desarrollo o con ?debug). La
 * mecánica está en src/paseaperros; acá sólo se dibuja y suena.
 */
export class PaseaperrosScene extends EspecialScene {
  private run!: PaseoRun;
  private houses: PlacedHouse[] = [];
  private row!: HouseRow;
  private sky: ClaySky | null = null;
  private culls: { obj: Phaser.GameObjects.Image; x0: number; x1: number }[] = [];
  private walker!: Phaser.GameObjects.Sprite;
  private shadow!: Phaser.GameObjects.Image;
  private dogs: DogView[] = [];
  private poops = new Map<number, Phaser.GameObjects.Image>();
  private coinViews: Phaser.GameObjects.GameObject[][] = [];
  private cat!: Phaser.GameObjects.Image;
  private leash!: Phaser.GameObjects.Graphics;
  private owner!: Phaser.GameObjects.Sprite;
  private arrow!: Phaser.GameObjects.Image;
  private pointers: Phaser.GameObjects.Image[] = [];
  private stride = 0;
  private camX = 0;
  private bar!: Phaser.GameObjects.Graphics;
  private countText!: Phaser.GameObjects.BitmapText;
  private seconds!: Phaser.GameObjects.BitmapText;
  private coinText!: Phaser.GameObjects.BitmapText;
  private tick = 0;

  constructor() {
    super(SCENES.PASEAPERROS);
  }

  preload(): void {
    const scale = detectArtScale([4, 6]);
    const url = (name: string, ext = 'webp') => `assets/paseaperros/${name}@${scale}.${ext}`;
    if (!this.textures.exists(ART.things)) {
      const { image, atlas } = playerSheetFiles('paseador', 0, scale);
      this.load.atlas(ART.walker, image, atlasData(atlas));
      this.load.atlas(ART.things, url('cosas'), atlasData(url('cosas', 'json')));
      this.load.image(ART.floor, url('piso'));
    }
    loadAnimalArt(this, [CAT]);
    queueArt(this, 'people', 'level');
    queueUrbanAtlas(this, 'urbanos');
    this.houses = levelHouses(buildLevel({ barrioId: BARRIO, levelIndex: 0 })).filter((h) => h.x < WIDTH + 20);
    queueHouses(this, new Set(this.houses.map((h) => h.id)), false);
    dropCityArt(this.textures);
    showSlowLoading(this);
  }

  create(): void {
    applyArt(this, 'people', 'level');
    this.textures.get(ART.floor).customData = { meta: { displayScale: 1 / detectArtScale([4, 6]), smooth: true } };
    for (const key of Object.values(ART)) this.textures.get(key).setFilter(Phaser.Textures.FilterMode.LINEAR);
    Object.assign(this, { culls: [], dogs: [], poops: new Map(), coinViews: [], pointers: [], stride: 0, camX: 0, tick: 0 });
    this.run = new PaseoRun(SEED);
    this.startSpecial();
    this.cameras.main.setBackgroundColor('#8fd0f2');

    this.createPlaza();
    this.createPeople();
    this.createHud();
    this.showIntro({ ...T, y: 100 });
    audio.playMusic(barrioMusicKey(BARRIO));
    this.draw(0);
  }

  // ---------------------------------------------------------------- la plaza

  private thing(frame: string, x: number, y: number): Phaser.GameObjects.Image {
    return fitToTexture(this.add.image(x, y, ART.things, frame));
  }

  private createPlaza(): void {
    this.sky = addClaySky(this, ENVIRONMENTS.day);
    this.row = new HouseRow(this, this.houses, {
      night: false,
      tint: 0xffffff,
      track: (obj, x0, x1) => {
        const cull = { obj, x0, x1 };
        this.culls.push(cull);
        return cull;
      },
      ahead: WIDTH * 2,
    });
    for (let x = 0; x < WIDTH + 40; x += 320) fitToTexture(this.add.image(x, LAYOUT.facadeBaseY, ART.floor)).setOrigin(0).setDepth(DEPTH.ground);

    // Árboles y faroles sobre la vereda, y los banderines de la feria de uno a otro.
    const posts = [52, 206, 360, 514, 648];
    posts.forEach((x, i) => {
      const art = URBAN_ART[i % 2 ? CLAY_LAMPS[0] : CLAY_TREES[[1, 3, 2][i / 2]]];
      this.add.image(x, 157, URBAN_KEYS.urbanos, art.frame).setOrigin(art.foot.x / art.w, art.foot.y / art.h).setScale(0.86 / art.ppu).setDepth(157);
    });
    posts.slice(1).forEach((x, i) => {
      const flags = this.thing('banderines', (x + posts[i]) / 2, 92).setOrigin(0.5, 0).setDepth(158);
      this.tweens.add({ targets: flags, angle: { from: -0.7, to: 0.7 }, duration: 1500 + i * 170, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    });

    for (const s of this.run.plaza.solids) {
      addShadow(this, s.x, s.y + 1, s.rx / 8, s.ry / 3.4);
      this.thing(s.kind, s.x, s.y + s.ry * 0.7).setOrigin(0.5, 1).setDepth(s.y);
    }
    this.coinViews = this.run.plaza.coins.map((c, i) => [addShadow(this, c.x, c.y, 0.45), fitToTexture(this.add.sprite(c.x, c.y - 9, TEX.coin)).setDepth(c.y).play({ key: COIN_SPIN.key, startFrame: i % 4 })]);
  }

  private createPeople(): void {
    const { exit } = PASEO;
    addShadow(this, exit.x + 16, exit.y - 8, 1);
    this.owner = standUp(this.add.sprite(exit.x + 16, exit.y - 8, TEX.npc('duena'), 'idle'), { x: 0.5, y: 1 }).setDepth(exit.y - 8).setFlipX(true);
    this.arrow = this.thing('flecha', exit.x, exit.y - 74).setDepth(DEPTH.effects).setVisible(false);
    this.leash = this.add.graphics().setDepth(PASEO.plaza.minY - 6);

    this.shadow = addShadow(this, 0, 0, 1);
    this.walker = standUp(this.add.sprite(0, 0, ART.walker, 'run0'), { x: 0.5, y: 1 });
    this.dogs = this.run.dogs.map((dog) => {
      const kind = dog.id % KINDS;
      const sprite = standUp(this.add.sprite(dog.x, dog.y, TEX.npcDog(kind), 'walk0'), { x: 0.5, y: 1 });
      return { dog, kind, sprite, shadow: addShadow(this, dog.x, dog.y, 1, 0.8) };
    });
    const art = ANIMAL_ART[CAT];
    this.cat = this.add.image(0, 0, art.key, art.anims.correr!.frames[0]).setOrigin(art.anchor.x / art.canvas.w, art.anchor.y / art.canvas.h).setScale(1 / ANIMAL_PPU).setVisible(false);
  }

  private createHud(): void {
    const g = this.add.graphics().setScrollFactor(0).setDepth(DEPTH.overlay - 1);
    g.fillStyle(0x120c18, 0.5).fillRoundedRect(4, 4, 74, 26, 5).fillRoundedRect(134, 4, 212, 26, 5).fillRoundedRect(382, 4, 56, 26, 5);
    this.thing('huella', 18, 17).setScrollFactor(0).setDepth(DEPTH.overlay);
    this.countText = addText(this, 34, 17, '', { ...HUD, origin: [0, 0.5], color: 0xffffff });
    this.bar = this.add.graphics().setScrollFactor(0).setDepth(DEPTH.overlay);
    this.seconds = addText(this, 338, 17, '', { ...HUD, origin: [1, 0.5], color: 0xffffff });
    fitToTexture(this.add.image(396, 17, TEX.coin, COIN_SPIN.frames[0])).setScrollFactor(0).setDepth(DEPTH.overlay);
    this.coinText = addText(this, 408, 17, '0', { ...HUD, origin: [0, 0.5], color: 0xffe14d });
    // Una huella en el borde por cada perro que quedó fuera de la vista, y otra para la salida.
    this.pointers = Array.from({ length: PASEO.dogs + 1 }, () => this.thing('huella', 0, 0).setScrollFactor(0).setDepth(DEPTH.overlay - 2).setVisible(false));
  }

  // ---------------------------------------------------------------- jugar

  protected advance(dt: number, jump: boolean): void {
    for (const e of this.run.step(dt, { x: this.controls.moveX, y: this.controls.moveY, jump })) this.react(e);
  }

  private react(e: PaseoEvent): void {
    const { run } = this;
    switch (e.type) {
      case 'jump':
        audio.play('jump');
        break;
      case 'land':
        audio.play('land');
        this.puff(run.x, run.y, -14);
        this.puff(run.x, run.y, 14);
        break;
      case 'coin':
        audio.play('coin', run.coins % 8);
        this.coinViews[e.index].forEach((o) => o.destroy());
        break;
      case 'catch': {
        audio.play(e.dog.id % KINDS === 0 ? 'yap' : 'woof');
        audio.play('dodge');
        const n = run.chain.length;
        if (!run.complete && (n === 1 || n % 4 === 0)) this.shout(n === 1 ? CAUGHT[0] : CAUGHT[(n / 4) % CAUGHT.length], 0x8fe89a);
        break;
      }
      case 'bolt':
        audio.play('yap');
        this.puff(e.dog.x, e.dog.y, e.dog.facing * -16);
        break;
      case 'poop':
        this.addPoop(e.poop);
        break;
      case 'slip':
        audio.play('splat');
        this.shout('¡PISASTE UNO DE LOS TUYOS!', 0xe8b98a);
        this.poops.get(e.poop.id)?.destroy();
        this.poops.delete(e.poop.id);
        break;
      case 'cat':
        audio.play('meow');
        audio.play('woof');
        this.shout('¡UN GATO! ¡AGARRATE!', 0xff9a3c);
        break;
      case 'fall':
        this.fall(e.by === 'tangle', e.lost);
        break;
      case 'up':
        audio.play('checkpoint');
        break;
      case 'all':
        audio.play('missionDone');
        this.shout('¡TODOS! A LO DE LOS DUEÑOS', 0xffe14d);
        break;
      case 'win':
        this.finish(true);
        break;
      case 'late':
        this.finish(false);
        break;
    }
  }

  private addPoop(poop: Poop): void {
    const art = URBAN_ART[POOPS[poop.id % POOPS.length]];
    const img = this.add.image(poop.x, poop.y + 3, URBAN_KEYS.urbanos, art.frame).setOrigin(0.5, 1).setDepth(poop.y - 1).setScale(0);
    this.tweens.add({ targets: img, scale: 1 / art.ppu, duration: 260, ease: 'Back.out' });
    this.poops.set(poop.id, img);
    audio.play('squeak');
  }

  private fall(tangled: boolean, lost: number): void {
    const { run } = this;
    audio.play(tangled ? 'tangle' : 'lifeLost');
    if (lost > 0) audio.play('yap');
    this.cameras.main.shake(200, 0.009);
    this.shout(Phaser.Utils.Array.GetRandom(tangled ? TANGLED : BUMPED), 0xff5a4a);
    if (lost > 0) this.floating(run.x, run.y + 12, lost === 1 ? 'SE TE ESCAPÓ 1' : `SE TE ESCAPARON ${lost}`);
    for (let i = 0; i < 6; i++) {
      const star = this.thing('estrella', run.x, run.y - 36).setDepth(DEPTH.effects);
      const a = (i / 6) * Math.PI * 2;
      this.tweens.add({ targets: star, x: star.x + Math.cos(a) * 40, y: star.y + Math.sin(a) * 26, angle: 200, alpha: 0, duration: 620, ease: 'Quad.out', onComplete: () => star.destroy() });
    }
  }

  private floating(x: number, y: number, text: string): void {
    const t = addText(this, x, y, text, { depth: DEPTH.effects, origin: 0.5, color: 0xffd23f });
    this.tweens.add({ targets: t, y: y - 16, alpha: 0, delay: 500, duration: 500, onComplete: () => t.destroy() });
  }

  private finish(won: boolean): void {
    const { run } = this;
    this.end({ won, stars: run.stars, score: run.score, coins: run.coins, time: run.time });
    this.pointers.forEach((p) => p.setVisible(false));
    this.arrow.setVisible(false);
    if (won) {
      audio.play('victory');
      this.time.addEvent({ delay: 200, repeat: 14, startAt: 200, callback: () => this.owner.setFrame(this.owner.frame.name === 'wave1' ? 'wave2' : 'wave1', true, false) });
      for (let i = 0; i < 40; i++) {
        const bit = fitToTexture(this.add.image(this.camX + 120 + Math.random() * 340, 40 + Math.random() * 40, TEX.fx, FX_FRAMES.confetti)).setTint([0xff5a4a, 0xffd23f, 0x6fe07a, 0x5fc3e0, 0xf08fb0][i % 5]).setDepth(DEPTH.effects);
        this.tweens.add({ targets: bit, y: 220 + Math.random() * 80, angle: 500, duration: 1400 + Math.random() * 1200, onComplete: () => bit.destroy() });
      }
    } else audio.play('gameOver');
    this.time.delayedCall(won ? 1500 : 700, () => this.result(won));
  }

  protected starImage(x: number, y: number): Phaser.GameObjects.Image {
    return this.thing('estrella', x, y);
  }

  private result(won: boolean): void {
    const { run } = this;
    const detail = won
      ? `TIEMPO ${run.time.toFixed(1)} s · CAÍDAS ${run.falls} · PISADAS ${run.steps} · MONEDAS ${run.coins}`
      : `ENGANCHASTE ${run.chain.length} DE ${PASEO.dogs} · CAÍDAS ${run.falls} · MONEDAS ${run.coins}`;
    this.showResult({ title: won ? T.won : T.lost, color: won ? 0x6fe07a : 0x8fd8ff, stars: run.stars, detail, y: 104 });
  }

  // ---------------------------------------------------------------- dibujar

  private puff(x: number, y: number, vx: number): void {
    const p = fitToTexture(this.add.image(x, y, TEX.fx, FX_FRAMES.dust)).setDepth(y + 1).setAlpha(0.7);
    this.tweens.add({ targets: p, x: x + vx, y: y - 8, alpha: 0, scale: p.scale * 1.6, duration: 380, onComplete: () => p.destroy() });
  }

  protected draw(dt: number): void {
    const { run } = this;
    // La cámara se adelanta un poco para el lado al que va, sin salirse de la plaza.
    const goal = Phaser.Math.Clamp(run.x - GAME_WIDTH / 2 + Math.cos(run.heading) * 46, 0, WIDTH - GAME_WIDTH);
    this.camX += (goal - this.camX) * (dt === 0 ? 1 : Math.min(1, dt * 4));
    this.cameras.main.setScroll(this.camX, LOOK_DOWN);
    this.row.update(this.camX);
    this.sky?.update(dt, this.camX);
    this.drawWalker(dt);
    for (const v of this.dogs) this.drawDog(v);
    this.drawLeashes();
    this.drawCat();
    this.drawHud(dt);
  }

  private drawWalker(dt: number): void {
    const { run, walker } = this;
    const moving = this.state === 'ride' && run.phase === 'walk';
    const cos = Math.cos(run.heading);
    if (Math.abs(cos) > 0.2) walker.setFlipX(cos < 0);
    const cycle = personMeta(walker.texture)?.cycles as { run?: { distance?: number } } | undefined;
    if (moving) this.stride = (this.stride + (run.speed * dt) / (cycle?.run?.distance ?? 66)) % 1;
    let frame = `run${Math.floor(this.stride * 8)}`;
    if (run.phase === 'won') frame = this.clock % 0.5 < 0.25 ? 'win0' : 'win1';
    else if (run.phase === 'lost' || run.phase === 'down') frame = 'dizzy';
    else if (this.state !== 'ride') frame = this.clock % 1 < 0.5 ? 'idle0' : 'idle1';
    else if (run.airborne) frame = run.vz > 40 ? 'jumpUp' : 'jumpDown';
    else if (run.slip > 0) frame = 'stepShock';
    walker.setFrame(frame, true, false).setPosition(run.x, run.y - run.z).setDepth(run.y);
    const { origin } = personMeta(walker.texture)!;
    walker.setOrigin(origin.x, origin.y).setAlpha(run.safe > 0 && this.clock % 0.2 < 0.1 ? 0.45 : 1);
    walker.setAngle(run.slip > 0 ? 9 * Math.sin(this.clock * 22) : 0);
    this.shadow.setPosition(run.x, run.y).setAlpha(0.3 - Math.min(0.15, run.z / 160));
  }

  private drawDog({ dog, sprite, shadow, kind }: DogView): void {
    const shown = dog.state !== 'away';
    sprite.setVisible(shown);
    shadow.setVisible(shown);
    if (!shown) return;
    sprite.setPosition(dog.x, dog.y).setDepth(dog.y).setFlipX(dog.facing < 0);
    shadow.setPosition(dog.x, dog.y);
    const moving = dog.speed > 4 && this.state === 'ride';
    sprite.anims.play(moving ? NPC_ANIM.dog(kind) : NPC_ANIM.dogWag(kind), true);
    if (moving) paceWalk(sprite, dog.speed, 6);
    else sprite.anims.timeScale = 1;
  }

  /** Una sola soga larga: de la mano al primero, y de cada perro al que le sigue. */
  private drawLeashes(): void {
    const { run, leash } = this;
    leash.clear();
    let from = spotOf(this.walker, 'hand') ?? { x: run.x, y: run.y - 22 };
    for (const dog of run.chain) {
      const v = this.dogs[dog.id];
      const to = spotOf(v.sprite, 'collar') ?? { x: dog.x, y: dog.y - 10 };
      drawLeash(leash, from, to, LEASH_COLORS[v.kind], 1.3, 1.6);
      from = to;
    }
  }

  private drawCat(): void {
    const { cat } = this.run;
    this.cat.setVisible(cat !== null);
    if (!cat) return;
    const run = ANIMAL_ART[CAT].anims.correr!;
    this.cat.setPosition(cat.x, cat.y).setDepth(cat.y).setFlipX(cat.vx < 0).setFrame(run.frames[Math.floor(this.clock * run.fps) % run.frames.length], true, false);
  }

  private drawHud(dt: number): void {
    const { run, bar } = this;
    this.countText.setText(`${run.chain.length}/${PASEO.dogs}`);
    this.coinText.setText(String(run.coins));
    const t = run.left / PASEO.time;
    const low = run.left < 12;
    this.seconds.setText(`${Math.ceil(run.left)} s`).setTint(low && this.clock % 0.5 < 0.25 ? 0xff5a4a : 0xffffff);
    bar.clear().fillStyle(0x3a2d49, 1).fillRoundedRect(142, 12, 156, 10, 4);
    if (t > 0.02) bar.fillStyle(low ? 0xff5a4a : t < 0.45 ? 0xffb03a : 0x6fe07a, 1).fillRoundedRect(142, 12, 156 * t, 10, Math.min(4, 78 * t));
    if (this.state !== 'ride') return;
    // Los últimos segundos se oyen.
    this.tick -= dt;
    if (low && this.tick <= 0) {
      this.tick = 1;
      audio.play('click');
    }
    this.arrow.setVisible(run.complete).setY(PASEO.exit.y - 74 + 5 * Math.sin(this.clock * 7));
    this.pointers.forEach((p, i) => {
      const at = i < run.dogs.length ? (run.dogs[i].state === 'loose' ? run.dogs[i] : null) : run.complete ? PASEO.exit : null;
      const sx = at ? at.x - this.camX : 0;
      const off = at !== null && (sx < -6 || sx > GAME_WIDTH + 6);
      p.setVisible(off);
      if (!off) return;
      const beat = 2 * Math.sin(this.clock * 9);
      p.setPosition(sx < 0 ? 16 + beat : GAME_WIDTH - 16 - beat, Phaser.Math.Clamp(at.y - LOOK_DOWN - 8, 48, GAME_HEIGHT - 20)).setTint(i < run.dogs.length ? 0xffffff : 0x6fe07a);
    });
  }
}
