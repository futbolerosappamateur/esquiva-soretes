import Phaser from 'phaser';
import { prefetcher } from '../assets/prefetch';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/constants';
import { UI_COLORS } from '../config/palette';
import { addText } from './text';

/** Cuánto se espera antes de avisar: con buena conexión no se llega a ver (ms). */
const PATIENCE = 400;

/**
 * Si lo que pidió la escena tarda en bajar, lo dice, con el porcentaje, en vez
 * de dejar la pantalla vacía. Va al final del preload y se va solo. Mientras
 * tanto, lo que se estaba adelantando para después espera.
 */
export function showSlowLoading(scene: Phaser.Scene): void {
  const { load } = scene;
  if (load.list.size === 0) return;
  const release = prefetcher.hold();
  load.once(Phaser.Loader.Events.COMPLETE, release);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, release);
  let label: Phaser.GameObjects.BitmapText | null = null;
  const refresh = () => label?.setText(`CARGANDO... ${Math.round(load.progress * 100)} %`);
  const timer = scene.time.delayedCall(PATIENCE, () => {
    label = addText(scene, GAME_WIDTH / 2, GAME_HEIGHT / 2, '', { color: UI_COLORS.cream, origin: 0.5, scrollFactor: 0 });
    refresh();
  });
  load.on(Phaser.Loader.Events.PROGRESS, refresh);
  load.once(Phaser.Loader.Events.COMPLETE, () => {
    load.off(Phaser.Loader.Events.PROGRESS, refresh);
    timer.remove(false);
    label?.destroy();
  });
}
