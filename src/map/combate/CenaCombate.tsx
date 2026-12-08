import { createContext, useContext, useMemo } from 'react';
import { Html, Line } from '@react-three/drei';
import * as THREE from 'three';
import { CELL_HEIGHT_M, MEDIUM_TOKEN_HEIGHT_M, cellsToMeters } from '../../../shared/scale.ts';
import { MARCA_CS, type AreaGolpe, type PecaNoQuadro, type Quadro } from '../../../combate/quadro.ts';
import type { ArmaNaMao, GolpeQuePegou, Ponto3 } from '../../../combate/empunhadura.ts';
import type { Vetor } from '../../../combate/tipos.ts';
import Pessoa from '../Pessoa.tsx';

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

// Cor da ferida e da marca do golpe.
const COR_GOLPE: Record<string, string> = { raspao: '#fde047', defendido: '#93c5fd', leve: '#f59e0b', serio: '#ea580c', grave: '#dc2626' };
const PESO_NIVEL: Record<string, number> = { leve: 1, serio: 2, grave: 3 };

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

/** Ponto do motor (quadrados, h = altura em quadrados) para metro na tela. */
const usePonto = () => {
  const mundo = useMundo();
  return (p: Ponto3) => mundo(p, cellsToMeters(p.h));
};

/** Onde a outra mão segura nas armas de duas mãos: 20 cm atrás da mão da frente. */
const MAO_DE_TRAS = 0.4;

function Peca({ peca, corLutador }: { peca: PecaNoQuadro; corLutador?: string }) {
  const mundo = useMundo();
  const em = usePonto();
  const lado = cellsToMeters(1);
  const altura = MEDIUM_TOKEN_HEIGHT_M;
  const base = lado * 0.08;
  const cor = peca.fora ? '#78716c' : corLutador ?? '#a8a29e';
  const opacidade = peca.conhecida ? 0.35 : 1;
  const [x, , z] = mundo(peca.pos);
  const ponta = mundo({ x: peca.pos.x + peca.direcao.x * 1.2, y: peca.pos.y + peca.direcao.y * 1.2 }, NO_CHAO * 3);
  // Na tela o y do motor vira -z: a frente (dx, dy) do motor aponta para (dx, -dy) no chão.
  const angulo = Math.atan2(peca.direcao.x, -peca.direcao.y);
  // Mãos na arma, no referencial do grupo da peça.
  const relativo = (p: [number, number, number]): [number, number, number] => [p[0] - x, p[1], p[2] - z];
  const a = peca.arma;
  let maoDir: [number, number, number] | undefined;
  let maoEsq: [number, number, number] | undefined;
  if (a) {
    const c = em(a.cabo);
    const p = em(a.ponta);
    maoDir = relativo(c);
    if (a.maos === 2) {
      const v = new THREE.Vector3(p[0] - c[0], p[1] - c[1], p[2] - c[2]).normalize().multiplyScalar(cellsToMeters(MAO_DE_TRAS));
      maoEsq = relativo([c[0] - v.x, c[1] - v.y, c[2] - v.z]);
    }
  }
  // A pior ferida de cada parte pinta a parte.
  const marcas: Partial<Record<string, string>> = {};
  const pior: Record<string, number> = {};
  for (const f of peca.feridas) {
    if ((pior[f.parte] ?? 0) < PESO_NIVEL[f.nivel]) {
      pior[f.parte] = PESO_NIVEL[f.nivel];
      marcas[f.parte] = COR_GOLPE[f.nivel];
    }
  }
  return (
    <group>
      <group position={[x, 0, z]}>
        <mesh position={[0, base / 2, 0]}>
          <cylinderGeometry args={[lado * 0.45, lado * 0.45, base, 32]} />
          <meshStandardMaterial color="#292524" transparent={opacidade < 1} opacity={opacidade} />
        </mesh>
        <Pessoa cor={cor} angulo={angulo} opacidade={opacidade} y={base} maoDir={maoDir} maoEsq={maoEsq} giro={a?.giro ?? 0} marcas={marcas} />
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
      {a && <Arma arma={a} opacidade={opacidade} />}
      {/* Para onde aponta. */}
      <Line points={[mundo(peca.pos, NO_CHAO * 3), ponta]} color={cor} lineWidth={3} transparent opacity={opacidade} />
    </group>
  );
}

const DE_PE = new THREE.Vector3(0, 1, 0);

/** A arma: cabo e lâmina do cabo até a ponta. Ponta vermelha enquanto está dentro do alvo. */
function Arma({ arma, opacidade }: { arma: ArmaNaMao; opacidade: number }) {
  const em = usePonto();
  const c = new THREE.Vector3(...em(arma.cabo));
  const p = new THREE.Vector3(...em(arma.ponta));
  const v = p.clone().sub(c);
  const comp = v.length();
  if (comp < 1e-6) return null;
  const q = new THREE.Quaternion().setFromUnitVectors(DE_PE, v.clone().normalize());
  const meio = c.clone().add(p).multiplyScalar(0.5);
  // O cabo começa um pouco atrás da mão.
  const cabo = Math.min(0.15, comp * 0.25);
  const inicioCabo = c.clone().sub(v.clone().normalize().multiplyScalar(cabo));
  const transp = { transparent: opacidade < 1, opacity: opacidade };
  return (
    <group>
      <mesh position={meio} quaternion={q}>
        <cylinderGeometry args={[0.012, 0.018, comp, 8]} />
        <meshStandardMaterial color="#d6d3d1" metalness={0.6} roughness={0.35} {...transp} />
      </mesh>
      <mesh position={c.clone().add(inicioCabo).multiplyScalar(0.5)} quaternion={q}>
        <cylinderGeometry args={[0.02, 0.02, cabo, 8]} />
        <meshStandardMaterial color="#57534e" {...transp} />
      </mesh>
      <mesh position={p} quaternion={q}>
        <coneGeometry args={[0.025, 0.08, 8]} />
        <meshStandardMaterial color={arma.tocando ? '#ef4444' : '#e7e5e4'} emissive={arma.tocando ? '#ef4444' : '#000000'} {...transp} />
      </mesh>
      {arma.tocando && (
        <mesh position={p}>
          <sphereGeometry args={[0.07, 16, 12]} />
          <meshBasicMaterial color="#ef4444" transparent opacity={0.5} depthWrite={false} />
        </mesh>
      )}
    </group>
  );
}

/** Onde o golpe pegou: um ponto que some aos poucos, com o que foi. */
function MarcaDoGolpe({ golpe, t }: { golpe: GolpeQuePegou; t: number }) {
  const em = usePonto();
  const f = Math.min(1, Math.max(0, (t - golpe.t) / MARCA_CS));
  const cor = COR_GOLPE[golpe.tipo] ?? '#fafaf9';
  const texto =
    golpe.tipo === 'raspao' ? 'raspão' : golpe.tipo === 'defendido' ? 'defendido' : `${NOME_NIVEL[golpe.tipo] ?? golpe.tipo} no ${NOME_LOCAL[golpe.local ?? ''] ?? golpe.local}`;
  const pos = em(golpe.ponto);
  return (
    <group position={pos}>
      <mesh scale={1 + f}>
        <sphereGeometry args={[0.08, 16, 12]} />
        <meshBasicMaterial color={cor} transparent opacity={0.9 * (1 - f)} depthWrite={false} depthTest={false} />
      </mesh>
      <Html center style={{ pointerEvents: 'none', opacity: 1 - f * 0.7 }}>
        <div className="-translate-y-5 whitespace-nowrap rounded bg-stone-950/85 px-1.5 py-0.5 text-[11px] font-semibold" style={{ color: cor }}>
          {texto}
        </div>
      </Html>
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
        {quadro?.golpes.map((g) => <MarcaDoGolpe key={`${g.alvo}-${g.t}-${g.tipo}`} golpe={g} t={quadro.t} />)}
      </group>
    </ContextoMundo.Provider>
  );
}
