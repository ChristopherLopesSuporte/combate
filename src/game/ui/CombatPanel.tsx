/**
 * =============================================================================
 * COMBAT PANEL - PAINEL DE COMBATE COM ABAS
 * =============================================================================
 *
 * Painel unificado com abas:
 * - Sistema de Fases (PhaseIndicator + PlanningPanel)
 * - Histórico de Combate (Timeline)
 */

import React, { useState } from 'react';
import { PhaseIndicator, PlannedActionsIndicator } from './PhaseIndicator';
import { useCombatEvents, combatEventStore, type CombatEvent } from './CombatHistory';
import { EVENT_VISUALS, type CombatEventType } from '../config/CombatVisuals';

// =============================================================================
// TIPOS
// =============================================================================

type TabId = 'phases' | 'history';

interface TabConfig {
  id: TabId;
  label: string;
  icon: string;
}

const TABS: TabConfig[] = [
  { id: 'phases', label: 'Fases', icon: '📋' },
  { id: 'history', label: 'Histórico', icon: '📜' },
];

// =============================================================================
// COMPONENTE DE ITEM DO EVENTO
// =============================================================================

interface EventItemProps {
  event: CombatEvent;
  isLast: boolean;
}

const EventItem: React.FC<EventItemProps> = ({ event, isLast }) => {
  const config = EVENT_VISUALS[event.type as CombatEventType];

  return (
    <div className="flex items-start gap-2">
      {/* Ícone */}
      <div
        className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${config.bgColor} border`}
        style={{ borderColor: event.actorColor }}
      >
        {config.icon}
      </div>

      {/* Conteúdo */}
      <div className={`flex-1 pb-2 ${isLast ? '' : 'border-b border-gray-800'}`}>
        {/* Header */}
        <div className="flex items-center gap-1 text-[10px]">
          <span className="font-bold" style={{ color: event.actorColor }}>
            {event.actorName}
          </span>
          {event.targetName && (
            <>
              <span className="text-gray-500">→</span>
              <span style={{ color: event.targetColor }}>
                {event.targetName}
              </span>
            </>
          )}
          <span className="text-gray-600 ml-auto">{event.timeMs}ms</span>
        </div>

        {/* Descrição e Dano */}
        <div className="flex items-center gap-2">
          <span className={`text-[10px] ${config.color}`}>
            {event.description}
          </span>
          {event.damage !== undefined && event.damage > 0 && (
            <span className="text-red-500 font-bold text-xs">
              -{event.damage}
            </span>
          )}
        </div>

        {/* HP */}
        {event.hpBefore !== undefined && event.hpAfter !== undefined && (
          <span className="text-[9px] text-gray-500">
            HP: {event.hpBefore} → {event.hpAfter}
          </span>
        )}
      </div>
    </div>
  );
};

// =============================================================================
// ABA DE HISTÓRICO
// =============================================================================

const HistoryTab: React.FC = () => {
  const events = useCombatEvents();
  const [filterTurn, setFilterTurn] = useState<number | 'all'>('all');

  // Filtra eventos
  const filteredEvents = filterTurn === 'all'
    ? events
    : events.filter(e => e.turnNumber === filterTurn);

  // Estatísticas
  const stats = React.useMemo(() => {
    const totalDamage = events.reduce((sum, e) => sum + (e.damage || 0), 0);
    const attacks = events.filter(e => e.type === 'attack').length;
    const hits = events.filter(e => e.type === 'damage').length;
    const defenses = events.filter(e => e.type === 'block' || e.type === 'dodge' || e.type === 'defend').length;

    return { totalDamage, attacks, hits, defenses };
  }, [events]);

  // Turnos únicos
  const uniqueTurns = React.useMemo(() => {
    const turns = new Set(events.map(e => e.turnNumber));
    return Array.from(turns).sort((a, b) => a - b);
  }, [events]);

  return (
    <div className="flex flex-col h-full">
      {/* Estatísticas compactas */}
      <div className="flex gap-2 p-1 border-b border-gray-700 text-center">
        <div className="flex-1">
          <div className="text-sm font-bold text-red-400">{stats.totalDamage}</div>
          <div className="text-[8px] text-gray-500">DANO</div>
        </div>
        <div className="flex-1">
          <div className="text-sm font-bold text-orange-400">{stats.hits}</div>
          <div className="text-[8px] text-gray-500">HITS</div>
        </div>
        <div className="flex-1">
          <div className="text-sm font-bold text-blue-400">{stats.defenses}</div>
          <div className="text-[8px] text-gray-500">DEF</div>
        </div>
      </div>

      {/* Filtro e limpar */}
      <div className="flex items-center gap-1 p-1 border-b border-gray-700">
        <select
          value={filterTurn}
          onChange={(e) => setFilterTurn(e.target.value === 'all' ? 'all' : Number(e.target.value))}
          className="flex-1 bg-gray-800 border border-gray-600 rounded px-1 py-0.5 text-[10px] text-white"
        >
          <option value="all">Todos</option>
          {uniqueTurns.map(turn => (
            <option key={turn} value={turn}>T{turn}</option>
          ))}
        </select>
        <button
          onClick={() => combatEventStore.clear()}
          className="px-1 py-0.5 bg-red-900/50 hover:bg-red-800 text-red-400 rounded text-[10px]"
        >
          Limpar
        </button>
      </div>

      {/* Lista de eventos */}
      <div className="flex-1 overflow-y-auto p-1">
        {filteredEvents.length === 0 ? (
          <div className="text-center text-gray-500 py-4">
            <div className="text-xl mb-1">⚔️</div>
            <p className="text-[10px]">Nenhum evento</p>
          </div>
        ) : (
          <div className="space-y-1">
            {filteredEvents.slice().reverse().map((event, index) => (
              <EventItem
                key={event.id}
                event={event}
                isLast={index === filteredEvents.length - 1}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

// =============================================================================
// ABA DE FASES
// =============================================================================

const PhasesTab: React.FC = () => {
  return (
    <div className="p-2">
      <div className="flex gap-2">
        <div className="flex-1">
          <PhaseIndicator />
        </div>
        <div className="border-l border-gray-700 pl-2">
          <PlannedActionsIndicator />
        </div>
      </div>
    </div>
  );
};

// =============================================================================
// COMPONENTE PRINCIPAL
// =============================================================================

export const CombatPanel: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabId>('phases');

  return (
    <div className="flex flex-col h-full">
      {/* Abas */}
      <div className="flex border-b border-gray-700">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex-1 flex items-center justify-center gap-1 px-2 py-1 text-[10px] transition-colors ${
              activeTab === tab.id
                ? 'bg-gray-700 text-white border-b-2 border-blue-500'
                : 'bg-gray-800 text-gray-400 hover:bg-gray-750 hover:text-gray-300'
            }`}
          >
            <span>{tab.icon}</span>
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Conteúdo da aba */}
      <div className="flex-1 overflow-hidden">
        {activeTab === 'phases' && <PhasesTab />}
        {activeTab === 'history' && <HistoryTab />}
      </div>
    </div>
  );
};

export default CombatPanel;
