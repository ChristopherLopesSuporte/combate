/**
 * =============================================================================
 * PHASE INDICATOR - INDICADOR DE FASE DO TURNO (6 FASES TÁTICAS)
 * =============================================================================
 *
 * Sistema de 6 fases táticas:
 * 1. Declaração (secreta) - Preparar/Atacar Pronto/Defender/Observar
 * 2. Revelação - Todos veem as ações
 * 3. Percepção - Detectar intenção (só com preparação)
 * 4. Reação - Mudar ação com penalidade (só com preparação)
 * 5. Execução - Resolver tempos + Rolar d100
 * 6. Efeito - Dano, posição
 */

import React from 'react';
import { useGameStore } from '../store/gameStore';
import { timelineManager, type TurnPhase } from '../core/TimelineManager';
import { CombatPhase } from '../combat/TacticalCombat.types';

// =============================================================================
// CONFIGURAÇÃO DAS 6 FASES TÁTICAS
// =============================================================================

interface TacticalPhaseConfig {
  label: string;
  shortLabel: string;
  description: string;
  bgColor: string;
  textColor: string;
  icon: string;
}

const tacticalPhases: CombatPhase[] = [
  CombatPhase.DECLARATION,
  CombatPhase.REVELATION,
  CombatPhase.PERCEPTION,
  CombatPhase.REACTION,
  CombatPhase.EXECUTION,
  CombatPhase.EFFECT,
];

const tacticalPhaseConfigs: Record<CombatPhase, TacticalPhaseConfig> = {
  [CombatPhase.DECLARATION]: {
    label: 'Declaração',
    shortLabel: 'DEC',
    description: 'Escolha sua ação',
    bgColor: 'bg-blue-600',
    textColor: 'text-blue-400',
    icon: '📋',
  },
  [CombatPhase.REVELATION]: {
    label: 'Revelação',
    shortLabel: 'REV',
    description: 'Ações reveladas',
    bgColor: 'bg-purple-600',
    textColor: 'text-purple-400',
    icon: '👁',
  },
  [CombatPhase.PERCEPTION]: {
    label: 'Percepção',
    shortLabel: 'PER',
    description: 'Detectar intenção',
    bgColor: 'bg-yellow-600',
    textColor: 'text-yellow-400',
    icon: '🎯',
  },
  [CombatPhase.REACTION]: {
    label: 'Reação',
    shortLabel: 'REA',
    description: 'Mudar ação',
    bgColor: 'bg-orange-600',
    textColor: 'text-orange-400',
    icon: '⚡',
  },
  [CombatPhase.EXECUTION]: {
    label: 'Execução',
    shortLabel: 'EXE',
    description: 'Resolver tempos',
    bgColor: 'bg-red-600',
    textColor: 'text-red-400',
    icon: '⚔',
  },
  [CombatPhase.EFFECT]: {
    label: 'Efeito',
    shortLabel: 'EFE',
    description: 'Aplicar dano',
    bgColor: 'bg-green-600',
    textColor: 'text-green-400',
    icon: '💥',
  },
};

// Mapeamento de TurnPhase legado para CombatPhase
const turnPhaseToTactical: Record<TurnPhase, CombatPhase> = {
  planning: CombatPhase.DECLARATION,
  execution: CombatPhase.EXECUTION,
  paused: CombatPhase.REACTION,
  finished: CombatPhase.EFFECT,
};

interface PhaseConfig {
  label: string;
  sublabel: string;
  bgColor: string;
  textColor: string;
  borderColor: string;
  icon: string;
  animate?: boolean;
}

const phaseConfigs: Record<TurnPhase, PhaseConfig> = {
  planning: {
    label: 'DECLARAÇÃO',
    sublabel: 'Escolha suas ações',
    bgColor: 'bg-blue-900',
    textColor: 'text-blue-400',
    borderColor: 'border-blue-500',
    icon: '📋',
  },
  execution: {
    label: 'EXECUÇÃO',
    sublabel: 'Executando ações...',
    bgColor: 'bg-red-900',
    textColor: 'text-red-400',
    borderColor: 'border-red-500',
    icon: '⚔',
    animate: true,
  },
  paused: {
    label: 'REAÇÃO',
    sublabel: 'Decisão necessária!',
    bgColor: 'bg-orange-900',
    textColor: 'text-orange-400',
    borderColor: 'border-orange-500',
    icon: '⚡',
    animate: true,
  },
  finished: {
    label: 'EFEITO',
    sublabel: 'Turno finalizado',
    bgColor: 'bg-green-900',
    textColor: 'text-green-400',
    borderColor: 'border-green-500',
    icon: '💥',
  },
};

// =============================================================================
// COMPONENTE PRINCIPAL
// =============================================================================

export const PhaseIndicator: React.FC = () => {
  const gamePhase = useGameStore((state) => state.gamePhase) as TurnPhase;
  const currentTurn = useGameStore((state) => state.currentTurn);

  // Usa a fase do TimelineManager se disponível
  const phase = timelineManager.getPhase() || gamePhase;
  const turn = timelineManager.getTurnNumber() || currentTurn;

  // Converte para fase tática
  const tacticalPhase = turnPhaseToTactical[phase] || CombatPhase.DECLARATION;
  const currentPhaseIndex = tacticalPhases.indexOf(tacticalPhase);
  const config = phaseConfigs[phase] || phaseConfigs.planning;
  const tacticalConfig = tacticalPhaseConfigs[tacticalPhase];

  return (
    <div className="space-y-1">
      {/* Fase atual */}
      <div
        className={`
          ${config.bgColor} ${config.borderColor}
          border rounded p-1
          ${config.animate ? 'animate-pulse' : ''}
          transition-all duration-300
        `}
      >
        <div className="flex items-center gap-1">
          <span className="text-sm">{config.icon}</span>
          <span className={`text-[10px] font-bold ${config.textColor}`}>
            {config.label}
          </span>
        </div>
        <div className="text-[9px] text-gray-400">{config.sublabel}</div>
      </div>

      {/* Indicador das 6 fases */}
      <div className="flex gap-0.5">
        {tacticalPhases.map((p, idx) => {
          const pConfig = tacticalPhaseConfigs[p];
          const isActive = idx === currentPhaseIndex;
          const isPast = idx < currentPhaseIndex;

          return (
            <div
              key={p}
              className={`flex-1 h-1 rounded ${
                isActive
                  ? pConfig.bgColor
                  : isPast
                  ? 'bg-gray-500'
                  : 'bg-gray-800'
              }`}
              title={pConfig.label}
            />
          );
        })}
      </div>

      {/* Labels das fases */}
      <div className="flex justify-between text-[7px] text-gray-500">
        <span>DEC</span>
        <span>REV</span>
        <span>PER</span>
        <span>REA</span>
        <span>EXE</span>
        <span>EFE</span>
      </div>

      {/* Barra de progresso para execução */}
      {phase === 'execution' && <ExecutionProgress />}
    </div>
  );
};

// =============================================================================
// BARRA DE PROGRESSO DA EXECUÇÃO
// =============================================================================

const ExecutionProgress: React.FC = () => {
  // Aqui poderíamos calcular o progresso real das execuções
  // Por enquanto, mostramos uma animação

  return (
    <div className="mt-2">
      <div className="w-full h-1 bg-gray-700 rounded-full overflow-hidden">
        <div
          className="h-full bg-yellow-400 rounded-full transition-all duration-300"
          style={{
            width: '100%',
            animation: 'progress 1.5s ease-in-out infinite',
          }}
        />
      </div>
    </div>
  );
};

// =============================================================================
// VERSÃO COMPACTA (para HUD)
// =============================================================================

export const PhaseIndicatorCompact: React.FC = () => {
  const gamePhase = useGameStore((state) => state.gamePhase) as TurnPhase;
  const phase = timelineManager.getPhase() || gamePhase;
  const config = phaseConfigs[phase] || phaseConfigs.planning;

  return (
    <div
      className={`
        ${config.bgColor} ${config.borderColor}
        border rounded px-2 py-1 flex items-center gap-1
        ${config.animate ? 'animate-pulse' : ''}
      `}
    >
      <span className="text-sm">{config.icon}</span>
      <span className={`text-xs font-bold ${config.textColor}`}>
        {config.label}
      </span>
    </div>
  );
};

// =============================================================================
// INDICADOR DE AÇÕES PLANEJADAS
// =============================================================================

export const PlannedActionsIndicator: React.FC = () => {
  const entities = useGameStore((state) => state.entities);
  const playerEntities = entities.filter((e) => e.isPlayerControlled);

  const plannedActions = timelineManager.getPlannedActions();
  const plannedCount = Array.from(plannedActions.keys()).filter((id) =>
    playerEntities.some((e) => e.id === id)
  ).length;

  const totalPlayerUnits = playerEntities.length;

  return (
    <div>
      <div className="flex items-center gap-1">
        <div className="text-sm font-bold text-white">
          {plannedCount}/{totalPlayerUnits}
        </div>
        {plannedCount === totalPlayerUnits && totalPlayerUnits > 0 && (
          <span className="text-green-400 text-[10px]">✓</span>
        )}
      </div>
      {/* Indicadores visuais por unidade */}
      <div className="flex gap-0.5 mt-0.5">
        {playerEntities.map((entity) => {
          const hasAction = plannedActions.has(entity.id);
          return (
            <div
              key={entity.id}
              className={`w-1.5 h-1.5 rounded-full ${
                hasAction ? 'bg-green-500' : 'bg-gray-600'
              }`}
              title={`${entity.name}: ${hasAction ? 'Planejado' : 'Pendente'}`}
            />
          );
        })}
      </div>
    </div>
  );
};

export default PhaseIndicator;
