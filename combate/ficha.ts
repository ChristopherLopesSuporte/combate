import type { Config } from './config.ts';
import { comPct } from './tempo.ts';
import type { Local, Nivel, Parte, Tempos } from './tipos.ts';

const ORDEM: Nivel[] = ['normal', 'leve', 'serio', 'grave'];
const pior = (a: Nivel, b: Nivel): Nivel => (ORDEM.indexOf(a) >= ORDEM.indexOf(b) ? a : b);

// Ficha: armação e retomada aumentam com o ferimento, execução não muda.
export const temposComNivel = (base: Tempos, nivel: Nivel, config: Config): Tempos => {
  if (nivel === 'normal') return { ...base };
  const pct = config.ferimentoPct[nivel];
  return { armacao: comPct(base.armacao, pct), execucao: base.execucao, retomada: comPct(base.retomada, pct) };
};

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
export const nivelDoMovimento = (
  ferimentos: { local: Local; nivel: Nivel }[],
  partes: Parte[],
  config: Config,
): Nivel => {
  let nivel = nivelDoLocal(ferimentos, 'tronco', config);
  if (partes.includes('bracos')) nivel = pior(nivel, nivelDoLocal(ferimentos, 'braco', config));
  if (partes.includes('pernas')) nivel = pior(nivel, nivelDoLocal(ferimentos, 'perna', config));
  return nivel;
};
