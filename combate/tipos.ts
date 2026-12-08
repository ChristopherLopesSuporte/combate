// Tipos do motor de combate contínuo. Lógica pura, sem tela.

/** Tempo em cs, sempre inteiro. */
export type Cs = number;

/** Posição ou direção no grid, em quadrados (1 quadrado = 50 cm). */
export interface Vetor {
  x: number;
  y: number;
}

export type Parte = 'pernas' | 'bracos' | 'tronco';
export type Nivel = 'normal' | 'leve' | 'serio' | 'grave';
export type Local = 'tronco' | 'braco' | 'perna' | 'cabeca';
export type Golpe = 'estocada' | 'corte';
/** Lado de onde o corte vem. Padrão: da direita para a esquerda. */
export type LadoCorte = 'direita' | 'esquerda';
export type Gravidade = 'raspao' | 'leve' | 'serio' | 'grave';

export interface Tempos {
  armacao: Cs;
  execucao: Cs;
  retomada: Cs;
}

// ---------------------------------------------------------------------------
// Dados de arma
// ---------------------------------------------------------------------------

/** Um quadrado (ou meio) da área do corte, no referencial de quem corta. */
export interface CaixaCorte {
  /** Distância à frente, de-até, em quadrados. */
  frente: [number, number];
  /** Lado, de-até. Positivo = direita de quem corta. */
  lado: [number, number];
  /** Quando a lâmina chega, contado do início da execução (corte vindo da direita). */
  t: Cs;
  /** Tempo para a lâmina atravessar o quadrado. */
  travessia: Cs;
}

export type TipoPasso =
  | 'passoAvanco'
  | 'passoAvanco15'
  | 'passoRecuo'
  | 'meioPassoRecuo'
  | 'passoLateral'
  | 'meioPassoAvanco'
  | 'quebrarAngulo';

/** Movimentos com base na tabela de regras (todos usam AGI). */
export type BaseMovimento = TipoPasso | 'virar90' | 'trocarArma' | 'passoRapido' | 'corrida' | 'salto' | 'jogarNoChao';
/** Na ficha entram também os passos na diagonal que não são de avanço. */
export type IdMovimento = BaseMovimento | 'passoRecuoDiagonal' | 'passoLateralDiagonal';

/** Uma coluna por nível de ferimento. */
export type Colunas<T> = Record<Nivel, T>;

/** Corpo da criatura. */
export interface Corpo {
  /** Quadrados ocupados. Por enquanto o duelo só aceita 1 x 1. */
  quadrados: { largura: number; comprimento: number };
  /** Quanto a ponta anda para atravessar o corpo, em quadrados. */
  espessura: number;
  /** d10 → local. Faixas de "até". */
  locais: { ate: number; local: Local }[];
  partes: Local[];
}

// ---------------------------------------------------------------------------
// Ficha pronta: o motor só lê, não calcula nada de atributo (combate/ficha.ts monta)
// ---------------------------------------------------------------------------

export interface FichaGolpe {
  golpe: Golpe;
  nome: string;
  tempos: Colunas<Tempos>;
  /** Estocada: alcance mínimo e máximo. */
  alcance?: [number, number];
  /** Espaço livre que precisa para armar. */
  espaco: { lado: number; atras: number };
  /** Estocada: execução por quadrado, sem arredondar. Perfuração = espessura do alvo × isto. */
  porQuadrado?: number;
  /** Corte: área com os tempos já na escala da execução. */
  area?: CaixaCorte[];
  /** Guardado para o módulo de armadura. Não é usado no playtest. */
  valor: number;
}

export interface FichaArma {
  id: string;
  nome: string;
  umaMao: boolean;
  /** Mãos na arma (só para desenhar). */
  maos?: 1 | 2;
  golpes: Partial<Record<Golpe, FichaGolpe>>;
  defesa: Colunas<{ armacao: Cs; retomada: Cs }>;
}

export interface Ficha {
  id: string;
  nome: string;
  cor: string;
  /** Percepção: o Mínimo. */
  minimo: Cs;
  movimentos: Record<IdMovimento, Colunas<Tempos>>;
  armas: Record<string, FichaArma>;
  armaInicial: string | null;
  corpo: Corpo;
}

// ---------------------------------------------------------------------------
// Ações que o controlador pede
// ---------------------------------------------------------------------------

export interface PassoPedido {
  /** Direção no grid, cada eixo em -1, 0 ou 1. */
  direcao: Vetor;
  tamanho: 'meio' | 'inteiro';
}

export type Acao =
  | { tipo: 'passos'; passos: PassoPedido[] }
  | { tipo: 'virar'; graus: 90 | -90 | 180 }
  | { tipo: 'ataque'; golpe: Golpe; lado?: LadoCorte; segurar?: boolean }
  | { tipo: 'executar'; movimento?: number }
  | { tipo: 'realinhar'; movimento?: number }
  /** Sem movimento: cancela o ataque em armação mais recente. */
  | { tipo: 'cancelar'; movimento?: number }
  | { tipo: 'defesa'; golpe: Golpe; lado?: LadoCorte }
  | { tipo: 'corrigirDefesa'; golpe: Golpe; lado?: LadoCorte }
  | { tipo: 'desfazerDefesa' }
  | { tipo: 'trocarArma'; arma: string }
  | { tipo: 'esperar'; cs: Cs }
  /** Para a espera em andamento (sem acordar). */
  | { tipo: 'pararEspera' }
  /** Acorda o controlador no instante `em`, sem travar a fila. */
  | { tipo: 'lembrar'; em: Cs; tag: string };

// ---------------------------------------------------------------------------
// O que o controlador recebe
// ---------------------------------------------------------------------------

export type Categoria = 'golpe' | 'deslocamento' | 'virar' | 'defesa' | 'troca' | 'cancelamento';

export type Detalhe =
  | { categoria: 'golpe'; golpe: Golpe; arma: string; nomeArma?: string; lado?: LadoCorte }
  | { categoria: 'deslocamento'; direcao: Vetor; tamanho: number }
  | { categoria: 'virar'; graus: number }
  | { categoria: 'defesa'; golpe?: Golpe; desfazendo: boolean }
  | { categoria: 'troca'; arma: string; nomeArma?: string }
  | { categoria: 'cancelamento'; cancelado: string };

export type Resultado = 'acertou' | 'raspao' | 'defendido' | 'errou';

export type Motivo =
  | { tipo: 'inicio' }
  | { tipo: 'percebe'; percepcao: number; categorias: Categoria[]; lado?: LadoCorte }
  | { tipo: 've'; percepcao: number; detalhes: Detalhe[] }
  | { tipo: 'parteLivre'; partes: Parte[] }
  | { tipo: 'acordou' }
  | { tipo: 'lembrete'; tag: string }
  | { tipo: 'resultado'; movimento: number; resultado: Resultado }
  | { tipo: 'defendeu' }
  | { tipo: 'atingido'; local: Local; gravidade: Gravidade };

export interface MovimentoVisto {
  id: number;
  tipo: string;
  rotulo: string;
  fase: string;
  /** Quando a fase atual termina. Infinity = segurando. */
  fimFase: Cs;
  partes: Parte[];
  /** Ataque ou defesa: contra que golpe. */
  golpe?: Golpe;
}

export interface PercepcaoVista {
  id: number;
  /** Início do que foi percebido. */
  inicio: Cs;
  percebidoEm: Cs;
  categorias: Categoria[];
  /** Só depois de ver o alvo. */
  vistoEm?: Cs;
  detalhes?: Detalhe[];
}

export interface Visao {
  t: Cs;
  motivos: Motivo[];
  eu: {
    id: string;
    pos: Vetor;
    direcao: Vetor;
    arma: string | null;
    partesLivres: Parte[];
    movimentos: MovimentoVisto[];
    /** Ações ainda na fila, na ordem. */
    fila: Acao[];
    ferimentos: { local: Local; nivel: Nivel }[];
  };
  inimigo: {
    id: string;
    nome: string;
    /** Posição até onde ele já foi visto. Nunca o que ainda não foi percebido. */
    pos: Vetor;
    arma: string | null;
    distancia: number;
    percepcoes: PercepcaoVista[];
  };
}

export interface Controlador {
  /** Devolve a nova fila de ações, ou undefined para manter a atual. */
  decidir(visao: Visao): Acao[] | undefined;
}
