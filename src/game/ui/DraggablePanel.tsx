/**
 * =============================================================================
 * DRAGGABLE PANEL - PAINEL ARRASTÁVEL E REDIMENSIONÁVEL
 * =============================================================================
 *
 * Componente wrapper que permite:
 * - Arrastar painéis pela barra de título
 * - Redimensionar pelos cantos/bordas
 * - Minimizar/maximizar
 * - Salvar posição em localStorage
 */

import React, { useState, useCallback, useRef, useEffect } from 'react';

// =============================================================================
// TIPOS
// =============================================================================

interface Position {
  x: number;
  y: number;
}

interface Size {
  width: number;
  height: number;
}

interface DraggablePanelProps {
  /** ID único para salvar posição */
  id: string;
  /** Título do painel */
  title: string;
  /** Posição inicial */
  defaultPosition?: Position;
  /** Tamanho inicial */
  defaultSize?: Size;
  /** Tamanho mínimo */
  minSize?: Size;
  /** Se pode redimensionar */
  resizable?: boolean;
  /** Se pode minimizar */
  minimizable?: boolean;
  /** Conteúdo do painel */
  children: React.ReactNode;
  /** Callback ao fechar */
  onClose?: () => void;
  /** Z-index base */
  zIndex?: number;
}

// =============================================================================
// HELPERS
// =============================================================================

function loadPanelState(id: string): { position?: Position; size?: Size; minimized?: boolean } {
  try {
    const saved = localStorage.getItem(`panel_${id}`);
    return saved ? JSON.parse(saved) : {};
  } catch {
    return {};
  }
}

function savePanelState(id: string, state: { position: Position; size: Size; minimized: boolean }) {
  try {
    localStorage.setItem(`panel_${id}`, JSON.stringify(state));
  } catch {
    // Ignore storage errors
  }
}

// =============================================================================
// COMPONENTE PRINCIPAL
// =============================================================================

export const DraggablePanel: React.FC<DraggablePanelProps> = ({
  id,
  title,
  defaultPosition = { x: 100, y: 100 },
  defaultSize = { width: 300, height: 200 },
  minSize = { width: 150, height: 100 },
  resizable = true,
  minimizable = true,
  children,
  onClose,
  zIndex = 50,
}) => {
  // Carregar estado salvo
  const savedState = loadPanelState(id);

  // Valida posição salva - garante que fique visível na tela
  const validatePosition = (pos: Position): Position => {
    const maxX = typeof window !== 'undefined' ? window.innerWidth - 50 : 1000;
    const maxY = typeof window !== 'undefined' ? window.innerHeight - 50 : 800;
    return {
      x: Math.max(0, Math.min(maxX, pos.x)),
      y: Math.max(0, Math.min(maxY, pos.y)),
    };
  };

  // Estados
  const [position, setPosition] = useState<Position>(
    validatePosition(savedState.position || defaultPosition)
  );
  const [size, setSize] = useState<Size>(savedState.size || defaultSize);
  const [minimized, setMinimized] = useState(savedState.minimized || false);
  const [isDragging, setIsDragging] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [resizeDir, setResizeDir] = useState<string | null>(null);
  const [currentZIndex, setCurrentZIndex] = useState(zIndex);

  const panelRef = useRef<HTMLDivElement>(null);
  const startPos = useRef({ x: 0, y: 0 });
  const startSize = useRef({ width: 0, height: 0 });

  // Salvar estado quando muda
  useEffect(() => {
    savePanelState(id, { position, size, minimized });
  }, [id, position, size, minimized]);

  // Handler para iniciar drag
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (e.target !== e.currentTarget) return;
    e.preventDefault();
    setIsDragging(true);
    setDragOffset({
      x: e.clientX - position.x,
      y: e.clientY - position.y,
    });
    setCurrentZIndex(100); // Trazer para frente
  }, [position]);

  // Handler para iniciar resize
  const handleResizeStart = useCallback((e: React.MouseEvent, direction: string) => {
    e.preventDefault();
    e.stopPropagation();
    setIsResizing(true);
    setResizeDir(direction);
    startPos.current = { x: e.clientX, y: e.clientY };
    startSize.current = { ...size };
    setCurrentZIndex(100);
  }, [size]);

  // Efeito para mouse move/up global
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (isDragging) {
        const newX = Math.max(0, Math.min(window.innerWidth - 100, e.clientX - dragOffset.x));
        const newY = Math.max(0, Math.min(window.innerHeight - 50, e.clientY - dragOffset.y));
        setPosition({ x: newX, y: newY });
      }

      if (isResizing && resizeDir) {
        const deltaX = e.clientX - startPos.current.x;
        const deltaY = e.clientY - startPos.current.y;

        let newWidth = startSize.current.width;
        let newHeight = startSize.current.height;
        let newX = position.x;
        let newY = position.y;

        if (resizeDir.includes('e')) {
          newWidth = Math.max(minSize.width, startSize.current.width + deltaX);
        }
        if (resizeDir.includes('w')) {
          const maxDelta = startSize.current.width - minSize.width;
          const actualDelta = Math.min(deltaX, maxDelta);
          newWidth = startSize.current.width - actualDelta;
          newX = position.x + (startSize.current.width - newWidth);
        }
        if (resizeDir.includes('s')) {
          newHeight = Math.max(minSize.height, startSize.current.height + deltaY);
        }
        if (resizeDir.includes('n')) {
          const maxDelta = startSize.current.height - minSize.height;
          const actualDelta = Math.min(deltaY, maxDelta);
          newHeight = startSize.current.height - actualDelta;
          newY = position.y + (startSize.current.height - newHeight);
        }

        setSize({ width: newWidth, height: newHeight });
        if (resizeDir.includes('w') || resizeDir.includes('n')) {
          setPosition({ x: newX, y: newY });
        }
      }
    };

    const handleMouseUp = () => {
      setIsDragging(false);
      setIsResizing(false);
      setResizeDir(null);
      setCurrentZIndex(zIndex);
    };

    if (isDragging || isResizing) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, isResizing, dragOffset, resizeDir, position, minSize, zIndex]);

  // Toggle minimizar
  const toggleMinimize = useCallback(() => {
    setMinimized((prev) => !prev);
  }, []);

  return (
    <div
      ref={panelRef}
      className="fixed pointer-events-auto"
      style={{
        left: position.x,
        top: position.y,
        width: minimized ? 'auto' : size.width,
        height: minimized ? 'auto' : size.height,
        zIndex: currentZIndex,
      }}
    >
      <div className="bg-gray-900/95 rounded overflow-hidden shadow-xl border border-gray-700 h-full flex flex-col">
        {/* Header - Área de arraste */}
        <div
          className={`flex items-center justify-between px-2 py-1 bg-gray-800 cursor-move select-none ${
            isDragging ? 'bg-gray-700' : ''
          }`}
          onMouseDown={handleMouseDown}
        >
          <span className="text-[11px] font-medium text-gray-300 truncate">{title}</span>
          <div className="flex gap-0.5">
            {minimizable && (
              <button
                onClick={toggleMinimize}
                className="w-4 h-4 flex items-center justify-center rounded hover:bg-gray-600 text-gray-400 hover:text-white text-xs"
              >
                {minimized ? '+' : '-'}
              </button>
            )}
            {onClose && (
              <button
                onClick={onClose}
                className="w-4 h-4 flex items-center justify-center rounded hover:bg-red-600 text-gray-400 hover:text-white text-xs"
              >
                x
              </button>
            )}
          </div>
        </div>

        {/* Conteúdo */}
        {!minimized && (
          <div className="flex-1 overflow-auto text-white">
            {children}
          </div>
        )}

        {/* Handles de redimensionamento */}
        {resizable && !minimized && (
          <>
            {/* Bordas */}
            <div
              className="absolute top-0 left-0 right-0 h-1 cursor-n-resize"
              onMouseDown={(e) => handleResizeStart(e, 'n')}
            />
            <div
              className="absolute bottom-0 left-0 right-0 h-1 cursor-s-resize"
              onMouseDown={(e) => handleResizeStart(e, 's')}
            />
            <div
              className="absolute top-0 bottom-0 left-0 w-1 cursor-w-resize"
              onMouseDown={(e) => handleResizeStart(e, 'w')}
            />
            <div
              className="absolute top-0 bottom-0 right-0 w-1 cursor-e-resize"
              onMouseDown={(e) => handleResizeStart(e, 'e')}
            />

            {/* Cantos */}
            <div
              className="absolute top-0 left-0 w-3 h-3 cursor-nw-resize"
              onMouseDown={(e) => handleResizeStart(e, 'nw')}
            />
            <div
              className="absolute top-0 right-0 w-3 h-3 cursor-ne-resize"
              onMouseDown={(e) => handleResizeStart(e, 'ne')}
            />
            <div
              className="absolute bottom-0 left-0 w-3 h-3 cursor-sw-resize"
              onMouseDown={(e) => handleResizeStart(e, 'sw')}
            />
            <div
              className="absolute bottom-0 right-0 w-3 h-3 cursor-se-resize"
              onMouseDown={(e) => handleResizeStart(e, 'se')}
            />
          </>
        )}
      </div>
    </div>
  );
};

export default DraggablePanel;
