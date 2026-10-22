/**
 * =============================================================================
 * ATTACK TYPES - TIPOS DE ATAQUE (LEGADO)
 * =============================================================================
 *
 * @deprecated Para novos componentes, use config/GameBalance.ts:
 *   - SWORD_ATTACKS para ataques (cut, thrust)
 *   - DEFENSES para defesas (parry, dodge)
 *
 * Este arquivo contem tipos e configuracoes legadas usadas em partes antigas
 * do sistema. A FONTE UNICA DE VERDADE para valores de combate e:
 * config/GameBalance.ts
 *
 * Os valores aqui sao importados de GameBalance.ts para manter consistencia.
 */

import {
  LEGACY_ATTACKS,
  SWORD_ATTACKS,
  COMBO_CONFIG,
  getAttackConfig as getBalanceAttackConfig,
} from '../config/GameBalance';

// =============================================================================
// TIPOS DE ATAQUE
// =============================================================================

/** Tipos de ataque disponíveis */
export type AttackType =
  | 'jab'       // Ataque rápido (50% dano, tempo reduzido)
  | 'normal'    // Ataque normal (100% dano)
  | 'heavy'     // Ataque pesado (150% dano, mais lento)
  | 'thrust'    // Estocada (perfurante)
  | 'slash'     // Corte (cortante)
  | 'smash'     // Esmagamento (contundente)
  | 'special';  // Habilidades especiais

/** Tipos de dano */
export type DamageType = 'slashing' | 'piercing' | 'bludgeoning' | 'magical' | 'elemental';

// =============================================================================
// CONFIGURAÇÕES DE ATAQUE
// =============================================================================

/** Configuração de um tipo de ataque */
export interface AttackConfig {
  name: string;
  description: string;
  baseTimeMs: number;          // Tempo base em milissegundos
  timeMultiplier: number;      // Multiplicador de tempo
  damageMultiplier: number;    // Multiplicador de dano
  staminaCost: number;         // Custo de stamina (se implementado)
  hitModifier: number;         // Modificador de chance de acerto (%)
  critModifier: number;        // Modificador de chance de crítico (%)
  damageType: DamageType;      // Tipo de dano principal
  canBeParried: boolean;       // Pode ser aparado
  canBeDodged: boolean;        // Pode ser esquivado
  knockbackForce: number;      // Força de empurrão (0-1)
}

/**
 * Configuracoes de todos os tipos de ataque
 * FONTE: GameBalance.ts (LEGACY_ATTACKS e SWORD_ATTACKS)
 */
function buildAttackConfig(type: string): AttackConfig {
  const config = getBalanceAttackConfig(type);
  if (!config) {
    // Fallback para valores padrao
    return {
      name: type,
      description: 'Ataque',
      baseTimeMs: 300,
      timeMultiplier: 1.0,
      damageMultiplier: 1.0,
      staminaCost: 10,
      hitModifier: 0,
      critModifier: 0,
      damageType: 'slashing',
      canBeParried: true,
      canBeDodged: true,
      knockbackForce: 0.2,
    };
  }
  return {
    name: config.namePt,
    description: config.description,
    baseTimeMs: config.baseTimeMs,
    timeMultiplier: config.damageMultiplier, // Usa damageMultiplier como proxy
    damageMultiplier: config.damageMultiplier,
    staminaCost: config.staminaCost,
    hitModifier: config.hitModifier,
    critModifier: config.critModifier,
    damageType: config.damageType,
    canBeParried: config.canBeParried,
    canBeDodged: config.canBeDodged,
    knockbackForce: config.knockbackForce,
  };
}

export const ATTACK_CONFIGS: Record<AttackType, AttackConfig> = {
  jab: buildAttackConfig('jab'),
  normal: buildAttackConfig('normal'),
  heavy: buildAttackConfig('heavy'),
  thrust: buildAttackConfig('thrust'),
  slash: buildAttackConfig('slash'),
  smash: buildAttackConfig('smash'),
  special: buildAttackConfig('special'),
};

// =============================================================================
// COMBOS E SEQUÊNCIAS
// =============================================================================

/** Definição de um combo */
export interface ComboDefinition {
  name: string;
  sequence: AttackType[];
  bonusDamage: number;       // Bônus de dano ao completar (%)
  bonusSpeed: number;        // Bônus de velocidade nos ataques seguintes (%)
  maxTimeBetweenMs: number;  // Tempo máximo entre ataques para manter combo
}

/**
 * Combos pre-definidos
 * FONTE: GameBalance.ts (COMBO_CONFIG)
 */
export const COMBO_DEFINITIONS: ComboDefinition[] = COMBO_CONFIG.combos.map(combo => ({
  name: combo.name,
  sequence: combo.sequence as AttackType[],
  bonusDamage: combo.bonusDamage,
  bonusSpeed: combo.bonusSpeed,
  maxTimeBetweenMs: combo.maxTimeBetweenMs,
}));

// =============================================================================
// UTILITÁRIOS
// =============================================================================

/**
 * Obtém configuração de um tipo de ataque
 */
export function getAttackConfig(type: AttackType): AttackConfig {
  return ATTACK_CONFIGS[type];
}

/**
 * Calcula dano base de um ataque
 */
export function getBaseDamage(type: AttackType, weaponDamage: number): number {
  const config = ATTACK_CONFIGS[type];
  return Math.round(weaponDamage * config.damageMultiplier);
}

/**
 * Obtém tempo base de um ataque
 */
export function getBaseTime(type: AttackType): number {
  return ATTACK_CONFIGS[type].baseTimeMs;
}

/**
 * Verifica se um tipo de ataque pode ser aparado
 */
export function canParry(type: AttackType): boolean {
  return ATTACK_CONFIGS[type].canBeParried;
}

/**
 * Verifica se um tipo de ataque pode ser esquivado
 */
export function canDodge(type: AttackType): boolean {
  return ATTACK_CONFIGS[type].canBeDodged;
}

export default ATTACK_CONFIGS;

// =============================================================================
// TODO: Fase 4 - Implementar
// =============================================================================
// - Mais tipos de ataque (sweep, uppercut, charge, etc.)
// - Sistema de combo em tempo real
// - Ataques especiais por arma
// - Ataques mágicos
// - Ataques à distância
