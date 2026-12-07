import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ESPADACHIM, LANCEIRO } from '../../combate/dados/personagens.ts';
import { simularDuelo } from '../../combate/motor.ts';
import { faseEm, instantesDoRegistro, quadroEm, trechosDoMovimento } from '../../combate/quadro.ts';
import type { Acao, Controlador } from '../../combate/tipos.ts';

const fixo = (inicio: Acao[], reage?: Acao[]): Controlador => ({
  decidir: (v) =>
    v.motivos.some((m) => m.tipo === 'inicio') ? inicio : reage && v.motivos.some((m) => m.tipo === 'percebe') ? reage : undefined,
});
const PASSO = (x: number): Acao => ({ tipo: 'passos', passos: [{ direcao: { x, y: 0 }, tamanho: 'inteiro' }] });

// Teste 1 do documento, 4 quadrados para a direita: lanceiro no 5, espadachim no 11.
// d10: 1 para o espadachim (vê no 0 + 22), 10 para o lanceiro (vê o recuo no 14 + 40 = 54).
const consequencias = () =>
  simularDuelo(
    [
      { dados: LANCEIRO, controlador: fixo([PASSO(1), { tipo: 'ataque', golpe: 'estocada' }]), pos: { x: 5, y: 5 } },
      { dados: ESPADACHIM, controlador: fixo([], [PASSO(1)]), pos: { x: 11, y: 5 } },
    ],
    { dados: [1, 10] },
  );

test('quadro: fase da estocada pelos instantes do motor (armação até 24, execução até 34)', () => {
  const res = consequencias();
  const estocada = res.movimentos.find((m) => m.tipo === 'ataque')!;
  assert.equal(faseEm(estocada, 23), 'armacao');
  assert.equal(faseEm(estocada, 24), 'execucao');
  assert.equal(faseEm(estocada, 34), 'retomada');
  assert.equal(faseEm(estocada, 68), null);
});

test('quadro: a ponta da estocada anda na linha (3,5 + 0,2 por cs a partir do 6)', () => {
  // Lanceiro chegou no 6 no 21. No 27: 6 + 3,5 + 0,2 × 3 = 10,1.
  const q = quadroEm(consequencias(), 27);
  const a = q.areas.find((x) => x.golpe === 'estocada');
  assert.ok(a && a.golpe === 'estocada');
  assert.equal(a.de.x, 9.5);
  assert.equal(a.ate.x, 11.5);
  assert.ok(Math.abs(a.ponta!.x - 10.1) < 1e-9);
});

test('quadro modo jogador: posição do outro para no começo do passo que ainda não viu', () => {
  const res = consequencias();
  // Real: o espadachim recua de 11 para 12 (execução 23 a 41).
  assert.equal(quadroEm(res, 45).pecas[1].pos.x, 12);
  const q = quadroEm(res, 45, 'lanceiro');
  assert.deepEqual(q.pecas[1].pos, { x: 11, y: 5 });
  assert.equal(q.pecas[1].conhecida, true);
  assert.equal(quadroEm(res, 54, 'lanceiro').pecas[1].pos.x, 12);
  // Movimentos do outro não aparecem com fase no modo jogador.
  assert.ok(!quadroEm(res, 35, 'lanceiro').movimentos.some((m) => m.quem === 'espadachim'));
  // O espadachim vê a estocada no 22 e só então vê a área dela, sem saber se já executa (sem ponta).
  assert.equal(quadroEm(res, 21, 'espadachim').areas.length, 0);
  assert.equal(quadroEm(res, 22, 'espadachim').areas.length, 1);
  const vista = quadroEm(res, 27, 'espadachim').areas[0];
  assert.ok(vista.golpe === 'estocada' && vista.fase === 'armacao' && vista.ponta === undefined);
  assert.equal(quadroEm(res, 34, 'espadachim').areas.length, 0);
});

test('quadro: corte da espada longa, quadrados que a lâmina já passou, está passando e ainda não chegou', () => {
  const res = simularDuelo(
    [
      { dados: LANCEIRO, controlador: fixo([]), pos: { x: 6, y: 5 } },
      { dados: ESPADACHIM, controlador: fixo([{ tipo: 'ataque', golpe: 'corte' }]), pos: { x: 8, y: 5 } },
    ],
    {},
  );
  // Execução no 44. No 56, 12cs dentro: o quadrado do meio a 2,0 (12, travessia 6) está passando.
  const a = quadroEm(res, 56).areas[0];
  assert.ok(a && a.golpe === 'corte');
  const meio = a.caixas.find((c) => c.t === 12 && Math.abs(c.cantos[0].x - 6.25) < 1e-9)!;
  assert.equal(meio.estado, 'passando');
  assert.deepEqual(
    meio.cantos.map((p) => [p.x, p.y]),
    [
      [6.25, 4.5],
      [5.75, 4.5],
      [5.75, 5.5],
      [6.25, 5.5],
    ].map(([x, y]) => [x, y]),
  );
  assert.equal(a.caixas.find((c) => c.t === 4)!.estado, 'passou');
  assert.equal(a.caixas.find((c) => c.t === 20)!.estado, 'falta');
});

test('quadro: instantes para o passo a passo, modo jogador vê menos', () => {
  const res = consequencias();
  const todos = instantesDoRegistro(res);
  const dele = instantesDoRegistro(res, 'lanceiro');
  assert.ok(todos.includes(23) && !dele.includes(23), 'execução do espadachim no 23 é só dele');
  assert.ok(dele.every((t) => todos.includes(t)));
});

test('quadro: trechos por fase para a linha do tempo do corpo', () => {
  const res = consequencias();
  const estocada = res.movimentos.find((m) => m.tipo === 'ataque')!;
  assert.deepEqual(trechosDoMovimento(estocada, res.fim!.t), [
    { fase: 'armacao', de: 0, ate: 24 },
    { fase: 'execucao', de: 24, ate: 34 },
    { fase: 'retomada', de: 34, ate: 68 },
  ]);
  assert.deepEqual(estocada.partes, ['bracos']);
});
