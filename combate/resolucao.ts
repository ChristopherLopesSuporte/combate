import type { Config } from './config.ts';
import type { Cs, Gravidade, Local, Nivel } from './tipos.ts';

// Contato 0 = raspão. Menor que a metade = leve. Da metade até o total = sério. Total ou mais = grave.
export const gravidade = (contato: Cs, total: Cs): Gravidade => {
  if (contato <= 0) return 'raspao';
  if (contato >= total) return 'grave';
  if (contato * 2 >= total) return 'serio';
  return 'leve';
};

export const localDoDado = (d10: number, config: Config): Local =>
  (config.locais.find((l) => d10 <= l.ate) ?? config.locais[config.locais.length - 1]).local;

// Grave no tronco ou qualquer ferimento na cabeça = vital = fora de combate.
export const ehVital = (local: Local, nivel: Nivel) => local === 'cabeca' || (local === 'tronco' && nivel === 'grave');
