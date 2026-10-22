# 🏗️ Guia de Arquitetura - RPG de Mesa no Computador

## 📋 Princípios de Organização

### Regras Fundamentais:
1. **Um arquivo = Uma responsabilidade** (Single Responsibility Principle)
2. **Separar lógica de apresentação** (código vs UI)
3. **Sistemas isolados e independentes** (baixo acoplamento)
4. **Interfaces claras entre sistemas** (contratos bem definidos)
5. **Nomenclatura descritiva e consistente**

---

## 📂 Estrutura de Pastas

```
src/
├── core/                      # Sistemas fundamentais
│   ├── Timeline.ts            # Sistema de timeline (tempo do jogo)
│   ├── EventBus.ts            # Sistema de eventos global
│   ├── GameLoop.ts            # Loop principal do jogo
│   └── StateManager.ts        # Persistência de estados
│
├── entities/                  # Entidades do jogo
│   ├── Entity.ts              # Classe base para todas entidades
│   ├── Character.ts           # Personagens (jogador + NPCs)
│   ├── Enemy.ts               # Inimigos específicos
│   ├── Player.ts              # Jogador
│   └── EntityFactory.ts       # Criador de entidades
│
├── systems/                   # Sistemas de gameplay
│   ├── movement/
│   │   ├── MovementSystem.ts      # Sistema de movimento
│   │   ├── PathFinding.ts         # A* pathfinding
│   │   └── NavigationMesh.ts      # Navmesh
│   │
│   ├── combat/
│   │   ├── CombatSystem.ts        # Gerenciador de combate
│   │   ├── DamageCalculator.ts    # Cálculos de dano
│   │   ├── HitDetection.ts        # Detecção de acertos
│   │   └── CriticalHits.ts        # Sistema de críticos
│   │
│   ├── actions/
│   │   ├── Action.ts              # Interface base de ações
│   │   ├── ActionRegistry.ts      # Registro de todas ações
│   │   ├── ActionExecutor.ts      # Execução de ações
│   │   └── actions/               # Ações específicas
│   │       ├── AttackAction.ts
│   │       ├── DefendAction.ts
│   │       ├── DodgeAction.ts
│   │       └── ...
│   │
│   ├── physics/
│   │   ├── PhysicsWorld.ts        # Mundo físico (Rapier)
│   │   ├── RagdollSystem.ts       # Sistema de ragdoll
│   │   ├── CollisionHandler.ts    # Tratamento de colisões
│   │   └── DismembermentSystem.ts # Desmembramento
│   │
│   ├── ai/
│   │   ├── AIController.ts        # Controlador de IA
│   │   ├── BehaviorTree.ts        # Árvore de comportamento
│   │   ├── PerceptionSystem.ts    # Sistema de percepção
│   │   └── DecisionMaker.ts       # Tomada de decisões
│   │
│   ├── conflict/
│   │   ├── ConflictDetector.ts    # Detecta conflitos
│   │   ├── ConflictResolver.ts    # Resolve conflitos
│   │   ├── ConflictTypes.ts       # Tipos de conflitos
│   │   └── PauseManager.ts        # Gerencia pausas
│   │
│   └── stats/
│       ├── StatsSystem.ts         # Sistema de atributos
│       ├── StatsCalculator.ts     # Cálculos derivados
│       ├── BuffDebuffManager.ts   # Buffs e debuffs
│       └── LevelingSystem.ts      # Sistema de níveis
│
├── rendering/                 # Renderização e gráficos
│   ├── SceneManager.ts        # Gerencia a cena Three.js
│   ├── CameraController.ts    # Controle de câmera
│   ├── LightingSystem.ts      # Sistema de iluminação
│   ├── EffectsManager.ts      # Efeitos visuais (sangue, etc)
│   └── AnimationController.ts # Controle de animações
│
├── ui/                        # Interface do usuário
│   ├── components/
│   │   ├── HUD.tsx                # HUD principal
│   │   ├── HealthBar.tsx          # Barra de vida
│   │   ├── ConflictDialog.tsx     # Dialog de conflitos
│   │   ├── ActionMenu.tsx         # Menu de ações
│   │   └── Timeline.tsx           # Timeline visual
│   │
│   ├── debug/
│   │   ├── DebugPanel.tsx         # Painel de debug
│   │   ├── StatsEditor.tsx        # Editor de stats
│   │   └── EntityInspector.tsx    # Inspetor de entidades
│   │
│   └── UIManager.ts           # Gerenciador de UI
│
├── models/                    # Modelos 3D e assets
│   ├── primitives/
│   │   ├── PrimitiveCharacter.ts  # Personagem com primitivas
│   │   ├── PrimitiveEnemy.ts      # Inimigos primitivos
│   │   └── GeometryFactory.ts     # Fábrica de geometrias
│   │
│   └── loaders/
│       ├── GLTFManager.ts         # Carregamento de modelos
│       └── AssetCache.ts          # Cache de assets
│
├── data/                      # Dados e configuracoes
│   ├── templates/
│   │   ├── characters/
│   │   │   ├── warrior.json
│   │   │   ├── mage.json
│   │   │   └── ...
│   │   │
│   │   ├── enemies/
│   │   │   ├── goblin.json
│   │   │   ├── orc.json
│   │   │   └── ...
│   │   │
│   │   └── actions/
│   │       ├── melee.json
│   │       ├── magic.json
│   │       └── ...
│   │
│   └── config/
│       ├── GameBalance.ts         # FONTE UNICA DE VERDADE - Balanceamento
│       ├── CombatVisuals.ts       # Configuracoes visuais de combate
│       ├── gameConfig.ts          # Configuracoes gerais
│       ├── physicsConfig.ts       # Configuracoes de fisica
│       └── balanceConfig.ts       # Valores de balanceamento (legado)
│
├── utils/                     # Utilitários
│   ├── Math.ts                # Funções matemáticas
│   ├── Random.ts              # Geração de números aleatórios
│   ├── Validation.ts          # Validações
│   └── Debug.ts               # Ferramentas de debug
│
├── types/                     # Definições de tipos
│   ├── Entity.types.ts
│   ├── Action.types.ts
│   ├── Combat.types.ts
│   ├── Physics.types.ts
│   └── Global.types.ts
│
└── tests/                     # Testes
    ├── scenarios/
    │   ├── SurroundedScenario.ts
    │   ├── BossFightScenario.ts
    │   └── ...
    │
    └── unit/
        ├── combat.test.ts
        ├── movement.test.ts
        └── ...
```

---

## 🎯 Convenções de Nomenclatura

### Arquivos:
```typescript
// PascalCase para classes
Entity.ts
CombatSystem.ts
ActionRegistry.ts

// camelCase para utilitários/funções
mathUtils.ts
randomGenerator.ts

// kebab-case para componentes React
conflict-dialog.tsx
health-bar.tsx

// UPPERCASE para constantes
GAME_CONFIG.ts
ACTION_TYPES.ts
```

### Classes e Interfaces:
```typescript
// Classes: PascalCase
class MovementSystem { }
class DamageCalculator { }

// Interfaces: PascalCase com 'I' opcional
interface Action { }
interface IEntity { }

// Types: PascalCase
type ActionType = 'attack' | 'defend';
type EntityState = { ... };

// Enums: PascalCase (chaves UPPERCASE)
enum ConflictType {
  ENEMY_SPOTTED = 'enemy_spotted',
  ATTACK_INCOMING = 'attack_incoming'
}
```

---

## 📝 Separação de Responsabilidades

### 1. **Sistema de Movimento** (`systems/movement/`)

**MovementSystem.ts:**
```typescript
// Responsabilidade: Gerenciar movimento de entidades
class MovementSystem {
  moveEntity(entity: Entity, target: Vector3): void
  stopEntity(entity: Entity): void
  updateMovement(deltaTime: number): void
}
```

**PathFinding.ts:**
```typescript
// Responsabilidade: Calcular caminhos
class PathFinding {
  findPath(start: Vector3, end: Vector3): Vector3[]
  isPathClear(start: Vector3, end: Vector3): boolean
}
```

**NÃO misturar:** Movimento com combate, física, ou IA

---

### 2. **Sistema de Ações** (`systems/actions/`)

**Action.ts (Interface base):**
```typescript
// Responsabilidade: Definir contrato de ações
interface Action {
  id: string;
  name: string;
  preparationTime: number;
  executionTime: number;
  recoveryTime: number;
  canBeInterrupted: boolean;
  
  onStart(entity: Entity): void;
  onExecute(entity: Entity, target?: Entity): void;
  onInterrupt?(entity: Entity): void;
}
```

**ActionRegistry.ts:**
```typescript
// Responsabilidade: Registrar e recuperar ações
class ActionRegistry {
  register(action: Action): void
  get(actionId: string): Action
  getAll(): Action[]
}
```

**ActionExecutor.ts:**
```typescript
// Responsabilidade: Executar ações na timeline
class ActionExecutor {
  execute(action: Action, entity: Entity, target?: Entity): void
  cancel(actionId: string): void
  canExecute(action: Action, entity: Entity): boolean
}
```

**actions/AttackAction.ts:**
```typescript
// Responsabilidade: Implementação específica de ataque
export const heavyAttack: Action = {
  id: 'heavy_attack',
  // ... implementação
}
```

**NÃO misturar:** Lógica de ação com UI, física, ou rendering

---

### 3. **Sistema de Combate** (`systems/combat/`)

**CombatSystem.ts:**
```typescript
// Responsabilidade: Orquestrar combate
class CombatSystem {
  startCombat(attacker: Entity, defender: Entity): void
  endCombat(combatId: string): void
  processCombatRound(deltaTime: number): void
}
```

**DamageCalculator.ts:**
```typescript
// Responsabilidade: APENAS cálculos de dano
class DamageCalculator {
  calculateDamage(attacker: Entity, defender: Entity, action: Action): number
  calculateCritical(baseDamage: number, critChance: number): number
  applyResistances(damage: number, defender: Entity): number
}
```

**HitDetection.ts:**
```typescript
// Responsabilidade: Detectar se ataque acertou
class HitDetection {
  checkHit(attacker: Entity, defender: Entity, action: Action): boolean
  raycastAttack(origin: Vector3, direction: Vector3): Entity | null
}
```

**NÃO misturar:** Cálculos com renderização, física direta, ou UI

---

### 4. **Sistema de Física** (`systems/physics/`)

**PhysicsWorld.ts:**
```typescript
// Responsabilidade: Wrapper do Rapier
class PhysicsWorld {
  step(deltaTime: number): void
  addRigidbody(entity: Entity): RigidBody
  removeRigidbody(entity: Entity): void
}
```

**RagdollSystem.ts:**
```typescript
// Responsabilidade: Ativar/desativar ragdoll
class RagdollSystem {
  enableRagdoll(entity: Entity): void
  disableRagdoll(entity: Entity): void
  applyForce(entity: Entity, force: Vector3): void
}
```

**DismembermentSystem.ts:**
```typescript
// Responsabilidade: Desmembrar entidades
class DismembermentSystem {
  dismemberLimb(entity: Entity, limb: LimbType): void
  canDismember(entity: Entity, limb: LimbType, damage: number): boolean
}
```

**NÃO misturar:** Física com lógica de jogo, combate, ou movimento

---

### 5. **Sistema de IA** (`systems/ai/`)

**AIController.ts:**
```typescript
// Responsabilidade: Coordenar IA de uma entidade
class AIController {
  update(entity: Entity, deltaTime: number): void
  setTarget(entity: Entity, target: Entity): void
  getBehavior(): BehaviorTree
}
```

**PerceptionSystem.ts:**
```typescript
// Responsabilidade: O que a IA "vê"
class PerceptionSystem {
  getVisibleEntities(entity: Entity): Entity[]
  canSee(observer: Entity, target: Entity): boolean
  detectThreats(entity: Entity): Entity[]
}
```

**DecisionMaker.ts:**
```typescript
// Responsabilidade: Escolher ações baseado em contexto
class DecisionMaker {
  chooseAction(entity: Entity, context: AIContext): Action
  evaluateThreat(entity: Entity, threat: Entity): number
}
```

**NÃO misturar:** IA com input do jogador, UI, ou combate direto

---

### 6. **Sistema de Conflitos** (`systems/conflict/`)

**ConflictDetector.ts:**
```typescript
// Responsabilidade: Detectar situações que pausam o jogo
class ConflictDetector {
  checkForConflicts(): ConflictEvent[]
  registerConflictType(type: ConflictType, detector: Function): void
}
```

**ConflictResolver.ts:**
```typescript
// Responsabilidade: Resolver conflitos quando jogador escolhe
class ConflictResolver {
  resolveConflict(conflict: ConflictEvent, choice: Action): void
  getSuggestedActions(conflict: ConflictEvent): Action[]
}
```

**PauseManager.ts:**
```typescript
// Responsabilidade: Controlar pausas do jogo
class PauseManager {
  pause(reason: string): void
  resume(): void
  isPaused(): boolean
}
```

**NÃO misturar:** Detecção com UI, resolução com timeline

---

### 7. **Sistema de Stats** (`systems/stats/`)

**StatsSystem.ts:**
```typescript
// Responsabilidade: Gerenciar atributos de entidades
class StatsSystem {
  getStats(entity: Entity): Stats
  modifyStat(entity: Entity, stat: string, value: number): void
  recalculateStats(entity: Entity): void
}
```

**StatsCalculator.ts:**
```typescript
// Responsabilidade: Calcular stats derivados
class StatsCalculator {
  calculateHP(constitution: number, level: number): number
  calculateDamage(strength: number, weaponDamage: number): number
  calculateCritChance(dexterity: number): number
}
```

**NÃO misturar:** Stats com combate direto, UI, ou física

---

## 🔗 Comunicação Entre Sistemas

### Usar EventBus para eventos globais:
```typescript
// ❌ ERRADO: Acoplamento direto
class CombatSystem {
  dealDamage(target: Entity, damage: number) {
    target.hp -= damage;
    uiManager.updateHealthBar(target); // ❌ Acoplado com UI
    soundManager.playHitSound();       // ❌ Acoplado com áudio
  }
}

// ✅ CORRETO: Desacoplado via eventos
class CombatSystem {
  dealDamage(target: Entity, damage: number) {
    target.hp -= damage;
    EventBus.emit('entityDamaged', { target, damage });
  }
}

// Outros sistemas escutam:
EventBus.on('entityDamaged', (data) => {
  uiManager.updateHealthBar(data.target);
});

EventBus.on('entityDamaged', (data) => {
  soundManager.playHitSound();
});
```

### Interfaces claras entre sistemas:
```typescript
// MovementSystem não conhece Timeline diretamente
interface ITimeline {
  scheduleAction(action: Action, delay: number): void;
}

class MovementSystem {
  constructor(private timeline: ITimeline) {}
  
  moveEntity(entity: Entity, target: Vector3) {
    const walkAction = createWalkAction(entity, target);
    this.timeline.scheduleAction(walkAction, 0);
  }
}
```

---

## 📊 Fluxo de Dados Típico

```
User Input (UI)
    ↓
ActionMenu escolhe "Heavy Attack"
    ↓
ActionExecutor.execute(heavyAttack, player, enemy)
    ↓
Timeline.scheduleAction() → agenda para T+1.5s
    ↓
[tempo passa...]
    ↓
Timeline.update() → executa ação
    ↓
heavyAttack.onExecute()
    ↓
CombatSystem.processDamage()
    ↓
DamageCalculator.calculateDamage()
    ↓
EventBus.emit('entityDamaged')
    ↓
├─ UIManager escuta → atualiza HP bar
├─ EffectsManager escuta → spawna sangue
└─ SoundManager escuta → toca som
```

---

## 🧪 Testes e Debug

### Cenários de teste em arquivos separados:
```typescript
// tests/scenarios/SurroundedScenario.ts
export function setupSurroundedScenario() {
  const player = EntityFactory.create('player');
  const enemy1 = EntityFactory.create('goblin');
  const enemy2 = EntityFactory.create('goblin');
  const enemy3 = EntityFactory.create('goblin');
  
  // Posiciona...
  // Agenda ações...
  
  return { player, enemies: [enemy1, enemy2, enemy3] };
}
```

### Debug por sistema:
```typescript
// utils/Debug.ts
class Debug {
  static movement = {
    showPaths: true,
    showNavmesh: false,
    logMovements: false
  };
  
  static combat = {
    showHitboxes: true,
    logDamage: true,
    showTrajectories: false
  };
  
  static physics = {
    showColliders: true,
    showRagdolls: false
  };
}
```

---

## ⚠️ Anti-Patterns (O que NÃO fazer)

### ❌ God Classes (classes que fazem tudo):
```typescript
// ❌ ERRADO
class GameManager {
  moveEntity() { }
  attack() { }
  updatePhysics() { }
  renderScene() { }
  playSound() { }
  saveGame() { }
  // ... 50 métodos diferentes
}
```

### ❌ Circular Dependencies:
```typescript
// ❌ ERRADO
// CombatSystem.ts
import { MovementSystem } from './MovementSystem';

// MovementSystem.ts
import { CombatSystem } from './CombatSystem';
// Circular!
```

### ❌ Misturar Camadas:
```typescript
// ❌ ERRADO: UI conhece física diretamente
// HealthBar.tsx
import { PhysicsWorld } from '../systems/physics/PhysicsWorld';

function HealthBar() {
  const force = physicsWorld.getForce(); // ❌ UI não deve acessar física
}
```

### ❌ Magic Numbers:
```typescript
// ❌ ERRADO
function calculateDamage() {
  return strength * 2.5 + 10; // O que é 2.5? E 10?
}

// ✅ CORRETO
const STRENGTH_MULTIPLIER = 2.5;
const BASE_DAMAGE = 10;

function calculateDamage() {
  return strength * STRENGTH_MULTIPLIER + BASE_DAMAGE;
}
```

---

## ✅ Checklist ao Criar Novo Sistema

Antes de criar um novo arquivo/sistema, pergunte:

- [ ] Qual é a ÚNICA responsabilidade deste arquivo?
- [ ] Ele depende de outros sistemas? (minimize dependências)
- [ ] Outros sistemas precisam conhecê-lo? (use interfaces/eventos)
- [ ] Onde ele se encaixa na estrutura de pastas?
- [ ] O nome é claro e descritivo?
- [ ] Posso testá-lo isoladamente?
- [ ] Ele tem magic numbers? (mova para config)
- [ ] Ele mistura lógica com apresentação? (separe)

---

## 🎯 Exemplo Prático: Adicionar Nova Ação

**1. Criar a ação:**
```typescript
// src/systems/actions/actions/ShieldBashAction.ts
import { Action } from '../Action';

export const shieldBash: Action = {
  id: 'shield_bash',
  name: 'Shield Bash',
  preparationTime: 0.8,
  executionTime: 0.2,
  recoveryTime: 0.5,
  canBeInterrupted: true,
  
  onStart: (entity) => {
    // Lógica específica
  },
  
  onExecute: (entity, target) => {
    // Lógica específica
  }
};
```

**2. Registrar:**
```typescript
// src/systems/actions/ActionRegistry.ts
import { shieldBash } from './actions/ShieldBashAction';

ActionRegistry.register(shieldBash);
```

**3. Adicionar ao template (se for habilidade de classe):**
```json
// src/data/templates/characters/warrior.json
{
  "abilities": ["heavy_attack", "shield_bash"]
}
```

**4. Testar:**
```typescript
// tests/unit/shieldBash.test.ts
test('Shield bash stuns enemy', () => {
  const warrior = EntityFactory.create('warrior');
  const enemy = EntityFactory.create('goblin');
  
  ActionExecutor.execute(shieldBash, warrior, enemy);
  
  expect(enemy.status).toContain('stunned');
});
```

**Pronto!** Sistema modular e organizado.

---

## 📚 Resumo

**Princípios-chave:**
1. **Um arquivo = Uma coisa**
2. **Sistemas conversam via eventos ou interfaces**
3. **Lógica separada de apresentação**
4. **Nomenclatura consistente**
5. **Testável e debugável**

**Resultado:**
- ✅ Código fácil de entender
- ✅ Fácil adicionar features
- ✅ Fácil encontrar bugs
- ✅ Múltiplos devs podem trabalhar sem conflitos
- ✅ Fácil testar sistemas isoladamente

---

**Use este guia como referencia ao criar qualquer novo arquivo no projeto!**

---

## SISTEMA DE CONFIGURACAO CENTRALIZADO (GameBalance.ts)

O arquivo `src/game/config/GameBalance.ts` e a **FONTE UNICA DE VERDADE** para todos os valores de balanceamento do jogo.

### Como Modificar Valores do Jogo

Para alterar valores de ataques, defesa, dano, tempo ou qualquer parametro de combate, edite **APENAS** o arquivo `GameBalance.ts`.

### Estrutura do GameBalance.ts

```typescript
// CONFIGURACAO DE ENTIDADES
ENTITY_DEFAULTS = {
  stats: {
    hp: 100,        // Vida inicial
    maxHp: 100,     // Vida maxima
    vel: 50,        // Velocidade (0-100)
    hab: 50,        // Habilidade (0-100)
    agi: 50,        // Agilidade (0-100)
    for: 50,        // Forca (0-100)
    res: 50,        // Resistencia (0-100)
    per: 50,        // Percepcao (0-100)
    speed: 5,       // Velocidade de movimento (metros/turno)
  },
  size: 1.8,        // Altura em metros
  radius: 0.4,      // Raio de ocupacao
}

// CONFIGURACAO DE ATAQUES (Sistema Tatico)
SWORD_ATTACKS = {
  cut: {
    baseTimeMs: 320,    // Tempo base em ms
    baseDamage: 22,     // Dano base
    icWeights: { vel: 0.15, hab: 0.20, agi: 0.10, for: 0.05 },
    // ... outros parametros
  },
  thrust: {
    baseTimeMs: 380,
    baseDamage: 22,
    // ...
  },
}

// CONFIGURACAO DE DEFESAS
DEFENSES = {
  parry: {
    baseTimeMs: 150,    // Tempo para aparar
    icWeights: { vel: 0.10, hab: 0.25, agi: 0.10, for: 0.05 },
    // ...
  },
  dodge: {
    baseTimeMs: 180,    // Tempo para esquivar
    icWeights: { vel: 0.10, hab: 0.05, agi: 0.35, for: 0.00 },
    // ...
  },
}

// CONFIGURACAO DE DANO
DAMAGE_CONFIG = {
  unarmedBaseDamage: 5,     // Dano desarmado
  criticalMultiplier: 2.0,  // Multiplicador de critico
  maxArmorReduction: 0.8,   // Reducao maxima de armadura (80%)
  strengthDivisor: 50,      // FOR / este valor = modificador
  d20StatDivisor: 10,       // STAT / este valor = modificador d20
  fall: {
    minHeight: 3,           // Altura minima para dano de queda
    damagePerMeter: 10,     // Dano por metro
    maxAgilityReduction: 0.5,
  },
}

// CONFIGURACAO DE TEMPO
TIME_CONFIG = {
  baseTimes: {
    move: 1000,      // Movimento
    attack: 500,     // Ataque generico
    defend: 150,     // Defesa generica
    wait: 0,         // Esperar
    use_item: 800,   // Usar item
    special: 1000,   // Habilidade especial
  },
  minMultiplier: 0.1,   // Mais rapido possivel
  maxMultiplier: 1.2,   // Mais lento possivel
  d100: {
    minVariation: -49,
    maxVariation: 50,
    minFinalTime: 50,   // Tempo minimo final
  },
}

// CONFIGURACAO DE COMBATE
COMBAT_CONFIG = {
  defaultAttackRange: 2.0,  // Alcance padrao (metros)
  dice: {
    d20Sides: 20,
    criticalValue: 20,      // Critico em 20
    fumbleValue: 1,         // Fumble em 1
  },
  chances: {
    baseHitChance: 50,      // Chance base de acerto
    minHitChance: 5,
    maxHitChance: 95,
    baseCritChance: 5,
    // ...
  },
  perceptionModifyPenalty: 0.30,  // Penalidade por modificar apos percepcao
  executionThreshold: 0.20,       // HP para execucao
  counterDamagePercent: 0.50,     // Dano de contra-ataque
}

// CONFIGURACAO DE PERCEPCAO
PERCEPTION_CONFIG = {
  baseDifficulty: 50,
  bonusPerPoint: 1,
  movementModifier: -20,      // Movimento mais facil de perceber
  distanceModifierPerMeter: 5,
  minDifficulty: 10,
  maxDifficulty: 90,
}
```

### Arquivos que Importam de GameBalance.ts

- `config/CombatVisuals.ts` - Adiciona dados visuais (icones, cores)
- `utils/timeCalculator.ts` - Calcula tempos de acoes
- `combat/DamageCalculator.ts` - Calcula dano
- `combat/AttackTypes.ts` - Tipos de ataque legados
- `combat/CombatSystem.ts` - Sistema principal de combate

### Exemplo: Alterar Dano do Corte

```typescript
// Em GameBalance.ts, encontre SWORD_ATTACKS.cut e modifique:
cut: {
  baseTimeMs: 320,
  baseDamage: 30,  // Era 22, agora e 30
  // ...
}
```

Todos os sistemas que usam o dano do corte serao automaticamente atualizados.