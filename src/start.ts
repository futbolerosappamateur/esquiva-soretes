import { menuFiles } from './assets/menuFiles';
import { prefetcher } from './assets/prefetch';
import { loadGameFont } from './graphics/gameFont';

/**
 * Lo primero que corre. Es chiquito: mientras bajan el motor y el juego
 * (main.ts), ya va trayendo los dibujos del menú y la letra. BootScene los
 * espera y abre el menú. (Los archivos del juego ya los pidió la página: ver
 * preloadGame en scripts/vite/plugins.mjs.)
 */
void prefetcher.now(menuFiles());
void loadGameFont();
void import('./main');
