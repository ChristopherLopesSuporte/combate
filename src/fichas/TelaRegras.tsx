import { useCallback } from 'react';
import { copia, errosRegras, type Biblioteca } from '../../combate/biblioteca.ts';
import { NOME_MOVIMENTO, REGRAS_PADRAO, type Regras } from '../../combate/regras.ts';
import type { BaseMovimento } from '../../combate/tipos.ts';
import { Campo, Confirmar, ListaErros, Num } from './campos.tsx';
import { useRascunho } from './rascunho.ts';

type Mudar = (f: (b: Biblioteca) => Biblioteca) => void;

function Editor({ inicial, mudarBib }: { inicial: Regras; mudarBib: Mudar }) {
  const salvar = useCallback((r: Regras) => mudarBib((b) => ({ ...b, regras: r })), [mudarBib]);
  const validar = useCallback((r: Regras) => errosRegras(r), []);
  const { rascunho: r, mudar, erros } = useRascunho(inicial, validar, salvar);
  const num = (k: 'percepcaoBase' | 'pesoLeve' | 'pesoMedio' | 'fatorForMinima' | 'umaMao' | 'umaMaoAlcance' | 'passoDiagonal' | 'quadradoCm', rotulo: string, dica?: string) => (
    <Campo rotulo={rotulo} dica={dica}>
      <Num valor={r[k]} onChange={(n) => mudar((x) => ({ ...x, [k]: n }))} />
    </Campo>
  );
  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <div className="space-y-1.5">
        <h3 className="text-sm text-stone-400">Contas</h3>
        {num('percepcaoBase', 'Percepção', 'Mínimo = isto ÷ (1 + PER ÷ 100)')}
        {num('pesoLeve', 'Peso leve (kg)', 'por mão, até aqui Corpo = AGI')}
        {num('pesoMedio', 'Peso médio (kg)', 'até aqui (FOR + AGI) ÷ 2, acima FOR')}
        {num('fatorForMinima', 'FOR mínima', '= peso por mão × isto')}
        {num('umaMao', 'Uma mão', 'tempos × isto')}
        {num('umaMaoAlcance', 'Uma mão, alcance', 'alcance máximo + isto')}
        {(['leve', 'serio', 'grave'] as const).map((n) => (
          <Campo key={n} rotulo={`Ferimento ${n === 'serio' ? 'sério' : n}`} dica="armação e retomada × isto">
            <Num valor={r.ferimento[n]} onChange={(v) => mudar((x) => ({ ...x, ferimento: { ...x.ferimento, [n]: v } }))} />
          </Campo>
        ))}
        {num('passoDiagonal', 'Passo na diagonal', 'recuo ou lateral: execução e retomada × isto')}
        {num('quadradoCm', 'Quadrado (cm)')}
      </div>
      <div className="space-y-1">
        <h3 className="text-sm text-stone-400">Movimentos (base, com AGI)</h3>
        <table className="text-sm">
          <thead className="text-xs text-stone-500">
            <tr>
              <th />
              <th className="px-1 font-normal">Armação</th>
              <th className="px-1 font-normal">Execução</th>
              <th className="px-1 font-normal">Retomada</th>
            </tr>
          </thead>
          <tbody>
            {(Object.keys(REGRAS_PADRAO.movimentos) as BaseMovimento[]).map((id) => (
              <tr key={id}>
                <td className="pr-2 text-stone-300">{NOME_MOVIMENTO[id]}</td>
                {(['armacao', 'execucao', 'retomada'] as const).map((f) => (
                  <td key={f} className="px-1">
                    <Num
                      valor={r.movimentos[id]?.[f] ?? NaN}
                      onChange={(v) => mudar((x) => ({ ...x, movimentos: { ...x.movimentos, [id]: { ...x.movimentos[id], [f]: v } } }))}
                      largura="w-14"
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="lg:col-span-2">
        <ListaErros erros={erros} />
      </div>
    </div>
  );
}

export default function TelaRegras({ biblioteca, mudar, geracao, recomecar }: { biblioteca: Biblioteca; mudar: Mudar; geracao: number; recomecar: () => void }) {
  return (
    <div className="space-y-3">
      <Confirmar
        rotulo="Voltar as regras ao padrão"
        pergunta="Voltar as regras ao padrão?"
        onSim={() => {
          mudar((b) => ({ ...b, regras: copia(REGRAS_PADRAO) }));
          recomecar();
        }}
      />
      <Editor key={geracao} inicial={biblioteca.regras} mudarBib={mudar} />
    </div>
  );
}
