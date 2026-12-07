// Roteiros iniciais, um arquivo de dados por combatente (editáveis à mão).
import lanceiro from './roteiros/lanceiro.json' with { type: 'json' };
import espadachim from './roteiros/espadachim.json' with { type: 'json' };
import { lerRoteiro, type Roteiro } from './roteiro.ts';

export const ROTEIROS: Record<string, Roteiro> = {
  lanceiro: lerRoteiro(lanceiro, 'roteiros/lanceiro.json'),
  espadachim: lerRoteiro(espadachim, 'roteiros/espadachim.json'),
};
