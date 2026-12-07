import { useState } from 'react';
import type { Vetor } from '../../../combate/tipos.ts';
import { NOME_FASE } from '../../../combate/quadro.ts';
import type { Duelo } from './useDuelo.ts';

const botao = 'rounded bg-stone-800 px-2 py-1 hover:bg-stone-700 disabled:opacity-40';

function Posicao({ valor, onChange }: { valor: Vetor; onChange: (v: Vetor) => void }) {
  const campo = (eixo: 'x' | 'y') => (
    <input
      type="number"
      step={0.5}
      value={valor[eixo]}
      onChange={(e) => onChange({ ...valor, [eixo]: Number(e.target.value) })}
      className="w-14 rounded bg-stone-800 px-1 py-0.5 text-right"
    />
  );
  return (
    <span className="flex items-center gap-1">
      {campo('x')} {campo('y')}
    </span>
  );
}

export default function PainelCombate({ duelo }: { duelo: Duelo }) {
  const { montagem, setMontagem, resultado, quadro } = duelo;
  const [aberto, setAberto] = useState(false);
  const fim = resultado?.fim;
  // Modo jogador: o que ele percebeu até agora, os mais recentes.
  const percebido = duelo.jogador
    ? (resultado?.registro.entradas ?? [])
        .filter((e) => (e.evento === 'percebe' || e.evento === 've') && e.quem === duelo.jogador && e.t <= duelo.agora)
        .slice(-4)
    : [];

  return (
    <div className="space-y-3">
      <div className="space-y-1">
        <div className="flex items-center justify-between">
          <span className="text-stone-400">Duelo</span>
          <a href="/fichas" className="text-xs text-stone-400 underline">
            Fichas
          </a>
          <button type="button" className="text-xs text-stone-400 underline" onClick={() => setAberto((v) => !v)}>
            {aberto ? 'Fechar' : 'Montar'}
          </button>
        </div>
        {aberto && (
          <div className="space-y-1 rounded bg-stone-950/60 p-2 text-xs">
            {(['a', 'b'] as const).map((lado) => {
              const p = duelo.biblioteca.personagens.find((x) => x.id === montagem[lado].personagem);
              return (
                <div key={lado} className="space-y-0.5">
                  <div className="flex items-center gap-1">
                    <span className="inline-block h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: p?.cor ?? '#a8a29e' }} />
                    <select
                      aria-label={lado === 'a' ? 'Lado 1' : 'Lado 2'}
                      value={p ? p.id : ''}
                      onChange={(e) => setMontagem({ ...montagem, [lado]: { ...montagem[lado], personagem: e.target.value } })}
                      className="min-w-0 flex-1 rounded bg-stone-800 px-1 py-0.5"
                    >
                      {!p && <option value="">Escolha</option>}
                      {duelo.biblioteca.personagens.map((x) => (
                        <option key={x.id} value={x.id}>
                          {x.nome}
                        </option>
                      ))}
                    </select>
                    <Posicao valor={montagem[lado].pos} onChange={(v) => setMontagem({ ...montagem, [lado]: { ...montagem[lado], pos: v } })} />
                  </div>
                </div>
              );
            })}
            <label className="flex items-center justify-between">
              <span>Arena</span>
              <span className="flex items-center gap-1">
                {(['largura', 'altura'] as const).map((k) => (
                  <input
                    key={k}
                    type="number"
                    min={2}
                    step={1}
                    title={k}
                    value={montagem.arena[k]}
                    onChange={(e) => setMontagem({ ...montagem, arena: { ...montagem.arena, [k]: Number(e.target.value) } })}
                    className="w-14 rounded bg-stone-800 px-1 py-0.5 text-right"
                  />
                ))}
              </span>
            </label>
            <label className="flex items-center justify-between">
              <span>Semente</span>
              <input
                type="number"
                value={montagem.semente}
                onChange={(e) => setMontagem({ ...montagem, semente: Number(e.target.value) })}
                className="w-20 rounded bg-stone-800 px-1 py-0.5 text-right"
              />
            </label>
            <label className="block">
              <span>d10 à mão</span>
              <input
                value={montagem.dados}
                placeholder="ex.: 4 7 1"
                onChange={(e) => setMontagem({ ...montagem, dados: e.target.value })}
                className="mt-0.5 w-full rounded bg-stone-800 px-1 py-0.5"
              />
            </label>
          </div>
        )}
        <div className="flex gap-2">
          <button type="button" className={`${botao} flex-1 bg-amber-600 text-stone-950 hover:bg-amber-500`} onClick={() => duelo.simular(montagem)}>
            Simular
          </button>
          <button
            type="button"
            className={botao}
            onClick={() => {
              const m = { ...montagem, semente: montagem.semente + 1 };
              setMontagem(m);
              duelo.simular(m);
            }}
          >
            Outra semente
          </button>
        </div>
        {duelo.erro && <p className="text-xs text-red-300">{duelo.erro}</p>}
        {fim && (
          <p className="text-xs text-stone-400">
            {fim.motivo === 'fora de combate'
              ? `${fim.foraDeCombate.map((id) => duelo.nomes[id] ?? id).join(' e ')} fora no ${fim.t}`
              : fim.motivo === 'limite'
                ? `Sem vencedor até o ${fim.t}`
                : `Parou no ${fim.t}`}
          </p>
        )}
      </div>

      <label className="block">
        <span className="text-stone-400">Jogar como</span>
        <select
          value={duelo.jogo.humano ?? ''}
          onChange={(e) => duelo.jogar(e.target.value || null)}
          className="mt-1 w-full rounded bg-stone-800 px-2 py-1"
        >
          <option value="">Ninguém (roteiro x roteiro)</option>
          {duelo.lados.map((l) => (
            <option key={l.id} value={l.id}>
              {l.nome}
            </option>
          ))}
        </select>
      </label>

      <label className="block">
        <span className="text-stone-400">Ver como</span>
        <select value={duelo.modo ?? ''} onChange={(e) => duelo.setModo(e.target.value || null)} className="mt-1 w-full rounded bg-stone-800 px-2 py-1">
          <option value="">Mestre (tudo)</option>
          {duelo.lados.map((l) => (
            <option key={l.id} value={l.id}>
              {l.nome}
            </option>
          ))}
        </select>
      </label>

      <div className="space-y-1">
        <div className="flex items-baseline justify-between">
          <span className="text-stone-400">Instante</span>
          <span className="font-mono text-lg text-stone-50">{duelo.agora} cs</span>
        </div>
        <input
          type="range"
          min={0}
          max={duelo.tFim}
          value={duelo.agora}
          onChange={(e) => duelo.irPara(Number(e.target.value))}
          className="w-full accent-amber-500"
        />
        <div className="flex gap-1">
          <button type="button" className={botao} onClick={() => duelo.irPara(0)} title="Início">
            ⏮
          </button>
          <button type="button" className={`${botao} flex-1`} onClick={duelo.anterior} title="Evento anterior">
            ◀
          </button>
          <button
            type="button"
            className={`${botao} flex-1`}
            onClick={() => {
              if (!duelo.tocando && duelo.agora >= duelo.tFim) duelo.irPara(0);
              duelo.setTocando(!duelo.tocando);
            }}
          >
            {duelo.tocando ? '⏸' : '▶'}
          </button>
          <button type="button" className={`${botao} flex-1`} onClick={duelo.proximo} title="Próximo evento">
            ▶▶
          </button>
          <button type="button" className={botao} onClick={() => duelo.irPara(duelo.tFim)} title="Fim">
            ⏭
          </button>
        </div>
        <label className="flex items-center justify-between text-xs text-stone-400">
          <span>Velocidade</span>
          <select value={duelo.velocidade} onChange={(e) => duelo.setVelocidade(Number(e.target.value))} className="rounded bg-stone-800 px-1 py-0.5">
            <option value={0.1}>0,1×</option>
            <option value={0.25}>0,25×</option>
            <option value={0.5}>0,5×</option>
            <option value={1}>1× (tempo real)</option>
          </select>
        </label>
      </div>

      {quadro && quadro.movimentos.length > 0 && (
        <ul className="space-y-0.5 text-xs">
          {quadro.movimentos.map((m) => (
            <li key={m.id} className="flex justify-between gap-2">
              <span style={{ color: duelo.cores[m.quem] }}>{m.rotulo}</span>
              <span className="whitespace-nowrap text-stone-400">
                {NOME_FASE[m.fase]}
                {Number.isFinite(m.fimFase) ? ` até ${m.fimFase}` : ''}
              </span>
            </li>
          ))}
        </ul>
      )}

      {duelo.jogador && percebido.length > 0 && (
        <div className="text-xs">
          <span className="text-stone-400">Percebeu</span>
          <ul className="space-y-0.5">
            {percebido.map((e, k) => (
              <li key={k} className="text-stone-300">
                <span className="font-mono text-stone-500">{e.t}</span> {e.texto.replace(/^\S+ (percebe|vê o alvo)/, (_, v) => (v === 'percebe' ? 'percebe' : 'vê'))}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex gap-2">
        <button type="button" className={`${botao} flex-1`} onClick={duelo.exportar} disabled={!resultado}>
          Exportar texto
        </button>
        {duelo.lote && !duelo.lote.texto && !duelo.lote.erro ? (
          <button type="button" className={`${botao} flex-1`} onClick={duelo.cancelarLote}>
            Cancelar lote
          </button>
        ) : (
          <button type="button" className={`${botao} flex-1`} onClick={() => duelo.rodarEmLote(100)}>
            Lote de 100
          </button>
        )}
      </div>
    </div>
  );
}
