# Decisões do playtest 1x1

Pontos que nem `REGRAS_PLAYTEST_1x1.md` nem `PROMPT_IMPLEMENTACAO.md` resolviam. Decididos em 2026-12-07.

| # | Ponto | Decisão |
|---|---|---|
| 1 | Distância no grid | Linha reta para alcance, linha do golpe e ângulo. O 1,5 da diagonal vale só para o custo do passo na diagonal |
| 2 | Corte da espada longa | O diagrama gira junto com a direção do espadachim. Corpo na borda de dois quadrados recebe o tempo do primeiro que a lâmina toca (o menor). Corpo na borda de fora da área não é atingido |
| 3 | Duas coisas começadas no mesmo cs | Uma percepção só, com um d10, que traz as duas informações |
| 4 | Começo da execução | Não gera percepção nova. A finta só se revela pelo cancelamento |

## Escolhas de implementação (fase 1)

Não mudam número do documento. Dá para trocar nos dados.

- Trocar de arma: largar = armação (18), sacar = retomada (36), execução 0. Assim o ferimento no braço afeta as duas partes, como a fórmula pede.
- Virar no lugar: o tempo da tabela inteiro é execução (sem armação nem retomada).
- Passo na diagonal que não é de avanço (recuo ou lateral na diagonal): execução e retomada × 1,5, como o texto manda para passo maior que 1 quadrado.
- Sequência de passos: armação do primeiro, retomada do último.
- Defesa na linha certa: mesmo tipo de golpe, mesmo lado (corte na versão complexa) e o atacante a menos de 0,5 quadrado da linha em que a defesa foi armada.
- Espaço para atacar: medido da posição do corpo até a parede, descontando meio quadrado do próprio corpo.
- Corte da espada curta [SUPOSIÇÃO do prompt]: lido como arco de raio 1. Direita (lado), frente e esquerda (lado) aos 5, 10 e 15cs.

## Escolhas da fase 2 (controladores)

Leitura das 16 perguntas pelo roteiro (`combate/controladores/roteiro.ts`). Dá para trocar nos arquivos `combate/controladores/roteiros/*.json`, menos o que diz "no código".

- Direções: "frente" é para onde ele sabe que o inimigo está, arredondado para uma das 8 direções do grid. "Esquerda" e "direita" são em relação a essa frente. "Livre" é o lado com mais espaço até a parede.
- 1 (distância): está na distância quando fica a até 0,5 dela. Aproximar e afastar usam passo inteiro e meio passo numa sequência só.
- 2, 3 e 15: decididos quando ele VÊ o deslocamento. Vindo na direção dele = aproximação, indo embora = distanciamento, de lado = quebrar o ângulo (qualquer passo de lado, não só o meio passo).
- 4: o arquivo escolhe se reage ao perceber (sem saber o golpe, usa o palpite de defesa) ou só ao ver. Defendeu às cegas a linha errada e depois viu o golpe: corrige sozinho (no código).
- 5 e 6: a hora vem da ficha dele, que os dois conhecem: início do golpe + armação (armado) e + execução (retomada). Conta a partir de quando vê o golpe. Usa a ficha sem ferimento. Defender um golpe também conta como "inimigo na retomada".
- 9: o jeito de atacar alterna N ataques previsíveis e 1 variado.
- 12: raspão conta como acerto.
- 16: na distância e nada acontecendo, espera esse tempo e ataca.
- Finta: arma o golpe segurando, espera, desfaz.
- Ataque com a defesa armada: desfaz a defesa antes (no código).
- O roteiro não pede golpe que a própria arma não faz dali (alcance mínimo ou sem espaço atrás e dos lados). O personagem conhece a própria arma (no código).
- Reação com lista vazia, ou que não sobra nada: segue o plano normal (distância, espera, ataque).
- Viu o inimigo desfazer um ataque: tira a defesa que armou contra ele (no código).

Motor:

- Na fila, um comando que vem depois de "esperar" (ex.: o "cancelar" da finta) espera a espera acabar.
- Duas ações novas: "pararEspera" (corta a espera atual) e "lembrar" (acorda o controlador num instante sem travar a fila).
- Humano: quando falta a decisão dele, a simulação para e devolve o que ele percebeu e o que o roteiro faria. A decisão entra e o duelo roda de novo do 0 (o motor é determinístico).
- Correção: entrar e sair da área no mesmo cs não é mais anotado (travava o motor).

## Escolhas da fase 3 (tela)

- O combate é um modo do `/map`. No modo combate o chão vira a arena 20 x 10 e a posição do motor (em quadrados, com fração) vira metro pela mesma escala da mesa (`shared/scale.ts`).
- Modo jogador: o outro aparece onde ele foi visto pela última vez (regra de ouro), mais claro quando a posição está velha. Os movimentos do outro não aparecem com fase, porque o começo da execução não gera percepção. No lugar entra a lista do que ele percebeu.
- Modo jogador: a área do golpe do outro aparece depois de vista, sem ponta e sem mostrar se já executa. Some no fim da execução, quando o resultado sai para os dois no registro.
- Na tela, o y do motor sobe para o fundo. Assim a direita do motor (direitaDe) é a direita que se vê de cima, e o corte "vindo da direita" vem da direita na tela.

## Escolhas da fase 3b (jogador pela tela)

- O duelo para a cada chamada do controlador do jogador (percebe, vê, parte livre, fim da espera, resultado, defendeu, atingido). Não para nos lembretes, que são do roteiro.
- Entre as paradas, segue a fila que ele declarou. O roteiro só decide quando ele aperta "Usar" ou "Roteiro joga o resto".
- Fila nova com uma espera em andamento: a espera para antes (como o roteiro faz).
- Passos são declarados em relação ao inimigo (frente = para onde ele sabe que o inimigo está, arredondado para as 8 direções). Passos seguidos na fila viram uma sequência só (uma armação, uma retomada).
- Cada decisão roda o duelo de novo do 0 com todas as decisões gravadas. Voltar uma decisão é tirar a última.

## Fora da fase 1

Corrida, passo rápido, salto e jogar-se no chão têm os dados guardados, mas o motor ainda não executa. Tabuleiro leve (trilha linear) também fica para depois. Os combatentes ainda não colidem um com o outro.
