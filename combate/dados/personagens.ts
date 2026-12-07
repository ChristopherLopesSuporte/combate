import type { DadosPersonagem, Tempos } from '../tipos.ts';

// Coluna "Normal" do documento de regras. Os níveis de ferimento saem da fórmula (combate/ficha.ts).

const t = (armacao: number, execucao: number, retomada: number): Tempos => ({ armacao, execucao, retomada });

export const LANCEIRO: DadosPersonagem = {
  id: 'lanceiro',
  nome: 'Lanceiro',
  minimo: 16,
  virar90: 36,
  passos: {
    passoAvanco: t(7, 14, 10),
    passoAvanco15: t(9, 21, 14),
    passoRecuo: t(9, 19, 14),
    meioPassoRecuo: t(9, 10, 14),
    passoLateral: t(8, 16, 12),
    meioPassoAvanco: t(7, 7, 10),
    quebrarAngulo: t(7, 7, 10),
  },
  // Largar 18 + sacar 36 (ver docs/combate/DECISOES.md).
  trocarArma: t(18, 0, 36),
  passoRapidoPorQuadrado: 28,
  corrida: { armacao: 19, porQuadrado: 7 },
  salto: t(22, 18, 20),
  jogarNoChao: t(0, 20, 25),
  armas: {
    lanca: { golpes: { estocada: t(24, 10, 34) }, defesa: { armacao: 16, retomada: 16 } },
    espadaCurta: {
      golpes: { estocada: t(28, 12, 29), corte: t(32, 20, 33) },
      defesa: { armacao: 10, retomada: 10 },
    },
    adaga: { golpes: { estocada: t(20, 9, 20) }, defesa: { armacao: 9, retomada: 9 } },
  },
  armaInicial: 'lanca',
};

export const ESPADACHIM: DadosPersonagem = {
  id: 'espadachim',
  nome: 'Espadachim',
  minimo: 14,
  virar90: 34,
  passos: {
    passoAvanco: t(6, 13, 10),
    passoAvanco15: t(8, 20, 14),
    passoRecuo: t(9, 18, 13),
    meioPassoRecuo: t(9, 9, 13),
    passoLateral: t(8, 15, 11),
    meioPassoAvanco: t(6, 7, 10),
    quebrarAngulo: t(6, 7, 10),
  },
  trocarArma: t(18, 0, 36),
  passoRapidoPorQuadrado: 26,
  corrida: { armacao: 18, porQuadrado: 7 },
  salto: t(20, 17, 20),
  jogarNoChao: t(0, 20, 25),
  armas: {
    espadaLonga: {
      golpes: { estocada: t(40, 15, 40), corte: t(44, 24, 44) },
      defesa: { armacao: 12, retomada: 12 },
    },
    adaga: { golpes: { estocada: t(20, 9, 20) }, defesa: { armacao: 9, retomada: 9 } },
  },
  armaInicial: 'espadaLonga',
};

export const PERSONAGENS: Record<string, DadosPersonagem> = {
  lanceiro: LANCEIRO,
  espadachim: ESPADACHIM,
};
