import type { Atividade, Linha } from '../../tipos';

/**
 * =============================================================================
 * POSES - O CORPO CONTANDO A REGRA
 * =============================================================================
 *
 * Uma pose e' so' um conjunto de angulos de junta. Quem escolhe a pose e' a
 * ATIVIDADE do motor: armando, executando, retomando, aparando, esquivando,
 * andando. Como toda acao do sistema ja' carrega `tipo`, `linha` e `direcao`,
 * qualquer golpe novo, de qualquer arma, ja' nasce animado: o corpo le a linha,
 * nao o nome do golpe.
 *
 * Angulos em radianos. Eixos: X inclina para frente/tras, Y gira em torno do
 * proprio eixo, Z inclina para os lados. O personagem olha para +Z.
 */

export type Vec3 = [number, number, number];

export interface Pose {
  /** Altura do quadril: menor = mais agachado. */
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
  /** Giro extra da arma na mao (corte lateral, ponta para cima, etc). */
  arma: Vec3;
}

const ZERO: Vec3 = [0, 0, 0];

/** Guarda: joelhos flexionados, arma a frente, peso pronto para sair. */
export const GUARDA: Pose = {
  // Guarda flexiona: o neutro em pe e' 1,77 (1,70m de altura).
  quadril: 1.70,
  torso: [0.08, -0.25, 0],
  cabeca: [0, 0.25, 0],
  // Ombro + cotovelo somando perto de -pi/2 deixam a arma na horizontal,
  // apontada para o adversario: e' a guarda, nao um descanso.
  ombroDir: [-0.7, 0, 0.25],
  cotoveloDir: [-0.85, 0, 0],
  ombroEsq: [-0.6, 0, -0.3],
  cotoveloEsq: [-0.9, 0, 0],
  coxaDir: [-0.25, 0, 0.1],
  joelhoDir: [0.4, 0, 0],
  coxaEsq: [0.2, 0, -0.1],
  joelhoEsq: [0.35, 0, 0],
  arma: ZERO
};

function comBase(mudancas: Partial<Pose>): Pose {
  return { ...GUARDA, ...mudancas };
}

/**
 * Armacao por LINHA do golpe. E' o momento que o adversario le: o corpo
 * precisa mostrar de onde o golpe vem, senao a mecanica de leitura nao tem
 * contrapartida visual.
 */
export function poseArmando(linha: Linha): Pose {
  switch (linha) {
    case 'alto':
      // Arma acima da cabeca, pronta para descer.
      return comBase({
        torso: [-0.15, -0.3, 0],
        ombroDir: [-2.5, 0, 0.3],
        cotoveloDir: [-0.9, 0, 0],
        ombroEsq: [-2.2, 0, -0.3],
        cotoveloEsq: [-0.8, 0, 0],
        arma: [-0.3, 0, 0]
      });
    case 'lateral':
      // Arma recolhida para o lado, tronco carregado.
      return comBase({
        torso: [0.05, -0.9, 0],
        ombroDir: [-1.2, 0, 1.1],
        cotoveloDir: [-1.2, 0, 0],
        ombroEsq: [-0.9, 0, 0.4],
        cotoveloEsq: [-1.0, 0, 0],
        arma: [0, 0, 0.5]
      });
    case 'baixo':
      // Ponta em baixo, pronta para subir.
      return comBase({
        torso: [0.3, -0.2, 0],
        ombroDir: [0.5, 0, 0.2],
        cotoveloDir: [-0.4, 0, 0],
        ombroEsq: [0.3, 0, -0.2],
        cotoveloEsq: [-0.5, 0, 0],
        arma: [0.5, 0, 0]
      });
    case 'central':
    default:
      // Estocada: arma recolhida para tras, no eixo. A armacao RECOLHE a arma,
      // que e' o motivo de nao existir impacto de graca no alcance minimo.
      return comBase({
        quadril: 1.64,
        torso: [0.05, -0.55, 0],
        ombroDir: [-0.35, 0, 0.15],
        cotoveloDir: [-1.9, 0, 0],
        ombroEsq: [-0.6, 0, -0.25],
        cotoveloEsq: [-1.6, 0, 0],
        coxaDir: [-0.35, 0, 0.1],
        joelhoDir: [0.6, 0, 0]
      });
  }
}

/** Execucao: a arma percorre o caminho ate' o alvo. */
export function poseGolpeando(linha: Linha): Pose {
  switch (linha) {
    case 'alto':
      return comBase({
        quadril: 1.60,
        torso: [0.45, -0.15, 0],
        ombroDir: [-0.9, 0, 0.15],
        cotoveloDir: [-0.1, 0, 0],
        ombroEsq: [-0.8, 0, -0.15],
        cotoveloEsq: [-0.2, 0, 0],
        coxaDir: [-0.5, 0, 0.1],
        joelhoDir: [0.7, 0, 0]
      });
    case 'lateral':
      return comBase({
        torso: [0.1, 0.7, 0],
        ombroDir: [-1.4, 0, -0.6],
        cotoveloDir: [-0.2, 0, 0],
        ombroEsq: [-0.7, 0, -0.6],
        cotoveloEsq: [-0.3, 0, 0],
        arma: [0, 0, 0.2]
      });
    case 'baixo':
      return comBase({
        torso: [-0.2, -0.1, 0],
        ombroDir: [-1.7, 0, 0.2],
        cotoveloDir: [-0.2, 0, 0],
        ombroEsq: [-1.5, 0, -0.2],
        cotoveloEsq: [-0.3, 0, 0],
        arma: [-0.3, 0, 0]
      });
    case 'central':
    default:
      // Estocada estendida: braco, tronco e perna de tras esticados.
      return comBase({
        quadril: 1.54,
        torso: [0.35, -0.2, 0],
        ombroDir: [-1.35, 0, 0.1],
        cotoveloDir: [0, 0, 0],
        ombroEsq: [-1.0, 0, -0.2],
        cotoveloEsq: [-0.3, 0, 0],
        coxaDir: [-0.8, 0, 0.1],
        joelhoDir: [0.35, 0, 0],
        coxaEsq: [0.55, 0, -0.1],
        joelhoEsq: [0.15, 0, 0]
      });
  }
}

/** Aparar: a arma cobre UMA linha, e da' para ver qual. */
export function poseAparando(linha: Linha): Pose {
  switch (linha) {
    case 'alto':
      return comBase({
        torso: [-0.1, -0.2, 0],
        ombroDir: [-2.1, 0, 0.3],
        cotoveloDir: [-0.6, 0, 0],
        ombroEsq: [-2.0, 0, -0.4],
        cotoveloEsq: [-0.6, 0, 0],
        arma: [0, 0, 1.4]
      });
    case 'lateral':
      return comBase({
        torso: [0, -0.5, 0],
        ombroDir: [-1.3, 0, 0.9],
        cotoveloDir: [-0.7, 0, 0],
        ombroEsq: [-1.0, 0, 0.2],
        cotoveloEsq: [-0.9, 0, 0],
        arma: [0, 0, 0.9]
      });
    case 'baixo':
      return comBase({
        torso: [0.25, -0.3, 0],
        ombroDir: [-0.2, 0, 0.3],
        cotoveloDir: [-0.9, 0, 0],
        ombroEsq: [-0.1, 0, -0.3],
        cotoveloEsq: [-1.0, 0, 0],
        arma: [0.8, 0, 0.6]
      });
    case 'central':
    default:
      return comBase({
        torso: [0, -0.35, 0],
        ombroDir: [-1.5, 0, 0.35],
        cotoveloDir: [-0.9, 0, 0],
        ombroEsq: [-1.4, 0, -0.35],
        cotoveloEsq: [-0.9, 0, 0],
        arma: [0, 0, 1.2]
      });
  }
}

/** Esquiva: tronco sai da linha, ou o corpo inteiro sai para o lado. */
export function poseEsquivando(variante: 'tronco' | 'deslocamento' | 'recuo'): Pose {
  switch (variante) {
    case 'deslocamento':
      return comBase({
        quadril: 1.62,
        torso: [0.1, -0.3, 0.45],
        cabeca: [0, 0.3, -0.2],
        coxaDir: [-0.5, 0, 0.5],
        joelhoDir: [0.5, 0, 0],
        coxaEsq: [0.3, 0, -0.4],
        joelhoEsq: [0.4, 0, 0]
      });
    case 'recuo':
      return comBase({
        quadril: 1.64,
        torso: [-0.4, -0.3, 0],
        cabeca: [0.2, 0.3, 0],
        coxaDir: [0.4, 0, 0.1],
        joelhoDir: [0.3, 0, 0],
        coxaEsq: [-0.5, 0, -0.1],
        joelhoEsq: [0.8, 0, 0]
      });
    case 'tronco':
    default:
      return comBase({
        torso: [-0.55, -0.35, 0.15],
        cabeca: [0.35, 0.3, 0]
      });
  }
}

/**
 * Caminhada e corrida: ciclo das pernas por um parametro continuo.
 * `intensidade` separa o passo (curto, guarda de pe) da corrida (longo, corpo
 * inclinado, que e' justamente o que "trava o corpo inteiro" no sistema).
 */
export function poseAndando(ciclo: number, intensidade: number, correndo: boolean): Pose {
  const balanco = Math.sin(ciclo) * intensidade;
  const contra = Math.sin(ciclo + Math.PI) * intensidade;

  return comBase({
    quadril: GUARDA.quadril - (correndo ? 0.1 : 0.03) - Math.abs(balanco) * 0.08,
    torso: [correndo ? 0.45 : 0.12, correndo ? -0.1 : -0.25, 0],
    cabeca: [correndo ? -0.25 : 0, correndo ? 0.1 : 0.25, 0],
    // Correndo os bracos bombeiam; andando a guarda continua de pe.
    ombroDir: correndo ? [balanco * 1.1, 0, 0.2] : [-0.7 + balanco * 0.15, 0, 0.25],
    cotoveloDir: correndo ? [-1.5, 0, 0] : [-0.5, 0, 0],
    ombroEsq: correndo ? [contra * 1.1, 0, -0.2] : [-0.6 + contra * 0.15, 0, -0.3],
    cotoveloEsq: correndo ? [-1.5, 0, 0] : [-0.7, 0, 0],
    coxaDir: [balanco, 0, 0.08],
    joelhoDir: [Math.max(0, -balanco) * 1.3 + 0.1, 0, 0],
    coxaEsq: [contra, 0, -0.08],
    joelhoEsq: [Math.max(0, -contra) * 1.3 + 0.1, 0, 0]
  });
}

// =============================================================================
// ESCOLHA DA POSE A PARTIR DA ATIVIDADE
// =============================================================================

export interface ContextoPose {
  atividade: Atividade | null;
  /** Relogio do duelo, para saber em que fase a atividade esta'. */
  tempo: number;
  /** Tempo continuo do navegador, para o ciclo de passada. */
  relogioCena: number;
}

/**
 * A pose que o motor esta' pedindo agora.
 *
 * Nada aqui inventa estado: tudo sai da atividade que o motor ja' mantem
 * (inicio, fim da armacao, impacto, fim da retomada) e dos campos que toda
 * acao ja' carrega.
 */
export function poseDaAtividade({ atividade, tempo, relogioCena }: ContextoPose): Pose {
  if (!atividade) {
    // Guarda com respiracao: parado nao pode parecer congelado.
    const respiro = Math.sin(relogioCena * 1.6) * 0.02;
    return comBase({
      quadril: GUARDA.quadril + respiro,
      torso: [GUARDA.torso[0] + respiro * 0.5, GUARDA.torso[1], 0]
    });
  }

  const linha: Linha = atividade.linha ?? 'central';

  switch (atividade.tipo) {
    case 'ataque': {
      if (atividade.segurando) return poseArmando(linha); // Guarda Armada
      if (tempo < atividade.fimArmacao) return poseArmando(linha);
      if (tempo < atividade.fimExecucao) return poseGolpeando(linha);
      // Retomada: volta da posicao do golpe para a guarda.
      return misturar(poseGolpeando(linha), GUARDA, 0.6);
    }

    case 'parry':
    case 'rebater':
      return poseAparando(linha);

    case 'virar':
    case 'finta_corpo':
      return poseAndando(relogioCena * 7, 0.2, false);

    case 'esquiva': {
      const variante = atividade.nome.includes('deslocamento')
        ? 'deslocamento'
        : atividade.nome.includes('recuo')
          ? 'recuo'
          : 'tronco';
      return poseEsquivando(variante);
    }

    case 'passo':
    case 'passo_rapido':
      return poseAndando(relogioCena * 7, 0.45, false);

    case 'corrida':
      return poseAndando(relogioCena * 11, 0.85, true);

    case 'troca_arma':
      // Maos ocupadas e vazias no meio do caminho: o corpo fica aberto.
      return comBase({
        ombroDir: [0.6, 0, 0.5],
        cotoveloDir: [-1.8, 0, 0],
        ombroEsq: [0.4, 0, -0.5],
        cotoveloEsq: [-1.6, 0, 0]
      });

    default:
      return GUARDA;
  }
}

/** Interpolacao linear entre duas poses (e' o que suaviza a troca de fase). */
export function misturar(a: Pose, b: Pose, t: number): Pose {
  const m = (x: number, y: number) => x + (y - x) * t;
  const mv = (x: Vec3, y: Vec3): Vec3 => [m(x[0], y[0]), m(x[1], y[1]), m(x[2], y[2])];
  return {
    quadril: m(a.quadril, b.quadril),
    torso: mv(a.torso, b.torso),
    cabeca: mv(a.cabeca, b.cabeca),
    ombroDir: mv(a.ombroDir, b.ombroDir),
    cotoveloDir: mv(a.cotoveloDir, b.cotoveloDir),
    ombroEsq: mv(a.ombroEsq, b.ombroEsq),
    cotoveloEsq: mv(a.cotoveloEsq, b.cotoveloEsq),
    coxaDir: mv(a.coxaDir, b.coxaDir),
    joelhoDir: mv(a.joelhoDir, b.joelhoDir),
    coxaEsq: mv(a.coxaEsq, b.coxaEsq),
    joelhoEsq: mv(a.joelhoEsq, b.joelhoEsq),
    arma: mv(a.arma, b.arma)
  };
}
