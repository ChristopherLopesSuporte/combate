/**
 * =============================================================================
 * TIME FORMATTERS - FORMATADORES DE TEMPO UNIFICADOS
 * =============================================================================
 *
 * Funções centralizadas para formatação e exibição de cálculos de tempo.
 * Garante consistência em toda a UI do jogo.
 */

import type { TimeCalculation, PlannedAction } from '../systems/PhaseManager';

// =============================================================================
// TIPOS
// =============================================================================

export interface TimeDisplayData {
  /** Tempo base da ação */
  baseTime: number;
  /** Tempo após atributos (antes do d100) */
  timeAfterAttributes: number;
  /** Tempo final (após d100, se rolado) */
  finalTime: number;
  /** Se o d100 foi rolado */
  d100Rolled: boolean;
  /** Valor do d100 */
  d100Roll?: number;
  /** Variação do d100 (-49 a +50) */
  d100Variation?: number;
  /** Multiplicador aplicado */
  multiplier: number;
  /** Redução por atributos */
  reduction: number;
  /** Atributos usados */
  attributes: {
    vel: number;
    hab: number;
    agi: number;
    for: number;
  };
}

// =============================================================================
// FUNÇÕES DE EXTRAÇÃO
// =============================================================================

/**
 * Extrai dados de tempo de uma ação planejada
 */
export function extractTimeData(action: PlannedAction): TimeDisplayData | null {
  const calc = action.calculation;

  if (!calc) {
    return null;
  }

  return {
    baseTime: calc.baseTime,
    timeAfterAttributes: calc.timeAfterAttributes,
    finalTime: action.finalTimeMs ?? action.currentTimeMs,
    d100Rolled: calc.d100Rolled,
    d100Roll: calc.d100Roll,
    d100Variation: calc.d100Variation,
    multiplier: calc.multiplier,
    reduction: calc.reduction,
    attributes: calc.attributes,
  };
}

/**
 * Obtém o tempo efetivo de uma ação (final se d100 rolado, senão base)
 */
export function getEffectiveTime(action: PlannedAction): number {
  return action.finalTimeMs ?? action.currentTimeMs;
}

// =============================================================================
// FUNÇÕES DE FORMATAÇÃO - TEXTO
// =============================================================================

/**
 * Formata tempo em milissegundos para exibição
 */
export function formatTimeMs(ms: number): string {
  return `${ms}ms`;
}

/**
 * Formata cálculo completo em uma linha
 */
export function formatCalculationInline(data: TimeDisplayData): string {
  let result = `${data.baseTime}ms × ${data.multiplier.toFixed(2)} = ${data.timeAfterAttributes}ms`;

  if (data.d100Rolled && data.d100Roll !== undefined) {
    const sign = data.d100Variation! >= 0 ? '+' : '';
    result += ` + d100(${sign}${data.d100Variation}) = ${data.finalTime}ms`;
  }

  return result;
}

/**
 * Formata cálculo para log/debug
 */
export function formatCalculationDetailed(data: TimeDisplayData): string {
  const lines = [
    `Base: ${data.baseTime}ms`,
    `Atributos: VEL=${data.attributes.vel} HAB=${data.attributes.hab} AGI=${data.attributes.agi} FOR=${data.attributes.for}`,
    `Redução: ${data.reduction.toFixed(1)}%`,
    `Multiplicador: ${data.multiplier.toFixed(2)}`,
    `Tempo após atributos: ${data.timeAfterAttributes}ms`,
  ];

  if (data.d100Rolled && data.d100Roll !== undefined) {
    const sign = data.d100Variation! >= 0 ? '+' : '';
    lines.push(`d100: ${data.d100Roll} (${sign}${data.d100Variation}ms)`);
    lines.push(`Tempo Final: ${data.finalTime}ms`);
  }

  return lines.join('\n');
}

// =============================================================================
// FUNÇÕES DE FORMATAÇÃO - COMPONENTES
// =============================================================================

/**
 * Dados para renderizar badge de tempo
 */
export interface TimeBadgeData {
  label: string;
  value: string;
  color: 'blue' | 'yellow' | 'green' | 'orange' | 'white' | 'gray';
}

/**
 * Gera badges para exibição em componentes
 */
export function getTimeBadges(data: TimeDisplayData): TimeBadgeData[] {
  const badges: TimeBadgeData[] = [
    { label: 'Base', value: `${data.baseTime}ms`, color: 'blue' },
    { label: 'Mult', value: `×${data.multiplier.toFixed(2)}`, color: 'yellow' },
    { label: 'Tempo', value: `${data.timeAfterAttributes}ms`, color: 'green' },
  ];

  if (data.d100Rolled && data.d100Roll !== undefined) {
    const sign = data.d100Variation! >= 0 ? '+' : '';
    badges.push({ label: 'd100', value: `${sign}${data.d100Variation}`, color: 'orange' });
    badges.push({ label: 'Final', value: `${data.finalTime}ms`, color: 'white' });
  }

  return badges;
}

// =============================================================================
// FUNÇÕES DE COMPARAÇÃO
// =============================================================================

/**
 * Compara duas ações por tempo de execução
 * Retorna negativo se A é mais rápido, positivo se B é mais rápido
 */
export function compareByTime(a: PlannedAction, b: PlannedAction): number {
  return getEffectiveTime(a) - getEffectiveTime(b);
}

/**
 * Ordena ações por tempo de execução (mais rápido primeiro)
 */
export function sortByTime(actions: PlannedAction[]): PlannedAction[] {
  return [...actions].sort(compareByTime);
}

// =============================================================================
// CONSTANTES DE COR
// =============================================================================

export const TIME_COLORS = {
  base: 'text-blue-400',
  multiplier: 'text-yellow-400',
  timeAfterAttributes: 'text-green-400',
  d100: 'text-orange-400',
  final: 'text-white',
  separator: 'text-gray-600',
} as const;
