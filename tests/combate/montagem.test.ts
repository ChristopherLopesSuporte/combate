import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bibliotecaPadrao } from '../../combate/biblioteca.ts';
import { criarRoteiro } from '../../combate/controladores/roteiro.ts';
import { duelarRoteiros, resumoEmTexto, rodarLote } from '../../combate/lote.ts';
import { ladosDaMontagem, montagemPadrao } from '../../combate/montagem.ts';
import { simularDuelo } from '../../combate/motor.ts';

const montar = (mudar: (m: ReturnType<typeof montagemPadrao>) => void = () => {}) => {
  const b = bibliotecaPadrao();
  const m = montagemPadrao(b);
  mudar(m);
  return { b, m };
};

test('4c: qualquer par, nomes e cores vêm da ficha', () => {
  const { b, m } = montar((m) => {
    m.a.personagem = 'espadachim';
    m.b.personagem = 'lanceiro';
  });
  const [a, c] = ladosDaMontagem(b, m);
  assert.equal(a.ficha.nome, 'Espadachim');
  assert.equal(c.ficha.cor, b.personagens.find((p) => p.id === 'lanceiro')!.cor);
  const r = duelarRoteiros([a, c], 3, { arena: m.arena });
  assert.deepEqual(
    r.lutadores.map((l) => l.id),
    ['espadachim', 'lanceiro'],
  );
});

test('4c: mesmo personagem dos dois lados ganha id, nome e cor próprios', () => {
  const { b, m } = montar((m) => (m.b.personagem = m.a.personagem));
  const [a, c] = ladosDaMontagem(b, m);
  assert.equal(c.ficha.id, `${a.ficha.id}2`);
  assert.equal(c.ficha.nome, `${a.ficha.nome} 2`);
  assert.notEqual(c.ficha.cor, a.ficha.cor);
  const r = duelarRoteiros([a, c], 1, { arena: m.arena });
  assert.ok(r.fim);
});

test('4c: personagem que sumiu cai no primeiro ou no segundo da lista', () => {
  const { b, m } = montar((m) => {
    m.a.personagem = 'naoExiste';
    m.b.personagem = 'tambemNao';
  });
  const [a, c] = ladosDaMontagem(b, m);
  assert.equal(a.ficha.id, b.personagens[0].id);
  assert.equal(c.ficha.id, b.personagens[1].id);
});

test('4c: arena configurável, fora dela e tamanho errado dão erro', () => {
  // Arena maior: posição que não cabia na de 20 x 10 cabe na de 40 x 12.
  const { b, m } = montar((m) => {
    m.arena = { largura: 40, altura: 12 };
    m.a.pos = { x: 25, y: 11 };
    m.b.pos = { x: 31, y: 11 };
  });
  const r = duelarRoteiros(ladosDaMontagem(b, m), 1, { arena: m.arena });
  assert.ok(r.fim);
  assert.throws(() => duelarRoteiros(ladosDaMontagem(b, m), 1), /fora da arena de 20 x 10/);
  assert.throws(() => ladosDaMontagem(b, { ...m, arena: { largura: 1.5, altura: 10 } }), /largura precisa ser um número inteiro/);
});

test('4c: o motor recusa corpo maior que 1 x 1 e ids iguais', () => {
  const { b, m } = montar();
  const [a, c] = ladosDaMontagem(b, m);
  const grande = { ...a.ficha, corpo: { ...a.ficha.corpo, quadrados: { largura: 2, comprimento: 2 } } };
  const lutador = (f: typeof a.ficha, outro: typeof a.ficha, pos: { x: number; y: number }) => ({
    ficha: f,
    pos,
    controlador: criarRoteiro(a.roteiro, { eu: f, inimigo: outro }),
  });
  assert.throws(() => simularDuelo([lutador(grande, c.ficha, a.pos), lutador(c.ficha, grande, c.pos)]), /2 x 2 ainda não suportado no duelo/);
  assert.throws(() => simularDuelo([lutador(a.ficha, a.ficha, a.pos), lutador(a.ficha, a.ficha, c.pos)]), /mesmo id/);
});

test('4c: resumo do lote separa raspão, gravidade e recusas por motivo', () => {
  const { b, m } = montar();
  let avancos = 0;
  const r = rodarLote({ n: 6, semente: 1, lados: ladosDaMontagem(b, m), config: { arena: m.arena }, aoAvancar: () => avancos++ });
  assert.equal(avancos, 6);
  for (const l of r.lados) {
    const causou = l.causou.leve + l.causou.serio + l.causou.grave;
    assert.equal(causou, l.resultados.ferimento);
    const outro = r.lados.find((x) => x !== l)!;
    assert.equal(l.resultados.raspao, outro.levou.raspao);
    assert.equal(causou, outro.levou.leve + outro.levou.serio + outro.levou.grave);
    for (const motivo of Object.keys(l.recusas)) assert.ok(!/ em \(/.test(motivo), motivo);
  }
  const texto = resumoEmTexto(r);
  assert.match(texto, /raspão \d+/);
  assert.match(texto, /recusas: \d+/);
});
