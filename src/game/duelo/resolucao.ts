import type { Cs, Ficha, Golpe, Linha } from './tipos';
import type { Regras } from './config/regras';
import { arred, forcaDefesa } from './derivacao';

/**
 * =============================================================================
 * RESOLUCAO - O QUE ACONTECE QUANDO O GOLPE CHEGA
 * =============================================================================
 *
 * Duas perguntas, nesta ordem: a defesa chegou a tempo, e se chegou, a guarda
 * aguentou. A segunda e' a tabela de razao forca do ataque / forca de defesa.
 */

export type ResultadoGuarda = 'limpo' | 'abalada' | 'quebrada' | 'destrocada';

export interface EfeitoGuarda {
  resultado: ResultadoGuarda;
  razao: number;
  /** Quanto a retomada do defensor cresce (0,5 = +50%). */
  acrescimoRetomada: number;
  /** Quadrados que o defensor recua. */
  recuo: number;
  /** Arma fora da linha: proxima defesa dele nao conta com a arma. */
  armaForaDeLinha: boolean;
  texto: string;
}

/** Razao dano do golpe / forca de defesa do defensor -> o que sobra da guarda. */
export function efeitoNaGuarda(
  golpe: Golpe,
  defensor: Ficha,
  regras: Regras
): EfeitoGuarda {
  const defesa = forcaDefesa(defensor, regras);
  const razao = defesa > 0 ? golpe.dano / defesa : Infinity;

  if (razao <= regras.limiarParryLimpo) {
    return {
      resultado: 'limpo',
      razao,
      acrescimoRetomada: 0,
      recuo: 0,
      armaForaDeLinha: false,
      texto: 'parry limpo'
    };
  }
  if (razao <= regras.limiarGuardaAbalada) {
    return {
      resultado: 'abalada',
      razao,
      acrescimoRetomada: regras.retomadaAbalada,
      recuo: 0,
      armaForaDeLinha: false,
      texto: `guarda abalada (retomada +${Math.round(regras.retomadaAbalada * 100)}%)`
    };
  }
  if (razao <= regras.limiarGuardaQuebrada) {
    return {
      resultado: 'quebrada',
      razao,
      acrescimoRetomada: regras.retomadaQuebrada,
      recuo: regras.recuoGuardaQuebrada,
      armaForaDeLinha: false,
      texto: `guarda quebrada (retomada +${Math.round(
        regras.retomadaQuebrada * 100
      )}%, recua ${regras.recuoGuardaQuebrada} quad)`
    };
  }
  return {
    resultado: 'destrocada',
    razao,
    acrescimoRetomada: regras.retomadaQuebrada,
    recuo: regras.recuoGuardaQuebrada,
    armaForaDeLinha: true,
    texto: 'guarda destrocada: arma fora da linha'
  };
}

/**
 * Dado na defesa (v3 secao 6): variacao% = d100 / 5, de 0% a 20%.
 * Sempre SOMA tempo, nunca reduz, e nao encosta na identificacao nem no ataque.
 */
export function variacaoDefesa(
  tempoDefesa: Cs,
  regras: Regras,
  rolagem: number
): { acrescimo: Cs; percentual: number; rolagem: number } {
  if (!regras.usarD100Defesa) return { acrescimo: 0, percentual: 0, rolagem };
  const percentual = rolagem / regras.divisorD100Defesa;
  return { acrescimo: arred((tempoDefesa * percentual) / 100), percentual, rolagem };
}

/** Parry cobre UMA linha so'. Acertou a linha? (inferencia da secao 7 do v3) */
export function parryCobre(linhaDaCarta: Linha | undefined, linhaDoGolpe: Linha): boolean {
  if (!linhaDaCarta) return false;
  return linhaDaCarta === linhaDoGolpe;
}

export interface ResultadoImpacto {
  defendeu: boolean;
  /** Diferenca entre o impacto e a defesa pronta. Positivo = defesa chegou antes. */
  margem: Cs;
  dano: number;
  efeito?: EfeitoGuarda;
  texto: string;
  contas: string[];
}

/**
 * Compara impacto x defesa e resolve.
 *
 * O tutorial e' explicito: menor tempo vence, e se o defensor chegou, resolve
 * forca de ataque contra forca de defesa. Empate no mesmo cs vai para o
 * defensor: ele ja' estava com a arma na linha quando o golpe chegou.
 */
export function resolverImpacto(params: {
  golpe: Golpe;
  defensor: Ficha;
  regras: Regras;
  instanteImpacto: Cs;
  /** Quando a defesa fica pronta. Sem defesa, passe null. */
  defesaProntaEm: Cs | null;
  /** Parry so' vale na linha certa; esquiva/deslocamento nao dependem de linha. */
  cobreALinha: boolean;
  /** Deslocamento lateral tira da linha inteira: erra por completo. */
  escapeCategorico?: boolean;
}): ResultadoImpacto {
  const { golpe, defensor, regras, instanteImpacto, defesaProntaEm, cobreALinha } = params;
  const contas: string[] = [`impacto em ${instanteImpacto}cs`];

  if (defesaProntaEm === null) {
    contas.push('sem defesa a tempo');
    return {
      defendeu: false,
      margem: -Infinity,
      dano: golpe.dano,
      texto: `${golpe.nome} acerta: ${golpe.dano} de dano`,
      contas
    };
  }

  contas.push(`defesa pronta em ${defesaProntaEm}cs`);
  const margem = instanteImpacto - defesaProntaEm;

  if (margem < 0) {
    contas.push(`defesa atrasada por ${Math.abs(margem)}cs`);
    return {
      defendeu: false,
      margem,
      dano: golpe.dano,
      texto: `${golpe.nome} passa por ${Math.abs(margem)}cs: ${golpe.dano} de dano`,
      contas
    };
  }

  if (params.escapeCategorico) {
    contas.push('deslocamento lateral: sai da linha inteira');
    return {
      defendeu: true,
      margem,
      dano: 0,
      texto: `${golpe.nome} erra por completo (saiu da linha) por ${margem}cs`,
      contas
    };
  }

  if (!cobreALinha) {
    contas.push(`a defesa cobria outra linha (golpe e' ${golpe.linha})`);
    return {
      defendeu: false,
      margem,
      dano: golpe.dano,
      texto: `${golpe.nome} passa pela linha errada: ${golpe.dano} de dano`,
      contas
    };
  }

  const efeito = efeitoNaGuarda(golpe, defensor, regras);
  contas.push(`razao ${efeito.razao.toFixed(2)}: ${efeito.texto}`);

  return {
    defendeu: true,
    margem,
    dano: 0,
    efeito,
    texto: `${golpe.nome} aparado por ${margem}cs: ${efeito.texto}`,
    contas
  };
}

/**
 * Finta (v3 secao 5): d100 + HAB do fintador contra d100 + PER do alvo, com o
 * alvo ganhando PER a cada blefe igual que ja' reconheceu.
 */
export function resolverFinta(params: {
  fintador: Ficha;
  alvo: Ficha;
  fintasFalhadasAntes: number;
  regras: Regras;
  rolagemFintador: number;
  rolagemAlvo: number;
}) {
  const { fintador, alvo, fintasFalhadasAntes, regras, rolagemFintador, rolagemAlvo } = params;
  const perEfetivo = alvo.atributos.per + fintasFalhadasAntes * regras.ganhoPerPorFintaFalhada;
  const totalFintador = rolagemFintador + fintador.atributos.hab;
  const totalAlvo = rolagemAlvo + perEfetivo;
  const venceu = totalFintador > totalAlvo;

  return {
    venceu,
    totalFintador,
    totalAlvo,
    perEfetivo,
    contas: [
      `fintador: d100 ${rolagemFintador} + HAB ${fintador.atributos.hab} = ${totalFintador}`,
      `alvo: d100 ${rolagemAlvo} + PER ${perEfetivo}${
        fintasFalhadasAntes > 0 ? ` (${alvo.atributos.per} + ${fintasFalhadasAntes} x ${regras.ganhoPerPorFintaFalhada})` : ''
      } = ${totalAlvo}`,
      venceu ? 'o alvo nao reconheceu: carta dispara a toa' : 'o alvo reconheceu: carta fica de pe'
    ]
  };
}

/**
 * Percepcao rolada (v3 secao 10): d100 + PER dedicado contra a dificuldade de
 * entender o que esta' acontecendo. O v3 deixou o outro lado em aberto; aqui
 * ele e' um numero das regras, para o admin calibrar no playtest.
 */
export function resolverPercepcao(params: {
  observador: Ficha;
  regras: Regras;
  rolagem: number;
  /** Ajuste da cena (distancia, angulo, confusao). */
  modificador?: number;
}) {
  const { observador, regras, rolagem } = params;
  const modificador = params.modificador ?? 0;
  const per = arred(observador.atributos.per * observador.perDedicado);
  const total = rolagem + per + modificador;
  const alvo = regras.dificuldadePercepcao;
  return {
    percebeu: total >= alvo,
    total,
    alvo,
    contas: [
      `d100 ${rolagem} + PER dedicado ${per}${modificador ? ` + ${modificador}` : ''} = ${total}`,
      `dificuldade ${alvo}: ${total >= alvo ? 'percebeu' : 'nao percebeu'}`
    ]
  };
}
