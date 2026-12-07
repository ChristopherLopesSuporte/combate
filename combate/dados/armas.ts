import type { Arma } from '../modelo.ts';
import type { CaixaCorte } from '../tipos.ts';

// Armas padrão. Tempos base da fase 4. Alcance, espaço, área e valor do golpe vêm do documento de regras.

// Corte da espada longa: diagrama do documento. Lado positivo = direita de quem corta.
// Cada linha do diagrama é uma faixa de meio quadrado em volta da distância marcada.
const faixa = (d: number): [number, number] => [d - 0.25, d + 0.25];

/** Escrito para a execução de 24cs. */
export const CORTE_ESPADA_LONGA: CaixaCorte[] = [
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
/** Escrito para a execução de 20cs. */
export const CORTE_ESPADA_CURTA: CaixaCorte[] = [
  { frente: [-0.5, 0.5], lado: [0.5, 1.5], t: 5, travessia: 7 },
  { frente: [0.5, 1.5], lado: [-0.5, 0.5], t: 10, travessia: 7 },
  { frente: [-0.5, 0.5], lado: [-1.5, -0.5], t: 15, travessia: 7 },
];

const t = (armacao: number, execucao: number, retomada: number) => ({ armacao, execucao, retomada });

export const ARMAS_PADRAO: Arma[] = [
  {
    id: 'lanca',
    nome: 'Lança',
    peso: 2.2,
    maos: 2,
    defesa: 26,
    ataques: [
      { nome: 'Estocada', tipo: 'estocada', base: t(41, 16, 56), alcance: [3.5, 5.5], percurso: 2, espaco: { lado: 0, atras: 2 }, valor: 84 },
    ],
  },
  {
    id: 'espadaLonga',
    nome: 'Espada longa',
    peso: 1.5,
    maos: 2,
    defesa: 20,
    ataques: [
      { nome: 'Estocada', tipo: 'estocada', base: t(55, 21, 55), alcance: [1.5, 3.5], percurso: 2, espaco: { lado: 0, atras: 1 }, valor: 66 },
      { nome: 'Corte', tipo: 'corte', base: t(60, 33, 60), espaco: { lado: 1.5, atras: 1.5 }, valor: 66, area: CORTE_ESPADA_LONGA, areaExecucao: 24 },
    ],
  },
  {
    id: 'espadaCurta',
    nome: 'Espada curta',
    peso: 0.9,
    maos: 1,
    defesa: 17,
    ataques: [
      { nome: 'Estocada', tipo: 'estocada', base: t(46, 20, 48), alcance: [1, 2], percurso: 1, espaco: { lado: 0, atras: 0.5 }, valor: 65 },
      { nome: 'Corte', tipo: 'corte', base: t(53, 33, 54), espaco: { lado: 1, atras: 0.5 }, valor: 65, area: CORTE_ESPADA_CURTA, areaExecucao: 20 },
    ],
  },
  {
    id: 'adaga',
    nome: 'Adaga',
    peso: 0.4,
    maos: 1,
    defesa: 15,
    ataques: [
      { nome: 'Estocada', tipo: 'estocada', base: t(33, 15, 33), alcance: [0, 1], percurso: 1, espaco: { lado: 0, atras: 0 }, valor: 65 },
    ],
  },
];
