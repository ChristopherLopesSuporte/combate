/**
 * =============================================================================
 * COMBAT HISTORY - HISTÓRICO DE COMBATE (LINHA DO TEMPO)
 * =============================================================================
 *
 * Mostra todo o histórico do combate em uma linha do tempo contínua:
 * - Quem atacou quem
 * - Dano causado
 * - Movimentos realizados
 * - Defesas bem sucedidas
 * - HP antes e depois
 */

import React, { useState } from 'react';
import { useGameStore } from '../store/gameStore';
import { ActionType } from '../systems/PhaseManager';

// =============================================================================
// TIPOS
// =============================================================================

export interface CombatEvent {
  id: string;
  timestamp: number;
  turnNumber: number;
  timeMs: number; // Tempo na linha do tempo do combate
  type: 'attack' | 'defend' | 'move' | 'damage' | 'miss' | 'block' | 'dodge';
  actorId: string;
  actorName: string;
  actorColor: string;
  targetId?: string;
  targetName?: string;
  targetColor?: string;
  damage?: number;
  hpBefore?: number;
  hpAfter?: number;
  description: string;
  isPlayerAction: boolean;
}

// =============================================================================
// STORE DE EVENTOS (singleton simples)
// =============================================================================

class CombatEventStore {
  private events: CombatEvent[] = [];
  private listeners: Set<() => void> = new Set();
  private eventId = 0;

  addEvent(event: Omit<CombatEvent, 'id' | 'timestamp'>) {
    const newEvent: CombatEvent = {
      ...event,
      id: `event_${++this.eventId}`,
      timestamp: Date.now(),
    };
    this.events.push(newEvent);
    this.notifyListeners();
    console.log('[CombatHistory] Evento adicionado:', newEvent);
  }

  getEvents(): CombatEvent[] {
    return [...this.events];
  }

  getEventsByTurn(turnNumber: number): CombatEvent[] {
    return this.events.filter(e => e.turnNumber === turnNumber);
  }

  clear() {
    this.events = [];
    this.eventId = 0;
    this.notifyListeners();
  }

  subscribe(listener: () => void) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notifyListeners() {
    this.listeners.forEach(l => l());
  }
}

export const combatEventStore = new CombatEventStore();

// =============================================================================
// HOOK PARA USAR EVENTOS
// =============================================================================

export function useCombatEvents() {
  const [events, setEvents] = React.useState(combatEventStore.getEvents());

  React.useEffect(() => {
    return combatEventStore.subscribe(() => {
      setEvents(combatEventStore.getEvents());
    });
  }, []);

  return events;
}

// =============================================================================
// ÍCONES E CORES
// =============================================================================

const EVENT_CONFIG: Record<CombatEvent['type'], { icon: string; color: string; bgColor: string }> = {
  attack: { icon: '⚔️', color: 'text-red-400', bgColor: 'bg-red-900/30' },
  defend: { icon: '🛡️', color: 'text-blue-400', bgColor: 'bg-blue-900/30' },
  move: { icon: '🚶', color: 'text-green-400', bgColor: 'bg-green-900/30' },
  damage: { icon: '💥', color: 'text-orange-400', bgColor: 'bg-orange-900/30' },
  miss: { icon: '💨', color: 'text-gray-400', bgColor: 'bg-gray-800/30' },
  block: { icon: '🛡️', color: 'text-cyan-400', bgColor: 'bg-cyan-900/30' },
  dodge: { icon: '💨', color: 'text-yellow-400', bgColor: 'bg-yellow-900/30' },
};

// =============================================================================
// ITEM DO EVENTO
// =============================================================================

interface EventItemProps {
  event: CombatEvent;
  isLast: boolean;
}

const EventItem: React.FC<EventItemProps> = ({ event, isLast }) => {
  const config = EVENT_CONFIG[event.type];

  return (
    <div className="flex items-start gap-3">
      {/* Linha vertical conectora */}
      <div className="flex flex-col items-center">
        <div
          className={`w-8 h-8 rounded-full flex items-center justify-center text-lg ${config.bgColor} border-2`}
          style={{ borderColor: event.actorColor }}
        >
          {config.icon}
        </div>
        {!isLast && <div className="w-0.5 h-8 bg-gray-700" />}
      </div>

      {/* Conteúdo */}
      <div className={`flex-1 pb-4 ${isLast ? '' : 'border-b border-gray-800'}`}>
        {/* Header */}
        <div className="flex items-center justify-between mb-1">
          <div className="flex items-center gap-2">
            <span
              className="font-bold text-sm"
              style={{ color: event.actorColor }}
            >
              {event.actorName}
            </span>
            {event.targetName && (
              <>
                <span className="text-gray-500 text-xs">→</span>
                <span
                  className="font-medium text-sm"
                  style={{ color: event.targetColor }}
                >
                  {event.targetName}
                </span>
              </>
            )}
          </div>
          <span className="text-[10px] text-gray-600 font-mono">
            {event.timeMs}ms
          </span>
        </div>

        {/* Descrição */}
        <p className={`text-sm ${config.color}`}>
          {event.description}
        </p>

        {/* Dano / HP */}
        {event.damage !== undefined && event.damage > 0 && (
          <div className="flex items-center gap-2 mt-1">
            <span className="text-red-500 font-bold text-lg">
              -{event.damage}
            </span>
            {event.hpBefore !== undefined && event.hpAfter !== undefined && (
              <span className="text-xs text-gray-500">
                (HP: {event.hpBefore} → {event.hpAfter})
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

// =============================================================================
// COMPONENTE PRINCIPAL
// =============================================================================

interface CombatHistoryProps {
  isOpen?: boolean;
  onClose?: () => void;
}

export const CombatHistory: React.FC<CombatHistoryProps> = ({
  isOpen = true,
  onClose,
}) => {
  const events = useCombatEvents();
  const currentTurn = useGameStore((state) => state.currentTurn);
  const [filterTurn, setFilterTurn] = useState<number | 'all'>('all');
  const [isMinimized, setIsMinimized] = useState(false);

  // Filtra eventos
  const filteredEvents = filterTurn === 'all'
    ? events
    : events.filter(e => e.turnNumber === filterTurn);

  // Estatísticas
  const stats = React.useMemo(() => {
    const totalDamage = events.reduce((sum, e) => sum + (e.damage || 0), 0);
    const attacks = events.filter(e => e.type === 'attack').length;
    const hits = events.filter(e => e.type === 'damage').length;
    const misses = events.filter(e => e.type === 'miss').length;
    const blocks = events.filter(e => e.type === 'block' || e.type === 'dodge').length;

    return { totalDamage, attacks, hits, misses, blocks };
  }, [events]);

  // Turnos únicos para filtro
  const uniqueTurns = React.useMemo(() => {
    const turns = new Set(events.map(e => e.turnNumber));
    return Array.from(turns).sort((a, b) => a - b);
  }, [events]);

  if (!isOpen) return null;

  return (
    <div className="fixed right-4 top-12 bottom-4 w-80 z-40 pointer-events-auto">
      <div className="h-full bg-gray-900/95 backdrop-blur-sm border border-gray-700 rounded-lg shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-3 py-2 bg-gray-800 border-b border-gray-700">
          <div className="flex items-center gap-2">
            <span className="text-lg">📜</span>
            <h3 className="text-sm font-bold text-white">Histórico de Combate</h3>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setIsMinimized(!isMinimized)}
              className="w-6 h-6 flex items-center justify-center rounded hover:bg-gray-700 text-gray-400 text-xs"
            >
              {isMinimized ? '+' : '-'}
            </button>
            {onClose && (
              <button
                onClick={onClose}
                className="w-6 h-6 flex items-center justify-center rounded hover:bg-red-600 text-gray-400 hover:text-white text-xs"
              >
                ×
              </button>
            )}
          </div>
        </div>

        {!isMinimized && (
          <>
            {/* Estatísticas */}
            <div className="px-3 py-2 bg-gray-800/50 border-b border-gray-700">
              <div className="grid grid-cols-4 gap-2 text-center">
                <div>
                  <div className="text-lg font-bold text-red-400">{stats.totalDamage}</div>
                  <div className="text-[9px] text-gray-500">DANO</div>
                </div>
                <div>
                  <div className="text-lg font-bold text-orange-400">{stats.hits}</div>
                  <div className="text-[9px] text-gray-500">ACERTOS</div>
                </div>
                <div>
                  <div className="text-lg font-bold text-gray-400">{stats.misses}</div>
                  <div className="text-[9px] text-gray-500">ERROS</div>
                </div>
                <div>
                  <div className="text-lg font-bold text-blue-400">{stats.blocks}</div>
                  <div className="text-[9px] text-gray-500">DEFESAS</div>
                </div>
              </div>
            </div>

            {/* Filtro de turno */}
            <div className="px-3 py-2 border-b border-gray-700 flex items-center gap-2">
              <span className="text-xs text-gray-400">Turno:</span>
              <select
                value={filterTurn}
                onChange={(e) => setFilterTurn(e.target.value === 'all' ? 'all' : Number(e.target.value))}
                className="flex-1 bg-gray-800 border border-gray-600 rounded px-2 py-1 text-xs text-white"
              >
                <option value="all">Todos</option>
                {uniqueTurns.map(turn => (
                  <option key={turn} value={turn}>Turno {turn}</option>
                ))}
              </select>
              <button
                onClick={() => combatEventStore.clear()}
                className="px-2 py-1 bg-red-900/50 hover:bg-red-800 text-red-400 rounded text-xs"
              >
                Limpar
              </button>
            </div>

            {/* Lista de eventos */}
            <div className="flex-1 overflow-y-auto p-3">
              {filteredEvents.length === 0 ? (
                <div className="text-center text-gray-500 py-8">
                  <div className="text-3xl mb-2">⚔️</div>
                  <p className="text-sm">Nenhum evento de combate ainda</p>
                  <p className="text-xs mt-1">Execute ações para ver o histórico</p>
                </div>
              ) : (
                <div className="space-y-0">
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
          </>
        )}
      </div>
    </div>
  );
};

export default CombatHistory;
