import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  CELL_SIZE_CM,
  CELL_SIZE_M,
  MEDIUM_TOKEN_HEIGHT_M,
  cellToWorld,
  cellsToMeters,
  metersToCells,
  worldToCell,
} from '../shared/scale.ts';
import {
  anchorForPoint,
  distanceCells,
  footprintMeters,
  mapSizeMeters,
  rulerLabel,
  tokenBounds,
  tokenCenter,
  type Cell,
} from '../shared/grid.ts';

const celula = (cx: number, cz: number): Cell => ({ cx, cz, level: 0 });
const MAPA = { widthCells: 40, heightCells: 30 };

test('1 quadrado = 50 cm', () => {
  assert.equal(CELL_SIZE_M, 0.5);
  assert.equal(CELL_SIZE_CM, 50);
  assert.equal(CELL_SIZE_M * 100, CELL_SIZE_CM);
});

test('centro das células', () => {
  assert.equal(cellToWorld(0), 0.25);
  assert.equal(cellToWorld(1), 0.75);
});

test('conversões entre células e metros', () => {
  assert.equal(cellsToMeters(12), 6);
  assert.equal(metersToCells(6), 12);
  assert.equal(metersToCells(3), 6);
  assert.equal(worldToCell(0.25), 0);
  assert.equal(worldToCell(0.75), 1);
  assert.equal(worldToCell(cellToWorld(17)), 17);
});

test('pessoa de 1,7 m tem 3,4 quadrados de altura', () => {
  assert.equal(MEDIUM_TOKEN_HEIGHT_M / CELL_SIZE_M, 3.4);
});

test('peça Média ocupa exatamente 0,5 × 0,5 m', () => {
  const b = tokenBounds(celula(4, 7), 1);
  assert.equal(footprintMeters(1), 0.5);
  assert.equal(b.maxX - b.minX, 0.5);
  assert.equal(b.maxZ - b.minZ, 0.5);
  const c = tokenCenter(celula(4, 7), 1);
  assert.equal(c.x, cellToWorld(4));
  assert.equal(c.z, cellToWorld(7));
});

test('peça Grande ocupa 1,0 × 1,0 m alinhada à grade', () => {
  const b = tokenBounds(celula(3, 5), 2);
  assert.equal(b.maxX - b.minX, 1);
  assert.equal(b.maxZ - b.minZ, 1);
  for (const borda of [b.minX, b.maxX, b.minZ, b.maxZ]) {
    assert.equal(borda % CELL_SIZE_M, 0, `borda ${borda} fora da linha da grade`);
  }
});

test('Enorme e Colossal', () => {
  assert.equal(footprintMeters(3), 1.5);
  assert.equal(footprintMeters(4), 2);
});

test('régua entre (0,0) e (12,0) mostra 6 m e 12 quadrados', () => {
  assert.equal(distanceCells(celula(0, 0), celula(12, 0), 'chebyshev'), 12);
  assert.equal(rulerLabel(celula(0, 0), celula(12, 0), 'chebyshev'), '6 m / 12 quadrados');
  assert.equal(rulerLabel(celula(0, 0), celula(1, 0), 'chebyshev'), '0,5 m / 1 quadrado');
});

test('mapa de 40 × 30 quadrados mede 20 × 15 m', () => {
  assert.deepEqual(mapSizeMeters(MAPA), { width: 20, height: 15 });
});

test('diagonal pela regra do mestre', () => {
  const a = celula(0, 0);
  const b = celula(4, 4);
  assert.equal(distanceCells(a, b, 'chebyshev'), 4);
  assert.equal(distanceCells(a, b, 'alternating'), 6); // 1 + 2 + 1 + 2
  assert.equal(distanceCells(a, b, 'euclidean'), 6); // 5,66 arredondado
  assert.equal(distanceCells(a, celula(3, 3), 'alternating'), 4); // 1 + 2 + 1
  assert.equal(distanceCells(a, celula(5, 2), 'alternating'), 6); // 3 retos + 1 + 2
  assert.equal(distanceCells(a, celula(3, 4), 'euclidean'), 5);
});

test('arrastar encaixa a peça na grade e dentro do mapa', () => {
  assert.deepEqual(anchorForPoint(cellToWorld(4), cellToWorld(7), 1, MAPA), celula(4, 7));
  assert.deepEqual(anchorForPoint(2.2, 3.4, 1, MAPA), celula(4, 6));
  // Grande centrada no cruzamento das linhas (2 m, 3 m)
  assert.deepEqual(anchorForPoint(2, 3, 2, MAPA), celula(3, 5));
  // Fora do mapa fica na borda
  assert.deepEqual(anchorForPoint(-5, 99, 1, MAPA), celula(0, 29));
  assert.deepEqual(anchorForPoint(99, -5, 2, MAPA), celula(38, 0));
});
