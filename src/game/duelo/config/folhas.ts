import type { FolhaReacao } from '../tipos';

/**
 * =============================================================================
 * FOLHAS DE REACAO DO PLAYTEST
 * =============================================================================
 *
 * "Cada personagem vem pronto, com o estilo de combate pronto." Uma folha por
 * arma: o lanceiro com a espada curta luta de outro jeito.
 *
 * As respostas viram o algoritmo do combatente. Toda resposta que depende do
 * inimigo custa uma reacao. Tudo aqui e' editavel na preparacao.
 *
 * Faixas: vale a primeira cuja distancia serve ("ate' 5,5 estoco, acima
 * espero" = [{ ate: 5.5, Direto }, { espera }]).
 */

const LANCEIRO_LANCA: FolhaReacao = {
  distanciaManter: 5,
  reflexo: { tipo: 'parry', linha: 'central' },
  desisteComHp: 15,
  respostas: {
    // Percebe o passo no comeco: a 6,5 o passo dele termina dentro da lanca.
    aproximacao: [{ ate: 3, opcaoId: 'passo:tras' }, { ate: 6.5, opcaoId: 'ataque:direto' }, { opcaoId: 'espera' }],
    distanciamento: [{ ate: 6, opcaoId: 'espera' }, { opcaoId: 'passo:frente' }],
    'ataque:direto': [{ opcaoId: 'parry:central' }],
    'ataque:descendente': [{ opcaoId: 'parry:alto' }],
    'ataque:lateral': [{ opcaoId: 'parry:lateral' }],
    'ataque:ascendente': [{ opcaoId: 'parry:baixo' }],
    'armado:direto': [{ ate: 3, opcaoId: 'passo:tras' }, { ate: 5.5, opcaoId: 'ataque:direto' }],
    'armado:descendente': [{ ate: 3, opcaoId: 'passo:tras' }, { ate: 5.5, opcaoId: 'ataque:direto' }],
    'armado:lateral': [{ ate: 3, opcaoId: 'passo:tras' }, { ate: 5.5, opcaoId: 'ataque:direto' }],
    'armado:ascendente': [{ ate: 3, opcaoId: 'passo:tras' }, { ate: 5.5, opcaoId: 'ataque:direto' }],
    retomada: [
      { ate: 1, opcaoId: 'ataque:coice' },
      { ate: 3, opcaoId: 'passo:tras' },
      { ate: 5.5, opcaoId: 'ataque:direto' },
      { opcaoId: 'passo:frente' }
    ],
    perto_demais: [{ ate: 1, opcaoId: 'ataque:coice' }, { opcaoId: 'passo:tras' }],
    parede_atras: [{ ate: 3, opcaoId: 'troca_arma:espada_curta' }, { opcaoId: 'passo:esquerda' }],
    meu_ataque_falhou: [{ opcaoId: 'passo:tras' }],
    meu_ataque_acertou: [{ opcaoId: 'espera' }],
    fui_acertado: [{ opcaoId: 'passo:tras' }],
    troca_arma: [{ ate: 5.5, opcaoId: 'ataque:direto' }, { opcaoId: 'passo:frente' }],
    quebra_angulo: [{ opcaoId: 'virar' }],
    nada: [{ ate: 3, opcaoId: 'passo:tras' }, { ate: 5.5, opcaoId: 'ataque:direto' }]
  }
};

const LANCEIRO_ESPADA_CURTA: FolhaReacao = {
  distanciaManter: 1.5,
  reflexo: { tipo: 'parry', linha: 'central' },
  desisteComHp: 15,
  respostas: {
    aproximacao: [{ ate: 2, opcaoId: 'ataque:direto' }, { opcaoId: 'espera' }],
    distanciamento: [{ opcaoId: 'passo:frente' }],
    'ataque:direto': [{ opcaoId: 'parry:central' }],
    'ataque:descendente': [{ opcaoId: 'parry:alto' }],
    'ataque:lateral': [{ opcaoId: 'parry:lateral' }],
    'ataque:ascendente': [{ opcaoId: 'parry:baixo' }],
    retomada: [{ ate: 2, opcaoId: 'ataque:direto' }, { opcaoId: 'passo_rapido:frente' }],
    perto_demais: [{ opcaoId: 'passo:tras' }],
    meu_ataque_falhou: [{ opcaoId: 'espera' }],
    meu_ataque_acertou: [{ opcaoId: 'espera' }],
    fui_acertado: [{ opcaoId: 'passo:tras' }],
    quebra_angulo: [{ opcaoId: 'virar' }],
    nada: [{ ate: 2, opcaoId: 'ataque:direto' }]
  }
};

const LANCEIRO_ADAGA: FolhaReacao = {
  distanciaManter: 1,
  reflexo: { tipo: 'parry', linha: 'central' },
  desisteComHp: 15,
  respostas: {
    aproximacao: [{ ate: 1, opcaoId: 'ataque:direto' }, { opcaoId: 'espera' }],
    distanciamento: [{ opcaoId: 'passo:frente' }],
    'ataque:direto': [{ opcaoId: 'parry:central' }],
    'ataque:descendente': [{ opcaoId: 'parry:alto' }],
    'ataque:lateral': [{ opcaoId: 'parry:lateral' }],
    'ataque:ascendente': [{ opcaoId: 'parry:baixo' }],
    retomada: [{ ate: 1, opcaoId: 'ataque:direto' }, { opcaoId: 'passo_rapido:frente' }],
    quebra_angulo: [{ opcaoId: 'virar' }],
    nada: [{ ate: 1, opcaoId: 'ataque:direto' }]
  }
};

/**
 * O espadachim quer entrar no alcance dele. Contra o Direto da lanca, rebate
 * e sai da linha; na retomada da lanca, entra com passo rapido.
 */
const ESPADACHIM_ESPADA_LONGA: FolhaReacao = {
  distanciaManter: 2.5,
  reflexo: { tipo: 'parry', linha: 'central' },
  desisteComHp: 15,
  respostas: {
    aproximacao: [{ ate: 3, opcaoId: 'ataque:direto' }, { opcaoId: 'espera' }],
    distanciamento: [{ opcaoId: 'espera' }],
    'ataque:direto': [{ opcaoId: 'rebater:central' }],
    'ataque:descendente': [{ opcaoId: 'parry:alto' }],
    'ataque:lateral': [{ opcaoId: 'parry:lateral' }],
    'ataque:ascendente': [{ opcaoId: 'parry:baixo' }],
    'ataque:coice': [{ opcaoId: 'parry:central' }],
    'armado:direto': [{ ate: 3, opcaoId: 'ataque:direto' }, { opcaoId: 'espera' }],
    retomada: [
      { ate: 3, opcaoId: 'ataque:direto' },
      { opcaoId: 'passo_rapido:frente', quadrados: 2 }
    ],
    perto_demais: [{ opcaoId: 'passo:tras' }],
    parede_atras: [{ opcaoId: 'passo:esquerda' }],
    meu_ataque_falhou: [{ opcaoId: 'passo:tras' }],
    meu_ataque_acertou: [{ opcaoId: 'espera' }],
    fui_acertado: [{ opcaoId: 'passo:tras' }],
    troca_arma: [{ ate: 3, opcaoId: 'ataque:direto' }, { opcaoId: 'passo_rapido:frente', quadrados: 2 }],
    quebra_angulo: [{ opcaoId: 'virar' }],
    nada: [{ ate: 1.4, opcaoId: 'passo:tras' }, { ate: 3, opcaoId: 'ataque:direto' }]
  }
};

const ESPADACHIM_ADAGA: FolhaReacao = LANCEIRO_ADAGA;

export const FOLHAS_PADRAO: Record<string, Record<string, FolhaReacao>> = {
  lanceiro: {
    lanca: LANCEIRO_LANCA,
    espada_curta: LANCEIRO_ESPADA_CURTA,
    adaga: LANCEIRO_ADAGA
  },
  espadachim: {
    espada_longa: ESPADACHIM_ESPADA_LONGA,
    adaga: ESPADACHIM_ADAGA
  }
};

/** Folha vazia, para combatente ou arma sem folha pronta. */
export function folhaVazia(): FolhaReacao {
  return { distanciaManter: 0, respostas: {} };
}

export function clonarFolhas(fichaId: string): Record<string, FolhaReacao> {
  return JSON.parse(JSON.stringify(FOLHAS_PADRAO[fichaId] ?? {})) as Record<string, FolhaReacao>;
}
