/**
 * =============================================================================
 * ATTACK RANGE INDICATOR - INDICADOR DE ALCANCE DE ATAQUE
 * =============================================================================
 *
 * Renderiza um círculo vermelho semi-transparente no chão mostrando o alcance
 * de ataque da entidade selecionada quando em modo de combate.
 */

import React, { useMemo } from 'react';
import * as THREE from 'three';
import type { Entity } from '../types';
import { createCircleGeometry, createCircleBorderGeometry } from '../utils/GeometryUtils';
import { distance2D } from '../utils/MathUtils';

// =============================================================================
// TIPOS
// =============================================================================

interface AttackRangeIndicatorProps {
  /** Entidade selecionada */
  entity: Entity;
  /** Alcance de ataque em metros */
  attackRange?: number;
  /** Cor do círculo (padrão: vermelho) */
  color?: string;
  /** Opacidade do círculo */
  opacity?: number;
  /** Mostrar borda */
  showBorder?: boolean;
}

// =============================================================================
// COMPONENTE PRINCIPAL
// =============================================================================

export const AttackRangeIndicator: React.FC<AttackRangeIndicatorProps> = ({
  entity,
  attackRange = 2.0,
  color = '#ef4444',
  opacity = 0.15,
  showBorder = true,
}) => {
  // Raio efetivo = alcance de ataque + raio da entidade
  const radius = attackRange + entity.radius;
  const position = entity.position;

  // Geometria do círculo preenchido (usa utilitário centralizado)
  const circleGeometry = useMemo(() => createCircleGeometry(radius), [radius]);

  // Geometria da borda do círculo (usa utilitário centralizado)
  const borderGeometry = useMemo(() => createCircleBorderGeometry(radius), [radius]);

  return (
    <group position={[position[0], 0.025, position[2]]}>
      {/* Círculo preenchido */}
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <primitive object={circleGeometry} attach="geometry" />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={opacity}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>

      {/* Borda do círculo */}
      {showBorder && (
        <line geometry={borderGeometry}>
          <lineBasicMaterial
            color={color}
            transparent
            opacity={opacity * 3}
            linewidth={2}
          />
        </line>
      )}
    </group>
  );
};

// =============================================================================
// INDICADOR DE ALCANCE COM ALVO
// =============================================================================

interface AttackRangeWithTargetProps extends AttackRangeIndicatorProps {
  /** Entidade alvo */
  target: Entity | null;
}

export const AttackRangeWithTarget: React.FC<AttackRangeWithTargetProps> = ({
  entity,
  target,
  attackRange = 2.0,
  color = '#ef4444',
  opacity = 0.15,
  showBorder = true,
}) => {
  const radius = attackRange + entity.radius;
  const position = entity.position;

  // Calcula se o alvo está no alcance (usa utilitário centralizado)
  const isTargetInRange = useMemo(() => {
    if (!target) return false;
    const dist = distance2D(entity.position, target.position);
    return dist <= attackRange + entity.radius + target.radius;
  }, [entity, target, attackRange]);

  // Cor muda baseado se alvo está no alcance
  const indicatorColor = useMemo(() => {
    if (!target) return color;
    return isTargetInRange ? '#22c55e' : '#ef4444'; // Verde se no alcance, vermelho se fora
  }, [target, isTargetInRange, color]);

  // Geometria do círculo preenchido (usa utilitário centralizado)
  const circleGeometry = useMemo(() => createCircleGeometry(radius), [radius]);

  // Geometria da borda do círculo (usa utilitário centralizado)
  const borderGeometry = useMemo(() => createCircleBorderGeometry(radius), [radius]);

  // Linha até o alvo
  const lineToTargetGeometry = useMemo(() => {
    if (!target) return null;
    const points = [
      new THREE.Vector3(0, 0.05, 0),
      new THREE.Vector3(
        target.position[0] - position[0],
        0.05,
        target.position[2] - position[2]
      ),
    ];
    return new THREE.BufferGeometry().setFromPoints(points);
  }, [target, position]);

  return (
    <group position={[position[0], 0.025, position[2]]}>
      {/* Círculo preenchido */}
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <primitive object={circleGeometry} attach="geometry" />
        <meshBasicMaterial
          color={indicatorColor}
          transparent
          opacity={opacity}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>

      {/* Borda do círculo */}
      {showBorder && (
        <line geometry={borderGeometry}>
          <lineBasicMaterial
            color={indicatorColor}
            transparent
            opacity={opacity * 3}
          />
        </line>
      )}

      {/* Linha até o alvo */}
      {lineToTargetGeometry && (
        <line geometry={lineToTargetGeometry}>
          <lineBasicMaterial
            color={indicatorColor}
            transparent
            opacity={0.6}
          />
        </line>
      )}
    </group>
  );
};

export default AttackRangeIndicator;
