// Ficha: personagem + armas + regras → todos os tempos prontos, por nível de ferimento.
// Lógica pura. O motor recebe a ficha pronta e não calcula nada de atributo no duelo.
//
// tempo = base ÷ (1 + nota ÷ 100) × multiplicadores, arredondado uma vez só no fim (0,5 sobe).

import type { Arma, AtaqueArma, Personagem } from './modelo.ts';
import type { Regras } from './regras.ts';
import { arred } from './tempo.ts';
import type { BaseMovimento, CaixaCorte, Colunas, Ficha, FichaArma, FichaGolpe, IdMovimento, Nivel, Tempos } from './tipos.ts';

export const NIVEIS: Nivel[] = ['normal', 'leve', 'serio', 'grave'];

/** Divisor de uma nota: 1 + nota ÷ 100. Sem teto. */
export const divisor = (nota: number) => 1 + nota / 100;

const fatorFerida = (nivel: Nivel, regras: Regras) => (nivel === 'normal' ? 1 : regras.ferimento[nivel]);

/** Armação e retomada × ferimento. Execução não muda. Tudo sem arredondar até aqui. */
const colunas = (arm: number, exec: number, ret: number, regras: Regras): Colunas<Tempos> => {
  const c = {} as Colunas<Tempos>;
  for (const n of NIVEIS) {
    const f = fatorFerida(n, regras);
    c[n] = { armacao: arred(arm * f), execucao: arred(exec), retomada: arred(ret * f) };
  }
  return c;
};

// ---------------------------------------------------------------------------
// Peso da arma
// ---------------------------------------------------------------------------

export type RegraCorpo = 'AGI' | '(FOR + AGI) ÷ 2' | 'FOR';

export interface ContaArma {
  maos: number;
  pesoPorMao: number;
  regraCorpo: RegraCorpo;
  /** Nota que entra na execução. */
  corpo: number;
  forMinima: number;
  /** FOR mínima ÷ FOR, ou 1. */
  penalidade: number;
  hab: number;
  /** 1 ou o fator de uma mão. */
  umaMao: number;
}

/** O que depende só da arma: mãos usadas, peso por mão, regra do Corpo e FOR mínima. */
export const pesoDaArma = (arma: Pick<Arma, 'peso' | 'maos'>, umaMao: boolean, regras: Regras) => {
  const usaUma = umaMao && arma.maos === 2;
  const maos = usaUma ? 1 : arma.maos;
  const pesoPorMao = arma.peso / maos;
  const regraCorpo: RegraCorpo = pesoPorMao <= regras.pesoLeve ? 'AGI' : pesoPorMao <= regras.pesoMedio ? '(FOR + AGI) ÷ 2' : 'FOR';
  return { usaUma, maos, pesoPorMao, regraCorpo, forMinima: pesoPorMao * regras.fatorForMinima };
};

export const contaDaArma = (p: Personagem, arma: Arma, umaMao: boolean, regras: Regras): ContaArma => {
  const { usaUma, maos, pesoPorMao, regraCorpo, forMinima } = pesoDaArma(arma, umaMao, regras);
  const { FOR, AGI } = p.atributos;
  const corpo = regraCorpo === 'AGI' ? AGI : regraCorpo === 'FOR' ? FOR : (FOR + AGI) / 2;
  const penalidade = FOR < forMinima ? forMinima / Math.max(FOR, 1) : 1;
  return { maos, pesoPorMao, regraCorpo, corpo, forMinima, penalidade, hab: p.hab[arma.id] ?? 0, umaMao: usaUma ? regras.umaMao : 1 };
};

// ---------------------------------------------------------------------------
// Ataques e defesa
// ---------------------------------------------------------------------------

/** Execução sem arredondar (é dela que saem a perfuração e a escala do corte). */
export const execucaoExata = (at: AtaqueArma, c: ContaArma) => (at.base.execucao / divisor(c.corpo)) * c.penalidade * c.umaMao;

const escalarArea = (area: CaixaCorte[], fator: number): CaixaCorte[] =>
  area.map((cx) => ({ ...cx, t: arred(cx.t * fator), travessia: Math.max(1, arred(cx.travessia * fator)) }));

export const fichaDoGolpe = (at: AtaqueArma, c: ContaArma, regras: Regras): FichaGolpe => {
  const dh = divisor(c.hab);
  const mult = c.penalidade * c.umaMao;
  const exec = execucaoExata(at, c);
  const g: FichaGolpe = {
    golpe: at.tipo,
    nome: at.nome,
    tempos: colunas((at.base.armacao / dh) * mult, exec, (at.base.retomada / dh) * mult, regras),
    espaco: { ...at.espaco },
    valor: at.valor,
  };
  const extra = c.umaMao !== 1 ? regras.umaMaoAlcance : 0;
  if (at.alcance) g.alcance = [at.alcance[0], at.alcance[1] + extra];
  if (at.tipo === 'estocada' && at.percurso) g.porQuadrado = exec / (at.percurso + extra);
  if (at.tipo === 'corte' && at.area && at.areaExecucao) g.area = escalarArea(at.area, exec / at.areaExecucao);
  return g;
};

export const fichaDaArma = (p: Personagem, arma: Arma, umaMao: boolean, regras: Regras): FichaArma => {
  const c = contaDaArma(p, arma, umaMao, regras);
  const golpes: FichaArma['golpes'] = {};
  for (const at of arma.ataques) golpes[at.tipo] = fichaDoGolpe(at, c, regras);
  const d = (arma.defesa / divisor(c.hab)) * c.penalidade * c.umaMao;
  const defesa = {} as FichaArma['defesa'];
  for (const n of NIVEIS) {
    const v = arred(d * fatorFerida(n, regras));
    defesa[n] = { armacao: v, retomada: v };
  }
  return { id: arma.id, nome: arma.nome, umaMao: c.umaMao !== 1, maos: c.maos === 2 ? 2 : 1, golpes, defesa };
};

// ---------------------------------------------------------------------------
// Movimentos e percepção
// ---------------------------------------------------------------------------

export const minimoDaPercepcao = (per: number, regras: Regras) => arred(regras.percepcaoBase / divisor(per));

export const fichaDosMovimentos = (agi: number, regras: Regras): Record<IdMovimento, Colunas<Tempos>> => {
  const d = divisor(agi);
  const mov = (b: Tempos, k = 1) => colunas(b.armacao / d, (b.execucao / d) * k, (b.retomada / d) * k, regras);
  const r = {} as Record<IdMovimento, Colunas<Tempos>>;
  for (const [id, base] of Object.entries(regras.movimentos) as [BaseMovimento, Tempos][]) r[id] = mov(base);
  // Recuo ou lateral na diagonal: execução e retomada × 1,5, ainda sem arredondar.
  const diag = (b: Tempos) => colunas(b.armacao / d, (b.execucao / d) * regras.passoDiagonal, (b.retomada / d) * regras.passoDiagonal, regras);
  r.passoRecuoDiagonal = diag(regras.movimentos.passoRecuo);
  r.passoLateralDiagonal = diag(regras.movimentos.passoLateral);
  return r;
};

// ---------------------------------------------------------------------------
// Ficha completa
// ---------------------------------------------------------------------------

export const montarFicha = (p: Personagem, armas: Arma[] | Record<string, Arma>, regras: Regras): Ficha => {
  const catalogo = Array.isArray(armas) ? Object.fromEntries(armas.map((a) => [a.id, a])) : armas;
  const fichaArmas: Record<string, FichaArma> = {};
  for (const c of p.armas) {
    const arma = catalogo[c.arma];
    if (!arma) throw new Error(`${p.nome}: arma desconhecida "${c.arma}"`);
    fichaArmas[arma.id] = fichaDaArma(p, arma, c.umaMao ?? false, regras);
  }
  return {
    id: p.id,
    nome: p.nome,
    cor: p.cor,
    minimo: minimoDaPercepcao(p.atributos.PER, regras),
    movimentos: fichaDosMovimentos(p.atributos.AGI, regras),
    armas: fichaArmas,
    armaInicial: p.armas[0]?.arma ?? null,
    corpo: p.corpo,
  };
};
