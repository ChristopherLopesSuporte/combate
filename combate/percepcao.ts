import type { Config } from './config.ts';
import { arred } from './tempo.ts';
import type { Cs, DadosPersonagem } from './tipos.ts';

// "Percebe": início + Mínimo, sem dado.
export const tempoPercebe = (p: DadosPersonagem): Cs => p.minimo;

// "Vê o alvo": Mínimo × (15 + d10) ÷ 10, arredondado.
export const tempoVe = (p: DadosPersonagem, d10: number, config: Config): Cs =>
  arred((p.minimo * (config.percepcao.base + d10)) / config.percepcao.divisor);

export const faixaPercepcao = (p: DadosPersonagem, config: Config) => ({
  percebe: tempoPercebe(p),
  veMin: tempoVe(p, 1, config),
  veMax: tempoVe(p, config.percepcao.lados, config),
});
