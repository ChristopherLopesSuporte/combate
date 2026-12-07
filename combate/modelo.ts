// Modelo de dados editável: armas e personagens. Cada erro diz onde está.
// A ficha pronta para o duelo sai daqui por combate/ficha.ts.

import { lerRoteiro, type Roteiro } from './controladores/roteiro.ts';
import type { CaixaCorte, Corpo, Golpe, Local, Tempos } from './tipos.ts';

export interface AtaqueArma {
  nome: string;
  tipo: Golpe;
  /** Tempos base: armação e retomada entram com HAB, execução com Corpo. */
  base: Tempos;
  /** Estocada: alcance mínimo e máximo, em quadrados. */
  alcance?: [number, number];
  /** Estocada: quanto a ponta anda na execução. Perfuração = espessura do alvo × execução ÷ percurso. */
  percurso?: number;
  /** Espaço livre que precisa para armar. */
  espaco: { lado: number; atras: number };
  /** Valor do golpe (guardado para a armadura). */
  valor: number;
  /** Corte: área no referencial de quem corta. */
  area?: CaixaCorte[];
  /** Corte: execução para a qual os tempos da área foram escritos. */
  areaExecucao?: number;
}

export interface Arma {
  id: string;
  nome: string;
  /** kg */
  peso: number;
  maos: 1 | 2;
  /** Tempo base da defesa (armação e retomada). */
  defesa: number;
  ataques: AtaqueArma[];
}

export interface Atributos {
  FOR: number;
  AGI: number;
  PER: number;
  /** Guardado, ainda não entra em conta. */
  INT: number;
}

export interface ArmaCarregada {
  arma: string;
  /** Arma de duas mãos usada com uma. */
  umaMao?: boolean;
}

export interface Personagem {
  id: string;
  nome: string;
  cor: string;
  atributos: Atributos;
  /** HAB por arma. Arma que nunca usou: 0. */
  hab: Record<string, number>;
  /** A primeira é a que começa na mão. */
  armas: ArmaCarregada[];
  roteiro: Roteiro;
  corpo: Corpo;
}

export const LOCAIS: Local[] = ['tronco', 'braco', 'perna', 'cabeca'];

export const CORPO_HUMANO: Corpo = {
  quadrados: { largura: 1, comprimento: 1 },
  espessura: 0.5,
  locais: [
    { ate: 5, local: 'tronco' },
    { ate: 7, local: 'braco' },
    { ate: 9, local: 'perna' },
    { ate: 10, local: 'cabeca' },
  ],
  partes: [...LOCAIS],
};

// ---------------------------------------------------------------------------
// Validação
// ---------------------------------------------------------------------------

type Obj = Record<string, unknown>;
const ehObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const ehNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const ehTexto = (v: unknown): v is string => typeof v === 'string' && v.trim() !== '';

class Erros {
  lista: string[] = [];
  add(onde: string, msg: string) {
    this.lista.push(`${onde}: ${msg}`);
  }
  num(v: unknown, onde: string, min = 0) {
    const faixa = min === 0 ? 'maior ou igual a 0' : min < 1 ? 'maior que 0' : `a partir de ${min}`;
    if (!ehNum(v) || v < min) this.add(onde, `precisa ser um número ${faixa}`);
  }
  texto(v: unknown, onde: string) {
    if (!ehTexto(v)) this.add(onde, 'precisa de um texto');
  }
  obj(v: unknown, onde: string): Obj {
    if (!ehObj(v)) {
      this.add(onde, 'falta');
      return {};
    }
    return v;
  }
  tempos(v: unknown, onde: string) {
    const o = this.obj(v, onde);
    for (const k of ['armacao', 'execucao', 'retomada']) this.num(o[k], `${onde}.${k}`);
  }
  /** [de, até], pode ser negativo. */
  faixa(v: unknown, onde: string) {
    if (!Array.isArray(v) || v.length !== 2 || !v.every(ehNum) || v[1] < v[0]) this.add(onde, 'precisa de [de, até]');
  }
  par(v: unknown, onde: string) {
    if (!Array.isArray(v) || v.length !== 2 || !v.every(ehNum)) return this.add(onde, 'precisa de [mínimo, máximo]');
    if (v[0] < 0 || v[1] < v[0]) this.add(onde, 'mínimo a partir de 0 e máximo maior ou igual ao mínimo');
  }
}

const errosAtaque = (x: unknown, onde: string, e: Erros) => {
  const a = e.obj(x, onde);
  e.texto(a.nome, `${onde}.nome`);
  if (a.tipo !== 'estocada' && a.tipo !== 'corte') e.add(`${onde}.tipo`, '"estocada" ou "corte"');
  e.tempos(a.base, `${onde}.base`);
  const esp = e.obj(a.espaco, `${onde}.espaco`);
  e.num(esp.lado, `${onde}.espaco.lado`);
  e.num(esp.atras, `${onde}.espaco.atras`);
  e.num(a.valor, `${onde}.valor`);
  if (a.tipo === 'estocada') {
    e.par(a.alcance, `${onde}.alcance`);
    e.num(a.percurso, `${onde}.percurso`, 0.01);
  }
  if (a.alcance !== undefined && a.tipo === 'corte') e.par(a.alcance, `${onde}.alcance`);
  if (a.tipo === 'corte') {
    if (!Array.isArray(a.area) || a.area.length === 0) e.add(`${onde}.area`, 'o corte precisa da área');
    else
      a.area.forEach((c: unknown, k: number) => {
        const cx = e.obj(c, `${onde}.area[${k}]`);
        e.faixa(cx.frente, `${onde}.area[${k}].frente`);
        e.faixa(cx.lado, `${onde}.area[${k}].lado`);
        e.num(cx.t, `${onde}.area[${k}].t`);
        e.num(cx.travessia, `${onde}.area[${k}].travessia`, 1);
      });
    e.num(a.areaExecucao, `${onde}.areaExecucao`, 1);
  }
};

export const errosArma = (x: unknown, onde = 'arma'): string[] => {
  const e = new Erros();
  const a = e.obj(x, onde);
  e.texto(a.id, `${onde}.id`);
  e.texto(a.nome, `${onde}.nome`);
  e.num(a.peso, `${onde}.peso`, 0.01);
  if (a.maos !== 1 && a.maos !== 2) e.add(`${onde}.maos`, '1 ou 2');
  e.num(a.defesa, `${onde}.defesa`);
  if (!Array.isArray(a.ataques)) e.add(`${onde}.ataques`, 'precisa ser uma lista');
  else {
    a.ataques.forEach((at: unknown, k: number) => errosAtaque(at, `${onde}.ataques[${k}]`, e));
    const tipos = a.ataques.map((at: unknown) => (ehObj(at) ? at.tipo : undefined));
    for (const g of ['estocada', 'corte'])
      if (tipos.filter((x: unknown) => x === g).length > 1) e.add(`${onde}.ataques`, `só um ataque de cada tipo (${g} repetido)`);
  }
  return e.lista;
};

const errosCorpo = (x: unknown, onde: string, e: Erros) => {
  const c = e.obj(x, onde);
  const q = e.obj(c.quadrados, `${onde}.quadrados`);
  e.num(q.largura, `${onde}.quadrados.largura`, 1);
  e.num(q.comprimento, `${onde}.quadrados.comprimento`, 1);
  e.num(c.espessura, `${onde}.espessura`, 0.01);
  const partes = Array.isArray(c.partes) ? c.partes : [];
  if (!Array.isArray(c.partes) || partes.length === 0) e.add(`${onde}.partes`, 'precisa de uma lista de partes');
  partes.forEach((p: unknown, k: number) => {
    if (!LOCAIS.includes(p as Local)) e.add(`${onde}.partes[${k}]`, `parte desconhecida (use ${LOCAIS.join(', ')})`);
  });
  if (!Array.isArray(c.locais) || c.locais.length === 0) return e.add(`${onde}.locais`, 'precisa da tabela do d10');
  let antes = 0;
  c.locais.forEach((l: unknown, k: number) => {
    const o = e.obj(l, `${onde}.locais[${k}]`);
    if (!ehNum(o.ate) || o.ate <= antes) e.add(`${onde}.locais[${k}].ate`, `precisa ser maior que ${antes}`);
    else antes = o.ate;
    if (!partes.includes(o.local)) e.add(`${onde}.locais[${k}].local`, 'precisa ser uma das partes do corpo');
  });
  if (antes < 10) e.add(`${onde}.locais`, 'a tabela precisa ir até 10');
};

/** Erros do personagem. Com `armas`, confere também se as armas e HAB existem. */
export const errosPersonagem = (x: unknown, onde = 'personagem', armas?: string[]): string[] => {
  const e = new Erros();
  const p = e.obj(x, onde);
  e.texto(p.id, `${onde}.id`);
  e.texto(p.nome, `${onde}.nome`);
  if (typeof p.cor !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(p.cor)) e.add(`${onde}.cor`, 'cor como #rrggbb');
  const at = e.obj(p.atributos, `${onde}.atributos`);
  for (const k of ['FOR', 'AGI', 'PER', 'INT']) e.num(at[k], `${onde}.atributos.${k}`);
  const hab = e.obj(p.hab, `${onde}.hab`);
  for (const [k, v] of Object.entries(hab)) {
    e.num(v, `${onde}.hab.${k}`);
    if (armas && !armas.includes(k)) e.add(`${onde}.hab.${k}`, 'arma desconhecida');
  }
  if (!Array.isArray(p.armas)) e.add(`${onde}.armas`, 'precisa ser uma lista');
  else {
    const vistas = new Set<string>();
    p.armas.forEach((a: unknown, k: number) => {
      const o = e.obj(a, `${onde}.armas[${k}]`);
      e.texto(o.arma, `${onde}.armas[${k}].arma`);
      if (typeof o.arma === 'string') {
        if (armas && !armas.includes(o.arma)) e.add(`${onde}.armas[${k}].arma`, `arma desconhecida "${o.arma}"`);
        if (vistas.has(o.arma)) e.add(`${onde}.armas[${k}].arma`, 'repetida');
        vistas.add(o.arma);
      }
      if (o.umaMao !== undefined && typeof o.umaMao !== 'boolean') e.add(`${onde}.armas[${k}].umaMao`, 'true ou false');
    });
  }
  if (!ehObj(p.roteiro)) e.add(`${onde}.roteiro`, 'falta');
  else
    try {
      lerRoteiro(p.roteiro, 'roteiro');
    } catch (erro) {
      e.lista.push(...(erro as Error).message.split('\n- ').slice(1).map((m) => `${onde}.roteiro.${m}`));
    }
  errosCorpo(p.corpo, `${onde}.corpo`, e);
  return e.lista;
};

const falhar = (erros: string[]) => {
  if (erros.length > 0) throw new Error(`Dados com erro:\n- ${erros.join('\n- ')}`);
};

export const lerArma = (x: unknown, onde = 'arma'): Arma => {
  falhar(errosArma(x, onde));
  return x as Arma;
};

export const lerPersonagem = (x: unknown, onde = 'personagem', armas?: string[]): Personagem => {
  falhar(errosPersonagem(x, onde, armas));
  return x as Personagem;
};
