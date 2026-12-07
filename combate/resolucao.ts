import type { Config } from './config.ts';
import type { Corpo, Cs, Gravidade, Local, Nivel, Parte } from './tipos.ts';

// Contato 0 = raspão. Menor que a metade = leve. Da metade até o total = sério. Total ou mais = grave.
export const gravidade = (contato: Cs, total: Cs): Gravidade => {
  if (contato <= 0) return 'raspao';
  if (contato >= total) return 'grave';
  if (contato * 2 >= total) return 'serio';
  return 'leve';
};

/** Local pelo d10, na tabela do corpo do alvo. */
export const localDoDado = (d10: number, locais: Corpo['locais']): Local =>
  (locais.find((l) => d10 <= l.ate) ?? locais[locais.length - 1]).local;

// Grave no tronco ou qualquer ferimento na cabeça = vital = fora de combate.
export const ehVital = (local: Local, nivel: Nivel) => local === 'cabeca' || (local === 'tronco' && nivel === 'grave');

const ORDEM: Nivel[] = ['normal', 'leve', 'serio', 'grave'];
const pior = (a: Nivel, b: Nivel): Nivel => (ORDEM.indexOf(a) >= ORDEM.indexOf(b) ? a : b);

// Nível de uma parte do corpo somando os ferimentos dela.
export const nivelDoLocal = (ferimentos: { local: Local; nivel: Nivel }[], local: Local, config: Config): Nivel => {
  const daParte = ferimentos.filter((f) => f.local === local).map((f) => f.nivel);
  if (daParte.length === 0) return 'normal';
  if (config.escolhas.niveisFerimento === 'leve') {
    // Dois níveis: ferido (usa a coluna Sério) e grave. Sem acúmulo.
    return daParte.includes('grave') ? 'grave' : 'serio';
  }
  // Complexa: o pior, e cada ferimento a mais na mesma parte sobe um nível.
  const maior = daParte.reduce(pior, 'normal');
  const i = Math.min(ORDEM.indexOf(maior) + daParte.length - 1, ORDEM.length - 1);
  return ORDEM[i];
};

// Braço afeta ataques, defesas e troca de arma. Perna afeta deslocamentos. Tronco afeta tudo.
// [SUPOSIÇÃO do prompt] Tronco + membro feridos: vale o pior dos dois.
export const nivelDoMovimento = (ferimentos: { local: Local; nivel: Nivel }[], partes: Parte[], config: Config): Nivel => {
  let nivel = nivelDoLocal(ferimentos, 'tronco', config);
  if (partes.includes('bracos')) nivel = pior(nivel, nivelDoLocal(ferimentos, 'braco', config));
  if (partes.includes('pernas')) nivel = pior(nivel, nivelDoLocal(ferimentos, 'perna', config));
  return nivel;
};
