import { test } from 'node:test';
import assert from 'node:assert/strict';
import { criarHumano } from '../../combate/controladores/humano.ts';
import { criarRoteiro } from '../../combate/controladores/roteiro.ts';
import { direcaoRelativa, perguntarAoJogador, textoAcao, textoMotivo } from '../../combate/declarar.ts';
import { duelarRoteiros, LADOS_PLAYTEST } from '../../combate/lote.ts';
import { simularDuelo } from '../../combate/motor.ts';
import { registroEmTexto } from '../../combate/registro.ts';
import type { Visao } from '../../combate/tipos.ts';

const visao = (pos: { x: number; y: number }, inimigo: { x: number; y: number }, motivos: Visao['motivos'] = [{ tipo: 'inicio' }]): Visao => ({
  t: 0,
  motivos,
  eu: { id: 'lanceiro', pos, direcao: { x: 1, y: 0 }, arma: 'lanca', partesLivres: [], movimentos: [], fila: [], ferimentos: [] },
  inimigo: { id: 'espadachim', nome: 'Espadachim', pos: inimigo, arma: 'espadaLonga', distancia: 0, percepcoes: [] },
});

test('declarar: direções em relação ao inimigo, com a mesma direita do motor', () => {
  const v = visao({ x: 5, y: 5 }, { x: 9, y: 5 });
  assert.deepEqual(direcaoRelativa(v, 'frente'), { x: 1, y: 0 });
  assert.deepEqual(direcaoRelativa(v, 'tras'), { x: -1, y: 0 });
  // Direita de quem olha para +x é y negativo (direitaDe no motor).
  assert.deepEqual(direcaoRelativa(v, 'direita'), { x: 0, y: -1 });
  assert.deepEqual(direcaoRelativa(v, 'esquerda'), { x: 0, y: 1 });
  assert.deepEqual(direcaoRelativa(v, 'trasDireita'), { x: -1, y: -1 });
  // Inimigo na diagonal: frente arredonda para a diagonal.
  assert.deepEqual(direcaoRelativa(visao({ x: 5, y: 5 }, { x: 8, y: 8.5 }), 'frente'), { x: 1, y: 1 });
});

test('declarar: textos curtos de motivo e ação', () => {
  assert.equal(textoMotivo({ tipo: 'percebe', percepcao: 1, categorias: ['golpe'] }), 'Percebe: vem um golpe');
  assert.equal(textoMotivo({ tipo: 've', percepcao: 1, detalhes: [{ categoria: 'golpe', golpe: 'corte', arma: 'espadaLonga', nomeArma: 'Espada longa', lado: 'esquerda' }] }), 'Vê: corte de espada longa, vindo da esquerda');
  assert.equal(textoMotivo({ tipo: 'atingido', local: 'braco', gravidade: 'serio' }), 'Você foi atingido: sério no braço');
  assert.equal(textoAcao({ tipo: 'ataque', golpe: 'estocada', segurar: true }), 'Estocada, segurando');
  assert.equal(
    textoAcao({ tipo: 'passos', passos: [{ direcao: { x: 1, y: 0 }, tamanho: 'inteiro' }, { direcao: { x: 1, y: 0 }, tamanho: 'meio' }] }),
    '2 passos (1; 0) ½(1; 0)',
  );
  assert.equal(perguntarAoJogador(visao({ x: 0, y: 0 }, { x: 1, y: 0 }, [{ tipo: 'lembrete', tag: 'x' }])), false);
});

const comHumano = (opcoes: Partial<Parameters<typeof criarHumano>[0]>) => {
  const [l, e] = LADOS_PLAYTEST();
  return simularDuelo(
    [
      {
        ficha: l.ficha,
        pos: l.pos,
        controlador: criarHumano({ id: 'lanceiro', roteiro: criarRoteiro(l.roteiro, { eu: l.ficha, inimigo: e.ficha }), decisoes: [], ...opcoes }),
      },
      { ficha: e.ficha, pos: e.pos, controlador: criarRoteiro(e.roteiro, { eu: e.ficha, inimigo: l.ficha }) },
    ],
    { semente: 2 },
  );
};

test('humano: sem decisões e "roteiro joga o resto", o duelo é o roteiro x roteiro', () => {
  const r = comHumano({ depois: 'roteiro', perguntarQuando: perguntarAoJogador });
  assert.ok(r.fim);
  assert.equal(registroEmTexto(r.registro), registroEmTexto(duelarRoteiros(LADOS_PLAYTEST(), 2).registro));
});

test('humano: fila vazia no começo e "manter" fora das perguntas, ele não se mexe', () => {
  const r = comHumano({ decisoes: [[]], perguntarQuando: (v) => v.motivos.some((m) => m.tipo === 'inicio'), semPerguntar: 'manter' });
  assert.ok(!r.registro.entradas.some((e) => e.evento === 'armacao' && e.quem === 'lanceiro'));
});
