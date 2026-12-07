import type { Local } from './tipos.ts';

export type Versao = 'leve' | 'complexa';

export interface Config {
  /** As cinco ESCOLHAS do documento. Padrão: complexa. */
  escolhas: {
    tabuleiro: Versao;
    corrida: Versao;
    realinhar: Versao;
    ladoCorte: Versao;
    niveisFerimento: Versao;
  };
  arena: { largura: number; altura: number };
  /** Metade do corpo, para paredes e espaço de ataque. */
  meioCorpo: number;
  /** Distância da linha a partir da qual o golpe passa ao lado. */
  distanciaDaLinha: number;
  /** Espessura do corpo (quanto a ponta anda para atravessar). */
  espessuraCorpo: number;
  /** Ferimento: armação e retomada em % do normal. */
  ferimentoPct: { leve: number; serio: number; grave: number };
  /** Realinhar na versão leve. */
  realinharLeve: number;
  /** Ver o alvo = Mínimo × (base + dado) ÷ divisor. */
  percepcao: { base: number; divisor: number; lados: number };
  /** d10 → local. Faixas de "até". */
  locais: { ate: number; local: Local }[];
  /** Para de simular depois disso. */
  limiteCs: number;
}

export const CONFIG_PADRAO: Config = {
  escolhas: {
    tabuleiro: 'complexa',
    corrida: 'complexa',
    realinhar: 'complexa',
    ladoCorte: 'complexa',
    niveisFerimento: 'complexa',
  },
  // [SUPOSIÇÃO do prompt] Arena de 20 x 10 com paredes.
  arena: { largura: 20, altura: 10 },
  meioCorpo: 0.5,
  distanciaDaLinha: 0.5,
  espessuraCorpo: 0.5,
  ferimentoPct: { leve: 110, serio: 125, grave: 150 },
  realinharLeve: 4,
  percepcao: { base: 15, divisor: 10, lados: 10 },
  locais: [
    { ate: 5, local: 'tronco' },
    { ate: 7, local: 'braco' },
    { ate: 9, local: 'perna' },
    { ate: 10, local: 'cabeca' },
  ],
  limiteCs: 6000,
};

export type ConfigParcial = Partial<Omit<Config, 'escolhas'>> & { escolhas?: Partial<Config['escolhas']> };

export const comConfig = (parcial?: ConfigParcial): Config => ({
  ...CONFIG_PADRAO,
  ...parcial,
  escolhas: { ...CONFIG_PADRAO.escolhas, ...parcial?.escolhas },
});
