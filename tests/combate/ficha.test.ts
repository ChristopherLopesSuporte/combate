import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { ARMAS_PADRAO } from '../../combate/dados/armas.ts';
import { ESPADACHIM, LANCEIRO } from '../../combate/dados/personagens.ts';
import { contaDaArma, montarFicha } from '../../combate/ficha.ts';
import { errosArma, errosPersonagem, lerArma, type Personagem } from '../../combate/modelo.ts';
import { REGRAS_PADRAO } from '../../combate/regras.ts';
import { arred } from '../../combate/tempo.ts';
import type { Colunas, Ficha, Tempos } from '../../combate/tipos.ts';

// Valores esperados da fase 4 (tempo = base ÷ (1 + nota ÷ 100), arredondado uma vez no fim).

const R = REGRAS_PADRAO;
const ficha = (p: Personagem) => montarFicha(p, ARMAS_PADRAO, R);
const L = ficha(LANCEIRO);
const E = ficha(ESPADACHIM);
const arr = (t: Tempos) => [t.armacao, t.execucao, t.retomada];
const golpe = (f: Ficha, arma: string, g: 'estocada' | 'corte') => arr(f.armas[arma].golpes[g]!.tempos.normal);
const mov = (f: Ficha, id: keyof Ficha['movimentos']) => arr(f.movimentos[id].normal);

test('fase 4: lanceiro (FOR 65, AGI 65, PER 60, HAB 65)', () => {
  assert.deepEqual(golpe(L, 'lanca', 'estocada'), [25, 10, 34]);
  assert.deepEqual(golpe(L, 'espadaCurta', 'estocada'), [28, 12, 29]);
  assert.deepEqual(golpe(L, 'espadaCurta', 'corte'), [32, 20, 33]);
  assert.deepEqual(golpe(L, 'adaga', 'estocada'), [20, 9, 20]);
  assert.deepEqual(['lanca', 'espadaCurta', 'adaga'].map((a) => L.armas[a].defesa.normal.armacao), [16, 10, 9]);
  assert.deepEqual(mov(L, 'passoAvanco'), [7, 14, 10]);
  assert.deepEqual(mov(L, 'passoRecuo'), [9, 19, 14]);
  assert.deepEqual(mov(L, 'passoLateral'), [8, 16, 12]);
  assert.deepEqual(mov(L, 'meioPassoAvanco'), [7, 7, 10]);
  assert.deepEqual(mov(L, 'quebrarAngulo'), [7, 7, 10]);
  assert.equal(L.minimo, 16);
});

test('fase 4: espadachim (FOR 60, AGI 60, PER 80, HAB 70)', () => {
  assert.deepEqual(golpe(E, 'espadaLonga', 'estocada'), [32, 13, 32]);
  assert.deepEqual(golpe(E, 'espadaLonga', 'corte'), [35, 21, 35]);
  assert.deepEqual(golpe(E, 'adaga', 'estocada'), [19, 9, 19]);
  assert.deepEqual(['espadaLonga', 'adaga'].map((a) => E.armas[a].defesa.normal.armacao), [12, 9]);
  assert.deepEqual(mov(E, 'passoAvanco'), [8, 14, 11]);
  assert.deepEqual(mov(E, 'passoRecuo'), [9, 19, 14]);
  assert.equal(E.minimo, 14);
});

test('fase 4: fazendeiro (FOR 20, AGI 20, HAB 0) com lança: FOR mínima 22, penalidade 1,1', () => {
  const fazendeiro: Personagem = { ...LANCEIRO, id: 'fazendeiro', nome: 'Fazendeiro', atributos: { FOR: 20, AGI: 20, PER: 0, INT: 0 }, hab: {}, armas: [{ arma: 'lanca' }] };
  const lanca = ARMAS_PADRAO.find((a) => a.id === 'lanca')!;
  const c = contaDaArma(fazendeiro, lanca, false, R);
  assert.equal(arred(c.forMinima * 100) / 100, 22);
  assert.equal(arred(c.penalidade * 100) / 100, 1.1);
  assert.deepEqual(golpe(ficha(fazendeiro), 'lanca', 'estocada'), [45, 15, 62]);
});

test('fase 4: espadachim com a espada longa numa mão: 39/16/39, alcance máximo + 0,5', () => {
  const umaMao: Personagem = { ...ESPADACHIM, armas: [{ arma: 'espadaLonga', umaMao: true }] };
  const f = ficha(umaMao);
  assert.deepEqual(golpe(f, 'espadaLonga', 'estocada'), [39, 16, 39]);
  assert.deepEqual(f.armas.espadaLonga.golpes.estocada!.alcance, [1.5, 4]);
  // FOR mínima dobra: 1,5 kg numa mão × 20 = 30.
  assert.equal(contaDaArma(umaMao, ARMAS_PADRAO.find((a) => a.id === 'espadaLonga')!, true, R).forMinima, 30);
});

test('peso por mão escolhe o Corpo: até 1 kg AGI, até 2 kg média, acima FOR', () => {
  const p: Personagem = { ...LANCEIRO, atributos: { FOR: 100, AGI: 0, PER: 0, INT: 0 } };
  const regra = (peso: number, maos: 1 | 2) => contaDaArma(p, { ...ARMAS_PADRAO[0], peso, maos }, false, R);
  assert.equal(regra(1, 1).corpo, 0);
  assert.equal(regra(2, 1).corpo, 50);
  assert.equal(regra(2.2, 1).corpo, 100);
  assert.equal(regra(2.2, 2).corpo, 50);
});

test('atributo sem teto: 200 divide por 3 e 900 por 10', () => {
  const p = (n: number): Personagem => ({ ...LANCEIRO, atributos: { FOR: n, AGI: n, PER: n, INT: 0 }, hab: { lanca: n, espadaCurta: n, adaga: n } });
  assert.deepEqual(golpe(ficha(p(200)), 'adaga', 'estocada'), [11, 5, 11]);
  assert.deepEqual(golpe(ficha(p(900)), 'adaga', 'estocada'), [arred(3.3), arred(1.5), arred(3.3)]);
});

test('ferimento × 1,10 / 1,25 / 1,50 sobre o valor sem arredondar, execução igual', () => {
  const c: Colunas<Tempos> = L.armas.lanca.golpes.estocada!.tempos;
  // 41 ÷ 1,65 = 24,85 e 56 ÷ 1,65 = 33,94
  assert.deepEqual(arr(c.leve), [arred((41 / 1.65) * 1.1), 10, arred((56 / 1.65) * 1.1)]);
  assert.deepEqual(arr(c.serio), [31, 10, 42]);
  assert.deepEqual(arr(c.grave), [37, 10, 51]);
  // Sobre o arredondado daria 25 × 1,25 = 31,25 → 31 e 34 × 1,5 = 51: aqui coincide, a conta é a do valor exato.
});

test('perfuração = espessura do alvo × execução ÷ percurso, sem arredondar a execução', () => {
  const g = L.armas.lanca.golpes.estocada!;
  // Execução exata 16 ÷ 1,65 = 9,697; ÷ 2 quadrados; × 0,5 = 2,42 → 2.
  assert.equal(arred(E.corpo.espessura * g.porQuadrado!), 2);
  assert.equal(arred(0.5 * E.armas.espadaLonga.golpes.estocada!.porQuadrado!), 3);
  assert.equal(arred(0.5 * L.armas.espadaCurta.golpes.estocada!.porQuadrado!), 6);
});

test('corte: tempos da área seguem a execução calculada (longa escrita para 24cs)', () => {
  const area = E.armas.espadaLonga.golpes.corte!.area!;
  const f = 33 / 1.6 / 24;
  assert.equal(area[0].t, arred(1 * f));
  assert.equal(area[4].t, arred(23 * f));
  assert.equal(area[0].travessia, arred(8 * f));
  // Curta do lanceiro: execução exata 20,0 para uma tabela de 20cs. Fica igual.
  assert.deepEqual(L.armas.espadaCurta.golpes.corte!.area!.map((c) => c.t), [5, 10, 15]);
});

test('bases dos outros movimentos voltam ao valor do lanceiro', () => {
  assert.deepEqual(mov(L, 'passoAvanco15'), [9, 21, 14]);
  assert.deepEqual(mov(L, 'meioPassoRecuo'), [9, 10, 14]);
  assert.deepEqual(mov(L, 'trocarArma'), [18, 0, 36]);
  assert.deepEqual(mov(L, 'virar90'), [0, 36, 0]);
  assert.deepEqual(mov(L, 'salto'), [22, 18, 20]);
  assert.deepEqual(mov(L, 'jogarNoChao'), [0, 20, 25]);
  assert.deepEqual(mov(L, 'corrida'), [19, 7, 0]);
  assert.deepEqual(mov(L, 'passoRapido'), [0, 28, 0]);
});

test('validação: os dados padrão passam e o erro diz onde está', () => {
  const ids = ARMAS_PADRAO.map((a) => a.id);
  for (const a of ARMAS_PADRAO) assert.deepEqual(errosArma(a, a.id), []);
  for (const p of [LANCEIRO, ESPADACHIM]) assert.deepEqual(errosPersonagem(p, p.id, ids), []);
  const ruim = { ...ARMAS_PADRAO[0], peso: -1, maos: 3, ataques: [{ ...ARMAS_PADRAO[0].ataques[0], alcance: [5, 2] }] };
  const erros = errosArma(ruim, 'lança');
  assert.ok(erros.some((e) => e.startsWith('lança.peso:')), erros.join('\n'));
  assert.ok(erros.some((e) => e.startsWith('lança.maos:')));
  assert.ok(erros.some((e) => e.startsWith('lança.ataques[0].alcance:')));
  assert.throws(() => lerArma(ruim, 'lança'), /lança\.peso/);
  const p = { ...LANCEIRO, armas: [{ arma: 'machado' }], atributos: { FOR: 'forte' }, roteiro: { ...LANCEIRO.roteiro, distancia: 'longe' } };
  const ep = errosPersonagem(p, 'lanceiro', ids);
  assert.ok(ep.some((e) => e.startsWith('lanceiro.armas[0].arma:')), ep.join('\n'));
  assert.ok(ep.some((e) => e.startsWith('lanceiro.atributos.FOR:')));
  assert.ok(ep.some((e) => e.startsWith('lanceiro.roteiro.distancia:')));
});

test('o motor não conhece personagem nem arma pelo nome, nem tabela de números', () => {
  const pasta = new URL('../../combate/', import.meta.url);
  const proibido = /lanceiro|espadachim|\bARMAS\b|PERSONAGENS|espadaLonga|espadaCurta|'lanca'|'adaga'|espessuraCorpo/;
  for (const nome of ['motor.ts', 'quadro.ts', 'declarar.ts', 'espaco.ts', 'resolucao.ts', 'percepcao.ts', 'geometria.ts', 'registro.ts', 'controladores/roteiro.ts']) {
    const texto = readFileSync(new URL(nome, pasta), 'utf8');
    assert.ok(!proibido.test(texto), `${nome} cita ${texto.match(proibido)?.[0]}`);
  }
  assert.ok(readdirSync(pasta).includes('ficha.ts'));
});
