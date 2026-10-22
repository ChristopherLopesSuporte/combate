import type { Arma } from '../tipos';

/**
 * =============================================================================
 * ARMAS DO PLAYTEST
 * =============================================================================
 *
 * Os tempos, danos, alcances e espacos sao os das tabelas do playtest. So' o
 * Direto tem execucao que cresce com a distancia; os outros golpes tem
 * execucao fixa.
 *
 * Os tempos e danos valem para a MAESTRIA DE REFERENCIA de
 * cada arma. Com outros atributos, derivacao.ts escala a partir daqui (ou a
 * ficha manda um valor fixo e a formula sai de cena).
 *
 * A linha de cada golpe vem da inferencia da secao 7 do v3 (Direto=Central,
 * Descendente=Alto, Ascendente=Baixo, Lateral=Lateral). O Coice o tutorial nao
 * classifica; fica central, que e' de onde ele vem.
 */

export const LANCA: Arma = {
  id: 'lanca',
  nome: 'Lanca',
  familia: 'haste',
  maos: 2,
  // 0,6/1,0/1,4 esta' escrito no tutorial, na conta de leitura do espadachim.
  pesos: { for: 0.6, agi: 1.0, hab: 1.4 },
  referencia: { maestria: 197, for: 65 },
  alcanceMin: 3.5,
  alcanceMax: 5.5,
  parry: 16,
  largar: 18,
  sacar: 36,
  golpes: [
    {
      id: 'direto',
      nome: 'Direto',
      linha: 'central',
      armacao: 24,
      execucao: 10,
      retomada: 34,
      dano: 84,
      alcanceMin: 3.5,
      alcanceMax: 5.5,
      // 1,8cs por quadrado: a 3,5 chega em 30cs, a 5,5 em 34cs.
      execucaoPorDistancia: true,
      espacoLateral: 0,
      espacoTraseiro: 2
    },
    {
      id: 'descendente',
      nome: 'Descendente',
      linha: 'alto',
      armacao: 35,
      execucao: 15,
      retomada: 41,
      dano: 39,
      alcanceMin: 3.5,
      alcanceMax: 4.5,
      espacoLateral: 1,
      espacoTraseiro: 2
    },
    {
      id: 'lateral',
      nome: 'Lateral',
      linha: 'lateral',
      armacao: 33,
      execucao: 16,
      retomada: 39,
      dano: 32,
      alcanceMin: 3.5,
      alcanceMax: 4.5,
      espacoLateral: 1,
      espacoTraseiro: 2
    },
    {
      id: 'ascendente',
      nome: 'Ascendente',
      linha: 'baixo',
      armacao: 36,
      execucao: 15,
      retomada: 41,
      dano: 39,
      alcanceMin: 3.5,
      alcanceMax: 4.5,
      espacoLateral: 1,
      espacoTraseiro: 2
    },
    {
      // Existe exatamente onde a lanca normal nao serve: colado.
      id: 'coice',
      nome: 'Coice',
      linha: 'central',
      armacao: 16,
      execucao: 5,
      retomada: 39,
      dano: 26,
      alcanceMin: 0,
      alcanceMax: 1,
      espacoLateral: 0,
      espacoTraseiro: 0.5
    }
  ]
};

export const ESPADA_LONGA: Arma = {
  id: 'espada_longa',
  nome: 'Espada longa',
  familia: 'espada',
  maos: 2,
  // 1,0/1,0/1,0 esta' escrito no tutorial, na conta de leitura do lanceiro.
  pesos: { for: 1.0, agi: 1.0, hab: 1.0 },
  referencia: { maestria: 200, for: 55 },
  alcanceMin: 1.5,
  alcanceMax: 3,
  parry: 12,
  largar: 18,
  sacar: 36,
  golpes: [
    {
      id: 'direto',
      nome: 'Direto',
      linha: 'central',
      armacao: 40,
      execucao: 15,
      retomada: 40,
      dano: 66,
      alcanceMin: 1.5,
      alcanceMax: 3,
      // 5cs por quadrado: a 1,5 chega em 48cs, a 3 em 55cs.
      execucaoPorDistancia: true,
      espacoLateral: 0,
      espacoTraseiro: 1
    },
    {
      id: 'descendente',
      nome: 'Descendente',
      linha: 'alto',
      armacao: 46,
      execucao: 23,
      retomada: 45,
      dano: 73,
      alcanceMin: 1.5,
      alcanceMax: 2,
      espacoLateral: 1.5,
      espacoTraseiro: 1.5
    },
    {
      id: 'lateral',
      nome: 'Lateral',
      linha: 'lateral',
      armacao: 44,
      execucao: 24,
      retomada: 44,
      dano: 66,
      alcanceMin: 1.5,
      alcanceMax: 2,
      espacoLateral: 1.5,
      espacoTraseiro: 1.5
    },
    {
      id: 'ascendente',
      nome: 'Ascendente',
      linha: 'baixo',
      armacao: 47,
      execucao: 23,
      retomada: 47,
      dano: 59,
      alcanceMin: 1.5,
      alcanceMax: 2,
      espacoLateral: 1.5,
      espacoTraseiro: 1.5
    }
  ]
};

/**
 * Espada curta e adaga: o tutorial da' os tempos, o dano e a maestria TOTAL do
 * lanceiro com elas (197 e 196,5), mas nao os pesos por atributo. Os pesos
 * abaixo sao uma leitura plausivel (arma curta pede mais tecnica e menos
 * forca) e servem para quem ENFRENTA a arma calcular a leitura. A maestria do
 * lanceiro com elas vem como valor fixo na ficha, entao a ficha sai identica
 * ao tutorial de qualquer jeito.
 */
export const ESPADA_CURTA: Arma = {
  id: 'espada_curta',
  nome: 'Espada curta',
  familia: 'espada',
  maos: 1,
  pesos: { for: 0.8, agi: 1.0, hab: 1.2 },
  referencia: { maestria: 197, for: 65 },
  alcanceMin: 1,
  alcanceMax: 2,
  parry: 10,
  largar: 18,
  sacar: 36,
  golpes: [
    {
      id: 'direto',
      nome: 'Direto',
      linha: 'central',
      armacao: 28,
      execucao: 12,
      retomada: 29,
      dano: 65,
      alcanceMin: 1,
      alcanceMax: 2,
      espacoLateral: 0,
      espacoTraseiro: 0.5
    },
    {
      id: 'descendente',
      nome: 'Descendente',
      linha: 'alto',
      armacao: 33,
      execucao: 18,
      retomada: 34,
      dano: 65,
      alcanceMin: 1,
      alcanceMax: 2,
      espacoLateral: 1,
      espacoTraseiro: 0.5
    },
    {
      id: 'lateral',
      nome: 'Lateral',
      linha: 'lateral',
      armacao: 32,
      execucao: 20,
      retomada: 33,
      dano: 65,
      alcanceMin: 1,
      alcanceMax: 2,
      espacoLateral: 1,
      espacoTraseiro: 0.5
    },
    {
      id: 'ascendente',
      nome: 'Ascendente',
      linha: 'baixo',
      armacao: 34,
      execucao: 19,
      retomada: 36,
      dano: 58,
      alcanceMin: 1,
      alcanceMax: 2,
      espacoLateral: 1,
      espacoTraseiro: 0.5
    }
  ]
};

export const ADAGA: Arma = {
  id: 'adaga',
  nome: 'Adaga',
  familia: 'adaga',
  maos: 1,
  pesos: { for: 0.4, agi: 1.2, hab: 1.4 },
  referencia: { maestria: 196.5, for: 65 },
  alcanceMin: 0,
  alcanceMax: 1,
  parry: 9,
  largar: 18,
  sacar: 36,
  golpes: [
    {
      id: 'direto',
      nome: 'Direto',
      linha: 'central',
      armacao: 20,
      execucao: 9,
      retomada: 20,
      dano: 65,
      alcanceMin: 0,
      alcanceMax: 1,
      espacoLateral: 0,
      espacoTraseiro: 0
    },
    // So' o Lateral pede meio quadrado de lado.
    {
      id: 'descendente',
      nome: 'Descendente',
      linha: 'alto',
      armacao: 24,
      execucao: 15,
      retomada: 22,
      dano: 58,
      alcanceMin: 0,
      alcanceMax: 1,
      espacoLateral: 0,
      espacoTraseiro: 0
    },
    {
      id: 'lateral',
      nome: 'Lateral',
      linha: 'lateral',
      armacao: 22,
      execucao: 15,
      retomada: 23,
      dano: 52,
      alcanceMin: 0,
      alcanceMax: 1,
      espacoLateral: 0.5,
      espacoTraseiro: 0
    },
    {
      id: 'ascendente',
      nome: 'Ascendente',
      linha: 'baixo',
      armacao: 25,
      execucao: 14,
      retomada: 21,
      dano: 58,
      alcanceMin: 0,
      alcanceMax: 1,
      espacoLateral: 0,
      espacoTraseiro: 0
    }
  ]
};

export const ARMAS_PADRAO: Record<string, Arma> = {
  [LANCA.id]: LANCA,
  [ESPADA_LONGA.id]: ESPADA_LONGA,
  [ESPADA_CURTA.id]: ESPADA_CURTA,
  [ADAGA.id]: ADAGA
};

export function clonarArmas(base: Record<string, Arma> = ARMAS_PADRAO): Record<string, Arma> {
  return JSON.parse(JSON.stringify(base)) as Record<string, Arma>;
}
