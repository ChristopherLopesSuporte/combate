import type { CaixaCorte, LadoCorte } from './tipos.ts';

// Entre dois eventos tudo anda em linha reta, então cada condição é uma reta no tempo: f(t) = a + b·t.
// Resolver a reta dá o instante exato. Só esse instante é arredondado depois.

export interface Reta {
  a: number;
  b: number;
}
export type Rel = '>=' | '>' | '<=' | '<';

export const retaEntre = (t0: number, v0: number, t1: number, v1: number): Reta => {
  if (Math.abs(t1 - t0) < 1e-12) return { a: v0, b: 0 };
  const b = (v1 - v0) / (t1 - t0);
  return { a: v0 - b * t0, b };
};

const EPS = 1e-9;

interface Intervalo {
  lo: number;
  hi: number;
}

// Instante mais cedo em [lo, hi] em que todas as condições valem. null se nunca.
export const primeiroInstante = (conds: [Reta, Rel][], lo: number, hi: number): number | null => {
  const iv: Intervalo = { lo, hi };
  for (const [f, rel] of conds) {
    if (Math.abs(f.b) < 1e-12) {
      const ok =
        rel === '>=' ? f.a >= -EPS : rel === '>' ? f.a > EPS : rel === '<=' ? f.a <= EPS : f.a < -EPS;
      if (!ok) return null;
      continue;
    }
    const raiz = -f.a / f.b;
    // f cresce: ">=" e ">" valem depois da raiz. f cai: valem antes.
    const depois = (rel === '>=' || rel === '>') === f.b > 0;
    if (depois) iv.lo = Math.max(iv.lo, raiz);
    else iv.hi = Math.min(iv.hi, raiz);
  }
  return iv.lo <= iv.hi + EPS ? iv.lo : null;
};

// Corte: caixas que têm o ponto (frente, lado). Corte vindo da esquerda espelha o lado.
// Corpo na borda entre dois quadrados fica com o menor tempo. Na borda de fora da área, não é atingido.
export const caixaDoCorte = (
  frente: number,
  lado: number,
  area: CaixaCorte[],
  vemDe: LadoCorte,
): CaixaCorte | null => {
  const l = vemDe === 'direita' ? lado : -lado;
  const dentro = (f: number, x: number) =>
    area.filter((c) => f >= c.frente[0] - EPS && f <= c.frente[1] + EPS && x >= c.lado[0] - EPS && x <= c.lado[1] + EPS);
  const d = 1e-4;
  const vizinhos: [number, number][] = [
    [frente - d, l - d],
    [frente - d, l + d],
    [frente + d, l - d],
    [frente + d, l + d],
  ];
  if (!vizinhos.every(([f, x]) => dentro(f, x).length > 0)) return null;
  const caixas = dentro(frente, l);
  if (caixas.length === 0) return null;
  return caixas.reduce((m, c) => (c.t < m.t ? c : m));
};
