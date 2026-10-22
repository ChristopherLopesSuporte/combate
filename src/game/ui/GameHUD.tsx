/**
 * =============================================================================
 * GAME HUD - INTERFACE PRINCIPAL DO JOGO
 * =============================================================================
 *
 * HUD completo do jogo com todos os elementos de interface:
 * - Barra superior (menu, turno, fase)
 * - Painéis laterais (grid, spawn, debug, stats)
 * - Barra inferior (log, ações)
 */

import React, { useState, useCallback } from 'react';
import { useGameStore, selectSelectedEntity } from '../store/gameStore';

// Componentes
import { SaveLoadMenu } from './SaveLoadMenu';
import { SettingsMenu } from './SettingsMenu';
import { StatsEditor } from './StatsEditor';
import { TacticalCombatPanel } from './TacticalCombatPanel';
import { DraggablePanel } from './DraggablePanel';

// =============================================================================
// TIPOS
// =============================================================================

interface GameHUDProps {
  onResetCamera?: () => void;
}

// =============================================================================
// COMPONENTES AUXILIARES
// =============================================================================

interface IconButtonProps {
  icon: string;
  label: string;
  onClick: () => void;
  active?: boolean;
  badge?: string | number;
}

const IconButton: React.FC<IconButtonProps> = ({
  icon,
  label,
  onClick,
  active = false,
  badge,
}) => (
  <button
    onClick={onClick}
    className={`relative flex items-center gap-1 px-2 py-1 rounded transition-colors text-xs ${
      active
        ? 'bg-blue-600 text-white'
        : 'bg-gray-800 hover:bg-gray-700 text-gray-300'
    }`}
    title={label}
  >
    <span className="text-sm">{icon}</span>
    <span className="hidden sm:inline">{label}</span>
    {badge && (
      <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white text-[10px] rounded-full flex items-center justify-center">
        {badge}
      </span>
    )}
  </button>
);

// =============================================================================
// COMPONENTE PRINCIPAL
// =============================================================================

export const GameHUD: React.FC<GameHUDProps> = ({ onResetCamera }) => {
  // Estados de modais
  const [showSaveLoad, setShowSaveLoad] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showStatsEditor, setShowStatsEditor] = useState(false);

  // Estado do store
  const selectedEntity = useGameStore(selectSelectedEntity);
  const currentTurn = useGameStore((state) => state.currentTurn);
  const combatMode = useGameStore((state) => state.combatMode);
  const showDebug = useGameStore((state) => state.showDebug);
  const toggleDebug = useGameStore((state) => state.toggleDebug);
  const toggleCombatMode = useGameStore((state) => state.toggleCombatMode);

  // Handler para abrir editor de stats
  const handleEditStats = useCallback(() => {
    if (selectedEntity) {
      setShowStatsEditor(true);
    }
  }, [selectedEntity]);

  return (
    <>
      {/* ================================================================== */}
      {/* BARRA SUPERIOR FIXA - MENU E TURNO */}
      {/* ================================================================== */}
      <div className="fixed top-0 left-0 right-0 h-8 px-2 flex items-center justify-between pointer-events-none z-50 bg-gray-900/80">
        {/* Esquerda - Botões de Menu */}
        <div className="flex gap-1 pointer-events-auto">
          <IconButton icon="☰" label="Menu" onClick={() => setShowSaveLoad(true)} />
          <IconButton icon="⚙" label="Cfg" onClick={() => setShowSettings(true)} />
        </div>

        {/* Centro - Turno */}
        <div className="flex items-center gap-2 pointer-events-auto">
          <span className="text-[10px] text-gray-400">Turno</span>
          <span className="text-lg font-bold text-yellow-400">{currentTurn}</span>
        </div>

        {/* Direita - Controles */}
        <div className="flex gap-1 pointer-events-auto">
          <IconButton
            icon={combatMode ? '⚔' : '🚶'}
            label={combatMode ? 'Atk' : 'Mov'}
            onClick={toggleCombatMode}
            active={combatMode}
          />
          <IconButton icon="🔧" label="Dbg" onClick={toggleDebug} active={showDebug} />
        </div>
      </div>

      {/* ================================================================== */}
      {/* PAINEL - STATUS E AÇÕES TÁTICAS (UNIFICADO) */}
      {/* ================================================================== */}
      {selectedEntity && (
        <DraggablePanel
          id="tactical-panel"
          title={selectedEntity.name}
          defaultPosition={{ x: 8, y: 140 }}
          defaultSize={{ width: 220, height: 400 }}
          minSize={{ width: 200, height: 300 }}
          zIndex={31}
        >
          <TacticalCombatPanel onEditStats={handleEditStats} />
        </DraggablePanel>
      )}



      {/* ================================================================== */}
      {/* MODAIS */}
      {/* ================================================================== */}
      <SaveLoadMenu isOpen={showSaveLoad} onClose={() => setShowSaveLoad(false)} />
      <SettingsMenu
        isOpen={showSettings}
        onClose={() => setShowSettings(false)}
        onResetCamera={onResetCamera}
      />
      <StatsEditor
        isOpen={showStatsEditor}
        onClose={() => setShowStatsEditor(false)}
      />
    </>
  );
};

export default GameHUD;
