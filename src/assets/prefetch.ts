import { versioned } from './versions';

/**
 * Lo que va a hacer falta más adelante se va trayendo de antemano: queda en la
 * memoria del navegador, sin ocupar la placa de video, y cuando una escena lo
 * pide ya está. Si algo falla, la escena lo baja por su cuenta.
 *
 *  - `now`: ya mismo y todos juntos. Los dibujos del menú, mientras llega el
 *    juego (start.ts): hasta tenerlos no hay nada que mostrar.
 *  - `add`: en orden y de a pocos. El mapa, los personajes, la gente y los
 *    niveles, mientras se mira el menú. Espera cuando una escena baja algo que
 *    necesita en el momento (`hold`).
 */

/** Cuántos a la vez en la fila: los navegadores abren hasta seis conexiones, y alguna tiene que quedar libre. */
const AT_ONCE = 4;

interface Wanted {
  url: string;
  done: () => void;
}

export class Prefetcher {
  private readonly queue: Wanted[] = [];
  private readonly asked = new Map<string, Promise<void>>();
  private active = 0;
  private holds = 0;

  constructor(private readonly get: (url: string) => Promise<unknown>) {}

  /** Los pide ya mismo (los repetidos, no). Se cumple cuando terminaron todos, hayan llegado o no. */
  now(urls: Iterable<string>): Promise<void> {
    return this.ask(urls, (file) => this.start(file));
  }

  /** Los anota al final de la fila (los repetidos, no). Se cumple cuando terminaron todos, hayan llegado o no. */
  add(urls: Iterable<string>): Promise<void> {
    const all = this.ask(urls, (file) => this.queue.push(file));
    this.next();
    return all;
  }

  /** Frena la fila (lo que ya está bajando sigue). Devuelve cómo soltarla. */
  hold(): () => void {
    this.holds++;
    let held = true;
    return () => {
      if (!held) return;
      held = false;
      this.holds--;
      this.next();
    };
  }

  private ask(urls: Iterable<string>, how: (file: Wanted) => void): Promise<void> {
    const wanted = [...new Set(urls)].map((url) => {
      let file = this.asked.get(url);
      if (!file) {
        file = new Promise<void>((done) => how({ url, done }));
        this.asked.set(url, file);
      }
      return file;
    });
    return Promise.all(wanted).then(() => undefined);
  }

  private start({ url, done }: Wanted): void {
    this.active++;
    this.get(url)
      // No queda anotado: la próxima vez se vuelve a intentar.
      .catch(() => this.asked.delete(url))
      .finally(() => {
        this.active--;
        done();
        this.next();
      });
  }

  private next(): void {
    while (this.holds === 0 && this.active < AT_ONCE && this.queue.length > 0) this.start(this.queue.shift()!);
  }
}

export const prefetcher = new Prefetcher((url) => fetch(versioned(url)).then((r) => r.arrayBuffer()));
