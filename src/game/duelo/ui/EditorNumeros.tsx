import React from 'react';
import type { Contexto } from '../derivacao';
import { forcaDefesa, golpeEfetivo, maestria, parryEfetivo } from '../derivacao';
import type { Arma, Ficha, NivelFamiliaridade } from '../tipos';
import type { Regras } from '../config/regras';

/**
 * Editor dos numeros do sistema.
 *
 * E' a razao de ser do jogo de teste: mexer em atributo, tempo de arma ou
 * constante de regra e ver o duelo mudar. Cada campo derivado mostra o valor da
 * FORMULA ao lado, para dar para comparar antes de fixar um valor geral.
 */

interface Props {
  ctx: Contexto;
  onFicha: (id: string, patch: (f: Ficha) => Ficha) => void;
  onArma: (id: string, patch: (a: Arma) => Arma) => void;
  onRegras: (patch: (r: Regras) => Regras) => void;
}

const Campo: React.FC<{
  rotulo: string;
  valor: number;
  passo?: number;
  sufixo?: string;
  dica?: string;
  onChange: (v: number) => void;
}> = ({ rotulo, valor, passo = 1, sufixo, dica, onChange }) => (
  <label className="flex items-center justify-between gap-2 text-[11px]" title={dica}>
    <span className="text-gray-400">{rotulo}</span>
    <span className="flex items-center gap-1">
      <input
        type="number"
        step={passo}
        value={Number.isFinite(valor) ? valor : 0}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-20 rounded border border-gray-700 bg-gray-900 px-1 py-0.5 text-right text-gray-100"
      />
      {sufixo && <span className="w-6 text-gray-500">{sufixo}</span>}
    </span>
  </label>
);

const Secao: React.FC<{ titulo: string; children: React.ReactNode }> = ({ titulo, children }) => (
  <section className="rounded border border-gray-800 bg-gray-900/40 p-2">
    <h4 className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-gray-400">
      {titulo}
    </h4>
    <div className="flex flex-col gap-1">{children}</div>
  </section>
);

const NIVEIS: NivelFamiliaridade[] = ['propria', 'familia', 'vista', 'nunca'];

export const EditorNumeros: React.FC<Props> = ({ ctx, onFicha, onArma, onRegras }) => {
  return (
    <div className="flex flex-col gap-4 text-xs">
      {/* ---- Fichas ---- */}
      {Object.values(ctx.fichas).map((ficha) => {
        const arma = ctx.armas[ficha.armaEmMaos];
        const maestriaCalculada =
          arma.pesos.for * ficha.atributos.for +
          arma.pesos.agi * ficha.atributos.agi +
          arma.pesos.hab * ficha.atributos.hab;

        return (
          <Secao key={ficha.id} titulo={`Ficha: ${ficha.nome}`}>
            <div className="grid grid-cols-2 gap-x-4">
              <Campo
                rotulo="FOR"
                valor={ficha.atributos.for}
                onChange={(v) => onFicha(ficha.id, (f) => ({ ...f, atributos: { ...f.atributos, for: v } }))}
              />
              <Campo
                rotulo="AGI"
                valor={ficha.atributos.agi}
                onChange={(v) => onFicha(ficha.id, (f) => ({ ...f, atributos: { ...f.atributos, agi: v } }))}
              />
              <Campo
                rotulo="HAB"
                valor={ficha.atributos.hab}
                onChange={(v) => onFicha(ficha.id, (f) => ({ ...f, atributos: { ...f.atributos, hab: v } }))}
              />
              <Campo
                rotulo="PER"
                valor={ficha.atributos.per}
                onChange={(v) => onFicha(ficha.id, (f) => ({ ...f, atributos: { ...f.atributos, per: v } }))}
              />
              <Campo
                rotulo="HP"
                valor={ficha.hp}
                onChange={(v) => onFicha(ficha.id, (f) => ({ ...f, hp: v }))}
              />
              <Campo
                rotulo="HP max"
                valor={ficha.hpMax}
                onChange={(v) => onFicha(ficha.id, (f) => ({ ...f, hpMax: v }))}
              />
              <Campo
                rotulo="PER dedicado"
                valor={ficha.perDedicado}
                passo={0.1}
                dica="Fatia do PER disparada no adversario. O resto e' a passiva."
                onChange={(v) => onFicha(ficha.id, (f) => ({ ...f, perDedicado: v }))}
              />
            </div>

            <div className="mt-1 grid grid-cols-3 gap-x-4">
              <Campo
                rotulo="Reacao simples"
                valor={ficha.reacao.simples}
                sufixo="cs"
                onChange={(v) => onFicha(ficha.id, (f) => ({ ...f, reacao: { ...f.reacao, simples: v } }))}
              />
              <Campo
                rotulo="Condicao"
                valor={ficha.reacao.condicao}
                sufixo="cs"
                onChange={(v) => onFicha(ficha.id, (f) => ({ ...f, reacao: { ...f.reacao, condicao: v } }))}
              />
              <Campo
                rotulo="Escolha"
                valor={ficha.reacao.escolha}
                sufixo="cs"
                onChange={(v) => onFicha(ficha.id, (f) => ({ ...f, reacao: { ...f.reacao, escolha: v } }))}
              />
              <Campo
                rotulo="Passo avanco"
                valor={ficha.passo.avanco}
                sufixo="cs"
                onChange={(v) => onFicha(ficha.id, (f) => ({ ...f, passo: { ...f.passo, avanco: v } }))}
              />
              <Campo
                rotulo="Passo recuo"
                valor={ficha.passo.recuo}
                sufixo="cs"
                onChange={(v) => onFicha(ficha.id, (f) => ({ ...f, passo: { ...f.passo, recuo: v } }))}
              />
              <Campo
                rotulo="Passo lateral"
                valor={ficha.passo.lateral}
                sufixo="cs"
                onChange={(v) => onFicha(ficha.id, (f) => ({ ...f, passo: { ...f.passo, lateral: v } }))}
              />
              <Campo
                rotulo="Passo rapido"
                valor={ficha.passo.rapido}
                sufixo="cs"
                onChange={(v) => onFicha(ficha.id, (f) => ({ ...f, passo: { ...f.passo, rapido: v } }))}
              />
            </div>

            {/* Derivados: formula x valor fixo */}
            <div className="mt-1 flex flex-col gap-1 rounded border border-gray-800 bg-gray-950/50 p-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-gray-400">
                  Maestria com {arma.nome}
                  <span className="ml-1 text-gray-600">
                    formula: {maestriaCalculada.toFixed(1)}
                  </span>
                </span>
                <span className="flex items-center gap-1">
                  <input
                    type="number"
                    placeholder="formula"
                    value={ficha.overrides?.maestria?.[arma.id] ?? ''}
                    onChange={(e) =>
                      onFicha(ficha.id, (f) => {
                        const v = e.target.value === '' ? undefined : Number(e.target.value);
                        const maestrias = { ...(f.overrides?.maestria ?? {}) };
                        if (v === undefined) delete maestrias[arma.id];
                        else maestrias[arma.id] = v;
                        return { ...f, overrides: { ...f.overrides, maestria: maestrias } };
                      })
                    }
                    className="w-20 rounded border border-gray-700 bg-gray-900 px-1 py-0.5 text-right text-gray-100"
                  />
                  <span className="w-12 text-right text-gray-200">
                    = {maestria(ficha, arma).toFixed(1)}
                  </span>
                </span>
              </div>

              <div className="flex items-center justify-between text-[11px]">
                <span className="text-gray-400">
                  Forca de defesa
                  <span className="ml-1 text-gray-600">
                    formula: {(ficha.atributos.for * ctx.regras.fatorForcaDefesa).toFixed(1)}
                  </span>
                </span>
                <span className="flex items-center gap-1">
                  <input
                    type="number"
                    placeholder="formula"
                    value={ficha.overrides?.forcaDefesa ?? ''}
                    onChange={(e) =>
                      onFicha(ficha.id, (f) => ({
                        ...f,
                        overrides: {
                          ...f.overrides,
                          forcaDefesa: e.target.value === '' ? undefined : Number(e.target.value)
                        }
                      }))
                    }
                    className="w-20 rounded border border-gray-700 bg-gray-900 px-1 py-0.5 text-right text-gray-100"
                  />
                  <span className="w-12 text-right text-gray-200">
                    = {forcaDefesa(ficha, ctx.regras).toFixed(0)}
                  </span>
                </span>
              </div>
            </div>

            {/* Familiaridade */}
            <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px]">
              <span className="text-gray-400">Familiaridade:</span>
              {Object.values(ctx.armas).map((a) => (
                <label key={a.id} className="flex items-center gap-1">
                  <span className="text-gray-500">{a.nome}</span>
                  <select
                    value={ficha.familiaridade[a.id] ?? 'nunca'}
                    onChange={(e) =>
                      onFicha(ficha.id, (f) => ({
                        ...f,
                        familiaridade: {
                          ...f.familiaridade,
                          [a.id]: e.target.value as NivelFamiliaridade
                        }
                      }))
                    }
                    className="rounded border border-gray-700 bg-gray-900 px-1 text-gray-100"
                  >
                    {NIVEIS.map((n) => (
                      <option key={n} value={n}>
                        {n} (x{ctx.regras.familiaridade[n]})
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
          </Secao>
        );
      })}

      {/* ---- Armas ---- */}
      {Object.values(ctx.armas).map((arma) => (
        <Secao key={arma.id} titulo={`Arma: ${arma.nome}`}>
          <div className="grid grid-cols-3 gap-x-4">
            <Campo
              rotulo="Peso FOR"
              valor={arma.pesos.for}
              passo={0.1}
              onChange={(v) => onArma(arma.id, (a) => ({ ...a, pesos: { ...a.pesos, for: v } }))}
            />
            <Campo
              rotulo="Peso AGI"
              valor={arma.pesos.agi}
              passo={0.1}
              onChange={(v) => onArma(arma.id, (a) => ({ ...a, pesos: { ...a.pesos, agi: v } }))}
            />
            <Campo
              rotulo="Peso HAB"
              valor={arma.pesos.hab}
              passo={0.1}
              onChange={(v) => onArma(arma.id, (a) => ({ ...a, pesos: { ...a.pesos, hab: v } }))}
            />
            <Campo
              rotulo="Maestria ref."
              valor={arma.referencia.maestria}
              dica="Maestria para a qual os tempos da tabela valem"
              onChange={(v) =>
                onArma(arma.id, (a) => ({ ...a, referencia: { ...a.referencia, maestria: v } }))
              }
            />
            <Campo
              rotulo="FOR ref."
              valor={arma.referencia.for}
              dica="FOR para a qual os danos da tabela valem"
              onChange={(v) => onArma(arma.id, (a) => ({ ...a, referencia: { ...a.referencia, for: v } }))}
            />
            <Campo
              rotulo="Parry"
              valor={arma.parry}
              sufixo="cs"
              onChange={(v) => onArma(arma.id, (a) => ({ ...a, parry: v }))}
            />
          </div>

          <table className="mt-1 w-full text-[11px]">
            <thead className="text-gray-500">
              <tr>
                <th className="text-left font-normal">Golpe</th>
                <th className="font-normal">Arm.</th>
                <th className="font-normal">Exec.</th>
                <th className="font-normal">Ret.</th>
                <th className="font-normal">Dano</th>
                <th className="font-normal">Alc.</th>
                <th className="font-normal">Esp. lat/tras</th>
              </tr>
            </thead>
            <tbody>
              {arma.golpes.map((g, i) => (
                <tr key={g.id} className="text-gray-300">
                  <td className="py-0.5">{g.nome}</td>
                  {(['armacao', 'execucao', 'retomada', 'dano'] as const).map((campo) => (
                    <td key={campo} className="py-0.5 text-center">
                      <input
                        type="number"
                        value={g[campo]}
                        onChange={(e) =>
                          onArma(arma.id, (a) => {
                            const golpes = [...a.golpes];
                            golpes[i] = { ...golpes[i], [campo]: Number(e.target.value) };
                            return { ...a, golpes };
                          })
                        }
                        className="w-12 rounded border border-gray-700 bg-gray-900 px-1 text-right"
                      />
                    </td>
                  ))}
                  <td className="py-0.5 text-center text-gray-500">
                    {g.alcanceMin} a {g.alcanceMax}
                  </td>
                  <td className="py-0.5 text-center text-gray-500">
                    {g.espacoLateral} / {g.espacoTraseiro}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Secao>
      ))}

      {/* ---- Regras ---- */}
      <Secao titulo="Regras do sistema">
        <div className="grid grid-cols-2 gap-x-4">
          <Campo
            rotulo="Constante de leitura"
            valor={ctx.regras.constanteLeitura}
            dica="Fracao = K / (K + Maestria de Leitura)"
            onChange={(v) => onRegras((r) => ({ ...r, constanteLeitura: v }))}
          />
          <Campo
            rotulo="Comprometimento"
            valor={ctx.regras.comprometimentoPct}
            passo={0.05}
            dica="Fracao da armacao depois da qual o golpe sai de qualquer jeito"
            onChange={(v) => onRegras((r) => ({ ...r, comprometimentoPct: v }))}
          />
          <Campo
            rotulo="Fator forca de defesa"
            valor={ctx.regras.fatorForcaDefesa}
            passo={0.1}
            onChange={(v) => onRegras((r) => ({ ...r, fatorForcaDefesa: v }))}
          />
          <Campo
            rotulo="Divisor do d100 na defesa"
            valor={ctx.regras.divisorD100Defesa}
            onChange={(v) => onRegras((r) => ({ ...r, divisorD100Defesa: v }))}
          />
          <Campo
            rotulo="Finta de corpo (cs)"
            valor={ctx.regras.fintaCorpo}
            dica="Fingir um passo: 1 a 2cs"
            onChange={(v) => onRegras((r) => ({ ...r, fintaCorpo: v }))}
          />
          <Campo
            rotulo="Meio passo atacando (quad)"
            valor={ctx.regras.meioPasso}
            passo={0.5}
            dica="Quanto as pernas avancam e o alcance cresce"
            onChange={(v) => onRegras((r) => ({ ...r, meioPasso: v }))}
          />
          <Campo
            rotulo="Lanceiro comeca a X da parede"
            valor={ctx.regras.distanciaParedeInicial}
            passo={0.5}
            onChange={(v) => onRegras((r) => ({ ...r, distanciaParedeInicial: v }))}
          />
          <Campo
            rotulo="Dificuldade de percepcao"
            valor={ctx.regras.dificuldadePercepcao}
            dica="O outro lado do d100 + PER. O v3 deixou em aberto; aqui e' um numero."
            onChange={(v) => onRegras((r) => ({ ...r, dificuldadePercepcao: v }))}
          />
          <Campo
            rotulo="PER por finta falhada"
            valor={ctx.regras.ganhoPerPorFintaFalhada}
            onChange={(v) => onRegras((r) => ({ ...r, ganhoPerPorFintaFalhada: v }))}
          />
          <Campo
            rotulo="Sensibilidade tempo x maestria"
            valor={ctx.regras.sensibilidadeTempoMaestria}
            passo={0.1}
            dica="0 = tempos fixos da tabela. 1 = tempos escalam com a maestria."
            onChange={(v) => onRegras((r) => ({ ...r, sensibilidadeTempoMaestria: v }))}
          />
          <Campo
            rotulo="Sensibilidade dano x forca"
            valor={ctx.regras.sensibilidadeDanoForca}
            passo={0.1}
            onChange={(v) => onRegras((r) => ({ ...r, sensibilidadeDanoForca: v }))}
          />
          <Campo
            rotulo="Limiar parry limpo"
            valor={ctx.regras.limiarParryLimpo}
            passo={0.1}
            onChange={(v) => onRegras((r) => ({ ...r, limiarParryLimpo: v }))}
          />
          <Campo
            rotulo="Limiar guarda abalada"
            valor={ctx.regras.limiarGuardaAbalada}
            passo={0.1}
            onChange={(v) => onRegras((r) => ({ ...r, limiarGuardaAbalada: v }))}
          />
          <Campo
            rotulo="Limiar guarda quebrada"
            valor={ctx.regras.limiarGuardaQuebrada}
            passo={0.1}
            onChange={(v) => onRegras((r) => ({ ...r, limiarGuardaQuebrada: v }))}
          />
          <Campo
            rotulo="Sala (quadrados)"
            valor={ctx.regras.salaLargura}
            onChange={(v) => onRegras((r) => ({ ...r, salaLargura: v, salaAltura: v }))}
          />
        </div>

        <div className="mt-1 flex flex-wrap gap-2 text-[11px] text-gray-400">
          {NIVEIS.map((n) => (
            <label key={n} className="flex items-center gap-1">
              <span>{n}</span>
              <input
                type="number"
                step={0.05}
                value={ctx.regras.familiaridade[n]}
                onChange={(e) =>
                  onRegras((r) => ({
                    ...r,
                    familiaridade: { ...r.familiaridade, [n]: Number(e.target.value) }
                  }))
                }
                className="w-16 rounded border border-gray-700 bg-gray-900 px-1 text-right text-gray-100"
              />
            </label>
          ))}
        </div>
      </Secao>

      {/* ---- Espelho dos numeros que saem disso tudo ---- */}
      <Secao titulo="Como ficam os golpes com estes numeros">
        <table className="w-full text-[11px]">
          <thead className="text-gray-500">
            <tr>
              <th className="text-left font-normal">Quem</th>
              <th className="text-left font-normal">Golpe</th>
              <th className="font-normal">Armacao</th>
              <th className="font-normal">Impacto (alc. max)</th>
              <th className="font-normal">Dano</th>
              <th className="font-normal">Parry</th>
            </tr>
          </thead>
          <tbody>
            {Object.values(ctx.fichas).map((ficha) => {
              const arma = ctx.armas[ficha.armaEmMaos];
              return arma.golpes.map((base) => {
                const g = golpeEfetivo(ficha, arma, base, ctx);
                return (
                  <tr key={`${ficha.id}-${g.id}`} className="text-gray-300">
                    <td>{ficha.nome}</td>
                    <td>{g.nome}</td>
                    <td className="text-center">{g.armacao}</td>
                    <td className="text-center">{g.armacao + g.execucao}</td>
                    <td className="text-center">{g.dano}</td>
                    <td className="text-center">{parryEfetivo(ficha, arma, ctx)}</td>
                  </tr>
                );
              });
            })}
          </tbody>
        </table>
      </Secao>
    </div>
  );
};

export default EditorNumeros;
