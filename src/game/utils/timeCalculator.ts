/**
 * =============================================================================
 * TIME CALCULATOR - CALCULADORA CENTRALIZADA DE TEMPO
 * =============================================================================
 *
 * UNICO local onde o tempo de acoes e calculado.
 * Todos os outros sistemas devem usar estas funcoes.
 *
 * NOTA: Valores de balanceamento sao importados de GameBalance.ts
 *
 * Formula unificada:
 * 1. Calcular reducao baseada em atributos e tipo de acao
 * 2. Multiplicador = (100 - reducao) / 100, limitado entre 0.1 e 1.2
 * 3. Tempo apos atributos = Tempo base x Multiplicador
 * 4. d100: variacao de -49 a +50 ms (aplicado na execucao)
 * 5. Tempo final = Tempo apos atributos + variacao d100
 */

import type { Entity } from '../types';
import {
  TIME_CONFIG,
  SWORD_ATTACKS,
  DEFENSES,
  getAttackConfig,
  getDefenseConfig,
  type ICWeights,
} from '../config/GameBalance';

// =============================================================================
// TIPOS
// =============================================================================

/** Tipos de ação para cálculo de tempo */
export type ActionTimeType =
  | 'move'
  | 'attack'
  | 'defend'
  | 'wait'
  | 'use_item'
  | 'special';

/** Tipos de ataque (subtipo de attack) */
export type AttackSubType =
  | 'jab'
  | 'direto'
  | 'corte'
  | 'estocada'
  | 'aparar'
  | 'cut'      // Alias para corte (sistema tático)
  | 'thrust';  // Alias para estocada (sistema tático)

/** Tipos de defesa (subtipo de defend) */
export type DefenseSubType =
  | 'parry'    // Aparar - 150ms
  | 'dodge';   // Esquiva - 180ms

/** Pesos dos atributos para cada tipo de acao */
export interface AttributeWeights {
  vel: number;
  hab: number;
  agi: number;
  for: number;
}

/** Resultado do cálculo de tempo */
export interface TimeCalculationResult {
  /** Tempo base em ms (antes de aplicar atributos) */
  baseTime: number;
  /** Redução total pelos atributos (0-100) */
  reduction: number;
  /** Multiplicador aplicado (0.1 a 1.2) */
  multiplier: number;
  /** Tempo após aplicar atributos (antes do d100) */
  timeAfterAttributes: number;
  /** Atributos usados no cálculo */
  attributes: {
    vel: number;
    hab: number;
    agi: number;
    for: number;
  };
  /** Pesos usados no cálculo */
  weights: AttributeWeights;
  /** Se o d100 foi rolado */
  d100Rolled: boolean;
  /** Valor do d100 (1-100) */
  d100Roll?: number;
  /** Variação do d100 (-49 a +50) */
  d100Variation?: number;
  /** Tempo final (após d100) */
  finalTime?: number;
}

// =============================================================================
// CONFIGURACAO - TEMPOS BASE (importados de GameBalance.ts)
// =============================================================================

/**
 * Tempos base por tipo de acao (em ms)
 * FONTE: GameBalance.ts
 */
export const BASE_TIMES: Record<ActionTimeType, number> = {
  move: TIME_CONFIG.baseTimes.move,
  attack: TIME_CONFIG.baseTimes.attack,
  defend: TIME_CONFIG.baseTimes.defend,
  wait: TIME_CONFIG.baseTimes.wait,
  use_item: TIME_CONFIG.baseTimes.use_item,
  special: TIME_CONFIG.baseTimes.special,
};

/**
 * Tempos base por tipo de ataque (em ms)
 * FONTE: GameBalance.ts (SWORD_ATTACKS e LEGACY_ATTACKS)
 */
export const ATTACK_BASE_TIMES: Record<AttackSubType, number> = {
  jab: getAttackConfig('jab')?.baseTimeMs ?? 300,
  direto: getAttackConfig('direto')?.baseTimeMs ?? 500,
  corte: SWORD_ATTACKS.cut.baseTimeMs,
  estocada: SWORD_ATTACKS.thrust.baseTimeMs,
  aparar: DEFENSES.parry.baseTimeMs,
  cut: SWORD_ATTACKS.cut.baseTimeMs,
  thrust: SWORD_ATTACKS.thrust.baseTimeMs,
};

/**
 * Tempos base por tipo de defesa (em ms)
 * FONTE: GameBalance.ts (DEFENSES)
 */
export const DEFENSE_BASE_TIMES: Record<DefenseSubType, number> = {
  parry: DEFENSES.parry.baseTimeMs,
  dodge: DEFENSES.dodge.baseTimeMs,
};

// =============================================================================
// CONFIGURACAO - PESOS DOS ATRIBUTOS (importados de GameBalance.ts)
// =============================================================================

/**
 * Pesos dos atributos por tipo de acao
 * FONTE: GameBalance.ts (TIME_CONFIG.attributeWeights)
 */
export const ATTRIBUTE_WEIGHTS: Record<ActionTimeType, AttributeWeights> = {
  move: TIME_CONFIG.attributeWeights.move,
  attack: TIME_CONFIG.attributeWeights.attack,
  defend: TIME_CONFIG.attributeWeights.defend,
  wait: TIME_CONFIG.attributeWeights.wait,
  use_item: TIME_CONFIG.attributeWeights.use_item,
  special: TIME_CONFIG.attributeWeights.special,
};

/**
 * Pesos especificos por tipo de ataque
 * FONTE: GameBalance.ts (SWORD_ATTACKS e LEGACY_ATTACKS)
 */
export const ATTACK_WEIGHTS: Record<AttackSubType, AttributeWeights> = {
  jab: getAttackConfig('jab')?.icWeights ?? TIME_CONFIG.attributeWeights.attack,
  direto: getAttackConfig('direto')?.icWeights ?? TIME_CONFIG.attributeWeights.attack,
  corte: SWORD_ATTACKS.cut.icWeights,
  estocada: SWORD_ATTACKS.thrust.icWeights,
  aparar: DEFENSES.parry.icWeights,
  cut: SWORD_ATTACKS.cut.icWeights,
  thrust: SWORD_ATTACKS.thrust.icWeights,
};

/**
 * Pesos especificos por tipo de defesa
 * FONTE: GameBalance.ts (DEFENSES)
 */
export const DEFENSE_WEIGHTS: Record<DefenseSubType, AttributeWeights> = {
  parry: DEFENSES.parry.icWeights,
  dodge: DEFENSES.dodge.icWeights,
};

// =============================================================================
// FUNÇÕES PRINCIPAIS DE CÁLCULO
// =============================================================================

/**
 * Obtém o tempo base para uma ação
 */
export function getBaseTime(
  actionType: ActionTimeType,
  attackType?: AttackSubType,
  defenseType?: DefenseSubType
): number {
  if (actionType === 'attack' && attackType) {
    return ATTACK_BASE_TIMES[attackType] ?? BASE_TIMES.attack;
  }
  if (actionType === 'defend' && defenseType) {
    return DEFENSE_BASE_TIMES[defenseType] ?? BASE_TIMES.defend;
  }
  return BASE_TIMES[actionType] ?? 500;
}

/**
 * Obtém os pesos dos atributos para uma ação
 */
export function getWeights(
  actionType: ActionTimeType,
  attackType?: AttackSubType,
  defenseType?: DefenseSubType
): AttributeWeights {
  if (actionType === 'attack' && attackType) {
    return ATTACK_WEIGHTS[attackType] ?? ATTRIBUTE_WEIGHTS.attack;
  }
  if (actionType === 'defend' && defenseType) {
    return DEFENSE_WEIGHTS[defenseType] ?? ATTRIBUTE_WEIGHTS.defend;
  }
  return ATTRIBUTE_WEIGHTS[actionType] ?? ATTRIBUTE_WEIGHTS.attack;
}

/**
 * Calcula a redução de tempo baseada nos atributos
 *
 * @param entity Entidade com os atributos
 * @param weights Pesos para cada atributo
 * @returns Redução percentual (0-100)
 */
export function calculateReduction(
  entity: Entity,
  weights: AttributeWeights
): number {
  const { vel, hab, agi, for: str } = entity.stats;

  const reduction =
    vel * weights.vel +
    hab * weights.hab +
    agi * weights.agi +
    str * weights.for;

  return reduction;
}

/**
 * Calcula o multiplicador de tempo
 *
 * @param reduction Reducao percentual dos atributos
 * @returns Multiplicador entre minMultiplier e maxMultiplier (de GameBalance)
 */
export function calculateMultiplier(reduction: number): number {
  // (100 - reducao) / 100
  // Com reducao 0: multiplicador = 1.0 (tempo normal)
  // Com reducao 70: multiplicador = 0.3 (muito rapido)
  // Limitado entre min e max de GameBalance
  return Math.max(
    TIME_CONFIG.minMultiplier,
    Math.min(TIME_CONFIG.maxMultiplier, (100 - reduction) / 100)
  );
}

/**
 * FUNÇÃO PRINCIPAL: Calcula o tempo de uma ação
 *
 * Esta é a ÚNICA função que deve ser usada para calcular tempos.
 *
 * @param entity Entidade executando a ação
 * @param actionType Tipo de ação
 * @param attackType Subtipo de ataque (opcional)
 * @param defenseType Subtipo de defesa (opcional) - 'parry' ou 'dodge'
 * @returns Resultado completo do cálculo
 */
export function calculateActionTime(
  entity: Entity,
  actionType: ActionTimeType,
  attackType?: AttackSubType,
  defenseType?: DefenseSubType
): TimeCalculationResult {
  // 1. Obter tempo base
  const baseTime = getBaseTime(actionType, attackType, defenseType);

  // Ação sem tempo (WAIT)
  if (baseTime === 0) {
    return {
      baseTime: 0,
      reduction: 0,
      multiplier: 1,
      timeAfterAttributes: 0,
      attributes: {
        vel: entity.stats.vel,
        hab: entity.stats.hab,
        agi: entity.stats.agi,
        for: entity.stats.for,
      },
      weights: { vel: 0, hab: 0, agi: 0, for: 0 },
      d100Rolled: false,
    };
  }

  // 2. Obter pesos
  const weights = getWeights(actionType, attackType, defenseType);

  // 3. Calcular redução
  const reduction = calculateReduction(entity, weights);

  // 4. Calcular multiplicador
  const multiplier = calculateMultiplier(reduction);

  // 5. Aplicar ao tempo base
  const timeAfterAttributes = Math.round(baseTime * multiplier);

  return {
    baseTime,
    reduction,
    multiplier,
    timeAfterAttributes,
    attributes: {
      vel: entity.stats.vel,
      hab: entity.stats.hab,
      agi: entity.stats.agi,
      for: entity.stats.for,
    },
    weights,
    d100Rolled: false,
  };
}

// =============================================================================
// FUNÇÕES DE ROLAGEM DE DADOS (CENTRALIZADAS)
// =============================================================================

/**
 * Rola um dado genérico (1 a sides)
 *
 * @param sides Número de lados do dado (padrão: 20)
 * @returns Valor entre 1 e sides
 */
export function rollDice(sides: number = 20): number {
  return Math.floor(Math.random() * sides) + 1;
}

/**
 * Rola um d20 (1-20)
 */
export function rollD20(): number {
  return rollDice(20);
}

/**
 * Rola um d100 (1-100)
 */
export function rollD100(): number {
  return rollDice(100);
}

/**
 * Rola múltiplos dados e retorna a soma
 *
 * @param count Quantidade de dados
 * @param sides Lados por dado
 * @returns Soma dos resultados
 */
export function rollMultipleDice(count: number, sides: number): number {
  let sum = 0;
  for (let i = 0; i < count; i++) {
    sum += rollDice(sides);
  }
  return sum;
}

/**
 * Calcula a variacao do d100
 * Rolar baixo = mais rapido (resultado negativo)
 * Variacao: minVariation a maxVariation (de GameBalance)
 */
export function calculateD100Variation(roll: number): number {
  // roll vai de 1-100, variacao vai de minVariation a maxVariation
  return roll - 50; // -49 a +50
}

/**
 * Aplica o d100 a um resultado de calculo
 *
 * @param calculation Resultado do calculo original
 * @returns Calculo atualizado com d100
 */
export function applyD100(calculation: TimeCalculationResult): TimeCalculationResult {
  const roll = rollD100();
  const variation = calculateD100Variation(roll);
  const finalTime = Math.max(TIME_CONFIG.d100.minFinalTime, calculation.timeAfterAttributes + variation);

  return {
    ...calculation,
    d100Rolled: true,
    d100Roll: roll,
    d100Variation: variation,
    finalTime,
  };
}

/**
 * Aplica o d100 com um valor especifico (para testes ou replay)
 */
export function applyD100WithValue(
  calculation: TimeCalculationResult,
  roll: number
): TimeCalculationResult {
  const variation = calculateD100Variation(roll);
  const finalTime = Math.max(TIME_CONFIG.d100.minFinalTime, calculation.timeAfterAttributes + variation);

  return {
    ...calculation,
    d100Rolled: true,
    d100Roll: roll,
    d100Variation: variation,
    finalTime,
  };
}

// =============================================================================
// FUNÇÕES UTILITÁRIAS
// =============================================================================

/**
 * Obtém o tempo efetivo de um cálculo (final se d100 rolado, senão após atributos)
 */
export function getEffectiveTimeFromCalc(calculation: TimeCalculationResult): number {
  return calculation.finalTime ?? calculation.timeAfterAttributes;
}

/**
 * Compara dois cálculos por tempo efetivo
 */
export function compareCalculations(
  a: TimeCalculationResult,
  b: TimeCalculationResult
): number {
  return getEffectiveTimeFromCalc(a) - getEffectiveTimeFromCalc(b);
}

/**
 * Formata um cálculo para exibição em uma linha
 */
export function formatCalculation(calc: TimeCalculationResult): string {
  let result = `${calc.baseTime}ms × ${calc.multiplier.toFixed(2)} = ${calc.timeAfterAttributes}ms`;

  if (calc.d100Rolled && calc.d100Roll !== undefined) {
    const sign = calc.d100Variation! >= 0 ? '+' : '';
    result += ` + d100(${sign}${calc.d100Variation}) = ${calc.finalTime}ms`;
  }

  return result;
}

/**
 * Formata um cálculo para log detalhado
 */
export function formatCalculationLog(calc: TimeCalculationResult): string {
  const lines = [
    `Base: ${calc.baseTime}ms`,
    `Atributos: VEL=${calc.attributes.vel} HAB=${calc.attributes.hab} AGI=${calc.attributes.agi} FOR=${calc.attributes.for}`,
    `Pesos: VEL=${calc.weights.vel} HAB=${calc.weights.hab} AGI=${calc.weights.agi} FOR=${calc.weights.for}`,
    `Redução: ${calc.reduction.toFixed(1)}%`,
    `Multiplicador: ${calc.multiplier.toFixed(2)}`,
    `Tempo após atributos: ${calc.timeAfterAttributes}ms`,
  ];

  if (calc.d100Rolled && calc.d100Roll !== undefined) {
    const sign = calc.d100Variation! >= 0 ? '+' : '';
    lines.push(`d100: ${calc.d100Roll} (${sign}${calc.d100Variation}ms)`);
    lines.push(`Tempo Final: ${calc.finalTime}ms`);
  }

  return lines.join('\n');
}

// =============================================================================
// CONVERSORES DE TIPO
// =============================================================================

/**
 * Converte ActionType do PhaseManager para ActionTimeType
 */
export function actionTypeToTimeType(actionType: string): ActionTimeType {
  const mapping: Record<string, ActionTimeType> = {
    'move': 'move',
    'attack': 'attack',
    'defend': 'defend',
    'wait': 'wait',
    'use_item': 'use_item',
    'special': 'special',
  };
  return mapping[actionType.toLowerCase()] ?? 'attack';
}

/**
 * Converte AttackType do jogo para AttackSubType
 */
export function attackTypeToSubType(attackType: string): AttackSubType {
  const mapping: Record<string, AttackSubType> = {
    'jab': 'jab',
    'direto': 'direto',
    'corte': 'corte',
    'estocada': 'estocada',
    'aparar': 'aparar',
    'cut': 'cut',       // Sistema tático
    'thrust': 'thrust', // Sistema tático
  };
  return mapping[attackType.toLowerCase()] ?? 'direto';
}

/**
 * Converte DefenseType do jogo para DefenseSubType
 */
export function defenseTypeToSubType(defenseType: string): DefenseSubType {
  const mapping: Record<string, DefenseSubType> = {
    'parry': 'parry',
    'dodge': 'dodge',
    'aparar': 'parry',   // Alias em português
    'esquiva': 'dodge',  // Alias em português
  };
  return mapping[defenseType.toLowerCase()] ?? 'parry';
}
