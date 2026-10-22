import React from 'react';
import type { Arma } from '../../tipos';

/**
 * A arma desenhada A PARTIR DA FICHA, nao de um modelo pronto.
 *
 * Comprimento sai do alcance maximo, formato sai da familia, empunhadura sai do
 * numero de maos. Cadastrar uma arma nova em `config/armas.ts` ja' a faz
 * aparecer na mao do personagem, sem passar por aqui.
 *
 * A arma aponta para +Z (a frente do personagem) e nasce na mao: a origem do
 * grupo e' o punho.
 */

interface Props {
  arma: Arma;
  /** Giro extra vindo da pose (corte lateral, ponta para cima). */
  rotacao?: [number, number, number];
}

/** Comprimento fisico em unidades de mundo (1 unidade = 1 quadrado = 50cm). */
export function comprimentoDaArma(arma: Arma): number {
  // O alcance e' braco + arma; a arma sozinha fica em torno de 3/4 disso.
  return Math.max(0.5, arma.alcanceMax * 0.75);
}

export const Arma3D: React.FC<Props> = ({ arma, rotacao = [0, 0, 0] }) => {
  const comprimento = comprimentoDaArma(arma);
  const metalico = { color: '#cbd5e1', metalness: 0.7, roughness: 0.35 };
  const madeira = { color: '#8b5e34', metalness: 0.05, roughness: 0.9 };

  if (arma.familia === 'haste') {
    const haste = comprimento * 0.85;
    const ponta = comprimento * 0.15;
    return (
      <group rotation={rotacao}>
        {/* Cabo: a mao segura mais para tras, entao a haste avanca em +Z */}
        <mesh position={[0, 0, haste / 2 - comprimento * 0.25]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.035, 0.035, haste, 8]} />
          <meshStandardMaterial {...madeira} />
        </mesh>
        {/* Ponta de metal */}
        <mesh
          position={[0, 0, haste - comprimento * 0.25 + ponta / 2]}
          rotation={[Math.PI / 2, 0, 0]}
        >
          <coneGeometry args={[0.07, ponta, 8]} />
          <meshStandardMaterial {...metalico} />
        </mesh>
      </group>
    );
  }

  // Espadas e adagas: cabo curto, guarda e lamina.
  const lamina = comprimento * 0.82;
  const cabo = comprimento * 0.18;

  return (
    <group rotation={rotacao}>
      <mesh position={[0, 0, -cabo / 2]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.04, 0.045, cabo, 8]} />
        <meshStandardMaterial {...madeira} />
      </mesh>
      {/* Guarda (a adaga tem uma bem menor) */}
      <mesh position={[0, 0, 0]}>
        <boxGeometry args={[arma.familia === 'adaga' ? 0.18 : 0.34, 0.05, 0.06]} />
        <meshStandardMaterial {...metalico} />
      </mesh>
      <mesh position={[0, 0, lamina / 2]} rotation={[Math.PI / 2, 0, 0]}>
        <boxGeometry args={[0.09, lamina, 0.025]} />
        <meshStandardMaterial {...metalico} />
      </mesh>
      {/* Ponta */}
      <mesh position={[0, 0, lamina]} rotation={[Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.045, comprimento * 0.12, 6]} />
        <meshStandardMaterial {...metalico} />
      </mesh>
    </group>
  );
};

export default Arma3D;
