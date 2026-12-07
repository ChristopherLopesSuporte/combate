// Controlador por roteiro: as 16 "Perguntas de Ações e Reações" respondidas num arquivo de dados.
// Só usa a Visao (o que o personagem percebeu e o próprio corpo) e as fichas, que os dois conhecem.

import { comConfig, type Config, type ConfigParcial } from '../config.ts';
import { direitaDe, distancia, dentroDaArena, escala, espacoAteParede, girar, norma, paredesDe, prod, soma, sub, unitario } from '../espaco.ts';
import type { Acao, Controlador, Cs, Detalhe, Ficha, Golpe, LadoCorte, PassoPedido, Vetor, Visao } from '../tipos.ts';

// ---------------------------------------------------------------------------
// O arquivo de dados
// ---------------------------------------------------------------------------

/** Direção relativa ao inimigo. "livre" = o lado com mais espaço até a parede. */
export type Lado = 'esquerda' | 'direita' | 'livre';

export type Item =
  | { passo: 'frente' | 'tras' | Lado; tamanho?: 'meio' | 'inteiro' }
  | { quebrarAngulo: Lado }
  | { aproximarAte: number }
  | { afastarAte: number }
  | { ataque: Golpe; lado?: LadoCorte }
  /** Usa o "jeito de atacar". */
  | { atacar: true }
  /** Arma o golpe, segura, espera e desfaz. */
  | { finta: Golpe; armarPor: Cs }
  /** "percebido": o golpe que viu, ou o palpite se ainda não viu. */
  | { defesa: Golpe | 'percebido' }
  | { desfazerDefesa: true }
  /** Desfaz o próprio ataque que ainda está armando. */
  | { cancelar: true }
  | { trocarArma: string }
  | { realinhar: true }
  | { esperar: Cs };

export interface Roteiro {
  /** 1. Quadrados que mantém do inimigo. */
  distancia: number;
  /** 2. */
  seAproximar: Item[];
  /** 3. */
  seAfastar: Item[];
  /** 4. Reage quando percebe (sem saber qual golpe) ou só quando vê. */
  seAtaque: { reagirEm: 'percebe' | 've'; acoes: Item[] };
  /** 5. Na hora em que a ficha dele diz que a armação acaba. */
  seAtaqueArmado: Item[];
  /** 6. Na hora em que a ficha dele diz que a execução acaba, ou quando defende. */
  seRetomada: Item[];
  /** 7. */
  muitoPerto: { distancia: number; acoes: Item[] };
  /** 8. Espaço livre atrás (quadrados) abaixo do qual reage. */
  paredeAtras: { espaco: number; acoes: Item[] };
  /** 9. Quantos ataques previsíveis antes de um variado. */
  jeitoDeAtacar: { previsiveis: number; previsivel: Item[]; variado: Item[] };
  /** 10. */
  seDefendido: Item[];
  /** 11. */
  seErrar: Item[];
  /** 12. Raspão conta como acerto. */
  seAcertar: Item[];
  /** 13. */
  seAcertado: Item[];
  /** 14. */
  seTrocarArma: Item[];
  /** 15. */
  seQuebrarAngulo: Item[];
  /** 16. Na distância e nada acontecendo: espera isso e ataca. */
  seNadaAcontecer: { esperar: Cs };
  /** Defesa às cegas, antes de ver qual golpe vem. */
  palpiteDefesa: Golpe;
}

// ---------------------------------------------------------------------------
// Conferir o arquivo (para quem edita à mão)
// ---------------------------------------------------------------------------

const LISTAS = [
  'seAproximar',
  'seAfastar',
  'seAtaqueArmado',
  'seRetomada',
  'seDefendido',
  'seErrar',
  'seAcertar',
  'seAcertado',
  'seTrocarArma',
  'seQuebrarAngulo',
] as const;
const GOLPES = ['estocada', 'corte'];
const LADOS = ['esquerda', 'direita', 'livre'];

const conferirItem = (x: unknown, onde: string, erros: string[], podeAtacar = true) => {
  const o = x as Record<string, unknown>;
  const num = (v: unknown) => typeof v === 'number' && Number.isFinite(v) && v >= 0;
  if (typeof o !== 'object' || o === null) return erros.push(`${onde}: não é um item`);
  const chaves = Object.keys(o);
  const k = chaves[0];
  const ok = (() => {
    switch (k) {
      case 'passo':
        return ['frente', 'tras', ...LADOS].includes(o.passo as string) && (o.tamanho === undefined || o.tamanho === 'meio' || o.tamanho === 'inteiro');
      case 'quebrarAngulo':
        return LADOS.includes(o.quebrarAngulo as string);
      case 'aproximarAte':
      case 'afastarAte':
      case 'esperar':
        return num(o[k]) && chaves.length === 1;
      case 'ataque':
        return GOLPES.includes(o.ataque as string) && (o.lado === undefined || o.lado === 'direita' || o.lado === 'esquerda');
      case 'atacar':
        return o.atacar === true && podeAtacar;
      case 'finta':
        return GOLPES.includes(o.finta as string) && num(o.armarPor);
      case 'defesa':
        return [...GOLPES, 'percebido'].includes(o.defesa as string);
      case 'desfazerDefesa':
      case 'cancelar':
      case 'realinhar':
        return o[k] === true;
      case 'trocarArma':
        return typeof o.trocarArma === 'string' && o.trocarArma.trim() !== '';
      default:
        return false;
    }
  })();
  if (!ok) erros.push(`${onde}: item inválido ${JSON.stringify(x)}`);
};

/** Confere um roteiro lido de JSON. Ignora as chaves que começam com "$" (comentários). */
export const lerRoteiro = (json: unknown, nome = 'roteiro'): Roteiro => {
  const r = json as Record<string, unknown>;
  const erros: string[] = [];
  const num = (v: unknown, onde: string) => {
    if (typeof v !== 'number' || !Number.isFinite(v) || v < 0) erros.push(`${onde}: precisa ser um número`);
  };
  const lista = (v: unknown, onde: string, podeAtacar = true) => {
    if (!Array.isArray(v)) return erros.push(`${onde}: precisa ser uma lista`);
    v.forEach((x, k) => conferirItem(x, `${onde}[${k}]`, erros, podeAtacar));
  };
  const obj = (v: unknown, onde: string) => {
    if (typeof v !== 'object' || v === null) {
      erros.push(`${onde}: falta`);
      return {} as Record<string, unknown>;
    }
    return v as Record<string, unknown>;
  };
  num(r.distancia, 'distancia');
  for (const k of LISTAS) lista(r[k], k);
  const ataque = obj(r.seAtaque, 'seAtaque');
  if (ataque.reagirEm !== 'percebe' && ataque.reagirEm !== 've') erros.push('seAtaque.reagirEm: "percebe" ou "ve"');
  lista(ataque.acoes, 'seAtaque.acoes');
  const perto = obj(r.muitoPerto, 'muitoPerto');
  num(perto.distancia, 'muitoPerto.distancia');
  lista(perto.acoes, 'muitoPerto.acoes');
  const parede = obj(r.paredeAtras, 'paredeAtras');
  num(parede.espaco, 'paredeAtras.espaco');
  lista(parede.acoes, 'paredeAtras.acoes');
  const jeito = obj(r.jeitoDeAtacar, 'jeitoDeAtacar');
  num(jeito.previsiveis, 'jeitoDeAtacar.previsiveis');
  lista(jeito.previsivel, 'jeitoDeAtacar.previsivel', false);
  lista(jeito.variado, 'jeitoDeAtacar.variado', false);
  num(obj(r.seNadaAcontecer, 'seNadaAcontecer').esperar, 'seNadaAcontecer.esperar');
  if (!GOLPES.includes(r.palpiteDefesa as string)) erros.push('palpiteDefesa: "estocada" ou "corte"');
  const conhecidas = new Set(['distancia', ...LISTAS, 'seAtaque', 'muitoPerto', 'paredeAtras', 'jeitoDeAtacar', 'seNadaAcontecer', 'palpiteDefesa']);
  for (const k of Object.keys(r)) if (!k.startsWith('$') && !conhecidas.has(k)) erros.push(`${k}: chave desconhecida`);
  if (erros.length > 0) throw new Error(`${nome} com erro:\n- ${erros.join('\n- ')}`);
  return r as unknown as Roteiro;
};

// ---------------------------------------------------------------------------
// Grid
// ---------------------------------------------------------------------------

/** Uma das 8 direções do grid (cada eixo -1, 0 ou 1). */
export const oitoDirecoes = (v: Vetor): Vetor => {
  if (norma(v) < 1e-9) return { x: 1, y: 0 };
  const k = Math.round(Math.atan2(v.y, v.x) / (Math.PI / 4));
  const a = (k * Math.PI) / 4;
  return { x: Math.round(Math.cos(a)), y: Math.round(Math.sin(a)) };
};

const TOLERANCIA = 0.5;
const ESPERA_MINIMA = 5;

// ---------------------------------------------------------------------------
// O controlador
// ---------------------------------------------------------------------------

export interface OpcoesRoteiro {
  eu: Ficha;
  inimigo: Ficha;
  config?: ConfigParcial;
}

export const criarRoteiro = (roteiro: Roteiro, opcoes: OpcoesRoteiro): Controlador => {
  const config: Config = comConfig(opcoes.config);
  // Paredes com o meio corpo dele.
  const paredes = paredesDe(config, opcoes.eu);
  const fichaInimigo = opcoes.inimigo;
  let ataques = 0;
  let esperouNaDistancia = false;
  const lembretesMarcados = new Set<number>();
  const ignorar = new Set<string>();
  const retomadasPendentes: { tag: string; em: Cs }[] = [];

  // Último golpe visto na percepção mais recente que tinha golpe.
  const golpeVisto = (v: Visao): Extract<Detalhe, { categoria: 'golpe' }> | undefined => {
    const ps = [...v.inimigo.percepcoes].reverse();
    for (const p of ps) {
      if (!p.categorias.includes('golpe')) continue;
      return p.detalhes?.find((d): d is Extract<Detalhe, { categoria: 'golpe' }> => d.categoria === 'golpe');
    }
    return undefined;
  };

  const converter = (v: Visao, itens: Item[]): Acao[] => {
    const acoes: Acao[] = [];
    let pos = v.eu.pos;
    const alvo = v.inimigo.pos;
    const defesaAtual = v.eu.movimentos.find((m) => m.tipo === 'defesa' && (m.fase === 'armacao' || m.fase === 'armada'));
    let temDefesa = defesaAtual !== undefined;
    let golpeDefesa = defesaAtual?.golpe;
    const visto = golpeVisto(v);

    let arma = v.eu.arma;
    // O personagem conhece a própria arma: não pede golpe que o alcance mínimo ou a parede impedem.
    const podeAtacar = (golpe: Golpe) => {
      const dg = arma ? opcoes.eu.armas[arma]?.golpes[golpe] : undefined;
      if (!dg) return false;
      if (dg.alcance && distancia(pos, alvo) < dg.alcance[0]) return false;
      const mira = unitario(sub(alvo, pos));
      if (espacoAteParede(pos, escala(mira, -1), paredes) < dg.espaco.atras) return false;
      const lados = Math.min(espacoAteParede(pos, direitaDe(mira), paredes), espacoAteParede(pos, escala(direitaDe(mira), -1), paredes));
      return dg.espaco.lado <= 0 || lados >= dg.espaco.lado;
    };
    const livreBracos = () => {
      if (temDefesa) acoes.push({ tipo: 'desfazerDefesa' });
      temDefesa = false;
      golpeDefesa = undefined;
    };
    const lado = (l: Lado): Vetor => {
      const frente = oitoDirecoes(sub(alvo, pos));
      const dir = direitaDe(frente);
      if (l === 'direita') return dir;
      if (l === 'esquerda') return escala(dir, -1);
      return espacoAteParede(pos, dir, paredes) >= espacoAteParede(pos, escala(dir, -1), paredes) ? dir : escala(dir, -1);
    };
    const passos = (lista: PassoPedido[]) => {
      if (lista.length > 0) acoes.push({ tipo: 'passos', passos: lista });
    };
    const andar = (d: Vetor, tamanho: 'meio' | 'inteiro') => {
      const novo = soma(pos, escala(d, tamanho === 'meio' ? 0.5 : 1));
      if (!dentroDaArena(novo, paredes)) return;
      pos = novo;
      passos([{ direcao: d, tamanho }]);
    };
    const aproximar = (n: number) => {
      const lista: PassoPedido[] = [];
      for (let k = 0; k < 8; k++) {
        const d = distancia(pos, alvo);
        if (d <= n + TOLERANCIA / 2) break;
        const dir = oitoDirecoes(sub(alvo, pos));
        const inteiro = soma(pos, dir);
        const meio = soma(pos, escala(dir, 0.5));
        if (dentroDaArena(inteiro, paredes) && distancia(inteiro, alvo) >= n - TOLERANCIA / 2) {
          lista.push({ direcao: dir, tamanho: 'inteiro' });
          pos = inteiro;
        } else if (dentroDaArena(meio, paredes) && distancia(meio, alvo) < d) {
          lista.push({ direcao: dir, tamanho: 'meio' });
          pos = meio;
        } else break;
      }
      passos(lista);
    };
    const afastar = (n: number) => {
      const lista: PassoPedido[] = [];
      for (let k = 0; k < 8; k++) {
        const d = distancia(pos, alvo);
        if (d >= n - TOLERANCIA / 2) break;
        const tras = oitoDirecoes(sub(pos, alvo));
        const opcoes = [tras, oitoDirecoes(girar(tras, 45)), oitoDirecoes(girar(tras, -45))];
        let andou = false;
        for (const dir of opcoes) {
          const inteiro = soma(pos, dir);
          const meio = soma(pos, escala(dir, 0.5));
          const tamanho = distancia(inteiro, alvo) <= n + TOLERANCIA ? 'inteiro' : 'meio';
          const novo = tamanho === 'inteiro' ? inteiro : meio;
          if (!dentroDaArena(novo, paredes) || distancia(novo, alvo) <= d) continue;
          lista.push({ direcao: dir, tamanho });
          pos = novo;
          andou = true;
          break;
        }
        if (!andou) break;
      }
      passos(lista);
    };

    const executar = (lista: Item[]) => {
      for (const it of lista) {
        if ('passo' in it) {
          const frente = oitoDirecoes(sub(alvo, pos));
          const d = it.passo === 'frente' ? frente : it.passo === 'tras' ? escala(frente, -1) : lado(it.passo);
          andar(d, it.tamanho ?? 'inteiro');
        } else if ('quebrarAngulo' in it) andar(lado(it.quebrarAngulo), 'meio');
        else if ('aproximarAte' in it) aproximar(it.aproximarAte);
        else if ('afastarAte' in it) afastar(it.afastarAte);
        else if ('ataque' in it) {
          if (!podeAtacar(it.ataque)) continue;
          livreBracos();
          acoes.push({ tipo: 'ataque', golpe: it.ataque, lado: it.lado });
        } else if ('atacar' in it) {
          const jeito = roteiro.jeitoDeAtacar;
          const previsivel = ataques % (jeito.previsiveis + 1) < jeito.previsiveis;
          ataques++;
          executar(previsivel ? jeito.previsivel : jeito.variado);
        } else if ('finta' in it) {
          if (!podeAtacar(it.finta)) continue;
          livreBracos();
          acoes.push({ tipo: 'ataque', golpe: it.finta, segurar: true }, { tipo: 'esperar', cs: it.armarPor }, { tipo: 'cancelar' });
        } else if ('defesa' in it) {
          const golpe = it.defesa === 'percebido' ? visto?.golpe ?? roteiro.palpiteDefesa : it.defesa;
          const ladoCorte = it.defesa === 'percebido' && golpe === 'corte' ? visto?.lado : undefined;
          if (temDefesa && golpeDefesa === golpe) continue;
          acoes.push(temDefesa ? { tipo: 'corrigirDefesa', golpe, lado: ladoCorte } : { tipo: 'defesa', golpe, lado: ladoCorte });
          temDefesa = true;
          golpeDefesa = golpe;
        } else if ('desfazerDefesa' in it) livreBracos();
        else if ('cancelar' in it) {
          if (v.eu.movimentos.some((m) => m.tipo === 'ataque' && (m.fase === 'armacao' || m.fase === 'segurando'))) acoes.push({ tipo: 'cancelar' });
        } else if ('trocarArma' in it) {
          livreBracos();
          acoes.push({ tipo: 'trocarArma', arma: it.trocarArma });
          arma = it.trocarArma;
        } else if ('realinhar' in it) {
          if (v.eu.movimentos.some((m) => m.tipo === 'ataque' && (m.fase === 'armacao' || m.fase === 'segurando'))) acoes.push({ tipo: 'realinhar' });
        } else if ('esperar' in it) acoes.push({ tipo: 'esperar', cs: it.esperar });
      }
    };
    executar(itens);
    return acoes;
  };

  // Fila nova: para a espera atual e termina com uma espera, para voltar a decidir.
  // Reação que não sobra nada (lista vazia, golpe fora de alcance): segue o plano normal.
  // Ocupado e sem nada a fazer: mantém a fila.
  const plano = (v: Visao, itens: Item[], recair = true): Acao[] | undefined => {
    const acoes = converter(v, itens);
    if (acoes.length === 0 && recair) return ocupado(v) ? undefined : planoPadrao(v);
    esperouNaDistancia = false;
    return [{ tipo: 'pararEspera' }, ...acoes, { tipo: 'esperar', cs: Math.max(roteiro.seNadaAcontecer.esperar, ESPERA_MINIMA) }];
  };

  const ocupado = (v: Visao) =>
    v.eu.movimentos.some((m) => m.tipo !== 'esperar' && !(m.tipo === 'defesa' && (m.fase === 'armada' || m.fase === 'armacao')));

  // Sem nada para reagir e com o corpo livre.
  const planoPadrao = (v: Visao): Acao[] => {
    const d = v.inimigo.distancia;
    const atras = espacoAteParede(v.eu.pos, sub(v.eu.pos, v.inimigo.pos), paredes);
    const pronto = esperouNaDistancia && v.motivos.some((m) => m.tipo === 'acordou');
    const tenta = (itens: Item[]) => {
      const p = plano(v, itens, false);
      return p && p.length > 2 ? p : undefined;
    };
    const p =
      (atras < roteiro.paredeAtras.espaco ? tenta(roteiro.paredeAtras.acoes) : undefined) ??
      (d < roteiro.muitoPerto.distancia ? tenta(roteiro.muitoPerto.acoes) : undefined) ??
      (d > roteiro.distancia + TOLERANCIA ? tenta([{ aproximarAte: roteiro.distancia }]) : undefined) ??
      (d < roteiro.distancia - TOLERANCIA ? tenta([{ afastarAte: roteiro.distancia }]) : undefined);
    if (p) return p;
    if (roteiro.seNadaAcontecer.esperar <= 0 || pronto) {
      const ataque = tenta([{ atacar: true }]);
      if (ataque) return ataque;
    }
    esperouNaDistancia = true;
    return [{ tipo: 'pararEspera' }, { tipo: 'esperar', cs: Math.max(roteiro.seNadaAcontecer.esperar, 1) }];
  };

  // Lembretes pela ficha dele: armação acaba, execução acaba.
  const marcarLembretes = (v: Visao): Acao[] => {
    const lembrar: Acao[] = [];
    for (const p of v.inimigo.percepcoes) {
      if (!p.detalhes || lembretesMarcados.has(p.id)) continue;
      const g = p.detalhes.find((d): d is Extract<Detalhe, { categoria: 'golpe' }> => d.categoria === 'golpe');
      if (!g) continue;
      lembretesMarcados.add(p.id);
      const tempos = fichaInimigo.armas[g.arma]?.golpes[g.golpe]?.tempos.normal;
      if (!tempos) continue;
      const armado = p.inicio + tempos.armacao;
      const retomada = armado + tempos.execucao;
      if (roteiro.seAtaqueArmado.length > 0 && armado > v.t) lembrar.push({ tipo: 'lembrar', em: armado, tag: `armado:${p.id}` });
      if (roteiro.seRetomada.length > 0 && retomada > v.t) {
        lembrar.push({ tipo: 'lembrar', em: retomada, tag: `retomada:${p.id}` });
        retomadasPendentes.push({ tag: `retomada:${p.id}`, em: retomada });
      }
    }
    return lembrar;
  };

  const reagir = (v: Visao): Acao[] | undefined => {
    const m = v.motivos;
    const doTipo = <T extends Visao['motivos'][number]['tipo']>(tipo: T) =>
      m.filter((x): x is Extract<Visao['motivos'][number], { tipo: T }> => x.tipo === tipo);

    if (doTipo('atingido').length > 0) return plano(v, roteiro.seAcertado);
    const resultado = doTipo('resultado')[0]?.resultado;
    if (resultado === 'acertou' || resultado === 'raspao') return plano(v, roteiro.seAcertar);
    if (resultado === 'defendido') return plano(v, roteiro.seDefendido);
    if (resultado === 'errou') return plano(v, roteiro.seErrar);
    if (doTipo('defendeu').length > 0) {
      for (const r of retomadasPendentes) if (r.em > v.t) ignorar.add(r.tag);
      return plano(v, roteiro.seRetomada);
    }

    const percebeGolpe = doTipo('percebe').some((x) => x.categorias.includes('golpe'));
    const vistos = doTipo('ve').flatMap((x) => x.detalhes);
    const veGolpe = vistos.find((d) => d.categoria === 'golpe');
    if (roteiro.seAtaque.reagirEm === 'percebe' && percebeGolpe) return plano(v, roteiro.seAtaque.acoes);
    if (roteiro.seAtaque.reagirEm === 've' && veGolpe) return plano(v, roteiro.seAtaque.acoes);
    if (veGolpe && veGolpe.categoria === 'golpe') {
      // Defendeu às cegas a linha errada: corrige.
      const def = v.eu.movimentos.find((x) => x.tipo === 'defesa' && (x.fase === 'armacao' || x.fase === 'armada'));
      if (def && def.golpe !== veGolpe.golpe) return [{ tipo: 'corrigirDefesa', golpe: veGolpe.golpe, lado: veGolpe.lado }, ...v.eu.fila];
    }

    for (const d of vistos) {
      if (d.categoria !== 'deslocamento') continue;
      // Para onde ele foi, em relação a mim: cos > 0,7 vem, < -0,7 vai, no meio é de lado.
      const paraMim = unitario(sub(v.eu.pos, v.inimigo.pos));
      const c = prod(d.direcao, paraMim);
      if (c > 0.7) return plano(v, roteiro.seAproximar);
      if (c < -0.7) return plano(v, roteiro.seAfastar);
      return plano(v, roteiro.seQuebrarAngulo);
    }
    if (vistos.some((d) => d.categoria === 'troca')) return plano(v, roteiro.seTrocarArma);
    if (vistos.some((d) => d.categoria === 'cancelamento')) {
      // A finta dele: tira a defesa que armou contra ela.
      if (v.eu.movimentos.some((x) => x.tipo === 'defesa' && (x.fase === 'armacao' || x.fase === 'armada'))) return plano(v, [{ desfazerDefesa: true }]);
    }

    for (const l of doTipo('lembrete')) {
      if (ignorar.has(l.tag)) continue;
      if (l.tag.startsWith('armado:')) return plano(v, roteiro.seAtaqueArmado);
      if (l.tag.startsWith('retomada:')) return plano(v, roteiro.seRetomada);
    }
    return undefined;
  };

  return {
    decidir(v) {
      const lembrar = marcarLembretes(v);
      let fila = reagir(v);
      if (!fila) {
        // Ataque segurando sem ninguém mandar soltar ou desfazer: desfaz.
        const segurando = v.eu.movimentos.some((x) => x.tipo === 'ataque' && x.fase === 'segurando');
        const temComando = v.eu.fila.some((a) => a.tipo === 'executar' || a.tipo === 'cancelar');
        if (segurando && !temComando) fila = [{ tipo: 'cancelar' }, ...v.eu.fila];
        else if (v.eu.fila.length === 0 && !ocupado(v)) {
          // Corpo livre e nada na fila: volta ao plano. Só não corta a espera na distância.
          const esperando = v.eu.movimentos.some((x) => x.tipo === 'esperar');
          if (!esperando || !esperouNaDistancia) fila = planoPadrao(v);
        }
      }
      if (lembrar.length === 0) return fila;
      return [...lembrar, ...(fila ?? v.eu.fila)];
    },
  };
};
