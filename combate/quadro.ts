// O que a tela desenha num instante: posições, direções e áreas dos golpes.
// Lógica pura sobre o resultado do motor. Modo mestre (tudo) ou jogador (só o que ele percebeu).

import { contatosDoRegistro, empunhaduraEm, golpesQuePegaram, type ArmaNaMao, type GolpeQuePegou, type ParteCorpo } from './empunhadura.ts';
import { direitaDe, escala, prod, soma, sub } from './espaco.ts';
import type { MovimentoResumo, PercepcaoResumo, ResultadoDuelo } from './motor.ts';
import type { CaixaCorte, Cs, Local, Nivel, Vetor } from './tipos.ts';

export type FaseVista = 'armacao' | 'segurando' | 'execucao' | 'retomada' | 'desarmando' | 'armada';

export const NOME_FASE: Record<FaseVista, string> = {
  armacao: 'armação',
  segurando: 'segurando',
  execucao: 'execução',
  retomada: 'retomada',
  desarmando: 'desarmando',
  armada: 'armada',
};

/** Fase do movimento no instante t. null = ainda não começou ou já acabou. */
export const faseEm = (m: MovimentoResumo, t: Cs): FaseVista | null => {
  if (t < m.inicio) return null;
  if (m.tipo === 'defesa') {
    if (m.desfezEm !== undefined && t >= m.desfezEm) return t < m.fimRetomada ? 'retomada' : null;
    return t < m.fimArmacao ? 'armacao' : 'armada';
  }
  if (m.cancelouEm !== undefined && t >= m.cancelouEm) return t < m.fimRetomada ? 'desarmando' : null;
  const ie = m.inicioExecucao ?? Infinity;
  if (t < Math.min(m.fimArmacao, ie)) return 'armacao';
  if (t < ie) return 'segurando';
  if (t < m.fimExecucao) return 'execucao';
  if (t < m.fimRetomada) return 'retomada';
  return null;
};

type Trajeto = { t: Cs; p: Vetor }[];

/** Posição no trajeto do motor (linear entre os pontos). */
export const posNoTrajeto = (tr: Trajeto, t: number): Vetor => {
  if (t <= tr[0].t) return tr[0].p;
  for (let k = 1; k < tr.length; k++) {
    if (t <= tr[k].t) {
      const a = tr[k - 1];
      const b = tr[k];
      const f = b.t === a.t ? 1 : (t - a.t) / (b.t - a.t);
      return { x: a.p.x + (b.p.x - a.p.x) * f, y: a.p.y + (b.p.y - a.p.y) * f };
    }
  }
  return tr[tr.length - 1].p;
};

const direcaoEm = (ds: { t: Cs; d: Vetor }[], t: Cs): Vetor => {
  let d = ds[0].d;
  for (const x of ds) if (x.t <= t) d = x.d;
  return d;
};

const percepcaoDe = (res: ResultadoDuelo, m: MovimentoResumo): PercepcaoResumo | undefined =>
  m.percepcao === undefined ? undefined : res.percepcoes.find((p) => p.id === m.percepcao);

/**
 * Regra de ouro, a mesma do motor: o observador sabe a posição do outro até o começo
 * do primeiro deslocamento que ele ainda não viu.
 */
export const instanteConhecido = (res: ResultadoDuelo, observador: string, t: Cs): Cs => {
  let corte = t;
  for (const m of res.movimentos) {
    if (m.quem === observador || m.tipo !== 'passos') continue;
    const p = percepcaoDe(res, m);
    if (p && p.tVe > t) corte = Math.min(corte, m.inicio);
  }
  return corte;
};

// ---------------------------------------------------------------------------
// Áreas
// ---------------------------------------------------------------------------

export type AreaGolpe =
  | {
      golpe: 'estocada';
      quem: string;
      movimento: number;
      fase: FaseVista;
      /** Do alcance mínimo ao máximo, na linha do golpe. */
      de: Vetor;
      ate: Vetor;
      /** Só na execução. */
      ponta?: Vetor;
    }
  | {
      golpe: 'corte';
      quem: string;
      movimento: number;
      fase: FaseVista;
      caixas: { cantos: Vetor[]; t: Cs; estado: 'falta' | 'passando' | 'passou' }[];
    };

const cantosDaCaixa = (c: CaixaCorte, origem: Vetor, dir: Vetor, sinal: number): Vetor[] => {
  const dir90 = escala(direitaDe(dir), sinal);
  const ponto = (f: number, l: number) => soma(origem, soma(escala(dir, f), escala(dir90, l)));
  return [ponto(c.frente[0], c.lado[0]), ponto(c.frente[1], c.lado[0]), ponto(c.frente[1], c.lado[1]), ponto(c.frente[0], c.lado[1])];
};

const areaDoGolpe = (res: ResultadoDuelo, m: MovimentoResumo, t: Cs, fase: FaseVista): AreaGolpe | null => {
  const dono = res.lutadores.find((l) => l.id === m.quem);
  const dg = m.arma && m.golpe ? dono?.ficha.armas[m.arma]?.golpes[m.golpe] : undefined;
  if (!dg || !dono) return null;
  const executando = fase === 'execucao' && m.linha;
  const origem = executando ? m.linha!.origem : posNoTrajeto(dono.trajeto, t);
  const dir = executando ? m.linha!.dir : m.mira;
  if (!dir) return null;
  if (dg.golpe === 'estocada' && dg.alcance) {
    const area: AreaGolpe = {
      golpe: 'estocada',
      quem: m.quem,
      movimento: m.id,
      fase,
      de: soma(origem, escala(dir, dg.alcance[0])),
      ate: soma(origem, escala(dir, dg.alcance[1])),
    };
    if (executando && m.inicioExecucao !== undefined) {
      // Mesma conta do motor: velocidade constante + o quanto o atacante andou na linha.
      const exec = m.fimExecucao - m.inicioExecucao;
      const v = (dg.alcance[1] - dg.alcance[0]) / exec;
      const andou = prod(sub(posNoTrajeto(dono.trajeto, t), origem), dir);
      area.ponta = soma(origem, escala(dir, dg.alcance[0] + v * (t - m.linha!.t0) + andou));
    }
    return area;
  }
  if (dg.golpe === 'corte' && dg.area) {
    // Na execução a área anda com quem corta, na direção da linha.
    const centro = posNoTrajeto(dono.trajeto, t);
    const sinal = (m.lado ?? 'direita') === 'direita' ? 1 : -1;
    const decorrido = executando ? t - m.linha!.t0 : -1;
    return {
      golpe: 'corte',
      quem: m.quem,
      movimento: m.id,
      fase,
      caixas: dg.area.map((c) => ({
        cantos: cantosDaCaixa(c, centro, dir, sinal),
        t: c.t,
        estado: decorrido < c.t ? 'falta' : decorrido < c.t + c.travessia ? 'passando' : 'passou',
      })),
    };
  }
  return null;
};

// ---------------------------------------------------------------------------
// Quadro
// ---------------------------------------------------------------------------

/** No modo jogador, só os dele. */
export interface MovimentoNoQuadro {
  id: number;
  quem: string;
  rotulo: string;
  fase: FaseVista;
  /** Quando a fase atual acaba. Infinity = segurando. */
  fimFase: Cs;
}

export interface PecaNoQuadro {
  id: string;
  nome: string;
  pos: Vetor;
  direcao: Vetor;
  /** Modo jogador: a posição é a que ele conhece, não a real. */
  conhecida: boolean;
  ferimentos: { local: Local; nivel: Nivel }[];
  /** Ferimentos por parte do boneco (braço e perna do lado de onde veio o golpe). */
  feridas: { parte: ParteCorpo; nivel: Nivel }[];
  fora: boolean;
  /** Arma na mão. null durante a troca. */
  arma: ArmaNaMao | null;
}

export interface Quadro {
  t: Cs;
  pecas: PecaNoQuadro[];
  areas: AreaGolpe[];
  movimentos: MovimentoNoQuadro[];
  /** Golpes que pegaram há pouco (ferimento, raspão, defendido), para marcar o ponto. */
  golpes: GolpeQuePegou[];
}

/** Por quanto tempo a marca do golpe fica na tela. */
export const MARCA_CS = 40;

const fimDaFase = (m: MovimentoResumo, f: FaseVista): Cs => {
  switch (f) {
    case 'armacao':
      return Math.min(m.fimArmacao, m.inicioExecucao ?? Infinity, m.cancelouEm ?? Infinity);
    case 'segurando':
      return Math.min(m.inicioExecucao ?? Infinity, m.cancelouEm ?? Infinity);
    case 'execucao':
      return m.fimExecucao;
    case 'armada':
      return m.desfezEm ?? Infinity;
    default:
      return m.fimRetomada;
  }
};

/** O quadro no instante t. Com `jogador`, só o que aquele personagem percebeu até ali. */
export const quadroEm = (res: ResultadoDuelo, t: Cs, jogador?: string): Quadro => {
  const foraEm = res.fim?.motivo === 'fora de combate' && t >= res.fim.t ? res.fim.foraDeCombate : [];
  const visivel = (e: ResultadoDuelo['registro']['entradas'][number]) => !jogador || e.visivelPara === 'todos' || e.visivelPara.includes(jogador);
  const pegaram = golpesQuePegaram(res, visivel).filter((g) => g.t <= t);
  const contatos = contatosDoRegistro(res);
  const pecas = res.lutadores.map((l): PecaNoQuadro => {
    const outro = jogador !== undefined && l.id !== jogador;
    const tc = outro ? instanteConhecido(res, jogador, t) : t;
    const pos = posNoTrajeto(l.trajeto, tc);
    const direcao = direcaoEm(l.direcoes, tc);
    const empunhadura = empunhaduraEm(res, l, t, outro, pos, direcao);
    // Tocando: algum ataque dele com o contato aberto agora (o do outro, só para o mestre).
    const tocando =
      !outro && res.movimentos.some((m) => m.quem === l.id && m.tipo === 'ataque' && (contatos.get(m.id)?.de ?? Infinity) <= t && t < (contatos.get(m.id)?.ate ?? 0));
    return {
      id: l.id,
      nome: l.nome,
      pos,
      direcao,
      conhecida: outro && tc < t,
      ferimentos: l.ferimentos.filter((f) => f.t <= t).map((f) => ({ local: f.local, nivel: f.nivel })),
      feridas: pegaram.filter((g) => g.alvo === l.id && g.parte).map((g) => ({ parte: g.parte!, nivel: g.tipo as Nivel })),
      fora: foraEm.includes(l.id),
      arma: empunhadura && { ...empunhadura, tocando },
    };
  });

  const areas: AreaGolpe[] = [];
  const movimentos: MovimentoNoQuadro[] = [];
  for (const m of res.movimentos) {
    if (m.tipo === 'esperar') continue;
    const fase = faseEm(m, t);
    if (!fase) continue;
    // Modo jogador: do outro, nada de fase (o começo da execução não gera percepção).
    // A área do golpe aparece neutra depois de vista e some no fim da execução, quando o resultado sai para os dois.
    const doOutro = jogador !== undefined && m.quem !== jogador;
    if (doOutro) {
      const p = percepcaoDe(res, m);
      if (m.tipo !== 'ataque' || !p || p.tVe > t || fase === 'retomada' || fase === 'desarmando') continue;
      const a = areaDoGolpe(res, m, t, 'armacao');
      if (a?.golpe === 'corte') for (const c of a.caixas) c.estado = 'falta';
      if (a) areas.push(a);
      continue;
    }
    movimentos.push({ id: m.id, quem: m.quem, rotulo: m.rotulo, fase, fimFase: fimDaFase(m, fase) });
    if (m.tipo === 'ataque' && fase !== 'retomada' && fase !== 'desarmando') {
      const a = areaDoGolpe(res, m, t, fase);
      if (a) areas.push(a);
    }
  }
  return { t, pecas, areas, movimentos, golpes: pegaram.filter((g) => t < g.t + MARCA_CS) };
};

/** Instantes em que algo acontece, para andar evento a evento. */
export const instantesDoRegistro = (res: ResultadoDuelo, jogador?: string): Cs[] => {
  const ts = new Set<Cs>([0]);
  for (const e of res.registro.entradas) {
    if (!jogador || e.visivelPara === 'todos' || e.visivelPara.includes(jogador)) ts.add(e.t);
  }
  return [...ts].sort((a, b) => a - b);
};

/** Os trechos de cada fase de um movimento, cortados no fim do duelo (o que ainda segura vai até lá). */
export const trechosDoMovimento = (m: MovimentoResumo, tFim: Cs): { fase: FaseVista; de: Cs; ate: Cs }[] => {
  const corta = (x: Cs) => Math.min(x, tFim);
  const lista: { fase: FaseVista; de: Cs; ate: Cs }[] = [];
  const add = (fase: FaseVista, de: Cs, ate: Cs) => {
    if (corta(ate) > de && de < tFim) lista.push({ fase, de, ate: corta(ate) });
  };
  if (m.tipo === 'defesa') {
    const desfez = m.desfezEm ?? Infinity;
    add('armacao', m.inicio, Math.min(m.fimArmacao, desfez));
    add('armada', m.fimArmacao, desfez);
    if (m.desfezEm !== undefined) add('retomada', m.desfezEm, m.fimRetomada);
    return lista;
  }
  if (m.cancelouEm !== undefined) {
    add('armacao', m.inicio, Math.min(m.fimArmacao, m.cancelouEm));
    add('segurando', m.fimArmacao, m.cancelouEm);
    add('desarmando', m.cancelouEm, m.fimRetomada);
    return lista;
  }
  const ie = m.inicioExecucao ?? Infinity;
  add('armacao', m.inicio, Math.min(m.fimArmacao, ie));
  add('segurando', m.fimArmacao, ie);
  if (m.inicioExecucao !== undefined) {
    add('execucao', ie, m.fimExecucao);
    add('retomada', m.fimExecucao, m.fimRetomada);
  }
  return lista;
};
