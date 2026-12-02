import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, SCENES } from '../config/constants';
import { ANIMAL_ART, ANIMAL_PPU } from '../data/animals';
import { uniqueKeyEvents } from '../input/keyEvents';
import { loadAnimalArt } from '../systems/AnimalSystem';
import { addText } from '../ui/text';

const COLS = 4;
const CELL_W = GAME_WIDTH / COLS;
const CELL_H = 78;
const TOP = 26;

interface Cell {
  sprite: Phaser.GameObjects.Image;
  variant: string;
  anim: string;
  phase: number;
  info: Phaser.GameObjects.BitmapText;
}

/**
 * Prueba de los animales (?prueba=animales, en desarrollo o con ?debug): todas
 * las animaciones de todos los animales, cada una en su celda, sobre el piso
 * (línea roja) y con su punto de apoyo (cruz verde). Sirve para ver que los
 * cuadros estén completos, sin bordes ni restos de fondo, del mismo tamaño y
 * sin saltos al repetirse.
 *
 * Teclas: flechas o rueda = mover · Z = tamaño (×1 es el del juego) · F = dar
 * vuelta · ESPACIO = pausa y cuadro a cuadro con → · ESC = menú. Para ver los
 * comportamientos en la vereda: ?level=versalles-1&animal=todos.
 */
export class AnimalTestScene extends Phaser.Scene {
  private cells: Cell[] = [];
  private zoom = 2;
  private flip = false;
  private paused = false;
  private clock = 0;
  private scrollY = 0;
  private maxScroll = 0;
  private readonly guides: Phaser.GameObjects.GameObject[] = [];
  private status!: Phaser.GameObjects.BitmapText;

  constructor() {
    super(SCENES.ANIMAL_TEST);
  }

  preload(): void {
    loadAnimalArt(this, Object.keys(ANIMAL_ART));
  }

  create(): void {
    this.cameras.main.setBackgroundColor('#3a3c46');
    const list: { variant: string; anim: string }[] = [];
    for (const art of Object.values(ANIMAL_ART)) for (const anim of Object.keys(art.anims)) list.push({ variant: art.id, anim });
    list.forEach((it, i) => {
      const cx = (i % COLS) * CELL_W;
      const cy = TOP + Math.floor(i / COLS) * CELL_H;
      const g = this.add.graphics();
      g.fillStyle(0xcfc3ad, 1).fillRect(cx + 2, cy + 2, CELL_W - 4, CELL_H - 4);
      g.lineStyle(1, 0xd24646, 1).lineBetween(cx + 4, cy + CELL_H - 12, cx + CELL_W - 4, cy + CELL_H - 12);
      g.lineStyle(1, 0x5ae678, 1).lineBetween(cx + CELL_W / 2 - 3, cy + CELL_H - 12, cx + CELL_W / 2 + 3, cy + CELL_H - 12);
      g.lineBetween(cx + CELL_W / 2, cy + CELL_H - 15, cx + CELL_W / 2, cy + CELL_H - 9);
      this.guides.push(g);
      const art = ANIMAL_ART[it.variant];
      const a = art.anims[it.anim];
      const sprite = this.add
        .image(cx + CELL_W / 2, cy + CELL_H - 12, art.key, a.frames[0])
        .setOrigin(art.anchor.x / art.canvas.w, art.anchor.y / art.canvas.h);
      this.guides.push(addText(this, cx + 5, cy + 4, art.id.toUpperCase(), { color: 0x2a2030, outline: false }));
      const info = addText(this, cx + 5, cy + 13, '', { color: 0x4a3a52, outline: false });
      this.guides.push(info);
      this.cells.push({ sprite, variant: it.variant, anim: it.anim, phase: (i * 0.37) % 1, info });
    });
    this.maxScroll = Math.max(0, TOP + Math.ceil(list.length / COLS) * CELL_H - GAME_HEIGHT + 4);
    this.status = addText(this, 4, 4, '', { color: 0xffe14d, scrollFactor: 0, depth: 10 });
    this.applyZoom();

    const kb = this.input.keyboard;
    kb?.on('keydown-Z', uniqueKeyEvents(() => {
      this.zoom = this.zoom === 1 ? 2 : this.zoom === 2 ? 3 : 1;
      this.applyZoom();
    }));
    kb?.on('keydown-F', uniqueKeyEvents(() => {
      this.flip = !this.flip;
    }));
    kb?.on('keydown-SPACE', uniqueKeyEvents(() => {
      this.paused = !this.paused;
    }));
    kb?.on('keydown-RIGHT', uniqueKeyEvents(() => {
      if (this.paused) this.clock += 1 / 8;
    }));
    kb?.on('keydown-ESC', uniqueKeyEvents(() => this.scene.start(SCENES.MENU)));
    this.input.on('wheel', (_p: unknown, _o: unknown, _dx: number, dy: number) => this.scrollBy(dy * 0.4));
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (p.isDown) this.scrollBy(-(p.y - p.prevPosition.y));
    });
  }

  private scrollBy(d: number): void {
    this.scrollY = Phaser.Math.Clamp(this.scrollY + d, 0, this.maxScroll);
    this.cameras.main.setScroll(0, this.scrollY);
  }

  private applyZoom(): void {
    for (const c of this.cells) c.sprite.setScale(this.zoom / ANIMAL_PPU);
  }

  update(_time: number, deltaMs: number): void {
    const dt = Math.min(0.05, deltaMs / 1000);
    if (!this.paused) this.clock += dt;
    const keys = this.input.keyboard?.createCursorKeys();
    if (keys?.down.isDown) this.scrollBy(160 * dt);
    if (keys?.up.isDown) this.scrollBy(-160 * dt);
    for (const c of this.cells) {
      const a = ANIMAL_ART[c.variant].anims[c.anim];
      const n = a.frames.length;
      const t = this.clock + c.phase * (n / a.fps);
      // Las que no se repiten se muestran enteras y esperan un poco antes de volver a empezar.
      const len = n / a.fps + (a.loop ? 0 : 0.6);
      let idx = Math.floor((a.loop ? t : t % len) * a.fps);
      idx = a.loop ? idx % n : Math.min(n - 1, idx);
      c.sprite.setFrame(a.frames[idx]).setFlipX(this.flip);
      c.info.setText(`${c.anim.toUpperCase()} ${idx + 1}/${n} · ${a.fps}${a.loop ? '' : ' · 1 VEZ'}`);
    }
    this.status.setText(`ANIMALES · ×${this.zoom}${this.zoom === 1 ? ' (EL DEL JUEGO)' : ''} · Z TAMAÑO · F VUELTA · ESPACIO PAUSA · ESC MENÚ`);
  }
}
