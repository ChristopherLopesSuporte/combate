# Mesa Virtual 3D para RPG — Especificação

Documento de especificação para construir uma mesa virtual (virtual tabletop) 3D que roda no navegador, inspirada no Turnip Works: o mestre cria uma mesa, compartilha um link e os jogadores entram sem conta e sem instalar nada.

> Este documento foi escrito para servir de base ao Claude Code. A seção 12 traz o prompt inicial e as regras de trabalho.

> **Neste repositório:** a mesa fica em `/map`. `shared/` está na raiz do app, o cliente em `src/map/` e os testes em `tests/`. O servidor (Etapa 2) ainda não existe.

---

## 1. Visão geral

- **O que é:** mesa de RPG online com cenário 3D, peças arrastáveis e dados com física.
- **Quem usa:** um mestre (GM) e de 1 a 8 jogadores por mesa.
- **Como entra:** pelo link da mesa. Sem cadastro, só um apelido.
- **Onde roda:** navegador desktop (Chrome, Firefox, Edge, Safari). Celular e tablet em fase posterior.
- **Código:** aberto, com licença a definir (ver seção 11).

---

## 2. Regra central: cada quadrado = 50 cm

Esta é a regra de escala de todo o sistema. Qualquer medida, movimento, tamanho de peça ou mapa deve respeitá-la.

| Item | Valor |
|---|---|
| Tamanho do quadrado (célula) | **0,5 m (50 cm) × 0,5 m** |
| Unidade do motor 3D | **1 unidade = 1 metro** |
| Célula em unidades do motor | `CELL_SIZE = 0.5` |
| Altura de um "andar" de elevação | 0,5 m (1 célula de altura) |
| Eixos | X e Z formam o plano da mesa; Y é a altura |

### 2.1 Constantes (fonte única da verdade)

Todo o código deve importar estas constantes de um único arquivo (`shared/scale.ts`). Nenhum número mágico como `0.5` ou `50` pode aparecer espalhado pelo projeto.

```ts
export const CELL_SIZE_M = 0.5;          // 1 quadrado = 50 cm
export const CELL_SIZE_CM = 50;
export const CELL_HEIGHT_M = 0.5;        // 1 nível de elevação = 50 cm

export const cellToWorld = (c: number) => (c + 0.5) * CELL_SIZE_M; // centro da célula
export const worldToCell = (w: number) => Math.floor(w / CELL_SIZE_M);
export const cellsToMeters = (cells: number) => cells * CELL_SIZE_M;
export const metersToCells = (m: number) => Math.round(m / CELL_SIZE_M);
```

### 2.2 Posições na rede e no estado

- Posições de peças **sempre em coordenadas de célula (inteiros)**: `{ cx, cz, level }`.
- Coordenadas em metros (decimais) só existem no cliente, para renderizar e animar.
- Isso evita erro de arredondamento e diferença entre jogadores.
- Peças podem ter um deslocamento livre dentro da célula apenas em "modo livre" (opcional, fase 3).

### 2.3 Tamanho das peças (pegada na grade)

| Categoria | Pegada | Medida no chão |
|---|---|---|
| Miúdo | 1 célula (várias por célula, opcional) | até 0,5 m |
| Médio (humano, elfo, anão) | 1 × 1 | 0,5 × 0,5 m |
| Grande (cavalo, ogro) | 2 × 2 | 1,0 × 1,0 m |
| Enorme (gigante) | 3 × 3 | 1,5 × 1,5 m |
| Colossal (dragão antigo) | 4 × 4 | 2,0 × 2,0 m |

Referências visuais: uma pessoa de 1,7 m tem cerca de 3,4 quadrados de altura. O modelo 3D de uma peça Média deve caber em um quadrado de 50 cm de largura.

### 2.4 Distância e movimento

- Distância real = `células × 0,5 m`. A régua mostra metros e quadrados (ex.: "6 m / 12 quadrados").
- Velocidade de movimento deve poder ser configurada em metros ou em quadrados (ex.: 6 m = 12 quadrados).
- Regra de diagonal configurável pelo mestre:
  1. **Chebyshev:** diagonal custa 1 quadrado.
  2. **Alternada:** diagonais custam 1, 2, 1, 2… quadrados.
  3. **Euclidiana:** distância em linha reta, arredondada.
- Alcance de ataques, magias e áreas (cone, círculo, linha) usa a mesma conversão. Um círculo de 3 m de raio cobre 6 quadrados de raio.

### 2.5 Mapa e mesa

- Cada mapa é uma grade de `largura × altura` em quadrados. Exemplo: 40 × 30 quadrados = 20 × 15 m.
- Imagens de mapa importadas devem ser ajustadas ao tamanho de quadrado (ferramenta de calibração: o mestre marca dois pontos distantes N quadrados e o sistema calcula a escala).
- Linhas da grade desenhadas a cada 0,5 m, ligáveis e desligáveis.

### 2.6 Dados e escala

Dados reais têm cerca de 1,6 cm, bem menores que um quadrado de 50 cm. Para ficarem legíveis, os dados usam **escala de apresentação**: aresta de 8 a 12 cm (configurável em `DICE_SCALE`). Eles rolam em uma bandeja própria (ver seção 7) e não ocupam a grade.

---

## 3. Funcionalidades

### Fase 1 — MVP (mesa jogável)

- Criar mesa (nome, sem conta) e gerar link de convite.
- Entrar na mesa com apelido (como mestre ou jogador).
- Mapa plano com grade de 50 cm e câmera orbital (girar, zoom, mover).
- Peças (tokens) com modelo simples, arrastar com encaixe na grade.
- Sincronização em tempo real entre todos.
- Régua de distância em metros e quadrados.
- Dados d4, d6, d8, d10, d12, d20, d100 com física e resultado igual para todos.
- Chat com rolagens no histórico.

### Fase 2 — Jogo completo

- Tamanhos de peça (Médio, Grande, Enorme, Colossal).
- Importar imagem de mapa com calibração de escala.
- Elevação (níveis de 50 cm), paredes e obstáculos simples.
- Névoa de guerra e visão por peça (o mestre revela áreas).
- Iniciativa e ordem de turno.
- Fichas simples de personagem (nome, vida, condições).
- Marcadores de área (cone, círculo, linha) com medidas em metros.
- Salvar e carregar campanhas (exportar/importar JSON).

### Fase 3 — Acabamento

- Camada de regras plugável para sistemas diferentes de RPG.
- Modelos 3D para peças, cenário e dados personalizados.
- Música e efeitos sonoros.
- Suporte a celular e tablet.
- API web simples para integrar assistentes de IA.
- Contas opcionais para guardar campanhas na nuvem.

---

## 4. Stack sugerida

| Camada | Escolha | Motivo |
|---|---|---|
| Linguagem | TypeScript em cliente e servidor | Tipos compartilhados, menos bugs de sincronização |
| 3D | Three.js | Maior comunidade, muitos exemplos |
| Física dos dados | Rapier (WASM) ou cannon-es | Rapier é determinístico e rápido |
| Servidor | Node.js + WebSocket (`ws` ou Socket.IO) | Simples para estado em tempo real |
| Build do cliente | Vite | Rápido, configuração mínima |
| Persistência | SQLite no início | Um arquivo, sem serviço extra |
| Testes | Vitest (unidade) e Playwright (dois navegadores) | Valida a sincronização de verdade |

Esta stack é uma sugestão. Pode ser trocada, desde que a regra de escala da seção 2 seja mantida.

---

## 5. Arquitetura

```
 Navegador (Three.js)  <── WebSocket ──>  Servidor Node.js  ──>  SQLite
   - renderiza a cena                       - estado autoritativo
   - envia intenções                        - valida movimentos
   - anima resultados                       - rola os dados
                                            - transmite eventos
```

Princípios:

1. **Servidor autoritativo.** O cliente envia intenções ("mover peça X para a célula 4,7"), o servidor valida, grava e transmite o resultado a todos.
2. **Eventos pequenos e tipados.** Cada ação é uma mensagem com tipo e payload definidos em `shared/`.
3. **Estado em células.** Ver seção 2.2.
4. **Reconexão.** Ao reconectar, o cliente pede um instantâneo completo do estado da mesa.
5. **Permissões.** Jogadores só movem as próprias peças. O mestre move tudo e controla névoa e mapa.

### Mensagens principais

| Mensagem | Direção | Conteúdo |
|---|---|---|
| `join` | cliente → servidor | código da mesa, apelido |
| `state_snapshot` | servidor → cliente | estado completo da mesa |
| `token_move` | cliente → servidor | id da peça, destino em células |
| `token_moved` | servidor → todos | id, nova posição, quem moveu |
| `dice_roll` | cliente → servidor | expressão (ex.: `2d6+3`) |
| `dice_result` | servidor → todos | valores, semente da física, total |
| `chat` | ambos | texto |
| `map_set` | mestre → servidor | mapa, tamanho em células |

---

## 6. Modelo de dados

```ts
type Cell = { cx: number; cz: number; level: number }; // inteiros

interface Table {
  id: string;
  name: string;
  gmId: string;
  gridDiagonalRule: 'chebyshev' | 'alternating' | 'euclidean';
  map: GameMap;
  tokens: Token[];
  players: Player[];
}

interface GameMap {
  widthCells: number;      // ex.: 40  (= 20 m)
  heightCells: number;     // ex.: 30  (= 15 m)
  imageUrl?: string;
  imageScaleCellsPerImage?: number; // calibração
  fog?: boolean[][];
}

interface Token {
  id: string;
  ownerId: string;
  name: string;
  position: Cell;
  footprint: 1 | 2 | 3 | 4;   // quadrados de lado (1 = 50 cm)
  model: string;
  hp?: number;
}
```

---

## 7. Dados com física

- O **servidor decide o resultado** com um gerador de números aleatórios seguro e envia a semente e os valores.
- O cliente roda a animação física com a mesma semente e ajusta a face final para bater com o resultado do servidor. Todos veem o mesmo número, e ninguém consegue trapacear.
- Dados rolam em uma **bandeja** ao lado da mesa, com escala de apresentação (seção 2.6).
- Suportar expressões como `2d6+3`, vantagem/desvantagem e rolagem secreta do mestre.

---

## 8. Estrutura de pastas

```
mesa-virtual/
├─ client/            # Vite + Three.js
│  └─ src/
│     ├─ scene/       # câmera, mesa, grade, peças
│     ├─ ui/          # chat, régua, painéis
│     └─ net/         # WebSocket do cliente
├─ server/            # Node.js
│  └─ src/
│     ├─ rooms/       # estado e regras da mesa
│     ├─ dice/        # rolagem e semente
│     └─ db/          # SQLite
├─ shared/            # tipos e constantes usados pelos dois lados
│  ├─ scale.ts        # CELL_SIZE_M = 0.5 (regra dos 50 cm)
│  └─ messages.ts
├─ tests/
└─ docs/
```

---

## 9. Roadmap com critérios de aceite

| Etapa | Entrega | Como saber que está pronto |
|---|---|---|
| 0 | Projeto base, `scale.ts`, lint, testes | `npm test` passa; constantes de escala testadas |
| 1 | Mesa 3D com grade de 50 cm | Uma peça Média ocupa exatamente 1 quadrado; régua marca 6 m = 12 quadrados |
| 2 | Servidor e sincronização | Dois navegadores veem a mesma peça se mover em tempo real |
| 3 | Dados | Mesmo resultado nos dois navegadores, em 100 rolagens seguidas |
| 4 | Entrar por link | Quem abre o link entra com apelido e vê o estado atual |
| 5 | Chat e histórico | Rolagens aparecem no chat para todos |
| 6 | Fase 2 | Itens da seção 3, um por vez |

---

## 10. Testes obrigatórios de escala

- `cellToWorld(0) === 0.25` e `cellToWorld(1) === 0.75`.
- `cellsToMeters(12) === 6`.
- Peça Média ocupa exatamente 0,5 × 0,5 m na cena.
- Peça Grande (2 × 2) ocupa 1,0 × 1,0 m e fica alinhada à grade.
- Régua entre as células (0,0) e (12,0) mostra 6 m e 12 quadrados.
- Mapa de 40 × 30 quadrados mede 20 × 15 m.
- Movimento diagonal respeita a regra escolhida pelo mestre.

---

## 11. Riscos e decisões em aberto

**Riscos**

- Sincronização e reconexão dão mais trabalho do que parecem. Testar com dois navegadores desde cedo.
- Modelos 3D e texturas precisam de fontes externas (bibliotecas livres ou artista). Começar com formas simples.
- Física determinística entre navegadores é delicada. Por isso o servidor decide o resultado.
- Desempenho em celulares fracos. Manter a cena leve.

**Decisões em aberto**

1. 3D desde o início ou começar em 2D e evoluir? (Este documento assume 3D.)
2. Mesa genérica ou voltada a um sistema de RPG específico? (Este documento assume genérica, com camada de regras plugável na fase 3.)
3. Licença do código (MIT, GPL, AGPL).
4. Hospedagem (servidor próprio ou serviço de nuvem).
5. Regra de diagonal padrão.

---

## 12. Instruções para o Claude Code

### Prompt inicial

```
Crie o projeto descrito em Mesa-Virtual-3D-Especificacao.md.
Comece pela Etapa 0 e pela Etapa 1 do roadmap (seção 9):
- monorepo com client/, server/ e shared/
- shared/scale.ts com as constantes de escala (1 quadrado = 50 cm)
- cena Three.js com mesa, grade de 50 cm e uma peça Média arrastável
- testes de escala da seção 10
Pare ao fim da Etapa 1 e me mostre como rodar.
```

### Regras de trabalho

1. Trabalhar uma etapa por vez e parar para revisão ao final de cada uma.
2. Nunca usar números mágicos de escala; importar de `shared/scale.ts`.
3. Posições na rede sempre em células inteiras.
4. Todo comportamento novo vem com teste.
5. Antes de adicionar uma biblioteca, explicar o motivo.
6. Manter um `README.md` com instruções de instalação e execução.
