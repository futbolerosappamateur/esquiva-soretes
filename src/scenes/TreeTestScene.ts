import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, SCENES } from '../config/constants';
import { ANIMATED_TREES, treeArtUrl, treeCycle, treeFrameAt, type AnimatedTreeArt } from '../data/trees';
import { URBAN_ART, URBAN_KEYS } from '../data/urban';
import { uniqueKeyEvents } from '../input/keyEvents';
import { addText } from '../ui/text';
import { queueUrbanAtlas } from '../world/traffic/trafficAssets';

/** Ancho de cada lugar (u, a la escala del juego). */
const CELL = 175;
const GROUND = GAME_HEIGHT - 16;
/** Los eventos se repiten solos, con esta pausa (s), para poder mirarlos. */
const EVENT_PAUSE = 1.6;

interface Item {
  sprite: Phaser.GameObjects.Image;
  label: Phaser.GameObjects.BitmapText;
  /** El animado (los quietos no tienen). */
  art?: AnimatedTreeArt;
  /** Lienzo, pie y escala del dibujo (para ubicarlo al cambiar el tamaño). */
  ppu: number;
  originX: number;
  originY: number;
  phase: number;
}

/**
 * Prueba de los árboles animados (?prueba=arboles, en desarrollo o con ?debug):
 * cada uno junto al árbol quieto de siempre con el mismo dibujo (si lo tiene),
 * apoyados en la misma línea, a la escala del juego. Los eventos (el pájaro que
 * asoma, el gato que trepa) se repiten solos.
 *
 * Teclas: flechas, rueda o arrastrar = mover · Z = tamaño (×1 es el del juego)
 * · F = dar vuelta · ESPACIO = pausa y cuadro a cuadro con → · E = eventos de
 * nuevo · ESC = menú. En un nivel: ?level=versalles-1&arbol=todos (o el id de uno).
 */
export class TreeTestScene extends Phaser.Scene {
  private items: Item[] = [];
  private zoom = 1;
  private flip = false;
  private paused = false;
  private clock = 0;
  private eventStart = 0;
  private scrollX = 0;
  private status!: Phaser.GameObjects.BitmapText;
  private ground!: Phaser.GameObjects.Graphics;

  constructor() {
    super(SCENES.TREE_TEST);
  }

  preload(): void {
    queueUrbanAtlas(this, 'urbanos');
    for (const art of Object.values(ANIMATED_TREES)) {
      if (this.textures.exists(art.key)) continue;
      const url = treeArtUrl(art);
      this.load.atlas(art.key, url.png, url.json);
    }
  }

  create(): void {
    this.cameras.main.setBackgroundColor('#cfc3ad');
    this.ground = this.add.graphics();
    for (const art of Object.values(ANIMATED_TREES)) {
      const twin = art.gemelo ? URBAN_ART[art.gemelo] : undefined;
      if (twin && this.textures.exists(URBAN_KEYS.urbanos)) {
        const sprite = this.add.image(0, GROUND, URBAN_KEYS.urbanos, twin.frame);
        const label = addText(this, 0, 0, `${twin.id.toUpperCase()} (QUIETO)`, { color: 0x6a5a62, outline: false, align: 'center', origin: [0.5, 0] });
        this.items.push({ sprite, label, ppu: twin.ppu, originX: twin.foot.x / twin.w, originY: twin.foot.y / twin.h, phase: 0 });
      }
      const sprite = this.add.image(0, GROUND, art.key, art.frames[0]);
      const label = addText(this, 0, 0, '', { color: 0x2a2030, outline: false, align: 'center', origin: [0.5, 0] });
      this.items.push({ sprite, label, art, ppu: art.ppu, originX: 0.5, originY: art.foot.y / art.h, phase: ((this.items.length * 0.37) % 1) * treeCycle(art) });
    }
    this.status = addText(this, 4, 4, '', { color: 0x2a2030, outline: false, scrollFactor: 0, depth: 10 });
    this.layoutItems();

    const kb = this.input.keyboard;
    kb?.on('keydown-Z', uniqueKeyEvents(() => {
      this.zoom = this.zoom === 1 ? 0.5 : 1;
      this.layoutItems();
    }));
    kb?.on('keydown-F', uniqueKeyEvents(() => {
      this.flip = !this.flip;
    }));
    kb?.on('keydown-SPACE', uniqueKeyEvents(() => {
      this.paused = !this.paused;
    }));
    kb?.on('keydown-RIGHT', uniqueKeyEvents(() => {
      if (this.paused) this.clock += 0.12;
    }));
    kb?.on('keydown-E', uniqueKeyEvents(() => {
      this.eventStart = this.clock;
    }));
    kb?.on('keydown-ESC', uniqueKeyEvents(() => this.scene.start(SCENES.MENU)));
    this.input.on('wheel', (_p: unknown, _o: unknown, dx: number, dy: number) => this.scrollBy((dx || dy) * 0.5));
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (p.isDown) this.scrollBy(-(p.x - p.prevPosition.x));
    });
  }

  private layoutItems(): void {
    this.items.forEach((it, i) => {
      const x = (CELL / 2 + i * CELL) * this.zoom;
      it.sprite.setPosition(x, GROUND).setOrigin(it.originX, it.originY).setScale(this.zoom / it.ppu);
      it.label.setPosition(x, GROUND + 3);
    });
    this.ground.clear();
    this.ground.lineStyle(1, 0xd24646, 1).lineBetween(0, GROUND, this.items.length * CELL * this.zoom, GROUND);
    // El pibe mide 42 u: una regla al principio para comparar.
    this.ground.fillStyle(0xffe14d, 1).fillRect(2, GROUND - 42 * this.zoom, 3, 42 * this.zoom);
    this.scrollBy(0);
  }

  private scrollBy(d: number): void {
    const max = Math.max(0, this.items.length * CELL * this.zoom - GAME_WIDTH);
    this.scrollX = Phaser.Math.Clamp(this.scrollX + d, 0, max);
    this.cameras.main.setScroll(this.scrollX, 0);
  }

  update(_time: number, deltaMs: number): void {
    const dt = Math.min(0.05, deltaMs / 1000);
    if (!this.paused) this.clock += dt;
    const keys = this.input.keyboard?.createCursorKeys();
    if (keys?.left.isDown) this.scrollBy(-260 * dt);
    if (keys?.right.isDown && !this.paused) this.scrollBy(260 * dt);
    for (const it of this.items) {
      it.sprite.setFlipX(this.flip);
      // El quieto se espeja dentro de su caja: con el pie corrido del centro, el origen va del otro lado.
      if (!it.art) it.sprite.setOrigin(this.flip ? 1 - it.originX : it.originX, it.originY);
      const art = it.art;
      if (!art) continue;
      const n = art.frames.length;
      let frame: number;
      if (art.loop) frame = treeFrameAt(art, this.clock + it.phase);
      else {
        const len = treeCycle(art) + EVENT_PAUSE;
        frame = treeFrameAt(art, (this.clock - this.eventStart) % len);
      }
      it.sprite.setFrame(art.frames[frame]);
      it.label.setText(`${art.id.toUpperCase()} ${frame + 1}/${n}${art.loop ? '' : ' EVENTO'}`);
    }
    this.status.setText(`ARBOLES · ×${this.zoom}${this.zoom === 1 ? ' (EL DEL JUEGO)' : ''} · Z TAMAÑO · F VUELTA · ESPACIO PAUSA · E EVENTOS · ESC MENÚ`);
  }
}
