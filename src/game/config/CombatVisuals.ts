/**
 * =============================================================================
 * COMBAT VISUALS - CONFIGURACAO VISUAL CENTRALIZADA DE COMBATE
 * =============================================================================
 *
 * Centraliza icones, cores e estilos usados em componentes de combate.
 * Evita duplicacao e garante consistencia visual.
 *
 * NOTA: Valores de balanceamento (tempo, dano, pesos) sao importados de
 * GameBalance.ts que e a FONTE UNICA DE VERDADE para valores numericos.
 */

import {
  SWORD_ATTACKS as BALANCE_SWORD_ATTACKS,
  DEFENSES as BALANCE_DEFENSES,
  getAttackConfig,
  getDefenseConfig,
  type ICWeights,
} from './GameBalance';

// =============================================================================
// TIPOS DE AÇÃO
// =============================================================================

/** Tipos de ação para configuração visual */
export type ActionVisualType =
  | 'move'
  | 'attack'
  | 'defend'
  | 'wait'
  | 'use_item'
  | 'special';

/** Configuração visual de uma ação */
export interface ActionVisualConfig {
  icon: string;
  color: string;
  bgColor: string;
  label: string;
  labelPt: string;
}

/** Ícones e cores por tipo de ação */
export const ACTION_VISUALS: Record<ActionVisualType, ActionVisualConfig> = {
  move: {
    icon: '🚶',
    color: 'text-green-400',
    bgColor: 'bg-green-900/30',
    label: 'Move',
    labelPt: 'Mover',
  },
  attack: {
    icon: '⚔️',
    color: 'text-red-400',
    bgColor: 'bg-red-900/30',
    label: 'Attack',
    labelPt: 'Atacar',
  },
  defend: {
    icon: '🛡️',
    color: 'text-blue-400',
    bgColor: 'bg-blue-900/30',
    label: 'Defend',
    labelPt: 'Defender',
  },
  wait: {
    icon: '⏳',
    color: 'text-gray-400',
    bgColor: 'bg-gray-800/30',
    label: 'Wait',
    labelPt: 'Esperar',
  },
  use_item: {
    icon: '🎒',
    color: 'text-purple-400',
    bgColor: 'bg-purple-900/30',
    label: 'Use Item',
    labelPt: 'Usar Item',
  },
  special: {
    icon: '✨',
    color: 'text-yellow-400',
    bgColor: 'bg-yellow-900/30',
    label: 'Special',
    labelPt: 'Especial',
  },
};

// =============================================================================
// CORES HEX PARA 3D (Three.js)
// =============================================================================

/** Cores hex por tipo de ação para uso em Three.js */
export const ACTION_HEX_COLORS: Record<ActionVisualType, string> = {
  move: '#22c55e',      // Verde
  attack: '#ef4444',    // Vermelho
  defend: '#3b82f6',    // Azul
  wait: '#a855f7',      // Roxo
  use_item: '#f59e0b',  // Laranja
  special: '#ec4899',   // Rosa
};

/** Obtém cor hex de uma ação */
export function getActionHexColor(type: ActionVisualType): string {
  return ACTION_HEX_COLORS[type] ?? '#888888';
}

/** Converte ActionType (enum) para ActionVisualType (string) */
export function actionTypeToVisual(actionType: string): ActionVisualType {
  const mapping: Record<string, ActionVisualType> = {
    move: 'move',
    attack: 'attack',
    defend: 'defend',
    wait: 'wait',
    use_item: 'use_item',
    special: 'special',
  };
  return mapping[actionType.toLowerCase()] ?? 'wait';
}

// =============================================================================
// TIPOS DE EVENTO DE COMBATE
// =============================================================================

/** Tipos de evento para log de combate */
export type CombatEventType =
  | 'attack'
  | 'defend'
  | 'move'
  | 'damage'
  | 'miss'
  | 'block'
  | 'dodge'
  | 'critical'
  | 'heal'
  | 'death'
  | 'info'
  | 'system';

/** Configuração visual de evento */
export interface EventVisualConfig {
  icon: string;
  color: string;
  bgColor: string;
}

/** Ícones e cores por tipo de evento */
export const EVENT_VISUALS: Record<CombatEventType, EventVisualConfig> = {
  attack: { icon: '⚔️', color: 'text-red-400', bgColor: 'bg-red-900/30' },
  defend: { icon: '🛡️', color: 'text-blue-400', bgColor: 'bg-blue-900/30' },
  move: { icon: '🚶', color: 'text-green-400', bgColor: 'bg-green-900/30' },
  damage: { icon: '💥', color: 'text-orange-400', bgColor: 'bg-orange-900/30' },
  miss: { icon: '❌', color: 'text-gray-400', bgColor: 'bg-gray-800/30' },
  block: { icon: '🛡️', color: 'text-cyan-400', bgColor: 'bg-cyan-900/30' },
  dodge: { icon: '💨', color: 'text-yellow-400', bgColor: 'bg-yellow-900/30' },
  critical: { icon: '💥', color: 'text-yellow-400', bgColor: 'bg-yellow-900/30' },
  heal: { icon: '💚', color: 'text-green-400', bgColor: 'bg-green-900/30' },
  death: { icon: '💀', color: 'text-purple-400', bgColor: 'bg-purple-900/30' },
  info: { icon: 'ℹ️', color: 'text-blue-400', bgColor: 'bg-blue-900/30' },
  system: { icon: '⚙️', color: 'text-gray-500', bgColor: 'bg-gray-800/30' },
};

// =============================================================================
// TIPOS DE ATAQUE E DEFESA (Baseado em TacticalCombat.types.ts)
// =============================================================================

/**
 * Tipos de ataque com espada (FONTE: TacticalCombat.types.ts)
 * Esses são os valores canônicos usados em todo o sistema.
 */
export type SwordAttackType = 'cut' | 'thrust';

/**
 * Tipos de defesa (FONTE: TacticalCombat.types.ts)
 */
export type DefenseType = 'parry' | 'dodge';

// Re-exporta ICWeights de GameBalance
export type { ICWeights } from './GameBalance';

/** Configuração completa de um ataque */
export interface AttackDataConfig {
  /** Nome do ataque */
  name: string;
  /** Nome em português */
  namePt: string;
  /** Descrição */
  description: string;
  /** Tempo base em milissegundos */
  baseTimeMs: number;
  /** Dano base */
  baseDamage: number;
  /** Pesos para cálculo do IC */
  icWeights: ICWeights;
  /** Ícone */
  icon: string;
  /** Cor CSS */
  color: string;
}

/** Configuração completa de uma defesa */
export interface DefenseDataConfig {
  /** Nome da defesa */
  name: string;
  /** Nome em português */
  namePt: string;
  /** Descrição */
  description: string;
  /** Tempo base em milissegundos */
  baseTimeMs: number;
  /** Pesos para cálculo do IC */
  icWeights: ICWeights;
  /** Ícone */
  icon: string;
  /** Cor CSS */
  color: string;
}

/**
 * Configuracoes de ataques com dados visuais
 *
 * Valores numericos (tempo, dano, pesos) vem de GameBalance.ts
 * Este arquivo adiciona dados visuais (icone, cor)
 */
export const SWORD_ATTACKS: Record<SwordAttackType, AttackDataConfig> = {
  cut: {
    name: BALANCE_SWORD_ATTACKS.cut.name,
    namePt: BALANCE_SWORD_ATTACKS.cut.namePt,
    description: BALANCE_SWORD_ATTACKS.cut.description,
    baseTimeMs: BALANCE_SWORD_ATTACKS.cut.baseTimeMs,
    baseDamage: BALANCE_SWORD_ATTACKS.cut.baseDamage,
    icWeights: BALANCE_SWORD_ATTACKS.cut.icWeights,
    icon: '🗡️',
    color: 'text-red-400',
  },
  thrust: {
    name: BALANCE_SWORD_ATTACKS.thrust.name,
    namePt: BALANCE_SWORD_ATTACKS.thrust.namePt,
    description: BALANCE_SWORD_ATTACKS.thrust.description,
    baseTimeMs: BALANCE_SWORD_ATTACKS.thrust.baseTimeMs,
    baseDamage: BALANCE_SWORD_ATTACKS.thrust.baseDamage,
    icWeights: BALANCE_SWORD_ATTACKS.thrust.icWeights,
    icon: '🔪',
    color: 'text-purple-400',
  },
};

/**
 * Configuracoes de defesas com dados visuais
 *
 * Valores numericos (tempo, pesos) vem de GameBalance.ts
 * Este arquivo adiciona dados visuais (icone, cor)
 */
export const SWORD_DEFENSES: Record<DefenseType, DefenseDataConfig> = {
  parry: {
    name: BALANCE_DEFENSES.parry.name,
    namePt: BALANCE_DEFENSES.parry.namePt,
    description: BALANCE_DEFENSES.parry.description,
    baseTimeMs: BALANCE_DEFENSES.parry.baseTimeMs,
    icWeights: BALANCE_DEFENSES.parry.icWeights,
    icon: '🛡️',
    color: 'text-blue-400',
  },
  dodge: {
    name: BALANCE_DEFENSES.dodge.name,
    namePt: BALANCE_DEFENSES.dodge.namePt,
    description: BALANCE_DEFENSES.dodge.description,
    baseTimeMs: BALANCE_DEFENSES.dodge.baseTimeMs,
    icWeights: BALANCE_DEFENSES.dodge.icWeights,
    icon: '💨',
    color: 'text-yellow-400',
  },
};

/** Obtém dados de ataque */
export function getSwordAttackData(type: SwordAttackType): AttackDataConfig {
  return SWORD_ATTACKS[type];
}

/** Obtém dados de defesa */
export function getSwordDefenseData(type: DefenseType): DefenseDataConfig {
  return SWORD_DEFENSES[type];
}

/** Obtem tempo base de ataque - usa GameBalance */
export function getAttackBaseTime(type: SwordAttackType): number {
  const config = getAttackConfig(type);
  return config?.baseTimeMs ?? BALANCE_SWORD_ATTACKS.cut.baseTimeMs;
}

/** Obtem tempo base de defesa - usa GameBalance */
export function getDefenseBaseTime(type: DefenseType): number {
  const config = getDefenseConfig(type);
  return config?.baseTimeMs ?? BALANCE_DEFENSES.parry.baseTimeMs;
}

/** Obtem dano base de ataque - usa GameBalance */
export function getAttackBaseDamage(type: SwordAttackType): number {
  const config = getAttackConfig(type);
  return config?.baseDamage ?? BALANCE_SWORD_ATTACKS.cut.baseDamage;
}

/** Obtem pesos IC de ataque - usa GameBalance */
export function getAttackICWeights(type: SwordAttackType): ICWeights {
  const config = getAttackConfig(type);
  return config?.icWeights ?? BALANCE_SWORD_ATTACKS.cut.icWeights;
}

/** Obtem pesos IC de defesa - usa GameBalance */
export function getDefenseICWeights(type: DefenseType): ICWeights {
  const config = getDefenseConfig(type);
  return config?.icWeights ?? BALANCE_DEFENSES.parry.icWeights;
}

// =============================================================================
// COMPATIBILIDADE - Mapeamento de tipos legados
// =============================================================================

/** Tipos de ataque legados (para compatibilidade com ActionSelector, etc) */
export type LegacyAttackType = 'jab' | 'direto' | 'corte' | 'estocada' | 'aparar';

/** Mapeia tipo legado para SwordAttackType */
export function legacyToSwordAttack(legacy: LegacyAttackType): SwordAttackType | null {
  const mapping: Record<LegacyAttackType, SwordAttackType | null> = {
    jab: null,        // Não existe no sistema tático
    direto: null,     // Não existe no sistema tático
    corte: 'cut',
    estocada: 'thrust',
    aparar: null,     // É defesa, não ataque
  };
  return mapping[legacy];
}

/** Mapeia tipo legado para DefenseType */
export function legacyToDefense(legacy: LegacyAttackType): DefenseType | null {
  if (legacy === 'aparar') return 'parry';
  return null;
}

// =============================================================================
// CORES DE HP
// =============================================================================

/** Calcula cor do HP baseado na porcentagem */
export function getHpColor(hpPercent: number): string {
  if (hpPercent > 0.6) return '#22c55e'; // Verde
  if (hpPercent > 0.3) return '#eab308'; // Amarelo
  return '#ef4444'; // Vermelho
}

/** Classes Tailwind para HP */
export function getHpColorClass(hpPercent: number): string {
  if (hpPercent > 0.6) return 'text-green-500';
  if (hpPercent > 0.3) return 'text-yellow-500';
  return 'text-red-500';
}

// =============================================================================
// FUNÇÕES UTILITÁRIAS
// =============================================================================

/** Obtém ícone de ação */
export function getActionIcon(type: ActionVisualType): string {
  return ACTION_VISUALS[type]?.icon ?? '❓';
}

/** Obtém cor de ação */
export function getActionColor(type: ActionVisualType): string {
  return ACTION_VISUALS[type]?.color ?? 'text-gray-400';
}

/** Obtém label de ação em português */
export function getActionLabel(type: ActionVisualType): string {
  return ACTION_VISUALS[type]?.labelPt ?? type;
}

/** Obtém ícone de evento */
export function getEventIcon(type: CombatEventType): string {
  return EVENT_VISUALS[type]?.icon ?? '❓';
}

/** Obtém cor de evento */
export function getEventColor(type: CombatEventType): string {
  return EVENT_VISUALS[type]?.color ?? 'text-gray-400';
}

/** Obtém ícone de ataque */
export function getSwordAttackIcon(type: SwordAttackType): string {
  return SWORD_ATTACKS[type]?.icon ?? '⚔️';
}

/** Obtém cor de ataque */
export function getSwordAttackColor(type: SwordAttackType): string {
  return SWORD_ATTACKS[type]?.color ?? 'text-red-400';
}

/** Obtém ícone de defesa */
export function getSwordDefenseIcon(type: DefenseType): string {
  return SWORD_DEFENSES[type]?.icon ?? '🛡️';
}

/** Obtém cor de defesa */
export function getSwordDefenseColor(type: DefenseType): string {
  return SWORD_DEFENSES[type]?.color ?? 'text-blue-400';
}
