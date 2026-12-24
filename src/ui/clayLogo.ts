import Phaser from 'phaser';
import logoArt from '../data/logoArt.json';
import { TEX } from '../graphics/keys';
import { fitToTexture } from '../graphics/renderScale';

/** Un paso de la animación (ver scripts/logo/capas-logo.mjs, PASOS). */
interface LogoStep {
  /** Cuánto sube el sorete (unidades). */
  up: number;
  /** Cuánto se ensancha y se estira el sorete, desde la base. */
  sx: number;
  sy: number;
  /** Tamaño de las chispas. */
  spark: number;
  /** Luz del farol: 1 prendido, menos es más tenue. */
  luz: number;
  /** Tamaño y opacidad de la sombra de apoyo. */
  sombra: number;
  sombraAlfa: number;
}

const LOGO = logoArt as typeof logoArt & { pasos: LogoStep[] };

/**
 * El logo de plastilina de la portada, por capas (art/source/marca/logo-principal.png,
 * separado por scripts/logo/capas-logo.mjs): la placa quieta y, encima, el
 * sorete que salta, sus chispas y la luz del farol que titila. La animación va
 * de a pasos, a 12 por segundo, como el stop-motion.
 *
 * Devuelve null si el atlas no se cargó (entonces va el logo provisional).
 */
export function addClayLogo(
  scene: Phaser.Scene,
  centerX: number,
  top: number,
  depth: number,
): { container: Phaser.GameObjects.Container; width: number; height: number } | null {
  if (!scene.textures.exists(TEX.logoArt)) return null;
  const container = scene.add.container(Math.round(centerX - LOGO.size.w / 2), top).setDepth(depth).setScrollFactor(0);
  const piece = (frame: string, x: number, y: number, ox: number, oy: number) =>
    fitToTexture(scene.add.image(x, y, TEX.logoArt, frame).setOrigin(ox, oy));

  const plate = piece('placa', 0, 0, 0, 0);
  const shadow = piece('sombra', LOGO.sombra.x, LOGO.sombra.y, 0.5, 0.5);
  const sorete = piece('sorete', LOGO.sorete.x, LOGO.sorete.y, LOGO.sorete.ox, LOGO.sorete.oy);
  const sparks = LOGO.chispas.map((c, k) => piece(`chispa${k}`, c.x, c.y, c.ox, c.oy));
  const dim = piece('farol-tenue', LOGO.farolTenue.x, LOGO.farolTenue.y, 0, 0).setAlpha(0);
  const glow = piece('brillo', LOGO.brillo.x, LOGO.brillo.y, 0.5, 0.5).setBlendMode(Phaser.BlendModes.ADD);
  container.add([plate, shadow, sorete, ...sparks, dim, glow]);

  // Todas las piezas comparten la escala del dibujo (píxeles del atlas → unidades).
  const base = plate.scaleX;
  let step = 0;
  const show = () => {
    const p = LOGO.pasos[step];
    sorete.setScale(base * p.sx, base * p.sy).setY(LOGO.sorete.y - p.up);
    sparks.forEach((s, k) => {
      const c = LOGO.chispas[k];
      // Crecen y se abren un poco hacia su lado (como en la portada: 60 % de su ancho).
      s.setScale(base * p.spark).setX(c.x + (p.spark - 1) * 0.6 * s.width * base * c.lado);
    });
    dim.setAlpha(1 - p.luz);
    glow.setAlpha(0.3 + 0.55 * p.luz);
    shadow.setScale(base * p.sombra).setAlpha(p.sombraAlfa);
  };
  show();
  const timer = scene.time.addEvent({
    delay: 1000 / LOGO.fps,
    loop: true,
    callback: () => {
      step = (step + 1) % LOGO.pasos.length;
      show();
    },
  });
  container.once(Phaser.GameObjects.Events.DESTROY, () => timer.remove());
  return { container, width: LOGO.size.w, height: LOGO.size.h };
}
