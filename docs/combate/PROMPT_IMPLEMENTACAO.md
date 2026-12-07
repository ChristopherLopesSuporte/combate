# Prompt: implementar o playtest 1x1 do Sistema de Combate Contínuo

As regras estão em `REGRAS_PLAYTEST_1x1.md`. Se o documento e este prompt discordarem em um número, vale o documento. Se discordarem em uma interpretação, vale este prompt. Ambiguidade que nenhum dos dois resolve: parar e perguntar.

Os itens marcados com [SUPOSIÇÃO] são decisões que o documento não fecha.

## 0. Antes de escrever código

1. Ler o projeto existente (já existe um grid). Mesma linguagem, estilo e estrutura de pastas.
2. Mostrar um plano curto (arquivos novos, como se liga ao grid) e esperar o ok.
3. O motor de combate é um módulo de lógica pura, sem dependência de tela, que o grid só consome. Tudo roda e é testado sem interface.

## 1. O que construir, em fases

- Fase 1: motor. Simulador determinístico orientado a eventos, com os testes da seção 9 passando.
- Fase 2: controladores. Quem decide as ações de cada combatente (seção 7).
- Fase 3: ligação com o grid. Posições, áreas de ataque e o registro da linha do tempo (seção 8).

Entregar e mostrar uma fase por vez.

## 2. Tempo

- Unidade: cs, sempre inteiro. Fração arredonda para o mais próximo, 0,5 para cima.
- O motor não anda cs por cs. Fila de eventos, pula para o próximo: fim de armação, fim de execução, fim de retomada, instante de percepção, ponta/lâmina chega no alvo, alvo sai da área, defesa fica pronta.
- Posições com fração exata. Arredondar só o instante do evento.
- Internamente, tempo absoluto desde o início do combate. "Reset e saldo" é só apresentação: quando alguém fica totalmente livre, o registro mostra uma nova "troca" começando em 0 e o saldo de quem ainda está ocupado.
- Todos os tempos vêm de dados, por personagem e por nível de ferimento. Nada de número fixo no código (trocar personagens, armas, passar de cs para ms depois).

## 3. Espaço

- 1 quadrado = 50 cm. Posições em múltiplos de 0,5 quadrado (centro, linha ou vértice). Diagonal = 1,5 quadrado.
- Cada combatente tem posição e direção para onde aponta. Distância = entre as posições dos dois (lanceiro no 1 e espadachim no 7 = distância 6).
- O corpo é um ponto para saber quando a ponta chega, e tem 0,5 quadrado de espessura para a perfuração.
- [SUPOSIÇÃO] Arena de 20 x 10 quadrados com paredes nas bordas. Um ataque só pode ser armado se houver o espaço livre (lado / atrás) que a tabela da arma exige.
- Versão complexa (grid). As cinco ESCOLHAS do documento ficam como opções de configuração, com a complexa como padrão.

## 4. Movimentos

- Três fases: armação, execução, retomada. Cada movimento ocupa partes do corpo (pernas, braços, tronco, corpo todo).
- Dois movimentos podem acontecer juntos se não usam a mesma parte (andar + atacar pode, atacar + defender não, passo + corrida não).
- A armação pode ser cancelada, custando o mesmo tempo já armado. A execução não tem volta. Uma armação concluída pode ser segurada (a parte fica ocupada). Finta = armação + cancelamento ou armação + outra ação, sem mecânica própria.
- Deslocamento linear durante a execução do passo. Meio passo: mesma armação e retomada, metade da execução. Passos de 1,5: valores da tabela. Sequência de passos: uma armação + soma das execuções + uma retomada.
- Esperar é um movimento sem parte do corpo.
- [SUPOSIÇÃO] Passo rápido e corrida: sem retomada, o combatente para quando decide parar. Corrida usa a tabela de aceleração.
- Virar 90° usa o tempo da tabela. 180° é o dobro.

### Quebrar o ângulo

- Quem quebra o ângulo já sai virado para o inimigo. Quem está mirando precisa realinhar, e só durante a armação (o tempo de realinhar soma na armação). Se o inimigo sair da linha durante a execução, o golpe segue na linha antiga.
- Realinhar = arredondar(virar 90° × ângulo ÷ 90), ângulo = arctan(deslocamento lateral ÷ distância). Reproduz a tabela do documento (usar a tabela como teste).

## 5. Ataques

### Estocada

- No início da execução a ponta está no alcance mínimo. Avança linear até o alcance máximo no fim da execução, na linha fixada no início da execução. Velocidade = (alcance máx − alcance mín) ÷ execução. Não usar a coluna "execução por quadrado" (arredondada).
- Se o atacante se desloca durante a execução, a ponta soma esse deslocamento.
- Acerta quando a ponta alcança a posição do alvo e o alvo está a menos de 0,5 quadrado da linha.
- [SUPOSIÇÃO] Alvo mais perto que o alcance mínimo no início da execução não é atingido.

### Corte da espada longa

- Diagrama de área e tabela de tempos do documento (instante em que a lâmina chega em cada quadrado, contado do início da execução). Texto e diagrama discordando, vale o diagrama.
- Lado: direita para a esquerda por padrão. Na opção complexa o espadachim escolhe e a tabela espelha.

### Corte da espada curta

- [SUPOSIÇÃO] Atinge os três quadrados à distância 1 (direita, frente, esquerda) aos 5, 10 e 15cs da execução.

### Troca de arma

- Lança não ataca alvo abaixo do alcance mínimo. Trocar de arma segue a tabela (largar + sacar) e ocupa os braços.

## 6. Percepção, defesa, esquiva e ferimento

### Percepção

- Toda vez que o inimigo começa algo novo (armação de qualquer movimento, cancelamento, troca de arma), nasce uma percepção para o outro, contada do início daquela armação. Rola 1d10 nesse momento (RNG com semente, ou dado digitado à mão).
- Em início + Mínimo: "percebe". [SUPOSIÇÃO] Recebe só a categoria (vem um golpe / está se deslocando / armou defesa / está trocando de arma).
- Em início + arredondar(Mínimo × (15 + d10) ÷ 10): "vê o alvo" e recebe os detalhes (corte ou estocada, lado do corte, direção do deslocamento).
- O controlador é avisado nos dois instantes e pode reagir já no primeiro (às cegas) ou esperar o segundo.
- Regra de ouro: um controlador nunca recebe informação que o personagem ainda não percebeu. Uma finta é indistinguível de um ataque real até a execução começar ou a armação ser cancelada.

### Defesa

- Armação conforme a tabela da arma em mãos. Fica armada pelo tempo que quiser (braços ocupados). Retomada ao desfazer.
- Funciona se estiver armada, na linha certa, antes do impacto. Com a defesa já armada, basta ter percebido antes do impacto.
- Linha errada = defendeu uma finta, o tipo errado (corte x estocada) ou o ângulo antigo. Correção, contada do início da armação do inimigo: Ver o alvo + Mínimo + armação da nova defesa. Se ainda não tinha começado a armar, não paga o Mínimo extra.
- Quem defendeu uma finta paga retomada da defesa + armação da nova.
- Defesa tardia (pronta depois do contato começar): não anula o golpe, só encerra o tempo de contato.
- [SUPOSIÇÃO] Defesa bem-sucedida anula o golpe e o atacante segue para a retomada normal. Qualquer arma defende qualquer golpe.

### Esquiva

- Sem tabela própria: um movimento da lista usado como reação. Escapa se, quando a ponta/lâmina chegaria, o corpo já saiu da área (fora do alcance ou a 0,5 quadrado ou mais da linha).
- Atingido enquanto saía pela lateral: local = braço, sem rolar d10.

### Ferimento

- Tempo de contato = do instante em que a arma chega no corpo até o primeiro de: fim da execução, alvo sai da área, defesa fica pronta.
- Estocada compara com a perfuração total, corte com a travessia.
- Contato 0 = raspão. Menor que a metade = leve. Da metade até o total = sério. Igual ou maior que o total = grave.
- Local: d10 (1-5 tronco, 6-7 braço, 8-9 perna, 10 cabeça).
- Grave no tronco ou qualquer ferimento na cabeça = vital = fora de combate. O combate acaba aí ou em rendição.
- Efeito: armação e retomada da parte ferida aumentam (leve +10%, sério +25%, grave +50%, arredondado). Execução não muda. Braço afeta ataques, defesas e troca de arma. Perna afeta deslocamentos. Tronco afeta tudo. Dois ferimentos na mesma parte sobem um nível.
- Usar as fichas do documento. Movimentos fora das fichas: mesma fórmula.
- [SUPOSIÇÃO] O ferimento vale para os movimentos iniciados depois dele. Tronco + membro feridos: usa o pior nível dos dois.
- Os dois podem se acertar ao mesmo tempo. O "dano" das armas não é usado.

## 7. Controladores

Cada combatente tem um controlador, com a mesma interface: recebe só o que o personagem percebeu e o estado do próprio corpo, e devolve uma fila de ações (pode ser a sequência inteira, ex.: passo + estocada + passo). O motor chama o controlador quando ele percebe algo novo ou quando uma parte do corpo fica livre. Aí ele pode manter, cancelar armações ou trocar o plano.

1. Roteiro: as "Perguntas de Ações e Reações" viram um arquivo de configuração por combatente (distância que mantém, o que faz se perceber aproximação, ataque, retomada do inimigo, parede atrás, ataque defendido, quanto espera se nada acontecer etc.). É o comportamento padrão.
2. Humano: declara ações pela interface. Quando não decide, vale o roteiro.

[SUPOSIÇÃO] Primeiro roteiro x roteiro (rodar muitos duelos e ver os números), depois humano x roteiro. Dois humanos no mesmo computador fica para depois, com declaração em segredo.

Escrever um roteiro inicial razoável para cada um, como arquivo de dados editável.

## 8. Saída

- Linha do tempo principal no formato do documento: tabela "cs | o que aconteceu".
- Linha do tempo de cada combatente: por parte do corpo, o que está fazendo e quando fica livre.
- No grid: posições, direção, área do ataque em armação/execução.
- Modo "mestre" (mostra tudo) e modo "jogador" (só o que aquele personagem percebeu).
- Passo a passo por evento, com avançar e voltar, e exportação do registro em texto.
- Modo em lote: N duelos com sementes diferentes e resumo (quem venceu, duração, ferimentos).

## 9. Testes obrigatórios

1. Consequências: lanceiro no 1, espadachim no 7. No 0 o lanceiro arma passo de avanço e estocada. O espadachim percebe no 14 e dá passo de recuo. Esperado: 21 lanceiro no quadrado 2; 23 espadachim começa a execução; 24 começa a estocada; 31 pernas do lanceiro livres; 32 espadachim sai da área; 34 fim da execução, errou; 41 espadachim no 8; 54 espadachim livre, nova troca; saldo do lanceiro = 14.
2. Mesmo cenário, espadachim parado: ponta chega no 32, contato 2cs, ferimento sério.
3. Percepção (estocada da lança com impacto no 34, espadachim defende com espada longa): defesa já armada → percebe no 14, defende. Às cegas sem defesa armada → pronta no 26, defende. Vendo o alvo com d10 = 4 → 27 + 12 = 39, não defende a tempo.
4. Faixas de percepção: lanceiro 16 / 26 a 40; espadachim 14 / 22 a 35.
5. Realinhar: a fórmula reproduz a tabela do documento para as distâncias 1 a 5, nos dois personagens.
6. Fichas: a fórmula de ferimento reproduz todas as linhas das fichas do documento.
7. Gravidade: lança com contato 0 / 1 / 2 / 3cs = raspão / leve / sério / grave.

Se algum teste não fechar com as regras como estão escritas, não ajustar o número: mostrar a conta e onde diverge.
