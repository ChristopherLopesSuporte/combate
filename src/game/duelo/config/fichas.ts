import type { Ficha } from '../tipos';

/**
 * =============================================================================
 * FICHAS DO PLAYTEST
 * =============================================================================
 *
 * Os dois duelistas, com os numeros exatos do documento. Vida 100 para os
 * dois, provisoria, so' para o playtest.
 *
 * Familiaridade: "neste duelo, os dois sao x0,7" (mesma familia, nenhum treinou
 * contra a arma do outro).
 */

export const LANCEIRO: Ficha = {
  id: 'lanceiro',
  nome: 'Lanceiro',
  atributos: { for: 65, agi: 60, hab: 70, per: 65 },
  hp: 100,
  hpMax: 100,
  armas: ['lanca', 'espada_curta', 'adaga'],
  armaEmMaos: 'lanca',
  reacao: { simples: 11, condicao: 21, escolha: 35 },
  passo: { avanco: 31, recuo: 42, lateral: 36, rapido: 28 },
  esquiva: {
    tronco: { armacao: 6, execucao: 11, retomada: 8 },
    deslocamento: { armacao: 7, execucao: 13, retomada: 10 },
    recuo: { armacao: 8, execucao: 16, retomada: 11 }
  },
  corrida: { armacao: 19, aceleracao: 6.6, velMax: 9.58, bufferFrenagem: 50 },
  chute: { frontal: 71, rodado: 98 },
  familiaridade: {
    espada_longa: 'familia',
    lanca: 'propria',
    espada_curta: 'propria',
    adaga: 'propria'
  },
  perDedicado: 1,
  overrides: {
    // O tutorial declara estes totais direto; sem os pesos por atributo, o
    // valor fixo e' o que mantem a ficha identica ao documento.
    maestria: { espada_curta: 197, adaga: 196.5 }
  }
};

export const ESPADACHIM: Ficha = {
  id: 'espadachim',
  nome: 'Espadachim',
  atributos: { for: 55, agi: 70, hab: 75, per: 75 },
  hp: 100,
  hpMax: 100,
  armas: ['espada_longa', 'adaga'],
  armaEmMaos: 'espada_longa',
  reacao: { simples: 10, condicao: 20, escolha: 33 },
  passo: { avanco: 29, recuo: 40, lateral: 34, rapido: 26 },
  esquiva: {
    tronco: { armacao: 5, execucao: 11, retomada: 8 },
    deslocamento: { armacao: 6, execucao: 12, retomada: 10 },
    recuo: { armacao: 7, execucao: 15, retomada: 11 }
  },
  corrida: { armacao: 18, aceleracao: 6.2, velMax: 9.58, bufferFrenagem: 50 },
  chute: { frontal: 68, rodado: 94 },
  familiaridade: {
    lanca: 'familia',
    espada_curta: 'familia',
    adaga: 'familia',
    espada_longa: 'propria'
  },
  perDedicado: 1
};

export const FICHAS_PADRAO: Record<string, Ficha> = {
  [LANCEIRO.id]: LANCEIRO,
  [ESPADACHIM.id]: ESPADACHIM
};

export function clonarFichas(base: Record<string, Ficha> = FICHAS_PADRAO): Record<string, Ficha> {
  return JSON.parse(JSON.stringify(base)) as Record<string, Ficha>;
}
