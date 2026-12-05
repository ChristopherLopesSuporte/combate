/**
 * Uma pose e' so' um conjunto de angulos de junta, em radianos.
 * Eixos: X inclina para frente/tras, Y gira em torno do proprio eixo,
 * Z inclina para os lados. O boneco olha para +Z.
 */

export type Vec3 = [number, number, number];

export interface Pose {
  /** Altura do quadril: menor = mais agachado. De pe' e' 1,77. */
  quadril: number;
  torso: Vec3;
  cabeca: Vec3;
  ombroDir: Vec3;
  cotoveloDir: Vec3;
  ombroEsq: Vec3;
  cotoveloEsq: Vec3;
  coxaDir: Vec3;
  joelhoDir: Vec3;
  coxaEsq: Vec3;
  joelhoEsq: Vec3;
}

/** Guarda: joelhos flexionados, bracos a frente, peso pronto para sair. */
export const GUARDA: Pose = {
  quadril: 1.7,
  torso: [0.08, -0.25, 0],
  cabeca: [0, 0.25, 0],
  ombroDir: [-0.7, 0, 0.25],
  cotoveloDir: [-0.85, 0, 0],
  ombroEsq: [-0.6, 0, -0.3],
  cotoveloEsq: [-0.9, 0, 0],
  coxaDir: [-0.25, 0, 0.1],
  joelhoDir: [0.4, 0, 0],
  coxaEsq: [0.2, 0, -0.1],
  joelhoEsq: [0.35, 0, 0]
};
