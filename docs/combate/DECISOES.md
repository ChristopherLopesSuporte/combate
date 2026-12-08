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

## Escolhas da fase 4 (tudo dinâmico)

Onde fica cada coisa: `combate/regras.ts` (constantes), `combate/modelo.ts` (armas e personagens com validação), `combate/ficha.ts` (contas), `combate/dados/` (padrões e as fichas antigas do playtest). O motor recebe a ficha pronta, com as colunas normal, leve, sério e grave.

Contas:

- Tudo sai sem arredondar até o fim: divisor de HAB ou Corpo, penalidade de FOR, × 1,2 de uma mão, ferimento. Só o tempo final é arredondado.
- Perfuração (decisão sua): espessura do alvo × execução exata ÷ percurso, arredondada no fim. Lança contra humano: 0,5 × 9,697 ÷ 2 = 2,42 → 2cs (era 3). Mínimo de 1cs.
- A perfuração usa a espessura do ALVO, lida na ficha dele no momento do golpe. A espessura também é o quanto a ponta anda para atravessar o corpo (antes `espessuraCorpo` da config).
- O local do ferimento usa a tabela d10 do corpo do alvo.
- Corte: os tempos de chegada e de travessia de cada caixa da área = valor da tabela × execução exata ÷ execução da tabela (longa 24, curta 20), arredondados cada um. Travessia mínima 1cs. O ferimento não muda a área (a execução não muda).
- Defesa: armação e retomada = base da defesa ÷ HAB, com a mesma penalidade de FOR e o mesmo × 1,2 de uma mão da arma.
- Uma mão: o peso por mão usa as mãos que ele usa de fato (1,5 kg numa mão = 1,5 por mão). Por isso a FOR mínima dobra sozinha e o Corpo pode mudar de faixa. O + 0,5 no alcance máximo também soma no percurso da estocada (a ponta anda mais na mesma execução). A opção só vale para arma de duas mãos. A área do corte não muda com uma mão.
- Peso no limite: exatamente 1 kg por mão = AGI; exatamente 2 kg = média.
- Passo de recuo ou lateral na diagonal: execução e retomada × 1,5 sobre o valor exato, antes de arredondar. O 1,5 está nas regras (`passoDiagonal`).
- Virar e realinhar: virar 90° = base 59 ÷ AGI (é tudo execução, o ferimento não muda). Realinhar = virar 90° já arredondado × ângulo ÷ 90, arredondado (como antes).
- Movimentos fora da tabela que você deu (base = valor do lanceiro × 1,65, todos voltam ao valor atual sem ajuste):

| Movimento | Atual (lanceiro) | Base |
|---|---|---|
| Passo de avanço de 1,5 | 9 / 21 / 14 | 15 / 35 / 23 |
| Meio passo de recuo | 9 / 10 / 14 | 15 / 17 / 23 |
| Virar 90° | 36 (execução) | 59 |
| Trocar de arma | 18 / 0 / 36 | 30 / 0 / 59 |
| Passo rápido, por quadrado | 28 | 46 |
| Corrida | armação 19, por quadrado 7 | armação 31, por quadrado 12 |
| Salto | 22 / 18 / 20 | 36 / 30 / 33 |
| Jogar-se no chão | 0 / 20 / 25 | 0 / 33 / 41 |

- Trocar de arma entra com AGI (está na lista de movimentos).

Dados:

- Arma: um ataque de cada tipo no máximo (o jogador pede "estocada" ou "corte"). Estocada exige alcance e percurso. Corte exige a área e a execução da tabela. O alcance do corte é a própria área.
- Percurso padrão da estocada = alcance máximo − mínimo (lança 2, longa 2, curta 1, adaga 1).
- Personagem: a primeira arma da lista é a que começa na mão. INT dos padrões = 0 (não entra em conta). HAB que falta = 0.
- Partes do corpo: só as quatro que o motor conhece (tronco, braço, perna, cabeça). A tabela do d10 precisa ir até 10 e apontar para partes da lista.
- O roteiro só confere que "trocarArma" tem um nome. Se a arma não está com ele, o motor recusa na hora.
- O nome da arma viaja na percepção ("vê: corte de espada longa"). O motor não procura arma em tabela global.
- Constantes da ficha em `regras` (percepção 25, 1 e 2 kg, fator 20, 1,2, + 0,5, ferimentos, 1,5 da diagonal, 50 cm, bases dos movimentos). As do duelo seguem na config (escolhas, arena, distância da linha, "ver o alvo" 15 + d10 ÷ 10, limite).
- O meio corpo para as paredes sai do tamanho da criatura (4c, abaixo).

Telas (4b), em `/fichas` (link "Fichas" no painel da arena):

- Página própria, fora do `/map`. Abas Armas, Personagens, Calculadora e Regras.
- Salva sozinho: cada mudança sem erro vai para o navegador na hora. Com erro, a mudança fica só na tela, com a lista de erros, e nada é salvo.
- Número aceita vírgula ou ponto.
- Id: criado do nome na hora de criar (sem acento, sem repetir) e não muda depois, porque HAB e armas dos personagens apontam para ele.
- Arma nova: cópia da adaga com o nome "Nova arma". Personagem novo: atributos 0, a primeira arma da lista, corpo humano e uma cópia do roteiro do primeiro personagem.
- Arma que algum personagem carrega não pode ser apagada. Ao apagar uma arma, o HAB dela sai de todos.
- HAB vale para qualquer arma, carregando ou não. HAB 0 não é guardado.
- Área do corte e roteiro são editados como texto JSON. Texto que não abre trava o salvamento até corrigir.
- Corpo maior que 1 x 1 é aceito no formulário com o aviso "ainda não suportado no duelo".
- Restaurar: "Repor as armas padrão" e "Repor os personagens padrão" voltam os padrão pelo id e mantêm os criados. "Voltar as regras ao padrão". "Voltar tudo ao padrão" apaga o resto.
- Importar troca tudo pelo arquivo, depois de mostrar quantas armas e personagens ele tem. Arquivo com erro não troca nada e mostra os erros.
- Dados salvos que não abrem ou têm erro: volta ao padrão, avisa e guarda a cópia em `continuo.biblioteca.comErro`.
- Calculadora: dois personagens lado a lado em tela larga (um embaixo do outro em tela estreita). A perfuração aparece contra um alvo de espessura 0,5.
- A arena lê a biblioteca salva desde a 4c (abaixo).

Testes:

- As fichas antigas estão em `combate/dados/playtest.ts`, com o ferimento pela conta antiga em % sobre o valor arredondado. Os 54 testes das fases 1 a 3b rodam com elas, sem mudar nenhum número.

Qualquer par (4c):

- A arena lê a biblioteca salva em `/fichas`: ao abrir e quando outra aba muda as fichas. Mudança na mesma aba vale no próximo "Simular".
- "Montar" escolhe o personagem de cada lado, as posições e a arena. Começa com lanceiro x espadachim se existirem, senão os dois primeiros da lista. Personagem que sumiu da biblioteca cai no primeiro (lado 1) ou no segundo (lado 2).
- Posição inicial no centro do quadrado: (7,5; 5,5) e (13,5; 5,5), a 6 quadrados. O quadrado 7 vai de 7 a 8, então posição inteira é linha ou vértice. A regra deixa parar ali só com meio passo. Antes começavam em (7; 5) e (13; 5), em cima do cruzamento das linhas. O lote com as fichas novas usa as mesmas posições e mudou para 82 x 95, 23 no limite (era 69 x 107, 24). As fichas antigas do playtest e os testes das fases 1 a 3b seguem nas posições antigas.
- Peça na tela: o boneco de 1,70 m (`src/boneco/Humanoide.tsx`), na cor do personagem, virado para a frente do motor.
- Mesmo personagem dos dois lados: o lado 2 ganha id com número (`lanceiro2`), nome com número ("Lanceiro 2") e outra cor. Dois personagens diferentes com a mesma cor: o lado 2 também troca de cor. A cor reserva é a primeira de azul, vermelho, verde, âmbar e roxo que não é a do lado 1.
- Nomes e cores na cena, na linha do tempo, no painel e no cartão vêm da ficha. "Jogar como" e "Ver como" listam os dois do duelo na tela. Modo ou jogador de um par que saiu da tela volta para "Mestre" e "Ninguém".
- Arena: largura e altura inteiras de 2 a 100 (padrão 20 x 10). O chão e a grade precisam de quadrados inteiros. Posição fora da arena dá erro do motor ao simular. O roteiro usa a mesma arena para as paredes.
- O exportar escreve o par, a semente, os dados, a arena e quem viu no título.

Tamanho da criatura (4c):

- O motor lê quadrados e espessura de um lugar só, `ficha.corpo`. O meio corpo das paredes é metade da largura em quadrados (`paredesDe`), saiu da config. A espessura do alvo entra na perfuração.
- Corpo maior que 1 x 1 dá erro ao simular: "corpo de 2 x 2 ainda não suportado no duelo". Os dois lados com o mesmo id também dão erro (a tela evita com o número no id).

Lote (4c):

- Roda num Web Worker (`src/map/combate/loteWorker.ts`) com a montagem e a biblioteca da tela. A tela mostra "Lote: 45 de 100" com barra e o botão vira "Cancelar lote". Cancelar para o worker na hora e mostra "Cancelado em 25 de 100".
- Resumo por lado: ataques executados por resultado (ferimento, raspão, defendido, errou), com o ferimento separado por gravidade. O que levou (leve, sério, grave, raspão) e onde. Recusas do motor contadas por motivo, sem a posição no texto ("o passo sai da arena", não "o passo sai da arena em (3, 9)").
- O motivo da recusa fica no registro, em `dados.motivo`.

Defesa no roteiro do lanceiro (4c):

- Antes ele só recuava quando percebia o ataque. Agora recua e defende quando percebe o ataque, e defende de novo depois de ser atingido (enquanto se afasta até 5).
- Testei três jeitos, 200 duelos, sementes 1 a 200:

| Roteiro do lanceiro | Lanceiro x Espadachim | Sem vencedor (limite) | Ataques do espadachim defendidos | Ferimentos que o lanceiro levou |
| --- | --- | --- | --- | --- |
| Antes: só recua | 77 x 100 | 23 | 0 | 666 |
| Só defende | 29 x 130 | 41 | 408 | 966 |
| Recua e defende | 69 x 99 | 32 | 430 | 635 |
| Recua e defende, e defende depois de atingido (escolhido) | 69 x 107 | 24 | 489 | 476 |

- "Só defende" fica parado e apanha mais. O escolhido é o que menos apanha e menos vai ao limite. Ele vence menos que antes porque recuar e defender gasta o tempo de atacar.
- Ainda sobra: o lanceiro tem 177 recusas em 200 duelos (98 "alvo mais perto que o alcance mínimo da lança", 36 "sem espaço para estocada de lança", 26 "só dá para cancelar durante a armação", 17 "o passo sai da arena"). O espadachim, nenhuma.
- Quase todo ferimento sai grave (lanceiro causou 121 graves de 122, espadachim 418 de 476). Não mexi, é a conta das fichas novas.
- O navegador que já abriu `/fichas` guardou o roteiro antigo. Para usar o novo: "Repor os personagens padrão".

Arma e golpes na tela (depois da 4c):

- Cada boneco segura a arma da mão. Some durante a troca e volta com a nova. Duas mãos quando a arma usa duas.
- Presos ao motor: a ponta da estocada na execução é a ponta do motor (a mesma da área). O corte varre do lado escolhido para o outro durante a execução, na ordem das caixas. As fases (armação, segurando, execução, retomada, cancelar) vêm do motor.
- Só desenho, sem efeito na regra: mão a 1,05 m de altura, mão 30 cm à frente do corpo na guarda, ponta um pouco mais alta na guarda. Comprimento da arma = alcance mínimo da estocada (na armação a mão vai ao centro do corpo e a ponta fica onde o motor começa a execução), no mínimo 30 cm (a adaga). Arma sem estocada: o raio do corte menos 1 quadrado. Corte: a armação leva a lâmina para o lado escolhido (90°) e o tronco gira junto. Defesa: arma atravessada e levantada na frente do corpo.
- Onde pegou: a ponta fica vermelha enquanto está dentro do alvo (do "chega em" ao resultado). No resultado aparece uma marca por 40cs: raspão (amarelo) e defendido (azul) na ponta da arma, ferimento na parte do corpo que o d10 deu, com a cor da gravidade (leve âmbar, sério laranja, grave vermelho). A parte fica pintada com a pior ferida dela.
- Braço e perna não têm lado no motor. Na tela, a ferida vai para o lado de onde veio o golpe.
- Modo jogador: a arma do outro fica na guarda (a armação dele não é vista) e a ponta dele não acende.

## Fora da fase 1

Corrida, passo rápido, salto e jogar-se no chão têm os dados guardados, mas o motor ainda não executa. Tabuleiro leve (trilha linear) também fica para depois. Os combatentes ainda não colidem um com o outro.
