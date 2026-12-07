import { useCallback, useState } from 'react';
import { copia, novoId, reporPadroes, usosDaArma, type Biblioteca } from '../../combate/biblioteca.ts';
import { pesoDaArma } from '../../combate/ficha.ts';
import { errosArma, type Arma, type AtaqueArma } from '../../combate/modelo.ts';
import type { Regras } from '../../combate/regras.ts';
import type { CaixaCorte, Golpe } from '../../combate/tipos.ts';
import { botao, Campo, Confirmar, entrada, fmt, Lista, ListaErros, Num } from './campos.tsx';
import { useRascunho } from './rascunho.ts';

type Mudar = (f: (b: Biblioteca) => Biblioteca) => void;

const textoArea = (area: CaixaCorte[] | undefined) => `[\n${(area ?? []).map((c) => `  ${JSON.stringify(c)}`).join(',\n')}\n]`;

const ataqueNovo = (tipo: Golpe): AtaqueArma =>
  tipo === 'estocada'
    ? { nome: 'Estocada', tipo, base: { armacao: 0, execucao: 0, retomada: 0 }, alcance: [0, 1], percurso: 1, espaco: { lado: 0, atras: 0 }, valor: 0 }
    : { nome: 'Corte', tipo, base: { armacao: 0, execucao: 0, retomada: 0 }, espaco: { lado: 0, atras: 0 }, valor: 0, area: [], areaExecucao: 1 };

function Peso({ arma, regras }: { arma: Arma; regras: Regras }) {
  if (!Number.isFinite(arma.peso) || arma.peso <= 0) return null;
  const linha = (umaMao: boolean) => {
    const p = pesoDaArma(arma, umaMao, regras);
    return `${fmt(p.pesoPorMao)} kg por mão, Corpo = ${p.regraCorpo}, FOR mínima ${fmt(p.forMinima)}`;
  };
  return (
    <div className="rounded bg-stone-950/60 p-2 text-sm">
      <div>{linha(false)}</div>
      {arma.maos === 2 && <div className="text-stone-400">Numa mão: {linha(true)}, tempos × {fmt(regras.umaMao)}</div>}
    </div>
  );
}

function EditorAtaque({ at, k, mudar, bloquear }: { at: AtaqueArma; k: number; mudar: (f: (a: AtaqueArma) => AtaqueArma) => void; bloquear: (msg: string | null, area?: CaixaCorte[]) => void }) {
  const [area, setArea] = useState(textoArea(at.area));
  const tempo = (campo: 'armacao' | 'execucao' | 'retomada') => (
    <Num valor={at.base[campo]} onChange={(n) => mudar((a) => ({ ...a, base: { ...a.base, [campo]: n } }))} largura="w-14" />
  );
  return (
    <div className="space-y-1.5 rounded border border-stone-700 p-2">
      <Campo rotulo="Nome">
        <input value={at.nome} onChange={(e) => mudar((a) => ({ ...a, nome: e.target.value }))} className={`${entrada} w-40`} />
        <span className="text-xs text-stone-500">{at.tipo}</span>
      </Campo>
      <Campo rotulo="Base (cs)" dica="armação e retomada com HAB, execução com Corpo">
        {tempo('armacao')} {tempo('execucao')} {tempo('retomada')}
      </Campo>
      <Campo rotulo="Espaço" dica="lado e atrás, em quadrados">
        <Num valor={at.espaco.lado} onChange={(n) => mudar((a) => ({ ...a, espaco: { ...a.espaco, lado: n } }))} largura="w-14" />
        <Num valor={at.espaco.atras} onChange={(n) => mudar((a) => ({ ...a, espaco: { ...a.espaco, atras: n } }))} largura="w-14" />
      </Campo>
      <Campo rotulo="Valor do golpe">
        <Num valor={at.valor} onChange={(n) => mudar((a) => ({ ...a, valor: n }))} largura="w-14" />
      </Campo>
      {at.tipo === 'estocada' ? (
        <>
          <Campo rotulo="Alcance" dica="mínimo e máximo, em quadrados">
            <Num valor={at.alcance?.[0] ?? NaN} onChange={(n) => mudar((a) => ({ ...a, alcance: [n, a.alcance?.[1] ?? NaN] }))} largura="w-14" />
            <Num valor={at.alcance?.[1] ?? NaN} onChange={(n) => mudar((a) => ({ ...a, alcance: [a.alcance?.[0] ?? NaN, n] }))} largura="w-14" />
          </Campo>
          <Campo rotulo="Percurso" dica={at.alcance ? `máximo − mínimo = ${fmt(at.alcance[1] - at.alcance[0])}` : undefined}>
            <Num valor={at.percurso ?? NaN} onChange={(n) => mudar((a) => ({ ...a, percurso: n }))} largura="w-14" />
          </Campo>
        </>
      ) : (
        <>
          <Campo rotulo="Execução da área" dica="a área foi escrita para esta execução">
            <Num valor={at.areaExecucao ?? NaN} onChange={(n) => mudar((a) => ({ ...a, areaExecucao: n }))} largura="w-14" />
          </Campo>
          <div className="text-xs text-stone-400">Área: frente e lado (de, até, positivo = direita), chegada t e travessia em cs</div>
          <textarea
            value={area}
            spellCheck={false}
            rows={Math.min(14, (at.area?.length ?? 0) + 3)}
            onChange={(e) => {
              setArea(e.target.value);
              try {
                bloquear(null, JSON.parse(e.target.value) as CaixaCorte[]);
              } catch {
                bloquear(`ataques[${k}].area: o texto não é JSON válido`);
              }
            }}
            className={`${entrada} w-full font-mono text-xs`}
          />
        </>
      )}
    </div>
  );
}

function EditorArma({ arma, biblioteca, mudarBib, onEscolher }: { arma: Arma; biblioteca: Biblioteca; mudarBib: Mudar; onEscolher: (id: string | null) => void }) {
  const salvar = useCallback((a: Arma) => mudarBib((b) => ({ ...b, armas: b.armas.map((x) => (x.id === a.id ? a : x)) })), [mudarBib]);
  const validar = useCallback((a: Arma) => errosArma(a, 'arma'), []);
  const { rascunho: a, mudar, bloquear, erros } = useRascunho(arma, validar, salvar);
  const usos = usosDaArma(biblioteca, arma.id);
  const tipos = a.ataques.map((x) => x.tipo);

  const duplicar = () => {
    const nova = { ...copia(a), id: novoId(`${a.nome} copia`, biblioteca.armas.map((x) => x.id)), nome: `${a.nome} (cópia)` };
    mudarBib((b) => ({ ...b, armas: [...b.armas, nova] }));
    onEscolher(nova.id);
  };
  const apagar = () => {
    // Tira também o HAB dela de quem tinha.
    mudarBib((b) => ({
      ...b,
      armas: b.armas.filter((x) => x.id !== arma.id),
      personagens: b.personagens.map((p) => ({ ...p, hab: Object.fromEntries(Object.entries(p.hab).filter(([k]) => k !== arma.id)) })),
    }));
    onEscolher(null);
  };

  return (
    <div className="max-w-2xl flex-1 space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-lg font-semibold text-stone-50">{a.nome || 'Sem nome'}</h2>
        <span className="text-xs text-stone-500">id {a.id}</span>
        <span className="flex-1" />
        <button type="button" className={botao} onClick={duplicar}>
          Duplicar
        </button>
        {usos.length > 0 ? (
          <span className="text-xs text-stone-500">Usada por {usos.join(', ')}. Tire dela para apagar.</span>
        ) : (
          <Confirmar rotulo="Apagar" pergunta="Apagar a arma?" onSim={apagar} />
        )}
      </div>
      <Campo rotulo="Nome">
        <input value={a.nome} onChange={(e) => mudar((x) => ({ ...x, nome: e.target.value }))} className={`${entrada} w-48`} />
      </Campo>
      <Campo rotulo="Peso (kg)">
        <Num valor={a.peso} onChange={(n) => mudar((x) => ({ ...x, peso: n }))} />
      </Campo>
      <Campo rotulo="Mãos">
        <select value={a.maos} onChange={(e) => mudar((x) => ({ ...x, maos: Number(e.target.value) as 1 | 2 }))} className={entrada}>
          <option value={1}>1</option>
          <option value={2}>2</option>
        </select>
      </Campo>
      <Peso arma={a} regras={biblioteca.regras} />
      <Campo rotulo="Defesa (base)" dica="armação e retomada, com HAB">
        <Num valor={a.defesa} onChange={(n) => mudar((x) => ({ ...x, defesa: n }))} />
      </Campo>
      <div className="flex items-center gap-2 pt-1">
        <span className="text-sm text-stone-400">Ataques</span>
        {(['estocada', 'corte'] as const).map((g) => (
          <button key={g} type="button" className={botao} disabled={tipos.includes(g)} onClick={() => mudar((x) => ({ ...x, ataques: [...x.ataques, ataqueNovo(g)] }))}>
            + {g === 'estocada' ? 'Estocada' : 'Corte'}
          </button>
        ))}
      </div>
      {a.ataques.map((at, k) => (
        <div key={at.tipo} className="relative">
          <EditorAtaque
            at={at}
            k={k}
            mudar={(f) => mudar((x) => ({ ...x, ataques: x.ataques.map((y, j) => (j === k ? f(y) : y)) }))}
            bloquear={(msg, area) =>
              bloquear(`area-${at.tipo}`, msg, area ? { ...a, ataques: a.ataques.map((y, j) => (j === k ? { ...y, area } : y)) } : undefined)
            }
          />
          <button
            type="button"
            className="absolute top-2 right-2 text-xs text-stone-500 hover:text-red-300"
            onClick={() => bloquear(`area-${at.tipo}`, null, { ...a, ataques: a.ataques.filter((_, j) => j !== k) })}
          >
            tirar
          </button>
        </div>
      ))}
      <ListaErros erros={erros} />
    </div>
  );
}

export default function TelaArmas({ biblioteca, mudar }: { biblioteca: Biblioteca; mudar: Mudar }) {
  const [atual, setAtual] = useState<string | null>(biblioteca.armas[0]?.id ?? null);
  // Muda quando a arma é trocada por fora (repor padrões): o editor recomeça.
  const [geracao, setGeracao] = useState(0);
  const arma = biblioteca.armas.find((a) => a.id === atual);
  const nova = () => {
    const base = biblioteca.armas.find((a) => a.id === 'adaga') ?? biblioteca.armas[0];
    const a: Arma = base
      ? { ...copia(base), id: novoId('nova arma', biblioteca.armas.map((x) => x.id)), nome: 'Nova arma' }
      : { id: novoId('nova arma', []), nome: 'Nova arma', peso: 1, maos: 1, defesa: 0, ataques: [ataqueNovo('estocada')] };
    mudar((b) => ({ ...b, armas: [...b.armas, a] }));
    setAtual(a.id);
  };
  return (
    <div className="flex gap-6">
      <Lista
        itens={biblioteca.armas}
        atual={atual}
        onEscolher={setAtual}
        onNovo={nova}
        rotuloNovo="Nova arma"
        rodape={<Confirmar rotulo="Repor as armas padrão" pergunta="Repor?" perigo={false} onSim={() => {
              mudar((b) => reporPadroes(b, 'armas'));
              setGeracao((g) => g + 1);
            }}
          />
        }
      />
      {arma ? (
        <EditorArma key={`${arma.id}-${geracao}`} arma={arma} biblioteca={biblioteca} mudarBib={mudar} onEscolher={setAtual} />
      ) : (
        <p className="text-stone-500">Escolha uma arma.</p>
      )}
    </div>
  );
}
