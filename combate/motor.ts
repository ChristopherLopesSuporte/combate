import { comConfig, type ConfigParcial } from './config.ts';
import {
  anguloEntre,
  classificarPasso,
  cruz,
  dentroDaArena,
  direitaDe,
  distancia,
  espacoAteParede,
  paredesDe,
  escala,
  girar,
  norma,
  prod,
  soma,
  sub,
  tempoRealinhar,
  virar90,
  unitario,
} from './espaco.ts';
import { caixaDoCorte, primeiroInstante, retaEntre, type Reta, type Rel } from './geometria.ts';
import { tempoPercebe, tempoVe } from './percepcao.ts';
import { anotar, novoRegistro, type Evento, type Registro } from './registro.ts';
import { ehVital, gravidade, localDoDado, nivelDoLocal, nivelDoMovimento } from './resolucao.ts';
import { criarDado, type Dado } from './rng.ts';
import { arred } from './tempo.ts';
import type {
  Acao,
  CaixaCorte,
  Categoria,
  Controlador,
  Cs,
  Detalhe,
  Ficha,
  FichaArma,
  Golpe,
  LadoCorte,
  Local,
  Motivo,
  Nivel,
  Parte,
  Resultado,
  Tempos,
  Vetor,
  Visao,
} from './tipos.ts';

// =============================================================================
// Motor do combate contínuo. Simulador por eventos: pula de um instante para o
// próximo (fim de fase, percepção, ponta chega, alvo sai da área).
// Tempo absoluto desde o início. Nenhum número de regra aqui: tudo vem dos dados.
// =============================================================================

export interface Lutador {
  /** Ficha pronta (combate/ficha.ts). O motor só lê. */
  ficha: Ficha;
  controlador: Controlador;
  pos: Vetor;
  /** Padrão: virado para o inimigo. */
  direcao?: Vetor;
  arma?: string;
  /** Começa o duelo com a defesa já armada. */
  defesaArmada?: { golpe: Golpe; lado?: LadoCorte };
}

export interface OpcoesDuelo {
  config?: ConfigParcial;
  semente?: number;
  /** d10 digitados à mão. Saem antes do dado com semente. */
  dados?: number[];
}

type Fase = 'armacao' | 'segurando' | 'execucao' | 'retomada' | 'cancelando' | 'armada' | 'fim';
export type TipoMov = 'passos' | 'virar' | 'ataque' | 'defesa' | 'troca' | 'esperar';

interface Movimento {
  id: number;
  dono: number;
  tipo: TipoMov;
  rotulo: string;
  partes: Parte[];
  fase: Fase;
  inicio: Cs;
  fimArmacao: Cs;
  fimExecucao: Cs;
  fimRetomada: Cs;
  tempos: Tempos;
  /** Percepção que o inimigo tem deste movimento. */
  percepcao?: number;
  // passos
  trechos?: { desloc: Vetor; dur: Cs }[];
  quebraAngulo?: boolean;
  // virar
  graus?: number;
  // ataque
  arma?: string;
  golpe?: Golpe;
  lado?: LadoCorte;
  segurar?: boolean;
  mira?: Vetor;
  linha?: { origem: Vetor; dir: Vetor; t0: Cs };
  alvoPerto?: boolean;
  contato?: { inicio: Cs; total: Cs; lateral: boolean; fimPrevisto: Cs };
  resultado?: Resultado;
  naArea?: boolean;
  // defesa
  defesa?: { golpe: Golpe; lado?: LadoCorte; mira: Vetor; origem: Vetor };
  // troca
  armaNova?: string;
  // Para a tela: quando cada coisa aconteceu.
  inicioExecucao?: Cs;
  cancelouEm?: Cs;
  desfezEm?: Cs;
}

interface Percepcao {
  id: number;
  observador: number;
  inicio: Cs;
  tPercebe: Cs;
  tVe: Cs;
  d10: number;
  itens: Detalhe[];
  percebido: boolean;
  visto: boolean;
}

interface Estado {
  i: number;
  ficha: Ficha;
  controlador: Controlador;
  traj: { t: Cs; p: Vetor }[];
  direcao: Vetor;
  arma: string | null;
  ferimentos: { local: Local; nivel: Nivel; t: Cs }[];
  fila: Acao[];
  fora: boolean;
  livreAntes: boolean;
  motivos: Motivo[];
  armaInimigoConhecida: string | null;
  lembretes: { em: Cs; tag: string }[];
  direcoes: { t: Cs; d: Vetor }[];
}

/** O controlador humano lança isto quando precisa de uma decisão. A simulação para ali. */
export class PausaDecisao extends Error {
  quem: string;
  chamada: number;
  visao: Visao;
  /** O que o roteiro faria. */
  sugestao: Acao[] | undefined;
  constructor(quem: string, chamada: number, visao: Visao, sugestao?: Acao[]) {
    super(`${quem} precisa decidir (chamada ${chamada})`);
    this.quem = quem;
    this.chamada = chamada;
    this.visao = visao;
    this.sugestao = sugestao;
  }
}

export interface FimDuelo {
  t: Cs;
  motivo: 'fora de combate' | 'parado' | 'limite';
  foraDeCombate: string[];
}

/** Um movimento, com os instantes finais, para a tela desenhar. Infinity = ainda segurando no fim. */
export interface MovimentoResumo {
  id: number;
  quem: string;
  tipo: TipoMov;
  rotulo: string;
  partes: Parte[];
  inicio: Cs;
  fimArmacao: Cs;
  inicioExecucao?: Cs;
  fimExecucao: Cs;
  fimRetomada: Cs;
  cancelouEm?: Cs;
  desfezEm?: Cs;
  arma?: string;
  /** Troca: a arma que fica na mão no fim da retomada. */
  armaNova?: string;
  golpe?: Golpe;
  lado?: LadoCorte;
  /** Para onde apontou na armação (a última, depois de realinhar). */
  mira?: Vetor;
  /** Linha fixada no início da execução. */
  linha?: { origem: Vetor; dir: Vetor; t0: Cs };
  defesa?: { golpe: Golpe; lado?: LadoCorte };
  resultado?: Resultado;
  /** Percepção que o outro tem deste movimento. */
  percepcao?: number;
}

export interface PercepcaoResumo {
  id: number;
  /** Quem percebe. */
  observador: string;
  inicio: Cs;
  tPercebe: Cs;
  tVe: Cs;
  d10: number;
  itens: Detalhe[];
}

export interface ResultadoDuelo {
  registro: Registro;
  /** null quando parou esperando uma decisão. */
  fim: FimDuelo | null;
  pausa?: { quem: string; chamada: number; visao: Visao; sugestao: Acao[] | undefined; t: Cs };
  lutadores: {
    id: string;
    nome: string;
    ficha: Ficha;
    pos: Vetor;
    arma: string | null;
    ferimentos: { local: Local; nivel: Nivel; t: Cs }[];
    trajeto: { t: Cs; p: Vetor }[];
    direcoes: { t: Cs; d: Vetor }[];
  }[];
  movimentos: MovimentoResumo[];
  percepcoes: PercepcaoResumo[];
}

const PARTES: Parte[] = ['pernas', 'bracos', 'tronco'];
const NOME_PARTE: Record<Parte, string> = { pernas: 'pernas', bracos: 'braços', tronco: 'tronco' };
const NOME_PASSO: Record<string, string> = {
  passoAvanco: 'passo de avanço',
  passoAvanco15: 'passo de avanço na diagonal',
  passoRecuo: 'passo de recuo',
  passoRecuoDiagonal: 'passo de recuo na diagonal',
  passoLateralDiagonal: 'passo lateral na diagonal',
  meioPassoRecuo: 'meio passo de recuo',
  passoLateral: 'passo lateral',
  meioPassoAvanco: 'meio passo de avanço',
  quebrarAngulo: 'quebra de ângulo',
};
const fmt = (n: number) => String(Math.round(n * 100) / 100).replace('.', ',');
const fmtPos = (p: Vetor) => `(${fmt(p.x)}; ${fmt(p.y)})`;

export function simularDuelo(lutadores: [Lutador, Lutador], opcoes: OpcoesDuelo = {}): ResultadoDuelo {
  const config = comConfig(opcoes.config);
  const dado: Dado = criarDado(opcoes.semente ?? 1, opcoes.dados ?? []);
  const reg = novoRegistro(lutadores.map((l) => l.ficha.id));
  const movs: Movimento[] = [];
  const percepcoes: Percepcao[] = [];
  let proxId = 1;
  let fim: FimDuelo | null = null;

  // Por enquanto o duelo só aceita criatura de 1 x 1 e começando dentro da arena.
  for (const l of lutadores) {
    const q = l.ficha.corpo.quadrados;
    if (q.largura !== 1 || q.comprimento !== 1) throw new Error(`${l.ficha.nome}: corpo de ${q.largura} x ${q.comprimento} ainda não suportado no duelo`);
    if (!dentroDaArena(l.pos, paredesDe(config, l.ficha)))
      throw new Error(`${l.ficha.nome} começa fora da arena de ${config.arena.largura} x ${config.arena.altura} em ${fmtPos(l.pos)}`);
  }
  if (lutadores[0].ficha.id === lutadores[1].ficha.id) throw new Error('os dois lados têm o mesmo id de ficha');

  const est: Estado[] = lutadores.map((l, i) => {
    const outro = lutadores[1 - i];
    return {
      i,
      ficha: l.ficha,
      controlador: l.controlador,
      traj: [{ t: 0, p: { ...l.pos } }],
      direcao: unitario(l.direcao ?? sub(outro.pos, l.pos)),
      arma: l.arma ?? l.ficha.armaInicial,
      ferimentos: [],
      fila: [],
      fora: false,
      livreAntes: !l.defesaArmada,
      motivos: [{ tipo: 'inicio' }],
      armaInimigoConhecida: outro.arma ?? outro.ficha.armaInicial,
      lembretes: [],
      direcoes: [],
    };
  });
  for (const e of est) e.direcoes.push({ t: 0, d: e.direcao });
  const apontar = (i: number, t: Cs, d: Vetor) => {
    est[i].direcao = d;
    est[i].direcoes.push({ t, d });
  };
  const nome = (i: number) => est[i].ficha.nome;
  const idDe = (i: number) => est[i].ficha.id;
  const armaDe = (i: number, id: string | null | undefined): FichaArma | undefined => (id ? est[i].ficha.armas[id] : undefined);
  const nomeArma = (i: number, id: string) => armaDe(i, id)?.nome ?? id;

  // ---------------------------------------------------------------------------
  // Posição
  // ---------------------------------------------------------------------------
  const posEm = (i: number, t: number): Vetor => {
    const tr = est[i].traj;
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

  // Regra de ouro: o observador só sabe a posição até o deslocamento que ele já viu.
  const posConhecida = (obs: number, t: Cs): Vetor => {
    const alvo = 1 - obs;
    let corte = t;
    for (const m of movs) {
      if (m.dono !== alvo || m.tipo !== 'passos' || m.percepcao === undefined) continue;
      const p = percepcoes.find((x) => x.id === m.percepcao);
      if (p && p.tVe > t) corte = Math.min(corte, m.inicio);
    }
    return posEm(alvo, corte);
  };

  const anota = (t: Cs, evento: Evento, texto: string, extra: Parameters<typeof anotar>[4] = {}) =>
    anotar(reg, t, evento, texto, extra);

  // ---------------------------------------------------------------------------
  // Corpo
  // ---------------------------------------------------------------------------
  const ativos = (i: number) => movs.filter((m) => m.dono === i && m.fase !== 'fim');
  const partesOcupadas = (i: number) => new Set(ativos(i).flatMap((m) => m.partes));
  const esperando = (i: number) => ativos(i).some((m) => m.tipo === 'esperar');

  const fimDaFase = (m: Movimento): Cs => {
    switch (m.fase) {
      case 'armacao':
        return m.fimArmacao;
      case 'execucao':
        return m.fimExecucao;
      case 'retomada':
      case 'cancelando':
        return m.fimRetomada;
      default:
        return Infinity;
    }
  };

  const nivelPara = (i: number, partes: Parte[]) => nivelDoMovimento(est[i].ferimentos, partes, config);

  // ---------------------------------------------------------------------------
  // Percepção
  // ---------------------------------------------------------------------------
  const categoriaDe = (d: Detalhe): Categoria => d.categoria;

  // Algo novo começou: nasce uma percepção para o outro. Mesmo instante = mesma percepção.
  const nasceuAlgo = (dono: number, t: Cs, item: Detalhe): number => {
    const obs = 1 - dono;
    let p = percepcoes.find((x) => x.observador === obs && x.inicio === t);
    if (!p) {
      const d10 = dado.d10();
      p = {
        id: proxId++,
        observador: obs,
        inicio: t,
        tPercebe: t + tempoPercebe(est[obs].ficha),
        tVe: t + tempoVe(est[obs].ficha, d10, config),
        d10,
        itens: [],
        percebido: false,
        visto: false,
      };
      percepcoes.push(p);
    }
    p.itens.push(item);
    return p.id;
  };

  const descreverCategoria = (c: Categoria) =>
    ({
      golpe: 'vem um golpe',
      deslocamento: 'ele está se deslocando',
      virar: 'ele está virando',
      defesa: 'ele mexeu na defesa',
      troca: 'ele está trocando de arma',
      cancelamento: 'ele desfez a armação',
    })[c];

  const descreverDetalhe = (d: Detalhe) => {
    switch (d.categoria) {
      case 'golpe':
        return `${d.golpe} de ${(d.nomeArma ?? d.arma).toLowerCase()}${d.lado ? `, vindo da ${d.lado}` : ''}`;
      case 'deslocamento':
        return `desloca ${fmt(d.tamanho)} para ${fmtPos(d.direcao)}`;
      case 'virar':
        return `vira ${d.graus}°`;
      case 'defesa':
        return d.desfazendo ? 'desfaz a defesa' : `defesa contra ${d.golpe}`;
      case 'troca':
        return `troca para ${(d.nomeArma ?? d.arma).toLowerCase()}`;
      case 'cancelamento':
        return `desfez ${d.cancelado}`;
    }
  };

  const percepcoesEm = (t: Cs) => {
    for (const p of percepcoes) {
      const obs = est[p.observador];
      if (!p.percebido && p.tPercebe <= t) {
        p.percebido = true;
        const categorias = [...new Set(p.itens.map(categoriaDe))];
        // Corte na versão leve: o lado é sempre o mesmo, sabe sem dado.
        const golpe = p.itens.find((d) => d.categoria === 'golpe');
        const lado = config.escolhas.ladoCorte === 'leve' && golpe?.categoria === 'golpe' ? golpe.lado : undefined;
        obs.motivos.push({ tipo: 'percebe', percepcao: p.id, categorias, lado });
        anota(t, 'percebe', `${obs.ficha.nome} percebe: ${categorias.map(descreverCategoria).join(', ')}`, {
          quem: obs.ficha.id,
          visivelPara: [obs.ficha.id],
          dados: { percepcao: p.id, inicio: p.inicio },
        });
      }
      if (!p.visto && p.tVe <= t) {
        p.visto = true;
        obs.motivos.push({ tipo: 've', percepcao: p.id, detalhes: p.itens });
        for (const d of p.itens) if (d.categoria === 'troca') obs.armaInimigoConhecida = d.arma;
        anota(t, 've', `${obs.ficha.nome} vê o alvo (d10 = ${p.d10}): ${p.itens.map(descreverDetalhe).join(', ')}`, {
          quem: obs.ficha.id,
          visivelPara: [obs.ficha.id],
          dados: { percepcao: p.id, d10: p.d10 },
        });
      }
    }
  };

  // ---------------------------------------------------------------------------
  // Começar movimentos
  // ---------------------------------------------------------------------------
  const recusar = (i: number, t: Cs, motivo: string) =>
    anota(t, 'recusado', `${nome(i)} não pode: ${motivo}`, { quem: idDe(i), visivelPara: [idDe(i)], dados: { motivo } });

  const agendar = (m: Omit<Movimento, 'id' | 'fimArmacao' | 'fimExecucao' | 'fimRetomada'>): Movimento => {
    const fimArmacao = m.inicio + m.tempos.armacao;
    const fimExecucao = m.segurar ? Infinity : fimArmacao + m.tempos.execucao;
    const fimRetomada = m.segurar ? Infinity : fimExecucao + m.tempos.retomada;
    const mov: Movimento = { ...m, id: proxId++, fimArmacao, fimExecucao, fimRetomada };
    movs.push(mov);
    return mov;
  };

  const partesDaAcao = (a: Acao): Parte[] => {
    switch (a.tipo) {
      case 'passos':
        return ['pernas'];
      case 'virar':
        return ['pernas', 'tronco'];
      case 'ataque':
      case 'defesa':
      case 'corrigirDefesa':
      case 'trocarArma':
        return ['bracos'];
      default:
        return [];
    }
  };

  const iniciarPassos = (i: number, t: Cs, a: Extract<Acao, { tipo: 'passos' }>) => {
    if (a.passos.length === 0) return;
    const e = est[i];
    const partes: Parte[] = ['pernas'];
    const nivel = nivelPara(i, partes);
    let p = posEm(i, t);
    const trechos: { desloc: Vetor; dur: Cs }[] = [];
    let primeiro: Tempos | null = null;
    let ultimo: Tempos | null = null;
    let rotulo = '';
    let quebra = false;
    for (const pedido of a.passos) {
      const c = classificarPasso(pedido, e.direcao);
      const tempos = e.ficha.movimentos[c.tipo][nivel];
      p = soma(p, c.deslocamento);
      if (!dentroDaArena(p, paredesDe(config, e.ficha))) return recusar(i, t, `o passo sai da arena em ${fmtPos(p)}`);
      trechos.push({ desloc: c.deslocamento, dur: tempos.execucao });
      primeiro ??= tempos;
      ultimo = tempos;
      rotulo = rotulo ? `${rotulo} + ${NOME_PASSO[c.tipo]}` : NOME_PASSO[c.tipo];
      if (c.tipo === 'quebrarAngulo') quebra = true;
    }
    if (!primeiro || !ultimo) return;
    const tempos: Tempos = {
      armacao: primeiro.armacao,
      execucao: trechos.reduce((s, x) => s + x.dur, 0),
      retomada: ultimo.retomada,
    };
    const total = trechos.reduce((s, x) => soma(s, x.desloc), { x: 0, y: 0 });
    const m = agendar({ dono: i, tipo: 'passos', rotulo, partes, fase: 'armacao', inicio: t, tempos, trechos, quebraAngulo: quebra });
    m.percepcao = nasceuAlgo(i, t, { categoria: 'deslocamento', direcao: unitario(total), tamanho: norma(total) });
    anotaArmacao(m, t);
  };

  const anotaArmacao = (m: Movimento, t: Cs) =>
    anota(t, 'armacao', `${nome(m.dono)} arma ${m.rotulo} (${m.tempos.armacao} / ${m.tempos.execucao} / ${m.tempos.retomada})`, {
      quem: idDe(m.dono),
      visivelPara: [idDe(m.dono)],
      dados: { movimento: m.id, tipo: m.tipo },
    });

  const iniciarAtaque = (i: number, t: Cs, a: Extract<Acao, { tipo: 'ataque' }>) => {
    const e = est[i];
    if (!e.arma) return recusar(i, t, 'está sem arma na mão');
    const arma = armaDe(i, e.arma);
    const dg = arma?.golpes[a.golpe];
    if (!arma || !dg) return recusar(i, t, `${arma?.nome ?? e.arma} não faz ${a.golpe}`);
    const pos = posEm(i, t);
    const alvo = posConhecida(i, t);
    const mira = unitario(sub(alvo, pos));
    if (dg.alcance && distancia(pos, alvo) < dg.alcance[0] - 1e-9) {
      return recusar(i, t, `alvo mais perto que o alcance mínimo da ${arma.nome.toLowerCase()}`);
    }
    // [SUPOSIÇÃO do prompt] Só arma se tiver o espaço que a arma pede.
    const w = paredesDe(config, e.ficha);
    const atras = espacoAteParede(pos, escala(mira, -1), w);
    const lados = Math.min(espacoAteParede(pos, direitaDe(mira), w), espacoAteParede(pos, escala(direitaDe(mira), -1), w));
    if (atras < dg.espaco.atras - 1e-9 || (dg.espaco.lado > 0 && lados < dg.espaco.lado - 1e-9)) {
      return recusar(i, t, `sem espaço para ${a.golpe} de ${arma.nome.toLowerCase()}`);
    }
    const partes: Parte[] = ['bracos'];
    const tempos = dg.tempos[nivelPara(i, partes)];
    const lado: LadoCorte | undefined = a.golpe === 'corte' ? (config.escolhas.ladoCorte === 'leve' ? 'direita' : a.lado ?? 'direita') : undefined;
    apontar(i, t, mira);
    const m = agendar({
      dono: i,
      tipo: 'ataque',
      rotulo: `${a.golpe} de ${arma.nome.toLowerCase()}${lado ? ` vindo da ${lado}` : ''}`,
      partes,
      fase: 'armacao',
      inicio: t,
      tempos,
      arma: e.arma,
      golpe: a.golpe,
      lado,
      segurar: a.segurar ?? false,
      mira,
    });
    m.percepcao = nasceuAlgo(i, t, { categoria: 'golpe', golpe: a.golpe, arma: e.arma, nomeArma: arma.nome, lado });
    anotaArmacao(m, t);
  };

  const defesaDe = (i: number) => ativos(i).find((m) => m.tipo === 'defesa');

  const iniciarDefesa = (i: number, t: Cs, golpe: Golpe, lado: LadoCorte | undefined, extra: Cs) => {
    const e = est[i];
    if (!e.arma) return recusar(i, t, 'está sem arma na mão para defender');
    const arma = armaDe(i, e.arma);
    if (!arma) return recusar(i, t, `não defende com ${e.arma}`);
    const partes: Parte[] = ['bracos'];
    const tb = arma.defesa[nivelPara(i, partes)];
    const pos = posEm(i, t);
    const mira = unitario(sub(posConhecida(i, t), pos));
    const m = agendar({
      dono: i,
      tipo: 'defesa',
      rotulo: `defesa contra ${golpe}${lado ? ` da ${lado}` : ''} com ${arma.nome.toLowerCase()}`,
      partes,
      fase: 'armacao',
      inicio: t,
      tempos: { armacao: tb.armacao + extra, execucao: 0, retomada: tb.retomada },
      defesa: { golpe, lado, mira, origem: pos },
    });
    m.fimExecucao = Infinity;
    m.fimRetomada = Infinity;
    m.percepcao = nasceuAlgo(i, t, { categoria: 'defesa', golpe, desfazendo: false });
    anotaArmacao(m, t);
  };

  const iniciarTroca = (i: number, t: Cs, arma: string) => {
    const e = est[i];
    if (!e.ficha.armas[arma]) return recusar(i, t, `não carrega ${arma}`);
    if (e.arma === arma) return recusar(i, t, `já está com ${arma}`);
    const partes: Parte[] = ['bracos'];
    const tempos = e.ficha.movimentos.trocarArma[nivelPara(i, partes)];
    const m = agendar({ dono: i, tipo: 'troca', rotulo: `troca para ${nomeArma(i, arma).toLowerCase()}`, partes, fase: 'armacao', inicio: t, tempos, armaNova: arma });
    m.percepcao = nasceuAlgo(i, t, { categoria: 'troca', arma, nomeArma: nomeArma(i, arma) });
    anotaArmacao(m, t);
  };

  const iniciarVirar = (i: number, t: Cs, graus: number) => {
    const partes: Parte[] = ['pernas', 'tronco'];
    const exec = (virar90(est[i].ficha) * Math.abs(graus)) / 90;
    const m = agendar({ dono: i, tipo: 'virar', rotulo: `virar ${graus}°`, partes, fase: 'armacao', inicio: t, tempos: { armacao: 0, execucao: arred(exec), retomada: 0 }, graus });
    m.percepcao = nasceuAlgo(i, t, { categoria: 'virar', graus });
    anotaArmacao(m, t);
  };

  // ---------------------------------------------------------------------------
  // Comandos sobre movimentos já começados
  // ---------------------------------------------------------------------------
  const acharMov = (i: number, id: number | undefined, fases: Fase[], tipo?: TipoMov) =>
    ativos(i).find((m) => (id === undefined || m.id === id) && fases.includes(m.fase) && (!tipo || m.tipo === tipo));

  const comando = (i: number, t: Cs, a: Acao): boolean => {
    switch (a.tipo) {
      case 'executar': {
        const m = acharMov(i, a.movimento, ['segurando'], 'ataque');
        if (!m) recusar(i, t, 'nenhuma armação pronta para soltar');
        else {
          m.segurar = false;
          m.fimExecucao = t + m.tempos.execucao;
          m.fimRetomada = m.fimExecucao + m.tempos.retomada;
          iniciarExecucao(m, t);
        }
        return true;
      }
      case 'realinhar': {
        const m = acharMov(i, a.movimento, ['armacao', 'segurando'], 'ataque');
        if (!m || !m.mira) {
          recusar(i, t, 'só dá para realinhar durante a armação');
          return true;
        }
        const pos = posEm(i, t);
        const nova = unitario(sub(posConhecida(i, t), pos));
        const graus = anguloEntre(m.mira, nova);
        const custo = tempoRealinhar(est[i].ficha, graus, config);
        m.mira = nova;
        apontar(i, t, nova);
        if (custo > 0) {
          m.fimArmacao = (m.fase === 'segurando' ? t : m.fimArmacao) + custo;
          m.fase = 'armacao';
          if (!m.segurar) {
            m.fimExecucao = m.fimArmacao + m.tempos.execucao;
            m.fimRetomada = m.fimExecucao + m.tempos.retomada;
          }
        }
        anota(t, 'realinhou', `${nome(i)} realinha ${fmt(graus)}° (+${custo}cs na armação)`, { quem: idDe(i), visivelPara: [idDe(i)] });
        return true;
      }
      case 'cancelar': {
        const m =
          a.movimento !== undefined
            ? acharMov(i, a.movimento, ['armacao', 'segurando'])
            : ativos(i).filter((x) => x.tipo === 'ataque' && (x.fase === 'armacao' || x.fase === 'segurando')).pop();
        if (!m) {
          recusar(i, t, 'só dá para cancelar durante a armação');
          return true;
        }
        // Cancelar custa o mesmo tempo que já foi armado.
        const armado = Math.min(t, m.fimArmacao) - m.inicio;
        m.fase = 'cancelando';
        m.cancelouEm = t;
        m.fimRetomada = t + armado;
        m.fimExecucao = t;
        nasceuAlgo(i, t, { categoria: 'cancelamento', cancelado: m.rotulo });
        anota(t, 'cancelou', `${nome(i)} cancela ${m.rotulo} (${armado}cs para desarmar)`, { quem: idDe(i), visivelPara: [idDe(i)] });
        return true;
      }
      case 'corrigirDefesa': {
        const d = acharMov(i, undefined, ['armacao', 'armada'], 'defesa');
        if (!d) return false; // sem defesa: vira uma defesa normal
        const e = est[i];
        const arma = armaDe(i, e.arma);
        if (!arma || !d.defesa) {
          recusar(i, t, 'não tem como defender');
          return true;
        }
        const arm = arma.defesa[nivelPara(i, d.partes)].armacao;
        // Correção = Mínimo + armação da nova defesa, a partir de agora.
        const pos = posEm(i, t);
        d.defesa = { golpe: a.golpe, lado: a.lado, mira: unitario(sub(posConhecida(i, t), pos)), origem: pos };
        d.fase = 'armacao';
        d.fimArmacao = t + e.ficha.minimo + arm;
        d.rotulo = `defesa contra ${a.golpe}${a.lado ? ` da ${a.lado}` : ''}`;
        nasceuAlgo(i, t, { categoria: 'defesa', golpe: a.golpe, desfazendo: false });
        anota(t, 'armacao', `${nome(i)} corrige a defesa para ${a.golpe} (pronta no ${d.fimArmacao})`, { quem: idDe(i), visivelPara: [idDe(i)] });
        return true;
      }
      case 'desfazerDefesa': {
        const d = acharMov(i, undefined, ['armacao', 'armada'], 'defesa');
        if (!d) {
          recusar(i, t, 'não tem defesa para desfazer');
          return true;
        }
        d.fase = 'retomada';
        d.fimRetomada = t + d.tempos.retomada;
        d.desfezEm = t;
        nasceuAlgo(i, t, { categoria: 'defesa', desfazendo: true });
        anota(t, 'desfez', `${nome(i)} desfaz a defesa (livre no ${d.fimRetomada})`, { quem: idDe(i), visivelPara: [idDe(i)] });
        return true;
      }
      case 'pararEspera': {
        for (const m of ativos(i)) if (m.tipo === 'esperar') m.fase = 'fim';
        return true;
      }
      case 'lembrar': {
        if (a.em > t) est[i].lembretes.push({ em: a.em, tag: a.tag });
        return true;
      }
      default:
        return false;
    }
  };

  const lembretesEm = (t: Cs) => {
    for (const e of est) {
      const agora = e.lembretes.filter((l) => l.em <= t);
      if (agora.length === 0) continue;
      e.lembretes = e.lembretes.filter((l) => l.em > t);
      for (const l of agora) e.motivos.push({ tipo: 'lembrete', tag: l.tag });
    }
  };

  const iniciarFila = (i: number, t: Cs) => {
    const e = est[i];
    while (e.fila.length > 0 && !e.fora) {
      const a = e.fila[0];
      // Na fila, depois de uma espera, até um comando espera ela acabar.
      if (esperando(i) && a.tipo !== 'pararEspera' && a.tipo !== 'lembrar') break;
      if (comando(i, t, a)) {
        e.fila.shift();
        continue;
      }
      if (a.tipo === 'esperar') {
        if (esperando(i)) break;
        e.fila.shift();
        agendar({ dono: i, tipo: 'esperar', rotulo: `esperar ${a.cs}cs`, partes: [], fase: 'armacao', inicio: t, tempos: { armacao: 0, execucao: a.cs, retomada: 0 } });
        continue;
      }
      if (esperando(i)) break;
      const ocupadas = partesOcupadas(i);
      if (partesDaAcao(a).some((p) => ocupadas.has(p))) break;
      e.fila.shift();
      if (a.tipo === 'passos') iniciarPassos(i, t, a);
      else if (a.tipo === 'ataque') iniciarAtaque(i, t, a);
      else if (a.tipo === 'defesa' || a.tipo === 'corrigirDefesa') iniciarDefesa(i, t, a.golpe, a.lado, 0);
      else if (a.tipo === 'trocarArma') iniciarTroca(i, t, a.arma);
      else if (a.tipo === 'virar') iniciarVirar(i, t, a.graus);
    }
  };

  // ---------------------------------------------------------------------------
  // Fases
  // ---------------------------------------------------------------------------
  const registrarTrecho = (m: Movimento, fase: string, inicio: Cs, fimT: Cs) => {
    for (const parte of m.partes) reg.partes.push({ quem: idDe(m.dono), parte, rotulo: m.rotulo, fase, inicio, fim: fimT });
  };

  function iniciarExecucao(m: Movimento, t: Cs) {
    m.fase = 'execucao';
    m.inicioExecucao = t;
    registrarTrecho(m, 'armação', m.inicio, t);
    const i = m.dono;
    if (m.tipo === 'passos' && m.trechos) {
      let p = posEm(i, t);
      let tt = t;
      const tr = est[i].traj;
      if (tr[tr.length - 1].t < t) tr.push({ t, p });
      for (const x of m.trechos) {
        p = soma(p, x.desloc);
        tt += x.dur;
        tr.push({ t: tt, p });
      }
    }
    if (m.tipo === 'ataque' && m.mira) {
      const origem = posEm(i, t);
      m.linha = { origem, dir: m.mira, t0: t };
      const dg = dadosGolpe(m);
      if (dg?.alcance) {
        // [SUPOSIÇÃO do prompt] Alvo mais perto que o alcance mínimo no início da execução não é atingido.
        const along = prod(sub(posEm(1 - i, t), origem), m.mira);
        m.alvoPerto = along < dg.alcance[0] - 1e-9;
        m.naArea = naAreaEstocada(m, t);
      }
    }
    if (m.tipo !== 'esperar') {
      anota(t, 'execucao', `${nome(i)} executa ${m.rotulo}`, { quem: idDe(i), visivelPara: [idDe(i)], dados: { movimento: m.id, tipo: m.tipo } });
    }
  }

  const terminarExecucao = (m: Movimento, t: Cs) => {
    const i = m.dono;
    registrarTrecho(m, 'execução', m.fimArmacao, t);
    m.fase = 'retomada';
    if (m.tipo === 'passos') {
      const p = posEm(i, t);
      if (m.quebraAngulo) apontar(i, t, unitario(sub(posEm(1 - i, t), p)));
      anota(t, 'fimExecucao', `${nome(i)} termina ${m.rotulo}. Está em ${fmtPos(p)}`, { quem: idDe(i), visivelPara: [idDe(i)], pos: p, dados: { movimento: m.id } });
    } else if (m.tipo === 'virar' && m.graus !== undefined) {
      apontar(i, t, girar(est[i].direcao, m.graus));
    } else if (m.tipo === 'troca') {
      est[i].arma = null;
    } else if (m.tipo === 'ataque') {
      if (m.contato) encerrarContato(m, t, 'fim da execução');
      if (!m.resultado) {
        m.resultado = 'errou';
        anota(t, 'errou', `Fim da execução de ${m.rotulo} de ${nome(i)}. Errou`, { quem: idDe(i), dados: { movimento: m.id } });
        est[i].motivos.push({ tipo: 'resultado', movimento: m.id, resultado: 'errou' });
      }
    } else if (m.tipo === 'esperar') {
      est[i].motivos.push({ tipo: 'acordou' });
    }
  };

  const terminarRetomada = (m: Movimento, t: Cs) => {
    const i = m.dono;
    registrarTrecho(m, m.fase === 'cancelando' ? 'desarmando' : 'retomada', m.fimExecucao, t);
    m.fase = 'fim';
    if (m.tipo === 'troca' && m.armaNova) {
      est[i].arma = m.armaNova;
      anota(t, 'fimExecucao', `${nome(i)} está com ${nomeArma(i, m.armaNova).toLowerCase()} na mão`, { quem: idDe(i), visivelPara: [idDe(i)] });
    }
    if (m.partes.length === 0) return;
    const ainda = partesOcupadas(i);
    const livres = m.partes.filter((p) => !ainda.has(p));
    if (livres.length === 0) return;
    est[i].motivos.push({ tipo: 'parteLivre', partes: livres });
    if (ainda.size > 0) {
      anota(t, 'partesLivres', `${nome(i)}: ${livres.map((p) => NOME_PARTE[p]).join(' e ')} livres`, { quem: idDe(i), visivelPara: [idDe(i)] });
    }
  };

  const avancarFases = (t: Cs): boolean => {
    let mudou = false;
    for (let volta = 0; volta < 10; volta++) {
      let nesta = false;
      for (const m of [...movs]) {
        if (m.fase === 'armacao' && m.fimArmacao <= t) {
          if (m.tipo === 'defesa') {
            m.fase = 'armada';
            registrarTrecho(m, 'armação', m.inicio, t);
            anota(t, 'defesaPronta', `${nome(m.dono)}: ${m.rotulo} pronta`, { quem: idDe(m.dono), visivelPara: [idDe(m.dono)] });
            defesaFicouPronta(m, t);
          } else if (m.segurar) {
            m.fase = 'segurando';
            anota(t, 'segurando', `${nome(m.dono)} segura a armação de ${m.rotulo}`, { quem: idDe(m.dono), visivelPara: [idDe(m.dono)] });
            est[m.dono].motivos.push({ tipo: 'parteLivre', partes: [] });
          } else iniciarExecucao(m, t);
          nesta = true;
        } else if (m.fase === 'execucao' && m.fimExecucao <= t) {
          terminarExecucao(m, t);
          nesta = true;
        } else if ((m.fase === 'retomada' || m.fase === 'cancelando') && m.fimRetomada <= t) {
          terminarRetomada(m, t);
          nesta = true;
        }
      }
      if (!nesta) break;
      mudou = true;
    }
    return mudou;
  };

  // ---------------------------------------------------------------------------
  // Golpes: área, contato, defesa, ferimento
  // ---------------------------------------------------------------------------
  const dadosGolpe = (m: Movimento) => armaDe(m.dono, m.arma)?.golpes[m.golpe ?? 'estocada'];

  // Ponta da estocada, ao longo da linha fixada no início da execução.
  const pontaEm = (m: Movimento, t: number) => {
    const dg = dadosGolpe(m);
    if (!dg?.alcance || !m.linha) return 0;
    const v = (dg.alcance[1] - dg.alcance[0]) / m.tempos.execucao;
    return dg.alcance[0] + v * (t - m.linha.t0) + prod(sub(posEm(m.dono, t), m.linha.origem), m.linha.dir);
  };
  const pontaFinal = (m: Movimento) => pontaEm(m, m.fimExecucao);
  const relAlvo = (m: Movimento, t: number) => {
    const L = m.linha!;
    const r = sub(posEm(1 - m.dono, t), L.origem);
    return { along: prod(r, L.dir), lat: cruz(L.dir, r) };
  };

  function naAreaEstocada(m: Movimento, t: number) {
    const { along, lat } = relAlvo(m, t);
    return Math.abs(lat) < config.distanciaDaLinha && along >= pontaEm(m, t) - 1e-9 && along <= pontaFinal(m) + 1e-9;
  }

  // Linha certa: mesmo golpe, mesmo lado (corte, versão complexa) e o atacante na linha em que a defesa foi armada.
  const linhaCerta = (d: Movimento, m: Movimento) => {
    if (!d.defesa || !m.linha) return false;
    if (d.defesa.golpe !== m.golpe) return false;
    if (m.golpe === 'corte' && config.escolhas.ladoCorte === 'complexa' && d.defesa.lado !== m.lado) return false;
    return Math.abs(cruz(d.defesa.mira, sub(m.linha.origem, d.defesa.origem))) < config.distanciaDaLinha;
  };

  const saindoPelaLateral = (alvo: number, dir: Vetor, t: Cs) =>
    ativos(alvo).some((p) => {
      if (p.tipo !== 'passos' || p.fase !== 'execucao' || !p.trechos) return false;
      let tt = p.fimArmacao;
      for (const x of p.trechos) {
        if (t <= tt + x.dur) return Math.abs(cruz(dir, unitario(x.desloc))) > 0.1;
        tt += x.dur;
      }
      return false;
    });

  const comecarContato = (m: Movimento, t: Cs, total: Cs, fimPrevisto: Cs) => {
    const alvo = 1 - m.dono;
    const d = defesaDe(alvo);
    const percebeu = m.percepcao !== undefined && (percepcoes.find((p) => p.id === m.percepcao)?.tPercebe ?? Infinity) <= t;
    // Pronta no mesmo cs do impacto conta como pronta.
    const pronta = d && (d.fase === 'armada' || (d.fase === 'armacao' && d.fimArmacao <= t));
    if (d && pronta && linhaCerta(d, m) && percebeu) {
      m.resultado = 'defendido';
      anota(t, 'defendido', `${nome(alvo)} defende ${m.rotulo}`, { quem: idDe(alvo), dados: { movimento: m.id } });
      est[m.dono].motivos.push({ tipo: 'resultado', movimento: m.id, resultado: 'defendido' });
      est[alvo].motivos.push({ tipo: 'defendeu' });
      return;
    }
    m.contato = { inicio: t, total, lateral: saindoPelaLateral(alvo, m.linha!.dir, t), fimPrevisto };
    anota(t, 'contato', `${m.golpe === 'corte' ? 'A lâmina' : 'A ponta'} de ${nome(m.dono)} chega em ${nome(alvo)}`, { quem: idDe(m.dono), dados: { movimento: m.id } });
  };

  function encerrarContato(m: Movimento, t: Cs, porque: string) {
    const c = m.contato;
    if (!c) return;
    m.contato = undefined;
    const alvo = 1 - m.dono;
    const contato = t - c.inicio;
    const g = gravidade(contato, c.total);
    if (g === 'raspao') {
      m.resultado = 'raspao';
      anota(t, 'raspao', `Raspão em ${nome(alvo)} (${porque}, contato 0)`, { quem: idDe(alvo), dados: { movimento: m.id, contato } });
      est[m.dono].motivos.push({ tipo: 'resultado', movimento: m.id, resultado: 'raspao' });
      return;
    }
    // Saindo pela lateral: braço, sem rolar o d10.
    const d10 = c.lateral ? undefined : dado.d10();
    const local: Local = d10 === undefined ? 'braco' : localDoDado(d10, est[alvo].ficha.corpo.locais);
    const nivel = g as Nivel;
    est[alvo].ferimentos.push({ local, nivel, t });
    const efetivo = nivelDoLocal(est[alvo].ferimentos, local, config);
    const vital = ehVital(local, efetivo);
    if (vital) est[alvo].fora = true;
    m.resultado = 'acertou';
    anota(
      t,
      'ferimento',
      `Fim do contato (${porque}): ${contato}cs de ${c.total}. Ferimento ${nivel} em ${nome(alvo)}, ${local}${d10 !== undefined ? ` (d10 = ${d10})` : ' (saía pela lateral)'}${vital ? '. Vital, fora de combate' : ''}`,
      { quem: idDe(alvo), dados: { movimento: m.id, contato, gravidade: nivel, local, nivelEfetivo: efetivo, vital } },
    );
    est[m.dono].motivos.push({ tipo: 'resultado', movimento: m.id, resultado: 'acertou' });
    est[alvo].motivos.push({ tipo: 'atingido', local, gravidade: g });
  }

  // Defesa tardia: não anula, só encerra o contato.
  function defesaFicouPronta(d: Movimento, t: Cs) {
    for (const m of movs) {
      if (m.tipo === 'ataque' && m.dono !== d.dono && m.contato && linhaCerta(d, m)) encerrarContato(m, t, 'defesa tardia');
    }
  }

  // Próximo acontecimento geométrico em [t, ate]. Devolve o instante já arredondado.
  type Geo = { t: Cs; aplicar: () => void };
  const proximoGeometrico = (t: Cs, ate: Cs): Geo | null => {
    let melhor: Geo | null = null;
    const propor = (exato: number, aplicar: () => void) => {
      const tr = Math.max(t, arred(exato));
      if (tr > ate) return;
      if (!melhor || tr < melhor.t) melhor = { t: tr, aplicar };
    };
    for (const m of movs) {
      if (m.tipo !== 'ataque' || m.fase !== 'execucao' || !m.linha || m.resultado) continue;
      const fimSeg = Math.min(ate, m.fimExecucao);
      if (fimSeg < t) continue;
      const dg = dadosGolpe(m);
      if (!dg) continue;
      if (dg.golpe === 'estocada' && dg.alcance) {
        const retaDe = (f: (x: number) => number): Reta => retaEntre(t, f(t), fimSeg, f(fimSeg));
        const ponta = retaDe((x) => pontaEm(m, x));
        const along = retaDe((x) => relAlvo(m, x).along);
        const lat = retaDe((x) => relAlvo(m, x).lat);
        const dif = { a: ponta.a - along.a, b: ponta.b - along.b }; // ponta - alvo
        const linha = config.distanciaDaLinha;
        const latMais = { a: lat.a + linha, b: lat.b };
        const latMenos = { a: lat.a - linha, b: lat.b };
        if (m.contato) {
          // Sai da área: alvo à frente da ponta de novo ou a 0,5 da linha.
          const fins = [
            primeiroInstante([[dif, '<']], t, fimSeg),
            primeiroInstante([[latMenos, '>=']], t, fimSeg),
            primeiroInstante([[latMais, '<=']], t, fimSeg),
          ].filter((x): x is number => x !== null);
          if (fins.length) propor(Math.min(...fins), () => encerrarContato(m, Math.max(t, arred(Math.min(...fins))), 'saiu da área'));
          continue;
        }
        if (!m.alvoPerto) {
          // Ponta alcança o alvo: ponta ≥ alvo, ainda dentro do corpo, a menos de 0,5 da linha.
          const conds: [Reta, Rel][] = [
            [dif, '>='],
            [{ a: dif.a - est[1 - m.dono].ficha.corpo.espessura, b: dif.b }, '<='],
            [latMais, '>'],
            [latMenos, '<'],
          ];
          const te = primeiroInstante(conds, t, fimSeg);
          if (te !== null) {
            const dgp = dg;
            // Perfuração = espessura do alvo × execução por quadrado, arredondada no fim.
            const perfuracao = Math.max(1, arred(est[1 - m.dono].ficha.corpo.espessura * (dgp.porQuadrado ?? 1)));
            propor(te, () => comecarContato(m, Math.max(t, arred(te)), perfuracao, m.fimExecucao));
          }
        }
        // Entra ou sai da área (só para o registro).
        const finalR = pontaFinal(m);
        const fora = m.naArea
          ? [
              primeiroInstante([[{ a: along.a - finalR, b: along.b }, '>']], t, fimSeg),
              primeiroInstante([[dif, '>']], t, fimSeg),
              primeiroInstante([[latMenos, '>=']], t, fimSeg),
              primeiroInstante([[latMais, '<=']], t, fimSeg),
            ].filter((x): x is number => x !== null)
          : [];
        const entra = !m.naArea
          ? primeiroInstante(
              [
                [{ a: finalR - along.a, b: -along.b }, '>='],
                [{ a: -dif.a, b: -dif.b }, '>='],
                [latMais, '>'],
                [latMenos, '<'],
              ],
              t,
              fimSeg,
            )
          : null;
        const quando = m.naArea ? (fora.length ? Math.min(...fora) : null) : entra;
        if (quando !== null) {
          // Só conta se o estado ainda mudou no fim do cs em que é anotado (entrar e sair no mesmo cs não conta).
          const depois = Math.min(arred(quando) + 0.5 - 1e-6, fimSeg);
          if (naAreaEstocada(m, depois) !== m.naArea) {
            propor(quando, () => {
              const tq = Math.max(t, arred(quando));
              m.naArea = !m.naArea;
              const alvo = 1 - m.dono;
              anota(tq, m.naArea ? 'entraArea' : 'saiArea', `${nome(alvo)} ${m.naArea ? 'entra na' : 'sai da'} área de ${m.rotulo}`, {
                quem: idDe(alvo),
                pos: posEm(alvo, tq),
                dados: { movimento: m.id },
              });
            });
          }
        }
      } else if (dg.golpe === 'corte' && dg.area) {
        // Corte: confere cs a cs, a lâmina tem tempos inteiros.
        const area = dg.area;
        for (let tt = t; tt <= fimSeg; tt++) {
          const rel = sub(posEm(1 - m.dono, tt), posEm(m.dono, tt));
          const caixa: CaixaCorte | null = caixaDoCorte(prod(rel, m.linha.dir), prod(rel, direitaDe(m.linha.dir)), area, m.lado ?? 'direita');
          const p = tt - m.linha.t0;
          if (m.contato) {
            if (tt >= m.contato.fimPrevisto) {
              propor(tt, () => encerrarContato(m, tt, 'a lâmina atravessou'));
              break;
            }
            if (!caixa) {
              propor(tt, () => encerrarContato(m, tt, 'saiu da área'));
              break;
            }
          } else if (caixa && caixa.t <= p && p < caixa.t + caixa.travessia) {
            const fimPrevisto = Math.min(m.linha.t0 + caixa.t + caixa.travessia, m.fimExecucao);
            const c = caixa;
            propor(tt, () => comecarContato(m, tt, c.travessia, fimPrevisto));
            break;
          }
        }
      }
    }
    return melhor;
  };

  // ---------------------------------------------------------------------------
  // Controladores
  // ---------------------------------------------------------------------------
  const visao = (i: number, t: Cs): Visao => {
    const e = est[i];
    const pos = posEm(i, t);
    const ocupadas = partesOcupadas(i);
    const inimigoPos = posConhecida(i, t);
    return {
      t,
      motivos: e.motivos,
      eu: {
        id: e.ficha.id,
        pos,
        direcao: e.direcao,
        arma: e.arma,
        partesLivres: PARTES.filter((p) => !ocupadas.has(p)),
        movimentos: ativos(i).map((m) => ({
          id: m.id,
          tipo: m.tipo,
          rotulo: m.rotulo,
          fase: m.fase,
          fimFase: fimDaFase(m),
          partes: m.partes,
          golpe: m.golpe ?? m.defesa?.golpe,
        })),
        fila: [...e.fila],
        ferimentos: e.ferimentos.map((f) => ({ local: f.local, nivel: f.nivel })),
      },
      inimigo: {
        id: idDe(1 - i),
        nome: nome(1 - i),
        pos: inimigoPos,
        arma: e.armaInimigoConhecida,
        distancia: distancia(pos, inimigoPos),
        percepcoes: percepcoes
          .filter((p) => p.observador === i && p.percebido)
          .map((p) => ({
            id: p.id,
            inicio: p.inicio,
            percebidoEm: p.tPercebe,
            categorias: [...new Set(p.itens.map(categoriaDe))],
            vistoEm: p.visto ? p.tVe : undefined,
            detalhes: p.visto ? p.itens : undefined,
          })),
      },
    };
  };

  const chamarControladores = (t: Cs) => {
    for (const e of est) {
      if (e.fora || e.motivos.length === 0) continue;
      const nova = e.controlador.decidir(visao(e.i, t));
      e.motivos = [];
      if (nova) e.fila = [...nova];
    }
    for (const e of est) iniciarFila(e.i, t);
  };

  // ---------------------------------------------------------------------------
  // Trocas (reset e saldo, só apresentação)
  // ---------------------------------------------------------------------------
  const livreEm = (i: number): number => {
    let fimT = 0;
    for (const m of ativos(i)) if (m.partes.length > 0) fimT = Math.max(fimT, m.fimRetomada);
    return fimT;
  };

  const conferirTrocas = (t: Cs) => {
    for (const e of est) {
      const livre = ativos(e.i).every((m) => m.partes.length === 0);
      if (livre && !e.livreAntes && !e.fora) {
        anota(t, 'livre', `${e.ficha.nome} livre`, { quem: e.ficha.id });
        const saldo: Record<string, number> = {};
        for (const o of est) saldo[o.ficha.id] = o.i === e.i ? 0 : Math.max(0, livreEm(o.i) - t);
        const numero = reg.trocas.length;
        reg.trocas.push({ numero, inicio: t, saldo });
        anota(
          t,
          'troca',
          `Nova troca. Saldo: ${est.map((o) => `${o.ficha.nome} ${saldo[o.ficha.id] === Infinity ? 'segurando' : `${saldo[o.ficha.id]}cs`}`).join(', ')}`,
          { dados: { saldo } },
        );
      }
      e.livreAntes = livre;
    }
  };

  // ---------------------------------------------------------------------------
  // Laço principal
  // ---------------------------------------------------------------------------
  // Começa com a defesa armada, se pedido.
  lutadores.forEach((l, i) => {
    if (!l.defesaArmada) return;
    const e = est[i];
    const pos = posEm(i, 0);
    const arma = armaDe(i, e.arma);
    if (!arma) return;
    const m = agendar({
      dono: i,
      tipo: 'defesa',
      rotulo: `defesa contra ${l.defesaArmada.golpe} com ${arma.nome.toLowerCase()}`,
      partes: ['bracos'],
      fase: 'armada',
      inicio: 0,
      tempos: { armacao: 0, execucao: 0, retomada: arma.defesa.normal.retomada },
      defesa: { golpe: l.defesaArmada.golpe, lado: l.defesaArmada.lado, mira: unitario(sub(posEm(1 - i, 0), pos)), origem: pos },
    });
    m.fimExecucao = Infinity;
    m.fimRetomada = Infinity;
  });

  const processar = (t: Cs) => {
    for (let volta = 0; volta < 50; volta++) {
      avancarFases(t);
      percepcoesEm(t);
      lembretesEm(t);
      const algum = est.some((e) => e.motivos.length > 0 && !e.fora);
      if (algum) chamarControladores(t);
      else for (const e of est) iniciarFila(e.i, t);
      const mudou = avancarFases(t);
      if (!mudou && !est.some((e) => e.motivos.length > 0 && !e.fora)) break;
    }
    conferirTrocas(t);
  };

  const proximoAgendado = (t: Cs): Cs => {
    let prox = Infinity;
    for (const m of movs) {
      if (m.fase === 'fim') continue;
      const f = fimDaFase(m);
      if (f > t) prox = Math.min(prox, f);
    }
    for (const p of percepcoes) {
      if (!p.percebido && p.tPercebe > t) prox = Math.min(prox, p.tPercebe);
      if (!p.visto && p.tVe > t) prox = Math.min(prox, p.tVe);
    }
    for (const e of est) for (const k of e.traj) if (k.t > t) prox = Math.min(prox, k.t);
    for (const e of est) for (const l of e.lembretes) if (l.em > t) prox = Math.min(prox, l.em);
    return prox;
  };

  const saida = (tFim: Cs) => ({
    lutadores: est.map((e) => ({
      id: e.ficha.id,
      nome: e.ficha.nome,
      ficha: e.ficha,
      pos: posEm(e.i, tFim),
      arma: e.arma,
      ferimentos: e.ferimentos,
      trajeto: e.traj,
      direcoes: e.direcoes,
    })),
    movimentos: movs.map(
      (m): MovimentoResumo => ({
        id: m.id,
        quem: idDe(m.dono),
        tipo: m.tipo,
        rotulo: m.rotulo,
        partes: m.partes,
        inicio: m.inicio,
        fimArmacao: m.fimArmacao,
        inicioExecucao: m.inicioExecucao,
        fimExecucao: m.fimExecucao,
        fimRetomada: m.fimRetomada,
        cancelouEm: m.cancelouEm,
        desfezEm: m.desfezEm,
        arma: m.arma,
        armaNova: m.armaNova,
        golpe: m.golpe,
        lado: m.lado,
        mira: m.mira,
        linha: m.linha,
        defesa: m.defesa ? { golpe: m.defesa.golpe, lado: m.defesa.lado } : undefined,
        resultado: m.resultado,
        percepcao: m.percepcao,
      }),
    ),
    percepcoes: percepcoes.map(
      (p): PercepcaoResumo => ({ id: p.id, observador: idDe(p.observador), inicio: p.inicio, tPercebe: p.tPercebe, tVe: p.tVe, d10: p.d10, itens: p.itens }),
    ),
  });

  let t = 0;
  try {
    processar(t);
    let mesmasVoltas = 0;
    while (!fim) {
      if (est.some((e) => e.fora)) {
        fim = { t, motivo: 'fora de combate', foraDeCombate: est.filter((e) => e.fora).map((e) => e.ficha.id) };
        break;
      }
      const prox = proximoAgendado(t);
      const geo = proximoGeometrico(t, prox === Infinity ? t : prox);
      if (geo && geo.t <= prox) {
        mesmasVoltas = geo.t === t ? mesmasVoltas + 1 : 0;
        if (mesmasVoltas > 100) {
          const ultimas = reg.entradas.slice(-12).map((e) => `${e.t} | ${e.texto}`);
          throw new Error(`motor preso no cs ${t}\n${ultimas.join('\n')}`);
        }
        t = geo.t;
        geo.aplicar();
        processar(t);
        continue;
      }
      if (prox === Infinity) {
        fim = { t, motivo: 'parado', foraDeCombate: [] };
        break;
      }
      if (prox > config.limiteCs) {
        fim = { t, motivo: 'limite', foraDeCombate: [] };
        break;
      }
      t = prox;
      mesmasVoltas = 0;
      processar(t);
    }
  } catch (erro) {
    if (!(erro instanceof PausaDecisao)) throw erro;
    return {
      registro: reg,
      fim: null,
      pausa: { quem: erro.quem, chamada: erro.chamada, visao: erro.visao, sugestao: erro.sugestao, t },
      ...saida(t),
    };
  }

  const final: FimDuelo = fim ?? { t, motivo: 'parado', foraDeCombate: [] };
  anota(final.t, 'fim', final.motivo === 'fora de combate' ? `Fim: ${final.foraDeCombate.map((id) => est.find((e) => e.ficha.id === id)?.ficha.nome).join(' e ')} fora de combate` : `Fim (${final.motivo})`);

  return { registro: reg, fim: final, ...saida(final.t) };
}
