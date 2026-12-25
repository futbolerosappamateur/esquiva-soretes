import Phaser from 'phaser';
import { DEPTH } from '../config/constants';
import { ANIM } from '../graphics/animations';
import { NPC_ANIM, TEX } from '../graphics/keys';
import { personMeta, spotOf, standUp } from '../graphics/people';
import { addShadow } from '../graphics/shadow';
import { PLAYER_FEET } from '../graphics/textures/playerTextures';
import { SpeechBubble } from '../ui/speechBubble';
import type { WaterLadyPlacement } from '../world/LevelLayout';
import { Sprinkler, type SprinklerPlayer } from '../world/sprinkler';

export interface WaterJetEvents {
  /** El chorro mojó al jugador. */
  onHit: (x: number, y: number) => void;
  /** Pasó al lado de una vecina regando sin mojarse. */
  onDodged: (x: number, y: number) => void;
  /** Le tiraron agua a alguien a prueba de agua. */
  onImmune: () => void;
  /** Empieza un chorro (para el sonido). */
  onSpray?: (x: number) => void;
}

const LADY_PHRASES = ['¡CUIDADO QUE MOJA!', '¡NO PISES LO MOJADO, NENE!', '¡PERMISO QUE RIEGO!'];
const SORRY_PHRASES = ['¡AY, PERDÓN!', '¡UY! ¡NO TE VI!'];

const WATER = { wet: 0x3d6f9a, body: 0x6cbdec, light: 0x8fd6ff, shine: 0xeefaff } as const;
const WET_CORNER = 3.5;
/** Los hilos del chorro: hasta qué profundidad de la franja llegan y a qué lado del medio caen (en anchos). */
const JET_THREADS = [
  { f: 0.35, side: -0.3 },
  { f: 0.7, side: 0.32 },
  { f: 1, side: -0.08 },
] as const;

interface Lady {
  logic: Sprinkler;
  sprite: Phaser.GameObjects.Sprite;
  shadow: Phaser.GameObjects.Image;
  /** Franja del piso que se moja (aviso y charco). */
  ground: Phaser.GameObjects.Graphics;
  /** El chorro en el aire. */
  jet: Phaser.GameObjects.Graphics;
  bubble?: SpeechBubble;
  greeted: boolean;
  anim: string;
}

/**
 * Vecinas que riegan la vereda. La lógica (ciclo, zona que moja y si se
 * esquivó) está en world/sprinkler.ts; acá se dibuja: la vecina, el aviso
 * en el piso antes del chorro y el agua.
 */
export class WaterJetSystem {
  private readonly ladies: Lady[] = [];
  private clock = 0;

  constructor(
    private readonly scene: Phaser.Scene,
    placements: WaterLadyPlacement[],
    startX: number,
    tint: number,
    private readonly events: WaterJetEvents,
  ) {
    for (const p of placements) {
      const logic = new Sprinkler(p.x, p.y, p.offset, startX);
      const shadow = addShadow(scene, p.x, p.y);
      const sprite = standUp(scene.add.sprite(p.x, p.y, TEX.npc('senora'), 'idle'), PLAYER_FEET).setDepth(p.y + 0.4);
      if (tint !== 0xffffff) sprite.setTint(tint);
      const ground = scene.add.graphics().setDepth(DEPTH.groundDecal + 2);
      const jet = scene.add.graphics().setDepth(logic.reachY + 0.6);
      this.ladies.push({ logic, sprite, shadow, ground, jet, greeted: false, anim: '' });
    }
  }

  get count(): number {
    return this.ladies.length;
  }

  update(dt: number, player: SprinklerPlayer, opts: { vulnerable: boolean; immune: boolean }, left: number, right: number): void {
    this.clock += dt;
    for (const lady of this.ladies) {
      const l = lady.logic;
      const step = l.update(dt, player, opts);
      if (step.changed && step.phase === 'spray') this.events.onSpray?.(l.x);
      if (step.hit) {
        this.events.onHit(player.x, player.y);
        this.say(lady, SORRY_PHRASES[Math.floor(Math.random() * SORRY_PHRASES.length)]);
      }
      if (step.splashedImmune) this.events.onImmune();
      if (step.dodged) this.events.onDodged(player.x, player.y);
      if (!lady.greeted && !l.passed && Math.abs(player.x - l.x) < 170) {
        lady.greeted = true;
        this.say(lady, LADY_PHRASES[Math.floor(l.x) % LADY_PHRASES.length]);
      }

      const onScreen = l.x > left - 80 && l.x < right + 80;
      lady.sprite.setVisible(onScreen);
      lady.shadow.setVisible(onScreen);
      lady.ground.setVisible(onScreen);
      lady.jet.setVisible(onScreen);
      if (!onScreen) continue;
      this.draw(lady);
    }
  }

  private say(lady: Lady, text: string): void {
    lady.bubble?.destroy();
    lady.bubble = new SpeechBubble(this.scene, lady.logic.x, lady.logic.y - (personMeta(lady.sprite.texture) ? 56 : 52), text, 2200);
  }

  private setAnim(lady: Lady, key: string): void {
    if (lady.anim === key) return;
    lady.anim = key;
    if (key === 'idle' && this.scene.anims.exists(NPC_ANIM.idle('senora'))) lady.sprite.play(NPC_ANIM.idle('senora'));
    else if (key === 'idle') {
      lady.sprite.stop();
      lady.sprite.setFrame('idle');
    } else if (this.scene.anims.exists(key)) {
      lady.sprite.play(key);
    }
  }

  private draw(lady: Lady): void {
    const l = lady.logic;
    const z = l.zone();
    const g = lady.ground;
    const jet = lady.jet;
    g.clear();
    jet.clear();
    const cx = (z.x0 + z.x1) / 2;
    // La punta de la manguera.
    const tip = spotOf(lady.sprite, 'nozzle') ?? { x: l.x + 12, y: l.y - 23 };
    const w = z.x1 - z.x0;
    // La franja que se moja: justo la que cuenta la lógica, con las puntas redondeadas.
    const strip = (color: number, alpha: number) => g.fillStyle(color, alpha).fillRoundedRect(z.x0, l.y, w, z.y1 - l.y, WET_CORNER);
    if (l.phase === 'idle') {
      this.setAnim(lady, 'idle');
      // Queda la vereda mojada un ratito después del chorro.
      if (l.progress < 0.5) strip(WATER.wet, 0.25 * (1 - l.progress * 2));
      return;
    }
    if (l.phase === 'telegraph') {
      // Aviso: la franja que se va a mojar titila en el piso y caen unas gotas.
      this.setAnim(lady, ANIM.npcWave('senora'));
      const blink = Math.floor(this.clock * 10) % 2 === 0;
      strip(WATER.light, blink ? 0.32 : 0.16);
      g.lineStyle(1, WATER.light, blink ? 0.9 : 0.4).strokeRoundedRect(z.x0 + 0.5, l.y + 0.5, w - 1, z.y1 - l.y - 1, WET_CORNER);
      for (let k = 0; k < 3; k++) this.drop(jet, tip.x - 3.5 + k * 2, tip.y + 1.5 + ((this.clock * 40 + k * 5) % 14), 0.8);
      return;
    }
    // Chorro: tres hilos en abanico, de punta a punta de la franja, con ondas donde caen y salpicaduras.
    this.setAnim(lady, ANIM.npcWater('senora'));
    strip(WATER.wet, 0.35);
    jet.setDepth(z.y1 + 0.6);
    const { x: nx, y: ny } = tip;
    const wob = Math.sin(this.clock * 18) * 1.4;
    for (const { f, side } of JET_THREADS) {
      const x = cx + side * w + wob * f;
      const y = l.y + (z.y1 - l.y) * f;
      const pts = new Phaser.Curves.QuadraticBezier(new Phaser.Math.Vector2(nx, ny), new Phaser.Math.Vector2((nx + x) / 2 + 4, ny - 9), new Phaser.Math.Vector2(x, y)).getPoints(18);
      // Como un rollito que se va afinando: cuerpo celeste y un brillo encima.
      for (const [from, to, width] of [[0, 8, 2.2], [7, 13, 1.8], [12, 18, 1.3]] as const) {
        const piece = pts.slice(from, to + 1);
        jet.lineStyle(width, WATER.body, 0.85).strokePoints(piece);
        jet.lineStyle(width * 0.4, WATER.shine, 0.9).strokePoints(piece.map((p) => ({ x: p.x - 0.3, y: p.y - 0.3 })));
      }
      const t = (this.clock * 2.6 + f) % 1;
      g.lineStyle(0.8, WATER.shine, 0.7 * (1 - t)).strokeEllipse(Phaser.Math.Clamp(x, z.x0 + 6, z.x1 - 6), y - 1, 3 + t * 8, 1.4 + t * 2.6, 20);
      this.drop(jet, x - 1.5 + ((this.clock * 37 * f) % 3), y - 1.6, 1.15);
    }
    for (let k = 0; k < 5; k++) this.drop(jet, z.x0 + ((k * 7 + this.clock * 60) % w), l.y + ((k * 13 + this.clock * 45) % Math.max(1, z.y1 - l.y)), 0.7);
  }

  /** Una gota: redonda, con su brillo. */
  private drop(g: Phaser.GameObjects.Graphics, x: number, y: number, r: number): void {
    g.fillStyle(WATER.light, 1).fillCircle(x, y, r);
    g.fillStyle(WATER.shine, 1).fillCircle(x - r * 0.3, y - r * 0.3, r * 0.45);
  }

  destroy(): void {
    for (const lady of this.ladies) {
      lady.bubble?.destroy();
      lady.sprite.destroy();
      lady.shadow.destroy();
      lady.ground.destroy();
      lady.jet.destroy();
    }
    this.ladies.length = 0;
  }
}
