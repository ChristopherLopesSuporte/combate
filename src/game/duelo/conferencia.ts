import { ARMAS_PADRAO } from './config/armas';
import { FICHAS_PADRAO } from './config/fichas';
import { REGRAS_PADRAO } from './config/regras';
import {
  arred,
  cadeiaDefesa,
  forcaDefesa,
  fracaoLeitura,
  golpeEfetivo,
  instanteIdentificacao,
  instanteImpacto,
  maestria,
  maestriaLeitura,
  parryEfetivo,
  voltarAGuarda,
  type Contexto
} from './derivacao';
import type { Arma, Ficha, Golpe } from './tipos';

/**
 * =============================================================================
 * CONFERENCIA - O MOTOR CONTRA AS TABELAS DO TUTORIAL
 * =============================================================================
 *
 * O v11 traz "as contas prontas". Elas viram teste aqui: se mexer numa formula
 * quebrar o duelo do documento, isto acusa na hora, sem precisar jogar.
 *
 * Tolerancia de 1cs e' esperada, nao e' erro: o proprio tutorial avisa que
 * converteu de ms arredondando cada parcela, entao alguns totais dele diferem
 * por 1 do que da' recalcular do zero.
 */

export interface Checagem {
  grupo: string;
  nome: string;
  esperado: number;
  obtido: number;
  /** Diferenca aceita sem reprovar. */
  tolerancia: number;
  ok: boolean;
  /** Bateu exato, ou passou so' dentro da tolerancia. */
  exato: boolean;
  detalhe?: string;
}

function checar(
  lista: Checagem[],
  grupo: string,
  nome: string,
  esperado: number,
  obtido: number,
  tolerancia = 1,
  detalhe?: string
) {
  const diff = Math.abs(esperado - obtido);
  lista.push({
    grupo,
    nome,
    esperado,
    obtido,
    tolerancia,
    ok: diff <= tolerancia,
    exato: diff === 0,
    detalhe
  });
}

function golpeDe(arma: Arma, id: string): Golpe {
  const g = arma.golpes.find((x) => x.id === id);
  if (!g) throw new Error(`Golpe ${id} nao existe em ${arma.id}`);
  return g;
}

export function rodarConferencia(ctx?: Partial<Contexto>): Checagem[] {
  const contexto: Contexto = {
    armas: ctx?.armas ?? ARMAS_PADRAO,
    fichas: ctx?.fichas ?? FICHAS_PADRAO,
    regras: ctx?.regras ?? REGRAS_PADRAO
  };

  const lanceiro: Ficha = contexto.fichas.lanceiro;
  const espadachim: Ficha = contexto.fichas.espadachim;
  const lanca = contexto.armas.lanca;
  const espada = contexto.armas.espada_longa;

  const r: Checagem[] = [];

  // --- Fichas --------------------------------------------------------------
  checar(r, 'Ficha', 'Maestria do lanceiro com a lanca', 197, maestria(lanceiro, lanca), 0);
  checar(r, 'Ficha', 'Maestria do espadachim com a espada longa', 200, maestria(espadachim, espada), 0);
  checar(r, 'Ficha', 'Forca de defesa do lanceiro', 78, forcaDefesa(lanceiro, contexto.regras), 0);
  checar(r, 'Ficha', 'Forca de defesa do espadachim', 66, forcaDefesa(espadachim, contexto.regras), 0);

  // --- Leitura -------------------------------------------------------------
  checar(
    r,
    'Leitura',
    'Maestria de leitura do espadachim (lanca, x0,7)',
    146,
    arred(maestriaLeitura(espadachim, lanca, contexto.regras)),
    0
  );
  checar(
    r,
    'Leitura',
    'Fracao que o espadachim precisa ver',
    0.673,
    Number(fracaoLeitura(espadachim, lanca, contexto.regras).toFixed(3)),
    0.002
  );
  checar(
    r,
    'Leitura',
    'Maestria de leitura do lanceiro (espada longa, x0,7)',
    136,
    arred(maestriaLeitura(lanceiro, espada, contexto.regras)),
    1
  );
  checar(
    r,
    'Leitura',
    'Fracao que o lanceiro precisa ver',
    0.687,
    Number(fracaoLeitura(lanceiro, espada, contexto.regras).toFixed(3)),
    0.002
  );

  // --- Variante: lanca exotica --------------------------------------------
  for (const [nivel, maestriaEsperada, fracaoEsperada] of [
    ['vista', 83, 0.783],
    ['nunca', 31, 0.906]
  ] as const) {
    const variante: Ficha = {
      ...espadachim,
      familiaridade: { ...espadachim.familiaridade, lanca: nivel }
    };
    checar(
      r,
      'Lanca exotica',
      `Maestria de leitura (${nivel})`,
      maestriaEsperada,
      arred(maestriaLeitura(variante, lanca, contexto.regras)),
      0
    );
    checar(
      r,
      'Lanca exotica',
      `Fracao (${nivel})`,
      fracaoEsperada,
      Number(fracaoLeitura(variante, lanca, contexto.regras).toFixed(3)),
      0.002
    );
  }

  // --- Espadachim defendendo a lanca ---------------------------------------
  // Cadeia: identificacao + reacao simples (10) + parry (12).
  const parryEsp = parryEfetivo(espadachim, espada, contexto);
  const tabelaLanca: [string, number, number, number, number][] = [
    // golpe, identifica, defesa pronta, impacto, distancia do impacto
    ['direto', 16, 38, 34, 5.5],
    ['descendente', 24, 46, 50, 4.5],
    ['lateral', 22, 44, 49, 4.5],
    ['ascendente', 24, 46, 51, 4.5],
    ['coice', 11, 33, 21, 1]
  ];

  for (const [id, idEsperado, prontaEsperada, impactoEsperado, distancia] of tabelaLanca) {
    const golpe = golpeEfetivo(lanceiro, lanca, golpeDe(lanca, id), contexto);
    const identificacao = instanteIdentificacao(espadachim, lanca, golpeDe(lanca, id), contexto, lanceiro);
    const cadeia = cadeiaDefesa('leitura', espadachim, parryEsp, identificacao);
    const impacto = instanteImpacto(golpe, distancia);

    checar(r, 'Espadachim le a lanca', `${golpe.nome}: identifica em`, idEsperado, identificacao);
    checar(r, 'Espadachim le a lanca', `${golpe.nome}: defesa pronta em`, prontaEsperada, cadeia.pronta);
    checar(r, 'Espadachim le a lanca', `${golpe.nome}: impacto em`, impactoEsperado, impacto);
  }

  // --- Vias de defesa contra o Direto da lanca -----------------------------
  const diretoLanca = golpeEfetivo(lanceiro, lanca, golpeDe(lanca, 'direto'), contexto);
  const idDireto = instanteIdentificacao(espadachim, lanca, golpeDe(lanca, 'direto'), contexto, lanceiro);
  checar(r, 'Vias contra o Direto', 'Reflexo definido como parry', 22, cadeiaDefesa('reflexo', espadachim, parryEsp, idDireto).pronta);
  checar(r, 'Vias contra o Direto', 'Carta de condicao + parry', 32, cadeiaDefesa('condicao', espadachim, parryEsp, idDireto).pronta);
  checar(r, 'Vias contra o Direto', 'Leitura + parry', 38, cadeiaDefesa('leitura', espadachim, parryEsp, idDireto).pronta);
  checar(r, 'Vias contra o Direto', 'Reacao de escolha + parry', 45, cadeiaDefesa('escolha', espadachim, parryEsp, idDireto).pronta);

  // --- Impacto da lanca por distancia --------------------------------------
  for (const [distancia, esperado] of [
    [3.5, 30],
    [4.5, 32],
    [5.5, 34]
  ] as const) {
    checar(r, 'Direto da lanca por distancia', `${distancia} quad`, esperado, instanteImpacto(diretoLanca, distancia));
  }

  // --- Lanceiro defendendo a espada longa ----------------------------------
  // Cadeia: identificacao + reacao simples (11) + parry (16).
  const parryLan = parryEfetivo(lanceiro, lanca, contexto);
  const tabelaEspada: [string, number, number, number, number][] = [
    ['direto', 27, 54, 55, 3],
    ['descendente', 31, 58, 68, 2],
    ['lateral', 30, 57, 68, 2],
    ['ascendente', 32, 59, 70, 2]
  ];

  for (const [id, idEsperado, prontaEsperada, impactoEsperado, distancia] of tabelaEspada) {
    const golpe = golpeEfetivo(espadachim, espada, golpeDe(espada, id), contexto);
    const identificacao = instanteIdentificacao(lanceiro, espada, golpeDe(espada, id), contexto, espadachim);
    const cadeia = cadeiaDefesa('leitura', lanceiro, parryLan, identificacao);

    checar(r, 'Lanceiro le a espada', `${golpe.nome}: identifica em`, idEsperado, identificacao);
    checar(r, 'Lanceiro le a espada', `${golpe.nome}: defesa pronta em`, prontaEsperada, cadeia.pronta);
    checar(r, 'Lanceiro le a espada', `${golpe.nome}: impacto em`, impactoEsperado, instanteImpacto(golpe, distancia));
  }

  // --- A zona morta virando numero -----------------------------------------
  const diretoEspada = golpeEfetivo(espadachim, espada, golpeDe(espada, 'direto'), contexto);
  for (const [distancia, esperado] of [
    [3.0, 55],
    [2.5, 53],
    [2.0, 50],
    [1.5, 48]
  ] as const) {
    checar(r, 'Direto da espada por distancia', `${distancia} quad`, esperado, instanteImpacto(diretoEspada, distancia));
  }

  // --- Numeros do playtest -------------------------------------------------
  // "Por padrao, o reflexo dos dois e' aparar na linha central: 22cs no
  // espadachim e 27cs no lanceiro."
  checar(r, 'Playtest', 'Reflexo do espadachim (aparar central)', 22, cadeiaDefesa('reflexo', espadachim, parryEsp, 0).pronta, 0);
  checar(r, 'Playtest', 'Reflexo do lanceiro (aparar central)', 27, cadeiaDefesa('reflexo', lanceiro, parryLan, 0).pronta, 0);
  checar(r, 'Playtest', 'Voltar a guarda da lanca (Direto)', 17, voltarAGuarda(diretoLanca, contexto.regras), 0);
  checar(r, 'Playtest', 'Voltar a guarda da espada longa (Direto)', 20, voltarAGuarda(diretoEspada, contexto.regras), 0);
  for (const [ficha, nome, tronco, desloc, recuo] of [
    [lanceiro, 'lanceiro', 25, 30, 35],
    [espadachim, 'espadachim', 24, 28, 33]
  ] as const) {
    const total = (f: { armacao: number; execucao: number; retomada: number }) => f.armacao + f.execucao + f.retomada;
    checar(r, 'Playtest', `Esquiva de tronco do ${nome}`, tronco, total(ficha.esquiva.tronco), 0);
    checar(r, 'Playtest', `Deslocamento lateral do ${nome}`, desloc, total(ficha.esquiva.deslocamento), 0);
    checar(r, 'Playtest', `Recuo (esquiva) do ${nome}`, recuo, total(ficha.esquiva.recuo), 0);
  }
  checar(r, 'Playtest', 'Trocar de arma (largar + sacar)', 54, lanca.largar + contexto.armas.espada_curta.sacar, 0);

  // --- Forca de ataque vs guarda -------------------------------------------
  checar(
    r,
    'Forca',
    'Direto da lanca (84) contra a guarda do espadachim (66)',
    1.27,
    Number((diretoLanca.dano / forcaDefesa(espadachim, contexto.regras)).toFixed(2)),
    0.01,
    'razao ate 1,3 = parry limpo'
  );

  return r;
}

/** Resumo curto, para a tela e para o terminal. */
export function resumirConferencia(checagens: Checagem[]) {
  const total = checagens.length;
  const exatos = checagens.filter((c) => c.exato).length;
  const dentro = checagens.filter((c) => c.ok && !c.exato).length;
  const falhas = checagens.filter((c) => !c.ok);
  return { total, exatos, dentro, falhas };
}
