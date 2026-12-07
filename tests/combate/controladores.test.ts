import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ESPADACHIM, LANCEIRO } from '../../combate/dados/playtest.ts';
import { simularDuelo } from '../../combate/motor.ts';
import { registroEmTexto } from '../../combate/registro.ts';
import { criarRoteiro, lerRoteiro, type Roteiro } from '../../combate/controladores/roteiro.ts';
import { ROTEIROS } from '../../combate/controladores/padrao.ts';
import { criarHumano, type Decisao } from '../../combate/controladores/humano.ts';
import { duelarRoteiros, LADOS_PLAYTEST, rodarLote } from '../../combate/lote.ts';
import type { Acao, Controlador, Ficha, Motivo, MovimentoVisto, PercepcaoVista, Vetor, Visao } from '../../combate/tipos.ts';

// ---------------------------------------------------------------------------
// Roteiro com visões feitas à mão
// ---------------------------------------------------------------------------

interface Cena {
  t?: number;
  motivos?: Motivo[];
  pos: Vetor;
  inimigo: Vetor;
  arma?: string;
  movimentos?: MovimentoVisto[];
  fila?: Acao[];
  percepcoes?: PercepcaoVista[];
}
const visao = (eu: Ficha, outro: Ficha, c: Cena): Visao => ({
  t: c.t ?? 0,
  motivos: c.motivos ?? [{ tipo: 'inicio' }],
  eu: {
    id: eu.id,
    pos: c.pos,
    direcao: { x: Math.sign(c.inimigo.x - c.pos.x) || 1, y: 0 },
    arma: c.arma ?? eu.armaInicial,
    partesLivres: ['pernas', 'bracos', 'tronco'],
    movimentos: c.movimentos ?? [],
    fila: c.fila ?? [],
    ferimentos: [],
  },
  inimigo: {
    id: outro.id,
    nome: outro.nome,
    pos: c.inimigo,
    arma: outro.armaInicial,
    distancia: Math.hypot(c.inimigo.x - c.pos.x, c.inimigo.y - c.pos.y),
    percepcoes: c.percepcoes ?? [],
  },
});
const lanceiro = (r: Roteiro = ROTEIROS.lanceiro) => criarRoteiro(r, { eu: LANCEIRO, inimigo: ESPADACHIM });
const espadachim = (r: Roteiro = ROTEIROS.espadachim) => criarRoteiro(r, { eu: ESPADACHIM, inimigo: LANCEIRO });
const vL = (c: Cena) => visao(LANCEIRO, ESPADACHIM, c);
const vE = (c: Cena) => visao(ESPADACHIM, LANCEIRO, c);
const ESPERA: Acao = { tipo: 'esperar', cs: 10 };
const PARA: Acao = { tipo: 'pararEspera' };

test('roteiros: os dois arquivos de dados passam na conferência', () => {
  assert.equal(ROTEIROS.lanceiro.distancia, 4.5);
  assert.equal(ROTEIROS.espadachim.distancia, 3);
});

test('roteiro: arquivo com erro diz onde', () => {
  const ruim = { ...ROTEIROS.lanceiro, distancia: 'longe', seErrar: [{ pulo: true }], extra: 1, $nota: 'ok' };
  assert.throws(() => lerRoteiro(ruim, 'teste'), (e: Error) => /distancia/.test(e.message) && /seErrar\[0\]/.test(e.message) && /extra/.test(e.message) && !/\$nota/.test(e.message));
});

test('roteiro: longe, aproxima até a distância (passo inteiro + meio passo)', () => {
  // 6 → 5 → 4 ficaria abaixo de 4,5 - 0,25, então o segundo é meio passo: 4,5.
  const f = lanceiro().decidir(vL({ pos: { x: 5, y: 5 }, inimigo: { x: 11, y: 5 } }));
  assert.deepEqual(f, [
    PARA,
    { tipo: 'passos', passos: [{ direcao: { x: 1, y: 0 }, tamanho: 'inteiro' }, { direcao: { x: 1, y: 0 }, tamanho: 'meio' }] },
    ESPERA,
  ]);
});

test('roteiro: na distância espera, depois ataca no jeito de atacar (2 previsíveis e 1 variado)', () => {
  const c = lanceiro();
  const cena = { pos: { x: 5, y: 5 }, inimigo: { x: 9.5, y: 5 } };
  const acordou: Motivo[] = [{ tipo: 'acordou' }];
  assert.deepEqual(c.decidir(vL(cena)), [PARA, ESPERA]);
  assert.deepEqual(c.decidir(vL({ ...cena, motivos: acordou })), [PARA, { tipo: 'ataque', golpe: 'estocada', lado: undefined }, ESPERA]);
  assert.deepEqual(c.decidir(vL({ ...cena, motivos: acordou })), [PARA, ESPERA]);
  assert.deepEqual(c.decidir(vL({ ...cena, motivos: acordou })), [PARA, { tipo: 'ataque', golpe: 'estocada', lado: undefined }, ESPERA]);
  c.decidir(vL({ ...cena, motivos: acordou }));
  // Terceiro: finta (arma segurando, espera 12, desfaz) e a estocada de verdade.
  assert.deepEqual(c.decidir(vL({ ...cena, motivos: acordou })), [
    PARA,
    { tipo: 'ataque', golpe: 'estocada', segurar: true },
    { tipo: 'esperar', cs: 12 },
    { tipo: 'cancelar' },
    { tipo: 'ataque', golpe: 'estocada', lado: undefined },
    ESPERA,
  ]);
});

test('roteiro: não pede estocada mais perto que o alcance mínimo, cai no "muito perto"', () => {
  // Acertou e o roteiro manda atacar de novo, mas a 3 a lança não arma (mínimo 3,5). Muito perto: afasta.
  const f = lanceiro().decidir(vL({ pos: { x: 6, y: 5 }, inimigo: { x: 9, y: 5 }, motivos: [{ tipo: 'resultado', movimento: 1, resultado: 'acertou' }] }));
  assert.ok(!f!.some((a) => a.tipo === 'ataque'), JSON.stringify(f));
  assert.deepEqual(f![1], { tipo: 'passos', passos: [{ direcao: { x: -1, y: 0 }, tamanho: 'inteiro' }, { direcao: { x: -1, y: 0 }, tamanho: 'inteiro' }] });
});

test('roteiro: parede atrás, passo para o lado com mais espaço', () => {
  // Atrás: 1,5 - 0,5 = 1 < 2. Dos lados 4,5 e 4,5: fica com a direita, (0; -1).
  const f = lanceiro().decidir(vL({ pos: { x: 1.5, y: 5 }, inimigo: { x: 6, y: 5 } }));
  assert.deepEqual(f, [PARA, { tipo: 'passos', passos: [{ direcao: { x: 0, y: -1 }, tamanho: 'inteiro' }] }, ESPERA]);
});

test('roteiro: percebe golpe sem saber qual, defende o palpite; ao ver que é corte, corrige', () => {
  const c = espadachim();
  const cena = { pos: { x: 9, y: 5 }, inimigo: { x: 6, y: 5 } };
  const f1 = c.decidir(vE({ ...cena, t: 14, motivos: [{ tipo: 'percebe', percepcao: 1, categorias: ['golpe'] }] }));
  assert.deepEqual(f1, [PARA, { tipo: 'defesa', golpe: 'estocada', lado: undefined }, ESPERA]);
  const corte = { categoria: 'golpe' as const, golpe: 'corte' as const, arma: 'espadaCurta', lado: 'esquerda' as const };
  const f2 = c.decidir(
    vE({
      ...cena,
      t: 25,
      motivos: [{ tipo: 've', percepcao: 1, detalhes: [corte] }],
      movimentos: [{ id: 3, tipo: 'defesa', rotulo: 'defesa', fase: 'armacao', fimFase: 26, partes: ['bracos'], golpe: 'estocada' }],
      percepcoes: [{ id: 1, inicio: 0, percebidoEm: 14, categorias: ['golpe'], vistoEm: 25, detalhes: [corte] }],
    }),
  );
  // Lembrete da retomada pela ficha do lanceiro: 0 + 32 + 20 = 52.
  assert.deepEqual(f2, [{ tipo: 'lembrar', em: 52, tag: 'retomada:1' }, { tipo: 'corrigirDefesa', golpe: 'corte', lado: 'esquerda' }]);
});

test('roteiro: inimigo na retomada (lembrete pela ficha) → entra e ataca', () => {
  const f = espadachim().decidir(vE({ t: 34, pos: { x: 9, y: 5 }, inimigo: { x: 4.5, y: 5 }, motivos: [{ tipo: 'lembrete', tag: 'retomada:1' }] }));
  // 4,5 → 3,5 → 3 (meio passo), e a estocada (1º ataque é previsível).
  assert.deepEqual(f, [
    PARA,
    { tipo: 'passos', passos: [{ direcao: { x: -1, y: 0 }, tamanho: 'inteiro' }, { direcao: { x: -1, y: 0 }, tamanho: 'meio' }] },
    { tipo: 'ataque', golpe: 'estocada', lado: undefined },
    ESPERA,
  ]);
});

test('roteiro: com a defesa armada, desfaz antes de atacar', () => {
  const f = espadachim().decidir(
    vE({
      pos: { x: 9, y: 5 },
      inimigo: { x: 6, y: 5 },
      motivos: [{ tipo: 'resultado', movimento: 1, resultado: 'acertou' }],
      movimentos: [{ id: 3, tipo: 'defesa', rotulo: 'defesa', fase: 'armada', fimFase: Infinity, partes: ['bracos'], golpe: 'estocada' }],
    }),
  );
  assert.deepEqual(f, [PARA, { tipo: 'desfazerDefesa' }, { tipo: 'ataque', golpe: 'estocada', lado: undefined }, ESPERA]);
});

// ---------------------------------------------------------------------------
// Roteiro dentro do motor
// ---------------------------------------------------------------------------

test('roteiro no motor: espadachim defende às cegas a estocada (pronta no 26) e desfaz a defesa para atacar na retomada', () => {
  // Distância 5,5 e espera longa, para ele só reagir.
  const parado: Roteiro = { ...ROTEIROS.espadachim, distancia: 5.5, seNadaAcontecer: { esperar: 200 } };
  const estoca: Controlador = { decidir: (v) => (v.motivos.some((m) => m.tipo === 'inicio') ? [{ tipo: 'ataque', golpe: 'estocada' }] : undefined) };
  const { registro } = simularDuelo(
    [
      { ficha: LANCEIRO, controlador: estoca, pos: { x: 3, y: 5 } },
      { ficha: ESPADACHIM, controlador: espadachim(parado), pos: { x: 8.5, y: 5 } },
    ],
    { dados: [4] },
  );
  const tem = (t: number, evento: string, quem: string) =>
    assert.ok(
      registro.entradas.some((e) => e.t === t && e.evento === evento && e.quem === quem),
      `esperava ${evento} de ${quem} no ${t}\n${registroEmTexto(registro)}`,
    );
  tem(26, 'defesaPronta', 'espadachim');
  tem(34, 'defendido', 'espadachim');
  // Defendeu = lanceiro na retomada: desfaz a defesa (pronto no 46) e arma a estocada.
  tem(34, 'desfez', 'espadachim');
  tem(46, 'armacao', 'espadachim');
});

test('regra de ouro: o roteiro não recebe nada do inimigo antes de perceber', () => {
  // Lanceiro dá um passo de avanço no 0. O espadachim percebe no 14 e vê no 27 (d10 = 4).
  const vistas: Visao[] = [];
  const r = espadachim({ ...ROTEIROS.espadachim, distancia: 5.5, seNadaAcontecer: { esperar: 3 } });
  const espiao: Controlador = {
    decidir: (v) => {
      vistas.push(structuredClone(v));
      return r.decidir(v);
    },
  };
  const passo: Controlador = {
    decidir: (v) => (v.motivos.some((m) => m.tipo === 'inicio') ? [{ tipo: 'passos', passos: [{ direcao: { x: 1, y: 0 }, tamanho: 'inteiro' }] }] : undefined),
  };
  simularDuelo(
    [
      { ficha: LANCEIRO, controlador: passo, pos: { x: 3, y: 5 } },
      { ficha: ESPADACHIM, controlador: espiao, pos: { x: 8.5, y: 5 } },
    ],
    { dados: [4] },
  );
  const antes = vistas.filter((v) => v.t < 14);
  assert.ok(antes.length >= 3, 'chamado várias vezes antes do 14');
  for (const v of antes) assert.equal(v.inimigo.percepcoes.length, 0);
  for (const v of vistas.filter((v) => v.t < 27)) assert.deepEqual(v.inimigo.pos, { x: 3, y: 5 });
  assert.ok(vistas.some((v) => v.t >= 27 && v.inimigo.pos.x === 4));
});

// ---------------------------------------------------------------------------
// Lote
// ---------------------------------------------------------------------------

test('lote: mesma semente, mesmo duelo; todo duelo termina', () => {
  const a = rodarLote({ n: 12, semente: 1, lados: LADOS_PLAYTEST() });
  const b = rodarLote({ n: 12, semente: 1, lados: LADOS_PLAYTEST() });
  assert.deepEqual(a, b);
  const total = a.lados[0].vitorias + a.lados[1].vitorias + a.ambosFora + a.semVencedor.limite + a.semVencedor.parado;
  assert.equal(total, 12);
  assert.equal(registroEmTexto(duelarRoteiros(LADOS_PLAYTEST(), 7).registro), registroEmTexto(duelarRoteiros(LADOS_PLAYTEST(), 7).registro));
});

// ---------------------------------------------------------------------------
// Humano
// ---------------------------------------------------------------------------

const duelarComHumano = (decisoes: Decisao[], perguntarQuando?: (v: Visao) => boolean) => {
  const [l, e] = LADOS_PLAYTEST();
  return simularDuelo(
    [
      { ficha: l.ficha, pos: l.pos, controlador: criarRoteiro(l.roteiro, { eu: l.ficha, inimigo: e.ficha }) },
      {
        ficha: e.ficha,
        pos: e.pos,
        controlador: criarHumano({ id: 'espadachim', roteiro: criarRoteiro(e.roteiro, { eu: e.ficha, inimigo: l.ficha }), decisoes, perguntarQuando }),
      },
    ],
    { semente: 3 },
  );
};

test('humano: sem decisão, pausa e mostra o que o roteiro faria', () => {
  const r = duelarComHumano([]);
  assert.equal(r.fim, null);
  assert.equal(r.pausa?.quem, 'espadachim');
  assert.equal(r.pausa?.chamada, 0);
  assert.equal(r.pausa?.t, 0);
  assert.ok(r.pausa?.sugestao?.some((a) => a.tipo === 'passos'));
});

test('humano: deixando sempre o roteiro decidir, o duelo é igual ao roteiro x roteiro', () => {
  const quando = (v: Visao) => v.motivos.some((m) => m.tipo === 'inicio' || m.tipo === 'percebe');
  const decisoes: Decisao[] = [];
  let r = duelarComHumano(decisoes, quando);
  for (let k = 0; r.pausa && k < 300; k++) {
    decisoes.push('roteiro');
    r = duelarComHumano(decisoes, quando);
  }
  assert.ok(r.fim, 'terminou');
  assert.ok(decisoes.length > 2, 'parou mais de uma vez');
  assert.equal(registroEmTexto(r.registro), registroEmTexto(duelarRoteiros(LADOS_PLAYTEST(), 3).registro));
});

test('humano: a decisão dele vale no lugar do roteiro', () => {
  const r = duelarComHumano([[{ tipo: 'defesa', golpe: 'corte' }]], (v) => v.motivos.some((m) => m.tipo === 'inicio'));
  assert.ok(r.registro.entradas.some((e) => e.t === 0 && e.evento === 'armacao' && e.quem === 'espadachim' && /defesa contra corte/.test(e.texto)));
});
