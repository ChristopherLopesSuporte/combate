import { useCallback, useState } from 'react';
import { copia, novoId, reporPadroes, type Biblioteca } from '../../combate/biblioteca.ts';
import { ROTEIROS } from '../../combate/controladores/padrao.ts';
import type { Roteiro } from '../../combate/controladores/roteiro.ts';
import { CORPO_HUMANO, errosPersonagem, LOCAIS, type Personagem } from '../../combate/modelo.ts';
import type { Local } from '../../combate/tipos.ts';
import { botao, Campo, Confirmar, entrada, Lista, ListaErros, Num } from './campos.tsx';
import { useRascunho } from './rascunho.ts';

type Mudar = (f: (b: Biblioteca) => Biblioteca) => void;

const NOME_LOCAL: Record<Local, string> = { tronco: 'tronco', braco: 'braço', perna: 'perna', cabeca: 'cabeça' };
const textoRoteiro = (r: Roteiro) => JSON.stringify(r, null, 2);

function EditorPersonagem({ inicial, biblioteca, mudarBib, onEscolher }: { inicial: Personagem; biblioteca: Biblioteca; mudarBib: Mudar; onEscolher: (id: string | null) => void }) {
  const ids = biblioteca.armas.map((a) => a.id);
  const salvar = useCallback((p: Personagem) => mudarBib((b) => ({ ...b, personagens: b.personagens.map((x) => (x.id === p.id ? p : x)) })), [mudarBib]);
  const validar = useCallback((p: Personagem) => errosPersonagem(p, 'personagem', ids), [ids.join(',')]); // eslint-disable-line react-hooks/exhaustive-deps
  const { rascunho: p, mudar, bloquear, erros } = useRascunho(inicial, validar, salvar);
  const [roteiro, setRoteiro] = useState(textoRoteiro(inicial.roteiro));
  const [copiarDe, setCopiarDe] = useState(biblioteca.personagens.find((x) => x.id !== inicial.id)?.id ?? inicial.id);

  const leva = (arma: string) => p.armas.find((a) => a.arma === arma);
  const alternarArma = (arma: string) =>
    mudar((x) => ({ ...x, armas: leva(arma) ? x.armas.filter((a) => a.arma !== arma) : [...x.armas, { arma }] }));
  const comecaCom = (arma: string) =>
    mudar((x) => ({ ...x, armas: [...x.armas.filter((a) => a.arma === arma), ...x.armas.filter((a) => a.arma !== arma)] }));
  const umaMao = (arma: string, sim: boolean) =>
    mudar((x) => ({ ...x, armas: x.armas.map((a) => (a.arma === arma ? { arma, ...(sim ? { umaMao: true } : {}) } : a)) }));
  const hab = (arma: string, n: number) =>
    mudar((x) => {
      const h = { ...x.hab };
      if (n === 0) delete h[arma];
      else h[arma] = n;
      return { ...x, hab: h };
    });
  const atributo = (k: keyof Personagem['atributos'], n: number) => mudar((x) => ({ ...x, atributos: { ...x.atributos, [k]: n } }));
  const corpo = (f: (c: Personagem['corpo']) => Personagem['corpo']) => mudar((x) => ({ ...x, corpo: f(x.corpo) }));
  const lerRoteiroTexto = (texto: string) => {
    setRoteiro(texto);
    try {
      bloquear('roteiro', null, { ...p, roteiro: JSON.parse(texto) as Roteiro });
    } catch {
      bloquear('roteiro', 'roteiro: o texto não é JSON válido');
    }
  };
  const copiarRoteiro = () => {
    const outro = biblioteca.personagens.find((x) => x.id === copiarDe);
    if (outro) lerRoteiroTexto(textoRoteiro(outro.roteiro));
  };

  const duplicar = () => {
    const novo = { ...copia(p), id: novoId(`${p.nome} copia`, biblioteca.personagens.map((x) => x.id)), nome: `${p.nome} (cópia)` };
    mudarBib((b) => ({ ...b, personagens: [...b.personagens, novo] }));
    onEscolher(novo.id);
  };
  const grande = p.corpo.quadrados.largura > 1 || p.corpo.quadrados.comprimento > 1;

  return (
    <div className="max-w-3xl flex-1 space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-block h-4 w-4 rounded-full" style={{ background: p.cor }} />
        <h2 className="text-lg font-semibold text-stone-50">{p.nome || 'Sem nome'}</h2>
        <span className="text-xs text-stone-500">id {p.id}</span>
        <span className="flex-1" />
        <button type="button" className={botao} onClick={duplicar}>
          Duplicar
        </button>
        <Confirmar
          rotulo="Apagar"
          pergunta="Apagar o personagem?"
          onSim={() => {
            mudarBib((b) => ({ ...b, personagens: b.personagens.filter((x) => x.id !== p.id) }));
            onEscolher(null);
          }}
        />
      </div>

      <div className="grid grid-cols-2 gap-x-6 gap-y-1.5">
        <Campo rotulo="Nome">
          <input value={p.nome} onChange={(e) => mudar((x) => ({ ...x, nome: e.target.value }))} className={`${entrada} w-40`} />
        </Campo>
        <Campo rotulo="Cor">
          <input type="color" value={p.cor} onChange={(e) => mudar((x) => ({ ...x, cor: e.target.value }))} className="h-7 w-12 rounded bg-stone-800" />
        </Campo>
        {(['FOR', 'AGI', 'PER', 'INT'] as const).map((k) => (
          <Campo key={k} rotulo={k} dica={k === 'INT' ? 'guardado, não entra em conta' : undefined}>
            <Num valor={p.atributos[k]} onChange={(n) => atributo(k, n)} />
          </Campo>
        ))}
      </div>

      <section>
        <h3 className="mb-1 text-sm text-stone-400">Armas e HAB</h3>
        <table className="text-sm">
          <thead className="text-xs text-stone-500">
            <tr>
              <th className="pr-3 text-left font-normal">Leva</th>
              <th className="pr-3 text-left font-normal">Arma</th>
              <th className="pr-3 font-normal">HAB</th>
              <th className="pr-3 font-normal">Uma mão</th>
              <th className="font-normal">Começa na mão</th>
            </tr>
          </thead>
          <tbody>
            {biblioteca.armas.map((a) => {
              const l = leva(a.id);
              return (
                <tr key={a.id}>
                  <td className="pr-3">
                    <input type="checkbox" checked={!!l} onChange={() => alternarArma(a.id)} />
                  </td>
                  <td className="pr-3">{a.nome}</td>
                  <td className="pr-3">
                    <Num valor={p.hab[a.id] ?? 0} onChange={(n) => hab(a.id, Number.isNaN(n) ? 0 : n)} largura="w-14" />
                  </td>
                  <td className="pr-3 text-center">
                    {a.maos === 2 && l ? <input type="checkbox" checked={!!l.umaMao} onChange={(e) => umaMao(a.id, e.target.checked)} /> : <span className="text-stone-600">-</span>}
                  </td>
                  <td className="text-center">{l && <input type="radio" name={`comeca-${p.id}`} checked={p.armas[0]?.arma === a.id} onChange={() => comecaCom(a.id)} />}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      <section className="space-y-1.5">
        <h3 className="text-sm text-stone-400">Corpo</h3>
        <Campo rotulo="Quadrados" dica={grande ? 'ainda não suportado no duelo' : 'largura e comprimento'}>
          <Num valor={p.corpo.quadrados.largura} onChange={(n) => corpo((c) => ({ ...c, quadrados: { ...c.quadrados, largura: n } }))} largura="w-12" />
          <Num valor={p.corpo.quadrados.comprimento} onChange={(n) => corpo((c) => ({ ...c, quadrados: { ...c.quadrados, comprimento: n } }))} largura="w-12" />
        </Campo>
        <Campo rotulo="Espessura" dica="quadrados, entra na perfuração">
          <Num valor={p.corpo.espessura} onChange={(n) => corpo((c) => ({ ...c, espessura: n }))} largura="w-14" />
        </Campo>
        <Campo rotulo="Partes">
          {LOCAIS.map((l) => (
            <label key={l} className="flex items-center gap-1">
              <input
                type="checkbox"
                checked={p.corpo.partes.includes(l)}
                onChange={() => corpo((c) => ({ ...c, partes: c.partes.includes(l) ? c.partes.filter((x) => x !== l) : LOCAIS.filter((x) => x === l || c.partes.includes(x)) }))}
              />
              {NOME_LOCAL[l]}
            </label>
          ))}
        </Campo>
        <div className="flex items-start gap-2 text-sm">
          <span className="w-28 shrink-0 text-stone-400">Local pelo d10</span>
          <div className="space-y-1">
            {p.corpo.locais.map((l, k) => (
              <div key={k} className="flex items-center gap-1">
                <span className="text-xs text-stone-500">até</span>
                <Num valor={l.ate} onChange={(n) => corpo((c) => ({ ...c, locais: c.locais.map((y, j) => (j === k ? { ...y, ate: n } : y)) }))} largura="w-12" />
                <select value={l.local} onChange={(e) => corpo((c) => ({ ...c, locais: c.locais.map((y, j) => (j === k ? { ...y, local: e.target.value as Local } : y)) }))} className={entrada}>
                  {LOCAIS.map((x) => (
                    <option key={x} value={x}>
                      {NOME_LOCAL[x]}
                    </option>
                  ))}
                </select>
                <button type="button" className="text-xs text-stone-500 hover:text-red-300" onClick={() => corpo((c) => ({ ...c, locais: c.locais.filter((_, j) => j !== k) }))}>
                  tirar
                </button>
              </div>
            ))}
            <div className="flex gap-1">
              <button type="button" className={botao} onClick={() => corpo((c) => ({ ...c, locais: [...c.locais, { ate: 10, local: c.partes[0] ?? 'tronco' }] }))}>
                + Faixa
              </button>
              <button type="button" className={botao} onClick={() => corpo(() => copia(CORPO_HUMANO))}>
                Corpo humano padrão
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className="space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-sm text-stone-400">Roteiro</h3>
          <span className="flex-1" />
          <select value={copiarDe} onChange={(e) => setCopiarDe(e.target.value)} className={`${entrada} text-sm`}>
            {biblioteca.personagens.map((x) => (
              <option key={x.id} value={x.id}>
                {x.nome}
              </option>
            ))}
          </select>
          <Confirmar rotulo="Copiar o roteiro dele" pergunta="Trocar o roteiro?" perigo={false} onSim={copiarRoteiro} />
        </div>
        <textarea value={roteiro} spellCheck={false} rows={18} onChange={(e) => lerRoteiroTexto(e.target.value)} className={`${entrada} w-full font-mono text-xs`} />
      </section>

      <ListaErros erros={erros} />
    </div>
  );
}

export default function TelaPersonagens({ biblioteca, mudar }: { biblioteca: Biblioteca; mudar: Mudar }) {
  const [atual, setAtual] = useState<string | null>(biblioteca.personagens[0]?.id ?? null);
  const [geracao, setGeracao] = useState(0);
  const p = biblioteca.personagens.find((x) => x.id === atual);
  const novo = () => {
    const ids = biblioteca.personagens.map((x) => x.id);
    const roteiro = copia(biblioteca.personagens[0]?.roteiro ?? ROTEIROS.lanceiro);
    const n: Personagem = {
      id: novoId('novo personagem', ids),
      nome: 'Novo personagem',
      cor: '#a16207',
      atributos: { FOR: 0, AGI: 0, PER: 0, INT: 0 },
      hab: {},
      armas: biblioteca.armas[0] ? [{ arma: biblioteca.armas[0].id }] : [],
      roteiro,
      corpo: copia(CORPO_HUMANO),
    };
    mudar((b) => ({ ...b, personagens: [...b.personagens, n] }));
    setAtual(n.id);
  };
  return (
    <div className="flex gap-6">
      <Lista
        itens={biblioteca.personagens}
        atual={atual}
        onEscolher={setAtual}
        onNovo={novo}
        rotuloNovo="Novo personagem"
        cor={(x) => x.cor}
        rodape={
          <Confirmar
            rotulo="Repor os personagens padrão"
            pergunta="Repor?"
            perigo={false}
            onSim={() => {
              mudar((b) => reporPadroes(b, 'personagens'));
              setGeracao((g) => g + 1);
            }}
          />
        }
      />
      {p ? (
        <EditorPersonagem key={`${p.id}-${geracao}-${biblioteca.armas.map((a) => a.id).join(',')}`} inicial={p} biblioteca={biblioteca} mudarBib={mudar} onEscolher={setAtual} />
      ) : (
        <p className="text-stone-500">Escolha um personagem.</p>
      )}
    </div>
  );
}
