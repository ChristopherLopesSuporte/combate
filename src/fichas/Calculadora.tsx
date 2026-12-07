import { useState } from 'react';
import type { Biblioteca } from '../../combate/biblioteca.ts';
import { contaDaArma, divisor, execucaoExata, montarFicha, NIVEIS } from '../../combate/ficha.ts';
import type { Personagem } from '../../combate/modelo.ts';
import { NOME_MOVIMENTO, type Regras } from '../../combate/regras.ts';
import { arred } from '../../combate/tempo.ts';
import type { BaseMovimento, Colunas, Tempos } from '../../combate/tipos.ts';
import { entrada, fmt } from './campos.tsx';

const NOME_NIVEL = { normal: 'Normal', leve: 'Leve', serio: 'Sério', grave: 'Grave' } as const;
const th = 'px-1.5 py-0.5 text-right font-normal text-stone-500';
const td = 'px-1.5 py-0.5 text-right tabular-nums';
const vazio = <td className={`${td} text-stone-600`}>-</td>;

interface LinhaConta {
  nome: string;
  base: number;
  hab?: number;
  corpo?: number;
  pen: number;
  mao: number;
  /** Fase que leva ferimento. */
  ferida: boolean;
}

function TabelaConta({ linhas, regras }: { linhas: LinhaConta[]; regras: Regras }) {
  return (
    <table className="text-xs">
      <thead>
        <tr>
          <th className={`${th} text-left`} />
          <th className={th}>Base</th>
          <th className={th}>÷ HAB</th>
          <th className={th}>÷ Corpo</th>
          <th className={th}>× FOR</th>
          <th className={th}>× mão</th>
          <th className={th}>Exato</th>
          {NIVEIS.map((n) => (
            <th key={n} className={th}>
              {NOME_NIVEL[n]}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {linhas.map((l) => {
          const exato = (l.base / (l.hab ?? 1) / (l.corpo ?? 1)) * l.pen * l.mao;
          return (
            <tr key={l.nome}>
              <td className="pr-2 text-stone-300">{l.nome}</td>
              <td className={td}>{l.base}</td>
              {l.hab !== undefined ? <td className={td}>{fmt(l.hab)}</td> : vazio}
              {l.corpo !== undefined ? <td className={td}>{fmt(l.corpo)}</td> : vazio}
              {l.pen !== 1 ? <td className={`${td} text-amber-300`}>{fmt(l.pen, 3)}</td> : vazio}
              {l.mao !== 1 ? <td className={`${td} text-amber-300`}>{fmt(l.mao)}</td> : vazio}
              <td className={`${td} text-stone-400`}>{fmt(exato)}</td>
              {NIVEIS.map((n) => {
                const f = l.ferida && n !== 'normal' ? regras.ferimento[n] : 1;
                return (
                  <td key={n} className={`${td} ${n === 'normal' ? 'font-semibold text-stone-50' : ''}`}>
                    {arred(exato * f)}
                  </td>
                );
              })}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

const trio = (t: Tempos) => `${t.armacao} / ${t.execucao} / ${t.retomada}`;

function Movimentos({ p, regras, colunas }: { p: Personagem; regras: Regras; colunas: Record<string, Colunas<Tempos>> }) {
  const d = divisor(p.atributos.AGI);
  return (
    <table className="text-xs">
      <thead>
        <tr>
          <th className={`${th} text-left`} />
          <th className={th}>Base</th>
          <th className={th}>÷ AGI</th>
          {NIVEIS.map((n) => (
            <th key={n} className={th}>
              {NOME_NIVEL[n]}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {(Object.keys(regras.movimentos) as BaseMovimento[]).map((id) => (
          <tr key={id}>
            <td className="pr-2 text-stone-300">{NOME_MOVIMENTO[id]}</td>
            <td className={td}>{trio(regras.movimentos[id])}</td>
            <td className={td}>{fmt(d)}</td>
            {NIVEIS.map((n) => (
              <td key={n} className={`${td} ${n === 'normal' ? 'font-semibold text-stone-50' : ''}`}>
                {trio(colunas[id][n])}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Folha({ p, b }: { p: Personagem; b: Biblioteca }) {
  const r = b.regras;
  let ficha;
  try {
    ficha = montarFicha(p, b.armas, r);
  } catch (e) {
    return <p className="text-red-300">{(e as Error).message}</p>;
  }
  const at = p.atributos;
  return (
    <div className="min-w-0 space-y-4 overflow-x-auto">
      <div className="flex items-baseline gap-2">
        <span className="inline-block h-3 w-3 rounded-full" style={{ background: p.cor }} />
        <h2 className="text-lg font-semibold text-stone-50">{p.nome}</h2>
        <span className="text-sm text-stone-400">
          FOR {at.FOR}, AGI {at.AGI}, PER {at.PER}, INT {at.INT}
        </span>
      </div>
      <p className="text-sm">
        Mínimo: {r.percepcaoBase} ÷ (1 + {at.PER} ÷ 100) = {fmt(r.percepcaoBase / divisor(at.PER))} → <b className="text-stone-50">{ficha.minimo}</b>
      </p>
      {p.armas.map((c) => {
        const arma = b.armas.find((a) => a.id === c.arma);
        if (!arma) return null;
        const k = contaDaArma(p, arma, c.umaMao ?? false, r);
        const dh = divisor(k.hab);
        const dc = divisor(k.corpo);
        const fa = ficha.armas[arma.id];
        const linhas: LinhaConta[] = [];
        for (const atq of arma.ataques) {
          linhas.push(
            { nome: `${atq.nome}: armação`, base: atq.base.armacao, hab: dh, pen: k.penalidade, mao: k.umaMao, ferida: true },
            { nome: `${atq.nome}: execução`, base: atq.base.execucao, corpo: dc, pen: k.penalidade, mao: k.umaMao, ferida: false },
            { nome: `${atq.nome}: retomada`, base: atq.base.retomada, hab: dh, pen: k.penalidade, mao: k.umaMao, ferida: true },
          );
        }
        linhas.push({ nome: 'Defesa', base: arma.defesa, hab: dh, pen: k.penalidade, mao: k.umaMao, ferida: true });
        return (
          <section key={arma.id} className="space-y-1">
            <h3 className="font-semibold text-stone-100">
              {arma.nome}
              {k.umaMao !== 1 && <span className="font-normal text-amber-300"> numa mão</span>}
            </h3>
            <p className="text-xs text-stone-400">
              {fmt(arma.peso)} kg ÷ {k.maos} {k.maos === 1 ? 'mão' : 'mãos'} = {fmt(k.pesoPorMao)} kg por mão. Corpo = {k.regraCorpo} = {fmt(k.corpo)}. HAB {fmt(k.hab)}. FOR mínima{' '}
              {fmt(k.pesoPorMao)} × {r.fatorForMinima} = {fmt(k.forMinima)}
              {k.penalidade !== 1 ? `, FOR ${at.FOR} abaixo: × ${fmt(k.forMinima)} ÷ ${Math.max(at.FOR, 1)} = ${fmt(k.penalidade, 3)}` : ', FOR basta'}.
            </p>
            <TabelaConta linhas={linhas} regras={r} />
            {arma.ataques.map((atq) => {
              const exec = execucaoExata(atq, k);
              const g = fa.golpes[atq.tipo];
              if (atq.tipo === 'estocada' && g?.porQuadrado) {
                const percurso = exec / g.porQuadrado;
                return (
                  <p key={atq.tipo} className="text-xs text-stone-400">
                    Perfuração ({atq.nome.toLowerCase()}): espessura do alvo × {fmt(exec)} ÷ {fmt(percurso)}. Alvo de 0,5: {fmt(0.5 * g.porQuadrado)} →{' '}
                    {Math.max(1, arred(0.5 * g.porQuadrado))}cs. Alcance {fmt(g.alcance![0])} a {fmt(g.alcance![1])}.
                  </p>
                );
              }
              if (atq.tipo === 'corte' && atq.areaExecucao) {
                return (
                  <p key={atq.tipo} className="text-xs text-stone-400">
                    Área do {atq.nome.toLowerCase()}: tempos × {fmt(exec)} ÷ {atq.areaExecucao} = × {fmt(exec / atq.areaExecucao, 3)}
                  </p>
                );
              }
              return null;
            })}
          </section>
        );
      })}
      <section className="space-y-1">
        <h3 className="font-semibold text-stone-100">Movimentos (AGI {at.AGI})</h3>
        <Movimentos p={p} regras={r} colunas={ficha.movimentos} />
        <p className="text-xs text-stone-500">Armação / execução / retomada. O ferimento muda armação e retomada.</p>
      </section>
    </div>
  );
}

export default function Calculadora({ biblioteca }: { biblioteca: Biblioteca }) {
  const ps = biblioteca.personagens;
  const [a, setA] = useState(ps[0]?.id ?? '');
  const [b, setB] = useState(ps[1]?.id ?? '');
  const pa = ps.find((x) => x.id === a);
  const pb = ps.find((x) => x.id === b);
  const escolha = (valor: string, set: (v: string) => void, nenhum: boolean) => (
    <select value={valor} onChange={(e) => set(e.target.value)} className={entrada}>
      {nenhum && <option value="">nenhum</option>}
      {ps.map((x) => (
        <option key={x.id} value={x.id}>
          {x.nome}
        </option>
      ))}
    </select>
  );
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 text-sm">
        <span className="text-stone-400">Comparar</span>
        {escolha(a, setA, false)}
        <span className="text-stone-400">com</span>
        {escolha(b, setB, true)}
      </div>
      <p className="text-xs text-stone-500">tempo = base ÷ (1 + nota ÷ 100) × multiplicadores, arredondado uma vez no fim</p>
      <div className={`grid gap-8 ${pb ? 'xl:grid-cols-2' : ''}`}>
        {pa ? <Folha p={pa} b={biblioteca} /> : <p className="text-stone-500">Sem personagem.</p>}
        {pb && <Folha p={pb} b={biblioteca} />}
      </div>
    </div>
  );
}
