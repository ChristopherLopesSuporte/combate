// Dado com semente. Valores digitados à mão saem primeiro, na ordem.

export interface Dado {
  d10(): number;
}

export const criarDado = (semente: number, digitados: number[] = []): Dado => {
  let s = semente >>> 0;
  const fila = [...digitados];
  // mulberry32
  const proximo = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    d10: () => fila.shift() ?? Math.floor(proximo() * 10) + 1,
  };
};
