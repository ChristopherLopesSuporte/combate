import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bibliotecaPadrao } from '../../combate/biblioteca.ts';
import { armaNaMaoEm, empunhaduraEm } from '../../combate/empunhadura.ts';
import { direitaDe, prod, sub } from '../../combate/espaco.ts';
import { duelarRoteiros } from '../../combate/lote.ts';
import { ladosDaMontagem, montagemPadrao } from '../../combate/montagem.ts';
import { simularDuelo, type ResultadoDuelo } from '../../combate/motor.ts';
import type { Acao, Controlador } from '../../combate/tipos.ts';
import { quadroEm } from '../../combate/quadro.ts';

const b = bibliotecaPadrao();
const m = montagemPadrao(b);
const duelos: ResultadoDuelo[] = [];
for (let s = 1; s <= 12; s++) duelos.push(duelarRoteiros(ladosDaMontagem(b, m), s, { arena: m.arena }));

const ataques = (golpe: string) =>
  duelos.flatMap((r) => r.movimentos.filter((x) => x.tipo === 'ataque' && x.golpe === golpe && x.linha && x.inicioExecucao !== undefined).map((x) => ({ r, x })));

test('a ponta da estocada desenhada é a ponta do motor', () => {
  const lista = ataques('estocada');
  assert.ok(lista.length > 0);
  for (const { r, x } of lista.slice(0, 20)) {
    const t = Math.floor((x.inicioExecucao! + x.fimExecucao) / 2);
    const q = quadroEm(r, t);
    const area = q.areas.find((a) => a.movimento === x.id);
    const peca = q.pecas.find((p) => p.id === x.quem)!;
    assert.ok(area?.golpe === 'estocada' && area.ponta);
    assert.ok(peca.arma);
    assert.ok(Math.abs(peca.arma.ponta.x - area.ponta.x) < 1e-9 && Math.abs(peca.arma.ponta.y - area.ponta.y) < 1e-9);
  }
});

test('na armação da estocada a arma recua: a ponta chega ao alcance mínimo', () => {
  const { r, x } = ataques('estocada')[0];
  const l = r.lutadores.find((y) => y.id === x.quem)!;
  const arma = l.ficha.armas[x.arma!];
  const fim = empunhaduraEm(r, l, x.fimArmacao - 1)!;
  const guarda = empunhaduraEm(r, l, x.inicio)!;
  const mira = x.mira!;
  const alcance = arma.golpes.estocada!.alcance!;
  const dist = (p: { x: number; y: number }, c: { x: number; y: number }) => prod(sub(p, c), mira);
  // Guarda: mão à frente. Fim da armação: mão mais atrás que na guarda.
  const c0 = quadroEm(r, x.inicio).pecas.find((p) => p.id === x.quem)!.pos;
  const c1 = quadroEm(r, x.fimArmacao - 1).pecas.find((p) => p.id === x.quem)!.pos;
  assert.ok(dist(fim.cabo, c1) < dist(guarda.cabo, c0));
  assert.ok(Math.abs(dist(fim.ponta, c1) - alcance[0]) < 0.2);
});

test('o corte varre do lado escolhido para o outro', () => {
  const lista = ataques('corte');
  assert.ok(lista.length > 0);
  for (const { r, x } of lista.slice(0, 10)) {
    const l = r.lutadores.find((y) => y.id === x.quem)!;
    const sinal = (x.lado ?? 'direita') === 'direita' ? 1 : -1;
    const lado = (t: number) => {
      const e = empunhaduraEm(r, l, t)!;
      const c = quadroEm(r, t).pecas.find((p) => p.id === x.quem)!.pos;
      return sinal * prod(sub(e.ponta, c), direitaDe(x.linha!.dir));
    };
    assert.ok(lado(x.linha!.t0) > 0, 'começa do lado escolhido');
    assert.ok(lado(x.fimExecucao - 1) < 0, 'termina do outro lado');
  }
});

test('durante a troca não tem arma na mão, depois tem a nova', () => {
  // Os roteiros padrão não trocam: o lanceiro troca para a adaga no início, o outro fica parado.
  const fixo = (inicio: Acao[]): Controlador => ({ decidir: (v) => (v.motivos.some((x) => x.tipo === 'inicio') ? inicio : undefined) });
  const [a, c] = ladosDaMontagem(b, m);
  const r = simularDuelo(
    [
      { ficha: a.ficha, pos: a.pos, controlador: fixo([{ tipo: 'trocarArma', arma: 'adaga' }]) },
      { ficha: c.ficha, pos: c.pos, controlador: fixo([]) },
    ],
    { config: { arena: m.arena, limiteCs: 300 } },
  );
  const x = r.movimentos.find((y) => y.tipo === 'troca')!;
  assert.equal(x.armaNova, 'adaga');
  const l = r.lutadores.find((y) => y.id === x.quem)!;
  assert.equal(armaNaMaoEm(r, l, x.inicio + 1), null);
  assert.equal(armaNaMaoEm(r, l, x.fimRetomada)?.id, x.armaNova);
});

test('cada ferimento pinta uma parte do boneco e marca o ponto', () => {
  for (const r of duelos) {
    if (!r.fim) continue;
    const q = quadroEm(r, r.fim.t);
    for (const p of q.pecas) {
      const l = r.lutadores.find((y) => y.id === p.id)!;
      assert.equal(p.feridas.length, l.ferimentos.length);
      for (const [k, f] of p.feridas.entries()) assert.ok(f.parte.startsWith(l.ferimentos[k].local));
    }
    const ultimo = r.registro.entradas.filter((e) => e.evento === 'ferimento').at(-1);
    if (ultimo) assert.ok(quadroEm(r, ultimo.t).golpes.some((g) => g.t === ultimo.t && g.parte));
  }
});
