/**
 * =============================================================================
 * TACTICAL COMBAT PANEL - PAINEL DE ACOES
 * =============================================================================
 *
 * Painel simplificado de acoes:
 * - Mover: Clique no grid
 * - Atacar: Corte ou Estocada
 * - Defender: Aparar ou Esquiva
 * - Observar: Sem acao
 */

import React, { useState, useCallback, useMemo } from 'react';
import { useGameStore, selectSelectedEntity } from '../store/gameStore';
import { ActionType } from '../systems/PhaseManager';
import {
  SwordAttackType,
  DefenseType,
  GuardPosition,
  GUARD_CONFIG,
} from '../combat/TacticalCombat.types';
import {
  getAttackTypeName,
  getDefenseTypeName,
  getGuardName,
  calculateIC,
} from '../combat/TimeCalculator';
import {
  SWORD_ATTACKS,
  SWORD_DEFENSES,
  type SwordAttackType as SwordAttackTypeVisual,
  type DefenseType as DefenseTypeVisual,
} from '../config/CombatVisuals';

// =============================================================================
// TIPOS
// =============================================================================

type ActionTab = 'actions' | 'guard';

interface TacticalCombatPanelProps {
  isOpen?: boolean;
  onClose?: () => void;
  onEditStats?: () => void;
}

// =============================================================================
// COMPONENTE PRINCIPAL
// =============================================================================

export const TacticalCombatPanel: React.FC<TacticalCombatPanelProps> = ({
  isOpen = true,
  onEditStats,
}) => {
  // Estado local
  const [guard, setGuard] = useState<GuardPosition>(GuardPosition.MIDDLE);
  const [isSelectingTarget, setIsSelectingTarget] = useState(false);
  const [pendingAttack, setPendingAttack] = useState<SwordAttackType | null>(null);

  // Estado do store
  const selectedEntity = useGameStore(selectSelectedEntity);
  const turnPhase = useGameStore((state) => state.turnPhase);
  const plannedActions = useGameStore((state) => state.plannedActions);
  const planAction = useGameStore((state) => state.planAction);
  const entities = useGameStore((state) => state.entities);
  const actionModeGlobal = useGameStore((state) => state.actionMode);
  const setActionModeGlobal = useGameStore((state) => state.setActionMode);

  const isPlanning = turnPhase === 'planning';

  const hasPlannedAction = selectedEntity
    ? plannedActions.some((a) => a.entityId === selectedEntity.id)
    : false;

  // Configuracao da guarda
  const guardConfig = GUARD_CONFIG[guard];

  // Inimigos validos
  const validTargets = useMemo(() => {
    if (!selectedEntity) return [];
    return entities.filter(
      (e) => e.isPlayerControlled !== selectedEntity.isPlayerControlled && e.stats.hp > 0
    );
  }, [entities, selectedEntity]);

  // === HANDLERS ===

  // Mover
  const handleMove = useCallback(() => {
    if (!selectedEntity || !isPlanning || hasPlannedAction) return;
    setActionModeGlobal('move');
  }, [selectedEntity, isPlanning, hasPlannedAction, setActionModeGlobal]);

  // Atacar - seleciona tipo e depois alvo
  const handleAttack = useCallback((type: SwordAttackType) => {
    if (!selectedEntity || !isPlanning || hasPlannedAction) return;
    setPendingAttack(type);
    setIsSelectingTarget(true);
    setActionModeGlobal('attack');
  }, [selectedEntity, isPlanning, hasPlannedAction, setActionModeGlobal]);

  // Defender
  const handleDefend = useCallback((type: DefenseType) => {
    if (!selectedEntity || !isPlanning || hasPlannedAction) return;
    planAction(selectedEntity.id, ActionType.DEFEND, {
      defenseType: type,
      guard,
    });
    setActionModeGlobal('none');
  }, [selectedEntity, isPlanning, hasPlannedAction, planAction, guard, setActionModeGlobal]);

  // Observar
  const handleObserve = useCallback(() => {
    if (!selectedEntity || !isPlanning || hasPlannedAction) return;
    planAction(selectedEntity.id, ActionType.WAIT, { guard });
    setActionModeGlobal('none');
  }, [selectedEntity, isPlanning, hasPlannedAction, planAction, guard, setActionModeGlobal]);

  // Cancelar
  const handleCancel = useCallback(() => {
    setPendingAttack(null);
    setIsSelectingTarget(false);
    setActionModeGlobal('none');
  }, [setActionModeGlobal]);

  // Nao renderiza se nao esta planejando
  if (!isOpen || !selectedEntity || !isPlanning) {
    return null;
  }

  const isReady = (type: SwordAttackType) => guardConfig.readyAttack === type;

  // Calcula tempo estimado para cada ação
  const calculateEstimatedTime = (actionData: { baseTimeMs: number; icWeights: { vel: number; hab: number; agi: number; for: number } }) => {
    const ic = calculateIC(selectedEntity, actionData.icWeights);
    const baseTE = Math.round(actionData.baseTimeMs * ic);
    return { ic, baseTE };
  };

  // Calcula HP percentual
  const hpPercent = (selectedEntity.stats.hp / selectedEntity.stats.maxHp) * 100;
  const hpColor = hpPercent > 50 ? 'bg-green-500' : hpPercent > 25 ? 'bg-yellow-500' : 'bg-red-500';

  return (
    <div className="p-1 text-white text-[11px]">
      {/* Header com nome do personagem */}
      <div className="mb-1 p-1 rounded flex items-center gap-1" style={{ backgroundColor: selectedEntity.color + '40' }}>
        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: selectedEntity.color }} />
        <span className="font-bold text-[10px] truncate">{selectedEntity.name}</span>
        {selectedEntity.isPlayerControlled ? (
          <span className="text-[8px] bg-blue-600 px-0.5 rounded">P</span>
        ) : (
          <span className="text-[8px] bg-red-600 px-0.5 rounded">E</span>
        )}
        {onEditStats && (
          <button
            onClick={onEditStats}
            className="text-gray-400 hover:text-white text-[9px] px-1 py-0.5 bg-gray-800 rounded ml-auto"
            title="Editar Stats"
          >
            Edit
          </button>
        )}
      </div>

      {/* HP Bar */}
      <div className="mb-1">
        <div className="flex justify-between text-[9px] mb-0.5">
          <span className="text-gray-400">HP</span>
          <span className="text-white">{selectedEntity.stats.hp}/{selectedEntity.stats.maxHp}</span>
        </div>
        <div className="h-1 bg-gray-700 rounded-full overflow-hidden">
          <div className={`h-full ${hpColor} transition-all`} style={{ width: `${hpPercent}%` }} />
        </div>
      </div>

      {/* Stats Grid Compacto */}
      <div className="grid grid-cols-5 gap-0.5 text-[9px] mb-1">
        <div className="bg-gray-800 rounded px-0.5 py-0.5 text-center">
          <span className="text-gray-500 text-[7px]">F</span>
          <span className="text-yellow-400 font-bold ml-0.5">{selectedEntity.stats.for}</span>
        </div>
        <div className="bg-gray-800 rounded px-0.5 py-0.5 text-center">
          <span className="text-gray-500 text-[7px]">A</span>
          <span className="text-green-400 font-bold ml-0.5">{selectedEntity.stats.agi}</span>
        </div>
        <div className="bg-gray-800 rounded px-0.5 py-0.5 text-center">
          <span className="text-gray-500 text-[7px]">V</span>
          <span className="text-cyan-400 font-bold ml-0.5">{selectedEntity.stats.vel}</span>
        </div>
        <div className="bg-gray-800 rounded px-0.5 py-0.5 text-center">
          <span className="text-gray-500 text-[7px]">H</span>
          <span className="text-purple-400 font-bold ml-0.5">{selectedEntity.stats.hab}</span>
        </div>
        <div className="bg-gray-800 rounded px-0.5 py-0.5 text-center">
          <span className="text-gray-500 text-[7px]">P</span>
          <span className="text-blue-400 font-bold ml-0.5">{selectedEntity.stats.per}</span>
        </div>
      </div>

      {/* Guarda */}
      <div className="text-[10px] text-gray-400 mb-1 flex justify-between">
        <span>Guarda:</span>
        <span className="text-yellow-500">{getGuardName(guard)}</span>
      </div>

      {/* Status */}
      {hasPlannedAction && (
        <div className="mb-1 p-1 bg-green-900/50 rounded text-[10px] text-green-400 text-center">
          Acao planejada
        </div>
      )}

      {/* Modo de selecao ativo */}
      {actionModeGlobal === 'move' && (
        <div className="mb-1 p-1 bg-blue-900/50 rounded text-[10px] text-blue-400 text-center">
          Clique no grid
        </div>
      )}
      {actionModeGlobal === 'attack' && isSelectingTarget && (
        <div className="mb-1 p-1 bg-red-900/50 rounded text-[10px] text-red-400 text-center">
          Clique no inimigo
        </div>
      )}

      {/* Acoes principais */}
      {!hasPlannedAction && (
        <div className="space-y-1">
          {/* MOVER */}
          <button
            onClick={handleMove}
            disabled={actionModeGlobal !== 'none'}
            className={`w-full p-1 rounded flex items-center gap-1 transition-all ${
              actionModeGlobal === 'move'
                ? 'bg-blue-600 text-white'
                : actionModeGlobal !== 'none'
                ? 'bg-gray-800 text-gray-600 cursor-not-allowed'
                : 'bg-gray-800 hover:bg-gray-700'
            }`}
          >
            <span>🚶</span>
            <span className="font-medium">Mover</span>
          </button>

          {/* ATAQUES */}
          <div className="grid grid-cols-2 gap-1">
            {Object.values(SwordAttackType).map((type) => {
              const data = SWORD_ATTACKS[type as SwordAttackTypeVisual];
              const ready = isReady(type);
              const { ic, baseTE } = calculateEstimatedTime(data);
              return (
                <button
                  key={type}
                  onClick={() => handleAttack(type)}
                  disabled={actionModeGlobal !== 'none' || validTargets.length === 0}
                  className={`p-1 rounded text-left transition-all ${
                    pendingAttack === type
                      ? 'bg-red-600 text-white'
                      : actionModeGlobal !== 'none' || validTargets.length === 0
                      ? 'bg-gray-800 text-gray-600 cursor-not-allowed'
                      : 'bg-gray-800 hover:bg-gray-700'
                  }`}
                  title={`Base: ${data.baseTimeMs}ms × IC ${(ic * 100).toFixed(0)}% = ~${baseTE}ms (±50ms d100)`}
                >
                  <div className="flex items-center justify-between">
                    <span>{getAttackTypeName(type)}</span>
                    {ready && <span className="text-[8px] bg-green-600 px-0.5 rounded">OK</span>}
                  </div>
                  <div className="text-[9px] text-gray-400 flex justify-between">
                    <span>~{baseTE}ms</span>
                    <span className="text-red-400">{data.baseDamage}d</span>
                  </div>
                  <div className="text-[8px] text-cyan-400/70">
                    IC:{(ic * 100).toFixed(0)}%
                  </div>
                </button>
              );
            })}
          </div>

          {/* DEFESAS */}
          <div className="grid grid-cols-2 gap-1">
            {Object.values(DefenseType).map((type) => {
              const data = SWORD_DEFENSES[type as DefenseTypeVisual];
              const { ic, baseTE } = calculateEstimatedTime(data);
              const guardMod = guardConfig.defenseModifier;
              const finalTE = Math.round(baseTE * (1 - guardMod));
              return (
                <button
                  key={type}
                  onClick={() => handleDefend(type)}
                  disabled={actionModeGlobal !== 'none'}
                  className={`p-1 rounded text-left transition-all ${
                    actionModeGlobal !== 'none'
                      ? 'bg-gray-800 text-gray-600 cursor-not-allowed'
                      : 'bg-gray-800 hover:bg-gray-700'
                  }`}
                  title={`Base: ${data.baseTimeMs}ms × IC ${(ic * 100).toFixed(0)}% × Guarda ${guardMod >= 0 ? '+' : ''}${(guardMod * 100).toFixed(0)}% = ~${finalTE}ms`}
                >
                  <span>{getDefenseTypeName(type)}</span>
                  <div className="text-[9px] text-gray-400 flex justify-between">
                    <span>~{finalTE}ms</span>
                    <span className="text-cyan-400/70">IC:{(ic * 100).toFixed(0)}%</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* OBSERVAR */}
          <button
            onClick={handleObserve}
            disabled={actionModeGlobal !== 'none'}
            className={`w-full p-1 rounded flex items-center gap-1 transition-all ${
              actionModeGlobal !== 'none'
                ? 'bg-gray-800 text-gray-600 cursor-not-allowed'
                : 'bg-gray-800 hover:bg-gray-700'
            }`}
          >
            <span>👁</span>
            <span>Observar</span>
          </button>
        </div>
      )}

      {/* Cancelar */}
      {actionModeGlobal !== 'none' && (
        <button
          onClick={handleCancel}
          className="w-full mt-1 p-1 bg-gray-700 hover:bg-gray-600 rounded text-[10px]"
        >
          Cancelar (ESC)
        </button>
      )}

      {/* Seletor de Guarda */}
      <div className="mt-2 pt-1 border-t border-gray-700">
        <div className="text-[9px] text-gray-500 mb-0.5">Guarda</div>
        <div className="grid grid-cols-3 gap-0.5">
          {Object.values(GuardPosition).map((g) => (
            <button
              key={g}
              onClick={() => setGuard(g)}
              className={`p-0.5 rounded text-[9px] transition-all ${
                guard === g
                  ? 'bg-yellow-600 text-black font-bold'
                  : 'bg-gray-800 hover:bg-gray-700'
              }`}
            >
              {getGuardName(g)}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default TacticalCombatPanel;
