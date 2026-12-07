import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG_PADRAO, comConfig } from '../../combate/config.ts';
import { ESPADACHIM, LANCEIRO } from '../../combate/dados/playtest.ts';
import { anguloQuebra, tempoRealinhar } from '../../combate/espaco.ts';
import { caixaDoCorte } from '../../combate/geometria.ts';
import { faixaPercepcao, tempoVe } from '../../combate/percepcao.ts';
import { gravidade, nivelDoLocal } from '../../combate/resolucao.ts';
import type { Colunas, Ficha, Tempos } from '../../combate/tipos.ts';

// Testes 4 a 7 da seção 9 do prompt, com os números do documento de regras.

test('4. faixas de percepção: lanceiro 16 / 26 a 40, espadachim 14 / 22 a 35', () => {
  assert.deepEqual(faixaPercepcao(LANCEIRO, CONFIG_PADRAO), { percebe: 16, veMin: 26, veMax: 40 });
  assert.deepEqual(faixaPercepcao(ESPADACHIM, CONFIG_PADRAO), { percebe: 14, veMin: 22, veMax: 35 });
  // Exemplo do documento: espadachim rola 4 → 14 × 19 ÷ 10 = 26,6 → 27.
  assert.equal(tempoVe(ESPADACHIM, 4, CONFIG_PADRAO), 27);
});

test('5. realinhar: a fórmula reproduz a tabela do documento (distâncias 1 a 5)', () => {
  // Distância | lanceiro | espadachim
  const tabela: [number, number, number][] = [
    [1, 11, 10],
    [2, 6, 5],
    [3, 4, 4],
    [4, 3, 3],
    [5, 2, 2],
  ];
  for (const [d, lanc, esp] of tabela) {
    const ang = anguloQuebra(d);
    assert.equal(tempoRealinhar(LANCEIRO, ang, CONFIG_PADRAO), lanc, `lanceiro, distância ${d}`);
    assert.equal(tempoRealinhar(ESPADACHIM, ang, CONFIG_PADRAO), esp, `espadachim, distância ${d}`);
  }
  // Ângulos arredondados da tabela: 27°, 14°, 9°, 7°, 6°.
  assert.deepEqual([1, 2, 3, 4, 5].map((d) => Math.round(anguloQuebra(d))), [27, 14, 9, 7, 6]);
  // Versão leve: sempre 4.
  assert.equal(tempoRealinhar(LANCEIRO, anguloQuebra(1), comConfig({ escolhas: { realinhar: 'leve' } })), 4);
});

// Fichas do documento, linha a linha: Normal / Leve / Sério / Grave como armação, execução, retomada.
type Linha = [string, (p: Ficha) => Colunas<Tempos>, number[][]];
const def = (arma: string) => (p: Ficha): Colunas<Tempos> => {
  const d = p.armas[arma].defesa;
  const c = (n: keyof typeof d) => ({ ...d[n], execucao: 0 });
  return { normal: c('normal'), leve: c('leve'), serio: c('serio'), grave: c('grave') };
};
const golpe = (arma: string, g: 'estocada' | 'corte') => (p: Ficha) => p.armas[arma].golpes[g]!.tempos;

const FICHA_LANCEIRO: Linha[] = [
  ['Passo de avanço', (p) => p.movimentos.passoAvanco, [[7, 14, 10], [8, 14, 11], [9, 14, 13], [11, 14, 15]]],
  ['Passo de recuo', (p) => p.movimentos.passoRecuo, [[9, 19, 14], [10, 19, 15], [11, 19, 18], [14, 19, 21]]],
  ['Passo lateral', (p) => p.movimentos.passoLateral, [[8, 16, 12], [9, 16, 13], [10, 16, 15], [12, 16, 18]]],
  ['Quebrar o ângulo', (p) => p.movimentos.quebrarAngulo, [[7, 7, 10], [8, 7, 11], [9, 7, 13], [11, 7, 15]]],
  ['Lança (estocada)', golpe('lanca', 'estocada'), [[24, 10, 34], [26, 10, 37], [30, 10, 43], [36, 10, 51]]],
  ['Espada curta (estocada)', golpe('espadaCurta', 'estocada'), [[28, 12, 29], [31, 12, 32], [35, 12, 36], [42, 12, 44]]],
  ['Espada curta (corte)', golpe('espadaCurta', 'corte'), [[32, 20, 33], [35, 20, 36], [40, 20, 41], [48, 20, 50]]],
  ['Adaga', golpe('adaga', 'estocada'), [[20, 9, 20], [22, 9, 22], [25, 9, 25], [30, 9, 30]]],
  ['Defesa com lança', def('lanca'), [[16, 0, 16], [18, 0, 18], [20, 0, 20], [24, 0, 24]]],
  ['Defesa com adaga', def('adaga'), [[9, 0, 9], [10, 0, 10], [11, 0, 11], [14, 0, 14]]],
];

const FICHA_ESPADACHIM: Linha[] = [
  ['Passo de avanço', (p) => p.movimentos.passoAvanco, [[6, 13, 10], [7, 13, 11], [8, 13, 13], [9, 13, 15]]],
  ['Passo de recuo', (p) => p.movimentos.passoRecuo, [[9, 18, 13], [10, 18, 14], [11, 18, 16], [14, 18, 20]]],
  ['Passo lateral', (p) => p.movimentos.passoLateral, [[8, 15, 11], [9, 15, 12], [10, 15, 14], [12, 15, 17]]],
  ['Quebrar o ângulo', (p) => p.movimentos.quebrarAngulo, [[6, 7, 10], [7, 7, 11], [8, 7, 13], [9, 7, 15]]],
  ['Espada longa (estocada)', golpe('espadaLonga', 'estocada'), [[40, 15, 40], [44, 15, 44], [50, 15, 50], [60, 15, 60]]],
  ['Espada longa (corte)', golpe('espadaLonga', 'corte'), [[44, 24, 44], [48, 24, 48], [55, 24, 55], [66, 24, 66]]],
  ['Adaga', golpe('adaga', 'estocada'), [[20, 9, 20], [22, 9, 22], [25, 9, 25], [30, 9, 30]]],
  ['Defesa com espada longa', def('espadaLonga'), [[12, 0, 12], [13, 0, 13], [15, 0, 15], [18, 0, 18]]],
  ['Defesa com adaga', def('adaga'), [[9, 0, 9], [10, 0, 10], [11, 0, 11], [14, 0, 14]]],
];

test('6. fichas: a fórmula de ferimento reproduz todas as linhas do documento', () => {
  const niveis = ['normal', 'leve', 'serio', 'grave'] as const;
  for (const [p, ficha] of [[LANCEIRO, FICHA_LANCEIRO], [ESPADACHIM, FICHA_ESPADACHIM]] as const) {
    for (const [nome, base, colunas] of ficha) {
      niveis.forEach((nivel, k) => {
        const tt = base(p)[nivel];
        assert.deepEqual([tt.armacao, tt.execucao, tt.retomada], colunas[k], `${p.nome}, ${nome}, ${nivel}`);
      });
    }
  }
});

test('ferimento: dois na mesma parte sobem um nível. Versão leve: ferido usa Sério', () => {
  const leve = { local: 'braco' as const, nivel: 'leve' as const };
  assert.equal(nivelDoLocal([leve], 'braco', CONFIG_PADRAO), 'leve');
  assert.equal(nivelDoLocal([leve, leve], 'braco', CONFIG_PADRAO), 'serio');
  assert.equal(nivelDoLocal([leve, { local: 'braco', nivel: 'grave' }], 'braco', CONFIG_PADRAO), 'grave');
  const cfgLeve = comConfig({ escolhas: { niveisFerimento: 'leve' } });
  assert.equal(nivelDoLocal([leve], 'braco', cfgLeve), 'serio');
  assert.equal(nivelDoLocal([leve, leve], 'braco', cfgLeve), 'serio');
});

test('7. gravidade da lança: contato 0 / 1 / 2 / 3cs = raspão / leve / sério / grave', () => {
  // Perfuração = espessura (0,5) × execução por quadrado.
  const total = Math.round(LANCEIRO.corpo.espessura * LANCEIRO.armas.lanca.golpes.estocada!.porQuadrado!);
  assert.equal(total, 3);
  assert.deepEqual([0, 1, 2, 3].map((c) => gravidade(c, total)), ['raspao', 'leve', 'serio', 'grave']);
});

test('corte da espada longa: tempos do diagrama e espelho', () => {
  const area = ESPADACHIM.armas.espadaLonga.golpes.corte!.area!;
  const t = (f: number, l: number, vem: 'direita' | 'esquerda' = 'direita') => caixaDoCorte(f, l, area, vem)?.t ?? null;
  // 1,5 |  ]23  [20]  [12]  [4]  1[
  assert.deepEqual([-1.75, -1, 0, 1, 1.75].map((l) => t(1.5, l)), [23, 20, 12, 4, 1]);
  // 2,0 | [18] [12] [6]
  assert.deepEqual([-1, 0, 1].map((l) => t(2, l)), [18, 12, 6]);
  // 2,5 | ]16 [12] 8[
  assert.deepEqual([-0.75, 0, 0.75].map((l) => t(2.5, l)), [16, 12, 8]);
  // 3,0 | [12], nada ao lado
  assert.deepEqual([-1, 0, 1].map((l) => t(3, l)), [null, 12, null]);
  // Fora do alcance
  assert.equal(t(1, 0), null);
  assert.equal(t(3.5, 0), null);
  // Borda entre dois quadrados: o menor tempo. Borda de fora: não atinge.
  assert.equal(t(2, 0.5), 6);
  assert.equal(t(2, 1.5), null);
  // Vindo da esquerda, a tabela espelha.
  assert.equal(t(1.5, 1, 'esquerda'), 20);
  assert.equal(t(1.5, -1, 'esquerda'), 4);
});
