import { useEffect, useState, type ReactNode } from 'react';

export const botao = 'rounded bg-stone-800 px-2 py-1 text-sm hover:bg-stone-700 disabled:opacity-40';
export const botaoForte = 'rounded bg-amber-600 px-2 py-1 text-sm text-stone-950 hover:bg-amber-500 disabled:opacity-40';
export const entrada = 'rounded bg-stone-800 px-1.5 py-0.5';

/** Número com vírgula ou ponto. Vazio ou inválido vira NaN (a validação mostra o erro). */
export function Num({ valor, onChange, largura = 'w-16', titulo }: { valor: number; onChange: (n: number) => void; largura?: string; titulo?: string }) {
  const mostrar = (n: number) => (Number.isFinite(n) ? String(n).replace('.', ',') : '');
  const [texto, setTexto] = useState(mostrar(valor));
  const lido = Number(texto.trim().replace(',', '.'));
  // Valor trocado por fora (ex.: voltar ao padrão): mostra o novo. Enquanto digita, mantém o texto.
  useEffect(() => {
    const igual = texto.trim() === '' ? !Number.isFinite(valor) : lido === valor || (Number.isNaN(lido) && Number.isNaN(valor));
    if (!igual) setTexto(mostrar(valor));
  }, [valor]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <input
      inputMode="decimal"
      title={titulo}
      value={texto}
      onChange={(e) => {
        setTexto(e.target.value);
        const t = e.target.value.trim().replace(',', '.');
        onChange(t === '' ? NaN : Number(t));
      }}
      className={`${entrada} ${largura} text-right ${texto.trim() !== '' && !Number.isFinite(lido) ? 'ring-1 ring-red-500' : ''}`}
    />
  );
}

export function Campo({ rotulo, children, dica }: { rotulo: string; children: ReactNode; dica?: string }) {
  return (
    <label className="flex items-center gap-2 text-sm">
      <span className="w-28 shrink-0 text-stone-400">{rotulo}</span>
      {children}
      {dica && <span className="text-xs text-stone-500">{dica}</span>}
    </label>
  );
}

export function ListaErros({ erros }: { erros: string[] }) {
  if (erros.length === 0) return <p className="text-xs text-emerald-400">Sem erros. Salvo.</p>;
  return (
    <div className="rounded bg-red-950/60 p-2 text-xs text-red-200">
      <p className="font-semibold">Com erro, não salvo:</p>
      <ul className="list-disc pl-4">
        {erros.slice(0, 12).map((e) => (
          <li key={e}>{e}</li>
        ))}
        {erros.length > 12 && <li>e mais {erros.length - 12}</li>}
      </ul>
    </div>
  );
}

/** Botão que pede um segundo clique. */
export function Confirmar({ rotulo, pergunta, onSim, perigo = true, desligado }: { rotulo: string; pergunta: string; onSim: () => void; perigo?: boolean; desligado?: boolean }) {
  const [aberto, setAberto] = useState(false);
  if (!aberto)
    return (
      <button type="button" className={botao} disabled={desligado} onClick={() => setAberto(true)}>
        {rotulo}
      </button>
    );
  return (
    <span className="inline-flex items-center gap-1 text-sm">
      <span className="text-stone-300">{pergunta}</span>
      <button
        type="button"
        className={`rounded px-2 py-1 ${perigo ? 'bg-red-700 hover:bg-red-600' : 'bg-amber-600 text-stone-950'}`}
        onClick={() => {
          setAberto(false);
          onSim();
        }}
      >
        Sim
      </button>
      <button type="button" className={botao} onClick={() => setAberto(false)}>
        Não
      </button>
    </span>
  );
}

/** Lista à esquerda: escolher, criar. */
export function Lista<T extends { id: string; nome: string }>({
  itens,
  atual,
  onEscolher,
  onNovo,
  rotuloNovo,
  cor,
  rodape,
}: {
  itens: T[];
  atual: string | null;
  onEscolher: (id: string) => void;
  onNovo: () => void;
  rotuloNovo: string;
  cor?: (x: T) => string | undefined;
  rodape?: ReactNode;
}) {
  return (
    <aside className="w-56 shrink-0 space-y-1">
      {itens.map((x) => (
        <button
          key={x.id}
          type="button"
          onClick={() => onEscolher(x.id)}
          className={`flex w-full items-center gap-2 rounded px-2 py-1 text-left text-sm ${x.id === atual ? 'bg-stone-700 text-stone-50' : 'hover:bg-stone-800'}`}
        >
          {cor && <span className="inline-block h-3 w-3 rounded-full" style={{ background: cor(x) }} />}
          {x.nome}
        </button>
      ))}
      {itens.length === 0 && <p className="px-2 text-xs text-stone-500">Nenhum.</p>}
      <button type="button" className={`${botao} mt-2 w-full`} onClick={onNovo}>
        {rotuloNovo}
      </button>
      {rodape && <div className="pt-2">{rodape}</div>}
    </aside>
  );
}

export const fmt = (n: number, casas = 2) => (Number.isFinite(n) ? String(Math.round(n * 10 ** casas) / 10 ** casas).replace('.', ',') : '?');
