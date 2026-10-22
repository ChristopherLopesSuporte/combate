import type { NivelFamiliaridade } from '../tipos';

/**
 * =============================================================================
 * REGRAS - TODOS OS NUMEROS GLOBAIS DO SISTEMA, EM UM LUGAR SO
 * =============================================================================
 *
 * Fonte unica dos valores que o v11/v3 tratam como constantes do sistema (e nao
 * da ficha de um lutador). Tudo aqui e' editavel na tela: o jogo e' de teste,
 * entao mexer nesses numeros e ver o duelo mudar E' o uso previsto.
 *
 * Os defaults reproduzem o playtest exatamente.
 */
export interface Regras {
  // --- Leitura -------------------------------------------------------------
  /** Fracao da armacao que voce precisa ver = K / (K + Maestria de Leitura). */
  constanteLeitura: number;
  familiaridade: Record<NivelFamiliaridade, number>;

  // --- Compromisso e cancelamento -----------------------------------------
  /** Passou disto da armacao, o golpe sai querendo ou nao. */
  comprometimentoPct: number;

  // --- Defesa --------------------------------------------------------------
  /** Voltar a guarda (sair da Guarda Armada) = esta fracao da retomada. */
  voltarAGuardaPct: number;
  /** d100 na defesa: variacao% = d100 / divisor. Sempre soma tempo. */
  usarD100Defesa: boolean;
  divisorD100Defesa: number;

  // --- Forca de ataque vs defesa ------------------------------------------
  /** Forca de defesa = FOR x este fator. */
  fatorForcaDefesa: number;
  /** Razao dano/forca de defesa: ate' onde cada resultado vale. */
  limiarParryLimpo: number;
  limiarGuardaAbalada: number;
  limiarGuardaQuebrada: number;
  /** Quanto a retomada cresce em cada caso. */
  retomadaAbalada: number;
  retomadaQuebrada: number;
  /** Quanto o defensor recua na guarda quebrada. */
  recuoGuardaQuebrada: number;

  // --- Finta ---------------------------------------------------------------
  /** PER efetivo que o alvo ganha a cada finta falhada do mesmo golpe. */
  ganhoPerPorFintaFalhada: number;
  contrapeMin: number;
  contrapeMax: number;
  /** Finta de corpo (fingir um passo): 1 a 2cs. */
  fintaCorpo: number;

  // --- Movimentos juntos ----------------------------------------------------
  /** Meio passo atacando: quanto as pernas avancam (e o alcance cresce). */
  meioPasso: number;

  // --- Folha de reacao ------------------------------------------------------
  /** A folha responde sozinha. Desligado, o relogio para em toda percepcao. */
  folhaResponde: boolean;

  // --- Percepcao -----------------------------------------------------------
  /**
   * Dificuldade de entender o que esta' acontecendo: o outro lado do
   * d100 + PER da Percepcao rolada (o v3 deixou isto em aberto).
   * Um numero so', para o admin calibrar no playtest.
   */
  dificuldadePercepcao: number;

  // --- Formulas de derivacao ----------------------------------------------
  /**
   * Quanto a maestria mexe nos tempos da arma:
   *   tempo = base x (maestriaRef / maestria) ^ sensibilidade
   * Em 1 os tempos escalam com a maestria; em 0 a ficha vira tabela fixa.
   */
  sensibilidadeTempoMaestria: number;
  /** Mesma ideia para o dano: dano = base x (FOR / forRef) ^ sensibilidade. */
  sensibilidadeDanoForca: number;

  // --- Grid ----------------------------------------------------------------
  /** Metros por quadrado. */
  metrosPorQuadrado: number;
  /** Quanto custa uma diagonal, em quadrados. */
  custoDiagonal: number;
  /**
   * Distancia minima entre dois corpos. Cada um ocupa um quadrado, entao
   * ninguem atravessa ninguem: o movimento para no contato (regra 4 do v3, que
   * tambem diz que nao existe clinch).
   */
  contatoMinimo: number;
  salaLargura: number;
  salaAltura: number;
  /** Na sala, o primeiro combatente (lanceiro) comeca a esta distancia da parede. */
  distanciaParedeInicial: number;
}

export const REGRAS_PADRAO: Regras = {
  constanteLeitura: 300,
  familiaridade: {
    propria: 1.0,
    familia: 0.7,
    vista: 0.4,
    nunca: 0.15
  },

  comprometimentoPct: 0.85,

  voltarAGuardaPct: 0.5,
  usarD100Defesa: true,
  divisorD100Defesa: 5,

  fatorForcaDefesa: 1.2,
  limiarParryLimpo: 1.3,
  limiarGuardaAbalada: 1.6,
  limiarGuardaQuebrada: 2.2,
  retomadaAbalada: 0.5,
  retomadaQuebrada: 1.0,
  recuoGuardaQuebrada: 0.5,

  ganhoPerPorFintaFalhada: 15,
  contrapeMin: 20,
  contrapeMax: 45,
  fintaCorpo: 2,

  meioPasso: 0.5,

  folhaResponde: true,

  dificuldadePercepcao: 50,

  sensibilidadeTempoMaestria: 1,
  sensibilidadeDanoForca: 1,

  metrosPorQuadrado: 0.5,
  custoDiagonal: 1.5,
  contatoMinimo: 1,
  salaLargura: 20,
  salaAltura: 20,
  distanciaParedeInicial: 5
};

/** Copia editavel das regras (a tela mexe nesta, nunca na constante acima). */
export function clonarRegras(base: Regras = REGRAS_PADRAO): Regras {
  return JSON.parse(JSON.stringify(base)) as Regras;
}
