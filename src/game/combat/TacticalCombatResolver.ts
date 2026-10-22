/**
 * =============================================================================
 * TACTICAL COMBAT RESOLVER - RESOLVEDOR DE COMBATE TATICO
 * =============================================================================
 *
 * Resolve combates usando o sistema de turnos:
 * 1. Declaracao (secreta)
 * 2. Revelacao
 * 3. Percepcao (apenas com preparacao)
 * 4. Reacao (apenas com preparacao)
 * 5. Execucao (rola d100)
 * 6. Efeito (dano, posicao)
 */

import type { Entity } from '../types';
import {
  type CombatDeclaration,
  type ResolvedAction,
  type CombatResult,
  type CombatTurnState,
  type TimeCalculation,
  CombatPhase,
  DeclarationType,
  SwordAttackType,
  DefenseType,
  GuardPosition,
  SWORD_CONFIG,
  GUARD_CONFIG,
  DEFAULT_COMBAT_CONFIG,
  type TacticalCombatConfig,
} from './TacticalCombat.types';
import {
  calculateExecutionTime,
  needsPreparation,
  getAttackTypeName,
  getDefenseTypeName,
} from './TimeCalculator';
import { rollD100, rollD20 } from '../utils/timeCalculator';

// =============================================================================
// PERCEPCAO
// =============================================================================

/**
 * Rola teste de percepcao
 * d20 + (PER / 10) vs dificuldade
 */
export function rollPerception(
  observer: Entity,
  target: Entity,
  baseDifficulty: number = 10
): {
  success: boolean;
  roll: number;
  total: number;
  margin: number;
  perceivedInfo: string[];
} {
  const roll = rollD20();
  const perBonus = Math.floor(observer.stats.per / 10);
  const total = roll + perBonus;
  const margin = total - baseDifficulty;
  const success = margin >= 0;

  const perceivedInfo: string[] = [];

  if (success) {
    // Margem >= 0: Tipo de acao
    perceivedInfo.push('Tipo de acao');

    if (margin >= 5) {
      // Margem >= 5: Direcao do movimento
      perceivedInfo.push('Direcao do movimento');
    }

    if (margin >= 10) {
      // Margem >= 10: Alvo provavel
      perceivedInfo.push('Alvo provavel');
    }

    if (margin >= 15) {
      // Margem >= 15: Se esta preparando ataque
      perceivedInfo.push('Preparando ataque');
    }
  }

  return {
    success,
    roll,
    total,
    margin,
    perceivedInfo,
  };
}

// =============================================================================
// VALIDACAO DE DECLARACOES
// =============================================================================

/**
 * Valida se uma declaracao e valida para a guarda atual
 */
export function validateDeclaration(declaration: CombatDeclaration): {
  valid: boolean;
  error?: string;
  adjustedType?: DeclarationType;
} {
  const guardConfig = GUARD_CONFIG[declaration.guard];

  // Ataque pronto so e valido se o ataque esta disponivel na guarda
  if (declaration.type === DeclarationType.READY_ATTACK && declaration.attackType) {
    if (guardConfig.readyAttack !== declaration.attackType) {
      // Se nao esta pronto, precisa preparar
      if (guardConfig.needsPreparation.includes(declaration.attackType)) {
        return {
          valid: false,
          error: `${getAttackTypeName(declaration.attackType)} precisa de preparacao na guarda ${declaration.guard}`,
          adjustedType: DeclarationType.PREPARE,
        };
      }
    }
  }

  return { valid: true };
}

/**
 * Obtem ataques disponiveis para uma guarda
 */
export function getAvailableAttacks(guard: GuardPosition): {
  ready: SwordAttackType | null;
  needsPrep: SwordAttackType[];
} {
  const config = GUARD_CONFIG[guard];
  return {
    ready: config.readyAttack,
    needsPrep: config.needsPreparation,
  };
}

// =============================================================================
// RESOLUCAO DE ACOES
// =============================================================================

/**
 * Resolve uma declaracao em uma acao com tempo calculado
 */
export function resolveAction(
  entity: Entity,
  declaration: CombatDeclaration,
  config: TacticalCombatConfig = DEFAULT_COMBAT_CONFIG
): ResolvedAction {
  const requiresPrep = needsPreparation(declaration);
  const isReadyAttack = declaration.type === DeclarationType.READY_ATTACK && !requiresPrep;

  // Calcular tempo de execucao
  const timing = calculateExecutionTime(
    entity,
    declaration,
    config.baseArmorPenalty,
    config.useD100Variation,
    false, // isPreparing - sera calculado no fluxo do turno
    false  // isExecutingAfterPrep
  );

  return {
    entityId: entity.id,
    declaration,
    timing,
    isReadyAttack,
    isPreparing: requiresPrep && declaration.type === DeclarationType.PREPARE,
    isExecutingAfterPrep: false,
  };
}

// =============================================================================
// RESOLUCAO DE COMBATE
// =============================================================================

/**
 * Resolve um confronto entre atacante e defensor
 */
export function resolveCombat(
  attacker: Entity,
  defender: Entity,
  attackerAction: ResolvedAction,
  defenderAction: ResolvedAction,
  config: TacticalCombatConfig = DEFAULT_COMBAT_CONFIG
): CombatResult {
  const attackDecl = attackerAction.declaration;
  const defendDecl = defenderAction.declaration;

  // Determinar quem age primeiro
  const attackerTime = attackerAction.timing.finalTimeMs;
  const defenderTime = defenderAction.timing.finalTimeMs;
  const firstActorId = attackerTime <= defenderTime ? attacker.id : defender.id;
  const timeDiff = Math.abs(attackerTime - defenderTime);

  // Resultado base
  const result: CombatResult = {
    attackerId: attacker.id,
    defenderId: defender.id,
    firstActorId,
    firstActorTimeMs: Math.min(attackerTime, defenderTime),
    secondActorTimeMs: Math.max(attackerTime, defenderTime),
    timeDifferenceMs: timeDiff,
    hit: false,
    damage: 0,
    description: '',
    rolls: {
      attacker: attackerAction.timing.d100Roll,
      defender: defenderAction.timing.d100Roll,
    },
  };

  // Se o defensor esta defendendo
  if (defendDecl.type === DeclarationType.DEFEND) {
    // Defensor defende primeiro = bloqueio/esquiva
    if (defenderTime < attackerTime) {
      result.hit = false;
      result.description = defenderAction.declaration.defenseType === DefenseType.PARRY
        ? `${defender.name} apara o ataque de ${attacker.name}!`
        : `${defender.name} esquiva do ataque de ${attacker.name}!`;
      return result;
    }
  }

  // Se o defensor esta atacando tambem (contra-ataque)
  if (defendDecl.type === DeclarationType.READY_ATTACK || defendDecl.type === DeclarationType.PREPARE) {
    // Quem for mais rapido acerta
    if (defenderTime < attackerTime) {
      // Defensor acerta primeiro
      const defDamage = getAttackDamage(defendDecl.attackType);
      result.hit = false; // Atacante original nao acerta
      result.damage = 0;
      result.description = `${defender.name} contra-ataca primeiro com ${getAttackTypeName(defendDecl.attackType!)}! ` +
        `(${defenderTime}ms vs ${attackerTime}ms)`;
      return result;
    }
  }

  // Atacante acerta
  const damage = getAttackDamage(attackDecl.attackType);
  const isCritical = timeDiff >= config.criticalThresholdMs;

  result.hit = true;
  result.damage = isCritical ? Math.round(damage * config.criticalMultiplier) : damage;
  result.description = isCritical
    ? `CRITICO! ${attacker.name} acerta ${defender.name} com ${getAttackTypeName(attackDecl.attackType!)}! ` +
      `${result.damage} de dano! (${attackerTime}ms vs ${defenderTime}ms)`
    : `${attacker.name} acerta ${defender.name} com ${getAttackTypeName(attackDecl.attackType!)}! ` +
      `${result.damage} de dano. (${attackerTime}ms vs ${defenderTime}ms)`;

  return result;
}

/**
 * Obtem o dano base de um tipo de ataque
 */
function getAttackDamage(attackType?: SwordAttackType): number {
  if (!attackType) return 0;
  return SWORD_CONFIG.attacks[attackType]?.baseDamage || 0;
}

// =============================================================================
// GERENCIADOR DE TURNO
// =============================================================================

/**
 * Cria um novo estado de turno
 */
export function createTurnState(turnNumber: number): CombatTurnState {
  return {
    turnNumber,
    currentPhase: CombatPhase.DECLARATION,
    declarations: new Map(),
    perceptionResults: new Map(),
    resolvedActions: [],
    combatResults: [],
  };
}

/**
 * Adiciona uma declaracao ao turno
 */
export function addDeclaration(
  state: CombatTurnState,
  declaration: CombatDeclaration
): CombatTurnState {
  const newDeclarations = new Map(state.declarations);
  newDeclarations.set(declaration.entityId, declaration);

  return {
    ...state,
    declarations: newDeclarations,
  };
}

/**
 * Avanca para a proxima fase
 */
export function advancePhase(
  state: CombatTurnState,
  entities: Entity[],
  config: TacticalCombatConfig = DEFAULT_COMBAT_CONFIG
): CombatTurnState {
  const phases = Object.values(CombatPhase);
  const currentIndex = phases.indexOf(state.currentPhase);

  // Verificar se deve pular fases 3 e 4 (todos com ataque pronto)
  const allReadyAttacks = Array.from(state.declarations.values()).every(
    d => d.type === DeclarationType.READY_ATTACK || d.type === DeclarationType.DEFEND || d.type === DeclarationType.OBSERVE
  );

  let nextIndex = currentIndex + 1;

  // Pular percepcao e reacao se todos estao com ataque pronto
  if (allReadyAttacks) {
    if (state.currentPhase === CombatPhase.REVELATION) {
      nextIndex = phases.indexOf(CombatPhase.EXECUTION);
    }
  }

  if (nextIndex >= phases.length) {
    // Turno acabou, resetar para declaracao
    return createTurnState(state.turnNumber + 1);
  }

  const nextPhase = phases[nextIndex];

  // Processar transicao de fase
  let newState = { ...state, currentPhase: nextPhase };

  switch (nextPhase) {
    case CombatPhase.PERCEPTION:
      newState = processPerceptionPhase(newState, entities);
      break;
    case CombatPhase.EXECUTION:
      newState = processExecutionPhase(newState, entities, config);
      break;
    case CombatPhase.EFFECT:
      newState = processEffectPhase(newState, entities, config);
      break;
  }

  return newState;
}

/**
 * Processa a fase de percepcao
 */
function processPerceptionPhase(
  state: CombatTurnState,
  entities: Entity[]
): CombatTurnState {
  const perceptionResults = new Map(state.perceptionResults);

  // Cada entidade tenta perceber as outras
  for (const observer of entities) {
    const observerDecl = state.declarations.get(observer.id);

    // So pode perceber se nao esta atacando pronto
    if (observerDecl?.type === DeclarationType.READY_ATTACK) {
      continue;
    }

    for (const target of entities) {
      if (target.id === observer.id) continue;

      const targetDecl = state.declarations.get(target.id);
      if (!targetDecl) continue;

      // So precisa perceber se o alvo esta preparando
      if (targetDecl.type !== DeclarationType.PREPARE) {
        continue;
      }

      const result = rollPerception(observer, target);
      perceptionResults.set(`${observer.id}_${target.id}`, {
        observerId: observer.id,
        targetId: target.id,
        ...result,
      });
    }
  }

  return { ...state, perceptionResults };
}

/**
 * Processa a fase de execucao
 */
function processExecutionPhase(
  state: CombatTurnState,
  entities: Entity[],
  config: TacticalCombatConfig
): CombatTurnState {
  const resolvedActions: ResolvedAction[] = [];

  for (const entity of entities) {
    const declaration = state.declarations.get(entity.id);
    if (!declaration) continue;

    const resolved = resolveAction(entity, declaration, config);
    resolvedActions.push(resolved);
  }

  // Ordenar por tempo de execucao
  resolvedActions.sort((a, b) => a.timing.finalTimeMs - b.timing.finalTimeMs);

  return { ...state, resolvedActions };
}

/**
 * Processa a fase de efeito
 */
function processEffectPhase(
  state: CombatTurnState,
  entities: Entity[],
  config: TacticalCombatConfig
): CombatTurnState {
  const combatResults: CombatResult[] = [];

  // Encontrar todos os ataques e resolver contra seus alvos
  for (const action of state.resolvedActions) {
    const decl = action.declaration;

    // So processar ataques
    if (decl.type !== DeclarationType.READY_ATTACK && decl.type !== DeclarationType.PREPARE) {
      continue;
    }

    if (!decl.targetId) continue;

    const attacker = entities.find(e => e.id === action.entityId);
    const defender = entities.find(e => e.id === decl.targetId);

    if (!attacker || !defender) continue;

    const defenderAction = state.resolvedActions.find(a => a.entityId === defender.id);
    if (!defenderAction) continue;

    const result = resolveCombat(attacker, defender, action, defenderAction, config);
    combatResults.push(result);
  }

  return { ...state, combatResults };
}

// =============================================================================
// APLICACAO DE RESULTADOS
// =============================================================================

/**
 * Aplica os resultados do combate nas entidades
 */
export function applyCombatResults(
  entities: Entity[],
  results: CombatResult[]
): Entity[] {
  const damageMap = new Map<string, number>();

  // Acumular dano por entidade
  for (const result of results) {
    if (result.hit && result.damage > 0) {
      const currentDamage = damageMap.get(result.defenderId) || 0;
      damageMap.set(result.defenderId, currentDamage + result.damage);
    }
  }

  // Aplicar dano
  return entities.map(entity => {
    const damage = damageMap.get(entity.id);
    if (damage) {
      return {
        ...entity,
        stats: {
          ...entity.stats,
          hp: Math.max(0, entity.stats.hp - damage),
        },
      };
    }
    return entity;
  });
}

// =============================================================================
// EXPORTS
// =============================================================================

export {
  CombatPhase,
  DeclarationType,
  SwordAttackType,
  DefenseType,
  GuardPosition,
} from './TacticalCombat.types';
