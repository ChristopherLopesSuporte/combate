import type { Config } from './config.ts';
import { arred } from './tempo.ts';
import type { Cs, Ficha, IdMovimento, PassoPedido, Vetor } from './tipos.ts';

// Distâncias, linhas e ângulos em linha reta (docs/combate/DECISOES.md, item 1).

export const soma = (a: Vetor, b: Vetor): Vetor => ({ x: a.x + b.x, y: a.y + b.y });
export const sub = (a: Vetor, b: Vetor): Vetor => ({ x: a.x - b.x, y: a.y - b.y });
export const escala = (a: Vetor, k: number): Vetor => ({ x: a.x * k, y: a.y * k });
export const prod = (a: Vetor, b: Vetor) => a.x * b.x + a.y * b.y;
/** Positivo quando b está à esquerda de a (y para cima). */
export const cruz = (a: Vetor, b: Vetor) => a.x * b.y - a.y * b.x;
export const norma = (a: Vetor) => Math.hypot(a.x, a.y);
export const distancia = (a: Vetor, b: Vetor) => norma(sub(a, b));
export const unitario = (a: Vetor): Vetor => {
  const n = norma(a);
  return n === 0 ? { x: 1, y: 0 } : escala(a, 1 / n);
};
export const girar = (a: Vetor, graus: number): Vetor => {
  const r = (graus * Math.PI) / 180;
  return { x: a.x * Math.cos(r) - a.y * Math.sin(r), y: a.x * Math.sin(r) + a.y * Math.cos(r) };
};
export const anguloEntre = (a: Vetor, b: Vetor) =>
  (Math.acos(Math.max(-1, Math.min(1, prod(unitario(a), unitario(b))))) * 180) / Math.PI;
/** Direita de quem olha para `dir`. */
export const direitaDe = (dir: Vetor): Vetor => ({ x: dir.y, y: -dir.x });

/** Virar 90° no lugar, da ficha (é tudo execução). */
export const virar90 = (f: Pick<Ficha, 'movimentos'>): Cs => f.movimentos.virar90.normal.execucao;

// Realinhar = arredondar(virar 90° × ângulo ÷ 90). Leve: valor fixo.
export const tempoRealinhar = (f: Pick<Ficha, 'movimentos'>, graus: number, config: Config): Cs => {
  if (graus <= 1e-9) return 0;
  if (config.escolhas.realinhar === 'leve') return config.realinharLeve;
  return arred((virar90(f) * graus) / 90);
};

// Ângulo de quem quebra o ângulo de lado a uma distância.
export const anguloQuebra = (distancia: number, lateral = 0.5) => (Math.atan(lateral / distancia) * 180) / Math.PI;

// Que linha da ficha usa um passo, pela direção em relação a para onde o corpo aponta.
export const classificarPasso = (
  pedido: PassoPedido,
  frente: Vetor,
): { tipo: IdMovimento; deslocamento: Vetor } => {
  const diagonal = pedido.direcao.x !== 0 && pedido.direcao.y !== 0;
  const meio = pedido.tamanho === 'meio';
  const deslocamento = escala(pedido.direcao, meio ? 0.5 : 1);
  const ang = anguloEntre(pedido.direcao, frente);
  const frenteSim = ang <= 45 + 1e-6;
  const tras = ang >= 135 - 1e-6;
  if (meio) {
    if (tras) return { tipo: 'meioPassoRecuo', deslocamento };
    if (ang < 1e-6) return { tipo: 'meioPassoAvanco', deslocamento };
    // Meio passo para o lado ou na diagonal até o vértice.
    return { tipo: 'quebrarAngulo', deslocamento };
  }
  if (frenteSim) {
    // Diagonal para a frente usa a linha "1,5 quadrado" da ficha.
    return { tipo: diagonal ? 'passoAvanco15' : 'passoAvanco', deslocamento };
  }
  // Recuo ou lateral na diagonal: linha própria da ficha (execução e retomada × 1,5).
  if (tras) return { tipo: diagonal ? 'passoRecuoDiagonal' : 'passoRecuo', deslocamento };
  return { tipo: diagonal ? 'passoLateralDiagonal' : 'passoLateral', deslocamento };
};

/** Arena e meio corpo de quem anda (sai dos quadrados ocupados da criatura). */
export interface Paredes {
  arena: Config['arena'];
  meio: number;
}
export const paredesDe = (config: Config, f: Pick<Ficha, 'corpo'>): Paredes => ({ arena: config.arena, meio: f.corpo.quadrados.largura / 2 });

export const dentroDaArena = (p: Vetor, w: Paredes) =>
  p.x >= w.meio - 1e-9 && p.y >= w.meio - 1e-9 && p.x <= w.arena.largura - w.meio + 1e-9 && p.y <= w.arena.altura - w.meio + 1e-9;

// Espaço livre de um ponto até a parede, numa direção, descontando o meio corpo.
export const espacoAteParede = (p: Vetor, dir: Vetor, w: Paredes) => {
  const d = unitario(dir);
  const limites: number[] = [];
  if (d.x > 1e-9) limites.push((w.arena.largura - p.x) / d.x);
  if (d.x < -1e-9) limites.push(-p.x / d.x);
  if (d.y > 1e-9) limites.push((w.arena.altura - p.y) / d.y);
  if (d.y < -1e-9) limites.push(-p.y / d.y);
  return Math.min(...limites) - w.meio;
};
