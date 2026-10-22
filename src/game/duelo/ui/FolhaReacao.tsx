import React, { useState } from 'react';
import type { Contexto } from '../derivacao';
import type { EstadoDuelo, FaixaResposta, FolhaReacao as Folha, Linha, Situacao } from '../tipos';
import { folhaVazia } from '../config/folhas';
import { ROTULO_SITUACAO, inimigoDe, vocabularioAcoes } from '../motor';

/**
 * A folha de perguntas do playtest: uma por arma. As respostas viram o
 * algoritmo do combatente. Cada resposta tem faixas de distancia ("ate' 6
 * ataco, acima espero"); vale a primeira que servir.
 */

interface Props {
  id: string;
  estado: EstadoDuelo;
  ctx: Contexto;
  onFolha: (armaId: string, folha: Folha) => void;
}

const LINHAS: Linha[] = ['central', 'alto', 'lateral', 'baixo'];

/** As perguntas com resposta por faixa, na ordem e com o numero do playtest. */
function perguntas(golpesInimigo: { id: string; nome: string }[]): { chave: string; numero: number; texto: string }[] {
  const s = (x: Situacao) => ROTULO_SITUACAO[x];
  return [
    { chave: 'aproximacao', numero: 2, texto: s('aproximacao') },
    { chave: 'distanciamento', numero: 3, texto: s('distanciamento') },
    ...golpesInimigo.map((g) => ({ chave: `ataque:${g.id}`, numero: 4, texto: `Se perceber o ataque ${g.nome}` })),
    ...golpesInimigo.map((g) => ({ chave: `armado:${g.id}`, numero: 5, texto: `Se perceber o inimigo parado com o ${g.nome} armado` })),
    { chave: 'retomada', numero: 6, texto: s('retomada') },
    { chave: 'perto_demais', numero: 7, texto: s('perto_demais') },
    { chave: 'parede_atras', numero: 8, texto: s('parede_atras') },
    { chave: 'meu_ataque_falhou', numero: 9, texto: s('meu_ataque_falhou') },
    { chave: 'meu_ataque_acertou', numero: 10, texto: s('meu_ataque_acertou') },
    { chave: 'fui_acertado', numero: 11, texto: s('fui_acertado') },
    { chave: 'troca_arma', numero: 12, texto: s('troca_arma') },
    { chave: 'quebra_angulo', numero: 13, texto: s('quebra_angulo') },
    { chave: 'nada', numero: 14, texto: 'Se nada acontecer' }
  ];
}

/** Faixas com distancia primeiro (da menor para a maior), a de qualquer distancia por ultimo. */
function ordenar(faixas: FaixaResposta[]): FaixaResposta[] {
  return [...faixas].sort((a, b) => (a.ate ?? Infinity) - (b.ate ?? Infinity));
}

const Pergunta: React.FC<{
  numero: number;
  texto: string;
  faixas: FaixaResposta[];
  acoes: { id: string; rotulo: string }[];
  onChange: (faixas: FaixaResposta[]) => void;
}> = ({ numero, texto, faixas, acoes, onChange }) => {
  const [acao, setAcao] = useState(acoes[0]?.id ?? 'espera');
  const [ate, setAte] = useState('');
  const [quadrados, setQuadrados] = useState('');
  const rotulo = (id: string) => acoes.find((a) => a.id === id)?.rotulo ?? id;
  const anda = /^(passo|passo_rapido|corrida):/.test(acao);

  const adicionar = () => {
    const nova: FaixaResposta = { opcaoId: acao };
    if (ate.trim() !== '') nova.ate = Number(ate);
    if (anda && quadrados.trim() !== '') nova.quadrados = Number(quadrados);
    onChange(ordenar([...faixas, nova]));
    setAte('');
    setQuadrados('');
  };

  return (
    <li className="rounded border border-gray-800 bg-gray-950/40 px-2 py-1">
      <div className="text-[11px] text-gray-300">
        <span className="mr-1 text-gray-500">{numero}.</span>
        {texto}
      </div>
      <div className="mt-0.5 flex flex-wrap items-center gap-1 text-[10px]">
        {faixas.length === 0 && <span className="text-gray-600">sem resposta</span>}
        {faixas.map((f, i) => (
          <span key={i} className="flex items-center gap-0.5 rounded bg-emerald-900/50 px-1 text-emerald-200">
            {f.ate !== undefined ? `ate ${f.ate}: ` : faixas.some((x) => x.ate !== undefined) ? 'acima: ' : ''}
            {rotulo(f.opcaoId)}
            {f.quadrados ? ` ${f.quadrados} quad` : ''}
            <button
              type="button"
              onClick={() => onChange(faixas.filter((_, j) => j !== i))}
              className="ml-0.5 text-rose-300 hover:text-rose-200"
              aria-label="Tirar"
            >
              ✕
            </button>
          </span>
        ))}
      </div>
      <div className="mt-1 flex flex-wrap items-center gap-1 text-[10px]">
        <select
          value={acao}
          onChange={(e) => setAcao(e.target.value)}
          className="min-w-0 flex-1 rounded border border-gray-700 bg-gray-900 px-1 py-0.5 text-gray-100"
        >
          {acoes.map((a) => (
            <option key={a.id} value={a.id}>
              {a.rotulo}
            </option>
          ))}
        </select>
        <label className="flex items-center gap-0.5 text-gray-400">
          ate
          <input
            type="number"
            step={0.5}
            min={0}
            value={ate}
            placeholder="qualquer"
            onChange={(e) => setAte(e.target.value)}
            className="w-16 rounded border border-gray-700 bg-gray-900 px-1 text-right text-gray-100"
          />
          quad
        </label>
        {anda && (
          <label className="flex items-center gap-0.5 text-gray-400">
            anda
            <input
              type="number"
              step={0.5}
              min={0.5}
              value={quadrados}
              placeholder="1"
              onChange={(e) => setQuadrados(e.target.value)}
              className="w-12 rounded border border-gray-700 bg-gray-900 px-1 text-right text-gray-100"
            />
          </label>
        )}
        <button
          type="button"
          onClick={adicionar}
          className="rounded bg-gray-700 px-1.5 py-0.5 text-gray-100 hover:bg-gray-600"
        >
          +
        </button>
      </div>
    </li>
  );
};

export const FolhaReacao: React.FC<Props> = ({ id, estado, ctx, onFolha }) => {
  const c = estado.combatentes[id];
  const ficha = ctx.fichas[id];
  const [armaId, setArmaId] = useState(c.armaEmMaos);
  const folha = c.folhas[armaId] ?? folhaVazia();

  // Os golpes que o inimigo pode dar, de todas as armas que ele carrega.
  const inimigo = ctx.fichas[inimigoDe(estado, id)];
  const golpesInimigo: { id: string; nome: string }[] = [];
  for (const a of inimigo.armas) {
    for (const g of ctx.armas[a]?.golpes ?? []) {
      if (!golpesInimigo.some((x) => x.id === g.id)) golpesInimigo.push({ id: g.id, nome: g.nome });
    }
  }

  const acoes = vocabularioAcoes(ctx, id, armaId);
  const mudar = (patch: Partial<Folha>) => onFolha(armaId, { ...folha, ...patch });
  const mudarResposta = (chave: string, faixas: FaixaResposta[]) => {
    const respostas = { ...folha.respostas };
    if (faixas.length === 0) delete respostas[chave];
    else respostas[chave] = faixas;
    mudar({ respostas });
  };

  return (
    <section>
      <h4 className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-gray-400">Folha de reacao</h4>

      <div className="mb-2 flex flex-wrap gap-1 text-[11px]">
        {ficha.armas.map((a) => (
          <button
            key={a}
            type="button"
            onClick={() => setArmaId(a)}
            className={`rounded px-2 py-0.5 ${
              armaId === a ? 'bg-amber-600 text-white' : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
            }`}
          >
            {ctx.armas[a]?.nome ?? a}
            {a === c.armaEmMaos ? ' (na mao)' : ''}
          </button>
        ))}
      </div>

      <div className="mb-2 grid grid-cols-1 gap-1 text-[11px] text-gray-300 sm:grid-cols-3">
        <label className="flex items-center gap-1">
          <span className="text-gray-500">1.</span> Mantem
          <input
            type="number"
            step={0.5}
            min={0}
            value={folha.distanciaManter}
            onChange={(e) => mudar({ distanciaManter: Number(e.target.value) })}
            className="w-14 rounded border border-gray-700 bg-gray-900 px-1 text-right text-gray-100"
          />
          quad
        </label>
        <label className="flex items-center gap-1">
          <span className="text-gray-500">15.</span> Reflexo
          <select
            value={folha.reflexo?.linha ?? ''}
            onChange={(e) =>
              mudar({ reflexo: e.target.value ? { tipo: 'parry', linha: e.target.value as Linha } : undefined })
            }
            className="rounded border border-gray-700 bg-gray-900 px-1 py-0.5 text-gray-100"
          >
            <option value="">nenhum</option>
            {LINHAS.map((l) => (
              <option key={l} value={l}>
                aparar {l}
              </option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-1">
          <span className="text-gray-500">16.</span> Desiste com
          <input
            type="number"
            min={0}
            value={folha.desisteComHp ?? ''}
            placeholder="nunca"
            onChange={(e) =>
              mudar({ desisteComHp: e.target.value === '' ? undefined : Number(e.target.value) })
            }
            className="w-14 rounded border border-gray-700 bg-gray-900 px-1 text-right text-gray-100"
          />
          HP
        </label>
      </div>

      <ul className="flex max-h-96 flex-col gap-1 overflow-y-auto pr-1">
        {perguntas(golpesInimigo).map((p) => (
          <Pergunta
            key={`${armaId}-${p.chave}`}
            numero={p.numero}
            texto={p.texto}
            faixas={folha.respostas[p.chave] ?? []}
            acoes={acoes}
            onChange={(faixas) => mudarResposta(p.chave, faixas)}
          />
        ))}
      </ul>
      <p className="mt-1 text-[10px] text-gray-500">
        Se duas situacoes acontecem juntas, vale a mais acima. Toda resposta que depende do inimigo
        custa uma reacao. A 14 nao custa.
      </p>
    </section>
  );
};

export default FolhaReacao;
