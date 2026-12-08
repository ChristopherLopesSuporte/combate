import React, { createContext, useContext } from 'react';
import * as THREE from 'three';
import { GUARDA, type Pose, type Vec3 } from './pose';

/**
 * Esqueleto montado com geometria, sem arquivo de modelo. Cada junta e' um
 * `group` e a pose so' mexe em rotacao.
 *
 * Escala: 1 unidade = 50cm. Um adulto de 1,70m tem 3,40 unidades, a soma exata
 * de quadril + torso + pescoco + raio da cabeca: 1,77 + 1,28 + 0,12 + 0,23.
 */

// Proporcoes de antropometria: quadril a 52% da altura, ombro a 1,40m do chao,
// cabeca de 23cm. Coxa + canela param 4cm antes do chao, a altura do pe'.
const M = {
  quadrilY: 1.77,
  torso: 1.28,
  pescoco: 0.12,
  cabeca: 0.23,
  ombroY: 1.03,
  ombroX: 0.38,
  braco: 0.63,
  antebraco: 0.55,
  coxa: 0.85,
  canela: 0.84,
  quadrilX: 0.18
};

// Opacidade de todas as partes (1 = solido). Usada para o "visto aqui" da arena.
const Opacidade = createContext(1);

const Material: React.FC<{ cor: string; roughness?: number }> = ({ cor, roughness }) => {
  const o = useContext(Opacidade);
  return <meshStandardMaterial color={cor} roughness={roughness} transparent={o < 1} opacity={o} />;
};

const PELE = '#d9c3a5';
const CALCA = '#374151';
const SAPATO = '#1f2937';

/** Segmento do corpo: a geometria pendura para baixo a partir da junta. */
const Segmento: React.FC<{
  comprimento: number;
  raio: number;
  cor: string;
  children?: React.ReactNode;
}> = ({ comprimento, raio, cor, children }) => (
  <>
    <mesh position={[0, -comprimento / 2, 0]} castShadow>
      <capsuleGeometry args={[raio, comprimento * 0.7, 4, 8]} />
      <Material cor={cor} roughness={0.8} />
    </mesh>
    <group position={[0, -comprimento, 0]}>{children}</group>
  </>
);

const Pe: React.FC = () => (
  <mesh position={[0, -0.03, 0.09]} castShadow>
    <boxGeometry args={[0.18, 0.1, 0.34]} />
    <Material cor={SAPATO} />
  </mesh>
);

// ---------------------------------------------------------------------------
// Braco que alcanca um ponto: ombro + cotovelo (duas juntas), cotovelo para baixo e para fora.
// ---------------------------------------------------------------------------

const PARA_BAIXO = new THREE.Vector3(0, -1, 0);

/** Pose com o braco apontando para `alvo` (unidades do boneco, a partir dos pes). */
export const alcancar = (pose: Pose, lado: 'Dir' | 'Esq', alvo: Vec3): Pose => {
  const s = lado === 'Dir' ? -1 : 1;
  // Para o referencial do tronco.
  const qTronco = new THREE.Quaternion().setFromEuler(new THREE.Euler(...pose.torso));
  const t = new THREE.Vector3(alvo[0], alvo[1] - pose.quadril, alvo[2]).applyQuaternion(qTronco.clone().invert());
  const ombro = new THREE.Vector3(s * M.ombroX, M.ombroY, 0);
  const a = M.braco;
  const b = M.antebraco;
  const ate = t.clone().sub(ombro);
  const d = Math.min(Math.max(ate.length(), Math.abs(a - b) + 0.01), a + b - 0.001);
  const eixo = ate.lengthSq() > 1e-9 ? ate.clone().normalize() : new THREE.Vector3(0, 0, 1);
  // Lado para onde o cotovelo dobra.
  const polo = new THREE.Vector3(s * 0.5, -1, -0.3);
  const perp = polo.sub(eixo.clone().multiplyScalar(polo.dot(eixo))).normalize();
  const alfa = Math.acos(Math.min(1, Math.max(-1, (a * a + d * d - b * b) / (2 * a * d))));
  const cotovelo = ombro.clone().add(eixo.clone().multiplyScalar(a * Math.cos(alfa)).add(perp.clone().multiplyScalar(a * Math.sin(alfa))));
  const mao = ombro.clone().add(eixo.clone().multiplyScalar(d));
  const qOmbro = new THREE.Quaternion().setFromUnitVectors(PARA_BAIXO, cotovelo.clone().sub(ombro).normalize());
  const ante = mao.clone().sub(cotovelo).normalize().applyQuaternion(qOmbro.clone().invert());
  const qCotovelo = new THREE.Quaternion().setFromUnitVectors(PARA_BAIXO, ante);
  const euler = (q: THREE.Quaternion): Vec3 => {
    const e = new THREE.Euler().setFromQuaternion(q);
    return [e.x, e.y, e.z];
  };
  return { ...pose, [`ombro${lado}`]: euler(qOmbro), [`cotovelo${lado}`]: euler(qCotovelo) };
};

export type ParteBoneco = 'cabeca' | 'tronco' | 'bracoDir' | 'bracoEsq' | 'pernaDir' | 'pernaEsq';

interface Props {
  cor?: string;
  pose?: Pose;
  opacidade?: number;
  /** Pontos que as maos alcancam (unidades do boneco, a partir dos pes). */
  maoDir?: Vec3;
  maoEsq?: Vec3;
  /** Giro do tronco em radianos (positivo = para a esquerda dele). */
  giro?: number;
  /** Cor por parte (ferida). */
  marcas?: Partial<Record<ParteBoneco, string>>;
}

export const Humanoide: React.FC<Props> = ({ cor = '#2563eb', pose: pose0 = GUARDA, opacidade = 1, maoDir, maoEsq, giro = 0, marcas = {} }) => {
  let pose: Pose = giro ? { ...pose0, torso: [pose0.torso[0], pose0.torso[1] + giro, pose0.torso[2]] } : pose0;
  if (maoDir) pose = alcancar(pose, 'Dir', maoDir);
  if (maoEsq) pose = alcancar(pose, 'Esq', maoEsq);
  return (
  <Opacidade.Provider value={opacidade}>
  <group position={[0, pose.quadril, 0]}>
    {/* Tronco */}
    <group rotation={pose.torso}>
      <mesh position={[0, M.torso / 2, 0]} castShadow>
        <capsuleGeometry args={[0.22, M.torso * 0.6, 4, 10]} />
        <Material cor={marcas.tronco ?? cor} roughness={0.75} />
      </mesh>

      {/* Cabeca, com um risco na frente para ver para onde ele olha */}
      <group rotation={pose.cabeca} position={[0, M.torso + M.pescoco, 0]}>
        <mesh castShadow>
          <sphereGeometry args={[M.cabeca, 14, 12]} />
          <Material cor={marcas.cabeca ?? PELE} roughness={0.9} />
        </mesh>
        <mesh position={[0, 0.02, M.cabeca * 0.85]}>
          <boxGeometry args={[0.16, 0.04, 0.04]} />
          <Material cor={SAPATO} />
        </mesh>
      </group>

      {/* Braco direito */}
      <group rotation={pose.ombroDir} position={[-M.ombroX, M.ombroY, 0]}>
        <Segmento comprimento={M.braco} raio={0.085} cor={marcas.bracoDir ?? cor}>
          <group rotation={pose.cotoveloDir}>
            <Segmento comprimento={M.antebraco} raio={0.075} cor={marcas.bracoDir ?? PELE} />
          </group>
        </Segmento>
      </group>

      {/* Braco esquerdo */}
      <group rotation={pose.ombroEsq} position={[M.ombroX, M.ombroY, 0]}>
        <Segmento comprimento={M.braco} raio={0.085} cor={marcas.bracoEsq ?? cor}>
          <group rotation={pose.cotoveloEsq}>
            <Segmento comprimento={M.antebraco} raio={0.075} cor={marcas.bracoEsq ?? PELE} />
          </group>
        </Segmento>
      </group>
    </group>

    {/* Pernas */}
    <group rotation={pose.coxaDir} position={[-M.quadrilX, 0, 0]}>
      <Segmento comprimento={M.coxa} raio={0.1} cor={marcas.pernaDir ?? CALCA}>
        <group rotation={pose.joelhoDir}>
          <Segmento comprimento={M.canela} raio={0.085} cor={marcas.pernaDir ?? CALCA}>
            <Pe />
          </Segmento>
        </group>
      </Segmento>
    </group>

    <group rotation={pose.coxaEsq} position={[M.quadrilX, 0, 0]}>
      <Segmento comprimento={M.coxa} raio={0.1} cor={marcas.pernaEsq ?? CALCA}>
        <group rotation={pose.joelhoEsq}>
          <Segmento comprimento={M.canela} raio={0.085} cor={marcas.pernaEsq ?? CALCA}>
            <Pe />
          </Segmento>
        </group>
      </Segmento>
    </group>
  </group>
  </Opacidade.Provider>
  );
};

export default Humanoide;
