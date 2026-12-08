// Modo em lote: N duelos roteiro x roteiro com sementes diferentes e um resumo.

import type { ConfigParcial } from './config.ts';
import { criarRoteiro, type Roteiro } from './controladores/roteiro.ts';
import { ROTEIROS } from './controladores/padrao.ts';
import { ARMAS_PADRAO } from './dados/armas.ts';
import { ESPADACHIM, LANCEIRO } from './dados/personagens.ts';
import * as PLAYTEST from './dados/playtest.ts';
import { montarFicha } from './ficha.ts';
import { POSICOES_PADRAO } from './montagem.ts';
import { simularDuelo, type ResultadoDuelo } from './motor.ts';
import { REGRAS_PADRAO } from './regras.ts';
import type { Ficha, Vetor } from './tipos.ts';

export interface LadoDoLote {
  ficha: Ficha;
  roteiro: Roteiro;
  pos: Vetor;
}

export interface OpcoesLote {
  n: number;
  /** Primeira semente. As outras são as seguintes. */
  semente?: number;
  lados?: [LadoDoLote, LadoDoLote];
  config?: ConfigParcial;
  /** Chamado depois de cada duelo (feitos, total). */
  aoAvancar?: (feitos: number, n: number) => void;
}

type Graus = { leve: number; serio: number; grave: number };

export interface ResumoLado {
  id: string;
  nome: string;
  vitorias: number;
  ataques: number;
  /** Ataques que ele executou, pelo resultado. Ferimento e raspão separados. */
  resultados: { ferimento: number; raspao: number; defendido: number; errou: number };
  /** Ferimentos que ele causou, por gravidade. */
  causou: Graus;
  /** O que ele levou. */
  levou: Graus & { raspao: number };
  locais: { tronco: number; braco: number; perna: number; cabeca: number };
  /** Recusas do motor, por motivo. */
  recusas: Record<string, number>;
}

export interface ResumoLote {
  n: number;
  semente: number;
  ambosFora: number;
  semVencedor: { limite: number; parado: number };
  duracao: { media: number; mediana: number; menor: number; maior: number };
  lados: [ResumoLado, ResumoLado];
  duelos: { semente: number; vencedor: string | null; motivo: string; t: number }[];
}

/** Personagens padrão, fichas montadas com as regras padrão. */
export const LADOS_PADRAO = (): [LadoDoLote, LadoDoLote] => [
  { ficha: montarFicha(LANCEIRO, ARMAS_PADRAO, REGRAS_PADRAO), roteiro: LANCEIRO.roteiro, pos: { ...POSICOES_PADRAO.a } },
  { ficha: montarFicha(ESPADACHIM, ARMAS_PADRAO, REGRAS_PADRAO), roteiro: ESPADACHIM.roteiro, pos: { ...POSICOES_PADRAO.b } },
];

/** Fichas antigas do playtest (para comparar). Posições antigas, nas linhas, como nos testes das fases 1 a 3b. */
export const LADOS_PLAYTEST = (): [LadoDoLote, LadoDoLote] => [
  { ficha: PLAYTEST.LANCEIRO, roteiro: ROTEIROS.lanceiro, pos: { x: 7, y: 5 } },
  { ficha: PLAYTEST.ESPADACHIM, roteiro: ROTEIROS.espadachim, pos: { x: 13, y: 5 } },
];

export const duelarRoteiros = (lados: [LadoDoLote, LadoDoLote], semente: number, config?: ConfigParcial): ResultadoDuelo => {
  const [a, b] = lados;
  return simularDuelo(
    [
      { ficha: a.ficha, pos: a.pos, controlador: criarRoteiro(a.roteiro, { eu: a.ficha, inimigo: b.ficha, config }) },
      { ficha: b.ficha, pos: b.pos, controlador: criarRoteiro(b.roteiro, { eu: b.ficha, inimigo: a.ficha, config }) },
    ],
    { semente, config },
  );
};

/** Motivo de recusa sem a posição, para juntar os iguais. */
const motivoSemPosicao = (m: string) => m.replace(/ em \([^)]*\)/g, '');

export const rodarLote = ({ n, semente = 1, lados = LADOS_PADRAO(), config, aoAvancar }: OpcoesLote): ResumoLote => {
  const resumoLado = (d: Ficha): ResumoLado => ({
    id: d.id,
    nome: d.nome,
    vitorias: 0,
    ataques: 0,
    resultados: { ferimento: 0, raspao: 0, defendido: 0, errou: 0 },
    causou: { leve: 0, serio: 0, grave: 0 },
    levou: { raspao: 0, leve: 0, serio: 0, grave: 0 },
    locais: { tronco: 0, braco: 0, perna: 0, cabeca: 0 },
    recusas: {},
  });
  const r: ResumoLote = {
    n,
    semente,
    ambosFora: 0,
    semVencedor: { limite: 0, parado: 0 },
    duracao: { media: 0, mediana: 0, menor: 0, maior: 0 },
    lados: [resumoLado(lados[0].ficha), resumoLado(lados[1].ficha)],
    duelos: [],
  };
  const ladoDe = (id: string | undefined) => r.lados.find((l) => l.id === id);
  const tempos: number[] = [];
  for (let k = 0; k < n; k++) {
    const s = semente + k;
    const { registro, fim } = duelarRoteiros(lados, s, config);
    if (!fim) throw new Error('roteiro não pausa');
    for (const e of registro.entradas) {
      const quem = ladoDe(e.quem);
      // Em defendido, raspão e ferimento o "quem" é o alvo.
      const outro = r.lados.find((l) => l.id !== e.quem);
      if (!quem || !outro) continue;
      if (e.evento === 'execucao' && e.dados?.tipo === 'ataque') quem.ataques++;
      else if (e.evento === 'recusado') {
        const m = motivoSemPosicao(String(e.dados?.motivo ?? e.texto));
        quem.recusas[m] = (quem.recusas[m] ?? 0) + 1;
      } else if (e.evento === 'errou') quem.resultados.errou++;
      else if (e.evento === 'defendido') outro.resultados.defendido++;
      else if (e.evento === 'raspao') {
        outro.resultados.raspao++;
        quem.levou.raspao++;
      } else if (e.evento === 'ferimento') {
        const g = e.dados?.gravidade as keyof Graus;
        outro.resultados.ferimento++;
        outro.causou[g]++;
        quem.levou[g]++;
        quem.locais[e.dados?.local as keyof ResumoLado['locais']]++;
      }
    }
    let vencedor: string | null = null;
    if (fim.motivo === 'fora de combate') {
      if (fim.foraDeCombate.length === 2) r.ambosFora++;
      else {
        const v = r.lados.find((l) => !fim.foraDeCombate.includes(l.id))!;
        v.vitorias++;
        vencedor = v.id;
      }
      tempos.push(fim.t);
    } else r.semVencedor[fim.motivo]++;
    r.duelos.push({ semente: s, vencedor, motivo: fim.motivo, t: fim.t });
    aoAvancar?.(k + 1, n);
  }
  if (tempos.length > 0) {
    const o = [...tempos].sort((a, b) => a - b);
    const meio = Math.floor(o.length / 2);
    r.duracao = {
      media: Math.round(o.reduce((s, x) => s + x, 0) / o.length),
      mediana: o.length % 2 ? o[meio] : Math.round((o[meio - 1] + o[meio]) / 2),
      menor: o[0],
      maior: o[o.length - 1],
    };
  }
  return r;
};

export const resumoEmTexto = (r: ResumoLote): string => {
  const pct = (x: number) => `${Math.round((100 * x) / r.n)}%`;
  const linhas = [
    `${r.n} duelos, sementes ${r.semente} a ${r.semente + r.n - 1}`,
    '',
    ...r.lados.map((l) => `${l.nome} vence: ${l.vitorias} (${pct(l.vitorias)})`),
    `Os dois fora ao mesmo tempo: ${r.ambosFora}`,
    `Sem vencedor: ${r.semVencedor.limite} no limite de tempo, ${r.semVencedor.parado} parados`,
    `Duração (até alguém sair): média ${r.duracao.media}cs, mediana ${r.duracao.mediana}cs, de ${r.duracao.menor} a ${r.duracao.maior}cs`,
    '',
  ];
  for (const l of r.lados) {
    const res = l.resultados;
    const recusas = Object.entries(l.recusas).sort((a, b) => b[1] - a[1]);
    linhas.push(
      `${l.nome}`,
      `  ataques executados: ${l.ataques}`,
      `    ferimento ${res.ferimento} (leve ${l.causou.leve}, sério ${l.causou.serio}, grave ${l.causou.grave}), raspão ${res.raspao}, defendido ${res.defendido}, errou ${res.errou}`,
      `  levou: leve ${l.levou.leve}, sério ${l.levou.serio}, grave ${l.levou.grave}, raspão ${l.levou.raspao}`,
      `  onde levou: tronco ${l.locais.tronco}, braço ${l.locais.braco}, perna ${l.locais.perna}, cabeça ${l.locais.cabeca}`,
      `  recusas: ${recusas.reduce((s, [, q]) => s + q, 0)}`,
      ...recusas.map(([m, q]) => `    ${q} × ${m}`),
      '',
    );
  }
  return linhas.join('\n').trimEnd();
};
