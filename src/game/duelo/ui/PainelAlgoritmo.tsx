import React, { useState } from 'react';
import type { Contexto } from '../derivacao';
import type { Algoritmo, Carta, CondicaoPasso, EstadoDuelo, FolhaReacao as Folha, Linha, PassoAlgoritmo } from '../tipos';
import { inimigoDe, opcoesPara, textoCondicao } from '../motor';
import FolhaReacao from './FolhaReacao';

/**
 * Preparacao de um combatente: a folha de reacao, o plano e as cartas.
 *
 * A folha e' o algoritmo do playtest: o que ele faz quando percebe cada
 * coisa. O plano e' opcional: uma sequencia que ele segue enquanto nada
 * acontece, antes da pergunta 14 da folha.
 */

interface Props {
  id: string;
  estado: EstadoDuelo;
  ctx: Contexto;
  onAlgoritmo: (algoritmo: Algoritmo) => void;
  onCarta: (carta: Carta | null) => void;
  onFolha: (armaId: string, folha: Folha) => void;
}

const LINHAS: Linha[] = ['central', 'alto', 'lateral', 'baixo'];

export const PainelAlgoritmo: React.FC<Props> = ({ id, estado, ctx, onAlgoritmo, onCarta, onFolha }) => {
  const c = estado.combatentes[id];
  const ficha = ctx.fichas[id];
  const armaInimiga = ctx.armas[estado.combatentes[inimigoDe(estado, id)].armaEmMaos];
  const opcoes = opcoesPara(estado, ctx, id);
  const [selecionada, setSelecionada] = useState<string>('passo_rapido:frente');
  const [quadrados, setQuadrados] = useState(1);
  const [repetir, setRepetir] = useState(1);
  const [condicaoTipo, setCondicaoTipo] = useState<'nenhuma' | CondicaoPasso['tipo']>('nenhuma');
  const [condicaoValor, setCondicaoValor] = useState(3.5);

  const algoritmo = c.algoritmo;
  const cartas = c.cartas.filter((x) => !x.gasta);

  const adicionar = () => {
    const opcao = opcoes.find((o) => o.id === selecionada);
    if (!opcao) return;
    const movimento =
      opcao.tipo === 'passo' || opcao.tipo === 'passo_rapido' || opcao.tipo === 'corrida';
    const passo: PassoAlgoritmo = {
      opcaoId: opcao.id,
      // Movimento leva a distancia no proprio rotulo: "Correr (5 quad)" com
      // 2 quadrados escolhidos seria mentira na lista do plano.
      rotulo: movimento
        ? `${opcao.rotulo.replace(/\s*\(.*\)/, '')} ${quadrados} quad`
        : opcao.rotulo,
      repetir: repetir > 1 && condicaoTipo === 'nenhuma' ? repetir : undefined,
      ate:
        condicaoTipo === 'nenhuma'
          ? undefined
          : { tipo: condicaoTipo, valor: condicaoValor },
      quadrados:
        opcao.tipo === 'passo' || opcao.tipo === 'passo_rapido' || opcao.tipo === 'corrida'
          ? quadrados
          : undefined
    };
    onAlgoritmo({ ...algoritmo, passos: [...algoritmo.passos, passo] });
  };

  const remover = (i: number) =>
    onAlgoritmo({ ...algoritmo, passos: algoritmo.passos.filter((_, j) => j !== i) });

  const mover = (i: number, delta: number) => {
    const passos = [...algoritmo.passos];
    const destino = i + delta;
    if (destino < 0 || destino >= passos.length) return;
    [passos[i], passos[destino]] = [passos[destino], passos[i]];
    onAlgoritmo({ ...algoritmo, passos });
  };

  const precisaQuadrados = ['passo:', 'passo_rapido:', 'corrida:'].some((p) =>
    selecionada.startsWith(p)
  );

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-gray-700 bg-gray-900/60 p-3">
      <header>
        <h3 className="text-base font-semibold text-gray-100">{ficha.nome}</h3>
        <p className="text-xs text-gray-400">
          {ctx.armas[c.armaEmMaos].nome} · FOR {ficha.atributos.for} · AGI {ficha.atributos.agi} ·
          HAB {ficha.atributos.hab} · PER {ficha.atributos.per} · {c.hp} HP
        </p>
      </header>

      <FolhaReacao id={id} estado={estado} ctx={ctx} onFolha={onFolha} />

      {/* Plano */}
      <section className="border-t border-gray-800 pt-2">
        <h4 className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-gray-400">
          Plano ({algoritmo.passos.length} passo{algoritmo.passos.length === 1 ? '' : 's'})
        </h4>

        {algoritmo.passos.length === 0 ? (
          <p className="mb-2 text-[11px] text-gray-500">
            Sem plano. Vale a folha.
          </p>
        ) : (
          <ol className="mb-2 flex flex-col gap-1">
            {algoritmo.passos.map((p, i) => (
              <li
                key={i}
                className="flex items-center justify-between gap-1 rounded border border-gray-700 bg-gray-800/60 px-2 py-1 text-[11px]"
              >
                <span className="text-gray-200">
                  <span className="mr-1 text-gray-500">{i + 1}.</span>
                  {p.rotulo}
                  {p.repetir && p.repetir > 1 ? ` · x${p.repetir}` : ''}
                  {p.ate ? (
                    <span className="ml-1 rounded bg-emerald-900/50 px-1 text-emerald-300">
                      {textoCondicao(p.ate)}
                    </span>
                  ) : null}
                </span>
                <span className="flex gap-0.5">
                  <button
                    type="button"
                    onClick={() => mover(i, -1)}
                    className="rounded px-1 text-gray-400 hover:bg-gray-700"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    onClick={() => mover(i, 1)}
                    className="rounded px-1 text-gray-400 hover:bg-gray-700"
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    onClick={() => remover(i)}
                    className="rounded px-1 text-rose-400 hover:bg-gray-700"
                  >
                    ✕
                  </button>
                </span>
              </li>
            ))}
          </ol>
        )}

        <div className="flex flex-wrap items-center gap-1 text-[11px]">
          <select
            value={selecionada}
            onChange={(e) => setSelecionada(e.target.value)}
            className="flex-1 rounded border border-gray-700 bg-gray-900 px-1 py-0.5 text-gray-100"
          >
            {opcoes.map((o) => (
              <option key={o.id} value={o.id}>
                {o.rotulo}
              </option>
            ))}
          </select>
          {precisaQuadrados && (
            <label className="flex items-center gap-1 text-gray-400">
              quad
              <input
                type="number"
                min={0.5}
                step={0.5}
                value={quadrados}
                onChange={(e) => setQuadrados(Number(e.target.value))}
                className="w-12 rounded border border-gray-700 bg-gray-900 px-1 text-right text-gray-100"
              />
            </label>
          )}
          {condicaoTipo === 'nenhuma' && (
            <label className="flex items-center gap-1 text-gray-400">
              x
              <input
                type="number"
                min={1}
                value={repetir}
                onChange={(e) => setRepetir(Number(e.target.value))}
                className="w-10 rounded border border-gray-700 bg-gray-900 px-1 text-right text-gray-100"
              />
            </label>
          )}
          <button
            type="button"
            onClick={adicionar}
            className="rounded bg-gray-700 px-2 py-0.5 text-gray-100 hover:bg-gray-600"
          >
            Adicionar
          </button>
        </div>

        {/* Condicao de parada: repete o passo ate' a distancia fechar */}
        <div className="mt-1 flex flex-wrap items-center gap-1 text-[11px]">
          <span className="text-gray-400">Repetir</span>
          <select
            value={condicaoTipo}
            onChange={(e) => setCondicaoTipo(e.target.value as typeof condicaoTipo)}
            className="rounded border border-gray-700 bg-gray-900 px-1 py-0.5 text-gray-100"
          >
            <option value="nenhuma">uma vez so (ou o numero ao lado)</option>
            <option value="distancia_ate">ate chegar a X quad do oponente</option>
            <option value="distancia_pelo_menos">ate abrir X quad do oponente</option>
          </select>
          {condicaoTipo !== 'nenhuma' && (
            <label className="flex items-center gap-1 text-gray-400">
              X
              <input
                type="number"
                min={0}
                step={0.5}
                value={condicaoValor}
                onChange={(e) => setCondicaoValor(Number(e.target.value))}
                className="w-14 rounded border border-gray-700 bg-gray-900 px-1 text-right text-gray-100"
              />
              quad
            </label>
          )}
        </div>

        <label className="mt-1 flex items-center gap-1 text-[11px] text-gray-400">
          <input
            type="checkbox"
            checked={Boolean(algoritmo.emLoop)}
            onChange={(e) => onAlgoritmo({ ...algoritmo, emLoop: e.target.checked })}
          />
          repetir o plano do comeco quando acabar
        </label>
      </section>

      {/* Cartas */}
      <section className="border-t border-gray-800 pt-2">
        <h4 className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-gray-400">
          Cartas separadas
        </h4>
        <p className="mb-1 text-[10px] text-gray-500">
          O reflexo da folha ja vem armado. Condicao so serve se o golpe for o apostado.
        </p>

        <div className="mb-1 text-[11px]">
          {cartas.length === 0 ? (
            <span className="text-gray-500">nenhuma</span>
          ) : (
            cartas.map((x, i) => (
              <span key={i} className="mr-1 rounded bg-sky-900/60 px-1 text-sky-200">
                {x.tipo} · {x.resposta.tipo}
                {x.resposta.linha ? ` (${x.resposta.linha})` : ''}
                {x.golpeEsperado ? ` esperando ${x.golpeEsperado}` : ''}
              </span>
            ))
          )}
          {cartas.length > 0 && (
            <button
              type="button"
              onClick={() => onCarta(null)}
              className="ml-1 rounded bg-gray-800 px-1 text-gray-400 hover:bg-gray-700"
            >
              limpar
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-1 text-[10px]">
          {LINHAS.map((linha) => (
            <button
              key={linha}
              type="button"
              onClick={() => onCarta({ tipo: 'reflexo', resposta: { tipo: 'parry', linha } })}
              className="rounded bg-gray-800 px-1.5 py-0.5 text-gray-300 hover:bg-gray-700"
            >
              reflexo: parry {linha}
            </button>
          ))}
          <button
            type="button"
            onClick={() =>
              onCarta({
                tipo: 'reflexo',
                resposta: { tipo: 'esquiva', variante: 'deslocamento' }
              })
            }
            className="rounded bg-gray-800 px-1.5 py-0.5 text-gray-300 hover:bg-gray-700"
          >
            reflexo: deslocamento lateral
          </button>
          {armaInimiga.golpes.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() =>
                onCarta({
                  tipo: 'condicao',
                  golpeEsperado: g.id,
                  resposta: { tipo: 'parry', linha: g.linha }
                })
              }
              className="rounded bg-gray-800 px-1.5 py-0.5 text-gray-300 hover:bg-gray-700"
            >
              condicao: {g.nome} ({g.linha})
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};

export default PainelAlgoritmo;
