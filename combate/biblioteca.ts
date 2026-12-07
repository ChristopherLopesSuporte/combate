// Biblioteca: regras + armas + personagens, tudo que a tela edita e salva.
// Lógica pura (sem navegador). Valida, repõe padrões, monta as fichas.

import { ARMAS_PADRAO } from './dados/armas.ts';
import { PERSONAGENS_PADRAO } from './dados/personagens.ts';
import { montarFicha } from './ficha.ts';
import { errosArma, errosPersonagem, type Arma, type Personagem } from './modelo.ts';
import { REGRAS_PADRAO, type Regras } from './regras.ts';
import type { Ficha } from './tipos.ts';

export interface Biblioteca {
  versao: 1;
  regras: Regras;
  armas: Arma[];
  personagens: Personagem[];
}

export const copia = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;

export const bibliotecaPadrao = (): Biblioteca =>
  copia({ versao: 1, regras: REGRAS_PADRAO, armas: ARMAS_PADRAO, personagens: PERSONAGENS_PADRAO });

const ehObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const ehNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

export const errosRegras = (x: unknown, onde = 'regras'): string[] => {
  const erros: string[] = [];
  if (!ehObj(x)) return [`${onde}: falta`];
  const positivo = (v: unknown, k: string) => {
    if (!ehNum(v) || v <= 0) erros.push(`${onde}.${k}: precisa ser um número maior que 0`);
  };
  for (const k of ['percepcaoBase', 'pesoLeve', 'pesoMedio', 'fatorForMinima', 'umaMao', 'passoDiagonal', 'quadradoCm']) positivo(x[k], k);
  if (!ehNum(x.umaMaoAlcance) || x.umaMaoAlcance < 0) erros.push(`${onde}.umaMaoAlcance: precisa ser um número maior ou igual a 0`);
  if (ehNum(x.pesoLeve) && ehNum(x.pesoMedio) && x.pesoMedio < x.pesoLeve) erros.push(`${onde}.pesoMedio: precisa ser maior ou igual ao peso leve`);
  const f = ehObj(x.ferimento) ? x.ferimento : {};
  if (!ehObj(x.ferimento)) erros.push(`${onde}.ferimento: falta`);
  for (const k of ['leve', 'serio', 'grave']) positivo(f[k], `ferimento.${k}`);
  const m = ehObj(x.movimentos) ? x.movimentos : {};
  if (!ehObj(x.movimentos)) erros.push(`${onde}.movimentos: falta`);
  for (const k of Object.keys(REGRAS_PADRAO.movimentos)) {
    const t = m[k];
    if (!ehObj(t)) {
      erros.push(`${onde}.movimentos.${k}: falta`);
      continue;
    }
    for (const f2 of ['armacao', 'execucao', 'retomada'])
      if (!ehNum(t[f2]) || t[f2] < 0) erros.push(`${onde}.movimentos.${k}.${f2}: precisa ser um número maior ou igual a 0`);
  }
  return erros;
};

const repetidos = (ids: string[]) => ids.filter((id, k) => ids.indexOf(id) !== k);

export const errosBiblioteca = (x: unknown): string[] => {
  if (!ehObj(x)) return ['o arquivo não é uma biblioteca'];
  const erros: string[] = [];
  if (x.versao !== 1) erros.push('versao: precisa ser 1');
  erros.push(...errosRegras(x.regras));
  if (!Array.isArray(x.armas)) erros.push('armas: precisa ser uma lista');
  if (!Array.isArray(x.personagens)) erros.push('personagens: precisa ser uma lista');
  if (!Array.isArray(x.armas) || !Array.isArray(x.personagens)) return erros;
  const armas = x.armas as unknown[];
  const personagens = x.personagens as unknown[];
  armas.forEach((a, k) => erros.push(...errosArma(a, `armas[${k}]`)));
  const idsArmas = armas.map((a) => (ehObj(a) ? String(a.id) : ''));
  for (const id of repetidos(idsArmas)) erros.push(`armas: id repetido "${id}"`);
  personagens.forEach((p, k) => erros.push(...errosPersonagem(p, `personagens[${k}]`, idsArmas)));
  for (const id of repetidos(personagens.map((p) => (ehObj(p) ? String(p.id) : '')))) erros.push(`personagens: id repetido "${id}"`);
  return erros;
};

export const lerBiblioteca = (json: unknown): Biblioteca => {
  const erros = errosBiblioteca(json);
  if (erros.length > 0) throw new Error(`Biblioteca com erro:\n- ${erros.join('\n- ')}`);
  return json as Biblioteca;
};

// ---------------------------------------------------------------------------
// Edição
// ---------------------------------------------------------------------------

/** Id novo a partir de um texto, sem repetir os usados. */
export const novoId = (base: string, usados: string[]): string => {
  const limpo =
    base
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+(.)?/g, (_, c: string | undefined) => (c ? c.toUpperCase() : ''))
      .replace(/^[^a-z]+/, '') || 'novo';
  if (!usados.includes(limpo)) return limpo;
  let k = 2;
  while (usados.includes(`${limpo}${k}`)) k++;
  return `${limpo}${k}`;
};

/** Nomes dos personagens que carregam a arma. */
export const usosDaArma = (b: Biblioteca, id: string) => b.personagens.filter((p) => p.armas.some((a) => a.arma === id)).map((p) => p.nome);

/** Volta as armas ou os personagens padrão (pelo id), sem tirar os criados. */
export const reporPadroes = (b: Biblioteca, qual: 'armas' | 'personagens'): Biblioteca => {
  const padrao = bibliotecaPadrao();
  const nova = copia(b);
  if (qual === 'armas') {
    const ids = padrao.armas.map((a) => a.id);
    nova.armas = [...padrao.armas, ...nova.armas.filter((a) => !ids.includes(a.id))];
  } else {
    const ids = padrao.personagens.map((p) => p.id);
    nova.personagens = [...padrao.personagens, ...nova.personagens.filter((p) => !ids.includes(p.id))];
    // Personagem padrão precisa das armas padrão.
    const faltam = padrao.armas.filter((a) => !nova.armas.some((x) => x.id === a.id));
    nova.armas = [...nova.armas, ...faltam];
  }
  return nova;
};

export const fichaDe = (b: Biblioteca, id: string): Ficha | null => {
  const p = b.personagens.find((x) => x.id === id);
  return p ? montarFicha(p, b.armas, b.regras) : null;
};
