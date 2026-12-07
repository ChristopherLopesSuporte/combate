import type { BaseMovimento, Tempos } from './tipos.ts';

// Constantes das contas da ficha. Tudo editável (tela Regras). Nada disso fica no motor.

export interface Regras {
  /** Mínimo da percepção = base ÷ (1 + PER ÷ 100). */
  percepcaoBase: number;
  /** Peso por mão até este valor: Corpo = AGI. */
  pesoLeve: number;
  /** Peso por mão até este valor: Corpo = (FOR + AGI) ÷ 2. Acima: FOR. */
  pesoMedio: number;
  /** FOR mínima = peso por mão × este fator. */
  fatorForMinima: number;
  /** Arma de duas mãos usada com uma: tempos × isto. */
  umaMao: number;
  /** Arma de duas mãos usada com uma: alcance máximo + isto. */
  umaMaoAlcance: number;
  /** Ferimento: armação e retomada × isto. */
  ferimento: { leve: number; serio: number; grave: number };
  /** Passo de recuo ou lateral na diagonal: execução e retomada × isto. */
  passoDiagonal: number;
  /** Tamanho do quadrado. */
  quadradoCm: number;
  /** Tempos base dos movimentos (entram com AGI). */
  movimentos: Record<BaseMovimento, Tempos>;
}

const t = (armacao: number, execucao: number, retomada: number): Tempos => ({ armacao, execucao, retomada });

export const REGRAS_PADRAO: Regras = {
  percepcaoBase: 25,
  pesoLeve: 1,
  pesoMedio: 2,
  fatorForMinima: 20,
  umaMao: 1.2,
  umaMaoAlcance: 0.5,
  ferimento: { leve: 1.1, serio: 1.25, grave: 1.5 },
  passoDiagonal: 1.5,
  quadradoCm: 50,
  movimentos: {
    passoAvanco: t(12, 23, 17),
    passoRecuo: t(15, 31, 23),
    passoLateral: t(13, 26, 20),
    meioPassoAvanco: t(12, 12, 17),
    quebrarAngulo: t(12, 12, 17),
    // Daqui para baixo: valor do lanceiro × 1,65 (docs/combate/DECISOES.md, fase 4).
    passoAvanco15: t(15, 35, 23),
    meioPassoRecuo: t(15, 17, 23),
    virar90: t(0, 59, 0),
    trocarArma: t(30, 0, 59),
    passoRapido: t(0, 46, 0),
    corrida: t(31, 12, 0),
    salto: t(36, 30, 33),
    jogarNoChao: t(0, 33, 41),
  },
};

export const NOME_MOVIMENTO: Record<BaseMovimento, string> = {
  passoAvanco: 'Passo de avanço',
  passoAvanco15: 'Passo de avanço de 1,5',
  passoRecuo: 'Passo de recuo',
  meioPassoRecuo: 'Meio passo de recuo',
  passoLateral: 'Passo lateral',
  meioPassoAvanco: 'Meio passo de avanço',
  quebrarAngulo: 'Quebrar o ângulo',
  virar90: 'Virar 90°',
  trocarArma: 'Trocar de arma',
  passoRapido: 'Passo rápido (por quadrado)',
  corrida: 'Corrida (por quadrado)',
  salto: 'Salto',
  jogarNoChao: 'Jogar-se no chão',
};
