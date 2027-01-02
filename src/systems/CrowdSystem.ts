import Phaser from 'phaser';
import { NPC_ANIM, TEX } from '../graphics/keys';
import { heightOf, paceWalk, personMeta, standUp } from '../graphics/people';
import { displayScaleOf } from '../graphics/renderScale';
import { addShadow } from '../graphics/shadow';
import { NPC_FRAME } from '../graphics/textures/npcTextures';
import { SpeechBubble } from '../ui/speechBubble';
import { Pedestrian, type CrowdBlocker, type CrowdPlayer } from '../world/crowd';
import { crowdLooks } from '../world/crowdLooks';
import type { CrowdPlacement, NpcKind } from '../world/LevelLayout';

export interface CrowdEvents {
  /** Alguien chocó al pibe (o el pibe se lo llevó puesto). */
  onBump: (x: number, y: number, kind: NpcKind) => void;
}

const COMPLAINTS = ['¡EPA, NENE!', '¡MIRÁ POR DÓNDE ANDÁS!', '¡QUÉ APURO!', '¡ESTOS PIBES!', '¡PERMISO, EH!'];
/** Altura (u) del globito sobre los pies: los de plastilina son más altos que los pixelados. */
const BUBBLE = { clay: 59, pixel: 46 };
/** El paraguas: colores (cuadros `paraguas0`…), cuánta gente lleva, cuánto tapa de la cabeza y cuánto va adelantado (u). */
const UMBRELLA = { looks: 6, share: 0.65, overHead: 11, forward: 5, tilt: 0.1 };
/** La bufanda: colores (cuadros `bufanda0`…), cuánta gente lleva y dónde va el cuello en el dibujo (fracción). */
const SCARF = { looks: 6, share: 0.7, origin: { x: 0.5, y: 0.25 } };
/** Los cuadros de los que se sabe el cuello, en orden (scripts/invierno). */
const NECK_FRAMES = ['walk0', 'walk1', 'walk2', 'walk3', 'walk4', 'walk5', 'walk6', 'walk7', 'quieto', 'queja'];
/** Por persona: su tamaño y el cuello (x, y sobre los pies, u) en cada cuadro. */
const necksOf = (scene: Phaser.Scene): Record<string, readonly number[] | undefined> =>
  (scene.textures.get(TEX.winter).customData as { meta?: { cuellos?: Record<string, readonly number[]> } } | undefined)?.meta?.cuellos ?? {};
/** Cuánto dura la cara de enojo después de un choque (s). */
const ANGRY_TIME = 1.4;
/** Distancia (px) a la cámara desde la que la gente esquiva con cuidado; más lejos sólo camina. */
const ACTIVE_MARGIN = 220;

interface Person {
  logic: Pedestrian;
  sprite: Phaser.GameObjects.Sprite;
  shadow: Phaser.GameObjects.Image;
  bubble?: SpeechBubble;
  walking: boolean;
  anim: string;
  /** Es de plastilina: tiene cuadros para esperar y para quejarse. */
  clay: boolean;
  /** Con lluvia, algunos llevan paraguas: el dibujo y dónde queda su punta sobre los pies (u). */
  umbrella?: Phaser.GameObjects.Image;
  umbrellaTop: number;
  /** En invierno, algunos llevan bufanda: el dibujo y dónde tiene el cuello en cada cuadro. */
  scarf?: { img: Phaser.GameObjects.Image; neck: readonly number[] };
  angry: number;
}

/** Altura (u) del globito sobre los pies: arriba del paraguas, si lleva. */
const bubbleHeight = (p: Person): number => (p.umbrella ? p.umbrellaTop + 6 : p.clay ? BUBBLE.clay : BUBBLE.pixel);

/**
 * La gente que camina por la vereda (rasgo `crowd` del barrio). La lógica de
 * cada persona está en world/crowd.ts; acá se dibujan y se les pasa lo que
 * tienen que esquivar (soretes, árboles y las otras personas).
 */
export class CrowdSystem {
  private readonly people: Person[] = [];
  /** Soretes, baldosas y árboles, ordenados por x para buscar sólo los cercanos. */
  private readonly blockers: CrowdBlocker[];

  constructor(
    private readonly scene: Phaser.Scene,
    placements: CrowdPlacement[],
    blockers: CrowdBlocker[],
    tint: number,
    barrioId: string,
    weather: 'rain' | 'frost' | null,
    private readonly events: CrowdEvents,
  ) {
    this.blockers = [...blockers].sort((a, b) => a.x - b.x);
    const looks = crowdLooks(placements, barrioId);
    placements.forEach((p, i) => {
      const logic = new Pedestrian(p);
      const shadow = addShadow(scene, p.x, p.y);
      // Si no llegó el dibujo de plastilina, queda el pixelado de siempre (hay uno por tipo).
      const look = scene.textures.exists(TEX.npc(looks[i])) ? looks[i] : p.kind;
      const sprite = standUp(scene.add.sprite(p.x, p.y, TEX.npc(look), 'walk0'), { x: 0.5, y: (NPC_FRAME.groundY + 1) / NPC_FRAME.h })
        .setDepth(p.y)
        .setFlipX(p.dir < 0);
      const anim = NPC_ANIM.walk(look);
      sprite.play({ key: anim, startFrame: Math.floor(p.x) % 2 });
      paceWalk(sprite, p.speed);
      if (tint !== 0xffffff) sprite.setTint(tint);
      const clay = personMeta(sprite.texture) !== null;
      const person: Person = { logic, sprite, shadow, walking: true, anim, clay, umbrellaTop: 0, angry: 0 };
      // Quién lleva paraguas sale de su lugar en el nivel: siempre son los mismos.
      const luck = Math.floor(p.x * 7 + p.y * 13 + i * 31);
      if (weather === 'rain' && clay && (luck % 100) / 100 < UMBRELLA.share && scene.textures.exists(TEX.rain)) {
        person.umbrellaTop = (heightOf(sprite.texture, 'walk0') ?? 50) + UMBRELLA.overHead;
        person.umbrella = scene.add.image(p.x, p.y, TEX.rain, `paraguas${(luck + i) % UMBRELLA.looks}`).setOrigin(0.5, 0).setScale(displayScaleOf(scene.textures.get(TEX.rain)));
        if (tint !== 0xffffff) person.umbrella.setTint(tint);
      }
      const neck = weather === 'frost' && (luck % 100) / 100 < SCARF.share && scene.textures.exists(TEX.winter) ? necksOf(scene)[look] : undefined;
      if (neck) {
        const scarf = scene.add.image(p.x, p.y, TEX.winter, `bufanda${(luck + i) % SCARF.looks}`).setScale(neck[0] * displayScaleOf(scene.textures.get(TEX.winter)));
        if (tint !== 0xffffff) scarf.setTint(tint);
        person.scarf = { img: scarf, neck };
      }
      this.people.push(person);
    });
  }

  get count(): number {
    return this.people.length;
  }

  /** ¿Viene alguien con el celular (que no ve al pibe) a menos de `range` px por delante de él, a su altura? */
  distractedAhead(x: number, y: number, range: number): boolean {
    return this.people.some((p) => p.logic.placement.distracted && p.logic.x > x + 16 && p.logic.x < x + range && Math.abs(p.logic.y - y) < 40);
  }

  /** Posición de cada persona (para pruebas y depuración). */
  positions(): { x: number; y: number; dir: number; distracted: boolean }[] {
    return this.people.map((p) => ({ x: p.logic.x, y: p.logic.y, dir: p.logic.dir, distracted: p.logic.placement.distracted }));
  }

  update(dt: number, player: CrowdPlayer, vulnerable: boolean, left: number, right: number): void {
    for (const person of this.people) {
      const l = person.logic;
      const active = l.x > left - ACTIVE_MARGIN && l.x < right + ACTIVE_MARGIN;
      if (active) {
        const step = l.update(dt, this.nearby(person), player, vulnerable);
        if (step.bumped) {
          this.events.onBump(l.x, l.y, l.placement.kind);
          person.angry = ANGRY_TIME;
          this.say(person, COMPLAINTS[Math.floor(l.x + l.y) % COMPLAINTS.length]);
        }
      } else {
        // Lejos de la cámara nadie la ve: camina derecho (sin buscar qué esquivar).
        l.update(dt, [], null, false);
      }
      const wasAngry = person.angry > 0;
      person.angry = Math.max(0, person.angry - dt);
      const onScreen = l.x > left - 40 && l.x < right + 40;
      person.sprite.setVisible(onScreen);
      person.shadow.setVisible(onScreen);
      person.umbrella?.setVisible(onScreen);
      person.scarf?.img.setVisible(onScreen);
      if (!onScreen) continue;
      person.sprite.setPosition(l.x, l.y).setDepth(l.y).setFlipX(l.dir < 0);
      person.shadow.setPosition(l.x, l.y);
      // El paraguas va adelantado, un poco inclinado para donde camina, y se mece con los pasos.
      const bob = l.walking ? Math.sin(l.x * 0.35) : 0;
      person.umbrella
        ?.setPosition(l.x + l.dir * UMBRELLA.forward, l.y - person.umbrellaTop + bob * 0.5)
        .setRotation(l.dir * UMBRELLA.tilt + bob * 0.02)
        .setFlipX(l.dir < 0)
        .setDepth(l.y + 0.01);
      person.bubble?.setPosition(l.x, l.y - bubbleHeight(person));
      if (l.walking !== person.walking || (!l.walking && wasAngry && person.angry <= 0)) {
        person.walking = l.walking;
        if (l.walking) {
          person.sprite.play({ key: person.anim, startFrame: 1 });
          paceWalk(person.sprite, l.placement.speed);
        } else person.sprite.stop().setFrame(!person.clay ? 'walk0' : person.angry > 0 ? 'queja' : 'quieto');
      }
      this.tieScarf(person);
    }
  }

  /** Pone la bufanda en el cuello, según el cuadro que se ve. */
  private tieScarf({ scarf, sprite, logic }: Person): void {
    if (!scarf) return;
    const at = 1 + 2 * Math.max(0, NECK_FRAMES.indexOf(sprite.frame.name));
    const left = logic.dir < 0;
    scarf.img
      .setPosition(logic.x + scarf.neck[at] * (left ? -1 : 1), logic.y - scarf.neck[at + 1])
      .setOrigin(left ? 1 - SCARF.origin.x : SCARF.origin.x, SCARF.origin.y)
      .setFlipX(left)
      .setDepth(logic.y + 0.01);
  }

  /** La boca de los que llevan bufanda y se ven (para el vaho). */
  mouths(): (() => { x: number; y: number; dir: number; depth: number })[] {
    return this.people.flatMap(({ scarf, logic, sprite }) => (scarf && sprite.visible ? [() => ({ x: logic.x + logic.dir * 19 * scarf.neck[0], y: logic.y - scarf.neck[2] - 5 * scarf.neck[0], dir: logic.dir, depth: logic.y })] : []));
  }

  /** Lo que una persona tiene cerca para esquivar: soretes, árboles y las otras personas. */
  private nearby(person: Person): CrowdBlocker[] {
    const x = person.logic.x;
    const out: CrowdBlocker[] = [];
    // Búsqueda binaria del primer bloqueo a menos de 50 px.
    let lo = 0;
    let hi = this.blockers.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (this.blockers[mid].x < x - 50) lo = mid + 1;
      else hi = mid;
    }
    for (let i = lo; i < this.blockers.length && this.blockers[i].x <= x + 50; i++) out.push(this.blockers[i]);
    for (const other of this.people) {
      if (other === person || Math.abs(other.logic.x - x) > 50) continue;
      out.push({ x: other.logic.x, y: other.logic.y, fp: other.logic.footprint });
    }
    return out;
  }

  private say(person: Person, text: string): void {
    person.bubble?.destroy();
    person.bubble = new SpeechBubble(this.scene, person.logic.x, person.logic.y - bubbleHeight(person), text, 1800);
  }

  destroy(): void {
    for (const p of this.people) {
      p.bubble?.destroy();
      p.sprite.destroy();
      p.shadow.destroy();
      p.umbrella?.destroy();
      p.scarf?.img.destroy();
    }
    this.people.length = 0;
  }
}
