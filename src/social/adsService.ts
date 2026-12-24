import { AdLog } from '../core/adLog';
import { AD_TUNING, HOUSE_ADS, type Ad, type AdFormat } from '../data/ads';
import { ONLINE_CONFIG } from './config';
import { online } from './onlineSession';

/**
 * Avisos de las carteleras: los de la casa, más los que el servidor tenga
 * activos (tabla `ads`, ver docs/PUBLICIDAD.md), y el envío de cuántas veces
 * se vio cada uno. Sin modo online o sin conexión, salen los de la casa y no
 * se manda nada.
 *
 * Las imágenes vienen siempre de nuestro propio almacenamiento: el servidor
 * manda la ruta, nunca una dirección. Así ningún anunciante puede poner algo
 * que siga a los chicos que juegan.
 */
export interface ServerAds {
  ads: Ad[];
  /** Avisos de la casa apagados desde el servidor. */
  houseOff: string[];
}

/** Carpeta pública del almacenamiento de Supabase con las imágenes de los avisos. */
export const AD_BUCKET = 'avisos';
const ID = /^[a-z0-9-]{3,40}$/;
const PATH = /^[a-z0-9][a-z0-9/_-]*\.(webp|png|jpg)$/;
const FORMATS: AdFormat[] = ['2x1', '2x3'];
/** Tandas que se mandan de una vez, como mucho. */
const MAX_BATCHES = 5;

/** Lee la respuesta del servidor y descarta lo que no tenga la forma esperada. */
export function readServerAds(raw: unknown, baseUrl: string): ServerAds {
  const data = (raw ?? {}) as { ads?: unknown; houseOff?: unknown };
  const ads: Ad[] = [];
  for (const item of Array.isArray(data.ads) ? data.ads : []) {
    const a = (item ?? {}) as { id?: unknown; label?: unknown; perLevel?: unknown; barrios?: unknown; images?: Record<string, unknown> };
    if (typeof a.id !== 'string' || !ID.test(a.id) || typeof a.label !== 'string') continue;
    const art: Ad['art'] = {};
    for (const f of FORMATS) {
      const path = a.images?.[f];
      if (typeof path === 'string' && PATH.test(path)) art[f] = { url: `${baseUrl}/storage/v1/object/public/${AD_BUCKET}/${path}` };
    }
    if (Object.keys(art).length === 0) continue;
    const barrios = Array.isArray(a.barrios) ? a.barrios.filter((b): b is string => typeof b === 'string') : [];
    const perLevel = Number.isInteger(a.perLevel) ? Math.min(AD_TUNING.maxPerLevel, Math.max(1, a.perLevel as number)) : 1;
    ads.push({ id: a.id, label: a.label, house: false, perLevel, art, ...(barrios.length ? { barrios } : {}) });
  }
  const houseOff = (Array.isArray(data.houseOff) ? data.houseOff : []).filter((id): id is string => typeof id === 'string');
  return { ads, houseOff };
}

type Call = (fn: string, args?: Record<string, unknown>) => Promise<unknown>;

export class AdsService {
  private server: ServerAds = { ads: [], houseOff: [] };
  private sending = false;

  constructor(
    /** Pedido al servidor, o null si no hay modo online. */
    private readonly call: Call | null,
    private readonly baseUrl: string,
    readonly log = new AdLog(),
  ) {}

  /** Lo que puede salir en las carteleras. Si se apagaron todos los de la casa, quedan igual: nunca hay una cartelera vacía. */
  get inventory(): Ad[] {
    const own = HOUSE_ADS.filter((a) => !this.server.houseOff.includes(a.id));
    return [...(own.length ? own : HOUSE_ADS), ...this.server.ads];
  }

  /** Al abrir el juego: trae los avisos activos y manda las vistas que habían quedado sin enviar. */
  async start(): Promise<void> {
    if (!this.call) return;
    try {
      this.server = readServerAds(await this.call('get_active_ads'), this.baseUrl);
    } catch {
      return; // Sin conexión o sin la migración: siguen los de la casa.
    }
    await this.flush();
  }

  viewed(ad: Ad, barrioId: string): void {
    this.log.add(ad.id, barrioId);
  }

  /** Manda los totales pendientes. Si algo falla, quedan para la próxima. */
  async flush(): Promise<void> {
    if (!this.call || this.sending) return;
    this.sending = true;
    try {
      for (let k = 0; k < MAX_BATCHES; k++) {
        const batch = this.log.pending();
        if (batch.length === 0) return;
        await this.call('add_ad_views', { p_views: batch });
        this.log.confirm(batch);
      }
    } catch {
      // Se reintenta al terminar el próximo nivel.
    } finally {
      this.sending = false;
    }
  }
}

export const ads = new AdsService(ONLINE_CONFIG.configured ? (fn, args) => online.publicCall(fn, args) : null, ONLINE_CONFIG.url);
