# Prefácio:

Esse é um playtest do sistema de combate contínuo.

O combate não tem turno, ou seja, todos os combatentes se movem ao mesmo tempo.

Mas nesse play test está extremamente simplificado. Vamos ver apenas um combate 1 x 1. Um lanceiro contra um espadachim.

O objetivo do playtest é ver se o sistema está muito travado e/ou muito difícil

#### O objetivo do sistema de combate Contínuo

Simular um combate da forma mais realista possível. Mecanizar todas as possibilidades dentro de um combate sem deixar tudo para a narração.

Também quero que o sistema seja adaptável, modular e intuitivo.

Adaptável de forma que caiba qualquer sistema de magia, qualquer nível de poder, qualquer universo. E tudo junto, se quiser. Por exemplo: poderá fazer com que o Harry Potter saia na não com o Hulk, aquele jogador de futebol. 

O elemento principal é o tempo, caso um personagem for muito mais poderoso, provavelmente terá a percepção, os ataques e movimentos muito mais rápidos. As formulas foram feitas para suportar todos os níveis. Estamos usando nesse playtest cs (centésimo de segundos) para mensurar o tempo. Pode ser ajustado para ms (milésimos de segundo) 

Modular: Pode ser extremamente complexo ou mais simples. Conforme a necessidade, os jogadores poderão desenvolver mecânicas ou buscar mecânicas novas. Como por exemplos: armas e habilidades diferente. Seu personagem poderá lutar judô. Poderá escalar paredes. Cuspi bola de fogo, usar uma cadeira como arma… Pode acrescentar praticamente qualquer coisa. 

Intuitivo: Me baseei na física, combates reais e no meu treino em kickboxing. Acredito que se o jogador entender um pouco de física e da realidade, vai conseguir entender bem o sistema. Um exemplo: Se levar um ataque horizontal com muita força, seu personagem pode voar vários quadrados para trás. Se levar uma cabeçada de um touro, seu personagem poderá ser jogado pelos ares….

E como já foi dito. Agora é um simples playtest 1x1 de um lanceiro contra o um espadachim.

Se o playtest der certo, vou melhorando e acrescentando mais.

# Perguntas para antes do combate

Existe uma série de perguntas que o jogador pode responder e deixar respondidas antes do combate.

Ter as respostas em mão vai agilizar bastante o combate. As respostas podem mudar dependendo da sua arma e da arma do seu inimigo.

1. Característica da arma
    1. Alcance Máximo em quadrados
    2. Alcance MInimo em quadrados
    3. Tempo de combate
    4. Espaço que precisa para realizar o ataque em quadrados
2. Características da arma do seu inimigo. 
    1. Alcance Mácimo em Quadrados
    2. Alcance Minimo em Quadrados
    3. Espaço que precisa para realizar o ataque em quadrados
3. Força aparente do seu inimiog
4. Aparencia do inimigo
5. Ambiente de luta

Em outros senários, o conhecimento que seu personagem tem sobre seu oponente será inferido. Quanto mais conhecimento e habilidade seu personagem tem, melhor será a inferência. Mas nesse playtest, os combatentes já conhecem um ao outro.

E temos mais perguntas:

#### Perguntas de Ações e Reações:

Com as informações das perguntas de cima, responde a de baixo:

1. Número de quadrados que mantém de distancia do inimigo
2. Se perceber aproximação
3. Se perceber distanciamento
4. Se perceber um ataque do inimigo
5. Se perceber o inimigo com ataque armado
6. Se perceber o inimigo na retomada
7. Se o inimigo chegar muito perto? Quantos quadrados é muito perto?
8. Se perceber parede atrás de você
9. Jeito de atacar (quantos previsiveis antes do variado)
10. Se seu ataque for defendido
11. Se seu ataque errar
12. Se seu ataque acertar
13. Se for acertado
14. Se perceber o inimigo trocando a arma
15. Se perceber o inimigo quebrando o ânglo
16. Se nada acontecer? Quantos cs de esperar

As respostas podem ser da maneira que quiser. Não precisa colocar apenas um movimento.

# Mecânica básica de todos os movimentos.

Movimento é tudo o que seu personagem faz dentro do combate. Até esperar é um moviemnto.

Todos os movimentos tem 3 tempos: armação, execução e retomada

A armação é tudo que vem antes do movimento em si. A execução é o movimento acontecendo de fato. A retomada é o tempo para voltar a guarda. 

Exemplo: Em um ataque, a armação é levar a arma para trás para pegar impulso. É mover a arma para o local onde irá sair a execução. Execução é o movimento para causar impacto. É a arma acelerando até acertar o inimigo. A retomada é a arma voltando para guarda.

# Grid

Cada quadrado no grid equivale a apenas 50 cm. E o combatente pode parar nas linhas e vértices.

Uma diagonal equivale 1.5 quadrados

O combatente ocupa 1 quadrado com o corpo e pode ocupar mais com a arma.

> ◆ **ESCOLHA: Tabuleiro**
> **Leve:** trilha linear. Uma régua de quadrados entre os dois combatentes, com um marcador "na linha / fora da linha". Quebrar o ângulo e passo lateral só mudam o marcador.
> **Complexa:** grid.

# Lista de movimentos

O tempo de movimento é definido pelos atributos do seu personagem. É um calculo que deve ser feito para cada arma. Mas para simplificar, tudo já foi feito aqui.

O espadachim é mais habilidoso que o lanceiro por isso seus movimentos são mais rápidos.

O tempo é em cs (centésimos de segundos)

O cs é sempre um número inteiro. Se der fração, arredonda para o mais próximo. Meio (0,5) arredonda para mais.

| Movimento | Lanceiro | Espadachim | Parte do corpo |
| --- | --- | --- | --- |
| Passo de avanço (1 quadrado) | 7 / 14 / 10 = 31cs | 6 / 13 / 10 = 29cs | pernas |
| Passo de avanço (1,5 quadrado) | 9 / 21 / 14 = 44cs | 8 / 20 / 14 = 42cs | pernas |
| Passo de recuo (1 quadrado) | 9 / 19 / 14 = 42cs | 9 / 18 / 13 = 40cs | pernas |
| Meio passo de recuo (0,5 quadrado) | 9 / 10 / 14 = 33cs | 9 / 9 / 13 = 31cs | pernas |
| Passo lateral | 8 / 16 / 12 = 36cs | 8 / 15 / 11 = 34cs | pernas |
| Meio passo de avanço | 7 / 7 / 10 = 24cs | 6 / 7 / 10 = 23cs | pernas |
| Quebrar o ângulo (meio passo para o lado ou na diagonal, até o vértice) | 7 / 7 / 10 = 24cs | 6 / 7 / 10 = 23cs | pernas |
| Passo rápido (andar mantendo a guarda) | 28cs por quadrado | 26cs por quadrado | pernas |
| Corrida | armação 19cs, até 7 m/s (7cs por quadrado) | armação 18cs, até 7 m/s (7cs por quadrado) | pernas, tronco |
| Salto (1 a 2 quadrados) | 22 / 18 / 20 = 60cs | 20 / 17 / 20 = 57cs | pernas, tronco |
| Jogar-se no chão (ocupa 2 quadrados) | 0 / 20 / 25 = 45cs | 0 / 20 / 25 = 45cs | o corpo todo |
| Virar no lugar (90°) | 36cs | 34cs | pernas, tronco |
| Trocar de arma | 54cs (largar 18 + sacar 36) | 54cs (largar 18 + sacar 36) | braços |
| Esperar | quanto quiser | quanto quiser | nenhuma |

Pode diminuir o passo paro para 0.5 quadrados. Basta manter o tempo da armação e retomada e diminuir a execução pela metade

Se o passo for maior do que 1 quarado, a retomada e a execução deve aumentar proporcionalmente ao ataque.

Virar 180 graus é duas vezes virar 90.

Sequencias de passos é armação + soma da execução até chegar no objetivo + retomada para guarda

Quebrar angulo é da meio passso na digonal para sair da área do ataque.

> ◆ **ESCOLHA: Corrida**
> **Leve:** velocidade máxima desde o primeiro quadrado.
> **Complexa:** acelera. O 1º quadrado leva 12cs, o 2º leva 9cs, o 3º leva 8cs e, depois disso, 7cs por quadrado.

## Quebrar o ângulo

Quem quebra o ângulo já gira o corpo durante o passo. Quem paga é quem está mirando. Para apontar a arma de novo, ele gasta o tempo de virar, proporcional ao ângulo.

Só dá para realinhar durante a armação. Se o inimigo quebrar o ângulo durante a sua execução, a execução continua na linha antiga.

> ◆ **ESCOLHA: Realinhar depois de quebrar o ângulo**
> **Leve:** realinhar custa sempre 4cs.
> **Complexa:** tabela por distância, abaixo.

Meio passo para o lado (0,5 quadrado):

| Distância | Distância nova | Ângulo | Realinhar (lanceiro / espadachim) |
| --- | --- | --- | --- |
| 1 | 1,1 | 27° | 11 / 10cs |
| 2 | 2 | 14° | 6 / 5cs |
| 3 | 3 | 9° | 4 / 4cs |
| 4 | 4 | 7° | 3 / 3cs |
| 5 | 5 | 6° | 2 / 2cs |

Na diagonal para frente, use a linha da distância − 0,5.

# Movimento de ataques.

Por enquanto serão só 4 armas.

#### Lanceiro

Terá 3 armas

| Arma | Armação / Execução / Retomada | Total | Alcance | Espaço (lado / atrás) | Dano | Execução por quadrado |
| --- | --- | --- | --- | --- | --- | --- |
| Lança (estocada) | 24 / 10 / 34 | 68cs | 3,5 a 5,5 | 0 / 2 | 84 | 5cs |
| Espada curta (estocada) | 28 / 12 / 29 | 69cs | 1 a 2 | 0 / ½ | 65 | 12cs |
| Espada curta (corte) | 32 / 20 / 33 | 85cs | 1 | 1 / ½ | 65 | — |
| Adaga | 20 / 9 / 20 | 49cs | 0 a 1 | 0 / 0 | 65 | 9cs |

#### Espadachim

Terá 2 armas

| Arma | Armação / Execução / Retomada | Total | Alcance | Espaço (lado / atrás) | Dano | Execução por quadrado |
| --- | --- | --- | --- | --- | --- | --- |
| Espada longa (estocada) | 40 / 15 / 40 | 95cs | 1,5 a 3,5 | 0 / 1 | 66 | 8cs |
| Espada longa (corte) | 44 / 24 / 44 | 112cs | 1,5 a 3 | 1,5 / 1,5 | 66 | — |
| Adaga | 20 / 9 / 20 | 49cs | 0 a 1 | 0 / 0 | 65 | 9cs |

O dano não é usado nesse playtest. Fica guardado para o módulo de armadura.

A estocada da espada longa alcança 3,5 quadrados sem dar passo. Só com o braço esticado e o tronco inclinado.

Todo ataque é em área.

A execução do ataque da lança dura 10 cs e percorre dois quadrados. Ou seja, percorre 5 cs por quadrado. Se o inimigo estiver a 5 quadrado de distancia, ele irá ter uma ‘vantagem’ de 1.5 quadrados até que a lança o atinja.

A lança ocupa naturalmente 5.5 quadrados. Fica apontado para o inimigo. A armação puxa a lança para trás fazendo ela ocupar 3.5 quadrados a frente e 2 quadrados a trás. A armação dura 24 cs, então são 12 cs de armação por quadrado.

Se o inimigo passar do alcance mínimo da lança, o lanceiro troca de arma. Se a distância for 0, é a adaga.

O ataque da espada é um arco. O alcance maximo é 3. Não tem alcance lateral alem do quadrado. Do 2.5 ao 2,0 meio quadrado em cada lado, 2 a 1.5 são 1 quadrado quadrado lateral, 

```
3,0 |      .      .       [#]       .
2,5 |      .       ]      [#]       [ 
2,0 |      .     [#]     [#]      [#]
1,5 |       ]    [#]     [#]      [#]     [
```

[#] = 1 quadrado atingido
] [ = meio quadrado atingido de cada lado 

O corte vai sempre da direita para a esquerda. No meio, no ponto mais longe, é a metade do tempo da execução. O resto é proporcional ao ângulo.

Tempo em que a lâmina chega em cada quadrado, a partir do início da execução (24cs):

```
3,0 |              .        [12]        .
2,5 |              .  ]16   [12]    8[
2,0 |           [18]        [12]        [6]
1,5 |  ]23      [20]        [12]        [4]        1[
```

> ◆ **ESCOLHA: Lado do corte da espada longa**
> **Leve:** sempre da direita para a esquerda. O inimigo sabe o lado sem rolar dado.
> **Complexa:** também pode vir da esquerda para a direita. A tabela fica espelhada. O espadachim escolhe o lado quando declara o ataque. O inimigo só sabe de que lado vem se ver o alvo (com dado).

#### Defesas

## Lanceiro

| Arma | Armação | Execução | Retomada |
| --- | --- | --- | --- |
| Lança | 16cs | parado, com a defesa armada | 16cs |
| Espada curta | 10cs | parado, com a defesa armada | 10cs |
| Adaga | 9cs | parado, com a defesa armada | 9cs |

## Espadachim

| Arma | Armação | Execução | Retomada |
| --- | --- | --- | --- |
| Espada longa | 12cs | parado, com a defesa armada | 12cs |
| Adaga | 9cs | parado, com a defesa armada | 9cs |

#### Esquivas

Esquiva não tem tabela própria. Esquivar é usar um movimento da Lista de movimentos como reação. O custo de reagir já está na percepção.

Meio passo: sai da linha com o mínimo de movimento, para o lado ou na diagonal até o vértice. É o jeito de quebrar o ângulo. Meio quadrado são 25 cm, o mínimo para a ponta passar rente ao corpo.

Lateral: um passo para o lado. Sai da linha do ataque de forma mais efetiva

Para trás: Fica mesma linha.Mas vai para trás. Bom quando estiver quase fora a área. Escapa só se conseguir sair do alcance da arma.

Salto: 1 A 2 quadrados.

Jogar-se no chão: ocupa 2 quadrados. Quem se joga escolhe se vai para a esquerda, para a direita ou para trás.

Se for diminuir o tamanho do movimento, é só mudar o tamanho da execução relativamente. (Se for aumentar o tamanho do movimento, precisa aumentar a armação e retomada. Mas vai fica de fora por agora.)

### Quando a esquiva funciona

Se no fim da execução do ataque você já saiu da área, escapou.

Se o ataque te alcança antes, conta o tempo de contato. Veja em Dano e Ferimento.

Se estava saindo pela lateral quando foi atingido, o local é o braço. Não rola o d10.

### Três formas de usar a esquiva:

1. Percebe o ataque + reage.
2. Você tá ta com a esquiva já pronta para esquivar. E só esquiva quando percebe.
3. Esquiva sem esperar nada. Como não espera, não precisa perceber algo e reagir. Útil contra inimigos previsiveis.

# Finta

Finta é armar um ataque para induzir uma reação.

Pode por exemplo armar um ataque  induzindo uma defesa daquele ataque e logo em seguida armar outro e executar.

Quanto maior o tempo de armação, maior a chance do oponente perceber o ataque.

Não tem mecânica nova. Apenas armação

Outras fintas pode ser armar um passo. Um exemplo: ameaçar um passo, o lanceiro percebe e ataca, e o espadachim avança quando a lança estiver voltando.

A armação pode ser cancelada. A execução não tem volta.

Cancelar custa o mesmo tempo que já foi armado. É o tempo para desarmar.

Se o inimigo defender a finta, ele precisa desfazer a defesa e fazer outra. Soma a retomada da defesa + a armação da nova defesa. A chance de se ferrar aumenta.

# União de Movimentos

Cada movimento ocupa uma parte do corpo. Você consegue encaixar movimentos durante a retomada e a armação dos movimentos desde que a parte do corpo esteja livre.

Por exemplo. Você não consegue armar um passo e correr ao mesmo tempo. Não consegue atacar ou defender ao mesmo tempo. Mas consegue atacar e andar.

Exemplo:

Passo de avanço + ataque

Arma passo, executa passo e arma o ataque, retoma o passo e executa o ataque. A execução pode ser antes ou depois da retomada do passo, depende do tempo das ações e da escolha do personagem.

```
cs                  0------7-------------21--------31--------41-------------------------75
PASSO         [-arm-][--execução--][retomada]
LANÇA         [-------armação--------][execução][------------retomada------------]
```

E podemos tomar juntar várias opções: Passo + ataque + passo + esquiva + passo + ataque ……

E vão juntando e misturando os tempos. E não pode usar duas partes do corpo ao mesmo tempo.

# Percepção

Ninguém reage instantaneamente. Existe um tempo para informação chegar até o personagem, um tempo para o personagem interpretar a informação só pra depois reagir.

Você pode perceber o ataque sem rodar dado ou entender o ataque e rolar um dado.

Primeiro precisa de um tempo: Mínimo × (15 + d10) ÷ 10

Ninguém reage na hora. Antes de reagir, você precisa perceber. A percepção conta a partir do início da armação do inimigo.

O dado é rolado sempre que algo diferente acontece: o inimigo se move, se afasta, arma um ataque, qualquer coisa do tipo.

## Perceber o ataque

"Vem um golpe." Sem dado. Leva o seu **Mínimo**:

- Lanceiro: **16cs**
- Espadachim: **14cs**

Com isso você pode defender ou esquivar às cegas. Mas a defesa vai para a linha que você espera, não para onde o golpe vai.

## Ver o alvo

"Vem um golpe ali." Role o d10:

```
Ver o alvo = Mínimo × (15 + d10) ÷ 10, arredondado
```

Dado baixo é bom.

- Lanceiro: 26 a 40cs
- Espadachim: 22 a 35cs

## Depois de perceber

A defesa ou a esquiva ainda precisa ser armada. Só funciona se ficar pronta antes do impacto.

Se a defesa já estava armada, basta perceber antes do impacto.

Se perceber a tempo, pode segurar a armação e atacar depois. Ex: você ataca, o inimigo esquiva antes, você percebe, segura a armação e ataca quando a esquiva dele terminar. Enquanto segura a armação ou a defesa, a parte do corpo fica ocupada.

## Defesa na linha errada

Não tem linhas de ataque. A linha errada é:

- defender a finta
- defender o tipo errado de golpe (corte ou estocada)
- defender o ângulo antigo (o inimigo quebrou o ângulo)

Se você defendeu às cegas e o golpe vem em outra linha:

```
Correção = Ver o alvo + Mínimo + armação da nova defesa
```

Se ainda não tinha começado a armar, não paga o Mínimo extra. Só arma na linha certa.

## Exemplo

A estocada da lança a 5,5 quadrados chega em 34cs. O espadachim arma a defesa em 12cs.

- Defesa já armada na linha certa: percebe em 14cs. Defende.
- Às cegas, sem defesa armada: 14 + 12 = 26cs. Defende.
- Vendo o alvo, rola 4: 14 × 19 ÷ 10 = 27cs (arredondado), mais 12 = 39cs. É acertado.

# Dano e Ferimento

O dano é a perfuração. Quanto mais tempo a arma fica dentro do corpo, pior o ferimento.

## Tempo de contato

A ponta entra no corpo e continua até:

- a execução acabar
- o inimigo sair da área
- uma defesa ficar pronta (defesa tardia)

Esse tempo é o tempo de contato.

A defesa tardia não anula o golpe. Ela para a perfuração.

## Perfuração total

É o tempo que a ponta leva para atravessar o corpo. O corpo tem 25 cm, meio quadrado.

| Arma | Perfuração total |
| --- | --- |
| Lança | 3cs |
| Espada longa (estocada) | 4cs |
| Espada curta (estocada) | 6cs |
| Adaga | 5cs |

No corte, o tempo de contato é o tempo que a lâmina leva para atravessar o quadrado do inimigo:

| Corte | Travessia |
| --- | --- |
| Espada longa, distância 3,0 | 4cs |
| Espada longa, distância 2,5 | 5cs |
| Espada longa, distância 2,0 | 6cs |
| Espada longa, distância 1,5 | 8cs |
| Espada curta | 7cs |

## Gravidade

- Só encostou no fim da execução (contato 0): raspão. Sem efeito.
- Contato menor que a metade da perfuração total: leve
- Da metade até a perfuração total: sério
- Contato igual ou maior que a perfuração total: grave

No corte, troca a perfuração total pela travessia.

## Local

Role o d10:

| d10 | Local |
| --- | --- |
| 1 a 5 | tronco |
| 6 e 7 | braço |
| 8 e 9 | perna |
| 10 | cabeça |

## Pontos vitais

- Grave no tronco: vital
- Qualquer ferimento na cabeça: vital

Vital é fora de combate.

O combate acaba quando alguém fica fora de combate ou se rende.

## Efeito do ferimento

O ferimento deixa a parte do corpo mais lenta. Não precisa calcular porcentagem durante o jogo. A ficha já tem os tempos de cada nível.

- Ferimento no braço: usa a coluna do ferimento nos movimentos dos braços (ataques, defesas, trocar de arma)
- Ferimento na perna: usa nos movimentos das pernas
- Ferimento no tronco: usa em tudo
- Dois ferimentos na mesma parte: sobe um nível

Para montar a ficha, a armação e a retomada aumentam: Leve +10%, Sério +25%, Grave +50%. A execução não muda. Cada jogador calcula para o seu personagem antes do combate, de acordo com a habilidade.

> ◆ **ESCOLHA: Níveis de ferimento**
> **Leve:** dois níveis. Ferido (usa a coluna Sério) e grave.
> **Complexa:** três níveis (leve, sério, grave) e acúmulo.

Fichas do playtest:

#### Lanceiro

| Movimento | Normal | Leve | Sério | Grave |
| --- | --- | --- | --- | --- |
| Passo de avanço (1 quadrado) | 7 / 14 / 10 = 31cs | 8 / 14 / 11 = 33cs | 9 / 14 / 13 = 36cs | 11 / 14 / 15 = 40cs |
| Passo de recuo (1 quadrado) | 9 / 19 / 14 = 42cs | 10 / 19 / 15 = 44cs | 11 / 19 / 18 = 48cs | 14 / 19 / 21 = 54cs |
| Passo lateral | 8 / 16 / 12 = 36cs | 9 / 16 / 13 = 38cs | 10 / 16 / 15 = 41cs | 12 / 16 / 18 = 46cs |
| Quebrar o ângulo | 7 / 7 / 10 = 24cs | 8 / 7 / 11 = 26cs | 9 / 7 / 13 = 29cs | 11 / 7 / 15 = 33cs |
| Lança (estocada) | 24 / 10 / 34 = 68cs | 26 / 10 / 37 = 73cs | 30 / 10 / 43 = 83cs | 36 / 10 / 51 = 97cs |
| Espada curta (estocada) | 28 / 12 / 29 = 69cs | 31 / 12 / 32 = 75cs | 35 / 12 / 36 = 83cs | 42 / 12 / 44 = 98cs |
| Espada curta (corte) | 32 / 20 / 33 = 85cs | 35 / 20 / 36 = 91cs | 40 / 20 / 41 = 101cs | 48 / 20 / 50 = 118cs |
| Adaga | 20 / 9 / 20 = 49cs | 22 / 9 / 22 = 53cs | 25 / 9 / 25 = 59cs | 30 / 9 / 30 = 69cs |
| Defesa com lança | 16 / — / 16 | 18 / — / 18 | 20 / — / 20 | 24 / — / 24 |
| Defesa com adaga | 9 / — / 9 | 10 / — / 10 | 11 / — / 11 | 14 / — / 14 |

#### Espadachim

| Movimento | Normal | Leve | Sério | Grave |
| --- | --- | --- | --- | --- |
| Passo de avanço (1 quadrado) | 6 / 13 / 10 = 29cs | 7 / 13 / 11 = 31cs | 8 / 13 / 13 = 34cs | 9 / 13 / 15 = 37cs |
| Passo de recuo (1 quadrado) | 9 / 18 / 13 = 40cs | 10 / 18 / 14 = 42cs | 11 / 18 / 16 = 45cs | 14 / 18 / 20 = 52cs |
| Passo lateral | 8 / 15 / 11 = 34cs | 9 / 15 / 12 = 36cs | 10 / 15 / 14 = 39cs | 12 / 15 / 17 = 44cs |
| Quebrar o ângulo | 6 / 7 / 10 = 23cs | 7 / 7 / 11 = 25cs | 8 / 7 / 13 = 28cs | 9 / 7 / 15 = 31cs |
| Espada longa (estocada) | 40 / 15 / 40 = 95cs | 44 / 15 / 44 = 103cs | 50 / 15 / 50 = 115cs | 60 / 15 / 60 = 135cs |
| Espada longa (corte) | 44 / 24 / 44 = 112cs | 48 / 24 / 48 = 120cs | 55 / 24 / 55 = 134cs | 66 / 24 / 66 = 156cs |
| Adaga | 20 / 9 / 20 = 49cs | 22 / 9 / 22 = 53cs | 25 / 9 / 25 = 59cs | 30 / 9 / 30 = 69cs |
| Defesa com espada longa | 12 / — / 12 | 13 / — / 13 | 15 / — / 15 | 18 / — / 18 |
| Defesa com adaga | 9 / — / 9 | 10 / — / 10 | 11 / — / 11 | 14 / — / 14 |

# Consequências

Para o combate é usado um grid. Cada quadrado equivale a 50cm do mundo real. E os combatentes podem usar meio quadrado ficando nas linhas e vértices

Todos os ataques são em área.

Temos um espadachim e um lanceiro
O lanceiro está no quadrado 1 e alcança entre os quadrados 4,5 e 6,5
O espadachim está no quadrado 7

O lanceiro da um passo para frente e ataca com uma estocada. Com o passo, o espadachim entra na área de ataque do lanceiro.
O espadachim percebe e da um passo para trás para se afastar;

Todo movimento tem armação é a preparação do ataque. É o lanceiro puxando a lança para trás
Execução é o movimento propriamente dito. É lança percorrendo os quadrados
E usarem cs (centésimo de segundo)

Valores:
Lanceiro -
Passo de avanço: 7 / 14 / 10 = 31cs
Estocada: 24 / 10 / 34 = 68cs. A execução percorre cada quadrado em 5cs

Espadachim -
Percepção (perceber o ataque): 14cs
Passo de recuo: 9 / 18 / 13 = 40cs. A execução percorre 1 quadrado em 18cs

Calculo.
O passo e a estocada acontecem juntos. A armação da estocada começa no 0, junto com o passo.
O passo termina a execução no 21. O lanceiro está no quadrado 2. A área da lança vai do 5,5 ao 7,5.
A estocada executa do 24 ao 34. No fim da execução, a ponta está no 7,5.
O espadachim percebe o ataque no 14. Arma o passo para trás até o 23. Precisa andar meio quadrado para sair da área. Com 18cs por quadrado, são 9cs. Sai da área no 32.
A ponta só chega no 7,5 no 34.
O espadachim foi mais rápido, então escapou. Por 2cs.

E se o espadachim ficasse parado?
A ponta precisa andar 1,5 quadrado até o quadrado 7. São 8cs (arredondado). Chega no 24 + 8 = 32. Continua até o fim da execução, no 34. São 2cs de contato.
A lança perfura totalmente em 3cs. 2cs é mais da metade. Ferimento sério. Rola o d10 para o local.

# Versão leve e versão complexa

O jogo tem duas versões. O núcleo é o mesmo nas duas: linha do tempo, percepção, reset e saldo.

Toda escolha está marcada no texto com ◆ ESCOLHA. A lista completa está no fim do documento.

| | Leve | Complexa |
| --- | --- | --- |
| Tabuleiro | trilha linear, com marcador "na linha / fora da linha" | grid |
| Quebrar o ângulo | realinhar custa sempre 4cs | tabela por distância |
| Corrida | velocidade máxima desde o início | com aceleração |
| Corte da espada longa | sempre da direita para a esquerda | o espadachim escolhe o lado |
| Ferimento | 2 níveis (ferido / grave) | 3 níveis + acúmulo |

# Como jogar.

Cada personagem terá sua linha do tempo e irá calcular o tempo do seu próprio personagem. 

Os Tempos serão sempre somados, por exemplo:

```
cs          0      7      14     21 24     31 34     41           54            68
            |      |      |      |  |      |  |      |            |             |
LINHA DO TEMPO DO LANCEIRO
Passo       [-arm-][--execução--][-retom.-]
Estocada    [-------armação--------][-exec.--][------------retomada------------]

LINHA DO TEMPO DO ESPADACHIM
Percepção   [--percebe---]
Passo trás                [--arm--][----execução----][-retomada--]
```

Cada jogador escreve quando cada parte do corpo fica livre. O que já passou não precisa guardar.

## Linha do tempo principal

O mestre controla a linha do tempo principal.

1. No início da troca, cada jogador declara em segredo o que vai fazer. Pode declarar a sequência inteira. Ex: passo + estocada + passo.
2. O mestre pergunta os tempos para os combatentes. Eles falam. O mestre une e compara.
3. O mestre não anda cs por cs. Ele pula para o próximo evento: alguém termina de perceber algo, um ataque chega, alguma parte do corpo fica livre.
4. No evento, o mestre conta só o que o personagem percebeu. Ex: "No 14 você percebe que vem um golpe".
5. Quem percebeu algo novo pode mudar o que vai fazer. A armação pode ser cancelada. A execução não tem volta.
6. O mestre escreve o que aconteceu na linha do tempo principal. Os jogadores atualizam a deles.

As respostas das Perguntas de Ações e Reações são o que o personagem faz quando o jogador não decide outra coisa.

## Reset e saldo

Para a linha do tempo não ficar longa demais, o relógio volta para o 0 com frequência. Cada trecho entre um reset e outro é uma troca.

O reset acontece quando algum personagem fica livre. Quem ainda está ocupado começa a próxima troca com saldo. O saldo é o tempo que falta para ele ficar livre. Isso é uma desvantagem.

O reset pode cair no meio da retomada de alguém. Um ataque em execução também passa pelo reset. É só recalcular o tempo do impacto.

## Exemplo

Linha do tempo principal do exemplo de Consequências:

| cs | O que aconteceu |
| --- | --- |
| 0 | Lanceiro arma o passo e a estocada |
| 14 | Espadachim percebe o ataque. Arma o passo para trás |
| 21 | Lanceiro termina a execução do passo. Está no quadrado 2 |
| 23 | Espadachim executa o passo para trás |
| 24 | Lanceiro executa a estocada |
| 31 | Lanceiro: pernas livres |
| 32 | Espadachim sai da área |
| 34 | Fim da execução da estocada. Errou |
| 41 | Espadachim termina a execução. Está no quadrado 8 |
| 54 | Espadachim livre. Reset |

Saldo para a próxima troca:

- Espadachim: livre. Começa no 0.
- Lanceiro: retomada da lança até o 68. 68 − 54 = 14. Começa a próxima troca ocupado até o 14.

O lanceiro errou e está na retomada. O espadachim começa a próxima troca com a iniciativa.

## O que pode ter incomodado no sistema

Muita movimentação no tabuleiro

Tabuleiro grande e complexo.

# Lista de escolhas

| Escolha | Leve | Complexa |
| --- | --- | --- |
| Tabuleiro | trilha linear, com marcador "na linha / fora da linha" | grid |
| Corrida | velocidade máxima desde o início | com aceleração |
| Realinhar depois de quebrar o ângulo | sempre 4cs | tabela por distância |
| Lado do corte da espada longa | sempre da direita para a esquerda | o espadachim escolhe o lado |
| Níveis de ferimento | 2 níveis (ferido / grave) | 3 níveis + acúmulo |
