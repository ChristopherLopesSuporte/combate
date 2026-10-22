/**
 * =============================================================================
 * TIME CALCULATOR - CALCULO DE TEMPO DE EXECUCAO (COMBATE TÁTICO)
 * =============================================================================
 *
 * @deprecated Para cálculos simples de tempo, use a calculadora centralizada:
 * import { calculateActionTime, applyD100 } from '../utils/timeCalculator';
 *
 * Este arquivo é específico para o sistema de COMBATE TÁTICO com:
 * - Guardas (alta, média, baixa)
 * - Preparação de ataques
 * - Penalidade de armadura
 * - Sistema de reação
 *
 * Se você está calculando tempo de ações gerais (mover, atacar simples, defender),
 * use a calculadora centralizada em utils/timeCalculator.ts
 *
 * Formulas usadas aqui (sistema tático):
 * IC = (100 - VEL*PesoVel - HAB*PesoHab - AGI*PesoAgi - FOR*PesoFor) / 100
 * TE = (Tempo_Arma * IC) + Penalidade_Armadura
 * Tempo_Final = TE * Mult_Situacional + (d100 - 50)
 */

import type { Entity } from '../types';
import {
  type ICWeights,
  type CombatActionData,
  type TimeCalculation,
  type CombatDeclaration,
  DeclarationType,
  SwordAttackType,
  DefenseType,
  GuardPosition,
  SWORD_CONFIG,
  GUARD_CONFIG,
  PREPARATION_TIMING,
  REACTION_PENALTIES,
} from './TacticalCombat.types';

// Re-exporta da calculadora centralizada para manter compatibilidade
import {
  rollD100,
  calculateD100Variation,
} from '../utils/timeCalculator';

export { rollD100, calculateD100Variation };

// =============================================================================
// CALCULO DO IC
// =============================================================================

/**
 * Calcula o Indice de Combate (IC) baseado nos atributos e pesos
 *
 * Formula: IC = (100 - VEL*PesoVel - HAB*PesoHab - AGI*PesoAgi - FOR*PesoFor) / 100
 *
 * @param entity Entidade com atributos
 * @param weights Pesos para cada atributo
 * @returns IC entre 0 e 1 (menor = mais rapido)
 */
export function calculateIC(entity: Entity, weights: ICWeights): number {
  const { vel, hab, agi, for: str } = entity.stats;

  const reduction =
    vel * weights.vel +
    hab * weights.hab +
    agi * weights.agi +
    str * weights.for;

  // IC = (100 - reducao) / 100
  // Limitado entre 0.1 e 1.0
  const ic = Math.max(0.1, Math.min(1.0, (100 - reduction) / 100));

  return ic;
}

// =============================================================================
// CALCULO DO TEMPO DE EXECUCAO
// =============================================================================

/**
 * Obtem os dados da acao (tempo base, dano, pesos IC)
 */
export function getActionData(declaration: CombatDeclaration): CombatActionData | null {
  // Ataques
  if (declaration.attackType) {
    return SWORD_CONFIG.attacks[declaration.attackType] || null;
  }

  // Defesas
  if (declaration.defenseType) {
    return SWORD_CONFIG.defenses[declaration.defenseType] || null;
  }

  // Observar nao tem dados de acao
  if (declaration.type === DeclarationType.OBSERVE) {
    return null;
  }

  return null;
}

/**
 * Verifica se a acao precisa de preparacao baseado na guarda
 */
export function needsPreparation(declaration: CombatDeclaration): boolean {
  // Defesas nunca precisam preparar
  if (declaration.type === DeclarationType.DEFEND) {
    return false;
  }

  // Observar nao precisa preparar
  if (declaration.type === DeclarationType.OBSERVE) {
    return false;
  }

  // Se e ataque pronto, verifica se o tipo de ataque esta disponivel na guarda
  if (declaration.type === DeclarationType.READY_ATTACK && declaration.attackType) {
    const guardConfig = GUARD_CONFIG[declaration.guard];
    // Se o ataque esta na lista de "precisa preparar", entao nao pode ser ataque pronto
    return guardConfig.needsPreparation.includes(declaration.attackType);
  }

  // Se declarou preparar, obviamente precisa preparar
  if (declaration.type === DeclarationType.PREPARE) {
    return true;
  }

  return false;
}

/**
 * Calcula o multiplicador situacional
 */
export function calculateSituationalMultiplier(
  declaration: CombatDeclaration,
  isPreparing: boolean,
  isExecutingAfterPrep: boolean
): number {
  let multiplier = 1.0;

  // Penalidade de reacao se acao foi modificada
  if (declaration.wasModified && declaration.originalDeclaration) {
    const penaltyKey = getPenaltyKey(declaration.originalDeclaration, declaration.type);
    multiplier += REACTION_PENALTIES[penaltyKey] || 0;
  }

  // Multiplicador de preparacao
  if (isPreparing) {
    multiplier *= PREPARATION_TIMING.PREPARE_MULTIPLIER;
  } else if (isExecutingAfterPrep) {
    multiplier *= PREPARATION_TIMING.EXECUTE_MULTIPLIER;
  }

  // Modificador de defesa da guarda
  if (declaration.type === DeclarationType.DEFEND) {
    const guardConfig = GUARD_CONFIG[declaration.guard];
    // Modificador positivo = mais tempo (pior)
    // Modificador negativo = menos tempo (melhor)
    multiplier *= (1 - guardConfig.defenseModifier);
  }

  return multiplier;
}

/**
 * Obtem a chave de penalidade de reacao
 */
function getPenaltyKey(from: DeclarationType, to: DeclarationType): string {
  if (from === DeclarationType.PREPARE && to === DeclarationType.DEFEND) {
    return 'prepare_to_defend';
  }
  if (from === DeclarationType.READY_ATTACK && to === DeclarationType.DEFEND) {
    return 'ready_to_defend';
  }
  if (from === DeclarationType.OBSERVE) {
    return 'observe_to_any';
  }
  return 'observe_to_any'; // Default sem penalidade
}

/**
 * Calcula o tempo de execucao completo
 *
 * @param entity Entidade executando a acao
 * @param declaration Declaracao da acao
 * @param armorPenalty Penalidade de armadura em ms
 * @param useD100 Se deve usar variacao d100
 * @param isPreparing Se esta na fase de preparacao
 * @param isExecutingAfterPrep Se esta executando apos preparacao
 * @returns Calculo completo do tempo
 */
export function calculateExecutionTime(
  entity: Entity,
  declaration: CombatDeclaration,
  armorPenalty: number = 0,
  useD100: boolean = true,
  isPreparing: boolean = false,
  isExecutingAfterPrep: boolean = false
): TimeCalculation {
  const actionData = getActionData(declaration);

  // Se nao tem dados de acao (observar), retorna tempo zero
  if (!actionData) {
    return {
      ic: 1,
      baseTE: 0,
      armorPenalty: 0,
      situationalMultiplier: 1,
      d100Roll: 50,
      d100Variation: 0,
      finalTimeMs: 0,
    };
  }

  // 1. Calcular IC
  const ic = calculateIC(entity, actionData.icWeights);

  // 2. Calcular TE base
  // TE = (Tempo_Arma * IC) + Penalidade_Armadura
  const baseTE = (actionData.baseTimeMs * ic) + armorPenalty;

  // 3. Calcular multiplicador situacional
  const situationalMultiplier = calculateSituationalMultiplier(
    declaration,
    isPreparing,
    isExecutingAfterPrep
  );

  // 4. Rolar d100
  const d100Roll = useD100 ? rollD100() : 50;
  const d100Variation = calculateD100Variation(d100Roll);

  // 5. Calcular tempo final
  // Tempo_Final = TE * Mult_Situacional + (d100 - 50)
  const finalTimeMs = Math.max(1, Math.round(baseTE * situationalMultiplier + d100Variation));

  return {
    ic,
    baseTE,
    armorPenalty,
    situationalMultiplier,
    d100Roll,
    d100Variation,
    finalTimeMs,
  };
}

// =============================================================================
// FUNCOES DE COMPARACAO
// =============================================================================

/**
 * Compara dois tempos de execucao e retorna quem age primeiro
 */
export function compareExecutionTimes(
  timeA: TimeCalculation,
  timeB: TimeCalculation
): {
  firstId: 'A' | 'B';
  difference: number;
} {
  if (timeA.finalTimeMs <= timeB.finalTimeMs) {
    return {
      firstId: 'A',
      difference: timeB.finalTimeMs - timeA.finalTimeMs,
    };
  }
  return {
    firstId: 'B',
    difference: timeA.finalTimeMs - timeB.finalTimeMs,
  };
}

/**
 * Ordena acoes por tempo de execucao (mais rapido primeiro)
 */
export function sortByExecutionTime<T extends { timing: TimeCalculation }>(
  actions: T[]
): T[] {
  return [...actions].sort((a, b) => a.timing.finalTimeMs - b.timing.finalTimeMs);
}

// =============================================================================
// FUNCOES DE DEBUG/DISPLAY
// =============================================================================

/**
 * Formata o calculo de tempo para exibicao
 */
export function formatTimeCalculation(calc: TimeCalculation): string {
  return [
    `IC: ${(calc.ic * 100).toFixed(1)}%`,
    `TE Base: ${calc.baseTE.toFixed(0)}ms`,
    `Mult: x${calc.situationalMultiplier.toFixed(2)}`,
    `d100: ${calc.d100Roll} (${calc.d100Variation >= 0 ? '+' : ''}${calc.d100Variation}ms)`,
    `Final: ${calc.finalTimeMs}ms`,
  ].join(' | ');
}

/**
 * Obtem nome amigavel do tipo de ataque
 */
export function getAttackTypeName(type: SwordAttackType): string {
  const names: Record<SwordAttackType, string> = {
    [SwordAttackType.CUT]: 'Corte',
    [SwordAttackType.THRUST]: 'Estocada',
  };
  return names[type] || type;
}

/**
 * Obtem nome amigavel do tipo de defesa
 */
export function getDefenseTypeName(type: DefenseType): string {
  const names: Record<DefenseType, string> = {
    [DefenseType.PARRY]: 'Aparar',
    [DefenseType.DODGE]: 'Esquiva',
  };
  return names[type] || type;
}

/**
 * Obtem nome amigavel da guarda
 */
export function getGuardName(guard: GuardPosition): string {
  const names: Record<GuardPosition, string> = {
    high: 'Alta',
    middle: 'Media',
    low: 'Baixa',
  };
  return names[guard] || guard;
}
