import { useRef, useState } from 'react';
import { bibliotecaPadrao, errosBiblioteca, type Biblioteca } from '../../combate/biblioteca.ts';
import { baixarJson, useBiblioteca } from './armazem.ts';
import Calculadora from './Calculadora.tsx';
import { botao, Confirmar } from './campos.tsx';
import TelaArmas from './TelaArmas.tsx';
import TelaPersonagens from './TelaPersonagens.tsx';
import TelaRegras from './TelaRegras.tsx';

const ABAS = [
  { id: 'armas', nome: 'Armas' },
  { id: 'personagens', nome: 'Personagens' },
  { id: 'calculadora', nome: 'Calculadora' },
  { id: 'regras', nome: 'Regras' },
] as const;
type Aba = (typeof ABAS)[number]['id'];

export default function Fichas() {
  const { biblioteca, mudar, substituir, aviso, fecharAviso, erroSalvar } = useBiblioteca();
  const [aba, setAba] = useState<Aba>(() => {
    const h = window.location.hash.slice(1);
    return ABAS.some((a) => a.id === h) ? (h as Aba) : 'armas';
  });
  // Troca de tudo por fora (importar, voltar ao padrão): as telas recomeçam.
  const [geracao, setGeracao] = useState(0);
  const [importado, setImportado] = useState<{ nome: string; bib?: Biblioteca; erros?: string[] } | null>(null);
  const arquivo = useRef<HTMLInputElement>(null);

  const trocarTudo = (b: Biblioteca) => {
    substituir(b);
    setGeracao((g) => g + 1);
  };
  const ler = async (f: File) => {
    try {
      const json: unknown = JSON.parse(await f.text());
      const erros = errosBiblioteca(json);
      setImportado(erros.length ? { nome: f.name, erros } : { nome: f.name, bib: json as Biblioteca });
    } catch {
      setImportado({ nome: f.name, erros: ['o arquivo não é JSON'] });
    }
  };
  const irPara = (a: Aba) => {
    setAba(a);
    window.history.replaceState(null, '', `#${a}`);
  };

  return (
    <div className="min-h-screen bg-stone-950 text-stone-200">
      <header className="sticky top-0 z-10 flex flex-wrap items-center gap-2 border-b border-stone-800 bg-stone-950/95 px-6 py-3">
        <h1 className="mr-4 text-lg font-semibold text-stone-50">Fichas</h1>
        {ABAS.map((a) => (
          <button key={a.id} type="button" onClick={() => irPara(a.id)} className={`rounded px-3 py-1 text-sm ${aba === a.id ? 'bg-amber-600 text-stone-950' : 'hover:bg-stone-800'}`}>
            {a.nome}
          </button>
        ))}
        <span className="flex-1" />
        <button type="button" className={botao} onClick={() => baixarJson('fichas-continuo.json', biblioteca)}>
          Exportar
        </button>
        <button type="button" className={botao} onClick={() => arquivo.current?.click()}>
          Importar
        </button>
        <input
          ref={arquivo}
          type="file"
          accept=".json,application/json"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void ler(f);
            e.target.value = '';
          }}
        />
        <Confirmar rotulo="Voltar tudo ao padrão" pergunta="Apagar o que mudou e voltar ao padrão?" onSim={() => trocarTudo(bibliotecaPadrao())} />
        <a href="/map" className="text-sm text-stone-400 underline">
          Arena
        </a>
      </header>

      <div className="space-y-2 px-6 pt-3">
        {aviso && (
          <div className="flex items-center gap-2 rounded bg-amber-900/60 p-2 text-sm">
            {aviso}
            <button type="button" className="underline" onClick={fecharAviso}>
              ok
            </button>
          </div>
        )}
        {erroSalvar && <div className="rounded bg-red-950/70 p-2 text-sm text-red-200">{erroSalvar}</div>}
        {importado && (
          <div className="space-y-1 rounded bg-stone-800 p-2 text-sm">
            {importado.bib ? (
              <div className="flex flex-wrap items-center gap-2">
                <span>
                  {importado.nome}: {importado.bib.armas.length} armas, {importado.bib.personagens.length} personagens. Trocar tudo pelo arquivo?
                </span>
                <button
                  type="button"
                  className="rounded bg-amber-600 px-2 py-1 text-stone-950"
                  onClick={() => {
                    trocarTudo(importado.bib!);
                    setImportado(null);
                  }}
                >
                  Trocar
                </button>
                <button type="button" className={botao} onClick={() => setImportado(null)}>
                  Cancelar
                </button>
              </div>
            ) : (
              <>
                <div className="flex items-center gap-2">
                  <span className="text-red-300">{importado.nome} tem erro, nada foi trocado:</span>
                  <button type="button" className="underline" onClick={() => setImportado(null)}>
                    fechar
                  </button>
                </div>
                <ul className="list-disc pl-5 text-xs text-red-200">
                  {importado.erros!.slice(0, 15).map((e) => (
                    <li key={e}>{e}</li>
                  ))}
                </ul>
              </>
            )}
          </div>
        )}
      </div>

      <main className="px-6 py-4" key={geracao}>
        {aba === 'armas' && <TelaArmas biblioteca={biblioteca} mudar={mudar} />}
        {aba === 'personagens' && <TelaPersonagens biblioteca={biblioteca} mudar={mudar} />}
        {aba === 'calculadora' && <Calculadora biblioteca={biblioteca} />}
        {aba === 'regras' && <TelaRegras biblioteca={biblioteca} mudar={mudar} geracao={geracao} recomecar={() => setGeracao((g) => g + 1)} />}
      </main>
    </div>
  );
}
