/**
 * =============================================================================
 * GEOMETRY UTILS - UTILITÁRIOS DE GEOMETRIA THREE.JS
 * =============================================================================
 *
 * Funções centralizadas para criação de geometrias Three.js.
 * Evita duplicação de código nos componentes de indicadores.
 */

import * as THREE from 'three';

// =============================================================================
// CONSTANTES
// =============================================================================

/** Número padrão de segmentos para círculos (qualidade) */
export const DEFAULT_CIRCLE_SEGMENTS = 64;

// =============================================================================
// GEOMETRIAS DE CÍRCULO
// =============================================================================

/**
 * Cria uma geometria de círculo preenchido
 *
 * @param radius Raio do círculo
 * @param segments Número de segmentos (padrão: 64)
 * @returns THREE.CircleGeometry
 */
export function createCircleGeometry(
  radius: number,
  segments: number = DEFAULT_CIRCLE_SEGMENTS
): THREE.CircleGeometry {
  return new THREE.CircleGeometry(radius, segments);
}

/**
 * Cria uma geometria de borda de círculo (LineLoop)
 *
 * @param radius Raio do círculo
 * @param segments Número de segmentos (padrão: 64)
 * @returns THREE.BufferGeometry para uso com Line ou LineLoop
 */
export function createCircleBorderGeometry(
  radius: number,
  segments: number = DEFAULT_CIRCLE_SEGMENTS
): THREE.BufferGeometry {
  const points: THREE.Vector3[] = [];

  for (let i = 0; i <= segments; i++) {
    const theta = (i / segments) * Math.PI * 2;
    points.push(
      new THREE.Vector3(
        Math.cos(theta) * radius,
        0,
        Math.sin(theta) * radius
      )
    );
  }

  return new THREE.BufferGeometry().setFromPoints(points);
}

/**
 * Cria um anel (círculo com furo no centro)
 *
 * @param innerRadius Raio interno
 * @param outerRadius Raio externo
 * @param segments Número de segmentos (padrão: 64)
 * @returns THREE.RingGeometry
 */
export function createRingGeometry(
  innerRadius: number,
  outerRadius: number,
  segments: number = DEFAULT_CIRCLE_SEGMENTS
): THREE.RingGeometry {
  return new THREE.RingGeometry(innerRadius, outerRadius, segments);
}

// =============================================================================
// GEOMETRIAS DE LINHA
// =============================================================================

/**
 * Cria uma geometria de linha entre dois pontos
 *
 * @param start Ponto inicial [x, y, z]
 * @param end Ponto final [x, y, z]
 * @returns THREE.BufferGeometry
 */
export function createLineGeometry(
  start: [number, number, number],
  end: [number, number, number]
): THREE.BufferGeometry {
  const points = [
    new THREE.Vector3(start[0], start[1], start[2]),
    new THREE.Vector3(end[0], end[1], end[2]),
  ];
  return new THREE.BufferGeometry().setFromPoints(points);
}

/**
 * Cria uma geometria de seta (linha com ponta)
 *
 * @param start Ponto inicial [x, y, z]
 * @param end Ponto final [x, y, z]
 * @param headLength Comprimento da ponta da seta
 * @param headWidth Largura da ponta da seta
 * @returns Array de geometrias [linha, ponta esquerda, ponta direita]
 */
export function createArrowGeometry(
  start: [number, number, number],
  end: [number, number, number],
  headLength: number = 0.3,
  headWidth: number = 0.15
): THREE.BufferGeometry[] {
  const direction = new THREE.Vector3(
    end[0] - start[0],
    end[1] - start[1],
    end[2] - start[2]
  );
  const length = direction.length();
  direction.normalize();

  // Linha principal
  const lineGeometry = createLineGeometry(start, end);

  // Calcular pontos da ponta da seta
  const arrowBase = new THREE.Vector3(
    end[0] - direction.x * headLength,
    end[1] - direction.y * headLength,
    end[2] - direction.z * headLength
  );

  // Vetor perpendicular (no plano XZ)
  const perpendicular = new THREE.Vector3(-direction.z, 0, direction.x).normalize();

  const leftPoint = new THREE.Vector3(
    arrowBase.x + perpendicular.x * headWidth,
    arrowBase.y,
    arrowBase.z + perpendicular.z * headWidth
  );

  const rightPoint = new THREE.Vector3(
    arrowBase.x - perpendicular.x * headWidth,
    arrowBase.y,
    arrowBase.z - perpendicular.z * headWidth
  );

  // Linhas da ponta
  const leftGeometry = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(end[0], end[1], end[2]),
    leftPoint,
  ]);

  const rightGeometry = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(end[0], end[1], end[2]),
    rightPoint,
  ]);

  return [lineGeometry, leftGeometry, rightGeometry];
}

// =============================================================================
// GEOMETRIAS DE ARCO
// =============================================================================

/**
 * Cria uma geometria de arco (porção de círculo)
 *
 * @param radius Raio do arco
 * @param startAngle Ângulo inicial em radianos
 * @param endAngle Ângulo final em radianos
 * @param segments Número de segmentos
 * @returns THREE.BufferGeometry
 */
export function createArcGeometry(
  radius: number,
  startAngle: number,
  endAngle: number,
  segments: number = 32
): THREE.BufferGeometry {
  const points: THREE.Vector3[] = [];
  const angleRange = endAngle - startAngle;

  for (let i = 0; i <= segments; i++) {
    const theta = startAngle + (i / segments) * angleRange;
    points.push(
      new THREE.Vector3(
        Math.cos(theta) * radius,
        0,
        Math.sin(theta) * radius
      )
    );
  }

  return new THREE.BufferGeometry().setFromPoints(points);
}

// =============================================================================
// UTILITÁRIOS DE DISPOSIÇÃO
// =============================================================================

/**
 * Dispõe uma geometria de forma segura
 * Útil para cleanup em useEffect
 *
 * @param geometry Geometria para dispor
 */
export function disposeGeometry(geometry: THREE.BufferGeometry | null): void {
  if (geometry) {
    geometry.dispose();
  }
}

/**
 * Dispõe múltiplas geometrias
 *
 * @param geometries Array de geometrias
 */
export function disposeGeometries(geometries: (THREE.BufferGeometry | null)[]): void {
  geometries.forEach(disposeGeometry);
}
