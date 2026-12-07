// Apoio para o jogador declarar ações: direções relativas ao inimigo e textos curtos.
// Lógica pura, a tela só usa.

import { oitoDirecoes } from './controladores/roteiro.ts';
import { girar, sub } from './espaco.ts';
import type { Acao, Categoria, Detalhe, Motivo, Vetor, Visao } from './tipos.ts';

/** As 8 direções, em relação a onde ele sabe que o inimigo está. Graus: positivo gira para a esquerda. */
export const DIRECOES_RELATIVAS = [
  { id: 'frenteEsquerda', nome: 'Frente e esquerda', seta: '↖', graus: 45 },
  { id: 'frente', nome: 'Frente', seta: '↑', graus: 0 },
  { id: 'frenteDireita', nome: 'Frente e direita', seta: '↗', graus: -45 },
  { id: 'esquerda', nome: 'Esquerda', seta: '←', graus: 90 },
  { id: 'direita', nome: 'Direita', seta: '→', graus: -90 },
  { id: 'trasEsquerda', nome: 'Trás e esquerda', seta: '↙', graus: 135 },
  { id: 'tras', nome: 'Trás', seta: '↓', graus: 180 },
  { id: 'trasDireita', nome: 'Trás e direita', seta: '↘', graus: -135 },
] as const;

export type DirecaoRelativa = (typeof DIRECOES_RELATIVAS)[number]['id'];

/** Direção no grid (cada eixo -1, 0 ou 1) para um passo relativo ao inimigo. */
export const direcaoRelativa = (v: Visao, rel: DirecaoRelativa): Vetor => {
  const frente = oitoDirecoes(sub(v.inimigo.pos, v.eu.pos));
  const graus = DIRECOES_RELATIVAS.find((d) => d.id === rel)!.graus;
  return oitoDirecoes(girar(frente, graus));
};

/** Pergunta ao jogador em toda chamada, menos nos lembretes internos do roteiro. */
export const perguntarAoJogador = (v: Visao) => v.motivos.some((m) => m.tipo !== 'lembrete');

const fmt = (n: number) => String(Math.round(n * 100) / 100).replace('.', ',');

const CATEGORIA: Record<Categoria, string> = {
  golpe: 'vem um golpe',
  deslocamento: 'está se deslocando',
  virar: 'está virando',
  defesa: 'mexeu na defesa',
  troca: 'está trocando de arma',
  cancelamento: 'desfez a armação',
};
const PARTE: Record<string, string> = { pernas: 'pernas', bracos: 'braços', tronco: 'tronco' };
const LOCAL: Record<string, string> = { tronco: 'tronco', braco: 'braço', perna: 'perna', cabeca: 'cabeça' };
const GRAVIDADE: Record<string, string> = { raspao: 'raspão', leve: 'leve', serio: 'sério', grave: 'grave' };
const RESULTADO: Record<string, string> = { acertou: 'acertou', raspao: 'raspão', defendido: 'foi defendido', errou: 'errou' };

export const textoDetalhe = (d: Detalhe): string => {
  switch (d.categoria) {
    case 'golpe':
      return `${d.golpe} de ${(d.nomeArma ?? d.arma).toLowerCase()}${d.lado ? `, vindo da ${d.lado}` : ''}`;
    case 'deslocamento':
      return `desloca ${fmt(d.tamanho)} quadrado${d.tamanho === 1 ? '' : 's'}`;
    case 'virar':
      return `vira ${d.graus}°`;
    case 'defesa':
      return d.desfazendo ? 'desfaz a defesa' : `defesa contra ${d.golpe}`;
    case 'troca':
      return `troca para ${(d.nomeArma ?? d.arma).toLowerCase()}`;
    case 'cancelamento':
      return `desfez ${d.cancelado}`;
  }
};

export const textoMotivo = (m: Motivo): string => {
  switch (m.tipo) {
    case 'inicio':
      return 'Começo do duelo';
    case 'percebe':
      return `Percebe: ${m.categorias.map((c) => CATEGORIA[c]).join(', ')}`;
    case 've':
      return `Vê: ${m.detalhes.map(textoDetalhe).join(', ')}`;
    case 'parteLivre':
      return m.partes.length > 0 ? `${m.partes.map((p) => PARTE[p] ?? p).join(' e ')} livres` : 'Armação pronta, segurando';
    case 'acordou':
      return 'Acabou a espera';
    case 'lembrete':
      return 'Lembrete';
    case 'resultado':
      return `Seu golpe ${RESULTADO[m.resultado] ?? m.resultado}`;
    case 'defendeu':
      return 'Você defendeu o golpe';
    case 'atingido':
      return `Você foi atingido: ${GRAVIDADE[m.gravidade] ?? m.gravidade} no ${LOCAL[m.local] ?? m.local}`;
  }
};

const textoDirecao = (d: Vetor) => `(${d.x}; ${d.y})`;

/** `nomes`: id da arma → nome, para a troca de arma. */
export const textoAcao = (a: Acao, nomes: Record<string, string> = {}): string => {
  switch (a.tipo) {
    case 'passos':
      return `${a.passos.length > 1 ? `${a.passos.length} passos` : a.passos[0]?.tamanho === 'meio' ? 'Meio passo' : 'Passo'} ${a.passos
        .map((p) => `${p.tamanho === 'meio' ? '½' : ''}${textoDirecao(p.direcao)}`)
        .join(' ')}`;
    case 'virar':
      return `Virar ${a.graus}°`;
    case 'ataque':
      return `${a.golpe === 'estocada' ? 'Estocada' : 'Corte'}${a.lado ? ` da ${a.lado}` : ''}${a.segurar ? ', segurando' : ''}`;
    case 'executar':
      return 'Soltar o golpe';
    case 'realinhar':
      return 'Realinhar';
    case 'cancelar':
      return 'Desfazer o golpe';
    case 'defesa':
      return `Defesa contra ${a.golpe}${a.lado ? ` da ${a.lado}` : ''}`;
    case 'corrigirDefesa':
      return `Corrigir defesa para ${a.golpe}`;
    case 'desfazerDefesa':
      return 'Desfazer a defesa';
    case 'trocarArma':
      return `Trocar para ${(nomes[a.arma] ?? a.arma).toLowerCase()}`;
    case 'esperar':
      return `Esperar ${a.cs}cs`;
    case 'pararEspera':
      return 'Parar de esperar';
    case 'lembrar':
      return `Lembrete no ${a.em}`;
  }
};
