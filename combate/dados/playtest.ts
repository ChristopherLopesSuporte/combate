// Fichas antigas do playtest (coluna "Normal" do documento de regras), guardadas como dado de teste.
// Os testes das fases 1 a 3b rodam com elas. Os níveis de ferimento saem da conta antiga em %
// (inteira, sobre o valor já arredondado), para os testes antigos continuarem iguais.

import { CORPO_HUMANO } from '../modelo.ts';
import { comPct, arred } from '../tempo.ts';
import type { CaixaCorte, Colunas, Ficha, FichaArma, FichaGolpe, Golpe, IdMovimento, Tempos } from '../tipos.ts';
import { CORTE_ESPADA_CURTA, CORTE_ESPADA_LONGA } from './armas.ts';

const t = (armacao: number, execucao: number, retomada: number): Tempos => ({ armacao, execucao, retomada });

const PCT = { leve: 110, serio: 125, grave: 150 };
const pct = (b: Tempos, p: number): Tempos => ({ armacao: comPct(b.armacao, p), execucao: b.execucao, retomada: comPct(b.retomada, p) });
const colunas = (b: Tempos): Colunas<Tempos> => ({ normal: { ...b }, leve: pct(b, PCT.leve), serio: pct(b, PCT.serio), grave: pct(b, PCT.grave) });
// Passo de recuo ou lateral na diagonal: o valor arredondado × 1,5, arredondado de novo (como era).
const diagonal = (b: Tempos): Tempos => ({ armacao: b.armacao, execucao: arred(b.execucao * 1.5), retomada: arred(b.retomada * 1.5) });

/** Espessura das fichas antigas: a perfuração vira "por quadrado" para dar o mesmo número. */
const ESPESSURA = CORPO_HUMANO.espessura;

interface GolpeAntigo {
  alcance?: [number, number];
  espaco: { lado: number; atras: number };
  perfuracao?: number;
  area?: CaixaCorte[];
}
const ARMAS_ANTIGAS: Record<string, { nome: string; valor: number; golpes: Partial<Record<Golpe, GolpeAntigo>> }> = {
  lanca: { nome: 'Lança', valor: 84, golpes: { estocada: { alcance: [3.5, 5.5], espaco: { lado: 0, atras: 2 }, perfuracao: 3 } } },
  espadaCurta: {
    nome: 'Espada curta',
    valor: 65,
    golpes: {
      estocada: { alcance: [1, 2], espaco: { lado: 0, atras: 0.5 }, perfuracao: 6 },
      corte: { espaco: { lado: 1, atras: 0.5 }, area: CORTE_ESPADA_CURTA },
    },
  },
  espadaLonga: {
    nome: 'Espada longa',
    valor: 66,
    golpes: {
      estocada: { alcance: [1.5, 3.5], espaco: { lado: 0, atras: 1 }, perfuracao: 4 },
      corte: { espaco: { lado: 1.5, atras: 1.5 }, area: CORTE_ESPADA_LONGA },
    },
  },
  adaga: { nome: 'Adaga', valor: 65, golpes: { estocada: { alcance: [0, 1], espaco: { lado: 0, atras: 0 }, perfuracao: 5 } } },
};

interface FichaAntiga {
  id: string;
  nome: string;
  cor: string;
  minimo: number;
  movimentos: Record<Exclude<IdMovimento, 'passoRecuoDiagonal' | 'passoLateralDiagonal'>, Tempos>;
  armas: Record<string, { golpes: Partial<Record<Golpe, Tempos>>; defesa: number }>;
}

const converter = (a: FichaAntiga): Ficha => {
  const movimentos = {} as Ficha['movimentos'];
  for (const [k, v] of Object.entries(a.movimentos)) movimentos[k as IdMovimento] = colunas(v);
  movimentos.passoRecuoDiagonal = colunas(diagonal(a.movimentos.passoRecuo));
  movimentos.passoLateralDiagonal = colunas(diagonal(a.movimentos.passoLateral));
  const armas: Record<string, FichaArma> = {};
  for (const [id, uso] of Object.entries(a.armas)) {
    const dados = ARMAS_ANTIGAS[id];
    const golpes: FichaArma['golpes'] = {};
    for (const [g, tempos] of Object.entries(uso.golpes) as [Golpe, Tempos][]) {
      const dg = dados.golpes[g]!;
      const fg: FichaGolpe = { golpe: g, nome: g === 'estocada' ? 'Estocada' : 'Corte', tempos: colunas(tempos), espaco: dg.espaco, valor: dados.valor };
      if (dg.alcance) fg.alcance = dg.alcance;
      if (dg.perfuracao) fg.porQuadrado = dg.perfuracao / ESPESSURA;
      if (dg.area) fg.area = dg.area;
      golpes[g] = fg;
    }
    const d = colunas(t(uso.defesa, 0, uso.defesa));
    const defesa = {} as FichaArma['defesa'];
    for (const [n, v] of Object.entries(d)) defesa[n as keyof typeof d] = { armacao: v.armacao, retomada: v.retomada };
    armas[id] = { id, nome: dados.nome, umaMao: false, golpes, defesa };
  }
  return { id: a.id, nome: a.nome, cor: a.cor, minimo: a.minimo, movimentos, armas, armaInicial: Object.keys(a.armas)[0], corpo: CORPO_HUMANO };
};

export const LANCEIRO: Ficha = converter({
  id: 'lanceiro',
  nome: 'Lanceiro',
  cor: '#b91c1c',
  minimo: 16,
  movimentos: {
    passoAvanco: t(7, 14, 10),
    passoAvanco15: t(9, 21, 14),
    passoRecuo: t(9, 19, 14),
    meioPassoRecuo: t(9, 10, 14),
    passoLateral: t(8, 16, 12),
    meioPassoAvanco: t(7, 7, 10),
    quebrarAngulo: t(7, 7, 10),
    virar90: t(0, 36, 0),
    // Largar 18 + sacar 36 (ver docs/combate/DECISOES.md).
    trocarArma: t(18, 0, 36),
    passoRapido: t(0, 28, 0),
    corrida: t(19, 7, 0),
    salto: t(22, 18, 20),
    jogarNoChao: t(0, 20, 25),
  },
  armas: {
    lanca: { golpes: { estocada: t(24, 10, 34) }, defesa: 16 },
    espadaCurta: { golpes: { estocada: t(28, 12, 29), corte: t(32, 20, 33) }, defesa: 10 },
    adaga: { golpes: { estocada: t(20, 9, 20) }, defesa: 9 },
  },
});

export const ESPADACHIM: Ficha = converter({
  id: 'espadachim',
  nome: 'Espadachim',
  cor: '#1d4ed8',
  minimo: 14,
  movimentos: {
    passoAvanco: t(6, 13, 10),
    passoAvanco15: t(8, 20, 14),
    passoRecuo: t(9, 18, 13),
    meioPassoRecuo: t(9, 9, 13),
    passoLateral: t(8, 15, 11),
    meioPassoAvanco: t(6, 7, 10),
    quebrarAngulo: t(6, 7, 10),
    virar90: t(0, 34, 0),
    trocarArma: t(18, 0, 36),
    passoRapido: t(0, 26, 0),
    corrida: t(18, 7, 0),
    salto: t(20, 17, 20),
    jogarNoChao: t(0, 20, 25),
  },
  armas: {
    espadaLonga: { golpes: { estocada: t(40, 15, 40), corte: t(44, 24, 44) }, defesa: 12 },
    adaga: { golpes: { estocada: t(20, 9, 20) }, defesa: 9 },
  },
});
