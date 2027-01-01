import { CIRCUITOS, PISTA, puntoAt, TRAZADOS, type Circuito, type Punto, type Trazado } from './pistaTuning';

export type PistaEvent =
  | { type: 'cae' | 'choca'; x: number; y: number }
  | { type: 'vuelta'; tiempo: number; rapida: boolean }
  | { type: 'larga' | 'vuelve' | 'done' | 'win' }
  | { type: 'lose'; por: 'pila' | 'autos' };

/** La vuelta entera de «La pista de autitos», sin nada de dibujo: un solo botón, el acelerador. */
export class PistaRun {
  phase: 'corre' | 'caido' | 'fin' | 'won' | 'lost' = 'corre';
  time = 0;
  circuito = 0;
  /** Cuánto lleva recorrido en este circuito, y a qué velocidad va. */
  s = 0;
  v = 0;
  /** Cuánto se está yendo de cola: en 1, se cae de la pista. */
  cola = 0;
  vueltas = 0;
  /** El reloj de esta vuelta y la pila que queda. */
  reloj = 0;
  pila: number = CIRCUITOS[0].pila;
  vidas: number = PISTA.vidas;
  rapidas = 0;
  coins = 0;
  /** Desde cuándo andan los soretes a cuerda. */
  private cuerda = 0;
  private t = 0;

  get nivel(): Circuito {
    return CIRCUITOS[this.circuito];
  }
  get trazado(): Trazado {
    return TRAZADOS[this.circuito];
  }
  get aca(): Punto {
    return puntoAt(this.trazado, this.s);
  }
  get ganados(): number {
    return this.phase === 'won' ? CIRCUITOS.length : this.circuito + (this.phase === 'fin' ? 1 : 0);
  }
  get score(): number {
    const { win, circuito, rapida, vida } = PISTA.score;
    return this.ganados * circuito + this.rapidas * rapida + (this.phase === 'won' ? win + this.vidas * vida : 0);
  }
  get stars(): number {
    if (this.phase !== 'won') return 0;
    return 1 + Number(PISTA.vidas - this.vidas <= PISTA.stars.caidas) + Number(this.rapidas >= PISTA.stars.rapidas);
  }

  /** Qué tan lejos de la pista está cada sorete a cuerda (con signo) y por dónde la cruza. */
  get soretes(): { s: number; lado: number; va: number }[] {
    return this.soretesEn(0);
  }
  /** Lo mismo, adentro de un rato. */
  soretesEn(rato: number): { s: number; lado: number; va: number }[] {
    return this.nivel.cuerdas.map(({ en, cada }, i) => {
      const w = ((this.cuerda + rato) / cada) * Math.PI * 2 + 1.2 + i * 2;
      const q = PISTA.cuerda.apuro * Math.sin(w);
      // `va`: para qué lado camina (0: espera, dándose cuerda).
      return { s: en * this.trazado.largo, lado: PISTA.cuerda.lejos * Math.max(-1, Math.min(1, q)), va: Math.abs(q) < 1 ? Math.sign(Math.cos(w)) : 0 };
    });
  }

  /** Dónde está parado un sorete a cuerda. */
  puntoDe({ s, lado }: { s: number; lado: number }): { x: number; y: number } {
    const p = puntoAt(this.trazado, s);
    return { x: p.x - Math.sin(p.a) * lado, y: p.y + Math.cos(p.a) * lado };
  }

  step(dt: number, gas: boolean): PistaEvent[] {
    if (this.phase === 'won' || this.phase === 'lost') return [];
    this.time += dt;
    this.cuerda += dt;
    if (this.phase === 'fin') {
      this.t += dt;
      if (this.t < PISTA.fin) return [];
      Object.assign(this, { phase: 'corre', circuito: this.circuito + 1, s: 0, v: 0, cola: 0, vueltas: 0, reloj: 0, t: 0, cuerda: 0 });
      this.pila = this.nivel.pila;
      return [{ type: 'larga' }];
    }
    this.pila -= dt;
    this.reloj += dt;
    if (this.pila <= 0) {
      this.pila = 0;
      this.phase = 'lost';
      return [{ type: 'lose', por: 'pila' }];
    }
    if (this.phase === 'caido') {
      this.t += dt;
      if (this.t < PISTA.caida) return [];
      this.phase = 'corre';
      return [{ type: 'vuelve' }];
    }
    return this.correr(dt, gas);
  }

  private correr(dt: number, gas: boolean): PistaEvent[] {
    const { tope, acelera, frena, agarre, cola, vuelve } = PISTA.auto;
    this.v = gas ? this.v + acelera * (1 - this.v / tope) * 1.35 * dt : Math.max(0, this.v - frena * dt);
    this.s += this.v * dt;
    const aca = this.aca;
    const de = (this.v * this.v * Math.abs(aca.k)) / agarre - 1;
    this.cola = Math.max(0, this.cola + (de > 0 ? de * cola : -vuelve) * dt);
    if (this.cola >= 1) return this.cae('cae', 0);
    const { largo } = this.trazado;
    const en = this.s % largo;
    for (const c of this.soretes) {
      const d = Math.abs(en - c.s);
      if (Math.min(d, largo - d) < PISTA.cuerda.largo && Math.abs(c.lado) < PISTA.cuerda.costado) return this.cae('choca', PISTA.atras);
    }
    if (this.s < (this.vueltas + 1) * largo) return [];
    return this.cruzaLaMeta();
  }

  private cruzaLaMeta(): PistaEvent[] {
    const tiempo = this.reloj;
    const rapida = tiempo <= this.nivel.rapida;
    this.vueltas += 1;
    this.reloj = 0;
    if (rapida) {
      this.rapidas += 1;
      this.coins += 1;
    }
    const out: PistaEvent[] = [{ type: 'vuelta', tiempo, rapida }];
    if (this.vueltas < PISTA.vueltas) return out;
    this.t = 0;
    this.v = 0;
    this.cola = 0;
    if (this.circuito < CIRCUITOS.length - 1) {
      this.phase = 'fin';
      return [...out, { type: 'done' }];
    }
    this.phase = 'won';
    return [...out, { type: 'done' }, { type: 'win' }];
  }

  private cae(type: 'cae' | 'choca', atras: number): PistaEvent[] {
    const { x, y } = this.aca;
    const out: PistaEvent[] = [{ type, x, y }];
    // No se vuelve más atrás que la última pasada por la meta.
    this.s = Math.max(this.vueltas * this.trazado.largo, this.s - atras);
    this.v = 0;
    this.cola = 0;
    this.t = 0;
    this.vidas -= 1;
    if (this.vidas <= 0) {
      this.phase = 'lost';
      return [...out, { type: 'lose', por: 'autos' }];
    }
    this.phase = 'caido';
    return out;
  }
}
