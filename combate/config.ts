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
  /** Distância da linha a partir da qual o golpe passa ao lado. */
  distanciaDaLinha: number;
  /** Realinhar na versão leve. */
  realinharLeve: number;
  /** Ver o alvo = Mínimo × (base + dado) ÷ divisor. */
  percepcao: { base: number; divisor: number; lados: number };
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
  distanciaDaLinha: 0.5,
  realinharLeve: 4,
  percepcao: { base: 15, divisor: 10, lados: 10 },
  limiteCs: 6000,
};

export type ConfigParcial = Partial<Omit<Config, 'escolhas'>> & { escolhas?: Partial<Config['escolhas']> };

export const comConfig = (parcial?: ConfigParcial): Config => ({
  ...CONFIG_PADRAO,
  ...parcial,
  escolhas: { ...CONFIG_PADRAO.escolhas, ...parcial?.escolhas },
});
