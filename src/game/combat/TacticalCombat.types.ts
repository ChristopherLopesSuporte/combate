/**
 * =============================================================================
 * TACTICAL COMBAT TYPES - SISTEMA DE COMBATE TATICO
 * =============================================================================
 *
 * Tipos e interfaces para o sistema de combate baseado em turnos com:
 * - Declaracao secreta de acoes
 * - Sistema de Guardas
 * - Preparacao e Ataque Pronto
 * - Calculo de IC (Indice de Combate)
 * - Rolagem d100 para variacao de tempo
 */

// =============================================================================
// ENUMS
// =============================================================================

/**
 * Fases do turno de combate
 */
export enum CombatPhase {
  /** Fase 1: Declaracao secreta de acoes */
  DECLARATION = 'declaration',
  /** Fase 2: Revelacao - todos veem as acoes */
  REVELATION = 'revelation',
  /** Fase 3: Percepcao - detectar intencao (so com preparacao) */
  PERCEPTION = 'perception',
  /** Fase 4: Reacao - mudar acao com penalidade (so com preparacao) */
  REACTION = 'reaction',
  /** Fase 5: Execucao - resolver tempos + rolar d100 */
  EXECUTION = 'execution',
  /** Fase 6: Efeito - dano, posicao */
  EFFECT = 'effect',
}

/**
 * Tipos de declaracao de acao
 */
export enum DeclarationType {
  /** Preparar ataque (40% do tempo agora, 60% depois) */
  PREPARE = 'prepare',
  /** Ataque pronto - pula fases 3 e 4 */
  READY_ATTACK = 'ready_attack',
  /** Defender/Aparar/Esquivar */
  DEFEND = 'defend',
  /** Observar - sem penalidade para reagir */
  OBSERVE = 'observe',
}

/**
 * Tipos de ataque com espada
 */
export enum SwordAttackType {
  /** Corte - 320ms, 22 dano */
  CUT = 'cut',
  /** Estocada - 380ms, 22 dano */
  THRUST = 'thrust',
}

/**
 * Tipos de defesa
 */
export enum DefenseType {
  /** Aparar - 150ms */
  PARRY = 'parry',
  /** Esquiva - 180ms */
  DODGE = 'dodge',
}

/**
 * Posicoes de guarda
 */
export enum GuardPosition {
  /** Alta: Corte pronto, Estocada precisa preparar, +10% defesa */
  HIGH = 'high',
  /** Media: Nenhum pronto, ambos precisam preparar, 0% defesa */
  MIDDLE = 'middle',
  /** Baixa: Estocada pronta, Corte precisa preparar, -10% defesa */
  LOW = 'low',
}

// =============================================================================
// INTERFACES - ARMAS
// =============================================================================

/**
 * Pesos para calculo do IC
 */
export interface ICWeights {
  vel: number;
  hab: number;
  agi: number;
  for: number;
}

/**
 * Dados de uma acao de combate
 */
export interface CombatActionData {
  /** Tempo base em ms */
  baseTimeMs: number;
  /** Dano base (se aplicavel) */
  baseDamage?: number;
  /** Pesos para calculo do IC */
  icWeights: ICWeights;
}

/**
 * Configuracao de arma
 */
export interface WeaponConfig {
  name: string;
  attacks: Record<string, CombatActionData>;
  defenses: Record<string, CombatActionData>;
}

// =============================================================================
// CONSTANTES - ESPADA
// =============================================================================

/**
 * Configuracao da espada
 *
 * IMPORTANTE: Os valores de tempo e IC weights devem estar sincronizados com
 * config/CombatVisuals.ts (SWORD_ATTACKS e SWORD_DEFENSES).
 * CombatVisuals.ts é a FONTE ÚNICA DE VERDADE para esses valores.
 *
 * Valores atuais (sincronizados):
 * - Corte (cut): 320ms, 22 dano
 * - Estocada (thrust): 380ms, 22 dano
 * - Aparar (parry): 150ms
 * - Esquiva (dodge): 180ms
 */
export const SWORD_CONFIG: WeaponConfig = {
  name: 'Espada',
  attacks: {
    [SwordAttackType.CUT]: {
      baseTimeMs: 320,
      baseDamage: 22,
      icWeights: { vel: 0.15, hab: 0.20, agi: 0.10, for: 0.05 },
    },
    [SwordAttackType.THRUST]: {
      baseTimeMs: 380,
      baseDamage: 22,
      icWeights: { vel: 0.15, hab: 0.20, agi: 0.10, for: 0.05 },
    },
  },
  defenses: {
    [DefenseType.PARRY]: {
      baseTimeMs: 150,
      icWeights: { vel: 0.10, hab: 0.25, agi: 0.10, for: 0.05 },
    },
    [DefenseType.DODGE]: {
      baseTimeMs: 180,
      icWeights: { vel: 0.10, hab: 0.05, agi: 0.35, for: 0.00 },
    },
  },
};

/**
 * Configuracao das guardas
 */
export const GUARD_CONFIG: Record<GuardPosition, {
  readyAttack: SwordAttackType | null;
  needsPreparation: SwordAttackType[];
  defenseModifier: number;
}> = {
  [GuardPosition.HIGH]: {
    readyAttack: SwordAttackType.CUT,
    needsPreparation: [SwordAttackType.THRUST],
    defenseModifier: 0.10, // +10%
  },
  [GuardPosition.MIDDLE]: {
    readyAttack: null,
    needsPreparation: [SwordAttackType.CUT, SwordAttackType.THRUST],
    defenseModifier: 0.00,
  },
  [GuardPosition.LOW]: {
    readyAttack: SwordAttackType.THRUST,
    needsPreparation: [SwordAttackType.CUT],
    defenseModifier: -0.10, // -10%
  },
};

/**
 * Multiplicadores de tempo para preparacao
 */
export const PREPARATION_TIMING = {
  /** Tempo para preparar (40% do tempo total) */
  PREPARE_MULTIPLIER: 0.40,
  /** Tempo para executar apos preparar (60% do tempo total) */
  EXECUTE_MULTIPLIER: 0.60,
};

/**
 * Penalidades de reacao (multiplicador de tempo)
 */
export const REACTION_PENALTIES: Record<string, number> = {
  /** Preparar -> Defender: +10% */
  'prepare_to_defend': 0.10,
  /** Ataque Pronto -> Defender: +30% */
  'ready_to_defend': 0.30,
  /** Observar -> Qualquer: 0% */
  'observe_to_any': 0.00,
};

// =============================================================================
// INTERFACES - ESTADO DE COMBATE
// =============================================================================

/**
 * Declaracao de acao de um combatente
 */
export interface CombatDeclaration {
  /** ID da entidade */
  entityId: string;
  /** Tipo de declaracao */
  type: DeclarationType;
  /** Tipo de ataque (se atacando) */
  attackType?: SwordAttackType;
  /** Tipo de defesa (se defendendo) */
  defenseType?: DefenseType;
  /** ID do alvo (se atacando) */
  targetId?: string;
  /** Guarda atual */
  guard: GuardPosition;
  /** Se a acao foi modificada na fase de reacao */
  wasModified?: boolean;
  /** Declaracao original (se foi modificada) */
  originalDeclaration?: DeclarationType;
}

/**
 * Resultado do calculo de tempo
 */
export interface TimeCalculation {
  /** Indice de Combate (0-1) */
  ic: number;
  /** Tempo de Execucao base */
  baseTE: number;
  /** Penalidade de armadura (ms) */
  armorPenalty: number;
  /** Multiplicador situacional */
  situationalMultiplier: number;
  /** Rolagem d100 */
  d100Roll: number;
  /** Variacao do d100 (-49 a +50) */
  d100Variation: number;
  /** Tempo final em ms */
  finalTimeMs: number;
}

/**
 * Acao resolvida pronta para execucao
 */
export interface ResolvedAction {
  /** ID da entidade */
  entityId: string;
  /** Declaracao original */
  declaration: CombatDeclaration;
  /** Calculo de tempo */
  timing: TimeCalculation;
  /** Se e ataque pronto (pula percepcao/reacao) */
  isReadyAttack: boolean;
  /** Se esta preparando (primeira metade) */
  isPreparing: boolean;
  /** Se esta executando apos preparacao (segunda metade) */
  isExecutingAfterPrep: boolean;
}

/**
 * Resultado de combate entre dois combatentes
 */
export interface CombatResult {
  /** ID do atacante */
  attackerId: string;
  /** ID do defensor */
  defenderId: string;
  /** Quem agiu primeiro */
  firstActorId: string;
  /** Tempo do primeiro */
  firstActorTimeMs: number;
  /** Tempo do segundo */
  secondActorTimeMs: number;
  /** Diferenca de tempo */
  timeDifferenceMs: number;
  /** Se o ataque acertou */
  hit: boolean;
  /** Dano causado */
  damage: number;
  /** Descricao do resultado */
  description: string;
  /** Rolagens d100 */
  rolls: {
    attacker: number;
    defender: number;
  };
}

/**
 * Estado completo do turno de combate
 */
export interface CombatTurnState {
  /** Numero do turno */
  turnNumber: number;
  /** Fase atual */
  currentPhase: CombatPhase;
  /** Declaracoes de todos os combatentes */
  declarations: Map<string, CombatDeclaration>;
  /** Resultados de percepcao (fase 3) */
  perceptionResults: Map<string, {
    observerId: string;
    targetId: string;
    success: boolean;
    margin: number;
    perceivedInfo: string[];
  }>;
  /** Acoes resolvidas (fase 5) */
  resolvedActions: ResolvedAction[];
  /** Resultados de combate (fase 6) */
  combatResults: CombatResult[];
}

// =============================================================================
// INTERFACES - CONFIGURACAO
// =============================================================================

/**
 * Configuracao do sistema de combate
 */
export interface TacticalCombatConfig {
  /** Usar variacao d100 */
  useD100Variation: boolean;
  /** Penalidade base de armadura (ms) */
  baseArmorPenalty: number;
  /** Multiplicador de dano critico */
  criticalMultiplier: number;
  /** Chance de critico (diferenca de tempo em ms) */
  criticalThresholdMs: number;
}

/**
 * Configuracao padrao
 */
export const DEFAULT_COMBAT_CONFIG: TacticalCombatConfig = {
  useD100Variation: true,
  baseArmorPenalty: 0,
  criticalMultiplier: 1.5,
  criticalThresholdMs: 100, // Se 100ms mais rapido, critico
};
