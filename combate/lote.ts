// Modo em lote: N duelos roteiro x roteiro com sementes diferentes e um resumo.

import type { ConfigParcial } from './config.ts';
import { criarRoteiro, type Roteiro } from './controladores/roteiro.ts';
import { ROTEIROS } from './controladores/padrao.ts';
import { ESPADACHIM, LANCEIRO } from './dados/personagens.ts';
import { simularDuelo, type ResultadoDuelo } from './motor.ts';
import type { DadosPersonagem, Vetor } from './tipos.ts';

export interface LadoDoLote {
  dados: DadosPersonagem;
  roteiro: Roteiro;
  pos: Vetor;
}

export interface OpcoesLote {
  n: number;
  /** Primeira semente. As outras são as seguintes. */
  semente?: number;
  lados?: [LadoDoLote, LadoDoLote];
  config?: ConfigParcial;
}

export interface ResumoLado {
  id: string;
  nome: string;
  vitorias: number;
  ataques: number;
  resultados: { acertou: number; raspao: number; defendido: number; errou: number };
  recusados: number;
  /** Ferimentos que ele levou. */
  ferimentos: { leve: number; serio: number; grave: number };
  locais: { tronco: number; braco: number; perna: number; cabeca: number };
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

export const LADOS_PADRAO = (): [LadoDoLote, LadoDoLote] => [
  { dados: LANCEIRO, roteiro: ROTEIROS.lanceiro, pos: { x: 7, y: 5 } },
  { dados: ESPADACHIM, roteiro: ROTEIROS.espadachim, pos: { x: 13, y: 5 } },
];

export const duelarRoteiros = (lados: [LadoDoLote, LadoDoLote], semente: number, config?: ConfigParcial): ResultadoDuelo => {
  const [a, b] = lados;
  return simularDuelo(
    [
      { dados: a.dados, pos: a.pos, controlador: criarRoteiro(a.roteiro, { eu: a.dados, inimigo: b.dados, config }) },
      { dados: b.dados, pos: b.pos, controlador: criarRoteiro(b.roteiro, { eu: b.dados, inimigo: a.dados, config }) },
    ],
    { semente, config },
  );
};

export const rodarLote = ({ n, semente = 1, lados = LADOS_PADRAO(), config }: OpcoesLote): ResumoLote => {
  const resumoLado = (d: DadosPersonagem): ResumoLado => ({
    id: d.id,
    nome: d.nome,
    vitorias: 0,
    ataques: 0,
    resultados: { acertou: 0, raspao: 0, defendido: 0, errou: 0 },
    recusados: 0,
    ferimentos: { leve: 0, serio: 0, grave: 0 },
    locais: { tronco: 0, braco: 0, perna: 0, cabeca: 0 },
  });
  const r: ResumoLote = {
    n,
    semente,
    ambosFora: 0,
    semVencedor: { limite: 0, parado: 0 },
    duracao: { media: 0, mediana: 0, menor: 0, maior: 0 },
    lados: [resumoLado(lados[0].dados), resumoLado(lados[1].dados)],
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
      else if (e.evento === 'recusado') quem.recusados++;
      else if (e.evento === 'errou') quem.resultados.errou++;
      else if (e.evento === 'defendido') outro.resultados.defendido++;
      else if (e.evento === 'raspao') outro.resultados.raspao++;
      else if (e.evento === 'ferimento') {
        outro.resultados.acertou++;
        quem.ferimentos[e.dados?.gravidade as keyof ResumoLado['ferimentos']]++;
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
    linhas.push(
      `${l.nome}`,
      `  ataques executados: ${l.ataques} (acertou ${res.acertou}, raspão ${res.raspao}, defendido ${res.defendido}, errou ${res.errou}); recusados ${l.recusados}`,
      `  ferimentos que levou: leve ${l.ferimentos.leve}, sério ${l.ferimentos.serio}, grave ${l.ferimentos.grave}`,
      `  onde: tronco ${l.locais.tronco}, braço ${l.locais.braco}, perna ${l.locais.perna}, cabeça ${l.locais.cabeca}`,
    );
  }
  return linhas.join('\n');
};
