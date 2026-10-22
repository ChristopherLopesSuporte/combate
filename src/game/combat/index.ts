/**
 * =============================================================================
 * COMBAT MODULE - EXPORTAÇÕES DO MÓDULO DE COMBATE
 * =============================================================================
 *
 * Ponto central de exportação para todos os sistemas de combate.
 * Facilita imports e mantém API limpa.
 */

// =============================================================================
// TIPOS DO COMBATE SIMPLIFICADO
// =============================================================================

export {
  // Enums
  SimpleCombatAction,
  CombatOutcome,
  // Types
  type CombatIntent,
  type CombatPair,
  type TimeComparison,
  type PerceptionCheckResult,
  type CombatResolution,
  type ActionTimings,
  type SimpleCombatConfig,
  // Config
  DEFAULT_COMBAT_CONFIG,
} from './SimpleCombat.types';

// =============================================================================
// RESOLUÇÃO DE TEMPO
// =============================================================================

export {
  compareActionTimes,
  sortByExecutionTime,
  isFaster,
  calculateEffectiveTime,
} from './TimeResolver';

// =============================================================================
// VERIFICAÇÃO DE PERCEPÇÃO
// =============================================================================

export {
  rollPerceptionCheck,
  calculatePerceptionDifficulty,
  canPerceiveAction,
  performPerceptionCheck,
} from './PerceptionCheck';

// =============================================================================
// RESOLUÇÃO DE COMBATE
// =============================================================================

export {
  resolveCombat,
  createIntent,
  createAttackIntent,
  createMoveIntent,
  createDefendIntent,
  createIdleIntent,
  resolveAllCombats,
} from './SimpleCombatResolver';

// =============================================================================
// EXECUTOR DE COMBATE (INTEGRAÇÃO COM PHASES)
// =============================================================================

export {
  plannedActionToCombatIntent,
  identifyCombatPairs,
  executeTurnCombats,
  applyCombatResults,
  type CombatPairInfo,
  type CombatExecutionResult,
} from './CombatExecutor';

// =============================================================================
// SISTEMA LEGADO (MANTIDO PARA COMPATIBILIDADE)
// =============================================================================

export { combatSystem } from './CombatSystem';
export type { CombatResult, CombatAction, CombatState } from './CombatSystem';

// =============================================================================
// SISTEMA DE COMBATE TATICO (NOVO)
// =============================================================================

export {
  // Enums
  CombatPhase,
  DeclarationType,
  SwordAttackType,
  DefenseType,
  GuardPosition,
  // Types
  type ICWeights,
  type CombatActionData,
  type WeaponConfig,
  type CombatDeclaration,
  type TimeCalculation,
  type ResolvedAction,
  type CombatTurnState,
  type TacticalCombatConfig,
  // Config
  SWORD_CONFIG,
  GUARD_CONFIG,
  PREPARATION_TIMING,
  REACTION_PENALTIES,
  DEFAULT_COMBAT_CONFIG as DEFAULT_TACTICAL_CONFIG,
} from './TacticalCombat.types';

export {
  // Calculo de tempo
  rollD100,
  calculateD100Variation,
  calculateIC,
  calculateExecutionTime,
  needsPreparation,
  compareExecutionTimes,
  sortByExecutionTime as sortByTacticalTime,
  formatTimeCalculation,
  getAttackTypeName,
  getDefenseTypeName,
  getGuardName,
} from './TimeCalculator';

export {
  // Resolucao de combate
  rollPerception,
  validateDeclaration,
  getAvailableAttacks,
  resolveAction,
  resolveCombat as resolveTacticalCombat,
  createTurnState,
  addDeclaration,
  advancePhase,
  applyCombatResults as applyTacticalResults,
} from './TacticalCombatResolver';
