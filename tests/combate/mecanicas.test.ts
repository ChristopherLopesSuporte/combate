import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ESPADACHIM, LANCEIRO } from '../../combate/dados/personagens.ts';
import { simularDuelo, type Lutador, type OpcoesDuelo } from '../../combate/motor.ts';
import { registroEmTexto, type Evento, type Registro } from '../../combate/registro.ts';
import type { Acao, Controlador, Visao } from '../../combate/tipos.ts';

// Mecânicas fora dos 7 testes obrigatórios. Os números saem das regras, conta no comentário.

const fixo = (inicio: Acao[], reage?: (v: Visao) => Acao[] | undefined): Controlador => ({
  decidir: (v) => (v.motivos.some((m) => m.tipo === 'inicio') ? inicio : reage?.(v)),
});
const parado = fixo([]);
const achar = (reg: Registro, t: number, evento: Evento, quem?: string) =>
  reg.entradas.find((e) => e.t === t && e.evento === evento && (!quem || e.quem === quem));
const temEm = (reg: Registro, t: number, evento: Evento, quem?: string) => {
  const e = achar(reg, t, evento, quem);
  assert.ok(e, `esperava "${evento}"${quem ? ` de ${quem}` : ''} no ${t}\n${registroEmTexto(reg)}`);
  return e;
};
const duelo = (a: Lutador, b: Lutador, opcoes?: OpcoesDuelo) => simularDuelo([a, b], opcoes).registro;
const ESTOCADA: Acao = { tipo: 'ataque', golpe: 'estocada' };
const QUEBRA: Acao = { tipo: 'passos', passos: [{ direcao: { x: 0, y: 1 }, tamanho: 'meio' }] };

test('quebrar o ângulo: sem realinhar, a estocada segue na linha antiga e erra', () => {
  // Espadachim a 4 quebra o ângulo no 0 (6/7/10): fica a 0,5 da linha no 13. A lança executa no 24.
  const reg = duelo(
    { dados: LANCEIRO, controlador: fixo([ESTOCADA]), pos: { x: 3, y: 5 } },
    { dados: ESPADACHIM, controlador: fixo([QUEBRA]), pos: { x: 7, y: 5 } },
  );
  temEm(reg, 24, 'execucao', 'lanceiro');
  temEm(reg, 34, 'errou', 'lanceiro');
});

test('quebrar o ângulo: segurando a armação, realinha ao ver o alvo (+3cs a distância 4) e acerta', () => {
  let realinhou = false;
  const lanceiro: Controlador = {
    decidir: (v) => {
      if (v.motivos.some((m) => m.tipo === 'inicio')) return [{ ...ESTOCADA, segurar: true }];
      const viu = v.motivos.some((m) => m.tipo === 've' && m.detalhes.some((d) => d.categoria === 'deslocamento'));
      if (!realinhou && viu) {
        realinhou = true;
        return [{ tipo: 'realinhar' }];
      }
      if (realinhou && v.eu.movimentos.some((m) => m.fase === 'segurando')) return [{ tipo: 'executar' }];
      return undefined;
    },
  };
  // Dados: 5 para o espadachim, 1 para o lanceiro → vê no 16 × 16 ÷ 10 = 25,6 → 26.
  const reg = duelo(
    { dados: LANCEIRO, controlador: lanceiro, pos: { x: 3, y: 5 } },
    { dados: ESPADACHIM, controlador: fixo([QUEBRA]), pos: { x: 7, y: 5 } },
    { dados: [5, 1] },
  );
  temEm(reg, 26, 've', 'lanceiro');
  const r = temEm(reg, 26, 'realinhou', 'lanceiro');
  assert.match(r.texto, /\+3cs/);
  temEm(reg, 29, 'execucao', 'lanceiro');
  // Alvo a √(4² + 0,5²) = 4,03. Ponta: 3,5 + 0,2 × (t − 29) → 31,65 → 32. Contato até o fim, no 39.
  temEm(reg, 32, 'contato', 'lanceiro');
  const f = temEm(reg, 39, 'ferimento', 'espadachim');
  assert.equal(f.dados!.contato, 7);
  assert.equal(f.dados!.gravidade, 'grave');
});

test('corte da espada longa: alvo parado à distância 2, no meio, lâmina chega no 12 da execução', () => {
  // Armação 44, execução 44 a 68. Quadrado do meio na linha 2,0: 12cs, travessia 6.
  const reg = duelo(
    { dados: LANCEIRO, controlador: parado, pos: { x: 6, y: 5 } },
    { dados: ESPADACHIM, controlador: fixo([{ tipo: 'ataque', golpe: 'corte' }]), pos: { x: 8, y: 5 } },
  );
  temEm(reg, 56, 'contato', 'espadachim');
  const f = temEm(reg, 62, 'ferimento', 'lanceiro');
  assert.equal(f.dados!.contato, 6);
  assert.equal(f.dados!.gravidade, 'grave');
});

test('finta: cancelar custa o tempo já armado e o outro percebe o cancelamento', () => {
  const lanceiro = fixo([ESTOCADA, { tipo: 'esperar', cs: 10 }], (v) =>
    v.motivos.some((m) => m.tipo === 'acordou') ? [{ tipo: 'cancelar', movimento: v.eu.movimentos.find((m) => m.tipo === 'ataque')!.id }] : undefined,
  );
  const reg = duelo(
    { dados: LANCEIRO, controlador: lanceiro, pos: { x: 3, y: 5 } },
    { dados: ESPADACHIM, controlador: parado, pos: { x: 8.5, y: 5 } },
  );
  temEm(reg, 10, 'cancelou', 'lanceiro');
  temEm(reg, 20, 'livre', 'lanceiro');
  const p = temEm(reg, 24, 'percebe', 'espadachim');
  assert.match(p.texto, /desfez a armação/);
  assert.ok(!reg.entradas.some((e) => e.evento === 'execucao' && e.quem === 'lanceiro'), 'a finta não executa');
});

test('defesa na linha errada: correção = ver o alvo + Mínimo + armação (27 + 14 + 12 = 53)', () => {
  // Às cegas defende corte (pronta no 26). Vê no 27 que é estocada e corrige.
  const espadachim = fixo([], (v) => {
    if (v.motivos.some((m) => m.tipo === 'percebe')) return [{ tipo: 'defesa', golpe: 'corte' }];
    if (v.motivos.some((m) => m.tipo === 've')) return [{ tipo: 'corrigirDefesa', golpe: 'estocada' }];
    return undefined;
  });
  const reg = duelo(
    { dados: LANCEIRO, controlador: fixo([ESTOCADA]), pos: { x: 3, y: 5 } },
    { dados: ESPADACHIM, controlador: espadachim, pos: { x: 8.5, y: 5 } },
    { dados: [4] },
  );
  temEm(reg, 26, 'defesaPronta', 'espadachim');
  temEm(reg, 53, 'defesaPronta', 'espadachim');
  assert.ok(!reg.entradas.some((e) => e.evento === 'defendido'), 'a defesa de corte não para a estocada');
});

test('parede: sem 2 quadrados livres atrás, a lança não arma', () => {
  const reg = duelo(
    { dados: LANCEIRO, controlador: fixo([ESTOCADA]), pos: { x: 1.5, y: 5 } },
    { dados: ESPADACHIM, controlador: parado, pos: { x: 6, y: 5 } },
  );
  const r = temEm(reg, 0, 'recusado', 'lanceiro');
  assert.match(r.texto, /sem espaço/);
});

test('atingido enquanto sai pela lateral: braço, sem rolar o d10', () => {
  // Espadachim vê no 22 (d10 = 1) e dá passo lateral (8/15/11): sai da linha no 30 + 7,5.
  // A ponta chega no 32 com ele a 0,13 da linha. Contato até o fim da execução, no 34.
  const espadachim = fixo([], (v) =>
    v.motivos.some((m) => m.tipo === 've') ? [{ tipo: 'passos', passos: [{ direcao: { x: 0, y: 1 }, tamanho: 'inteiro' }] }] : undefined,
  );
  const reg = duelo(
    { dados: LANCEIRO, controlador: fixo([{ tipo: 'passos', passos: [{ direcao: { x: 1, y: 0 }, tamanho: 'inteiro' }] }, ESTOCADA]), pos: { x: 5, y: 5 } },
    { dados: ESPADACHIM, controlador: espadachim, pos: { x: 11, y: 5 } },
    { dados: [1] },
  );
  temEm(reg, 32, 'contato', 'lanceiro');
  const f = temEm(reg, 34, 'ferimento', 'espadachim');
  assert.equal(f.dados!.local, 'braco');
  assert.equal(f.dados!.contato, 2);
  assert.match(f.texto, /saía pela lateral/);
});
