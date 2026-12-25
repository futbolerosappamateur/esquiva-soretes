import Phaser from 'phaser';
import { audio } from '../audio/AudioManager';
import { GAME_WIDTH, SCENES } from '../config/constants';
import { UI_COLORS } from '../config/palette';
import { TEXTS2 } from '../config/texts';
import { formatThousands } from '../core/math';
import { buyItem, canBuy, itemCount, setItemAtHome } from '../core/progress';
import { saveStore } from '../core/save';
import { ITEMS, type ItemDef } from '../data/shop';
import { ICON_FRAMES } from '../graphics/keys';
import { addIcon, addPanelImage } from '../graphics/textures/uiTextures';
import { isTouchPrimary } from '../input/device';
import { uniqueKeyEvents } from '../input/keyEvents';
import { online, type PurchaseResult } from '../social/onlineSession';
import { Button } from '../ui/Button';
import { addDim, addPanel } from '../ui/Panel';
import { addText } from '../ui/text';

const CARD = { w: 108, h: 154, gap: 6, top: 48 };
/** Filas por las que se mueve el teclado: comprar, llevar o dejar, y volver. */
const ROWS = { buy: 0, carry: 1, back: 2 } as const;

interface Card {
  item: ItemDef;
  frame: Phaser.GameObjects.Image;
  icon: Phaser.GameObjects.Image;
  stock: Phaser.GameObjects.BitmapText;
  buy: Button;
  carry: Button;
}

/** Abre la tienda encima de `scene` (que queda en pausa) y avisa al cerrarla. */
export function openShop(scene: Phaser.Scene, onClose: () => void): void {
  audio.play('select');
  scene.events.once(Phaser.Scenes.Events.RESUME, onClose);
  scene.scene.launch(SCENES.SHOP, { from: scene.scene.key });
  scene.scene.pause();
}

/**
 * La tienda del barrio (superpuesta al mapa o a la selección de personaje):
 * los objetos que ayudan, cuántos hay de cada uno y cuáles se llevan. Con un
 * perfil local la compra es en el acto; con uno online la hace el servidor.
 */
export class ShopScene extends Phaser.Scene {
  private from: string = SCENES.WORLD_MAP;
  private cards: Card[] = [];
  private col = 0;
  private row: number = ROWS.buy;
  /** Hay una compra online en camino. */
  private busy = false;
  private coins!: Phaser.GameObjects.BitmapText;
  private coinIcon!: Phaser.GameObjects.Image;
  private message!: Phaser.GameObjects.BitmapText;
  private back!: Button;

  constructor() {
    super(SCENES.SHOP);
  }

  init(data: { from?: string }): void {
    this.from = data?.from ?? SCENES.WORLD_MAP;
    this.cards = [];
    this.col = 0;
    this.row = ROWS.buy;
    this.busy = false;
  }

  create(): void {
    const cx = GAME_WIDTH / 2;
    const t = TEXTS2.shop;
    // El panel tapa casi toda la pantalla: el velo, bien oscuro, para que no asome lo de atrás por los bordes.
    addDim(this, 0.94);
    addPanel(this, cx, 135, 472, 262);
    addText(this, 16, 11, t.title, { scale: 2, color: UI_COLORS.yellow });
    this.coins = addText(this, GAME_WIDTH - 18, 11, '', { scale: 2, color: UI_COLORS.yellow, origin: [1, 0] });
    this.coinIcon = addIcon(this, 0, 21, ICON_FRAMES.coin, 1.5);
    addText(this, 17, 34, t.rule, { outline: false, color: UI_COLORS.cream });

    ITEMS.forEach((item, i) => this.cards.push(this.buildCard(item, i)));
    this.message = addText(this, cx, 205, '', { origin: [0.5, 0] });
    this.back = new Button(this, cx, 228, t.back, { width: 130, height: 18, onClick: () => this.close() });
    this.back.onHover = () => this.focus(this.col, ROWS.back);
    if (!isTouchPrimary()) addText(this, cx, 244, t.keysHint, { outline: false, color: 0x8a7f96, origin: [0.5, 0] });

    this.input.keyboard?.on('keydown', uniqueKeyEvents((e: KeyboardEvent) => this.onKey(e)));
    // Si llega el estado de la cuenta con la tienda abierta, los números se ponen al día.
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, saveStore.onChange(() => this.refresh()));
    this.refresh();
    this.focus(0, ROWS.buy, false);
  }

  private buildCard(item: ItemDef, i: number): Card {
    const t = TEXTS2.shop;
    const x = Math.round((GAME_WIDTH - (ITEMS.length * CARD.w + (ITEMS.length - 1) * CARD.gap)) / 2 + i * (CARD.w + CARD.gap) + CARD.w / 2);
    const top = CARD.top;
    const frame = addPanelImage(this, x, top + CARD.h / 2, CARD.w, CARD.h);
    const icon = addIcon(this, x, top + 22, item.icon, 2);
    addText(this, x, top + 41, item.name, { color: UI_COLORS.yellow, origin: [0.5, 0] });
    // Hasta tres renglones.
    addText(this, x, top + 53, item.effect, { outline: false, color: UI_COLORS.cream, origin: [0.5, 0], align: 'center', maxWidth: CARD.w - 10 });
    const how = item.usage === 'auto' ? t.auto : isTouchPrimary() ? t.touchButton : t.key;
    addText(this, x, top + 88, how, { outline: false, color: UI_COLORS.celeste, origin: [0.5, 0] });
    const stock = addText(this, x, top + 99, '', { origin: [0.5, 0] });
    const buy = new Button(this, x, top + 120, `${t.buy} ${item.price}`, { width: 88, height: 17, icon: ICON_FRAMES.coin, onClick: () => void this.buy(i) });
    const carry = new Button(this, x, top + 139, '', { width: 88, height: 16, onClick: () => this.toggleCarry(i) });
    buy.onHover = () => this.focus(i, ROWS.buy);
    carry.onHover = () => this.focus(i, ROWS.carry);
    return { item, frame, icon, stock, buy, carry };
  }

  /** Pone al día monedas, cantidades y botones. */
  private refresh(): void {
    const t = TEXTS2.shop;
    const save = saveStore.get();
    this.coins.setText(formatThousands(save.wallet.coins));
    // El ícono va pegado al número, que cambia de ancho.
    this.coinIcon.setX(Math.round(this.coins.x - this.coins.width - 9));
    for (const c of this.cards) {
      const n = itemCount(save, c.item.id);
      c.stock.setText(`${t.have} ${n}`).setTint(n > 0 ? UI_COLORS.green : UI_COLORS.gray);
      // Se puede tocar igual aunque no alcance: así dice cuántas monedas faltan.
      c.buy.container.setAlpha(canBuy(save, c.item.id) === 'ok' && !this.busy ? 1 : 0.55);
      c.carry.setText(`${t.carry}: ${save.items.home.includes(c.item.id) ? t.no : t.yes}`);
      c.carry.setEnabled(n > 0);
    }
  }

  private focus(col: number, row: number, sound = true): void {
    const n = this.cards.length;
    const nextCol = ((col % n) + n) % n;
    const nextRow = Phaser.Math.Clamp(row, ROWS.buy, ROWS.back);
    if (sound && (nextCol !== this.col || nextRow !== this.row)) audio.play('click');
    this.col = nextCol;
    this.row = nextRow;
    this.cards.forEach((c, i) => {
      const on = i === nextCol && nextRow !== ROWS.back;
      c.frame.setTint(on ? 0xfff0b0 : 0xffffff);
      c.buy.setFocused(on && nextRow === ROWS.buy);
      c.carry.setFocused(on && nextRow === ROWS.carry);
    });
    this.back.setFocused(nextRow === ROWS.back);
  }

  private onKey(e: KeyboardEvent): void {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.focus(this.col - 1, this.row);
    else if (e.code === 'ArrowRight' || e.code === 'KeyD') this.focus(this.col + 1, this.row);
    else if (e.code === 'ArrowUp' || e.code === 'KeyW') this.focus(this.col, this.row - 1);
    else if (e.code === 'ArrowDown' || e.code === 'KeyS') this.focus(this.col, this.row + 1);
    else if (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space') {
      if (this.row === ROWS.back) this.back.activate();
      else if (this.row === ROWS.buy) this.cards[this.col].buy.activate();
      else this.cards[this.col].carry.activate();
    } else if (e.code === 'KeyL') this.cards[this.col].carry.activate();
    else if (e.code === 'Escape' || e.code === 'Backspace' || e.code === 'KeyT') this.close();
  }

  private async buy(i: number): Promise<void> {
    if (this.busy) return;
    const { item } = this.cards[i];
    let result: PurchaseResult = canBuy(saveStore.get(), item.id);
    if (result === 'ok') {
      if (saveStore.activeProfile().online) {
        this.busy = true;
        this.say(TEXTS2.shop.buying, UI_COLORS.cream);
        this.refresh();
        result = await online.buyItem(item.id);
        this.busy = false;
        // Mientras tanto pudo cerrar la tienda.
        if (!this.scene.isActive()) return;
      } else result = saveStore.update((s) => buyItem(s, item.id));
    }
    this.refresh();
    this.showResult(i, result);
  }

  private showResult(i: number, result: PurchaseResult): void {
    const t = TEXTS2.shop;
    const { item, icon } = this.cards[i];
    if (result === 'ok') {
      audio.play('coin');
      audio.play('bonus');
      const full = icon.scaleX;
      this.tweens.killTweensOf(icon);
      this.tweens.add({ targets: icon, scale: { from: full * 1.5, to: full }, duration: 260, ease: 'Back.easeOut' });
      this.say(`${t.bought}: ${item.name}`, UI_COLORS.green);
      return;
    }
    audio.play('lifeLost');
    const missing = item.price - saveStore.get().wallet.coins;
    const texts: Record<Exclude<PurchaseResult, 'ok'>, string> = {
      coins: missing > 0 ? `${t.missing} ${missing} ${t.coins}` : t.syncing,
      full: t.full,
      offline: t.offline,
      session: t.noSession,
      error: t.error,
    };
    this.say(texts[result], UI_COLORS.orange);
  }

  private toggleCarry(i: number): void {
    const { item } = this.cards[i];
    const atHome = !saveStore.get().items.home.includes(item.id);
    saveStore.update((s) => setItemAtHome(s, item.id, atHome));
    this.refresh();
    this.say(`${item.name}: ${atHome ? TEXTS2.shop.staysHome : TEXTS2.shop.comesAlong}`, UI_COLORS.cream);
  }

  private say(text: string, color: number): void {
    this.message.setText(text).setTint(color);
  }

  private close(): void {
    this.scene.resume(this.from);
    this.scene.stop();
  }
}
