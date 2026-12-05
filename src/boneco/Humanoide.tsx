import React from 'react';
import { GUARDA, type Pose } from './pose';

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
      <meshStandardMaterial color={cor} roughness={0.8} />
    </mesh>
    <group position={[0, -comprimento, 0]}>{children}</group>
  </>
);

const Pe: React.FC = () => (
  <mesh position={[0, -0.03, 0.09]} castShadow>
    <boxGeometry args={[0.18, 0.1, 0.34]} />
    <meshStandardMaterial color={SAPATO} />
  </mesh>
);

interface Props {
  cor?: string;
  pose?: Pose;
}

export const Humanoide: React.FC<Props> = ({ cor = '#2563eb', pose = GUARDA }) => (
  <group position={[0, pose.quadril, 0]}>
    {/* Tronco */}
    <group rotation={pose.torso}>
      <mesh position={[0, M.torso / 2, 0]} castShadow>
        <capsuleGeometry args={[0.22, M.torso * 0.6, 4, 10]} />
        <meshStandardMaterial color={cor} roughness={0.75} />
      </mesh>

      {/* Cabeca, com um risco na frente para ver para onde ele olha */}
      <group rotation={pose.cabeca} position={[0, M.torso + M.pescoco, 0]}>
        <mesh castShadow>
          <sphereGeometry args={[M.cabeca, 14, 12]} />
          <meshStandardMaterial color={PELE} roughness={0.9} />
        </mesh>
        <mesh position={[0, 0.02, M.cabeca * 0.85]}>
          <boxGeometry args={[0.16, 0.04, 0.04]} />
          <meshStandardMaterial color={SAPATO} />
        </mesh>
      </group>

      {/* Braco direito */}
      <group rotation={pose.ombroDir} position={[-M.ombroX, M.ombroY, 0]}>
        <Segmento comprimento={M.braco} raio={0.085} cor={cor}>
          <group rotation={pose.cotoveloDir}>
            <Segmento comprimento={M.antebraco} raio={0.075} cor={PELE} />
          </group>
        </Segmento>
      </group>

      {/* Braco esquerdo */}
      <group rotation={pose.ombroEsq} position={[M.ombroX, M.ombroY, 0]}>
        <Segmento comprimento={M.braco} raio={0.085} cor={cor}>
          <group rotation={pose.cotoveloEsq}>
            <Segmento comprimento={M.antebraco} raio={0.075} cor={PELE} />
          </group>
        </Segmento>
      </group>
    </group>

    {/* Pernas */}
    <group rotation={pose.coxaDir} position={[-M.quadrilX, 0, 0]}>
      <Segmento comprimento={M.coxa} raio={0.1} cor={CALCA}>
        <group rotation={pose.joelhoDir}>
          <Segmento comprimento={M.canela} raio={0.085} cor={CALCA}>
            <Pe />
          </Segmento>
        </group>
      </Segmento>
    </group>

    <group rotation={pose.coxaEsq} position={[M.quadrilX, 0, 0]}>
      <Segmento comprimento={M.coxa} raio={0.1} cor={CALCA}>
        <group rotation={pose.joelhoEsq}>
          <Segmento comprimento={M.canela} raio={0.085} cor={CALCA}>
            <Pe />
          </Segmento>
        </group>
      </Segmento>
    </group>
  </group>
);

export default Humanoide;
