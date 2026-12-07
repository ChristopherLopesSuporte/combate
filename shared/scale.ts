// Regra central da mesa: 1 quadrado = 50 cm. 1 unidade do motor 3D = 1 metro.
// Fonte única da verdade. Nenhum outro arquivo deve repetir estes números.

export const CELL_SIZE_M = 0.5;          // 1 quadrado = 50 cm
export const CELL_SIZE_CM = 50;
export const CELL_HEIGHT_M = 0.5;        // 1 nível de elevação = 50 cm

// Pessoa de 1,7 m = 3,4 quadrados de altura. Referência para a peça Média.
export const MEDIUM_TOKEN_HEIGHT_M = 1.7;

export const cellToWorld = (c: number) => (c + 0.5) * CELL_SIZE_M; // centro da célula
export const worldToCell = (w: number) => Math.floor(w / CELL_SIZE_M);
export const cellsToMeters = (cells: number) => cells * CELL_SIZE_M;
export const metersToCells = (m: number) => Math.round(m / CELL_SIZE_M);
export const levelToWorld = (level: number) => level * CELL_HEIGHT_M;
