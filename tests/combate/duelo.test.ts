import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ESPADACHIM, LANCEIRO } from '../../combate/dados/personagens.ts';
import { simularDuelo, type Lutador } from '../../combate/motor.ts';
import type { Evento, Registro } from '../../combate/registro.ts';
import { registroEmTexto } from '../../combate/registro.ts';
import type { Acao, Controlador, Visao } from '../../combate/tipos.ts';

// Testes 1 a 3 da seção 9 do prompt (exemplos "Consequências" e "Percepção" do documento).
// O documento usa uma linha só: "quadrado 1" e "quadrado 7". Aqui a linha é y = 5 e tudo
// anda 4 quadrados para a direita, para a lança ter os 2 quadrados livres atrás que pede.
const DESLOCA = 4;

const fixo = (inicio: Acao[], reage?: (v: Visao) => Acao[] | undefined): Controlador => ({
  decidir: (v) => (v.motivos.some((m) => m.tipo === 'inicio') ? inicio : reage?.(v)),
});
const percebeGolpe = (v: Visao) => v.motivos.some((m) => m.tipo === 'percebe' && m.categorias.includes('golpe'));
const veGolpe = (v: Visao) =>
  v.motivos.some((m) => m.tipo === 've' && m.detalhes.some((d) => d.categoria === 'golpe'));

const PASSO_FRENTE: Acao = { tipo: 'passos', passos: [{ direcao: { x: 1, y: 0 }, tamanho: 'inteiro' }] };
const PASSO_TRAS_ESPADACHIM: Acao = { tipo: 'passos', passos: [{ direcao: { x: 1, y: 0 }, tamanho: 'inteiro' }] };
const ESTOCADA: Acao = { tipo: 'ataque', golpe: 'estocada' };

const achar = (reg: Registro, t: number, evento: Evento, quem?: string) =>
  reg.entradas.find((e) => e.t === t && e.evento === evento && (!quem || e.quem === quem));
const temEm = (reg: Registro, t: number, evento: Evento, quem?: string) =>
  assert.ok(achar(reg, t, evento, quem), `esperava "${evento}"${quem ? ` de ${quem}` : ''} no ${t}\n${registroEmTexto(reg)}`);

const lanceiroAtacando = (x: number): Lutador => ({
  dados: LANCEIRO,
  controlador: fixo([PASSO_FRENTE, ESTOCADA]),
  pos: { x, y: 5 },
});

test('1. Consequências: o espadachim recua e escapa por 2cs', () => {
  const { registro: reg } = simularDuelo([
    lanceiroAtacando(1 + DESLOCA),
    {
      dados: ESPADACHIM,
      controlador: fixo([], (v) => (percebeGolpe(v) ? [PASSO_TRAS_ESPADACHIM] : undefined)),
      pos: { x: 7 + DESLOCA, y: 5 },
    },
  ]);

  temEm(reg, 0, 'armacao', 'lanceiro');
  temEm(reg, 14, 'percebe', 'espadachim');
  temEm(reg, 14, 'armacao', 'espadachim');
  const passo = achar(reg, 21, 'fimExecucao', 'lanceiro');
  assert.ok(passo, '21: lanceiro termina o passo');
  assert.equal(passo.pos!.x - DESLOCA, 2, '21: lanceiro no quadrado 2');
  temEm(reg, 23, 'execucao', 'espadachim');
  temEm(reg, 24, 'execucao', 'lanceiro');
  temEm(reg, 31, 'partesLivres', 'lanceiro');
  temEm(reg, 32, 'saiArea', 'espadachim');
  temEm(reg, 34, 'errou', 'lanceiro');
  const recuo = achar(reg, 41, 'fimExecucao', 'espadachim');
  assert.ok(recuo, '41: espadachim termina o passo');
  assert.equal(recuo.pos!.x - DESLOCA, 8, '41: espadachim no quadrado 8');
  temEm(reg, 54, 'livre', 'espadachim');
  const troca = reg.trocas.find((x) => x.inicio === 54);
  assert.ok(troca, '54: nova troca');
  assert.equal(troca.saldo.lanceiro, 14, 'saldo do lanceiro');
  assert.equal(troca.saldo.espadachim, 0);
  assert.ok(!reg.entradas.some((e) => e.evento === 'contato'), 'a ponta não chega');
});

test('2. Consequências, espadachim parado: ponta chega no 32, contato 2cs, sério', () => {
  const { registro: reg } = simularDuelo([
    lanceiroAtacando(1 + DESLOCA),
    { dados: ESPADACHIM, controlador: fixo([]), pos: { x: 7 + DESLOCA, y: 5 } },
  ]);
  temEm(reg, 32, 'contato', 'lanceiro');
  const fer = achar(reg, 34, 'ferimento', 'espadachim');
  assert.ok(fer, `34: ferimento\n${registroEmTexto(reg)}`);
  assert.equal(fer.dados!.contato, 2);
  assert.equal(fer.dados!.gravidade, 'serio');
});

// Estocada da lança a 5,5 quadrados: a ponta chega no 34. O espadachim defende com a espada longa (12cs).
const percepcao = (controlador: Controlador, extra: Partial<Lutador> = {}, dados?: number[]) =>
  simularDuelo(
    [
      { dados: LANCEIRO, controlador: fixo([ESTOCADA]), pos: { x: 3, y: 5 } },
      { dados: ESPADACHIM, controlador, pos: { x: 8.5, y: 5 }, ...extra },
    ],
    { dados },
  ).registro;

test('3a. percepção: defesa já armada, percebe no 14 e defende', () => {
  const reg = percepcao(fixo([]), { defesaArmada: { golpe: 'estocada' } });
  temEm(reg, 14, 'percebe', 'espadachim');
  temEm(reg, 34, 'defendido', 'espadachim');
});

test('3b. percepção: às cegas, sem defesa armada, pronta no 26 e defende', () => {
  const reg = percepcao(fixo([], (v) => (percebeGolpe(v) ? [{ tipo: 'defesa', golpe: 'estocada' }] : undefined)));
  temEm(reg, 14, 'percebe', 'espadachim');
  temEm(reg, 26, 'defesaPronta', 'espadachim');
  temEm(reg, 34, 'defendido', 'espadachim');
});

test('3c. percepção: vendo o alvo com d10 = 4, pronta no 39, não defende a tempo', () => {
  const reg = percepcao(
    fixo([], (v) => (veGolpe(v) ? [{ tipo: 'defesa', golpe: 'estocada' }] : undefined)),
    {},
    [4],
  );
  const ve = achar(reg, 27, 've', 'espadachim');
  assert.ok(ve, '27: vê o alvo');
  assert.equal(ve.dados!.d10, 4);
  temEm(reg, 39, 'defesaPronta', 'espadachim');
  assert.ok(!reg.entradas.some((e) => e.evento === 'defendido'), 'não defende');
  // A ponta chega no 34, que é o fim da execução: contato 0, raspão.
  temEm(reg, 34, 'contato', 'lanceiro');
  temEm(reg, 34, 'raspao', 'espadachim');
});
