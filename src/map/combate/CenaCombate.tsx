import { createContext, useContext, useMemo } from 'react';
import { Html, Line } from '@react-three/drei';
import * as THREE from 'three';
import { CELL_HEIGHT_M, MEDIUM_TOKEN_HEIGHT_M, cellsToMeters } from '../../../shared/scale.ts';
import type { AreaGolpe, PecaNoQuadro, Quadro } from '../../../combate/quadro.ts';
import type { Vetor } from '../../../combate/tipos.ts';

// O motor usa quadrados (1 = 50 cm), x para a direita e y para cima, com a direita de quem
// olha para +x em y negativo. Na tela, y do motor sobe para o fundo (z diminui), assim a
// direita do motor é a direita que se vê de cima. Aqui vira metro.
type Mundo = (v: Vetor, y?: number) => [number, number, number];
const fazerMundo =
  (altura: number): Mundo =>
  (v, y = 0) => [cellsToMeters(v.x), y, cellsToMeters(altura - v.y)];
const ContextoMundo = createContext<Mundo>(fazerMundo(0));
const useMundo = () => useContext(ContextoMundo);
const NO_CHAO = 0.01;

const NOME_LOCAL: Record<string, string> = { tronco: 'tronco', braco: 'braço', perna: 'perna', cabeca: 'cabeça' };
const NOME_NIVEL: Record<string, string> = { leve: 'leve', serio: 'sério', grave: 'grave' };

function Paredes({ largura, altura }: { largura: number; altura: number }) {
  const w = cellsToMeters(largura);
  const h = cellsToMeters(altura);
  const e = 0.05;
  const alt = CELL_HEIGHT_M;
  const paredes: [number, number, number, number, number][] = [
    [w / 2, -e / 2, w + 2 * e, e, 0],
    [w / 2, h + e / 2, w + 2 * e, e, 0],
    [-e / 2, h / 2, e, h, 0],
    [w + e / 2, h / 2, e, h, 0],
  ];
  return (
    <group>
      {paredes.map(([x, z, sx, sz], k) => (
        <mesh key={k} position={[x, alt / 2, z]}>
          <boxGeometry args={[sx, alt, sz]} />
          <meshStandardMaterial color="#57534e" transparent opacity={0.6} />
        </mesh>
      ))}
    </group>
  );
}

function Peca({ peca, corLutador }: { peca: PecaNoQuadro; corLutador?: string }) {
  const mundo = useMundo();
  const lado = cellsToMeters(1);
  const altura = MEDIUM_TOKEN_HEIGHT_M;
  const base = lado * 0.08;
  const raioCabeca = lado * 0.22;
  const corpo = altura - base - raioCabeca * 2;
  const cor = peca.fora ? '#78716c' : corLutador ?? '#a8a29e';
  const opacidade = peca.conhecida ? 0.35 : 1;
  const [x, , z] = mundo(peca.pos);
  const ponta = mundo({ x: peca.pos.x + peca.direcao.x * 1.2, y: peca.pos.y + peca.direcao.y * 1.2 }, NO_CHAO * 3);
  const material = <meshStandardMaterial color={cor} transparent={opacidade < 1} opacity={opacidade} />;
  return (
    <group>
      <group position={[x, 0, z]}>
        <mesh position={[0, base / 2, 0]}>
          <cylinderGeometry args={[lado * 0.45, lado * 0.45, base, 32]} />
          <meshStandardMaterial color="#292524" transparent={opacidade < 1} opacity={opacidade} />
        </mesh>
        <mesh position={[0, base + corpo / 2, 0]}>
          <cylinderGeometry args={[lado * 0.18, lado * 0.32, corpo, 24]} />
          {material}
        </mesh>
        <mesh position={[0, base + corpo + raioCabeca, 0]}>
          <sphereGeometry args={[raioCabeca, 24, 16]} />
          {material}
        </mesh>
        <Html position={[0, altura + 0.25, 0]} center style={{ pointerEvents: 'none' }}>
          <div className="whitespace-nowrap rounded bg-stone-900/85 px-2 py-0.5 text-center text-xs text-stone-100">
            <div className="font-semibold">
              {peca.nome}
              {peca.conhecida && <span className="font-normal text-stone-400"> (visto aqui)</span>}
              {peca.fora && <span className="font-normal text-red-300"> fora</span>}
            </div>
            {peca.ferimentos.map((f, k) => (
              <div key={k} className="text-red-300">
                {NOME_NIVEL[f.nivel] ?? f.nivel} no {NOME_LOCAL[f.local] ?? f.local}
              </div>
            ))}
          </div>
        </Html>
      </group>
      {/* Para onde aponta. */}
      <Line points={[mundo(peca.pos, NO_CHAO * 3), ponta]} color={cor} lineWidth={3} transparent opacity={opacidade} />
    </group>
  );
}

function Quadrilatero({ cantos, cor, opacidade }: { cantos: Vetor[]; cor: string; opacidade: number }) {
  const mundo = useMundo();
  const geometria = useMemo(() => {
    const p = cantos.map((c) => mundo(c, NO_CHAO));
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([...p[0], ...p[1], ...p[2], ...p[0], ...p[2], ...p[3]], 3));
    return g;
  }, [cantos, mundo]);
  return (
    <mesh geometry={geometria}>
      <meshBasicMaterial color={cor} transparent opacity={opacidade} side={THREE.DoubleSide} depthWrite={false} />
    </mesh>
  );
}

const COR_CAIXA = { falta: '#f59e0b', passando: '#ef4444', passou: '#78716c' } as const;

function Area({ area }: { area: AreaGolpe }) {
  const mundo = useMundo();
  const executando = area.fase === 'execucao';
  if (area.golpe === 'estocada') {
    const cor = executando ? '#ef4444' : '#f59e0b';
    return (
      <group>
        <Line points={[mundo(area.de, NO_CHAO * 2), mundo(area.ate, NO_CHAO * 2)]} color={cor} lineWidth={executando ? 5 : 3} dashed={!executando} dashSize={0.1} gapSize={0.06} />
        {area.ponta && (
          <mesh position={mundo(area.ponta, NO_CHAO * 4)}>
            <sphereGeometry args={[0.07, 16, 12]} />
            <meshBasicMaterial color="#fde047" />
          </mesh>
        )}
      </group>
    );
  }
  return (
    <group>
      {area.caixas.map((c, k) => (
        <Quadrilatero key={k} cantos={c.cantos} cor={executando ? COR_CAIXA[c.estado] : COR_CAIXA.falta} opacidade={executando && c.estado === 'passando' ? 0.7 : 0.3} />
      ))}
    </group>
  );
}

export default function CenaCombate({ quadro, largura, altura, cores }: { quadro: Quadro | null; largura: number; altura: number; cores: Record<string, string> }) {
  const mundo = useMemo(() => fazerMundo(altura), [altura]);
  return (
    <ContextoMundo.Provider value={mundo}>
      <group>
        <Paredes largura={largura} altura={altura} />
        {quadro?.areas.map((a) => <Area key={`${a.movimento}`} area={a} />)}
        {quadro?.pecas.map((p) => <Peca key={p.id} peca={p} corLutador={cores[p.id]} />)}
      </group>
    </ContextoMundo.Provider>
  );
}
