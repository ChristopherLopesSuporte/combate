/**
 * =============================================================================
 * GAME BALANCE - CONFIGURACAO CENTRALIZADA DE BALANCEAMENTO
 * =============================================================================
 *
 * FONTE UNICA DE VERDADE para todos os valores de balanceamento do jogo.
 * Todos os outros arquivos devem importar valores daqui.
 *
 * Para modificar valores do jogo, edite APENAS este arquivo.
 *
 * Estrutura:
 * - ENTITY_DEFAULTS: Valores padrao para entidades
 * - ATTACK_CONFIG: Configuracoes de ataques
 * - DEFENSE_CONFIG: Configuracoes de defesas
 * - DAMAGE_CONFIG: Configuracoes de dano
 * - TIME_CONFIG: Configuracoes de tempo
 * - COMBAT_CONFIG: Configuracoes gerais de combate
 * - PERCEPTION_CONFIG: Configuracoes de percepcao
 */

// =============================================================================
// TIPOS
// =============================================================================

/** Pesos para calculo do IC (Indice de Combate) */
export interface ICWeights {
  vel: number;
  hab: number;
  agi: number;
  for: number;
}

/** Configuracao de um tipo de ataque */
export interface AttackTypeConfig {
  /** Nome em ingles */
  name: string;
  /** Nome em portugues */
  namePt: string;
  /** Descricao */
  description: string;
  /** Tempo base em milissegundos */
  baseTimeMs: number;
  /** Dano base */
  baseDamage: number;
  /** Multiplicador de dano */
  damageMultiplier: number;
  /** Pesos para calculo do IC */
  icWeights: ICWeights;
  /** Custo de stamina */
  staminaCost: number;
  /** Modificador de chance de acerto (%) */
  hitModifier: number;
  /** Modificador de chance de critico (%) */
  critModifier: number;
  /** Tipo de dano */
  damageType: 'slashing' | 'piercing' | 'bludgeoning' | 'magical' | 'elemental';
  /** Pode ser aparado */
  canBeParried: boolean;
  /** Pode ser esquivado */
  canBeDodged: boolean;
  /** Forca de empurrao (0-1) */
  knockbackForce: number;
}

/** Configuracao de um tipo de defesa */
export interface DefenseTypeConfig {
  /** Nome em ingles */
  name: string;
  /** Nome em portugues */
  namePt: string;
  /** Descricao */
  description: string;
  /** Tempo base em milissegundos */
  baseTimeMs: number;
  /** Pesos para calculo do IC */
  icWeights: ICWeights;
  /** Custo de stamina */
  staminaCost: number;
  /** Bonus na chance de sucesso (%) */
  successBonus: number;
}

// =============================================================================
// CONFIGURACAO DE ENTIDADES
// =============================================================================

/**
 * Valores padrao para estatisticas de entidades
 * Usados quando uma entidade e criada sem stats especificados
 */
export const ENTITY_DEFAULTS = {
  /** Estatisticas base */
  stats: {
    hp: 100,
    maxHp: 100,
    vel: 50,
    hab: 50,
    agi: 50,
    for: 50,
    res: 50,
    per: 50,
    speed: 5,
  },

  /** Tamanho padrao (altura em metros) */
  size: 1.8,

  /** Raio de ocupacao (metros) */
  radius: 0.4,
} as const;

// =============================================================================
// CONFIGURACAO DE ATAQUES
// =============================================================================

/**
 * Ataques do sistema tatico (espada)
 * Estes sao os ataques principais do jogo
 */
export const SWORD_ATTACKS: Record<'cut' | 'thrust', AttackTypeConfig> = {
  cut: {
    name: 'Cut',
    namePt: 'Corte',
    description: 'Ataque cortante em arco',
    baseTimeMs: 320,
    baseDamage: 22,
    damageMultiplier: 1.0,
    icWeights: { vel: 0.15, hab: 0.20, agi: 0.10, for: 0.05 },
    staminaCost: 12,
    hitModifier: 5,
    critModifier: 5,
    damageType: 'slashing',
    canBeParried: true,
    canBeDodged: true,
    knockbackForce: 0.3,
  },
  thrust: {
    name: 'Thrust',
    namePt: 'Estocada',
    description: 'Ataque perfurante direto',
    baseTimeMs: 380,
    baseDamage: 22,
    damageMultiplier: 0.9,
    icWeights: { vel: 0.15, hab: 0.20, agi: 0.10, for: 0.05 },
    staminaCost: 12,
    hitModifier: 5,
    critModifier: 15,
    damageType: 'piercing',
    canBeParried: true,
    canBeDodged: true,
    knockbackForce: 0.1,
  },
};

/**
 * Ataques legados (para compatibilidade)
 * @deprecated Use SWORD_ATTACKS para novos componentes
 */
export const LEGACY_ATTACKS: Record<string, AttackTypeConfig> = {
  jab: {
    name: 'Jab',
    namePt: 'Jab',
    description: 'Ataque rapido com metade do dano',
    baseTimeMs: 150,
    baseDamage: 10,
    damageMultiplier: 0.5,
    icWeights: { vel: 0.40, hab: 0.20, agi: 0.10, for: 0.00 },
    staminaCost: 5,
    hitModifier: 10,
    critModifier: -5,
    damageType: 'bludgeoning',
    canBeParried: true,
    canBeDodged: true,
    knockbackForce: 0.1,
  },
  direto: {
    name: 'Direct',
    namePt: 'Direto',
    description: 'Ataque direto padrao',
    baseTimeMs: 500,
    baseDamage: 15,
    damageMultiplier: 1.0,
    icWeights: { vel: 0.30, hab: 0.30, agi: 0.10, for: 0.00 },
    staminaCost: 10,
    hitModifier: 0,
    critModifier: 0,
    damageType: 'bludgeoning',
    canBeParried: true,
    canBeDodged: true,
    knockbackForce: 0.2,
  },
  normal: {
    name: 'Normal Attack',
    namePt: 'Ataque Normal',
    description: 'Ataque padrao com dano completo',
    baseTimeMs: 300,
    baseDamage: 15,
    damageMultiplier: 1.0,
    icWeights: { vel: 0.30, hab: 0.30, agi: 0.10, for: 0.00 },
    staminaCost: 10,
    hitModifier: 0,
    critModifier: 0,
    damageType: 'slashing',
    canBeParried: true,
    canBeDodged: true,
    knockbackForce: 0.2,
  },
  heavy: {
    name: 'Heavy Attack',
    namePt: 'Ataque Pesado',
    description: 'Ataque lento mas devastador',
    baseTimeMs: 500,
    baseDamage: 25,
    damageMultiplier: 1.5,
    icWeights: { vel: 0.20, hab: 0.30, agi: 0.10, for: 0.10 },
    staminaCost: 20,
    hitModifier: -10,
    critModifier: 10,
    damageType: 'slashing',
    canBeParried: true,
    canBeDodged: true,
    knockbackForce: 0.5,
  },
  slash: {
    name: 'Slash',
    namePt: 'Corte Largo',
    description: 'Ataque cortante em arco amplo',
    baseTimeMs: 350,
    baseDamage: 18,
    damageMultiplier: 1.1,
    icWeights: { vel: 0.25, hab: 0.25, agi: 0.10, for: 0.05 },
    staminaCost: 15,
    hitModifier: 5,
    critModifier: 5,
    damageType: 'slashing',
    canBeParried: true,
    canBeDodged: true,
    knockbackForce: 0.3,
  },
  smash: {
    name: 'Smash',
    namePt: 'Esmagamento',
    description: 'Ataque contundente poderoso',
    baseTimeMs: 450,
    baseDamage: 22,
    damageMultiplier: 1.3,
    icWeights: { vel: 0.15, hab: 0.20, agi: 0.05, for: 0.15 },
    staminaCost: 18,
    hitModifier: -5,
    critModifier: 0,
    damageType: 'bludgeoning',
    canBeParried: false,
    canBeDodged: true,
    knockbackForce: 0.6,
  },
  special: {
    name: 'Special',
    namePt: 'Especial',
    description: 'Habilidade especial',
    baseTimeMs: 400,
    baseDamage: 20,
    damageMultiplier: 1.2,
    icWeights: { vel: 0.20, hab: 0.30, agi: 0.10, for: 0.00 },
    staminaCost: 25,
    hitModifier: 0,
    critModifier: 10,
    damageType: 'magical',
    canBeParried: false,
    canBeDodged: true,
    knockbackForce: 0.4,
  },
};

// =============================================================================
// CONFIGURACAO DE DEFESAS
// =============================================================================

/**
 * Defesas do sistema tatico
 */
export const DEFENSES: Record<'parry' | 'dodge', DefenseTypeConfig> = {
  parry: {
    name: 'Parry',
    namePt: 'Aparar',
    description: 'Bloqueia ataque inimigo com arma',
    baseTimeMs: 150,
    icWeights: { vel: 0.10, hab: 0.25, agi: 0.10, for: 0.05 },
    staminaCost: 8,
    successBonus: 10,
  },
  dodge: {
    name: 'Dodge',
    namePt: 'Esquiva',
    description: 'Desvia do ataque inimigo',
    baseTimeMs: 180,
    icWeights: { vel: 0.10, hab: 0.05, agi: 0.35, for: 0.00 },
    staminaCost: 10,
    successBonus: 5,
  },
};

// =============================================================================
// CONFIGURACAO DE DANO
// =============================================================================

export const DAMAGE_CONFIG = {
  /** Dano base para ataques desarmados */
  unarmedBaseDamage: 5,

  /** Multiplicador de critico padrao */
  criticalMultiplier: 2.0,

  /** Reducao maxima de armadura (% do dano) */
  maxArmorReduction: 0.8,

  /** Formula de dano por queda */
  fall: {
    /** Altura minima para causar dano (metros) */
    minHeight: 3,
    /** Dano por metro acima do minimo */
    damagePerMeter: 10,
    /** Reducao maxima por agilidade */
    maxAgilityReduction: 0.5,
  },

  /** Modificador de forca: FOR / este valor */
  strengthDivisor: 50,

  /** Modificador de d20: STAT / este valor */
  d20StatDivisor: 10,
} as const;

// =============================================================================
// CONFIGURACAO DE TEMPO
// =============================================================================

export const TIME_CONFIG = {
  /** Tempos base por tipo de acao (ms) */
  baseTimes: {
    move: 1000,
    attack: 500,
    defend: 150,
    wait: 0,
    use_item: 800,
    special: 1000,
  },

  /** Pesos de atributos por tipo de acao */
  attributeWeights: {
    move: { vel: 0.40, hab: 0.00, agi: 0.20, for: 0.00 },
    attack: { vel: 0.30, hab: 0.30, agi: 0.10, for: 0.00 },
    defend: { vel: 0.30, hab: 0.00, agi: 0.40, for: 0.00 },
    wait: { vel: 0.00, hab: 0.00, agi: 0.00, for: 0.00 },
    use_item: { vel: 0.20, hab: 0.20, agi: 0.00, for: 0.00 },
    special: { vel: 0.20, hab: 0.30, agi: 0.10, for: 0.00 },
  },

  /** Multiplicador minimo (mais rapido possivel) */
  minMultiplier: 0.1,

  /** Multiplicador maximo (mais lento possivel) */
  maxMultiplier: 1.2,

  /** Variacao do d100 */
  d100: {
    /** Valor minimo da variacao */
    minVariation: -49,
    /** Valor maximo da variacao */
    maxVariation: 50,
    /** Tempo minimo final (ms) */
    minFinalTime: 50,
  },
} as const;

// =============================================================================
// CONFIGURACAO DE COMBATE
// =============================================================================

export const COMBAT_CONFIG = {
  /** Alcance padrao de ataque (metros) */
  defaultAttackRange: 2.0,

  /** Dados de rolagem */
  dice: {
    /** Lados do dado de ataque/defesa */
    d20Sides: 20,
    /** Valor para critico */
    criticalValue: 20,
    /** Valor para fumble */
    fumbleValue: 1,
  },

  /** Chances base */
  chances: {
    /** Chance base de acerto (%) */
    baseHitChance: 50,
    /** Chance minima de acerto (%) */
    minHitChance: 5,
    /** Chance maxima de acerto (%) */
    maxHitChance: 95,
    /** Chance base de critico (%) */
    baseCritChance: 5,
    /** Chance minima de critico (%) */
    minCritChance: 1,
    /** Chance maxima de critico (%) */
    maxCritChance: 30,
    /** Chance base de defesa (%) */
    baseDefenseChance: 30,
    /** Chance minima de defesa (%) */
    minDefenseChance: 10,
    /** Chance maxima de defesa (%) */
    maxDefenseChance: 80,
  },

  /** Penalidade por modificar acao apos percepcao (%) */
  perceptionModifyPenalty: 0.30,

  /** Threshold de HP para execucao (%) */
  executionThreshold: 0.20,

  /** Dano de contra-ataque (% do original) */
  counterDamagePercent: 0.50,
} as const;

// =============================================================================
// CONFIGURACAO DE PERCEPCAO
// =============================================================================

export const PERCEPTION_CONFIG = {
  /** Dificuldade base do teste */
  baseDifficulty: 50,

  /** Bonus por ponto de percepcao */
  bonusPerPoint: 1,

  /** Modificador para movimento (mais facil de perceber) */
  movementModifier: -20,

  /** Modificador por metro de distancia (mais dificil) */
  distanceModifierPerMeter: 5,

  /** Dificuldade minima */
  minDifficulty: 10,

  /** Dificuldade maxima */
  maxDifficulty: 90,
} as const;

// =============================================================================
// COMBOS (Sistema futuro)
// =============================================================================

export const COMBO_CONFIG = {
  /** Definicoes de combos */
  combos: [
    {
      name: 'Jab Duplo',
      sequence: ['jab', 'jab'],
      bonusDamage: 10,
      bonusSpeed: 5,
      maxTimeBetweenMs: 500,
    },
    {
      name: 'Combo Basico',
      sequence: ['jab', 'normal', 'heavy'],
      bonusDamage: 25,
      bonusSpeed: 0,
      maxTimeBetweenMs: 600,
    },
    {
      name: 'Rajada Rapida',
      sequence: ['jab', 'jab', 'thrust'],
      bonusDamage: 20,
      bonusSpeed: 10,
      maxTimeBetweenMs: 400,
    },
    {
      name: 'Golpe Devastador',
      sequence: ['normal', 'slash', 'heavy'],
      bonusDamage: 35,
      bonusSpeed: -5,
      maxTimeBetweenMs: 700,
    },
  ],
} as const;

// =============================================================================
// FUNCOES UTILITARIAS
// =============================================================================

/**
 * Obtem configuracao de ataque por nome
 */
export function getAttackConfig(attackType: string): AttackTypeConfig | undefined {
  // Primeiro verifica ataques taticos
  if (attackType in SWORD_ATTACKS) {
    return SWORD_ATTACKS[attackType as keyof typeof SWORD_ATTACKS];
  }
  // Aliases
  if (attackType === 'corte') return SWORD_ATTACKS.cut;
  if (attackType === 'estocada') return SWORD_ATTACKS.thrust;
  // Ataques legados
  return LEGACY_ATTACKS[attackType];
}

/**
 * Obtem configuracao de defesa por nome
 */
export function getDefenseConfig(defenseType: string): DefenseTypeConfig | undefined {
  if (defenseType in DEFENSES) {
    return DEFENSES[defenseType as keyof typeof DEFENSES];
  }
  // Aliases
  if (defenseType === 'aparar') return DEFENSES.parry;
  if (defenseType === 'esquiva') return DEFENSES.dodge;
  return undefined;
}

/**
 * Obtem tempo base de um ataque
 */
export function getAttackBaseTime(attackType: string): number {
  const config = getAttackConfig(attackType);
  return config?.baseTimeMs ?? TIME_CONFIG.baseTimes.attack;
}

/**
 * Obtem tempo base de uma defesa
 */
export function getDefenseBaseTime(defenseType: string): number {
  const config = getDefenseConfig(defenseType);
  return config?.baseTimeMs ?? TIME_CONFIG.baseTimes.defend;
}

/**
 * Obtem dano base de um ataque
 */
export function getAttackBaseDamage(attackType: string): number {
  const config = getAttackConfig(attackType);
  return config?.baseDamage ?? DAMAGE_CONFIG.unarmedBaseDamage;
}

/**
 * Obtem pesos IC de um ataque
 */
export function getAttackICWeights(attackType: string): ICWeights {
  const config = getAttackConfig(attackType);
  return config?.icWeights ?? TIME_CONFIG.attributeWeights.attack;
}

/**
 * Obtem pesos IC de uma defesa
 */
export function getDefenseICWeights(defenseType: string): ICWeights {
  const config = getDefenseConfig(defenseType);
  return config?.icWeights ?? TIME_CONFIG.attributeWeights.defend;
}

// =============================================================================
// EXPORTACAO PARA COMPATIBILIDADE
// =============================================================================

/** Todos os ataques (taticos + legados) combinados */
export const ALL_ATTACKS = {
  ...SWORD_ATTACKS,
  ...LEGACY_ATTACKS,
} as const;

/** Tipos de ataque disponiveis */
export type SwordAttackType = keyof typeof SWORD_ATTACKS;
export type LegacyAttackType = keyof typeof LEGACY_ATTACKS;
export type DefenseType = keyof typeof DEFENSES;

export default {
  ENTITY_DEFAULTS,
  SWORD_ATTACKS,
  LEGACY_ATTACKS,
  ALL_ATTACKS,
  DEFENSES,
  DAMAGE_CONFIG,
  TIME_CONFIG,
  COMBAT_CONFIG,
  PERCEPTION_CONFIG,
  COMBO_CONFIG,
};
