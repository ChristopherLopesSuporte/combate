// Personagens padrão da fase 4. Os tempos saem da ficha (combate/ficha.ts).

import { ROTEIROS } from '../controladores/padrao.ts';
import { CORPO_HUMANO, type Personagem } from '../modelo.ts';

const copia = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;

export const LANCEIRO: Personagem = {
  id: 'lanceiro',
  nome: 'Lanceiro',
  cor: '#b91c1c',
  atributos: { FOR: 65, AGI: 65, PER: 60, INT: 0 },
  hab: { lanca: 65, espadaCurta: 65, adaga: 65 },
  armas: [{ arma: 'lanca' }, { arma: 'espadaCurta' }, { arma: 'adaga' }],
  roteiro: copia(ROTEIROS.lanceiro),
  corpo: copia(CORPO_HUMANO),
};

export const ESPADACHIM: Personagem = {
  id: 'espadachim',
  nome: 'Espadachim',
  cor: '#1d4ed8',
  atributos: { FOR: 60, AGI: 60, PER: 80, INT: 0 },
  hab: { espadaLonga: 70, adaga: 70 },
  armas: [{ arma: 'espadaLonga' }, { arma: 'adaga' }],
  roteiro: copia(ROTEIROS.espadachim),
  corpo: copia(CORPO_HUMANO),
};

export const PERSONAGENS_PADRAO: Personagem[] = [LANCEIRO, ESPADACHIM];
