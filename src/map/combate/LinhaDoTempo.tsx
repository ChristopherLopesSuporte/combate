import { useEffect, useMemo, useRef, useState } from 'react';
import { NOME_FASE, trechosDoMovimento, type FaseVista } from '../../../combate/quadro.ts';
import { visivel } from '../../../combate/registro.ts';
import type { Parte } from '../../../combate/tipos.ts';
import type { Duelo } from './useDuelo.ts';

const PARTES: { id: Parte; nome: string }[] = [
  { id: 'pernas', nome: 'Pernas' },
  { id: 'bracos', nome: 'Braços' },
  { id: 'tronco', nome: 'Tronco' },
];
const COR_FASE: Record<FaseVista, string> = {
  armacao: '#d97706',
  segurando: '#a16207',
  execucao: '#dc2626',
  retomada: '#57534e',
  desarmando: '#78716c',
  armada: '#2563eb',
};
const PX_POR_CS = 3;
const fmtSaldo = (v: number) => (v === Infinity ? 'segurando' : `${v}cs`);

function Tabela({ duelo }: { duelo: Duelo }) {
  const reg = duelo.resultado?.registro;
  const atual = useRef<HTMLTableRowElement | null>(null);
  useEffect(() => {
    atual.current?.scrollIntoView({ block: 'nearest' });
  }, [duelo.agora, duelo.modo]);
  if (!reg) return null;
  const entradas = reg.entradas.filter((e) => visivel(e, duelo.jogador));
  // A linha "atual" é a última que já aconteceu.
  const ultimaFeita = entradas.reduce((k, e, i) => (e.t <= duelo.agora ? i : k), -1);
  return (
    <table className="w-full text-xs">
      <tbody>
        {reg.trocas.map((troca) => {
          const daTroca = entradas.map((e, i) => ({ e, i })).filter(({ e }) => e.troca === troca.numero);
          if (daTroca.length === 0) return null;
          return [
            <tr key={`t${troca.numero}`} className="sticky top-0 bg-stone-900">
              <td colSpan={2} className="pt-2 pb-1 font-semibold text-stone-300">
                Troca {troca.numero} <span className="font-normal text-stone-500">começa no {troca.inicio}</span>
                {troca.numero > 0 && (
                  <span className="font-normal text-stone-500">
                    {' '}
                    Saldo {Object.entries(troca.saldo)
                      .map(([id, v]) => `${id} ${fmtSaldo(v)}`)
                      .join(', ')}
                  </span>
                )}
              </td>
            </tr>,
            ...daTroca.map(({ e, i }) => (
              <tr
                key={i}
                ref={i === ultimaFeita ? atual : undefined}
                onClick={() => duelo.irPara(e.t)}
                className={`cursor-pointer hover:bg-stone-800 ${e.t === duelo.agora ? 'bg-amber-900/40' : ''} ${e.t > duelo.agora ? 'opacity-40' : ''}`}
              >
                <td className="w-16 whitespace-nowrap pr-2 text-right align-top font-mono text-stone-400" title={`${e.t} do combate`}>
                  {e.tTroca}
                </td>
                <td className="align-top">
                  {e.quem && <span className="mr-1 inline-block h-2 w-2 rounded-full" style={{ background: duelo.cores[e.quem] ?? '#a8a29e' }} />}
                  {e.texto}
                </td>
              </tr>
            )),
          ];
        })}
      </tbody>
    </table>
  );
}

function Corpo({ duelo }: { duelo: Duelo }) {
  const res = duelo.resultado;
  const rolagem = useRef<HTMLDivElement | null>(null);
  const tFim = duelo.tFim;
  const lutadores = (res?.lutadores ?? []).filter((l) => !duelo.jogador || l.id === duelo.jogador);
  const trechos = useMemo(
    () =>
      (res?.movimentos ?? [])
        .filter((m) => m.tipo !== 'esperar')
        .flatMap((m) => trechosDoMovimento(m, tFim).map((tr) => ({ ...tr, m }))),
    [res, tFim],
  );
  const cursor = duelo.t * PX_POR_CS;
  useEffect(() => {
    const el = rolagem.current;
    if (!el) return;
    if (cursor < el.scrollLeft + 40 || cursor > el.scrollLeft + el.clientWidth - 40) el.scrollLeft = cursor - el.clientWidth / 2;
  }, [cursor]);
  if (!res) return null;

  const agora = duelo.agora;
  return (
    <div className="flex text-xs">
      <div className="w-56 shrink-0 pr-2">
        {lutadores.map((l) => (
          <div key={l.id} className="mb-2">
            <div className="h-5 font-semibold" style={{ color: duelo.cores[l.id] }}>
              {l.nome}
            </div>
            {PARTES.map((p) => {
              const ocupado = trechos.find((x) => x.m.quem === l.id && x.m.partes.includes(p.id) && x.de <= agora && agora < x.ate);
              const livreEm = ocupado ? Math.max(...trechos.filter((x) => x.m.id === ocupado.m.id).map((x) => x.ate)) : null;
              return (
                <div key={p.id} className="flex h-6 items-center justify-between gap-1">
                  <span className="text-stone-400">{p.nome}</span>
                  <span className="truncate text-right text-stone-300" title={ocupado?.m.rotulo}>
                    {!ocupado
                      ? 'livre'
                      : ocupado.fase === 'armada' || ocupado.fase === 'segurando'
                        ? NOME_FASE[ocupado.fase]
                        : `${NOME_FASE[ocupado.fase]}, livre no ${livreEm}`}
                  </span>
                </div>
              );
            })}
          </div>
        ))}
      </div>
      <div ref={rolagem} className="relative flex-1 overflow-x-auto">
        <div className="relative" style={{ width: tFim * PX_POR_CS + 40 }}>
          {lutadores.map((l) => (
            <div key={l.id} className="mb-2">
              <div className="relative h-5 text-stone-500">
                {Array.from({ length: Math.floor(tFim / 50) + 1 }, (_, k) => (
                  <span key={k} className="absolute" style={{ left: k * 50 * PX_POR_CS }}>
                    {k * 50}
                  </span>
                ))}
              </div>
              {PARTES.map((p) => (
                <div key={p.id} className="relative h-6 border-b border-stone-800">
                  {trechos
                    .filter((x) => x.m.quem === l.id && x.m.partes.includes(p.id))
                    .map((x, k) => (
                      <div
                        key={k}
                        className="absolute top-1 h-4 overflow-hidden whitespace-nowrap rounded-sm px-1 text-[10px] leading-4 text-white/90"
                        style={{ left: x.de * PX_POR_CS, width: Math.max(1, (x.ate - x.de) * PX_POR_CS), background: COR_FASE[x.fase] }}
                        title={`${x.m.rotulo}: ${NOME_FASE[x.fase]} de ${x.de} a ${x.ate}`}
                      >
                        {x.fase === 'armacao' || x.fase === 'armada' ? x.m.rotulo : ''}
                      </div>
                    ))}
                </div>
              ))}
            </div>
          ))}
          <div className="pointer-events-none absolute top-0 bottom-0 w-px bg-amber-400" style={{ left: cursor }} />
        </div>
      </div>
    </div>
  );
}

export default function LinhaDoTempo({ duelo }: { duelo: Duelo }) {
  const [aba, setAba] = useState<'registro' | 'corpo'>('registro');
  const [aberta, setAberta] = useState(true);
  return (
    <section
      className={`absolute bottom-4 left-[19rem] rounded-lg bg-stone-900/95 text-sm text-stone-200 ${duelo.jogo.humano === null ? 'right-4' : 'right-4 xl:right-[22rem]'}`}
    >
      <div className="flex items-center gap-2 border-b border-stone-800 px-3 py-1.5">
        {(
          [
            ['registro', 'Linha do tempo'],
            ['corpo', 'Corpo'],
          ] as const
        ).map(([id, nome]) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              setAba(id);
              setAberta(true);
            }}
            className={`rounded px-2 py-0.5 ${aba === id && aberta ? 'bg-stone-700 text-stone-50' : 'text-stone-400'}`}
          >
            {nome}
          </button>
        ))}
        {duelo.jogador && <span className="text-xs text-stone-500">só o que {duelo.nomes[duelo.jogador] ?? duelo.jogador} percebeu</span>}
        <button type="button" onClick={() => setAberta((v) => !v)} className="ml-auto text-xs text-stone-400 underline">
          {aberta ? 'Esconder' : 'Mostrar'}
        </button>
      </div>
      {aberta && <div className="max-h-[32vh] overflow-y-auto px-3 py-2">{aba === 'registro' ? <Tabela duelo={duelo} /> : <Corpo duelo={duelo} />}</div>}
      {duelo.lote && (
        <div className="border-t border-stone-800 px-3 py-2">
          <div className="flex justify-between">
            <span className="text-stone-400">
              Lote{!duelo.lote.texto && !duelo.lote.erro ? `: ${duelo.lote.feitos} de ${duelo.lote.n}` : ''}
            </span>
            <button type="button" className="text-xs text-stone-400 underline" onClick={duelo.fecharLote}>
              Fechar
            </button>
          </div>
          {!duelo.lote.texto && !duelo.lote.erro && (
            <div className="mt-1 h-1.5 rounded bg-stone-800">
              <div className="h-1.5 rounded bg-amber-500" style={{ width: `${(100 * duelo.lote.feitos) / duelo.lote.n}%` }} />
            </div>
          )}
          {duelo.lote.erro && <p className="text-xs text-red-300">{duelo.lote.erro}</p>}
          {duelo.lote.texto && <pre className="max-h-[24vh] overflow-y-auto text-xs whitespace-pre-wrap text-stone-300">{duelo.lote.texto}</pre>}
        </div>
      )}
    </section>
  );
}
