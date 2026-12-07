import React, { useMemo, useRef, useState } from 'react';
import { Canvas, type ThreeEvent } from '@react-three/fiber';
import { Html, Line, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { MEDIUM_TOKEN_HEIGHT_M, cellToWorld, cellsToMeters, worldToCell } from '../../shared/scale.ts';
import {
  anchorForPoint,
  footprintMeters,
  mapSizeMeters,
  rulerLabel,
  tokenCenter,
  type Cell,
  type DiagonalRule,
  type Footprint,
  type MapSize,
} from '../../shared/grid.ts';
import CartaoDecisao from './combate/CartaoDecisao.tsx';
import CenaCombate from './combate/CenaCombate.tsx';
import LinhaDoTempo from './combate/LinhaDoTempo.tsx';
import PainelCombate from './combate/PainelCombate.tsx';
import { useDuelo } from './combate/useDuelo.ts';

const MAPA: MapSize = { widthCells: 40, heightCells: 30 };
const CHAO = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
// Pequeno afastamento do chão para as linhas não piscarem junto com ele.
const ACIMA_DO_CHAO = 0.002;

// Com a régua ligada, o botão esquerdo só mede e o direito gira a câmera.
const BOTOES_NORMAIS = { LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.PAN };
const BOTOES_REGUA = { LEFT: -1 as THREE.MOUSE, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.ROTATE };

type Controles = React.RefObject<OrbitControlsImpl | null>;

interface Peca {
  id: string;
  name: string;
  position: Cell;
  footprint: Footprint;
  color: string;
}

const pontoNoChao = (e: ThreeEvent<PointerEvent>) => e.ray.intersectPlane(CHAO, new THREE.Vector3());

const capturar = (e: ThreeEvent<PointerEvent>) =>
  (e.target as unknown as Element).setPointerCapture(e.pointerId);
const soltar = (e: ThreeEvent<PointerEvent>) =>
  (e.target as unknown as Element).releasePointerCapture(e.pointerId);

function Grade({ map }: { map: MapSize }) {
  const geometria = useMemo(() => {
    const { width, height } = mapSizeMeters(map);
    const pontos: number[] = [];
    for (let i = 0; i <= map.widthCells; i++) {
      const x = cellsToMeters(i);
      pontos.push(x, 0, 0, x, 0, height);
    }
    for (let j = 0; j <= map.heightCells; j++) {
      const z = cellsToMeters(j);
      pontos.push(0, 0, z, width, 0, z);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pontos, 3));
    return g;
  }, [map]);

  return (
    <lineSegments geometry={geometria} position={[0, ACIMA_DO_CHAO, 0]}>
      <lineBasicMaterial color="#78716c" />
    </lineSegments>
  );
}

function PecaNaMesa({
  peca,
  controles,
  onMover,
}: {
  peca: Peca;
  controles: Controles;
  onMover: (destino: Cell) => void;
}) {
  const [arrasto, setArrasto] = useState<Cell | null>(null);
  const posicao = arrasto ?? peca.position;
  const centro = tokenCenter(posicao, peca.footprint);
  const lado = footprintMeters(peca.footprint);
  const altura = MEDIUM_TOKEN_HEIGHT_M;
  const base = lado * 0.08;
  const raioCabeca = lado * 0.22;
  const corpo = altura - base - raioCabeca * 2;

  return (
    <group position={[centro.x, centro.y, centro.z]}>
      {arrasto && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, ACIMA_DO_CHAO * 2, 0]}>
          <planeGeometry args={[lado, lado]} />
          <meshBasicMaterial color="#f59e0b" transparent opacity={0.35} />
        </mesh>
      )}
      <group
        onPointerDown={(e) => {
          e.stopPropagation();
          capturar(e);
          if (controles.current) controles.current.enabled = false;
          setArrasto(peca.position);
        }}
        onPointerMove={(e) => {
          if (!arrasto) return;
          const p = pontoNoChao(e);
          if (!p) return;
          const destino = anchorForPoint(p.x, p.z, peca.footprint, MAPA, peca.position.level);
          if (destino.cx !== arrasto.cx || destino.cz !== arrasto.cz) setArrasto(destino);
        }}
        onPointerUp={(e) => {
          if (!arrasto) return;
          soltar(e);
          if (controles.current) controles.current.enabled = true;
          onMover(arrasto);
          setArrasto(null);
        }}
      >
        {/* Base com o tamanho exato da pegada: 1 quadrado = 50 cm de lado. */}
        <mesh position={[0, base / 2, 0]}>
          <boxGeometry args={[lado, base, lado]} />
          <meshStandardMaterial color="#292524" />
        </mesh>
        <mesh position={[0, base + corpo / 2, 0]}>
          <cylinderGeometry args={[lado * 0.18, lado * 0.32, corpo, 24]} />
          <meshStandardMaterial color={arrasto ? '#fbbf24' : peca.color} />
        </mesh>
        <mesh position={[0, base + corpo + raioCabeca, 0]}>
          <sphereGeometry args={[raioCabeca, 24, 16]} />
          <meshStandardMaterial color={arrasto ? '#fbbf24' : peca.color} />
        </mesh>
      </group>
    </group>
  );
}

function Regua({ inicio, fim, regra }: { inicio: Cell; fim: Cell; regra: DiagonalRule }) {
  const y = ACIMA_DO_CHAO * 4;
  const a: [number, number, number] = [cellToWorld(inicio.cx), y, cellToWorld(inicio.cz)];
  const b: [number, number, number] = [cellToWorld(fim.cx), y, cellToWorld(fim.cz)];
  return (
    <group>
      <Line points={[a, b]} color="#fbbf24" lineWidth={3} />
      <Html position={b} center style={{ pointerEvents: 'none' }}>
        <div className="whitespace-nowrap -translate-y-6 rounded bg-stone-900/90 px-2 py-1 text-sm font-medium text-amber-300">
          {rulerLabel(inicio, fim, regra)}
        </div>
      </Html>
    </group>
  );
}

export default function MesaVirtual() {
  const controles = useRef<OrbitControlsImpl | null>(null);
  const [pecas, setPecas] = useState<Peca[]>([
    { id: 'p1', name: 'Lutador', position: { cx: 20, cz: 15, level: 0 }, footprint: 1, color: '#b91c1c' },
  ]);
  const [gradeVisivel, setGradeVisivel] = useState(true);
  const [modoRegua, setModoRegua] = useState(false);
  const [regra, setRegra] = useState<DiagonalRule>('chebyshev');
  const [medida, setMedida] = useState<{ inicio: Cell; fim: Cell } | null>(null);
  const [medindo, setMedindo] = useState(false);
  const [modoCombate, setModoCombate] = useState(false);
  const duelo = useDuelo(modoCombate);

  // No modo combate o chão é a arena do duelo na tela, em quadrados do motor.
  const arena: MapSize = { widthCells: duelo.simulada.arena.largura, heightCells: duelo.simulada.arena.altura };
  const mapa = modoCombate ? arena : MAPA;
  const { width, height } = mapSizeMeters(mapa);
  const celulaDoPonto = (p: THREE.Vector3): Cell => ({
    cx: Math.min(Math.max(worldToCell(p.x), 0), mapa.widthCells - 1),
    cz: Math.min(Math.max(worldToCell(p.z), 0), mapa.heightCells - 1),
    level: 0,
  });

  const moverPeca = (id: string, destino: Cell) =>
    setPecas((lista) => lista.map((p) => (p.id === id ? { ...p, position: destino } : p)));

  const peca = pecas[0];

  return (
    <div className="fixed inset-0 bg-stone-950">
      <Canvas
        key={modoCombate ? `combate-${arena.widthCells}x${arena.heightCells}` : 'mesa'}
        camera={{ position: modoCombate ? [width / 2, 8, height + 6] : [width / 2, 14, height + 8], fov: 45 }}
      >
        <color attach="background" args={['#0c0a09']} />
        <ambientLight intensity={0.6} />
        <directionalLight position={[width, 20, height]} intensity={1.2} />

        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          position={[width / 2, 0, height / 2]}
          onPointerDown={(e) => {
            if (!modoRegua) return;
            const p = pontoNoChao(e);
            if (!p) return;
            capturar(e);
            const celula = celulaDoPonto(p);
            setMedida({ inicio: celula, fim: celula });
            setMedindo(true);
          }}
          onPointerMove={(e) => {
            if (!medindo) return;
            const p = pontoNoChao(e);
            if (!p) return;
            const fim = celulaDoPonto(p);
            setMedida((m) => (m && (m.fim.cx !== fim.cx || m.fim.cz !== fim.cz) ? { ...m, fim } : m));
          }}
          onPointerUp={(e) => {
            if (!medindo) return;
            soltar(e);
            setMedindo(false);
          }}
        >
          <planeGeometry args={[width, height]} />
          <meshStandardMaterial color="#44403c" />
        </mesh>

        {gradeVisivel && <Grade map={mapa} />}
        {modoCombate ? (
          <CenaCombate quadro={duelo.quadro} largura={arena.widthCells} altura={arena.heightCells} cores={duelo.cores} />
        ) : (
          pecas.map((p) => <PecaNaMesa key={p.id} peca={p} controles={controles} onMover={(d) => moverPeca(p.id, d)} />)
        )}
        {modoRegua && medida && <Regua inicio={medida.inicio} fim={medida.fim} regra={regra} />}

        <OrbitControls
          ref={controles}
          target={[width / 2, 0, height / 2]}
          mouseButtons={modoRegua ? BOTOES_REGUA : BOTOES_NORMAIS}
          maxPolarAngle={Math.PI / 2 - 0.05}
        />
      </Canvas>

      <aside
        className={`absolute top-4 left-4 max-h-[calc(100vh-2rem)] space-y-3 overflow-y-auto rounded-lg bg-stone-900/90 p-4 text-sm text-stone-200 ${modoCombate ? 'w-72' : 'w-64'}`}
      >
        <div>
          <h1 className="text-lg font-semibold text-stone-50">{modoCombate ? 'Arena' : 'Mesa'}</h1>
          <p className="text-stone-400">
            {mapa.widthCells} × {mapa.heightCells} quadrados ({width} × {height} m)
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setModoCombate((v) => !v);
            setMedida(null);
          }}
          className={`w-full rounded px-2 py-1 ${modoCombate ? 'bg-amber-600 text-stone-950' : 'bg-stone-800'}`}
        >
          Combate
        </button>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setGradeVisivel((v) => !v)}
            className={`flex-1 rounded px-2 py-1 ${gradeVisivel ? 'bg-amber-600 text-stone-950' : 'bg-stone-800'}`}
          >
            Grade
          </button>
          <button
            type="button"
            onClick={() => {
              setModoRegua((v) => !v);
              setMedida(null);
            }}
            className={`flex-1 rounded px-2 py-1 ${modoRegua ? 'bg-amber-600 text-stone-950' : 'bg-stone-800'}`}
          >
            Régua
          </button>
        </div>

        <label className="block">
          <span className="text-stone-400">Diagonal</span>
          <select
            value={regra}
            onChange={(e) => setRegra(e.target.value as DiagonalRule)}
            className="mt-1 w-full rounded bg-stone-800 px-2 py-1"
          >
            <option value="chebyshev">Conta 1 quadrado</option>
            <option value="alternating">Alterna 1 e 2</option>
            <option value="euclidean">Linha reta</option>
          </select>
        </label>

        {modoCombate && <PainelCombate duelo={duelo} />}

        {!modoCombate && peca && (
          <p className="text-stone-400">
            {peca.name} no quadrado {peca.position.cx}, {peca.position.cz}
          </p>
        )}

        <p className="text-xs text-stone-500">
          {modoRegua ? 'Arraste no chão para medir. Botão direito gira.' : modoCombate ? 'Arraste para girar a câmera.' : 'Arraste a peça para mover.'}
        </p>

        <a href="/" className="block text-xs text-stone-500 underline hover:text-stone-300">
          Voltar
        </a>
      </aside>

      {modoCombate && <LinhaDoTempo duelo={duelo} />}
      {modoCombate && <CartaoDecisao duelo={duelo} />}
    </div>
  );
}
