import React, { useCallback, useMemo, useState } from 'react';
import type { Arma, Carta, EstadoDuelo, Ficha } from '../tipos';
import type { Contexto } from '../derivacao';
import type { Regras } from '../config/regras';
import { clonarRegras } from '../config/regras';
import { clonarArmas } from '../config/armas';
import { clonarFichas } from '../config/fichas';
import {
  aplicarEscolhas,
  avancar,
  criarDuelo,
  definirAlgoritmo,
  definirFolha,
  distanciaEntre,
  iniciarCombate,
  limparCartas,
  prepararCarta,
  retomar,
  rodarAtePercepcao,
  type Escolha
} from '../motor';
import { rodarConferencia, resumirConferencia } from '../conferencia';
import Cena3D from './Cena3D';
import PainelCombatente from './PainelCombatente';
import PainelAlgoritmo from './PainelAlgoritmo';
import EditorNumeros from './EditorNumeros';

/**
 * =============================================================================
 * TELA DO DUELO - SISTEMA CONTINUO
 * =============================================================================
 *
 * Duas fases: PREPARACAO (cada um monta o algoritmo e separa as cartas) e
 * COMBATE (o relogio corre sozinho e para na primeira percepcao). Quem decide
 * nas paradas e' o admin, pelos dois lados: e' um jogo de teste.
 */

type Aba = 'duelo' | 'numeros' | 'conferencia';

export const TelaDuelo: React.FC = () => {
  const [regras, setRegras] = useState<Regras>(() => clonarRegras());
  const [armas, setArmas] = useState<Record<string, Arma>>(() => clonarArmas());
  const [fichas, setFichas] = useState<Record<string, Ficha>>(() => clonarFichas());
  const [distanciaInicial, setDistanciaInicial] = useState(14);

  const ctx: Contexto = useMemo(() => ({ armas, fichas, regras }), [armas, fichas, regras]);

  const [estado, setEstado] = useState<EstadoDuelo>(() =>
    criarDuelo(
      { armas: clonarArmas(), fichas: clonarFichas(), regras: clonarRegras() },
      { distanciaInicial: 14 }
    )
  );
  const [escolhas, setEscolhas] = useState<Record<string, Escolha | null>>({});
  const [aba, setAba] = useState<Aba>('duelo');
  // Plano aberto para edicao no meio do combate: o tutorial e' explicito que
  // da' para trocar a acao quando algo nao sai como esperado.
  const [editandoPlano, setEditandoPlano] = useState<Record<string, boolean>>({});

  const reiniciar = useCallback(() => {
    setEstado(criarDuelo(ctx, { distanciaInicial }));
    setEscolhas({});
  }, [ctx, distanciaInicial]);

  const aplicar = useCallback(() => {
    const lista = Object.values(escolhas).filter((e): e is Escolha => Boolean(e && e.opcaoId));
    if (lista.length === 0) return;
    setEstado((atual) => aplicarEscolhas(atual, ctx, lista));
    setEscolhas({});
  }, [ctx, escolhas]);

  const conferencia = useMemo(() => rodarConferencia(ctx), [ctx]);
  const resumo = useMemo(() => resumirConferencia(conferencia), [conferencia]);

  const temEscolha = Object.values(escolhas).some((e) => e && e.opcaoId);
  const emPreparacao = estado.fase === 'preparacao';
  const distancia = distanciaEntre(estado, ctx);

  return (
    <div className="flex h-full w-full flex-col gap-3 overflow-auto bg-gray-950 p-4 text-gray-200">
      {/* Cabecalho */}
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold">
            Duelo continuo
            <span className="ml-2 rounded bg-gray-800 px-2 py-0.5 align-middle text-[11px] font-normal text-gray-400">
              {emPreparacao
                ? 'preparacao'
                : estado.fase === 'terminado'
                  ? 'encerrado'
                  : estado.fase === 'decisao'
                    ? 'parado para decidir'
                    : 'rodando'}
            </span>
          </h1>
          <p className="text-xs text-gray-400">
            Playtest do Sistema Continuo. Tempo em cs, grid de 50cm, os dois se movem ao mesmo tempo.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="rounded bg-gray-900 px-3 py-1.5 text-center">
            <div className="text-[10px] uppercase tracking-wide text-gray-500">Relogio</div>
            <div className="font-mono text-lg text-amber-300">{estado.tempo}cs</div>
            <div className="text-[10px] text-gray-500">{(estado.tempo / 100).toFixed(2)}s</div>
          </div>

          <label
            className="flex items-center gap-1 text-xs text-gray-400"
            title="Desligado, o relogio para em toda percepcao"
          >
            <input
              type="checkbox"
              checked={regras.folhaResponde}
              onChange={(e) => setRegras((r) => ({ ...r, folhaResponde: e.target.checked }))}
            />
            Folha responde sozinha
          </label>

          {emPreparacao ? (
            <>
              <label className="flex items-center gap-1 text-xs text-gray-400">
                Distancia inicial
                <input
                  type="number"
                  step={0.5}
                  value={distanciaInicial}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setDistanciaInicial(v);
                    setEstado((atual) => {
                      const novo = criarDuelo(ctx, { distanciaInicial: v });
                      // Mantem o que ja' foi preparado ao mexer na distancia.
                      for (const id of novo.ordem) {
                        novo.combatentes[id].algoritmo = atual.combatentes[id].algoritmo;
                        novo.combatentes[id].cartas = atual.combatentes[id].cartas;
                        novo.combatentes[id].folhas = atual.combatentes[id].folhas;
                      }
                      return novo;
                    });
                  }}
                  className="w-16 rounded border border-gray-700 bg-gray-900 px-1 py-0.5 text-right"
                />
                quad
              </label>
              <button
                type="button"
                onClick={() => setEstado((atual) => rodarAtePercepcao(iniciarCombate(atual, ctx), ctx))}
                className="rounded bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-500"
              >
                Iniciar combate
              </button>
            </>
          ) : (
            <div className="flex flex-col gap-1">
              <div className="flex gap-1">
                <button
                  type="button"
                  onClick={aplicar}
                  disabled={!temEscolha}
                  className={`rounded px-3 py-1 text-xs font-medium ${
                    temEscolha
                      ? 'bg-amber-600 text-white hover:bg-amber-500'
                      : 'bg-gray-800 text-gray-600'
                  }`}
                >
                  Aplicar escolhas
                </button>
                <button
                  type="button"
                  onClick={() => setEstado((atual) => retomar(atual, ctx))}
                  disabled={estado.terminado}
                  className="rounded bg-emerald-700 px-3 py-1 text-xs font-medium text-white hover:bg-emerald-600 disabled:bg-gray-800 disabled:text-gray-600"
                  title="Solta o relogio ate alguem perceber algo que a folha nao responde"
                >
                  Rodar
                </button>
              </div>
              <div className="flex gap-1">
                <button
                  type="button"
                  onClick={() => setEstado((atual) => avancar(atual, ctx))}
                  disabled={estado.terminado}
                  className="rounded bg-gray-800 px-2 py-1 text-xs hover:bg-gray-700 disabled:text-gray-600"
                  title="Anda ate o proximo evento, um de cada vez"
                >
                  Avancar 1 evento
                </button>
                <button
                  type="button"
                  onClick={reiniciar}
                  className="rounded bg-gray-800 px-2 py-1 text-xs hover:bg-gray-700"
                >
                  Reiniciar
                </button>
              </div>
            </div>
          )}
        </div>
      </header>

      {/* Abas */}
      <nav className="flex gap-1 border-b border-gray-800 text-xs">
        {(
          [
            ['duelo', 'Duelo'],
            ['numeros', 'Numeros'],
            [
              'conferencia',
              `Conferencia (${resumo.falhas.length === 0 ? 'ok' : resumo.falhas.length + ' falhas'})`
            ]
          ] as [Aba, string][]
        ).map(([id, rotulo]) => (
          <button
            key={id}
            type="button"
            onClick={() => setAba(id)}
            className={`rounded-t px-3 py-1.5 ${
              aba === id ? 'bg-gray-900 text-amber-300' : 'text-gray-400 hover:text-gray-200'
            }`}
          >
            {rotulo}
          </button>
        ))}
      </nav>

      {aba === 'duelo' && (
        <div className="flex flex-col gap-3">
          <Cena3D estado={estado} ctx={ctx} />
          <div className="text-xs text-gray-400">
            Distancia: <span className="font-semibold text-gray-200">{distancia.toFixed(1)} quad</span>{' '}
            ({(distancia * ctx.regras.metrosPorQuadrado).toFixed(2)}m). Cada celula da grade e' 1
            quadrado ({ctx.regras.metrosPorQuadrado * 100}cm); a linha mais clara marca 1 metro. Os
            combatentes tem 1,70m. Aneis no chao = alcance da arma em maos. Arraste para girar a
            camera.
          </div>

          {estado.terminado && (
            <div className="rounded border border-rose-700 bg-rose-950/40 p-2 text-center text-sm text-rose-200">
              Duelo encerrado.
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {estado.ordem.map((id) => {
              const mostrarPlano = emPreparacao || editandoPlano[id];
              return (
                <div key={id} className="flex flex-col gap-1">
                  {mostrarPlano ? (
                    <PainelAlgoritmo
                      id={id}
                      estado={estado}
                      ctx={ctx}
                      onAlgoritmo={(algoritmo) =>
                        setEstado((atual) => definirAlgoritmo(atual, id, algoritmo))
                      }
                      onCarta={(carta: Carta | null) =>
                        setEstado((atual) =>
                          carta ? prepararCarta(atual, id, carta) : limparCartas(atual, id)
                        )
                      }
                      onFolha={(armaId, folha) =>
                        setEstado((atual) => definirFolha(atual, id, armaId, folha))
                      }
                    />
                  ) : (
                    <PainelCombatente
                      id={id}
                      estado={estado}
                      ctx={ctx}
                      escolha={escolhas[id] ?? null}
                      onEscolher={(e) => setEscolhas((a) => ({ ...a, [id]: e }))}
                      onPrepararCarta={(carta: Carta) =>
                        setEstado((atual) => prepararCarta(atual, id, carta))
                      }
                    />
                  )}

                  {!emPreparacao && (
                    <button
                      type="button"
                      onClick={() => setEditandoPlano((a) => ({ ...a, [id]: !a[id] }))}
                      className="self-start rounded bg-gray-800 px-2 py-0.5 text-[11px] text-gray-300 hover:bg-gray-700"
                    >
                      {editandoPlano[id] ? 'Voltar para as acoes' : 'Editar folha, plano e cartas'}
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {/* Log */}
          <div className="max-h-72 overflow-y-auto rounded border border-gray-800 bg-gray-900/60 p-2">
            <h3 className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-gray-400">
              Linha do tempo
            </h3>
            <ol className="flex flex-col gap-1 text-[11px]">
              {estado.log.map((l, i) => (
                <li
                  key={i}
                  className={
                    l.tom === 'dano'
                      ? 'text-rose-300'
                      : l.tom === 'defesa'
                        ? 'text-sky-300'
                        : l.tom === 'ataque'
                          ? 'text-amber-300'
                          : l.tom === 'aviso'
                            ? 'text-yellow-300'
                            : 'text-gray-300'
                  }
                >
                  <span className="mr-1 font-mono text-gray-500">
                    {String(l.tempo).padStart(4, ' ')}cs
                  </span>
                  {l.texto}
                  {l.contas?.map((c, j) => (
                    <span key={j} className="ml-1 block pl-12 text-[10px] text-gray-500">
                      {c}
                    </span>
                  ))}
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}

      {aba === 'numeros' && (
        <div className="max-w-5xl">
          <p className="mb-2 text-[11px] text-gray-500">
            Campo vazio nos derivados = usa a formula. Preencheu, o valor fixo manda. Mexer aqui
            recalcula tudo, inclusive a conferencia.
          </p>
          <EditorNumeros
            ctx={ctx}
            onFicha={(id, patch) => setFichas((f) => ({ ...f, [id]: patch(f[id]) }))}
            onArma={(id, patch) => setArmas((a) => ({ ...a, [id]: patch(a[id]) }))}
            onRegras={(patch) => setRegras((r) => patch(r))}
          />
        </div>
      )}

      {aba === 'conferencia' && (
        <div className="max-w-4xl">
          <p className="mb-2 text-xs text-gray-400">
            As contas prontas do tutorial e os numeros do playtest, recalculados pelo motor com os
            numeros atuais. {resumo.exatos} exatos, {resumo.dentro} dentro de 1cs, {resumo.falhas.length}{' '}
            fora.
            <span className="ml-1 text-gray-500">
              A divergencia de 1cs e' esperada: o proprio documento avisa que converteu de ms
              arredondando cada parcela.
            </span>
          </p>
          <table className="w-full text-[11px]">
            <thead className="text-gray-500">
              <tr>
                <th className="text-left font-normal">Grupo</th>
                <th className="text-left font-normal">Checagem</th>
                <th className="font-normal">Esperado</th>
                <th className="font-normal">Motor</th>
              </tr>
            </thead>
            <tbody>
              {conferencia.map((c, i) => (
                <tr
                  key={i}
                  className={c.exato ? 'text-gray-300' : c.ok ? 'text-yellow-300' : 'text-rose-400'}
                >
                  <td className="py-0.5 text-gray-500">{c.grupo}</td>
                  <td className="py-0.5">{c.nome}</td>
                  <td className="py-0.5 text-center">{c.esperado}</td>
                  <td className="py-0.5 text-center font-mono">{c.obtido}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default TelaDuelo;
