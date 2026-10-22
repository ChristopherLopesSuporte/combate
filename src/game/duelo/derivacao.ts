import type { Arma, Cs, Ficha, Golpe, NivelFamiliaridade, Quad } from './tipos';
import type { Regras } from './config/regras';

/**
 * =============================================================================
 * DERIVACAO - DE ATRIBUTOS PARA NUMEROS DE COMBATE
 * =============================================================================
 *
 * Todo numero derivado daqui tem duas vias, e essa e' a regra da casa:
 *   1. a ficha traz um valor fixo (override) e ele manda;
 *   2. nao trouxe, sai da formula, calibrada nas regras.
 *
 * Com os atributos do tutorial e as sensibilidades em 1, a formula devolve
 * exatamente os numeros do documento. Mexeu no atributo, o numero anda.
 */

/** Arredondamento do documento: meio arredonda para cima. */
export function arred(valor: number): number {
  return Math.round(valor);
}

export interface Contexto {
  armas: Record<string, Arma>;
  fichas: Record<string, Ficha>;
  regras: Regras;
}

// =============================================================================
// MAESTRIA E FORCA
// =============================================================================

/**
 * Maestria do combatente com uma arma: os pesos da arma aplicados aos
 * atributos dele. Confere com o tutorial: lanceiro com a lanca
 * (0,6x65 + 1,0x60 + 1,4x70) = 197; espadachim com a espada longa = 200.
 */
export function maestria(ficha: Ficha, arma: Arma): number {
  const fixo = ficha.overrides?.maestria?.[arma.id];
  if (typeof fixo === 'number') return fixo;

  const a = ficha.atributos;
  return arma.pesos.for * a.for + arma.pesos.agi * a.agi + arma.pesos.hab * a.hab;
}

/** Forca de defesa = FOR x fator. Lanceiro 65 -> 78; espadachim 55 -> 66. */
export function forcaDefesa(ficha: Ficha, regras: Regras): number {
  const fixo = ficha.overrides?.forcaDefesa;
  if (typeof fixo === 'number') return fixo;
  return ficha.atributos.for * regras.fatorForcaDefesa;
}

// =============================================================================
// LEITURA
// =============================================================================

/**
 * Maestria de Leitura: os pesos da arma DO INIMIGO aplicados aos MEUS
 * atributos, multiplicados pela minha familiaridade com aquela arma.
 */
export function maestriaLeitura(leitor: Ficha, armaInimiga: Arma, regras: Regras): number {
  const a = leitor.atributos;
  const bruta =
    armaInimiga.pesos.for * a.for + armaInimiga.pesos.agi * a.agi + armaInimiga.pesos.hab * a.hab;
  const nivel: NivelFamiliaridade = leitor.familiaridade[armaInimiga.id] ?? 'nunca';
  return bruta * regras.familiaridade[nivel];
}

/** Fracao da armacao que o leitor precisa ver: K / (K + Maestria de Leitura). */
export function fracaoLeitura(leitor: Ficha, armaInimiga: Arma, regras: Regras): number {
  const m = maestriaLeitura(leitor, armaInimiga, regras);
  return regras.constanteLeitura / (regras.constanteLeitura + m);
}

/** Instante, contado do inicio da armacao, em que o leitor identifica o golpe. */
export function instanteIdentificacao(
  leitor: Ficha,
  armaInimiga: Arma,
  golpe: Golpe,
  ctx: Contexto,
  donoDoGolpe: Ficha
): Cs {
  const armacao = golpeEfetivo(donoDoGolpe, armaInimiga, golpe, ctx).armacao;
  return arred(armacao * fracaoLeitura(leitor, armaInimiga, ctx.regras));
}

// =============================================================================
// TEMPOS E DANO DO GOLPE
// =============================================================================

/**
 * O golpe como ELE sai nas maos deste combatente.
 *
 * tempo = base x (maestriaRef / maestria) ^ sensibilidade
 * dano  = base x (FOR / forRef)          ^ sensibilidade
 *
 * Mais maestria deixa o golpe mais rapido; mais forca bate mais forte. Com
 * sensibilidade 0 a ficha vira tabela fixa, que e' como o tutorial trata.
 */
export function golpeEfetivo(ficha: Ficha, arma: Arma, golpe: Golpe, ctx: Contexto): Golpe {
  const { regras } = ctx;
  const m = maestria(ficha, arma);
  const fatorTempo =
    m > 0 ? Math.pow(arma.referencia.maestria / m, regras.sensibilidadeTempoMaestria) : 1;
  const fatorDano =
    arma.referencia.for > 0
      ? Math.pow(ficha.atributos.for / arma.referencia.for, regras.sensibilidadeDanoForca)
      : 1;

  const fixo = ficha.overrides?.tempos?.[arma.id]?.[golpe.id];

  return {
    ...golpe,
    armacao: fixo?.armacao ?? arred(golpe.armacao * fatorTempo),
    execucao: fixo?.execucao ?? arred(golpe.execucao * fatorTempo),
    retomada: fixo?.retomada ?? arred(golpe.retomada * fatorTempo),
    dano: fixo?.dano ?? arred(golpe.dano * fatorDano)
  };
}

/** Parry com esta arma nas maos deste combatente (mesma escala de tempo). */
export function parryEfetivo(ficha: Ficha, arma: Arma, ctx: Contexto): Cs {
  const m = maestria(ficha, arma);
  const fator =
    m > 0 ? Math.pow(arma.referencia.maestria / m, ctx.regras.sensibilidadeTempoMaestria) : 1;
  return arred(arma.parry * fator);
}

// =============================================================================
// IMPACTO - A EXECUCAO ATRAVESSA OS QUADRADOS
// =============================================================================

/**
 * cs por quadrado da execucao. No Direto a ponta atravessa os quadrados ate'
 * o alvo. A taxa sai da propria ficha: execucao plena dividida pelo alcance
 * maximo. Lanca: 10 / 5,5 = 1,8. Espada longa: 15 / 3 = 5.
 */
export function csPorQuadrado(golpe: Golpe): number {
  if (golpe.alcanceMax <= 0) return 0;
  return golpe.execucao / golpe.alcanceMax;
}

/**
 * Execucao ate' esta distancia. So' o golpe marcado `execucaoPorDistancia`
 * (o Direto) encolhe com a distancia; os outros tem execucao fixa.
 */
export function execucaoAte(golpe: Golpe, distancia: Quad): Cs {
  if (!golpe.execucaoPorDistancia) return golpe.execucao;
  const d = Math.max(0, Math.min(distancia, golpe.alcanceMax));
  return csPorQuadrado(golpe) * d;
}

/**
 * Instante do impacto, contado do inicio da armacao.
 *
 * No Direto, atacar no limite do alcance e' mais lento: quem esta' perto tem
 * menos tempo para reagir.
 */
export function instanteImpacto(golpe: Golpe, distancia: Quad): Cs {
  return arred(golpe.armacao + execucaoAte(golpe, distancia));
}

/** Ponto de comprometimento: passou daqui, o golpe sai querendo ou nao. */
export function instanteComprometimento(golpe: Golpe, regras: Regras): Cs {
  return arred(golpe.armacao * regras.comprometimentoPct);
}

/** Voltar a guarda (sair da Guarda Armada) custa metade da retomada. */
export function voltarAGuarda(golpe: Golpe, regras: Regras): Cs {
  return arred(golpe.retomada * regras.voltarAGuardaPct);
}

// =============================================================================
// CADEIAS DE DEFESA
// =============================================================================

/**
 * `reacao` e' o custo de toda mudanca que depende do inimigo (10 a 11cs),
 * mesmo quando a resposta ja' estava na folha.
 */
export type ViaDefesa = 'reflexo' | 'reacao' | 'condicao' | 'leitura' | 'escolha' | 'antecipacao';

export interface CadeiaDefesa {
  via: ViaDefesa;
  /** Quando a defesa fica PRONTA, contado do inicio da armacao do atacante. */
  pronta: Cs;
  /** As parcelas, na ordem, para o log mostrar a conta. */
  parcelas: { rotulo: string; valor: Cs }[];
}

/**
 * Quando cada via de defesa fica pronta.
 *
 * A ordem do tutorial, do mais rapido para o mais lento: antecipacao (gratis),
 * reflexo (ja' armado), condicao (apostou no golpe certo), leitura (identificou
 * pela armacao) e escolha (nao preparou nada e nao leu).
 *
 * `execucaoDefesa` e' o tempo da defesa escolhida (parry da arma, esquiva...).
 */
export function cadeiaDefesa(
  via: ViaDefesa,
  defensor: Ficha,
  execucaoDefesa: Cs,
  identificacao: Cs,
  extras: { contrape?: Cs; voltarAGuarda?: Cs } = {}
): CadeiaDefesa {
  const parcelas: { rotulo: string; valor: Cs }[] = [];

  if (extras.voltarAGuarda) {
    // Estava em Guarda Armada: primeiro desfaz o golpe pendurado.
    parcelas.push({ rotulo: 'voltar a guarda', valor: extras.voltarAGuarda });
  }

  switch (via) {
    case 'antecipacao':
      break;
    case 'reflexo':
      parcelas.push({ rotulo: 'reflexo', valor: defensor.reacao.simples });
      break;
    case 'reacao':
      parcelas.push({ rotulo: 'reacao', valor: defensor.reacao.simples });
      break;
    case 'condicao':
      parcelas.push({ rotulo: 'condicao', valor: defensor.reacao.condicao });
      break;
    case 'leitura':
      parcelas.push({ rotulo: 'identificacao', valor: identificacao });
      parcelas.push({ rotulo: 'reacao simples', valor: defensor.reacao.simples });
      break;
    case 'escolha':
      parcelas.push({ rotulo: 'reacao de escolha', valor: defensor.reacao.escolha });
      break;
  }

  parcelas.push({ rotulo: 'execucao da defesa', valor: execucaoDefesa });

  if (extras.contrape) {
    parcelas.push({ rotulo: 'contrape', valor: extras.contrape });
  }

  const pronta = parcelas.reduce((soma, p) => soma + p.valor, 0);
  return { via, pronta, parcelas };
}

// =============================================================================
// MOVIMENTO
// =============================================================================

/**
 * Corrida: armacao, aceleracao real ate' a velocidade maxima e frenagem.
 *
 * Regra 1.5 do v3 (d = 0,5 x a x t^2) em vez do tempo de passo padrao, e a
 * frenagem custa o mesmo espaco que a aceleracao gastou: correu 5 quadrados,
 * freia em 5.
 */
export function tempoCorrida(ficha: Ficha, quadrados: Quad, regras: Regras) {
  const metros = quadrados * regras.metrosPorQuadrado;
  const { aceleracao, velMax } = ficha.corrida;

  // Distancia ate' atingir a velocidade maxima.
  const distanciaAceleracao = (velMax * velMax) / (2 * aceleracao);

  let tempoSegundos: number;
  let velocidadeFinal: number;

  if (metros <= distanciaAceleracao) {
    // Nao chega na velocidade maxima: t = raiz(2d/a).
    tempoSegundos = Math.sqrt((2 * metros) / aceleracao);
    velocidadeFinal = aceleracao * tempoSegundos;
  } else {
    const tempoAte = velMax / aceleracao;
    const resto = metros - distanciaAceleracao;
    tempoSegundos = tempoAte + resto / velMax;
    velocidadeFinal = velMax;
  }

  const frenagemSegundos = velocidadeFinal / aceleracao;

  return {
    armacao: ficha.corrida.armacao,
    execucao: arred(tempoSegundos * 100),
    // Frenagem cinematica + buffer de estabilizacao.
    retomada: arred(frenagemSegundos * 100) + ficha.corrida.bufferFrenagem,
    velocidadeFinal,
    /** Quadrados que a frenagem consome depois do ponto de chegada. */
    quadradosFrenagem: (velocidadeFinal * frenagemSegundos) / 2 / regras.metrosPorQuadrado
  };
}
