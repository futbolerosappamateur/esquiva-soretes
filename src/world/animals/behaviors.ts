import { ANIMAL_TUNING, CHASE_TUNING, animDuration } from '../../data/animals';
import { LAYOUT } from '../../config/constants';
import {
  dist,
  dogThreat,
  emitSound,
  freeSpot,
  inGap,
  moveToward,
  nearest,
  playerDist,
  rangeOf,
  reachOf,
  type Animal,
  type AnimalWorld,
} from './animalCore';

/**
 * Comportamientos de cada rol: máquinas de estados sencillas con sensores de
 * cercanía (el pibe, perros, gatos, pájaros) y eventos (un ladrido espanta a
 * las palomas). Cada animal hace sólo lo que su dibujo tiene animado.
 */
export function stepAnimal(a: Animal, dt: number, w: AnimalWorld): void {
  if (a.done) return;
  a.t += dt;
  a.animT += dt * a.animRate;
  a.soundCooldown -= dt;
  switch (a.role) {
    case 'paseador':
      return stepWalker(a, dt, w);
    case 'dormilon':
      return stepSleeper(a, dt, w);
    case 'jugueton':
      return stepKitten(a, dt, w);
    case 'miron':
      return stepWatcher(a, dt, w);
    case 'escapista':
      return stepBolter(a, dt, w);
    case 'ladrador':
      return stepBarker(a, dt, w);
    case 'guardian':
      return stepGuard(a, dt, w);
    case 'bandada':
    case 'saltarin':
      return stepBird(a, dt, w);
    case 'escurridiza':
      return stepRat(a, dt, w);
    case 'trepadora':
      return stepLizard(a, dt, w);
  }
}

/** El pibe espanta, alerta o despierta a este animal (y a los de su grupo). */
export function scareAnimal(a: Animal, fromX: number, delay = 0): void {
  if (a.done || a.scare) return;
  a.scare = { fromX, delay };
}

const R = (w: AnimalWorld, lo: number, hi: number) => rangeOf(() => w.random(), [lo, hi]);

// ---------------------------------------------------------------------------
// Gatos y la perrita que pasean
// ---------------------------------------------------------------------------

function stepWalker(a: Animal, dt: number, w: AnimalWorld): void {
  const isDog = a.species === 'perro';
  const t = a.tuning;
  const p = w.player;
  const pd = playerDist(a, w);
  if (pd > 150) a.memo.met = 0;

  // Un perro que corre o ladra: el gato busca refugio junto a la pared y mira desde ahí.
  if (!isDog && a.state !== 'refugio' && a.state !== 'vigilar') {
    const dog = nearest(a, w, ['perro'], dogThreat);
    if ((dog && dog.d < 80) || a.scare) {
      const fromX = dog ? dog.o.x : (a.scare?.fromX ?? a.x);
      a.scare = null;
      a.memo.lookX = fromX;
      const away = a.x >= fromX ? 1 : -1;
      a.targetX = a.x + away * R(w, 25, 45);
      a.targetY = R(w, ANIMAL_TUNING.wallBand[0], ANIMAL_TUNING.wallBand[1]);
      a.setState('refugio', 3);
    }
  } else if (isDog) a.scare = null;

  // Primer encuentro con el pibe: cada uno reacciona según su carácter.
  const reactable = a.state === 'caminar' || a.state === 'parar' || a.state === 'olfatear';
  if (p && reactable && !a.memo.met && pd < reachOf(a, w)) {
    a.memo.met = 1;
    if (a.temper === 'amistoso') {
      a.setState('acercarse', 5);
      if (!isDog) emitSound(a, w, 'meow');
    } else if (a.temper === 'timido') {
      a.setState('alejarse', R(w, 1.4, 2.4));
      if (!isDog && w.random() < 0.4) emitSound(a, w, 'meow');
    } else if (w.random() < 0.5) {
      a.memo.lookX = p.x;
      a.setState('mirar', R(w, 0.8, 1.6));
    }
  }

  switch (a.state) {
    case 'inicio':
      a.setState(w.random() < 0.6 ? 'caminar' : 'parar', R(w, 1, 3));
      planWalk(a, w);
      return;
    case 'caminar': {
      a.play('caminar', a.gaitRate('caminar', t.walk));
      const moved = moveToward(a, w, a.targetX, a.targetY, t.walk, dt);
      // Los gatos cazadores se quedan mirando a un pájaro; la perrita va a olfatear un sorete.
      if (!isDog && a.memo.hunter) {
        const bird = nearest(a, w, ['paloma', 'gorrion'], (o) => o.z < 2);
        if (bird && bird.d < 65) {
          a.memo.lookX = bird.o.x;
          a.setState('acechar', R(w, 1.8, 3.6));
          return;
        }
      }
      if (isDog) {
        const smell = w.smells.find((s) => Math.abs(s.x - a.x) < 34 && Math.abs(s.y - a.y) < 18 && Math.sign(s.x - a.x) === a.dir);
        if (smell && !a.memo.sniffed) {
          a.memo.sniffed = 1;
          a.targetX = smell.x - a.dir * 10;
          a.targetY = smell.y;
          a.setState('ir-a-olfatear', 3);
          return;
        }
        const other = nearest(a, w, ['perro']);
        if (other && other.d < 46 && !a.memo.greetedDog) {
          a.memo.greetedDog = 1;
          a.face(other.o.x);
          emitSound(a, w, 'woof');
          a.setState('olfatear', R(w, 1, 2));
          return;
        }
      }
      if (moved < 0.01 || a.t > a.timer || Math.abs(a.x - a.targetX) < 1) {
        if (isDog && w.random() < 0.45) a.setState('olfatear', R(w, 1.2, 2.8));
        else a.setState('parar', R(w, 1, 4));
      }
      return;
    }
    case 'ir-a-olfatear':
      a.play('caminar', a.gaitRate('caminar', t.walk));
      if (moveToward(a, w, a.targetX, a.targetY, t.walk, dt) < 0.01 || a.t > a.timer) a.setState('olfatear', R(w, 1.5, 3));
      return;
    case 'olfatear':
      a.vx = 0;
      a.play(isDog ? 'olfatear' : 'quieto');
      if (a.t > a.timer) {
        a.setState('caminar', R(w, 2, 6));
        planWalk(a, w);
      }
      return;
    case 'parar':
      a.vx = 0;
      a.play('quieto');
      if (a.t > a.timer) {
        if (w.random() < 0.35) a.dir = a.dir === 1 ? -1 : 1;
        a.setState('caminar', R(w, 2, 6));
        planWalk(a, w);
      }
      return;
    case 'acercarse': {
      if (!p || pd > 110 || a.t > a.timer) {
        a.setState('parar', R(w, 1, 2));
        return;
      }
      const near = isDog ? 24 : 16;
      if (pd <= near) {
        a.memo.lookX = p.x;
        if (isDog) {
          a.setState('saludar', 0.45);
          emitSound(a, w, 'woof');
        } else a.setState('mirar', R(w, 2, 4));
        return;
      }
      a.play('caminar', a.gaitRate('caminar', t.walk * 1.2));
      moveToward(a, w, p.x - Math.sign(p.x - a.x) * (near - 2), p.y + (a.y > p.y ? 3 : -3), t.walk * 1.2, dt);
      return;
    }
    case 'saludar':
      // La perrita da un saltito de contenta.
      a.vx = 0;
      a.play('saltito');
      a.z = 5 * Math.sin(Math.min(1, a.t / a.timer) * Math.PI);
      if (a.t >= a.timer) {
        a.z = 0;
        a.setState('mirar', R(w, 1.5, 3));
      }
      return;
    case 'mirar':
      a.vx = 0;
      a.play('quieto');
      if (a.memo.lookX !== undefined) a.face(a.memo.lookX);
      if (p && a.temper === 'amistoso' && pd < 34) {
        a.memo.lookX = p.x;
        a.timer = Math.max(a.timer, a.t + 0.5);
      }
      if (a.t > a.timer) {
        a.setState('caminar', R(w, 2, 6));
        planWalk(a, w);
      }
      return;
    case 'alejarse': {
      const from = p ? p.x : a.x - a.dir;
      const away = a.x >= from ? 1 : -1;
      a.play('caminar', a.gaitRate('caminar', t.flee));
      moveToward(a, w, a.x + away * 40, a.y + (a.y > 170 ? 8 : -8), t.flee, dt);
      if (a.t > a.timer) {
        a.memo.lookX = from;
        a.setState('mirar', R(w, 1, 2));
      }
      return;
    }
    case 'refugio':
      a.play('caminar', a.gaitRate('caminar', t.flee));
      if (moveToward(a, w, a.targetX, a.targetY, t.flee, dt) < 0.01 || a.t > a.timer) a.setState('vigilar', R(w, 3, 6));
      return;
    case 'vigilar': {
      // Desde la pared, mira al perro hasta que se va.
      a.vx = 0;
      a.play('quieto');
      const dog = nearest(a, w, ['perro']);
      if (dog && dog.d < 110) {
        a.face(dog.o.x);
        a.timer = Math.max(a.timer, a.t + 0.4);
      } else if (a.memo.lookX !== undefined) a.face(a.memo.lookX);
      if (a.t > a.timer) {
        a.setState('caminar', R(w, 2, 5));
        planWalk(a, w);
      }
      return;
    }
    case 'acechar': {
      // Un gato que mira fijo a una paloma; a veces se acerca despacito (y la paloma se va).
      const bird = nearest(a, w, ['paloma', 'gorrion'], (o) => o.z < 2);
      if (!bird || bird.d > 90) {
        a.setState('parar', R(w, 0.6, 1.5));
        return;
      }
      a.face(bird.o.x);
      if (a.t < a.timer) {
        a.vx = 0;
        a.play('quieto');
      } else {
        a.play('caminar', a.gaitRate('caminar', t.walk * 0.6));
        moveToward(a, w, bird.o.x, bird.o.y, t.walk * 0.6, dt);
        if (a.t > a.timer + 4) a.setState('parar', 1);
      }
      return;
    }
  }
}

function planWalk(a: Animal, w: AnimalWorld): void {
  if (w.random() < 0.3) a.dir = a.dir === 1 ? -1 : 1;
  a.targetX = a.x + a.dir * R(w, 30, 120);
  const [y0, y1] = ANIMAL_TUNING.groundBand;
  a.targetY = Math.max(y0 + 6, Math.min(y1 - 4, a.y + R(w, -16, 16)));
  if (inGap(w, a.targetX, 8)) {
    a.dir = a.dir === 1 ? -1 : 1;
    a.targetX = a.x + a.dir * R(w, 30, 80);
  }
  if (a.timer <= 0) a.timer = R(w, 2, 6);
}

// ---------------------------------------------------------------------------
// El gato dormilón
// ---------------------------------------------------------------------------

function stepSleeper(a: Animal, _dt: number, w: AnimalWorld): void {
  const p = w.player;
  const pd = playerDist(a, w);
  const dog = nearest(a, w, ['perro']);
  const disturbed = (p && pd < reachOf(a, w, 42)) || (dog && dog.d < 60) || !!a.scare;
  a.scare = null;
  a.vx = 0;
  switch (a.state) {
    case 'inicio':
      a.setState('dormir');
      return;
    case 'dormir':
      a.play('dormir');
      if (disturbed) a.setState('despertar');
      return;
    case 'despertar':
      a.play('despertar');
      if (a.animDone) a.setState(w.random() < 0.55 ? 'estirarse' : 'sentado', R(w, 5, 9));
      return;
    case 'estirarse':
      a.play('estirarse');
      if (a.animDone) a.setState('sentado', R(w, 5, 9));
      return;
    case 'sentado':
      a.play('sentado');
      if (disturbed) {
        if (dog && dog.d < 110) a.face(dog.o.x);
        else if (p) a.face(p.x);
        a.timer = Math.max(a.timer, a.t + 4);
      }
      if (a.t > a.timer) a.setState('acostarse');
      return;
    case 'acostarse':
      a.play('acostarse');
      if (a.animDone) a.setState('dormir');
      return;
  }
}

// ---------------------------------------------------------------------------
// El gatito juguetón
// ---------------------------------------------------------------------------

function stepKitten(a: Animal, dt: number, w: AnimalWorld): void {
  const p = w.player;
  a.memo.cool = (a.memo.cool ?? 0) - dt;
  a.scare = null;
  switch (a.state) {
    case 'inicio':
      a.setState('agazapado');
      return;
    case 'agazapado': {
      a.vx = 0;
      a.play('agazapado');
      const bird = nearest(a, w, ['paloma', 'gorrion'], (o) => o.z < 2);
      if (bird && bird.d < 58 && a.memo.cool <= 0) {
        a.memo.lookX = bird.o.x;
        a.setState('acechar', R(w, 0.6, 1.4));
        return;
      }
      if (p && playerDist(a, w) < 44 && a.memo.cool <= 0 && w.random() < 0.6) {
        a.face(p.x);
        a.memo.cool = 7;
        a.setState('jugar');
        emitSound(a, w, 'meow');
        return;
      }
      const dog = nearest(a, w, ['perro']);
      if (dog && dog.d < 90) a.face(dog.o.x);
      return;
    }
    case 'acechar':
      a.play('agazapado');
      if (a.memo.lookX !== undefined) a.face(a.memo.lookX);
      if (a.t > a.timer) a.setState('saltar');
      return;
    case 'saltar': {
      // El salto lleva al gatito hacia adelante (en los cuadros en el aire).
      a.play('saltar');
      const d = animDuration(a.variant, 'saltar');
      if (a.animT > d * 0.25 && a.animT < d * 0.85) moveToward(a, w, a.x + a.dir * 20, a.y, 40, dt);
      if (a.animDone) {
        w.emit({ type: 'scare', x: a.x + a.dir * 10, y: a.y, radius: 36, by: a });
        a.memo.cool = 5;
        a.setState('zarpazo');
      }
      return;
    }
    case 'zarpazo':
      a.vx = 0;
      a.play('zarpazo');
      if (a.animDone) a.setState('agazapado');
      return;
    case 'jugar': {
      a.play('jugar');
      const d = animDuration(a.variant, 'jugar');
      if (a.animT > d * 0.25 && a.animT < d * 0.6) moveToward(a, w, a.x + a.dir * 14, a.y, 32, dt);
      else a.vx = 0;
      if (a.animDone) a.setState('agazapado');
      return;
    }
  }
}

// ---------------------------------------------------------------------------
// El gato que mira todo (sentado)
// ---------------------------------------------------------------------------

function stepWatcher(a: Animal, _dt: number, w: AnimalWorld): void {
  const p = w.player;
  const pd = playerDist(a, w);
  const dog = nearest(a, w, ['perro']);
  a.vx = 0;
  a.scare = null;
  const target = dog && dog.d < 70 ? dog.o.x : p && pd < 62 ? p.x : null;
  switch (a.state) {
    case 'inicio':
      a.setState('mirar', R(w, 2, 6));
      return;
    case 'mirar':
      a.play('mirar');
      if (target !== null) {
        a.face(target);
        a.setState('mirarte');
        if (p && pd < 40) emitSound(a, w, 'meow', 6);
        return;
      }
      if (a.t > a.timer) a.setState('parpadear');
      return;
    case 'parpadear':
      a.play('parpadear');
      if (a.animDone) a.setState('mirar', R(w, 3, 7));
      return;
    case 'mirarte':
      a.play('mirarte');
      if (target !== null) {
        a.face(target);
        a.timer = a.t + 1.2;
      }
      if (a.t > a.timer) a.setState('mirar', R(w, 2, 5));
      return;
  }
}

// ---------------------------------------------------------------------------
// El gato escapista (sale corriendo de su escondite)
// ---------------------------------------------------------------------------

function stepBolter(a: Animal, dt: number, w: AnimalWorld): void {
  const p = w.player;
  switch (a.state) {
    case 'inicio':
      a.visible = false;
      a.setState('escondido');
      return;
    case 'escondido': {
      a.visible = false;
      const dog = nearest(a, w, ['perro'], dogThreat);
      const near = (p && playerDist(a, w) < reachOf(a, w, 62)) || (dog && dog.d < 80) || !!a.scare;
      if (near) {
        const fromX = dog && dog.d < 80 ? dog.o.x : a.scare ? a.scare.fromX : (p?.x ?? a.x);
        a.scare = null;
        a.dir = a.x >= fromX ? 1 : -1;
        a.visible = true;
        a.targetY = w.random() < 0.6 ? R(w, ANIMAL_TUNING.wallBand[0], ANIMAL_TUNING.wallBand[1]) : a.y;
        a.setState('huir', R(w, 2.2, 3));
        if (w.random() < 0.5) emitSound(a, w, 'meow');
      }
      return;
    }
    case 'huir': {
      const speed = a.tuning.flee * 2.6;
      a.play('correr', a.gaitRate('correr', speed));
      const moved = moveToward(a, w, a.x + a.dir * 60, a.targetY, speed, dt);
      const off = a.x < w.view.left - 60 || a.x > w.view.right + 60;
      if (off || a.t > a.timer || (moved < 0.01 && a.t > 0.3)) a.done = true;
      return;
    }
  }
}

// ---------------------------------------------------------------------------
// El perro chico de la puerta
// ---------------------------------------------------------------------------

function stepBarker(a: Animal, _dt: number, w: AnimalWorld): void {
  const p = w.player;
  const pd = playerDist(a, w);
  const other = nearest(a, w, ['gato', 'perro']);
  const target = p && pd < 95 ? p.x : other && other.d < 60 ? other.o.x : null;
  a.vx = 0;
  a.scare = null;
  switch (a.state) {
    case 'inicio':
      a.setState('quieto', R(w, 0.5, 2));
      return;
    case 'quieto':
      a.play('quieto');
      if (target !== null && a.t > a.timer) {
        a.face(target);
        a.memo.barks = 0;
        a.setState('ladrar');
      }
      return;
    case 'ladrar': {
      a.play('ladrar');
      // Dos ladridos por vuelta (cuando abre la boca) y el ladrido espanta pájaros cerca.
      const d = animDuration(a.variant, 'ladrar');
      for (const k of [0.3, 0.62]) {
        const key = k === 0.3 ? 'b1' : 'b2';
        if (a.animT >= d * k && !a.memo[key]) {
          a.memo[key] = 1;
          emitSound(a, w, 'yap', 0.25);
          w.emit({ type: 'scare', x: a.x, y: a.y, radius: ANIMAL_TUNING.barkRadius, by: a });
        }
      }
      if (a.animDone) {
        a.memo.b1 = 0;
        a.memo.b2 = 0;
        a.memo.barks = (a.memo.barks ?? 0) + 1;
        if (target !== null && a.memo.barks < 3) {
          a.face(target);
          a.animT = 0;
        } else a.setState('quieto', R(w, 0.8, 2.2));
      }
      return;
    }
  }
}

// ---------------------------------------------------------------------------
// El perro grande: en guardia, y algunos persiguen al pibe
// ---------------------------------------------------------------------------

const PLAYABLE_BAND: [number, number] = [LAYOUT.walkMinY, LAYOUT.walkMaxY];

function stepGuard(a: Animal, dt: number, w: AnimalWorld): void {
  const p = w.player;
  const pd = playerDist(a, w);
  a.scare = null;
  switch (a.state) {
    case 'inicio':
      a.setState('guardia');
      return;
    case 'guardia':
      a.vx = 0;
      a.play('alerta');
      if (!p) return;
      if (a.chaser && !a.memo.chased && pd < CHASE_TUNING.detect && !inGap(w, p.x) && p.y >= PLAYABLE_BAND[0] - 2) {
        // Lo vio: le ladra un momento antes de salir corriendo.
        a.face(p.x);
        a.setState('aviso', CHASE_TUNING.alertTime);
        w.emit({ type: 'alert', animal: a });
        emitSound(a, w, 'woof', 0.3);
        w.emit({ type: 'scare', x: a.x, y: a.y, radius: ANIMAL_TUNING.barkRadius, by: a });
        return;
      }
      if (!a.chaser && pd < 90) {
        // Los que no persiguen sólo ladran desde su lugar.
        a.face(p.x);
        if (a.soundCooldown <= 0) {
          emitSound(a, w, 'woof', 2.5);
          w.emit({ type: 'scare', x: a.x, y: a.y, radius: ANIMAL_TUNING.barkRadius, by: a });
        }
      }
      return;
    case 'aviso':
      a.vx = 0;
      a.play('alerta');
      if (p) a.face(p.x);
      if (a.t > a.timer * 0.55 && !a.memo.secondBark) {
        a.memo.secondBark = 1;
        a.soundCooldown = 0;
        emitSound(a, w, 'woof', 0.3);
      }
      if (a.t >= a.timer) {
        a.memo.chased = 1;
        a.setState('perseguir');
        w.emit({ type: 'chaseStart', animal: a });
      }
      return;
    case 'perseguir':
      stepChase(a, dt, w);
      return;
    case 'rendido':
      // Se queda en guardia donde quedó y ladra una vez más.
      a.vx = 0;
      a.play('alerta');
      if (p) a.face(p.x);
      if (a.t > 0.4 && !a.memo.lastBark) {
        a.memo.lastBark = 1;
        a.soundCooldown = 0;
        emitSound(a, w, 'woof', 3);
      }
      if (a.t > 1.6) a.setState('guardia');
      return;
  }
}

/** Velocidad del perro según cuánto lleva corriendo: un pique, la normal y cansado. */
export function chaseSpeedAt(t: number): number {
  const c = CHASE_TUNING;
  if (t < c.burstTime) return c.burstSpeed;
  if (t < c.tireAfter) return c.speed;
  const k = Math.min(1, (t - c.tireAfter) / 1.2);
  return c.speed + (c.tiredSpeed - c.speed) * k;
}

/**
 * La persecución: corre hacia donde va el pibe (rodeando árboles, faroles y
 * tachos, sin bajarse de la vereda ni meterse en la calle que cruza). Lo
 * alcanza si llega con la trompa a sus pies y el pibe no está saltando.
 * Abandona si el pibe le saca ventaja, si se cansa o si el pibe cruza la calle.
 */
function stepChase(a: Animal, dt: number, w: AnimalWorld): void {
  const p = w.player;
  const c = CHASE_TUNING;
  if (!p) {
    a.setState('rendido');
    return;
  }
  const speed = chaseSpeedAt(a.t);
  a.play('correr', a.gaitRate('correr', speed));
  const pd = dist(a.x, a.y, p.x, p.y);
  // Abandona: le sacó ventaja, se cansó del todo o el pibe se fue a la calle que cruza.
  if (pd > c.escapeDistance || a.t > c.maxTime || inGap(w, p.x, -4)) {
    w.emit({ type: 'escaped', animal: a });
    a.setState('rendido');
    return;
  }
  // Apunta un poco adelante de donde va el pibe.
  const lead = Math.min(0.35, pd / 300);
  const tx = p.x + p.vx * lead;
  const ty = Math.max(PLAYABLE_BAND[0], Math.min(PLAYABLE_BAND[1], p.y + p.vy * lead));
  const moved = moveToward(a, w, tx, ty, speed, dt, PLAYABLE_BAND);
  if (moved < 0.01 && inGap(w, a.x + a.dir * 6)) {
    // Llegó a la esquina: no cruza la calle.
    w.emit({ type: 'escaped', animal: a });
    a.setState('rendido');
    return;
  }
  // El mordisco: la trompa (adelante) contra los pies del pibe, si no está saltando.
  const mouthX = a.x + a.dir * a.memo.reach;
  const bite = Math.hypot(mouthX - p.x, (a.y - p.y) * 1.2);
  if (bite < c.catchRadius && p.z < c.dodgeHeight) {
    w.emit({ type: 'caught', animal: a });
    a.setState('rendido');
  }
}

// ---------------------------------------------------------------------------
// Palomas y gorriones
// ---------------------------------------------------------------------------

/** ¿Qué espanta a este pájaro? Devuelve de dónde viene (x) o null. */
function birdThreat(a: Animal, w: AnimalWorld): number | null {
  const p = w.player;
  if (p && playerDist(a, w) < reachOf(a, w)) return p.x;
  const dog = nearest(a, w, ['perro']);
  if (dog && ((dogThreat(dog.o) && dog.d < 75) || dog.d < 24)) return dog.o.x;
  const cat = nearest(a, w, ['gato'], (o) => Math.abs(o.vx) > 6 || o.state === 'saltar' || o.state === 'jugar');
  if (cat && cat.d < 34) return cat.o.x;
  return null;
}

/** Avisa a los del grupo (misma especie, cerca y en el piso): cada uno con su pequeño retraso. */
function alarmFlock(a: Animal, w: AnimalWorld, fromX: number): void {
  for (const o of w.animals) {
    if (o === a || o.done || o.species !== a.species || o.z > 1 || o.scare) continue;
    const d = dist(a.x, a.y, o.x, o.y);
    if (d > 44) continue;
    o.scare = { fromX, delay: rangeOf(() => w.random(), ANIMAL_TUNING.flockDelay) + d / 300 };
  }
}

function stepBird(a: Animal, dt: number, w: AnimalWorld): void {
  const sparrow = a.species === 'gorrion';
  const onGround = a.state === 'quieto' || a.state === 'caminar' || a.state === 'picotear' || a.state === 'saltitos';
  if (onGround) {
    const threat = birdThreat(a, w);
    if (threat !== null && !a.scare) {
      a.scare = { fromX: threat, delay: rangeOf(() => w.random(), [0.02, 0.12]) };
      alarmFlock(a, w, threat);
    }
    if (a.scare) {
      a.timer = a.scare.delay;
      a.memo.fromX = a.scare.fromX;
      a.scare = null;
      a.setState('alerta', a.timer);
    }
  } else if (a.state !== 'alerta') a.scare = null;

  switch (a.state) {
    case 'inicio':
      a.setState('quieto', R(w, 0.2, 2.5));
      a.animT = w.random() * 2;
      return;
    case 'quieto':
      a.vx = 0;
      a.z = 0;
      a.play('quieto');
      if (a.t > a.timer) nextGroundAction(a, w);
      return;
    case 'picotear':
      a.vx = 0;
      a.play('picotear');
      if (a.animDone) {
        a.memo.pecks = (a.memo.pecks ?? 1) - 1;
        if (a.memo.pecks > 0) a.animT = 0;
        else a.setState('quieto', R(w, sparrow ? 0.3 : 0.8, sparrow ? 1.2 : 2.6));
      }
      return;
    case 'caminar': {
      const speed = a.tuning.walk;
      a.play('caminar', a.gaitRate('caminar', speed));
      const moved = moveToward(a, w, a.targetX, a.targetY, speed, dt);
      if (moved < 0.01 || a.t > a.timer) a.setState('quieto', R(w, 0.5, 2));
      return;
    }
    case 'saltitos': {
      // Gorrión: saltitos cortos y rápidos (no camina como la paloma).
      const hop = 0.16;
      const pause = a.memo.pause ?? 0.12;
      const cycle = hop + pause;
      const k = a.t % cycle;
      const n = Math.floor(a.t / cycle);
      if (n >= (a.memo.hops ?? 2)) {
        a.z = 0;
        a.setState('quieto', R(w, 0.2, 0.9));
        return;
      }
      a.play('quieto');
      if (k < hop) {
        a.z = 2.6 * Math.sin((k / hop) * Math.PI);
        moveToward(a, w, a.x + a.dir * 10, a.targetY, (a.memo.hopLen ?? 5) / hop, dt);
      } else {
        a.z = 0;
        a.vx = 0;
      }
      return;
    }
    case 'alerta':
      // Levanta la cabeza un instante (cada uno con su retraso) y despega.
      a.vx = 0;
      a.play('quieto');
      if (a.t >= a.timer) takeOff(a, w, a.memo.fromX ?? a.x - a.dir);
      return;
    case 'volar':
      flyStep(a, dt, w);
      return;
    case 'aterrizar': {
      a.play('aterrizar');
      const d = animDuration(a.variant, 'aterrizar');
      const k = Math.min(1, a.animT / d);
      a.z = (a.memo.landZ ?? 8) * (1 - k);
      a.x += a.vx * dt;
      a.vx *= Math.max(0, 1 - dt * 5);
      if (a.animDone) {
        a.z = 0;
        a.vx = 0;
        a.setState('quieto', R(w, 0.4, 1.5));
      }
      return;
    }
  }
}

function nextGroundAction(a: Animal, w: AnimalWorld): void {
  const sparrow = a.species === 'gorrion';
  const r = w.random();
  if (sparrow ? r < 0.45 : r < 0.45) {
    a.memo.pecks = 1 + Math.floor(w.random() * (sparrow ? 4 : 3));
    a.setState('picotear');
    a.animT = 0;
  } else if (sparrow ? r < 0.85 : r < 0.75) {
    if (w.random() < 0.4) a.dir = a.dir === 1 ? -1 : 1;
    if (sparrow) {
      a.memo.hops = 1 + Math.floor(w.random() * 4);
      a.memo.pause = R(w, 0.08, 0.22);
      a.memo.hopLen = R(w, 3, 6);
      a.targetY = a.y + R(w, -3, 3);
      a.setState('saltitos');
    } else {
      a.targetX = a.x + a.dir * R(w, 6, 24);
      a.targetY = a.y + R(w, -5, 5);
      a.setState('caminar', 3);
    }
  } else {
    a.setState('quieto', R(w, 0.6, 2.4));
    if (w.random() < 0.3) emitSound(a, w, sparrow ? 'chirp' : 'coo', sparrow ? 1.5 : 5);
  }
}

/** Despega, alejándose de fromX: algunos se mudan un poco más allá y vuelven a bajar; otros se van. */
export function takeOff(a: Animal, w: AnimalWorld, fromX: number): void {
  const sparrow = a.species === 'gorrion';
  const away = a.x >= fromX ? 1 : -1;
  a.dir = away;
  a.vx = away * (sparrow ? R(w, 70, 100) : R(w, 55, 85));
  a.vz = sparrow ? R(w, 55, 75) : R(w, 60, 90);
  a.memo.cruise = sparrow ? R(w, 16, 32) : R(w, 40, 80);
  a.memo.moves = (a.memo.moves ?? 0) + 1;
  // Los gorriones vuelan cortito y vuelven a bajar (dos veces); las palomas, a veces.
  const relocate = sparrow ? a.memo.moves <= 2 && w.random() < 0.85 : w.random() < 0.35;
  a.memo.mode = relocate ? 1 : 0;
  a.memo.relocateAt = sparrow ? R(w, 0.7, 1.4) : R(w, 1.2, 2.2);
  a.setState('volar');
  emitSound(a, w, 'flap', 0.6);
}

function flyStep(a: Animal, dt: number, w: AnimalWorld): void {
  const sparrow = a.species === 'gorrion';
  const mode = a.memo.mode ?? 0;
  a.play('volar', mode === 2 ? 0.75 : 1);
  if (mode === 2) {
    // Bajando a un lugar elegido.
    const tx = a.targetX;
    const remaining = Math.abs(tx - a.x);
    const speed = Math.max(20, Math.min(Math.abs(a.vx) || 50, sparrow ? 80 : 65));
    a.vx = Math.sign(tx - a.x) * speed;
    a.x += a.vx * dt;
    a.y += (a.targetY - a.y) * Math.min(1, dt * 2);
    const time = Math.max(0.15, remaining / speed);
    a.z = Math.max(0, a.z - (a.z / time) * dt);
    if (Math.abs(a.vx) > 1) a.dir = a.vx > 0 ? 1 : -1;
    if (a.z < (sparrow ? 6 : 12) || remaining < 2) {
      a.memo.landZ = a.z;
      a.setState('aterrizar');
    }
    return;
  }
  a.x += a.vx * dt;
  a.z += a.vz * dt;
  const cruise = a.memo.cruise ?? 50;
  if (a.z > cruise) a.vz = Math.max(0, a.vz - 120 * dt);
  if (mode === 1 && a.t > (a.memo.relocateAt ?? 1.5)) {
    // Elige dónde bajar: más adelante, lejos del pibe, en un lugar libre de la vereda.
    const p = w.player;
    const ahead = a.x + a.dir * (sparrow ? R(w, 25, 60) : R(w, 60, 120));
    const spot = freeSpot(w, ahead, a.y + R(w, -10, 10), a.foot);
    if (spot && (!p || dist(spot.x, spot.y, p.x, p.y) > 110)) {
      a.targetX = spot.x;
      a.targetY = spot.y;
      a.memo.mode = 2;
      return;
    }
    a.memo.mode = 0;
  }
  // Se va: cuando sale de la pantalla (alto), deja de existir.
  if ((a.x < w.view.left - 50 || a.x > w.view.right + 50) && a.z > 12) a.done = true;
  if (a.t > 8) a.done = true;
}

/** Una bandada que llega volando y aterriza en (tx, ty). */
export function arriveAt(a: Animal, tx: number, ty: number, fromZ: number): void {
  a.z = fromZ;
  a.targetX = tx;
  a.targetY = ty;
  a.vx = Math.sign(tx - a.x) * (a.species === 'gorrion' ? 70 : 55);
  a.dir = a.vx >= 0 ? 1 : -1;
  a.memo.mode = 2;
  a.setState('volar');
}

// ---------------------------------------------------------------------------
// Ratas
// ---------------------------------------------------------------------------

function stepRat(a: Animal, dt: number, w: AnimalWorld): void {
  const p = w.player;
  const pd = playerDist(a, w);
  const visibleStates = a.state === 'asomada' || a.state === 'cruzar' || a.state === 'olfatear';
  if (visibleStates) {
    const dog = nearest(a, w, ['perro', 'gato']);
    const near = (p && pd < reachOf(a, w)) || (dog && dog.d < 40) || !!a.scare;
    if (near) {
      a.memo.fromX = dog && dog.d < 40 ? dog.o.x : a.scare ? a.scare.fromX : (p?.x ?? a.x);
      a.scare = null;
      a.face(a.memo.fromX);
      a.setState('susto');
      emitSound(a, w, 'squeak', 1);
    }
  } else a.scare = null;
  switch (a.state) {
    case 'inicio':
      a.visible = false;
      a.setState('escondida');
      return;
    case 'escondida': {
      a.visible = false;
      // Se asoma cuando el pibe la puede ver (no de golpe al lado suyo).
      const inView = a.x > w.view.left + 40 && a.x < w.view.right - 20;
      if (p && inView && pd > 70 && pd < 200 && w.random() < dt * 0.9) {
        a.visible = true;
        a.alpha = 0;
        a.face(p.x < a.x ? a.x + 1 : a.x - 1);
        if (a.hideout?.kind === 'hojas') w.emit({ type: 'leaves', x: a.x, y: a.y });
        a.setState('asomada', R(w, 0.5, 1.3));
      }
      return;
    }
    case 'asomada':
      a.vx = 0;
      a.alpha = Math.min(1, a.alpha + dt * 5);
      a.play('olfatear');
      if (a.t > a.timer) {
        chooseRatGoal(a, w);
        a.setState('cruzar', 5);
      }
      return;
    case 'cruzar': {
      const speed = a.tuning.walk;
      a.play('correr', a.gaitRate('correr', speed));
      a.memo.zig = (a.memo.zig ?? R(w, 0.3, 0.7)) - dt;
      if (a.memo.zig <= 0) {
        // Cambios bruscos de rumbo (y alguna parada a olfatear).
        a.memo.zig = R(w, 0.3, 0.7);
        if (w.random() < 0.22 && !a.memo.stopped) {
          a.memo.stopped = 1;
          a.setState('olfatear', R(w, 0.3, 0.6));
          return;
        }
        a.targetY = Math.max(ANIMAL_TUNING.groundBand[0], Math.min(ANIMAL_TUNING.groundBand[1], a.y + R(w, -18, 18)));
      }
      const moved = moveToward(a, w, a.targetX, a.targetY, speed, dt);
      if (Math.abs(a.x - a.targetX) < 3 || moved < 0.01 || a.t > a.timer) hideRat(a, w);
      return;
    }
    case 'olfatear':
      a.vx = 0;
      a.play('olfatear');
      if (a.t > a.timer) a.setState('cruzar', 5);
      return;
    case 'susto':
      a.vx = 0;
      a.play('susto');
      if (a.animDone) {
        const from = a.memo.fromX ?? a.x - a.dir;
        const away = a.x >= from ? 1 : -1;
        const hide = w.hideouts.filter((h) => Math.sign(h.x - a.x) === away && Math.abs(h.x - a.x) > 30 && Math.abs(h.x - a.x) < 200).sort((p1, p2) => Math.abs(p1.x - a.x) - Math.abs(p2.x - a.x))[0];
        a.targetX = hide ? hide.x : a.x + away * 260;
        a.targetY = hide ? hide.y - 2 : a.y;
        a.memo.goal = hide ? w.hideouts.indexOf(hide) : -1;
        a.setState('huir', 4);
      }
      return;
    case 'huir': {
      const speed = a.tuning.flee;
      a.play('correr', a.gaitRate('correr', speed));
      const moved = moveToward(a, w, a.targetX, a.targetY, speed, dt);
      const off = a.x < w.view.left - 40 || a.x > w.view.right + 40;
      if (Math.abs(a.x - a.targetX) < 3 || off || moved < 0.01 || a.t > a.timer) hideRat(a, w);
      return;
    }
  }
}

function chooseRatGoal(a: Animal, w: AnimalWorld): void {
  const p = w.player;
  const awayDir = p ? (a.x >= p.x ? 1 : -1) : a.dir;
  const options = w.hideouts.filter((h) => h !== a.hideout && Math.abs(h.x - a.x) > 50 && Math.abs(h.x - a.x) < 230);
  const preferred = options.filter((h) => Math.sign(h.x - a.x) === awayDir);
  const pick = (preferred.length ? preferred : options)[Math.floor(w.random() * Math.max(1, (preferred.length ? preferred : options).length))];
  if (pick) {
    a.targetX = pick.x + (w.random() - 0.5) * 6;
    a.targetY = pick.y - 2;
    a.memo.goal = w.hideouts.indexOf(pick);
  } else {
    // Cruza hasta el pie de la pared y se mete por ahí.
    a.targetX = a.x + awayDir * R(w, 60, 140);
    a.targetY = R(w, ANIMAL_TUNING.wallBand[0], ANIMAL_TUNING.wallBand[1]);
    a.memo.goal = -1;
  }
  a.face(a.targetX);
}

function hideRat(a: Animal, w: AnimalWorld): void {
  const goal = a.memo.goal !== undefined && a.memo.goal >= 0 ? w.hideouts[a.memo.goal] : null;
  if (goal?.kind === 'hojas') w.emit({ type: 'leaves', x: a.x, y: a.y });
  a.vx = 0;
  a.done = true;
}

// ---------------------------------------------------------------------------
// Lagartijas (en las paredes)
// ---------------------------------------------------------------------------

/** La lagartija en la pared: y queda en el pie de la pared y z es la altura a la que está. */
function stepLizard(a: Animal, dt: number, w: AnimalWorld): void {
  const p = w.player;
  const span = w.walls.find((s) => a.x >= s.x0 - 1 && a.x <= s.x1 + 1) ?? { x0: a.x - 30, x1: a.x + 30 };
  const [h0, h1] = ANIMAL_TUNING.wallHeight;
  const moving = !!p && Math.hypot(p.vx, p.vy) > 15;
  const threat = (p && moving && Math.abs(p.x - a.x) < reachOf(a, w)) || (nearest(a, w, ['gato'])?.d ?? 999) < 30 || !!a.scare;
  const calm = a.state === 'sol' || a.state === 'subir' || a.state === 'recorrer' || a.state === 'quieta' || a.state === 'bajar';
  if (calm && a.visible && threat) {
    a.memo.fromX = a.scare?.fromX ?? p?.x ?? a.x;
    a.scare = null;
    a.setState('alerta', R(w, 0.2, 0.5));
  } else if (!calm) a.scare = null;
  const speed = a.tuning.walk;
  switch (a.state) {
    case 'inicio':
      if (a.onWall) a.setState('quieta', R(w, 1, 3));
      else a.setState('sol', R(w, 3, 8));
      return;
    case 'sol':
      a.onWall = false;
      a.z = 0;
      a.rotation = 0;
      a.play('reposo');
      if (a.t > a.timer) {
        a.targetY = R(w, h0 + 8, h1);
        a.setState('subir');
      }
      return;
    case 'subir':
      a.onWall = true;
      a.rotation = -Math.PI / 2 * a.dir;
      a.play('pared', a.gaitRate('pared', speed));
      a.z = Math.min(a.targetY, a.z + speed * dt);
      if (a.z >= a.targetY - 0.01) {
        a.rotation = 0;
        a.setState('quieta', R(w, 0.8, 2.5));
      }
      return;
    case 'recorrer': {
      a.onWall = true;
      a.rotation = 0;
      a.play('pared', a.gaitRate('pared', speed));
      const dx = a.targetX - a.x;
      const step = Math.min(Math.abs(dx), speed * dt);
      a.x += Math.sign(dx) * step;
      if (Math.abs(dx) > 0.2) a.dir = dx > 0 ? 1 : -1;
      if (Math.abs(a.targetX - a.x) < 0.3) a.setState('quieta', R(w, 1, 4));
      return;
    }
    case 'quieta': {
      // Quieta tomando sol en la pared: apenas se mueve.
      a.play('pared', 0.15);
      if (a.t > a.timer) {
        const r = w.random();
        if (r < 0.5) {
          if (w.random() < 0.5) a.dir = a.dir === 1 ? -1 : 1;
          a.targetX = Math.max(span.x0 + 4, Math.min(span.x1 - 4, a.x + a.dir * R(w, 18, 60)));
          a.setState('recorrer');
        } else if (r < 0.8 || a.z < h0 + 4) {
          a.setState('bajar');
        } else {
          a.targetY = Math.min(h1, a.z + R(w, 6, 16));
          a.setState('subir');
        }
      }
      return;
    }
    case 'bajar':
      a.onWall = true;
      a.rotation = (Math.PI / 2) * a.dir;
      a.play('pared', a.gaitRate('pared', speed));
      a.z = Math.max(0, a.z - speed * dt);
      if (a.z <= 0) {
        a.onWall = false;
        a.rotation = 0;
        a.setState('sol', R(w, 3, 9));
      }
      return;
    case 'alerta':
      // Se queda dura un instante.
      a.animRate = 0;
      if (a.t >= a.timer) {
        const from = a.memo.fromX ?? a.x;
        a.dir = a.x >= from ? 1 : -1;
        a.targetX = Math.max(span.x0 + 2, Math.min(span.x1 - 2, a.x + a.dir * R(w, 28, 60)));
        a.setState('huir', 1.6);
      }
      return;
    case 'huir':
      if (a.onWall && a.z > 0) {
        // En la pared: sale disparada para arriba y se mete en una grieta.
        a.rotation = -Math.PI / 2 * a.dir;
        a.play('pared', 2.4);
        a.z = Math.min(h1 + 6, a.z + speed * 2.4 * dt);
      } else {
        a.rotation = 0;
        a.play('huir', a.gaitRate('huir', a.tuning.flee));
        const dx = a.targetX - a.x;
        a.x += Math.sign(dx) * Math.min(Math.abs(dx), a.tuning.flee * dt);
      }
      if (a.t > 0.55) a.alpha = Math.max(0, 1 - (a.t - 0.55) / 0.2);
      if (a.t > a.timer || a.alpha <= 0) {
        a.visible = false;
        a.setState('escondida', R(w, 6, 14));
      }
      return;
    case 'escondida':
      a.visible = false;
      if (a.t > a.timer && (!p || Math.abs(p.x - a.x) > 140)) {
        // Vuelve a salir de una grieta de la misma pared.
        a.visible = true;
        a.alpha = 0;
        a.onWall = true;
        a.rotation = 0;
        a.x = R(w, span.x0 + 4, span.x1 - 4);
        a.z = R(w, h0 + 4, h1);
        a.setState('asomarse', 0.35);
      }
      return;
    case 'asomarse':
      a.play('pared', 0.15);
      a.alpha = Math.min(1, a.t / a.timer);
      if (a.t >= a.timer) a.setState('quieta', R(w, 1, 3));
      return;
  }
}

/** Para el sistema: el perro que persigue necesita saber dónde tiene la trompa. */
export function setupChaser(a: Animal, reach: number): void {
  a.chaser = true;
  a.memo.reach = reach;
}
