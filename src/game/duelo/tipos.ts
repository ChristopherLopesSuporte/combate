/**
 * =============================================================================
 * SISTEMA CONTINUO - TIPOS DO DOMINIO
 * =============================================================================
 *
 * Implementa o Playtest do Sistema Continuo (lanceiro x espadachim), que
 * revisou o Duelo Tutorial v11 + Sistema Continuo v3.
 *
 * Duas unidades mandam em tudo aqui:
 *   - cs   = centesimo de segundo (10ms). Toda a linha do tempo e' em cs.
 *   - quad = quadrado do grid (50cm). Aceita fracao: 0,5 quad = 25cm.
 *
 * Nada de turno. Cada combatente tem a propria linha do tempo, e o relogio so
 * para quando acontece algo que alguem precisa decidir.
 */

/** Centesimos de segundo. Unidade de TODA a linha do tempo. */
export type Cs = number;

/** Quadrados do grid (50cm cada). Fracionario: 0,5 = meio quadrado. */
export type Quad = number;

/** Linha do corpo que o golpe ataca e que o parry cobre (regra 7 do v3). */
export type Linha = 'central' | 'alto' | 'lateral' | 'baixo';

/** Posicao no grid, em quadrados, a partir do canto da sala. */
export interface Posicao {
  x: Quad;
  y: Quad;
}

// =============================================================================
// ARMAS
// =============================================================================

/** Familia da arma. Usada pela Familiaridade (mesma familia = x0,7). */
export type FamiliaArma = 'haste' | 'espada' | 'adaga';

/**
 * Um golpe da arma, com as tres fases.
 *
 * Os tempos sao os da FICHA (v11), validos para a maestria de referencia da
 * arma. Com outros atributos eles escalam pela formula (ver derivacao.ts) ou
 * ficam fixos, se a ficha trouxer override.
 */
export interface Golpe {
  id: string;
  nome: string;
  /** Linha que o golpe ataca (casa com a linha do parry). */
  linha: Linha;
  /** Tempo ate a arma ficar pronta para ferir. E' o que o inimigo le. */
  armacao: Cs;
  /** Tempo do golpe em si, no ALCANCE MAXIMO. Encolhe com a distancia. */
  execucao: Cs;
  /** Tempo de frear e voltar para a guarda. */
  retomada: Cs;
  dano: number;
  alcanceMin: Quad;
  alcanceMax: Quad;
  /**
   * A execucao cresce com a distancia (so' o Direto, no playtest): a ponta
   * atravessa os quadrados. Sem isto, a execucao e' fixa.
   */
  execucaoPorDistancia?: boolean;
  /** Espaco livre que o golpe exige (regra 4: sem espaco, a acao nao acontece). */
  espacoLateral: Quad;
  espacoTraseiro: Quad;
}

/** Tempos pessoais de uma esquiva, ja decompostos (v3 secao 11). */
export interface FasesEsquiva {
  armacao: Cs;
  execucao: Cs;
  retomada: Cs;
}

export interface Arma {
  id: string;
  nome: string;
  familia: FamiliaArma;
  maos: 1 | 2;
  /**
   * Pesos da arma sobre FOR/AGI/HAB. Servem para DUAS coisas:
   * a maestria de quem usa, e a Maestria de Leitura de quem enfrenta.
   * Lanca 0,6/1,0/1,4 - espada longa 1,0/1,0/1,0.
   */
  pesos: { for: number; agi: number; hab: number };
  /**
   * A ficha de referencia para a qual os tempos e danos acima valem.
   * Com a maestria/forca de referencia, a formula devolve exatamente os
   * numeros do tutorial; mudou o atributo, o numero se move a partir dali.
   */
  referencia: { maestria: number; for: number };
  alcanceMin: Quad;
  alcanceMax: Quad;
  golpes: Golpe[];
  /** Tempo de execucao do aparar com esta arma. */
  parry: Cs;
  /** Trocar de arma: largar + sacar (54cs no tutorial). */
  largar: Cs;
  sacar: Cs;
}

// =============================================================================
// COMBATENTE
// =============================================================================

export type NivelFamiliaridade = 'propria' | 'familia' | 'vista' | 'nunca';

export interface Atributos {
  for: number;
  agi: number;
  hab: number;
  per: number;
}

/** Os tres degraus de reacao que custam tempo fixo da ficha. */
export interface TemposReacao {
  /** Reacao simples: o corpo obedecer. Tambem e' o custo do reflexo. */
  simples: Cs;
  /** Carta de condicao: voce previu o golpe exato. */
  condicao: Cs;
  /** Reacao de escolha: nao preparou nada e nao leu. */
  escolha: Cs;
}

export interface TemposPasso {
  avanco: Cs;
  recuo: Cs;
  lateral: Cs;
  /** Passo rapido: cs por quadrado, guarda de pe o tempo todo (v3 secao 11). */
  rapido: Cs;
}

export interface TemposCorrida {
  /** Antes de comecar a acelerar. */
  armacao: Cs;
  /** m/s^2. */
  aceleracao: number;
  /** m/s. */
  velMax: number;
  /** Buffer de estabilizacao somado a frenagem cinematica. */
  bufferFrenagem: Cs;
}

/**
 * Ficha de um combatente. Tudo que e' numero aqui e' editavel na tela:
 * a ideia do jogo de teste e' justamente mexer nestes valores.
 */
export interface Ficha {
  id: string;
  nome: string;
  atributos: Atributos;
  hp: number;
  hpMax: number;
  /** Ids das armas que carrega. A primeira comeca em maos, salvo armaEmMaos. */
  armas: string[];
  armaEmMaos: string;
  reacao: TemposReacao;
  passo: TemposPasso;
  esquiva: { tronco: FasesEsquiva; deslocamento: FasesEsquiva; recuo: FasesEsquiva };
  corrida: TemposCorrida;
  chute: { frontal: Cs; rodado: Cs };
  /** Quanto este combatente conhece cada arma (por id de arma). */
  familiaridade: Record<string, NivelFamiliaridade>;
  /**
   * Fatia do PER disparada no adversario (0 a 1). O resto e' a passiva, que
   * avisa do resto do mundo. Dividido em segredo no comeco do duelo.
   */
  perDedicado: number;
  /** Valor geral no lugar da formula. Preenchido = a formula e' ignorada. */
  overrides?: {
    maestria?: Record<string, number>;
    forcaDefesa?: number;
    /** Por arma e golpe: { lanca: { direto: { armacao: 24 } } } */
    tempos?: Record<string, Record<string, Partial<Pick<Golpe, 'armacao' | 'execucao' | 'retomada' | 'dano'>>>>;
  };
}

// =============================================================================
// ACOES E ATIVIDADE
// =============================================================================

export type TipoAcao =
  | 'ataque'
  | 'parry'
  | 'rebater'
  | 'esquiva'
  | 'passo'
  | 'passo_rapido'
  | 'corrida'
  | 'virar'
  | 'finta'
  | 'finta_corpo'
  | 'cancelar'
  | 'troca_arma'
  | 'guarda_armada'
  | 'espera';

/**
 * Parte do corpo que a acao usa. Partes diferentes juntam (as pernas avancam
 * enquanto os bracos atacam); a mesma parte nao junta. 'corpo' usa as duas.
 */
export type ParteCorpo = 'bracos' | 'pernas' | 'corpo';

/** Para onde vai um passo/esquiva. */
export type Direcao = 'frente' | 'tras' | 'esquerda' | 'direita';

/** As fases que uma atividade atravessa. */
export type Fase = 'armando' | 'executando' | 'retomando' | 'segurando' | 'terminada';

/**
 * Uma acao em curso na linha do tempo de um combatente.
 *
 * Os instantes sao ABSOLUTOS (relogio do duelo), nao duracoes: comparar "quem
 * chega primeiro" e' a operacao mais feita do sistema e ela tem que ser uma
 * subtracao, nunca uma soma de fases.
 */
export interface Atividade {
  id: string;
  tipo: TipoAcao;
  /** Rotulo para log e tela. */
  nome: string;
  parte: ParteCorpo;
  inicio: Cs;
  fimArmacao: Cs;
  /** Para ataque: o instante do IMPACTO. */
  fimExecucao: Cs;
  fimRetomada: Cs;
  /** Ate quando da' para desistir (85% da armacao). Movimento nao cancela. */
  cancelavelAte: Cs;
  alvoId?: string;
  /** Golpe escolhido, quando tipo = ataque/finta. */
  golpeId?: string;
  /** Distancia declarada da ponta (golpe curto encolhe a execucao). */
  distancia?: Quad;
  linha?: Linha;
  direcao?: Direcao;
  /** Quadrados que o movimento cobre. */
  quadrados?: Quad;
  /** Guarda armada: a armacao terminou e o golpe esta' pendurado. */
  segurando?: boolean;
  /** Finta: o cancelamento ja' esta' decidido desde o inicio. */
  ehFinta?: boolean;
  /** Meio passo atacando: as pernas avancam meio quadrado junto com o golpe. */
  meioPasso?: boolean;
  /** Rebater e sair da linha: quando as pernas tiram o corpo da linha. */
  fimSaida?: Cs;
  /** Virar: a orientacao (0 a 7) em que o corpo termina. */
  orientacaoFinal?: number;
  /** O recuo do defensor ja' atrasou este golpe uma vez. */
  atrasado?: boolean;
  /**
   * Defesa pronta que esta' SEGURANDO a linha ate' o golpe chegar. Sem isto,
   * um parry que fica pronto antes do impacto terminava e liberava o corpo, e
   * o golpe passava por uma guarda que o tutorial considera de pe.
   */
  sustentando?: boolean;
  /**
   * O adversario ja' foi avisado de que esta acao comecou. Sem isto, uma acao
   * que comeca no mesmo instante da decisao (antecipacao, custo zero) nunca
   * dispararia a carta de reflexo do outro lado.
   */
  avisouInicio?: boolean;
}

// =============================================================================
// ALGORITMO
// =============================================================================

/**
 * Condicao de parada de um passo: ele se repete ATE' isto ficar verdade.
 *
 * E' o que transforma "dar passos" em "dar passos ate' chegar a 3,5 do
 * oponente". A condicao e' conferida ANTES de cada repeticao: se ja' estiver
 * satisfeita, o passo nem acontece e o plano segue para o proximo.
 */
export interface CondicaoPasso {
  tipo: 'distancia_ate' | 'distancia_pelo_menos';
  valor: Quad;
}

/**
 * Um passo do plano que o combatente declara ANTES do combate comecar.
 *
 * E' o "monte seu algoritmo" do tutorial: "avanco ate 4 quadrados, finto,
 * recuo e estoco". Enquanto o plano cobre o que acontece, o relogio corre
 * sozinho; a percepcao de algo nao previsto e' que devolve a decisao ao
 * jogador.
 */
export interface PassoAlgoritmo {
  /** Id da opcao de acao (mesmo vocabulario de `opcoesPara`). */
  opcaoId: string;
  rotulo: string;
  quadrados?: Quad;
  distancia?: Quad;
  /** Repetir este passo N vezes antes de seguir. */
  repetir?: number;
  /** Repetir enquanto esta condicao NAO estiver satisfeita. */
  ate?: CondicaoPasso;
}

export interface Algoritmo {
  passos: PassoAlgoritmo[];
  /** Voltar ao primeiro passo quando a lista acabar. */
  emLoop?: boolean;
}

// =============================================================================
// FOLHA DE REACAO (as perguntas do playtest)
// =============================================================================

/**
 * As situacoes que a folha responde, NA ORDEM DE PRIORIDADE: se duas
 * acontecem juntas, vale a que esta' mais acima. `ataque` e `armado` se
 * desdobram por golpe do inimigo (`ataque:direto`, `armado:lateral`).
 * Ficam de fora da lista a distancia que mantem (numero), o "se nada
 * acontecer" (o plano), o reflexo (carta) e quando desiste (HP).
 */
export const SITUACOES = [
  'aproximacao',
  'distanciamento',
  'ataque',
  'armado',
  'retomada',
  'perto_demais',
  'parede_atras',
  'meu_ataque_falhou',
  'meu_ataque_acertou',
  'fui_acertado',
  'troca_arma',
  'quebra_angulo'
] as const;

export type Situacao = (typeof SITUACOES)[number];

/**
 * Uma faixa da resposta. "Acima de 6 espero, ate' 6 ataco" vira duas faixas:
 * { ate: 6, ataque } e { espera }. Vale a primeira cuja distancia serve.
 */
export interface FaixaResposta {
  /** Vale com a distancia ate' este valor. Sem valor = qualquer distancia. */
  ate?: Quad;
  /** Mesmo vocabulario de `opcoesPara` ('ataque:direto', 'passo:tras'...). */
  opcaoId: string;
  quadrados?: Quad;
}

/** A folha de uma arma: o que o combatente faz por padrao. */
export interface FolhaReacao {
  /** Pergunta 1: quadrados que mantem de distancia quando nada acontece. */
  distanciaManter: Quad;
  /**
   * Chave = situacao, ou situacao:golpe para `ataque` e `armado`. A chave
   * `nada` e' a pergunta 14 (se nada acontecer): nao depende do inimigo, entao
   * nao custa reacao.
   */
  respostas: Record<string, FaixaResposta[]>;
  /** Pergunta 15: a defesa que o reflexo dispara (rearma sozinho). */
  reflexo?: { tipo: 'parry'; linha: Linha };
  /** Pergunta 16: desiste com a vida neste valor ou abaixo. */
  desisteComHp?: number;
}

/** Carta preparada antes de precisar dela. */
export interface Carta {
  tipo: 'reflexo' | 'condicao';
  /** O que a carta faz quando dispara. */
  resposta: { tipo: 'parry' | 'esquiva'; linha?: Linha; variante?: 'tronco' | 'deslocamento' | 'recuo' };
  /** So para condicao: o golpe exato que voce apostou. */
  golpeEsperado?: string;
  /** Uma carta gasta some ate ser preparada de novo. */
  gasta?: boolean;
}

// =============================================================================
// ESTADO DO DUELO
// =============================================================================

export interface EstadoCombatente {
  fichaId: string;
  posicao: Posicao;
  /** Para onde o corpo esta' virado: 0 a 7, de 45 em 45 graus (0 = +x). */
  orientacao: number;
  hp: number;
  /** Acao dos bracos, ou do corpo inteiro (esquiva, corrida, rebater). */
  atividade: Atividade | null;
  /** Acao so' das pernas (passo, virar), que junta com a dos bracos. */
  pernas: Atividade | null;
  cartas: Carta[];
  /** Contrape pendente: somado a proxima defesa real (finta bem sucedida). */
  contrapePendente: Cs;
  /** Retomada estendida por guarda abalada/quebrada. */
  penalidadeRetomada: number;
  /** Fintas ja' falhadas por golpe mimetizado, para a escalada de +15 PER. */
  fintasFalhadas: Record<string, number>;
  /** O que este combatente ja' identificou da atividade atual do inimigo. */
  identificou: boolean;
  armaEmMaos: string;
  /** Plano declarado antes do combate. */
  algoritmo: Algoritmo;
  /** Onde o plano parou. */
  indicePasso: number;
  /** Quantas vezes o passo atual ja' rodou (para o `repetir`). */
  repeticoesFeitas: number;
  /** Uma folha de reacao por arma (a da arma em maos e' a que vale). */
  folhas: Record<string, FolhaReacao>;
  /**
   * Caiu (ou desistiu), mas o golpe que ja' tinha passado do comprometimento
   * ainda vai chegar: os dois podem se acertar.
   */
  caido?: boolean;
}

/** Por que o relogio parou. */
export type MotivoParada =
  | 'inicio'
  | 'fim_armacao'
  | 'acao_terminou'
  | 'inimigo_comecou_acao'
  | 'identificou_golpe'
  | 'comprometimento'
  | 'impacto'
  | 'carta_disparou'
  | 'finta_resolvida'
  | 'golpe_atrasado'
  | 'movimento_terminou'
  /** Percebeu o inimigo andando, trocando de arma, saindo do angulo. */
  | 'inimigo_moveu'
  /** O resultado do proprio golpe (acertou, aparado, errou). */
  | 'resultado_golpe'
  | 'fim_do_duelo';

export interface Aviso {
  /** Quem percebeu. */
  combatenteId: string;
  motivo: MotivoParada;
  /** Situacao da folha que este aviso aciona ('ataque:direto', 'retomada'...). */
  situacao?: string;
  texto: string;
  /** Contas que sustentam o aviso, para o log do jogo de teste. */
  contas?: string[];
}

export interface EntradaLog {
  tempo: Cs;
  combatenteId?: string;
  texto: string;
  contas?: string[];
  tom?: 'neutro' | 'ataque' | 'defesa' | 'dano' | 'aviso';
}

/** Em que ponto o duelo esta'. */
export type FaseDuelo = 'preparacao' | 'rodando' | 'decisao' | 'terminado';

export interface EstadoDuelo {
  fase: FaseDuelo;
  tempo: Cs;
  combatentes: Record<string, EstadoCombatente>;
  /** Ordem fixa dos dois lados, para a tela. */
  ordem: string[];
  log: EntradaLog[];
  /** Avisos do ultimo ponto de parada: e' o que a tela pergunta. */
  avisos: Aviso[];
  motivo: MotivoParada;
  terminado: boolean;
  /** Lado da sala em quadrados (20 x 20 no tutorial). */
  sala: { largura: Quad; altura: Quad };
}
