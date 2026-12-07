import type { Cs } from './tipos.ts';

// Arredonda para o cs mais próximo. Meio (0,5) arredonda para cima.
// A folga protege contra 31,4999999 de conta com fração.
export const arred = (x: number): Cs => Math.floor(x + 0.5 + 1e-9);

// Aplica porcentagem com conta inteira: 7 × 125% = 8,75 → 9.
export const comPct = (base: Cs, pct: number): Cs => Math.floor((base * pct + 50) / 100);
