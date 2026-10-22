import React from 'react';
import type { Contexto, ViaDefesa } from '../derivacao';
import { forcaDefesa, fracaoLeitura, maestria } from '../derivacao';
import type { Carta, EstadoDuelo, Linha } from '../tipos';
import {
  custoDaVia,
  inimigoDe,
  inimigoNaFrente,
  opcoesPara,
  sugerirVia,
  type Escolha,
  type OpcaoAcao
} from '../motor';

/**
 * Painel de um combatente: ficha resumida, o que ele esta fazendo agora e as
 * acoes disponiveis.
 *
 * As acoes indisponiveis continuam na lista, com o motivo: "fora do alcance",
 * "sem os 2 quad atras". Esconder isso esconderia o duelo.
 */

interface Props {
  id: string;
  estado: EstadoDuelo;
  ctx: Contexto;
  escolha: Escolha | null;
  onEscolher: (escolha: Escolha | null) => void;
  onPrepararCarta: (carta: Carta) => void;
}

const VIAS: ViaDefesa[] = ['antecipacao', 'reacao', 'reflexo', 'condicao', 'leitura', 'escolha'];

const DIRECOES = ['leste', 'sudeste', 'sul', 'sudoeste', 'oeste', 'noroeste', 'norte', 'nordeste'];

export const PainelCombatente: React.FC<Props> = ({
  id,
  estado,
  ctx,
  escolha,
  onEscolher,
  onPrepararCarta
}) => {
  const c = estado.combatentes[id];
  const ficha = ctx.fichas[id];
  const arma = ctx.armas[c.armaEmMaos];
  const armaInimiga = ctx.armas[estado.combatentes[inimigoDe(estado, id)].armaEmMaos];
  const opcoes = opcoesPara(estado, ctx, id);
  const aviso = estado.avisos.find((a) => a.combatenteId === id);
  const viaAtual: ViaDefesa = escolha?.via ?? sugerirVia(estado, id);
  const custo = custoDaVia(ficha, viaAtual);

  const fracao = fracaoLeitura(ficha, armaInimiga, ctx.regras);
  const podeAgir =
    c.atividade === null || c.pernas === null || Boolean(c.atividade?.segurando) || Boolean(aviso);
  const deFrente = inimigoNaFrente(estado, id);

  const escolher = (opcao: OpcaoAcao) => {
    if (!opcao.disponivel) return;
    onEscolher({ combatenteId: id, opcaoId: opcao.id, via: viaAtual });
  };

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-gray-700 bg-gray-900/60 p-3">
      <header className="flex items-baseline justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-gray-100">{ficha.nome}</h3>
          <p className="text-xs text-gray-400">
            {arma.nome} · FOR {ficha.atributos.for} · AGI {ficha.atributos.agi} · HAB{' '}
            {ficha.atributos.hab} · PER {ficha.atributos.per}
          </p>
        </div>
        <div className="text-right">
          <div className="text-sm text-gray-200">
            {c.hp} / {ficha.hpMax} HP
          </div>
          <div className="h-1.5 w-24 rounded bg-gray-700">
            <div
              className="h-1.5 rounded bg-emerald-500"
              style={{ width: `${Math.max(0, (c.hp / ficha.hpMax) * 100)}%` }}
            />
          </div>
        </div>
      </header>

      <div className="grid grid-cols-3 gap-2 text-[11px] text-gray-400">
        <span>
          Maestria <b className="text-gray-200">{maestria(ficha, arma).toFixed(1)}</b>
        </span>
        <span>
          Forca de defesa <b className="text-gray-200">{forcaDefesa(ficha, ctx.regras).toFixed(0)}</b>
        </span>
        <span title={`Contra ${armaInimiga.nome}`}>
          Le com <b className="text-gray-200">{(fracao * 100).toFixed(1)}%</b> da armacao
        </span>
      </div>

      {/* Atividade em curso: bracos (ou corpo inteiro) e pernas */}
      <div className="flex flex-col gap-1 rounded border border-gray-700 bg-gray-950/60 p-2 text-xs">
        <span className="text-[11px] text-gray-500">
          Virado para {DIRECOES[c.orientacao] ?? c.orientacao} ·{' '}
          {deFrente ? 'inimigo na frente' : <b className="text-rose-300">inimigo fora do angulo</b>}
        </span>
        {c.atividade ? (
          <div className="flex flex-col gap-0.5">
            <span className="text-gray-200">
              {c.atividade.parte === 'corpo' ? 'Corpo' : 'Bracos'}: {c.atividade.nome}
              {c.atividade.segurando ? ' (segurando)' : ''}
            </span>
            <span className="text-gray-500">
              inicio {c.atividade.inicio} · armacao ate {c.atividade.fimArmacao} ·{' '}
              {c.atividade.tipo === 'ataque' ? 'impacto' : 'fim'} {c.atividade.fimExecucao} ·
              retomada ate {c.atividade.fimRetomada}
            </span>
          </div>
        ) : (
          <span className="text-gray-500">Bracos em guarda.</span>
        )}
        {c.pernas ? (
          <span className="text-gray-200">
            Pernas: {c.pernas.nome}{' '}
            <span className="text-gray-500">
              ({c.pernas.inicio} ate {c.pernas.fimRetomada})
            </span>
          </span>
        ) : c.atividade?.parte !== 'corpo' ? (
          <span className="text-gray-500">Pernas paradas.</span>
        ) : null}
      </div>

      {aviso && (
        <div className="rounded border border-amber-700/60 bg-amber-950/40 p-2 text-xs text-amber-200">
          <div>{aviso.texto}</div>
          {aviso.contas?.map((linha, i) => (
            <div key={i} className="text-amber-300/70">
              {linha}
            </div>
          ))}
        </div>
      )}

      {/* Via de reacao */}
      <div className="flex flex-wrap items-center gap-1 text-[11px]">
        <span className="text-gray-400">Reacao:</span>
        {VIAS.map((via) => (
          <button
            key={via}
            type="button"
            onClick={() => onEscolher(escolha ? { ...escolha, via } : { combatenteId: id, opcaoId: '', via })}
            className={`rounded px-1.5 py-0.5 ${
              viaAtual === via ? 'bg-amber-600 text-white' : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
            }`}
            title={`custo ${custoDaVia(ficha, via)}cs`}
          >
            {via}
          </button>
        ))}
        <span className="ml-1 text-gray-500">+{custo}cs antes de comecar</span>
      </div>

      {/* Acoes */}
      <div className="max-h-72 overflow-y-auto pr-1">
        <ul className="flex flex-col gap-1">
          {opcoes.map((o) => {
            const selecionada = escolha?.opcaoId === o.id;
            return (
              <li key={o.id}>
                <button
                  type="button"
                  disabled={!o.disponivel || !podeAgir}
                  onClick={() => escolher(o)}
                  className={`w-full rounded border px-2 py-1 text-left text-xs transition ${
                    selecionada
                      ? 'border-amber-500 bg-amber-900/40 text-amber-100'
                      : o.disponivel && podeAgir
                        ? 'border-gray-700 bg-gray-800/60 text-gray-200 hover:border-gray-500'
                        : 'border-gray-800 bg-gray-900/40 text-gray-600'
                  }`}
                >
                  <span className="font-medium">{o.rotulo}</span>
                  {o.detalhe && <span className="block text-[10px] text-gray-400">{o.detalhe}</span>}
                  {!o.disponivel && o.motivo && (
                    <span className="block text-[10px] text-rose-400">{o.motivo}</span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Cartas */}
      <div className="border-t border-gray-800 pt-2">
        <div className="mb-1 text-[11px] text-gray-400">
          Cartas preparadas: {c.cartas.filter((x) => !x.gasta).length === 0 ? 'nenhuma' : ''}
          {c.cartas
            .filter((x) => !x.gasta)
            .map((x, i) => (
              <span key={i} className="ml-1 rounded bg-sky-900/60 px-1 text-sky-200">
                {x.tipo} · {x.resposta.tipo}
                {x.resposta.linha ? ` (${x.resposta.linha})` : ''}
              </span>
            ))}
        </div>
        <div className="flex flex-wrap gap-1 text-[11px]">
          {(['central', 'alto', 'lateral', 'baixo'] as Linha[]).map((linha) => (
            <button
              key={linha}
              type="button"
              onClick={() =>
                onPrepararCarta({ tipo: 'reflexo', resposta: { tipo: 'parry', linha } })
              }
              className="rounded bg-gray-800 px-1.5 py-0.5 text-gray-300 hover:bg-gray-700"
              title="Reflexo dispara com qualquer movimento ofensivo, sem checar qual"
            >
              reflexo: parry {linha}
            </button>
          ))}
          {/* Condicao aposta no golpe DO INIMIGO: e' a arma dele que interessa. */}
          {armaInimiga.golpes.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() =>
                onPrepararCarta({
                  tipo: 'condicao',
                  golpeEsperado: g.id,
                  resposta: { tipo: 'parry', linha: g.linha }
                })
              }
              className="rounded bg-gray-800 px-1.5 py-0.5 text-gray-300 hover:bg-gray-700"
              title="Condicao so' serve se o golpe for exatamente esse"
            >
              condicao: {g.nome}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default PainelCombatente;
