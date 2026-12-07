# Contínuo combate

Site do sistema de combate. Vite + React + Three.js (React Three Fiber) + Tailwind.

## Páginas

| Endereço | O que é |
|---|---|
| `/` | Página inicial |
| `/map` | Mesa virtual 3D (especificação em `docs/Mesa-Virtual-3D-Especificacao.md`). O botão "Combate" abre o duelo na arena |

## Rodar

```powershell
npm install
npm run dev
```

Abre em http://localhost:5173 e a mesa em http://localhost:5173/map.

## Testes

```powershell
npm test
```

Usa o executor de testes do próprio Node (22.6 ou mais novo), sem biblioteca extra.

## Regra de escala da mesa

1 quadrado = 50 cm e 1 unidade do motor 3D = 1 metro. Os números ficam só em `shared/scale.ts`. Posições das peças sempre em células inteiras (`{ cx, cz, level }`).

| Pasta | Conteúdo |
|---|---|
| `shared/` | Escala, grade, distâncias. Vai ser usada também pelo servidor |
| `src/map/` | Cena da mesa |
| `combate/` | Motor do combate contínuo (playtest 1x1). Lógica pura, sem tela |
| `tests/` | Testes de escala e do combate (`tests/combate/`) |

## Combate contínuo

Regras em `docs/combate/REGRAS_PLAYTEST_1x1.md`, interpretações em `docs/combate/PROMPT_IMPLEMENTACAO.md` e o que foi decidido depois em `docs/combate/DECISOES.md`.

| Arquivo | O que faz |
|---|---|
| `combate/dados/` | Personagens e armas, números do documento |
| `combate/config.ts` | As cinco ESCOLHAS (padrão: complexa) e as suposições |
| `combate/motor.ts` | Simulador por eventos: `simularDuelo([lanceiro, espadachim], { semente, dados })` |
| `combate/registro.ts` | Linha do tempo, trocas e saldo, texto no formato "cs \| o que aconteceu" |
| `combate/ficha.ts`, `espaco.ts`, `percepcao.ts`, `resolucao.ts`, `geometria.ts` | Ferimento, grid e realinhar, percepção, gravidade, área dos golpes |

| `combate/controladores/roteiro.ts` | Controlador por roteiro: as 16 Perguntas de Ações e Reações |
| `combate/controladores/roteiros/*.json` | As respostas de cada combatente. Editáveis à mão (o arquivo é conferido ao carregar) |
| `combate/controladores/humano.ts` | Decisões do jogador; quando falta uma, a simulação pausa |
| `combate/lote.ts` | N duelos roteiro x roteiro e o resumo |
| `combate/quadro.ts` | O que desenhar num instante: posições, direções, áreas, fases. Modo mestre ou jogador |
| `combate/declarar.ts` | Para o jogador declarar: direções em relação ao inimigo, textos de motivo e ação |
| `src/map/combate/` | A tela: cena da arena, painel do duelo, linha do tempo, corpo e cartão de decisão |

Na tela (`/map`, botão "Combate"): simular com semente e d10 à mão, ver como mestre ou como um dos dois, andar evento a evento ou tocar (1× = tempo real, 1 cs = 1 centésimo de segundo), linha do tempo no formato do documento, linha do tempo do corpo por parte, exportar o registro em texto e rodar um lote de 100.

Jogar contra o roteiro: em "Jogar como", escolha um dos dois. O duelo para cada vez que ele percebe algo ou fica livre e mostra só o que ele sabe, mais o que o roteiro faria. Monte a fila (passos em relação ao inimigo, golpes, defesas, troca de arma, virar, esperar) e confirme, ou use o roteiro. Dá para voltar uma decisão ou deixar o roteiro jogar o resto.

Cada combatente tem um controlador (`combate/tipos.ts`, `Controlador`) que só recebe o que o personagem percebeu.

Rodar 200 duelos (semente 1 em diante) ou ver a linha do tempo de um:

```powershell
npm run duelo:lote -- 200 1
```

```powershell
npm run duelo:lote -- --duelo 5
```

## Publicação

A Vercel publica a partir do GitHub. `vercel.json` manda todo endereço para o `index.html`, para `/map` abrir direto.
