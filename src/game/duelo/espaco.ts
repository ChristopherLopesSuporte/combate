import type { Direcao, Golpe, Posicao, Quad } from './tipos';
import type { Regras } from './config/regras';

/**
 * =============================================================================
 * ESPACO - GRID, DISTANCIA, PAREDES
 * =============================================================================
 *
 * Sala de 20 x 20 quadrados de 50cm, dentro de 4 paredes. As posicoes andam de
 * meio em meio quadrado (da' para ficar nas intersecoes). Diagonal custa 1,5.
 *
 * A parede nao e' cenario: o Direto da lanca pede 2 quadrados atras, entao
 * encostar o lanceiro mata a estocada dele. E' regra, e mora aqui.
 */

/** Distancia entre dois pontos, com a diagonal valendo 1,5 quadrado. */
export function distancia(a: Posicao, b: Posicao, regras: Regras): Quad {
  const dx = Math.abs(a.x - b.x);
  const dy = Math.abs(a.y - b.y);
  const maior = Math.max(dx, dy);
  const menor = Math.min(dx, dy);
  return maior + (regras.custoDiagonal - 1) * menor;
}

/** Vetor unitario de 8 direcoes apontando de `de` para `para`. */
export function direcaoPara(de: Posicao, para: Posicao): { x: number; y: number } {
  const dx = para.x - de.x;
  const dy = para.y - de.y;
  const sx = Math.sign(dx);
  const sy = Math.sign(dy);
  // Sem diferenca dominante clara, mantem as duas componentes (diagonal).
  if (Math.abs(dx) > Math.abs(dy) * 2) return { x: sx, y: 0 };
  if (Math.abs(dy) > Math.abs(dx) * 2) return { x: 0, y: sy };
  return { x: sx, y: sy };
}

/** Perpendicular a uma direcao (o lado para onde o Deslocamento Lateral sai). */
export function perpendicular(dir: { x: number; y: number }, mao: 1 | -1): { x: number; y: number } {
  return { x: -dir.y * mao, y: dir.x * mao };
}

/** Converte a direcao pedida em vetor, tendo o inimigo como referencia de frente. */
export function vetorDaDirecao(
  origem: Posicao,
  inimigo: Posicao,
  direcao: Direcao
): { x: number; y: number } {
  const frente = direcaoPara(origem, inimigo);
  switch (direcao) {
    case 'frente':
      return frente;
    case 'tras':
      return { x: -frente.x, y: -frente.y };
    case 'esquerda':
      return perpendicular(frente, 1);
    case 'direita':
      return perpendicular(frente, -1);
  }
}

/** Mantem a posicao dentro das paredes. */
export function dentroDaSala(pos: Posicao, regras: Regras): Posicao {
  return {
    x: Math.min(Math.max(pos.x, 0), regras.salaLargura),
    y: Math.min(Math.max(pos.y, 0), regras.salaAltura)
  };
}

/** Quantos quadrados livres existem numa direcao antes da parede. */
export function espacoLivre(pos: Posicao, dir: { x: number; y: number }, regras: Regras): Quad {
  const limites: number[] = [];
  if (dir.x > 0) limites.push(regras.salaLargura - pos.x);
  if (dir.x < 0) limites.push(pos.x);
  if (dir.y > 0) limites.push(regras.salaAltura - pos.y);
  if (dir.y < 0) limites.push(pos.y);
  if (limites.length === 0) return Infinity;
  return Math.min(...limites);
}

export interface ChecagemEspaco {
  ok: boolean;
  motivo?: string;
  espacoTraseiro: Quad;
  espacoLateral: Quad;
}

/**
 * O golpe cabe daqui?
 *
 * Regra 4 do v3: se a acao nao tem espaco para completar, ela NAO acontece.
 * Nao e' penalidade, e' impedimento, e novo ponto de decisao.
 */
export function golpeCabe(
  golpe: Golpe,
  atacante: Posicao,
  alvo: Posicao,
  regras: Regras
): ChecagemEspaco {
  const frente = direcaoPara(atacante, alvo);
  const atras = { x: -frente.x, y: -frente.y };
  const traseiro = espacoLivre(atacante, atras, regras);
  const lateralEsq = espacoLivre(atacante, perpendicular(frente, 1), regras);
  const lateralDir = espacoLivre(atacante, perpendicular(frente, -1), regras);
  const lateral = Math.max(lateralEsq, lateralDir);

  if (traseiro < golpe.espacoTraseiro) {
    return {
      ok: false,
      motivo: `sem os ${golpe.espacoTraseiro} quad atras (tem ${traseiro.toFixed(1)})`,
      espacoTraseiro: traseiro,
      espacoLateral: lateral
    };
  }
  if (lateral < golpe.espacoLateral) {
    return {
      ok: false,
      motivo: `sem os ${golpe.espacoLateral} quad de lado (tem ${lateral.toFixed(1)})`,
      espacoTraseiro: traseiro,
      espacoLateral: lateral
    };
  }
  return { ok: true, espacoTraseiro: traseiro, espacoLateral: lateral };
}

/** O alvo esta' na zona da arma? Alcance e' zona, nao ponto (correcao 1.1). */
export function dentroDoAlcance(golpe: Golpe, d: Quad): boolean {
  return d >= golpe.alcanceMin && d <= golpe.alcanceMax;
}

/**
 * Move a posicao alguns quadrados numa direcao, respeitando as paredes.
 *
 * Na diagonal o quadrado inteiro custa 1,5 de movimento, e a posicao anda de
 * meio em meio: um passo de 1 na diagonal termina no meio do quadrado
 * diagonal (0,5 em cada eixo).
 */
export function mover(
  pos: Posicao,
  dir: { x: number; y: number },
  quadrados: Quad,
  regras: Regras
): Posicao {
  const diagonal = dir.x !== 0 && dir.y !== 0;
  const porEixo = diagonal
    ? Math.max(0.5, Math.round((quadrados / regras.custoDiagonal) * 2) / 2)
    : quadrados;
  const passo = espacoLivre(pos, dir, regras);
  const efetivo = Math.min(porEixo, passo);
  return dentroDaSala({ x: pos.x + dir.x * efetivo, y: pos.y + dir.y * efetivo }, regras);
}

// =============================================================================
// ORIENTACAO E ANGULO
// =============================================================================

/**
 * Cada combatente esta' virado para uma de 8 direcoes, as dos quadrados
 * vizinhos: 0 = +x, 2 = +y, 4 = -x, 6 = -y (de 45 em 45 graus).
 */
export function vetorOrientacao(orientacao: number): { x: number; y: number } {
  const ang = (((orientacao % 8) + 8) % 8) * (Math.PI / 4);
  return { x: Math.cos(ang), y: Math.sin(ang) };
}

/** A orientacao (0 a 7) que mais aponta de `de` para `para`. */
export function orientacaoPara(de: Posicao, para: Posicao): number {
  const ang = Math.atan2(para.y - de.y, para.x - de.x);
  return (((Math.round(ang / (Math.PI / 4)) % 8) + 8) % 8);
}

/** Quantos degraus de 45 graus separam duas orientacoes (0 a 4). */
export function degrausEntre(a: number, b: number): number {
  const d = (((a - b) % 8) + 8) % 8;
  return Math.min(d, 8 - d);
}

/**
 * O alvo esta' na minha frente? Esta', se o desvio dele para o lado for menor
 * que metade da distancia. Chegar na metade ja' quebra o angulo: a 2
 * quadrados, 1 passo para o lado basta; a 5, precisa de 2,5.
 * Atacar e aparar so' funcionam para a frente.
 */
export function naFrente(pos: Posicao, orientacao: number, alvo: Posicao): boolean {
  const u = vetorOrientacao(orientacao);
  const vx = alvo.x - pos.x;
  const vy = alvo.y - pos.y;
  const frente = vx * u.x + vy * u.y;
  const lado = Math.abs(vx * u.y - vy * u.x);
  if (frente <= 0) return false;
  return lado < frente / 2 - 1e-9;
}
