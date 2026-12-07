import type { CaixaCorte, DadosArma } from '../tipos.ts';

// Números do documento de regras (REGRAS_PLAYTEST_1x1.md, "Movimento de ataques" e "Dano e Ferimento").

// Corte da espada longa: diagrama do documento. Lado positivo = direita de quem corta.
// Cada linha do diagrama é uma faixa de meio quadrado em volta da distância marcada.
const faixa = (d: number): [number, number] => [d - 0.25, d + 0.25];

const CORTE_ESPADA_LONGA: CaixaCorte[] = [
  // 1,5 |  ]23   [20]   [12]   [4]   1[
  { frente: faixa(1.5), lado: [1.5, 2], t: 1, travessia: 8 },
  { frente: faixa(1.5), lado: [0.5, 1.5], t: 4, travessia: 8 },
  { frente: faixa(1.5), lado: [-0.5, 0.5], t: 12, travessia: 8 },
  { frente: faixa(1.5), lado: [-1.5, -0.5], t: 20, travessia: 8 },
  { frente: faixa(1.5), lado: [-2, -1.5], t: 23, travessia: 8 },
  // 2,0 |  [18]   [12]   [6]
  { frente: faixa(2), lado: [0.5, 1.5], t: 6, travessia: 6 },
  { frente: faixa(2), lado: [-0.5, 0.5], t: 12, travessia: 6 },
  { frente: faixa(2), lado: [-1.5, -0.5], t: 18, travessia: 6 },
  // 2,5 |  ]16   [12]   8[
  { frente: faixa(2.5), lado: [0.5, 1], t: 8, travessia: 5 },
  { frente: faixa(2.5), lado: [-0.5, 0.5], t: 12, travessia: 5 },
  { frente: faixa(2.5), lado: [-1, -0.5], t: 16, travessia: 5 },
  // 3,0 |  [12]
  { frente: faixa(3), lado: [-0.5, 0.5], t: 12, travessia: 4 },
];

// [SUPOSIÇÃO do prompt] Corte da espada curta: arco de raio 1, direita, frente e esquerda aos 5, 10 e 15cs.
const CORTE_ESPADA_CURTA: CaixaCorte[] = [
  { frente: [-0.5, 0.5], lado: [0.5, 1.5], t: 5, travessia: 7 },
  { frente: [0.5, 1.5], lado: [-0.5, 0.5], t: 10, travessia: 7 },
  { frente: [-0.5, 0.5], lado: [-1.5, -0.5], t: 15, travessia: 7 },
];

export const ARMAS: Record<string, DadosArma> = {
  lanca: {
    id: 'lanca',
    nome: 'Lança',
    dano: 84,
    golpes: {
      estocada: { golpe: 'estocada', alcance: [3.5, 5.5], espaco: { lado: 0, atras: 2 }, perfuracao: 3 },
    },
  },
  espadaCurta: {
    id: 'espadaCurta',
    nome: 'Espada curta',
    dano: 65,
    golpes: {
      estocada: { golpe: 'estocada', alcance: [1, 2], espaco: { lado: 0, atras: 0.5 }, perfuracao: 6 },
      corte: { golpe: 'corte', espaco: { lado: 1, atras: 0.5 }, area: CORTE_ESPADA_CURTA },
    },
  },
  espadaLonga: {
    id: 'espadaLonga',
    nome: 'Espada longa',
    dano: 66,
    golpes: {
      estocada: { golpe: 'estocada', alcance: [1.5, 3.5], espaco: { lado: 0, atras: 1 }, perfuracao: 4 },
      corte: { golpe: 'corte', espaco: { lado: 1.5, atras: 1.5 }, area: CORTE_ESPADA_LONGA },
    },
  },
  adaga: {
    id: 'adaga',
    nome: 'Adaga',
    dano: 65,
    golpes: {
      estocada: { golpe: 'estocada', alcance: [0, 1], espaco: { lado: 0, atras: 0 }, perfuracao: 5 },
    },
  },
};
