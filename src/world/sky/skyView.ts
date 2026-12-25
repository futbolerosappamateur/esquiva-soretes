import type Phaser from 'phaser';
import { DEPTH } from '../../config/constants';
import type { EnvironmentDef, SkyKind } from '../../data/environments';
import { TEX } from '../../graphics/keys';
import { displayScaleOf } from '../../graphics/renderScale';
import { CITY_PERIOD, CITY_TOP, CLOUDS, cityX, cloudX, MOON, starAlpha, starSpots, SUN, type CloudLayer, type CloudSpot, type StarSpot } from './skyMath';

/** Color de las nubes y de la ciudad según la luz (0xffffff = como están dibujadas). */
const LIGHT: Record<SkyKind, Record<CloudLayer | 'city', number>> = {
  day: { near: 0xffffff, far: 0xe6f1fa, city: 0xffffff },
  dusk: { near: 0xffdcc4, far: 0xf6c2b4, city: 0xf4d0bd },
  night: { near: 0x47437c, far: 0x353163, city: 0xffffff },
  overcast: { near: 0xc3c9d1, far: 0xaab3bd, city: 0xc6ccd3 },
};

/** El cielo de plastilina: fondo, estrellas, luna o sol, nubes que pasan y la ciudad a lo lejos. */
export class ClaySky {
  private seconds = 0;
  private readonly clouds: { img: Phaser.GameObjects.Image; spot: CloudSpot }[];
  private readonly city: Phaser.GameObjects.Image[];
  /** Sólo las que titilan: las demás quedan quietas. */
  private readonly twinkling: { img: Phaser.GameObjects.Image; star: StarSpot }[] = [];

  constructor(scene: Phaser.Scene, env: EnvironmentDef, cityKey: string) {
    const light = LIGHT[env.sky];
    const fixed = (key: string, x: number, y: number, depth: number, frame?: string): Phaser.GameObjects.Image =>
      scene.add.image(x, y, key, frame).setScale(displayScaleOf(scene.textures.get(key))).setScrollFactor(0).setDepth(depth);
    fixed(TEX.claySky(env.sky), 0, 0, DEPTH.sky).setOrigin(0);
    if (env.sky === 'night') {
      for (const star of starSpots()) {
        const img = fixed(TEX.claySkyThings, star.x, star.y, DEPTH.sky + 1, star.frame);
        if (star.twinkle > 0) this.twinkling.push({ img, star });
      }
      fixed(TEX.claySkyThings, MOON.x, MOON.y, DEPTH.sky + 2, 'luna');
    } else if (env.sky === 'dusk') fixed(TEX.claySkyThings, SUN.x, SUN.y, DEPTH.sky + 2, 'sol');
    this.clouds = CLOUDS.map((spot) => ({
      spot,
      img: fixed(TEX.claySkyThings, 0, spot.y, DEPTH.clouds + (spot.layer === 'near' ? 1 : 0), spot.frame).setOrigin(0).setTint(light[spot.layer]),
    }));
    this.city = [0, 1].map(() => fixed(cityKey, 0, CITY_TOP, DEPTH.skyline).setOrigin(0).setTint(light.city));
    this.update(0, 0);
  }

  update(dt: number, scrollX: number): void {
    this.seconds += dt;
    for (const { img, spot } of this.clouds) img.x = cloudX(spot, scrollX, this.seconds);
    const x = cityX(scrollX);
    this.city.forEach((img, i) => (img.x = x + i * CITY_PERIOD));
    for (const { img, star } of this.twinkling) img.setAlpha(starAlpha(star, this.seconds));
  }
}

/** El cielo de plastilina del ambiente, o null si faltan dibujos (queda el provisional). */
export function addClaySky(scene: Phaser.Scene, env: EnvironmentDef): ClaySky | null {
  const cityKey = env.nightFacades ? TEX.clayCityNight : TEX.clayCity;
  const keys = [TEX.claySky(env.sky), TEX.claySkyThings, cityKey];
  return keys.every((key) => scene.textures.exists(key)) ? new ClaySky(scene, env, cityKey) : null;
}
