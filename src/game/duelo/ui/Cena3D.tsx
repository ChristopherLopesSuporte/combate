import React, { useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { Grid, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { Contexto } from '../derivacao';
import { golpeEfetivo } from '../derivacao';
import { vetorOrientacao } from '../espaco';
import type { EstadoDuelo, Posicao } from '../tipos';
import Humanoide from './personagem/Humanoide';

/**
 * =============================================================================
 * CENA 3D DO DUELO
 * =============================================================================
 *
 * Uma unidade do mundo = um quadrado do grid (50cm). A sala inteira cabe na
 * cena, com as quatro paredes, porque a parede e' regra: encoste o lanceiro
 * nela e a estocada dele morre por falta dos 2 quadrados de tras.
 *
 * O que a cena precisa mostrar, e so' isso: onde cada um esta', o alcance das
 * armas no chao e o que esta' acontecendo agora. O resto e' texto, e texto fica
 * melhor em HTML do que flutuando no 3D.
 */

const COR: Record<string, string> = {
  lanceiro: '#f59e0b',
  espadachim: '#38bdf8'
};

interface Props {
  estado: EstadoDuelo;
  ctx: Contexto;
}

/** Anel no chao com o alcance de um golpe. */
const Alcance: React.FC<{ posicao: Posicao; raio: number; cor: string; opacidade?: number }> = ({
  posicao,
  raio,
  cor,
  opacidade = 0.18
}) => (
  <mesh rotation={[-Math.PI / 2, 0, 0]} position={[posicao.x, 0.01, posicao.y]}>
    <ringGeometry args={[Math.max(0, raio - 0.06), raio, 64]} />
    <meshBasicMaterial color={cor} transparent opacity={opacidade} side={THREE.DoubleSide} />
  </mesh>
);

const Paredes: React.FC<{ largura: number; altura: number }> = ({ largura, altura }) => {
  const cor = '#1f2937';
  const h = 1.2;
  return (
    <group>
      <mesh position={[largura / 2, h / 2, 0]}>
        <boxGeometry args={[largura, h, 0.2]} />
        <meshStandardMaterial color={cor} />
      </mesh>
      <mesh position={[largura / 2, h / 2, altura]}>
        <boxGeometry args={[largura, h, 0.2]} />
        <meshStandardMaterial color={cor} />
      </mesh>
      <mesh position={[0, h / 2, altura / 2]}>
        <boxGeometry args={[0.2, h, altura]} />
        <meshStandardMaterial color={cor} />
      </mesh>
      <mesh position={[largura, h / 2, altura / 2]}>
        <boxGeometry args={[0.2, h, altura]} />
        <meshStandardMaterial color={cor} />
      </mesh>
    </group>
  );
};

export const Cena3D: React.FC<Props> = ({ estado, ctx }) => {
  const { largura, altura } = estado.sala;

  const dados = useMemo(
    () =>
      estado.ordem.map((id) => {
        const c = estado.combatentes[id];
        const arma = ctx.armas[c.armaEmMaos];
        const primeiro = golpeEfetivo(ctx.fichas[id], arma, arma.golpes[0], ctx);
        return {
          id,
          c,
          cor: COR[id] ?? '#94a3b8',
          alcanceMax: primeiro.alcanceMax,
          alcanceMin: primeiro.alcanceMin
        };
      }),
    [estado, ctx]
  );

  const [a, b] = dados;

  return (
    <div className="h-[420px] w-full overflow-hidden rounded-lg border border-gray-700 bg-gray-950">
      {/* Camera na altura de quem assiste o duelo, nao de um mapa: os bonecos
          tem 3,5 unidades (1,75m) e precisam ser lidos de perto. Roda e afasta
          com o mouse. */}
      <Canvas shadows camera={{ position: [largura / 2, 5, altura / 2 + 13], fov: 45 }}>
        <ambientLight intensity={0.5} />
        <directionalLight
          position={[largura, 18, altura * 0.3]}
          intensity={1.1}
          castShadow
          shadow-mapSize={[1024, 1024]}
        />
        <hemisphereLight args={['#94a3b8', '#0f172a', 0.5]} />

        {/* Chao */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[largura / 2, 0, altura / 2]} receiveShadow>
          <planeGeometry args={[largura, altura]} />
          <meshStandardMaterial color="#111827" />
        </mesh>

        {/* A CELULA e' o quadrado do sistema (1 unidade = 50cm) e a SECAO
            marca 1 metro. As duas precisam de contraste contra o chao: com a
            celula quase da cor do piso, quem olha conta metro achando que e'
            quadrado, e toda a leitura de alcance sai errada. */}
        <Grid
          position={[largura / 2, 0.005, altura / 2]}
          args={[largura, altura]}
          cellSize={1}
          cellThickness={0.8}
          cellColor="#3f4c60"
          sectionSize={2}
          sectionThickness={1.6}
          sectionColor="#7c8ba1"
          fadeDistance={80}
          infiniteGrid={false}
        />

        <Paredes largura={largura} altura={altura} />

        {dados.map((d) => (
          <React.Fragment key={d.id}>
            <Alcance posicao={d.c.posicao} raio={d.alcanceMax} cor={d.cor} />
            {d.alcanceMin > 0 && (
              <Alcance posicao={d.c.posicao} raio={d.alcanceMin} cor={d.cor} opacidade={0.1} />
            )}
            {/* O corpo olha para onde esta' virado, nao para o inimigo: quem
                saiu do angulo aparece fora da frente. */}
            <Humanoide
              posicao={d.c.posicao}
              olhandoPara={{
                x: d.c.posicao.x + vetorOrientacao(d.c.orientacao).x * 100,
                y: d.c.posicao.y + vetorOrientacao(d.c.orientacao).y * 100
              }}
              cor={d.cor}
              arma={ctx.armas[d.c.armaEmMaos]}
              atividade={d.c.atividade ?? d.c.pernas}
              tempo={estado.tempo}
              vida={d.c.hp / Math.max(1, ctx.fichas[d.id].hpMax)}
            />
          </React.Fragment>
        ))}

        {/* Linha entre os dois: e' por ela que o golpe viaja */}
        {a && b && (
          <line>
            <bufferGeometry
              attach="geometry"
              onUpdate={(g) =>
                g.setFromPoints([
                  new THREE.Vector3(a.c.posicao.x, 2.4, a.c.posicao.y),
                  new THREE.Vector3(b.c.posicao.x, 2.4, b.c.posicao.y)
                ])
              }
            />
            <lineBasicMaterial attach="material" color="#475569" />
          </line>
        )}

        <OrbitControls target={[largura / 2, 1.5, altura / 2]} maxPolarAngle={Math.PI / 2.1} />
      </Canvas>
    </div>
  );
};

export default Cena3D;
