import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bibliotecaPadrao, copia, errosBiblioteca, errosRegras, fichaDe, lerBiblioteca, novoId, reporPadroes, usosDaArma } from '../../combate/biblioteca.ts';
import { REGRAS_PADRAO } from '../../combate/regras.ts';

test('biblioteca padrão é válida e volta igual de um JSON', () => {
  const b = bibliotecaPadrao();
  assert.deepEqual(errosBiblioteca(b), []);
  assert.deepEqual(lerBiblioteca(JSON.parse(JSON.stringify(b))), b);
  assert.deepEqual(errosRegras(REGRAS_PADRAO), []);
});

test('biblioteca: erros com o lugar (id repetido, arma que não existe, regra inválida)', () => {
  const b = copia(bibliotecaPadrao());
  b.armas.push(copia(b.armas[0]));
  b.personagens[0].armas.push({ arma: 'machado' });
  (b.regras as { umaMao: number }).umaMao = 0;
  const erros = errosBiblioteca(b);
  assert.ok(erros.includes('armas: id repetido "lanca"'), erros.join('\n'));
  assert.ok(erros.some((e) => e.startsWith('personagens[0].armas[3].arma:')));
  assert.ok(erros.some((e) => e.startsWith('regras.umaMao:')));
  assert.deepEqual(errosBiblioteca('lixo'), ['o arquivo não é uma biblioteca']);
});

test('id novo sem acento e sem repetir', () => {
  assert.equal(novoId('Espada Longa', []), 'espadaLonga');
  assert.equal(novoId('Espada Longa', ['espadaLonga']), 'espadaLonga2');
  assert.equal(novoId('Maça de ferro', []), 'macaDeFerro');
});

test('repor padrões volta os padrão e mantém os criados', () => {
  const b = copia(bibliotecaPadrao());
  b.armas = b.armas.filter((a) => a.id !== 'adaga');
  b.armas[0].nome = 'Lança mudada';
  b.armas.push({ ...copia(b.armas[0]), id: 'minha', nome: 'Minha' });
  const r = reporPadroes(b, 'armas');
  assert.equal(r.armas.find((a) => a.id === 'lanca')?.nome, 'Lança');
  assert.ok(r.armas.some((a) => a.id === 'adaga'));
  assert.ok(r.armas.some((a) => a.id === 'minha'));
  // Personagens padrão trazem as armas que faltam.
  const semArmas = { ...copia(bibliotecaPadrao()), armas: [], personagens: [] };
  const p = reporPadroes(semArmas, 'personagens');
  assert.deepEqual(errosBiblioteca(p), []);
});

test('quem usa a arma, e ficha montada pela biblioteca', () => {
  const b = bibliotecaPadrao();
  assert.deepEqual(usosDaArma(b, 'adaga'), ['Lanceiro', 'Espadachim']);
  assert.deepEqual(usosDaArma(b, 'lanca'), ['Lanceiro']);
  assert.equal(fichaDe(b, 'espadachim')?.minimo, 14);
  assert.equal(fichaDe(b, 'ninguem'), null);
});
