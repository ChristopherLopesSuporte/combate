// Montagem do duelo: dois personagens da biblioteca, posições, semente e arena.
// Lógica pura, usada pela tela e pelo lote em segundo plano.

import type { Biblioteca } from './biblioteca.ts';
import { montarFicha } from './ficha.ts';
import type { LadoDoLote } from './lote.ts';
import type { Ficha, Vetor } from './tipos.ts';

export interface LadoMontado {
  personagem: string;
  pos: Vetor;
}

export interface Montagem {
  a: LadoMontado;
  b: LadoMontado;
  semente: number;
  /** d10 digitados à mão, separados por espaço ou vírgula. Saem antes da semente. */
  dados: string;
  arena: { largura: number; altura: number };
}

export const ARENA_PADRAO = { largura: 20, altura: 10 };
export const ARENA_MAX = 100;

/** Começam no centro de um quadrado (o quadrado 7 vai de 7 a 8), a 6 quadrados um do outro. */
export const POSICOES_PADRAO = { a: { x: 7.5, y: 5.5 }, b: { x: 13.5, y: 5.5 } };

/** Lanceiro x espadachim se existirem, senão os dois primeiros. */
export const montagemPadrao = (b: Biblioteca): Montagem => {
  const ids = b.personagens.map((p) => p.id);
  const a = ids.includes('lanceiro') ? 'lanceiro' : ids[0] ?? '';
  const outro = ids.includes('espadachim') && a !== 'espadachim' ? 'espadachim' : ids.find((id) => id !== a) ?? a;
  return { a: { personagem: a, pos: { ...POSICOES_PADRAO.a } }, b: { personagem: outro, pos: { ...POSICOES_PADRAO.b } }, semente: 1, dados: '', arena: { ...ARENA_PADRAO } };
};

// Segunda cor quando os dois lados têm a mesma.
const CORES_RESERVA = ['#1d4ed8', '#b91c1c', '#15803d', '#a16207', '#7e22ce'];

export const errosArena = (arena: Montagem['arena']): string[] => {
  const erros: string[] = [];
  for (const k of ['largura', 'altura'] as const) {
    const v = arena[k];
    if (!Number.isInteger(v) || v < 2 || v > ARENA_MAX) erros.push(`arena: ${k} precisa ser um número inteiro de 2 a ${ARENA_MAX}`);
  }
  return erros;
};

/** Personagem que sumiu da biblioteca: cai no primeiro (lado a) ou no segundo (lado b). */
export const personagemDoLado = (b: Biblioteca, m: Montagem, lado: 'a' | 'b') => {
  const id = m[lado].personagem;
  return b.personagens.find((p) => p.id === id) ?? b.personagens[lado === 'a' ? 0 : 1] ?? b.personagens[0];
};

/** Monta os dois lados. Mesmo personagem dos dois lados: o lado b ganha id, nome e cor próprios. */
export const ladosDaMontagem = (b: Biblioteca, m: Montagem): [LadoDoLote, LadoDoLote] => {
  const erros = errosArena(m.arena);
  if (erros.length > 0) throw new Error(erros.join('. '));
  const pa = personagemDoLado(b, m, 'a');
  const pb = personagemDoLado(b, m, 'b');
  if (!pa || !pb) throw new Error('Sem personagens. Crie em Fichas.');
  const fa = montarFicha(pa, b.armas, b.regras);
  let fb: Ficha = montarFicha(pb, b.armas, b.regras);
  if (fb.id === fa.id) {
    let k = 2;
    while (b.personagens.some((p) => p.id === `${fa.id}${k}`)) k++;
    fb = { ...fb, id: `${fa.id}${k}`, nome: `${fb.nome} ${k}` };
  }
  if (fb.cor.toLowerCase() === fa.cor.toLowerCase()) fb = { ...fb, cor: CORES_RESERVA.find((c) => c !== fa.cor.toLowerCase())! };
  return [
    { ficha: fa, roteiro: pa.roteiro, pos: m.a.pos },
    { ficha: fb, roteiro: pb.roteiro, pos: m.b.pos },
  ];
};
