import { CELL_SIZE_M, cellsToMeters, levelToWorld } from './scale.ts';

// Posições sempre em células inteiras. Metros só no cliente, para desenhar.
export type Cell = { cx: number; cz: number; level: number };

// Lado da peça em quadrados: 1 Médio, 2 Grande, 3 Enorme, 4 Colossal.
export type Footprint = 1 | 2 | 3 | 4;

export type DiagonalRule = 'chebyshev' | 'alternating' | 'euclidean';

export interface MapSize {
  widthCells: number;
  heightCells: number;
}

export const mapSizeMeters = (map: MapSize) => ({
  width: cellsToMeters(map.widthCells),
  height: cellsToMeters(map.heightCells),
});

export const footprintMeters = (footprint: Footprint) => cellsToMeters(footprint);

// A célula da peça é o canto de menor x e menor z. A peça cobre footprint × footprint células.
export const tokenBounds = (cell: Cell, footprint: Footprint) => ({
  minX: cellsToMeters(cell.cx),
  maxX: cellsToMeters(cell.cx + footprint),
  minZ: cellsToMeters(cell.cz),
  maxZ: cellsToMeters(cell.cz + footprint),
});

export const tokenCenter = (cell: Cell, footprint: Footprint) => ({
  x: cellsToMeters(cell.cx + footprint / 2),
  y: levelToWorld(cell.level),
  z: cellsToMeters(cell.cz + footprint / 2),
});

// Célula de canto para a peça ficar centrada no ponto (em metros) e dentro do mapa.
export const anchorForPoint = (
  x: number,
  z: number,
  footprint: Footprint,
  map: MapSize,
  level = 0,
): Cell => {
  const clamp = (v: number, max: number) => Math.min(Math.max(v, 0), max);
  return {
    cx: clamp(Math.round(x / CELL_SIZE_M - footprint / 2), map.widthCells - footprint),
    cz: clamp(Math.round(z / CELL_SIZE_M - footprint / 2), map.heightCells - footprint),
    level,
  };
};

// Distância em quadrados entre duas células, pela regra de diagonal do mestre.
export const distanceCells = (a: Cell, b: Cell, rule: DiagonalRule) => {
  const dx = Math.abs(b.cx - a.cx);
  const dz = Math.abs(b.cz - a.cz);
  const diagonais = Math.min(dx, dz);
  const retos = Math.max(dx, dz) - diagonais;
  switch (rule) {
    case 'chebyshev':
      return retos + diagonais;
    case 'alternating':
      return retos + diagonais + Math.floor(diagonais / 2);
    case 'euclidean':
      return Math.round(Math.hypot(dx, dz));
  }
};

export const formatMeters = (m: number) => `${String(m).replace('.', ',')} m`;

export const rulerLabel = (a: Cell, b: Cell, rule: DiagonalRule) => {
  const quadrados = distanceCells(a, b, rule);
  const nome = quadrados === 1 ? 'quadrado' : 'quadrados';
  return `${formatMeters(cellsToMeters(quadrados))} / ${quadrados} ${nome}`;
};
