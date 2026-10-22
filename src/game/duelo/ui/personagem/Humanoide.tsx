import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { Arma, Atividade, Posicao } from '../../tipos';
import Arma3D from './Arma3D';
import { GUARDA, misturar, poseDaAtividade, type Pose, type Vec3 } from './pose';

/**
 * =============================================================================
 * HUMANOIDE PROCEDURAL
 * =============================================================================
 *
 * Um esqueleto simples montado com geometria: sem arquivo de modelo, sem
 * download, e por isso mesmo pronto para qualquer arma e qualquer acao. Cada
 * junta e' um `group`, e a pose (que vem das REGRAS, ver pose.ts) so' mexe em
 * rotacao.
 *
 * Escala: 1 unidade de mundo = 1 quadrado = 50cm. Um adulto de 1,70m tem 3,40
 * unidades, que e' o tamanho certo dentro da sala de 20 x 20.
 */

// Medidas de um adulto de 1,70m, em unidades de mundo (1 unidade = 1 quadrado
// = 50cm). A altura de pe' e' a soma exata de quadril + torso + pescoco + raio
// da cabeca: 1,77 + 1,28 + 0,12 + 0,23 = 3,40 unidades = 1,70m.
//
// As proporcoes seguem antropometria: articulacao do quadril a 52% da altura,
// ombro a 1,40m do chao, cabeca de 23cm. Coxa + canela param 4cm antes do
// chao, que e' a altura do pe'.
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

interface Props {
  posicao: Posicao;
  olhandoPara: Posicao;
  cor: string;
  arma: Arma;
  atividade: Atividade | null;
  tempo: number;
  /** Fracao de HP, para o corpo mostrar o estrago. */
  vida: number;
}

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

export const Humanoide: React.FC<Props> = ({
  posicao,
  olhandoPara,
  cor,
  arma,
  atividade,
  tempo,
  vida
}) => {
  const raiz = useRef<THREE.Group>(null);
  const quadril = useRef<THREE.Group>(null);
  const juntas = {
    torso: useRef<THREE.Group>(null),
    cabeca: useRef<THREE.Group>(null),
    ombroDir: useRef<THREE.Group>(null),
    cotoveloDir: useRef<THREE.Group>(null),
    ombroEsq: useRef<THREE.Group>(null),
    cotoveloEsq: useRef<THREE.Group>(null),
    coxaDir: useRef<THREE.Group>(null),
    joelhoDir: useRef<THREE.Group>(null),
    coxaEsq: useRef<THREE.Group>(null),
    joelhoEsq: useRef<THREE.Group>(null),
    arma: useRef<THREE.Group>(null)
  };

  // Pose mostrada agora. Ela PERSEGUE a pose pedida pela regra, em vez de
  // saltar: e' o que faz a armacao virar movimento em vez de troca de imagem.
  const atual = useRef<Pose>({ ...GUARDA });

  useFrame((estadoCena, delta) => {
    const alvo = poseDaAtividade({
      atividade,
      tempo,
      relogioCena: estadoCena.clock.elapsedTime
    });

    // Suavizacao exponencial: rapida o bastante para o golpe parecer golpe.
    const passo = Math.min(1, delta * 12);
    atual.current = misturar(atual.current, alvo, passo);
    const p = atual.current;

    const aplicar = (ref: React.RefObject<THREE.Group>, v: Vec3) => {
      if (ref.current) ref.current.rotation.set(v[0], v[1], v[2]);
    };

    if (quadril.current) quadril.current.position.y = p.quadril;
    aplicar(juntas.torso, p.torso);
    aplicar(juntas.cabeca, p.cabeca);
    aplicar(juntas.ombroDir, p.ombroDir);
    aplicar(juntas.cotoveloDir, p.cotoveloDir);
    aplicar(juntas.ombroEsq, p.ombroEsq);
    aplicar(juntas.cotoveloEsq, p.cotoveloEsq);
    aplicar(juntas.coxaDir, p.coxaDir);
    aplicar(juntas.joelhoDir, p.joelhoDir);
    aplicar(juntas.coxaEsq, p.coxaEsq);
    aplicar(juntas.joelhoEsq, p.joelhoEsq);
    aplicar(juntas.arma, p.arma);

    if (raiz.current) {
      // Desliza ate' a posicao do motor em vez de teleportar: o motor so' move
      // no fim da acao, e o olho precisa do caminho.
      raiz.current.position.lerp(new THREE.Vector3(posicao.x, 0, posicao.y), Math.min(1, delta * 6));
      raiz.current.lookAt(olhandoPara.x, 0, olhandoPara.y);
    }
  });

  const pele = '#d9c3a5';
  const roupa = cor;
  const ferido = vida < 0.4;

  return (
    <group ref={raiz} position={[posicao.x, 0, posicao.y]}>
      <group ref={quadril} position={[0, M.quadrilY, 0]}>
        {/* ------------------------------- Tronco */}
        <group ref={juntas.torso}>
          <mesh position={[0, M.torso / 2, 0]} castShadow>
            <capsuleGeometry args={[0.22, M.torso * 0.6, 4, 10]} />
            <meshStandardMaterial color={ferido ? '#7f1d1d' : roupa} roughness={0.75} />
          </mesh>

          {/* Cabeca */}
          <group ref={juntas.cabeca} position={[0, M.torso + M.pescoco, 0]}>
            <mesh castShadow>
              <sphereGeometry args={[M.cabeca, 14, 12]} />
              <meshStandardMaterial color={pele} roughness={0.9} />
            </mesh>
            {/* Um risco na frente do rosto: da' para ver para onde ele olha */}
            <mesh position={[0, 0.02, M.cabeca * 0.85]}>
              <boxGeometry args={[0.16, 0.04, 0.04]} />
              <meshStandardMaterial color="#1f2937" />
            </mesh>
          </group>

          {/* ---------------------------- Braco direito (arma) */}
          <group ref={juntas.ombroDir} position={[-M.ombroX, M.ombroY, 0]}>
            <Segmento comprimento={M.braco} raio={0.085} cor={roupa}>
              <group ref={juntas.cotoveloDir}>
                <Segmento comprimento={M.antebraco} raio={0.075} cor={pele}>
                  {/* Dois grupos, e nao um: o de fora da a orientacao BASE da
                      arma na mao (o membro pende para -Y, entao +90 em X poe a
                      ponta seguindo o antebraco em vez de apontar para o
                      ombro); o de dentro e' o que a pose gira. Num grupo so', a
                      pose sobrescrevia a base a cada quadro e a arma voltava a
                      apontar para cima. */}
                  <group rotation={[Math.PI / 2, 0, 0]}>
                    <group ref={juntas.arma}>
                      <Arma3D arma={arma} />
                    </group>
                  </group>
                </Segmento>
              </group>
            </Segmento>
          </group>

          {/* ---------------------------- Braco esquerdo */}
          <group ref={juntas.ombroEsq} position={[M.ombroX, M.ombroY, 0]}>
            <Segmento comprimento={M.braco} raio={0.085} cor={roupa}>
              <group ref={juntas.cotoveloEsq}>
                <Segmento comprimento={M.antebraco} raio={0.075} cor={pele} />
              </group>
            </Segmento>
          </group>
        </group>

        {/* ------------------------------- Pernas */}
        <group ref={juntas.coxaDir} position={[-M.quadrilX, 0, 0]}>
          <Segmento comprimento={M.coxa} raio={0.1} cor="#374151">
            <group ref={juntas.joelhoDir}>
              <Segmento comprimento={M.canela} raio={0.085} cor="#374151">
                <mesh position={[0, -0.03, 0.09]} castShadow>
                  <boxGeometry args={[0.18, 0.1, 0.34]} />
                  <meshStandardMaterial color="#1f2937" />
                </mesh>
              </Segmento>
            </group>
          </Segmento>
        </group>

        <group ref={juntas.coxaEsq} position={[M.quadrilX, 0, 0]}>
          <Segmento comprimento={M.coxa} raio={0.1} cor="#374151">
            <group ref={juntas.joelhoEsq}>
              <Segmento comprimento={M.canela} raio={0.085} cor="#374151">
                <mesh position={[0, -0.03, 0.09]} castShadow>
                  <boxGeometry args={[0.18, 0.1, 0.34]} />
                  <meshStandardMaterial color="#1f2937" />
                </mesh>
              </Segmento>
            </group>
          </Segmento>
        </group>
      </group>

      {/* Marca no chao: a posicao exata no grid continua legivel de cima */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <circleGeometry args={[0.45, 24]} />
        <meshBasicMaterial color={cor} transparent opacity={0.3} />
      </mesh>
    </group>
  );
};

export default Humanoide;
