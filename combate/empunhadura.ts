// Onde a arma está em cada instante e onde cada golpe pegou. Só para desenhar: não muda nada no motor.
//
// O que vem do motor: a ponta da estocada na execução (a mesma conta da área), a ordem do corte
// (do lado escolhido para o outro, como as caixas), as fases, a arma na mão e o resultado.
// O que é só desenho (não é regra): altura da mão, a mão à frente do corpo na guarda, o comprimento
// da arma e o ângulo da armação. Medidas em quadrados (1 = 50 cm).

import { direitaDe, escala, prod, soma, sub, unitario } from './espaco.ts';
import type { MovimentoResumo, ResultadoDuelo } from './motor.ts';
import type { CaixaCorte, Cs, FichaArma, Local, Nivel, Vetor } from './tipos.ts';

/** Ponto no espaço: x e y do chão do motor, h = altura. Tudo em quadrados. */
export interface Ponto3 {
  x: number;
  y: number;
  h: number;
}

export type ParteCorpo = 'cabeca' | 'tronco' | 'bracoDir' | 'bracoEsq' | 'pernaDir' | 'pernaEsq';

export interface ArmaNaMao {
  id: string;
  nome: string;
  maos: 1 | 2;
  cabo: Ponto3;
  ponta: Ponto3;
  /** Quanto o tronco gira para a direita de quem segura (radianos). Só no corte. */
  giro: number;
  /** A lâmina ou a ponta está dentro do alvo agora. */
  tocando: boolean;
}

export interface GolpeQuePegou {
  alvo: string;
  t: Cs;
  tipo: 'raspao' | 'defendido' | Nivel;
  local?: Local;
  parte?: ParteCorpo;
  ponto: Ponto3;
}

// Só desenho.
const ALTURA_MAO = 2.1; // 1,05 m
const ALTURA_PONTA_GUARDA = 2.5;
const MAO_GUARDA = 0.6; // 30 cm à frente do centro
const MAO_CORTE_MIN = 0.6;
const ARMA_MIN = 0.6;
const MEIA_VOLTA = Math.PI / 2;

const lerp = (a: number, b: number, f: number) => a + (b - a) * Math.min(1, Math.max(0, f));
const progresso = (t: number, de: number, ate: number) => (ate > de ? (t - de) / (ate - de) : 1);

/** Raio do corte: até onde a área chega. */
const raioDoCorte = (area: CaixaCorte[]) => Math.max(...area.map((c) => Math.max(c.frente[1], Math.abs(c.lado[0]), Math.abs(c.lado[1]))));

/**
 * Comprimento desenhado (quadrados). Estocada: na armação a mão fica no centro do corpo e a ponta
 * no alcance mínimo, onde o motor começa a execução. Sem estocada: o corte com a mão a 1 quadrado.
 */
export const comprimentoDaArma = (fa: FichaArma): number => {
  const e = fa.golpes.estocada;
  if (e?.alcance) return Math.max(e.alcance[0], ARMA_MIN);
  const c = fa.golpes.corte;
  if (c?.area?.length) return Math.max(raioDoCorte(c.area) - 1, ARMA_MIN);
  return 1;
};

type Lutador = ResultadoDuelo['lutadores'][number];

const posEm = (l: Lutador, t: number): Vetor => {
  const tr = l.trajeto;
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

const direcaoEm = (l: Lutador, t: Cs): Vetor => {
  let d = l.direcoes[0].d;
  for (const x of l.direcoes) if (x.t <= t) d = x.d;
  return d;
};

/** Arma na mão no instante t. null durante a troca. */
export const armaNaMaoEm = (res: ResultadoDuelo, l: Lutador, t: Cs): FichaArma | null => {
  let id = l.ficha.armaInicial;
  for (const m of res.movimentos) {
    if (m.quem !== l.id || m.tipo !== 'troca') continue;
    if (m.inicio <= t && t < m.fimRetomada) return null;
    if (m.fimRetomada <= t && m.armaNova) id = m.armaNova;
  }
  return id ? l.ficha.armas[id] ?? null : null;
};

const ponto = (v: Vetor, h: number): Ponto3 => ({ x: v.x, y: v.y, h });
const naReta = (centro: Vetor, dir: Vetor, mao: number, L: number, hPonta = ALTURA_MAO) => ({
  cabo: ponto(soma(centro, escala(dir, mao)), ALTURA_MAO),
  ponta: ponto(soma(centro, escala(dir, mao + L)), hPonta),
});
const misturar = (a: { cabo: Ponto3; ponta: Ponto3 }, b: { cabo: Ponto3; ponta: Ponto3 }, f: number) => {
  const m = (p: Ponto3, q: Ponto3): Ponto3 => ({ x: lerp(p.x, q.x, f), y: lerp(p.y, q.y, f), h: lerp(p.h, q.h, f) });
  return { cabo: m(a.cabo, b.cabo), ponta: m(a.ponta, b.ponta) };
};

/** Ponta da estocada na execução: a mesma conta do motor e da área. */
const pontaDaEstocada = (l: Lutador, m: MovimentoResumo, alcance: [number, number], t: Cs): Vetor => {
  const { origem, dir, t0 } = m.linha!;
  const v = (alcance[1] - alcance[0]) / (m.fimExecucao - m.inicioExecucao!);
  const andou = prod(sub(posEm(l, t), origem), dir);
  return soma(origem, escala(dir, alcance[0] + v * (t - t0) + andou));
};

/** Ataque, defesa ou troca deste lutador em andamento no instante t. */
const movimentoEm = (res: ResultadoDuelo, id: string, t: Cs) =>
  res.movimentos.find((m) => m.quem === id && (m.tipo === 'ataque' || m.tipo === 'defesa') && m.inicio <= t && t < m.fimRetomada);

/**
 * Cabo e ponta da arma no instante t.
 * `soGuarda`: sem armação nem golpe (o jogador não vê a fase do outro).
 */
export const empunhaduraEm = (res: ResultadoDuelo, l: Lutador, t: Cs, soGuarda = false, pos?: Vetor, dirVista?: Vetor): Omit<ArmaNaMao, 'tocando'> | null => {
  const fa = armaNaMaoEm(res, l, t);
  if (!fa) return null;
  const centro = pos ?? posEm(l, t);
  const direcao = dirVista ?? direcaoEm(l, t);
  const L = comprimentoDaArma(fa);
  const base = { id: fa.id, nome: fa.nome, maos: fa.maos ?? 1, giro: 0 };
  const guarda = naReta(centro, direcao, MAO_GUARDA, L, ALTURA_PONTA_GUARDA);
  const m = soGuarda ? undefined : movimentoEm(res, l.id, t);
  if (!m) return { ...base, ...guarda };

  if (m.tipo === 'defesa') {
    // Arma atravessada na frente do corpo, ponta para cima e para a esquerda.
    const esq = escala(direitaDe(direcao), -1);
    const cabo = ponto(soma(centro, escala(direcao, MAO_GUARDA)), ALTURA_MAO);
    const defesa = { cabo, ponta: ponto(soma(cabo, escala(esq, 0.5 * L)), ALTURA_MAO + 0.866 * L) };
    const f =
      m.desfezEm !== undefined && t >= m.desfezEm ? 1 - progresso(t, m.desfezEm, m.fimRetomada) : progresso(t, m.inicio, m.fimArmacao);
    return { ...base, ...misturar(guarda, defesa, f) };
  }

  const dg = m.golpe ? fa.golpes[m.golpe] : undefined;
  if (!dg) return { ...base, ...guarda };
  const ie = m.inicioExecucao ?? Infinity;
  const cancelou = m.cancelouEm !== undefined && t >= m.cancelouEm;
  const executando = !cancelou && t >= ie && t < m.fimExecucao && m.linha;
  const naRetomada = !cancelou && t >= m.fimExecucao && m.inicioExecucao !== undefined;
  const fArmar = progresso(t, m.inicio, m.fimArmacao);

  if (dg.golpe === 'estocada' && dg.alcance) {
    const [a0, a1] = dg.alcance;
    const dir = executando ? m.linha!.dir : m.mira ?? direcao;
    const armada = naReta(centro, dir, a0 - L, L);
    if (executando) {
      const p = pontaDaEstocada(l, m, dg.alcance, t);
      return { ...base, cabo: ponto(sub(p, escala(dir, L)), ALTURA_MAO), ponta: ponto(p, ALTURA_MAO) };
    }
    if (naRetomada) return { ...base, ...misturar(naReta(centro, dir, a1 - L, L), guarda, progresso(t, m.fimExecucao, m.fimRetomada)) };
    if (cancelou) return { ...base, ...misturar(armada, guarda, progresso(t, m.cancelouEm!, m.fimRetomada)) };
    return { ...base, ...misturar(guarda, armada, fArmar) };
  }

  if (dg.golpe === 'corte' && dg.area?.length) {
    const dir = executando ? m.linha!.dir : m.mira ?? direcao;
    const sinal = (m.lado ?? 'direita') === 'direita' ? 1 : -1;
    const lado = escala(direitaDe(dir), sinal);
    const maoCorte = Math.max(raioDoCorte(dg.area) - L, MAO_CORTE_MIN);
    // Ângulo para o lado escolhido: +90° armado, 0 na frente, -90° do outro lado.
    const arco = (ang: number, mao: number, hPonta = ALTURA_MAO) => {
      const v = unitario(soma(escala(dir, Math.cos(ang)), escala(lado, Math.sin(ang))));
      return {
        giro: sinal * ang,
        cabo: ponto(soma(centro, escala(v, mao)), ALTURA_MAO),
        ponta: ponto(soma(centro, escala(v, mao + L)), hPonta),
      };
    };
    let ang: number;
    let mao: number;
    let hPonta = ALTURA_MAO;
    if (executando) {
      ang = lerp(MEIA_VOLTA, -MEIA_VOLTA, progresso(t, m.linha!.t0, m.fimExecucao));
      mao = maoCorte;
    } else if (naRetomada) {
      const f = progresso(t, m.fimExecucao, m.fimRetomada);
      ang = lerp(-MEIA_VOLTA, 0, f);
      mao = lerp(maoCorte, MAO_GUARDA, f);
    } else if (cancelou) {
      const f = progresso(t, m.cancelouEm!, m.fimRetomada);
      ang = lerp(MEIA_VOLTA, 0, f);
      mao = lerp(maoCorte, MAO_GUARDA, f);
    } else {
      // Armação: a lâmina vai para o lado escolhido e sobe.
      ang = lerp(0, MEIA_VOLTA, fArmar);
      mao = lerp(MAO_GUARDA, maoCorte, fArmar);
      hPonta = lerp(ALTURA_PONTA_GUARDA, ALTURA_MAO + 0.6, fArmar);
    }
    return { ...base, ...arco(ang, mao, hPonta) };
  }
  return { ...base, ...guarda };
};

// ---------------------------------------------------------------------------
// Onde pegou
// ---------------------------------------------------------------------------

/** Contato aberto: do "chega em" até o resultado. Por id do movimento. */
export const contatosDoRegistro = (res: ResultadoDuelo) => {
  const mapa = new Map<number, { de: Cs; ate: Cs }>();
  for (const e of res.registro.entradas) {
    const id = e.dados?.movimento as number | undefined;
    if (id === undefined) continue;
    if (e.evento === 'contato') mapa.set(id, { de: e.t, ate: Infinity });
    else if ((e.evento === 'ferimento' || e.evento === 'raspao' || e.evento === 'defendido') && mapa.has(id)) mapa.get(id)!.ate = e.t;
  }
  return mapa;
};

/** Parte do boneco: braço e perna do lado de onde veio o golpe. */
export const parteDoLocal = (local: Local, lado: 'Dir' | 'Esq'): ParteCorpo =>
  local === 'braco' ? `braco${lado}` : local === 'perna' ? `perna${lado}` : local;

/** Ponto da parte no corpo de quem está em `centro`, olhando para `dir`. */
export const pontoDaParte = (parte: ParteCorpo, centro: Vetor, dir: Vetor): Ponto3 => {
  const direita = direitaDe(dir);
  const em = (frente: number, lado: number, h: number) => ponto(soma(centro, soma(escala(dir, frente), escala(direita, lado))), h);
  switch (parte) {
    case 'cabeca':
      return em(0.2, 0, 3.2);
    case 'tronco':
      return em(0.3, 0, 2.5);
    case 'bracoDir':
      return em(0.3, 0.4, 2.4);
    case 'bracoEsq':
      return em(0.3, -0.4, 2.4);
    case 'pernaDir':
      return em(0.15, 0.18, 1);
    case 'pernaEsq':
      return em(0.15, -0.18, 1);
  }
};

/** Todos os golpes que pegaram (ferimento, raspão, defendido), com o ponto. `visivel` filtra pelo jogador. */
export const golpesQuePegaram = (res: ResultadoDuelo, visivel: (e: ResultadoDuelo['registro']['entradas'][number]) => boolean): GolpeQuePegou[] => {
  const lista: GolpeQuePegou[] = [];
  for (const e of res.registro.entradas) {
    if (e.evento !== 'ferimento' && e.evento !== 'raspao' && e.evento !== 'defendido') continue;
    if (!visivel(e)) continue;
    const alvo = res.lutadores.find((l) => l.id === e.quem);
    const m = res.movimentos.find((x) => x.id === e.dados?.movimento);
    const dono = m && res.lutadores.find((l) => l.id === m.quem);
    if (!alvo || !dono) continue;
    const centro = posEm(alvo, e.t);
    const dir = direcaoEm(alvo, e.t);
    if (e.evento === 'ferimento') {
      const local = e.dados?.local as Local;
      const lado = prod(sub(posEm(dono, e.t), centro), direitaDe(dir)) >= 0 ? 'Dir' : 'Esq';
      const parte = parteDoLocal(local, lado);
      lista.push({ alvo: alvo.id, t: e.t, tipo: e.dados?.gravidade as Nivel, local, parte, ponto: pontoDaParte(parte, centro, dir) });
    } else {
      const arma = empunhaduraEm(res, dono, e.t);
      lista.push({ alvo: alvo.id, t: e.t, tipo: e.evento, ponto: arma?.ponta ?? pontoDaParte('tronco', centro, dir) });
    }
  }
  return lista;
};
