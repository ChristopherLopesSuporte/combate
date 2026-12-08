import Humanoide, { type ParteBoneco } from '../boneco/Humanoide.tsx';
import type { Vec3 } from '../boneco/pose.ts';
import { CELL_SIZE_M } from '../../shared/scale.ts';

// O boneco foi feito com 1 unidade = 50 cm (1,70 m = 3,40 unidades). Na mesa 1 unidade = 1 m,
// então ele entra na escala de um quadrado: fica com 1,70 m.

/**
 * Pessoa de 1,70 m em guarda. `angulo` gira em torno do eixo vertical (0 = olhando para +z).
 * `maoDir` e `maoEsq`: pontos em metros, no mesmo referencial do grupo onde a pessoa está.
 * `giro`: tronco gira para a direita dela (radianos).
 */
export default function Pessoa({
  cor,
  angulo = 0,
  opacidade = 1,
  y = 0,
  maoDir,
  maoEsq,
  giro = 0,
  marcas,
}: {
  cor: string;
  angulo?: number;
  opacidade?: number;
  y?: number;
  maoDir?: Vec3;
  maoEsq?: Vec3;
  giro?: number;
  marcas?: Partial<Record<ParteBoneco, string>>;
}) {
  // Do referencial de fora para o do boneco: tira a altura, desfaz o giro, passa para unidades dele.
  const local = (p?: Vec3): Vec3 | undefined => {
    if (!p) return undefined;
    const [x, h, z] = [p[0], p[1] - y, p[2]];
    const c = Math.cos(-angulo);
    const s = Math.sin(-angulo);
    return [(x * c + z * s) / CELL_SIZE_M, h / CELL_SIZE_M, (-x * s + z * c) / CELL_SIZE_M];
  };
  return (
    <group position={[0, y, 0]} rotation={[0, angulo, 0]} scale={CELL_SIZE_M}>
      <Humanoide cor={cor} opacidade={opacidade} maoDir={local(maoDir)} maoEsq={local(maoEsq)} giro={-0.35 * giro} marcas={marcas} />
    </group>
  );
}
