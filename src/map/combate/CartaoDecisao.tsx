import { useEffect, useState, type ReactNode } from 'react';
import { DIRECOES_RELATIVAS, direcaoRelativa, textoAcao, textoMotivo, type DirecaoRelativa } from '../../../combate/declarar.ts';
import type { Acao, Golpe, LadoCorte } from '../../../combate/tipos.ts';
import type { Duelo } from './useDuelo.ts';

const botao = 'rounded bg-stone-800 px-2 py-1 hover:bg-stone-700 disabled:opacity-40';
const FASE: Record<string, string> = {
  armacao: 'armação',
  segurando: 'segurando',
  execucao: 'execução',
  retomada: 'retomada',
  cancelando: 'desarmando',
  armada: 'armada',
};
const fmt = (n: number) => String(Math.round(n * 100) / 100).replace('.', ',');
// O que o roteiro faz por dentro e não interessa ao jogador.
const interna = (a: Acao) => a.tipo === 'pararEspera' || a.tipo === 'lembrar';

function Titulo({ children }: { children: ReactNode }) {
  return <div className="mt-2 mb-0.5 text-xs text-stone-400">{children}</div>;
}

export default function CartaoDecisao({ duelo }: { duelo: Duelo }) {
  const { pausa, jogo, resultado } = duelo;
  const [fila, setFila] = useState<Acao[]>([]);
  const [meio, setMeio] = useState(false);
  const [lado, setLado] = useState<LadoCorte>('direita');
  const [segurar, setSegurar] = useState(false);
  const [espera, setEspera] = useState(10);

  // Decisão nova: começa da fila que ele já tinha.
  const chave = `${jogo.decisoes.length}-${pausa?.t}`;
  useEffect(() => {
    setFila((pausa?.visao.eu.fila ?? []).filter((a) => !interna(a)));
  }, [chave]); // eslint-disable-line react-hooks/exhaustive-deps

  const lutador = jogo.humano === null ? undefined : resultado?.lutadores.find((l) => l.id === jogo.humano);
  if (!lutador || !resultado) return null;
  const ficha = lutador.ficha;
  const nomeDe = (id: string) => resultado.lutadores.find((l) => l.id === id)?.nome ?? id;
  const nomesArmas = Object.fromEntries(Object.values(ficha.armas).map((a) => [a.id, a.nome]));
  const fim = resultado?.fim;

  const rodape = (
    <div className="mt-3 flex flex-wrap gap-1 text-xs">
      <button type="button" className={botao} onClick={duelo.desfazerDecisao} disabled={jogo.decisoes.length === 0}>
        Voltar uma decisão
      </button>
      {pausa && (
        <button type="button" className={botao} onClick={duelo.roteiroNoResto}>
          Roteiro joga o resto
        </button>
      )}
      <button type="button" className={botao} onClick={() => duelo.jogar(null)}>
        Parar de jogar
      </button>
    </div>
  );

  if (!pausa) {
    return (
      <aside className="absolute top-4 right-4 z-10 w-80 rounded-lg bg-stone-900/95 p-4 text-sm text-stone-200">
        <h2 className="font-semibold text-stone-50">Fim do duelo</h2>
        <p className="text-stone-400">
          {fim?.motivo === 'fora de combate' ? `${fim.foraDeCombate.map(nomeDe).join(' e ')} fora no ${fim.t}` : `Parou no ${fim?.t}`}
        </p>
        <p className="text-xs text-stone-500">{jogo.decisoes.length} decisões</p>
        {rodape}
      </aside>
    );
  }

  const v = pausa.visao;
  const add = (a: Acao) => setFila((f) => [...f, a]);
  const passo = (rel: DirecaoRelativa) => {
    const novo = { direcao: direcaoRelativa(v, rel), tamanho: meio ? ('meio' as const) : ('inteiro' as const) };
    setFila((f) => {
      const ultimo = f[f.length - 1];
      // Passos seguidos viram uma sequência: uma armação, uma retomada.
      if (ultimo?.tipo === 'passos') return [...f.slice(0, -1), { ...ultimo, passos: [...ultimo.passos, novo] }];
      return [...f, { tipo: 'passos', passos: [novo] }];
    });
  };
  const ataque = (golpe: Golpe) => add({ tipo: 'ataque', golpe, lado: golpe === 'corte' ? lado : undefined, segurar: segurar || undefined });
  const golpesDaArma = v.eu.arma ? (Object.keys(ficha.armas[v.eu.arma]?.golpes ?? {}) as Golpe[]) : [];
  const esperando = v.eu.movimentos.some((m) => m.tipo === 'esperar');
  const confirmar = () => duelo.decidir(esperando ? [{ tipo: 'pararEspera' }, ...fila] : fila);
  const sugestao = (pausa.sugestao ?? []).filter((a) => !interna(a));

  return (
    <aside className="absolute top-4 right-4 z-10 max-h-[calc(100vh-2rem)] w-80 overflow-y-auto rounded-lg bg-stone-900/95 p-4 text-sm text-stone-200">
      <div className="flex items-baseline justify-between">
        <h2 className="font-semibold" style={{ color: ficha.cor }}>
          {ficha.nome}, sua vez
        </h2>
        <span className="font-mono text-stone-300">{pausa.t} cs</span>
      </div>

      <ul className="mt-1 space-y-0.5">
        {v.motivos
          .filter((m) => m.tipo !== 'lembrete')
          .map((m, k) => (
            <li key={k} className="text-amber-200">
              {textoMotivo(m)}
            </li>
          ))}
      </ul>

      <Titulo>Você</Titulo>
      <div className="text-xs text-stone-300">
        Inimigo a {fmt(v.inimigo.distancia)} quadrados{v.eu.arma ? `, você com ${ficha.armas[v.eu.arma]?.nome.toLowerCase()}` : ', sem arma'}
        <br />
        Livres: {v.eu.partesLivres.length > 0 ? v.eu.partesLivres.map((p) => (p === 'bracos' ? 'braços' : p)).join(', ') : 'nenhuma'}
      </div>
      {v.eu.movimentos.filter((m) => m.tipo !== 'esperar').length > 0 && (
        <ul className="text-xs text-stone-400">
          {v.eu.movimentos
            .filter((m) => m.tipo !== 'esperar')
            .map((m) => (
              <li key={m.id}>
                {m.rotulo}: {FASE[m.fase] ?? m.fase}
                {Number.isFinite(m.fimFase) ? ` até ${m.fimFase}` : ''}
              </li>
            ))}
        </ul>
      )}

      <Titulo>O roteiro faria</Titulo>
      <div className="flex items-start justify-between gap-2 text-xs">
        <span className="text-stone-300">{sugestao.length > 0 ? sugestao.map((a) => textoAcao(a, nomesArmas)).join(', ') : 'seguir a fila'}</span>
        <button type="button" className={`${botao} shrink-0`} onClick={() => duelo.decidir('roteiro')}>
          Usar
        </button>
      </div>

      <Titulo>Passo (em relação ao inimigo)</Titulo>
      <div className="flex items-center gap-2">
        <div className="grid grid-cols-3 gap-1">
          {DIRECOES_RELATIVAS.slice(0, 3).map((d) => (
            <button key={d.id} type="button" className={botao} title={d.nome} onClick={() => passo(d.id)}>
              {d.seta}
            </button>
          ))}
          <button type="button" className={botao} title="Esquerda" onClick={() => passo('esquerda')}>
            ←
          </button>
          <button type="button" className={`${botao} text-xs ${meio ? 'bg-amber-700' : ''}`} title="Meio passo" onClick={() => setMeio((x) => !x)}>
            ½
          </button>
          <button type="button" className={botao} title="Direita" onClick={() => passo('direita')}>
            →
          </button>
          {DIRECOES_RELATIVAS.slice(5).map((d) => (
            <button key={d.id} type="button" className={botao} title={d.nome} onClick={() => passo(d.id)}>
              {d.seta}
            </button>
          ))}
        </div>
        <p className="text-xs text-stone-500">{meio ? 'Meio passo' : 'Passo inteiro'}. Passos seguidos viram uma sequência.</p>
      </div>

      <Titulo>Golpe</Titulo>
      <div className="flex flex-wrap gap-1 text-xs">
        {golpesDaArma.map((g) => (
          <button key={g} type="button" className={botao} onClick={() => ataque(g)}>
            {g === 'estocada' ? 'Estocada' : 'Corte'}
          </button>
        ))}
        {golpesDaArma.includes('corte') && (
          <select value={lado} onChange={(e) => setLado(e.target.value as LadoCorte)} className="rounded bg-stone-800 px-1">
            <option value="direita">vindo da direita</option>
            <option value="esquerda">vindo da esquerda</option>
          </select>
        )}
        <label className="flex items-center gap-1">
          <input type="checkbox" checked={segurar} onChange={(e) => setSegurar(e.target.checked)} />
          segurar
        </label>
      </div>
      <div className="mt-1 flex flex-wrap gap-1 text-xs">
        <button type="button" className={botao} onClick={() => add({ tipo: 'executar' })}>
          Soltar
        </button>
        <button type="button" className={botao} onClick={() => add({ tipo: 'realinhar' })}>
          Realinhar
        </button>
        <button type="button" className={botao} onClick={() => add({ tipo: 'cancelar' })}>
          Desfazer golpe
        </button>
      </div>

      <Titulo>Defesa</Titulo>
      <div className="flex flex-wrap gap-1 text-xs">
        {(['estocada', 'corte'] as const).map((g) => (
          <button key={g} type="button" className={botao} onClick={() => add({ tipo: 'defesa', golpe: g, lado: g === 'corte' ? lado : undefined })}>
            Contra {g}
          </button>
        ))}
        <button type="button" className={botao} onClick={() => add({ tipo: 'corrigirDefesa', golpe: 'estocada' })}>
          Corrigir p/ estocada
        </button>
        <button type="button" className={botao} onClick={() => add({ tipo: 'corrigirDefesa', golpe: 'corte', lado })}>
          Corrigir p/ corte
        </button>
        <button type="button" className={botao} onClick={() => add({ tipo: 'desfazerDefesa' })}>
          Desfazer
        </button>
      </div>

      <Titulo>Outros</Titulo>
      <div className="flex flex-wrap items-center gap-1 text-xs">
        {Object.keys(ficha.armas)
          .filter((a) => a !== v.eu.arma)
          .map((a) => (
            <button key={a} type="button" className={botao} onClick={() => add({ tipo: 'trocarArma', arma: a })}>
              {ficha.armas[a]?.nome ?? a}
            </button>
          ))}
        {([90, -90, 180] as const).map((g) => (
          <button key={g} type="button" className={botao} onClick={() => add({ tipo: 'virar', graus: g })}>
            Virar {g === 90 ? '90° esq.' : g === -90 ? '90° dir.' : '180°'}
          </button>
        ))}
        <input type="number" min={1} value={espera} onChange={(e) => setEspera(Math.max(1, Number(e.target.value)))} className="w-14 rounded bg-stone-800 px-1 py-0.5 text-right" />
        <button type="button" className={botao} onClick={() => add({ tipo: 'esperar', cs: espera })}>
          Esperar
        </button>
      </div>

      <Titulo>Sua fila</Titulo>
      {fila.length === 0 ? (
        <p className="text-xs text-stone-500">Vazia: fica parado até a próxima decisão.</p>
      ) : (
        <ol className="space-y-0.5 text-xs">
          {fila.map((a, k) => (
            <li key={k} className="flex justify-between gap-2">
              <span>
                {k + 1}. {textoAcao(a, nomesArmas)}
              </span>
              <button type="button" className="text-stone-500 hover:text-red-300" onClick={() => setFila((f) => f.filter((_, i) => i !== k))}>
                ×
              </button>
            </li>
          ))}
        </ol>
      )}
      <div className="mt-2 flex gap-1">
        <button type="button" className={`${botao} flex-1 bg-amber-600 text-stone-950 hover:bg-amber-500`} onClick={confirmar}>
          Confirmar
        </button>
        <button type="button" className={botao} onClick={() => setFila([])} disabled={fila.length === 0}>
          Limpar
        </button>
      </div>
      <p className="mt-1 text-xs text-stone-500">Cada ação começa assim que a parte do corpo dela fica livre.</p>

      {rodape}
    </aside>
  );
}
