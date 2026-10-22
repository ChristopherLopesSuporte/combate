import type {
  Algoritmo,
  Atividade,
  Aviso,
  Carta,
  CondicaoPasso,
  Cs,
  Direcao,
  EntradaLog,
  EstadoCombatente,
  EstadoDuelo,
  FaixaResposta,
  Ficha,
  FolhaReacao,
  Golpe,
  Linha,
  MotivoParada,
  PassoAlgoritmo,
  Quad,
  Situacao
} from './tipos';
import { SITUACOES } from './tipos';
import {
  arred,
  csPorQuadrado,
  execucaoAte,
  golpeEfetivo,
  instanteComprometimento,
  instanteIdentificacao,
  instanteImpacto,
  parryEfetivo,
  tempoCorrida,
  voltarAGuarda,
  type Contexto,
  type ViaDefesa
} from './derivacao';
import {
  degrausEntre,
  dentroDoAlcance,
  direcaoPara,
  distancia,
  espacoLivre,
  golpeCabe,
  mover,
  naFrente,
  orientacaoPara,
  vetorDaDirecao
} from './espaco';
import { parryCobre, resolverFinta, resolverImpacto, variacaoDefesa } from './resolucao';
import { clonarFolhas, folhaVazia } from './config/folhas';

/**
 * =============================================================================
 * MOTOR CONTINUO - O RELOGIO E OS PONTOS DE DECISAO
 * =============================================================================
 *
 * Nao existe turno. Os dois se movem ao mesmo tempo. O relogio anda sozinho e
 * PARA em todo evento que alguem percebe: o inimigo comecou uma acao, voce
 * identificou o golpe, o impacto chegou, sua acao terminou.
 *
 * Cada combatente tem duas linhas: a dos BRACOS (ou do corpo inteiro) e a das
 * PERNAS. Partes diferentes juntam: as pernas avancam enquanto os bracos
 * atacam. A mesma parte nao junta: atacar e aparar sao os mesmos bracos.
 *
 * A folha de reacao responde sozinha ao que o combatente percebe. Toda
 * resposta que depende do inimigo custa uma reacao (regra do playtest): a acao
 * so' COMECA depois desse custo.
 */

// =============================================================================
// OPCOES E ESCOLHAS
// =============================================================================

export interface OpcaoAcao {
  id: string;
  tipo: Atividade['tipo'];
  rotulo: string;
  detalhe?: string;
  disponivel: boolean;
  motivo?: string;
  golpeId?: string;
  linha?: Linha;
  direcao?: Direcao;
  quadrados?: Quad;
  variante?: 'tronco' | 'deslocamento' | 'recuo';
  /** Sugestao de via de reacao para esta opcao no momento atual. */
  viaSugerida?: ViaDefesa;
}

export interface Escolha {
  combatenteId: string;
  opcaoId: string;
  /** Qual degrau da escada de reacao pagar. Sem isto, usa o sugerido. */
  via?: ViaDefesa;
  /** Golpe curto: ate' onde a ponta vai. Sem isto, usa a distancia real. */
  distancia?: Quad;
  /** Quantos quadrados andar. */
  quadrados?: Quad;
  /** Segurar o golpe em Guarda Armada quando a armacao fechar. */
  segurar?: boolean;
  /** Rotulo extra para o log (a folha diz de qual pergunta veio). */
  origem?: string;
}

export interface OpcoesDuelo {
  /** Distancia inicial entre os dois, em quadrados (o playtest sugere 14). */
  distanciaInicial?: Quad;
  /** Gerador de numeros: injetavel para o duelo ficar reproduzivel. */
  rng?: () => number;
}

/** Texto curto de cada pergunta da folha, na ordem de prioridade. */
export const ROTULO_SITUACAO: Record<Situacao, string> = {
  aproximacao: 'Se perceber aproximacao',
  distanciamento: 'Se perceber distanciamento',
  ataque: 'Se perceber o ataque',
  armado: 'Se perceber o inimigo parado com o ataque armado',
  retomada: 'Se perceber o inimigo na retomada',
  perto_demais: 'Se o inimigo chegar perto demais para a sua arma',
  parede_atras: 'Se perceber a parede atras de voce',
  meu_ataque_falhou: 'Se o seu ataque for aparado ou errar',
  meu_ataque_acertou: 'Se o seu ataque acertar',
  fui_acertado: 'Se for acertado',
  troca_arma: 'Se perceber o inimigo trocando de arma',
  quebra_angulo: 'Se perceber o inimigo quebrando o angulo'
};

// =============================================================================
// CRIACAO
// =============================================================================

export function criarDuelo(ctx: Contexto, opcoes: OpcoesDuelo = {}): EstadoDuelo {
  const ids = Object.keys(ctx.fichas);
  const [a, b] = ids;
  const d = opcoes.distanciaInicial ?? 14;
  const meioY = ctx.regras.salaAltura / 2;

  // Na sala, o lanceiro comeca a 5 quadrados da parede. Se a distancia nao
  // couber a partir dali, os dois ficam centrados.
  let xA = ctx.regras.distanciaParedeInicial;
  if (xA + d > ctx.regras.salaLargura) xA = (ctx.regras.salaLargura - d) / 2;
  const xs = [xA, xA + d];

  const combatentes: Record<string, EstadoCombatente> = {};
  for (const [i, id] of ids.entries()) {
    const ficha = ctx.fichas[id];
    const folhas = clonarFolhas(id);
    for (const armaId of ficha.armas) folhas[armaId] ??= folhaVazia();
    const c: EstadoCombatente = {
      fichaId: id,
      posicao: { x: xs[i] ?? xs[0], y: meioY },
      // Um de frente para o outro.
      orientacao: i === 0 ? 0 : 4,
      hp: ficha.hp,
      atividade: null,
      pernas: null,
      cartas: [],
      contrapePendente: 0,
      penalidadeRetomada: 0,
      fintasFalhadas: {},
      identificou: false,
      armaEmMaos: ficha.armaEmMaos,
      algoritmo: { passos: [] },
      indicePasso: 0,
      repeticoesFeitas: 0,
      folhas
    };
    rearmarReflexo(c);
    combatentes[id] = c;
  }

  return {
    // O duelo nasce em preparacao: e' quando cada lado responde a folha e
    // monta o plano. So' sai daqui pelo "Iniciar combate".
    fase: 'preparacao',
    tempo: 0,
    combatentes,
    ordem: [a, b],
    log: [
      {
        tempo: 0,
        texto: `Duelo comeca a ${d} quadrados (${(d * ctx.regras.metrosPorQuadrado).toFixed(1)}m).`,
        tom: 'neutro'
      }
    ],
    avisos: [],
    motivo: 'inicio',
    terminado: false,
    sala: { largura: ctx.regras.salaLargura, altura: ctx.regras.salaAltura }
  };
}

// =============================================================================
// CONSULTAS
// =============================================================================

export function inimigoDe(estado: EstadoDuelo, id: string): string {
  return estado.ordem.find((x) => x !== id) ?? id;
}

export function distanciaEntre(estado: EstadoDuelo, ctx: Contexto): Quad {
  const [a, b] = estado.ordem;
  return distancia(estado.combatentes[a].posicao, estado.combatentes[b].posicao, ctx.regras);
}

function fichaDe(ctx: Contexto, id: string): Ficha {
  return ctx.fichas[id];
}

function armaDe(ctx: Contexto, estado: EstadoDuelo, id: string) {
  return ctx.armas[estado.combatentes[id].armaEmMaos];
}

/** A folha da arma que esta' na mao agora. */
export function folhaAtual(c: EstadoCombatente): FolhaReacao {
  return c.folhas[c.armaEmMaos] ?? folhaVazia();
}

/** Golpe com os tempos/dano ja' ajustados para quem o usa. */
export function golpeDe(ctx: Contexto, estado: EstadoDuelo, id: string, golpeId: string): Golpe | null {
  const arma = armaDe(ctx, estado, id);
  const base = arma.golpes.find((g) => g.id === golpeId);
  if (!base) return null;
  return golpeEfetivo(fichaDe(ctx, id), arma, base, ctx);
}

/** Bracos livres para uma acao nova. Um aparar em curso pode ser redirecionado. */
function bracosLivres(c: EstadoCombatente): boolean {
  return !c.atividade || (c.atividade.tipo === 'parry' && !c.atividade.segurando);
}

/** Pernas livres: sem passo em curso e sem acao de corpo inteiro. */
export function pernasLivres(c: EstadoCombatente): boolean {
  return !c.pernas && c.atividade?.parte !== 'corpo';
}

/** O inimigo esta' na frente deste combatente? */
export function inimigoNaFrente(estado: EstadoDuelo, id: string): boolean {
  const eu = estado.combatentes[id];
  const outro = estado.combatentes[inimigoDe(estado, id)];
  return naFrente(eu.posicao, eu.orientacao, outro.posicao);
}

/**
 * Tudo que este combatente pode fazer agora, com o porque de cada bloqueio.
 * A tela mostra os indisponiveis tambem: saber que a estocada morreu porque a
 * parede esta' atras E' a informacao do duelo.
 */
export function opcoesPara(estado: EstadoDuelo, ctx: Contexto, id: string): OpcaoAcao[] {
  const eu = estado.combatentes[id];
  const outro = estado.combatentes[inimigoDe(estado, id)];
  const ficha = fichaDe(ctx, id);
  const arma = armaDe(ctx, estado, id);
  const d = distanciaEntre(estado, ctx);
  const opcoes: OpcaoAcao[] = [];

  const bracos = bracosLivres(eu);
  const segurando = Boolean(eu.atividade?.segurando);
  const pernas = pernasLivres(eu);
  const frente = naFrente(eu.posicao, eu.orientacao, outro.posicao);
  const viaSugerida = sugerirVia(estado, id);
  const mp = ctx.regras.meioPasso;

  const BRACOS = segurando ? 'segurando um golpe em Guarda Armada' : 'os bracos ja estao em outra acao';
  const PERNAS = 'as pernas ja estao em outra acao';
  const ANGULO = 'o inimigo saiu da sua frente: vire antes';

  // --- Ataques -------------------------------------------------------------
  for (const base of arma.golpes) {
    const golpe = golpeEfetivo(ficha, arma, base, ctx);
    const noAlcance = dentroDoAlcance(golpe, d);
    const espaco = golpeCabe(golpe, eu.posicao, outro.posicao, ctx.regras);
    const impacto = instanteImpacto(golpe, Math.min(d, golpe.alcanceMax));
    const foraDoAlcance = `fora do alcance (distancia ${d.toFixed(1)} quad)`;

    opcoes.push({
      id: `ataque:${golpe.id}`,
      tipo: 'ataque',
      rotulo: golpe.nome,
      detalhe: `armacao ${golpe.armacao} · impacto ${impacto}cs · dano ${golpe.dano} · ${golpe.alcanceMin} a ${golpe.alcanceMax} quad`,
      disponivel: bracos && frente && noAlcance && espaco.ok,
      motivo: !bracos ? BRACOS : !frente ? ANGULO : !noAlcance ? foraDoAlcance : espaco.motivo,
      golpeId: golpe.id,
      linha: golpe.linha,
      viaSugerida
    });

    // Meio passo atacando: as pernas avancam meio quadrado e os bracos soltam
    // o golpe. O alcance cresce meio quadrado.
    const dMeio = d - mp;
    const noAlcanceMeio = dMeio >= golpe.alcanceMin && dMeio <= golpe.alcanceMax;
    opcoes.push({
      id: `meio_passo:${golpe.id}`,
      tipo: 'ataque',
      rotulo: `Meio passo + ${golpe.nome}`,
      detalhe: `impacto ${instanteImpacto(golpe, Math.max(0, dMeio))}cs · alcance ${golpe.alcanceMin + mp} a ${golpe.alcanceMax + mp} quad`,
      disponivel: bracos && pernas && frente && noAlcanceMeio && espaco.ok,
      motivo: !bracos
        ? BRACOS
        : !pernas
          ? PERNAS
          : !frente
            ? ANGULO
            : !noAlcanceMeio
              ? foraDoAlcance
              : espaco.motivo,
      golpeId: golpe.id,
      linha: golpe.linha,
      viaSugerida
    });

    // A finta so' vale se o golpe fingido alcancaria o alvo dali.
    opcoes.push({
      id: `finta:${golpe.id}`,
      tipo: 'finta',
      rotulo: `Fintar ${golpe.nome}`,
      detalhe: `arma e cancela em ${instanteComprometimento(golpe, ctx.regras)}cs (85% da armacao) · d100+HAB contra d100+PER`,
      disponivel: bracos && frente && noAlcance && espaco.ok,
      motivo: !bracos
        ? BRACOS
        : !frente
          ? ANGULO
          : !noAlcance
            ? `a finta so vale se o golpe alcancaria (distancia ${d.toFixed(1)} quad)`
            : espaco.motivo,
      golpeId: golpe.id,
      linha: golpe.linha,
      viaSugerida
    });
  }

  // --- Defesas -------------------------------------------------------------
  const parry = parryEfetivo(ficha, arma, ctx);
  const desloc = ficha.esquiva.deslocamento;
  const totalDesloc = desloc.armacao + desloc.execucao + desloc.retomada;
  const bracosDefesa = bracos || segurando;
  const linhas: Linha[] = ['central', 'alto', 'lateral', 'baixo'];
  for (const linha of linhas) {
    opcoes.push({
      id: `parry:${linha}`,
      tipo: 'parry',
      rotulo: `Aparar (${linha})`,
      detalhe: `execucao ${parry}cs · cobre so' a linha ${linha}`,
      disponivel: bracosDefesa && frente,
      motivo: !bracosDefesa ? BRACOS : !frente ? ANGULO : undefined,
      linha,
      viaSugerida
    });
  }
  for (const linha of linhas) {
    opcoes.push({
      id: `rebater:${linha}`,
      tipo: 'rebater',
      rotulo: `Rebater e sair da linha (${linha})`,
      detalhe: `os bracos desviam a arma em ${parry}cs · as pernas saem da linha em ${totalDesloc}cs`,
      disponivel: bracosDefesa && pernas && frente,
      motivo: !bracosDefesa ? BRACOS : !pernas ? PERNAS : !frente ? ANGULO : undefined,
      linha,
      viaSugerida
    });
  }

  for (const [variante, fases] of Object.entries(ficha.esquiva) as [
    'tronco' | 'deslocamento' | 'recuo',
    { armacao: Cs; execucao: Cs; retomada: Cs }
  ][]) {
    const total = fases.armacao + fases.execucao + fases.retomada;
    const efeito =
      variante === 'deslocamento'
        ? 'sai da linha: o golpe erra por completo'
        : variante === 'recuo'
          ? 'fica na mesma linha: dentro do alcance so atrasa o golpe'
          : 'ainda sem efeito definido no playtest';
    opcoes.push({
      id: `esquiva:${variante}`,
      tipo: 'esquiva',
      rotulo: variante === 'deslocamento' ? 'Deslocamento lateral' : variante === 'recuo' ? 'Recuo (esquiva)' : 'Esquiva de tronco',
      detalhe: `${fases.armacao}+${fases.execucao}+${fases.retomada}=${total}cs · ${efeito}`,
      disponivel: bracosDefesa && pernas,
      motivo: !bracosDefesa ? BRACOS : !pernas ? PERNAS : undefined,
      variante,
      viaSugerida
    });
  }

  // --- Movimento -----------------------------------------------------------
  const direcoes: [Direcao, Cs, string][] = [
    ['frente', ficha.passo.avanco, 'avanco'],
    ['tras', ficha.passo.recuo, 'recuo'],
    ['esquerda', ficha.passo.lateral, 'lateral'],
    ['direita', ficha.passo.lateral, 'lateral']
  ];
  for (const [direcao, tempo, nome] of direcoes) {
    opcoes.push({
      id: `passo:${direcao}`,
      tipo: 'passo',
      rotulo: `Passo ${direcao}`,
      detalhe: `${tempo}cs (${nome}) · 1 quadrado · junta com os bracos`,
      disponivel: pernas,
      motivo: pernas ? undefined : PERNAS,
      direcao,
      quadrados: 1,
      viaSugerida
    });
  }

  opcoes.push({
    id: 'passo_rapido:frente',
    tipo: 'passo_rapido',
    rotulo: 'Passo rapido (frente)',
    detalhe: `${ficha.passo.rapido}cs por quadrado · guarda de pe`,
    disponivel: pernas,
    motivo: pernas ? undefined : PERNAS,
    direcao: 'frente',
    quadrados: 1,
    viaSugerida
  });

  const corrida = tempoCorrida(ficha, 5, ctx.regras);
  opcoes.push({
    id: 'corrida:frente',
    tipo: 'corrida',
    rotulo: 'Correr',
    detalhe: `5 quad: armacao ${corrida.armacao} + ${corrida.execucao} + frenagem ${corrida.retomada}cs · anda mais ${corrida.quadradosFrenagem.toFixed(1)} quad freando · trava o corpo`,
    disponivel: bracos && pernas,
    motivo: !bracos ? BRACOS : !pernas ? PERNAS : undefined,
    direcao: 'frente',
    quadrados: 5,
    viaSugerida
  });

  // Virar no lugar: 90 graus custa um passo lateral, 45 custa metade.
  const alvoOrientacao = orientacaoPara(eu.posicao, outro.posicao);
  const degraus = degrausEntre(eu.orientacao, alvoOrientacao);
  opcoes.push({
    id: 'virar',
    tipo: 'virar',
    rotulo: 'Virar para o inimigo',
    detalhe: `${degraus * 45} graus · ${arred((degraus * ficha.passo.lateral) / 2)}cs`,
    disponivel: pernas && degraus > 0,
    motivo: !pernas ? PERNAS : degraus === 0 ? 'ja esta virado para ele' : undefined,
    viaSugerida
  });

  opcoes.push({
    id: 'finta_corpo',
    tipo: 'finta_corpo',
    rotulo: 'Finta de corpo (fingir um passo)',
    detalhe: `${ctx.regras.fintaCorpo}cs · d100+HAB contra d100+PER: se ganhar, ele percebe uma aproximacao`,
    disponivel: pernas,
    motivo: pernas ? undefined : PERNAS,
    viaSugerida
  });

  // --- Outras --------------------------------------------------------------
  opcoes.push({
    id: 'espera',
    tipo: 'espera',
    rotulo: 'Esperar',
    detalhe: 'segura a guarda e deixa o relogio andar',
    disponivel: true,
    viaSugerida
  });

  const at = eu.atividade;
  if (at?.tipo === 'ataque' && !at.segurando && !at.ehFinta && estado.tempo < at.cancelavelAte) {
    opcoes.push({
      id: 'cancelar',
      tipo: 'cancelar',
      rotulo: 'Cancelar o golpe',
      detalhe: `da ate ${at.cancelavelAte}cs (85% da armacao) · paga a reacao`,
      disponivel: true,
      viaSugerida
    });
  }

  if (
    at?.tipo === 'ataque' &&
    !at.segurando &&
    !at.ehFinta &&
    estado.tempo >= at.fimArmacao &&
    estado.tempo < at.fimExecucao
  ) {
    const golpe = at.golpeId ? golpeDe(ctx, estado, id, at.golpeId) : null;
    opcoes.push({
      id: 'guarda_armada:segurar',
      tipo: 'guarda_armada',
      rotulo: 'Segurar em Guarda Armada',
      detalhe: `o golpe fica pronto e sai sem armacao · pode andar segurando · o inimigo sabe qual e · defender custa voltar a guarda (${
        golpe ? voltarAGuarda(golpe, ctx.regras) : '?'
      }cs)`,
      disponivel: true,
      golpeId: at.golpeId,
      viaSugerida: 'antecipacao'
    });
  }

  if (at?.segurando) {
    opcoes.push({
      id: 'guarda_armada:soltar',
      tipo: 'ataque',
      rotulo: 'Soltar o golpe segurado',
      detalhe: 'so a execucao: a armacao ja foi paga',
      disponivel: frente,
      motivo: frente ? undefined : ANGULO,
      golpeId: at.golpeId,
      viaSugerida
    });
  }

  for (const outraArma of ficha.armas.filter((x) => x !== eu.armaEmMaos)) {
    const alvo = ctx.armas[outraArma];
    opcoes.push({
      id: `troca_arma:${outraArma}`,
      tipo: 'troca_arma',
      rotulo: `Trocar para ${alvo.nome}`,
      detalhe: `largar ${arma.largar} + sacar ${alvo.sacar} = ${arma.largar + alvo.sacar}cs de mao vazia`,
      disponivel: bracos,
      motivo: bracos ? undefined : BRACOS,
      viaSugerida
    });
  }

  return opcoes;
}

/**
 * Qual degrau da escada de reacao cabe agora, pelo motivo da ultima parada.
 * O admin pode trocar na tela; isto e' so' o default honesto.
 */
export function sugerirVia(estado: EstadoDuelo, id: string): ViaDefesa {
  const aviso = estado.avisos.find((a) => a.combatenteId === id);
  if (!aviso) return 'reacao';
  switch (aviso.motivo) {
    case 'inicio':
    case 'acao_terminou':
    case 'movimento_terminou':
      // Ninguem te surpreendeu: o que nao depende do inimigo nao custa nada.
      return 'antecipacao';
    case 'identificou_golpe':
      return 'leitura';
    case 'carta_disparou':
      return 'reflexo';
    default:
      // Toda mudanca que depende do inimigo custa uma reacao.
      return 'reacao';
  }
}

/** Custo em cs do degrau de reacao escolhido. */
export function custoDaVia(ficha: Ficha, via: ViaDefesa): Cs {
  switch (via) {
    case 'antecipacao':
      return 0;
    case 'reflexo':
    case 'reacao':
      return ficha.reacao.simples;
    case 'condicao':
      return ficha.reacao.condicao;
    case 'leitura':
      // A identificacao ja' aconteceu (foi ela que parou o relogio); o que
      // falta pagar e' so' o corpo obedecer.
      return ficha.reacao.simples;
    case 'escolha':
      return ficha.reacao.escolha;
  }
}

// =============================================================================
// APLICAR ESCOLHAS
// =============================================================================

function logar(estado: EstadoDuelo, entrada: EntradaLog) {
  estado.log.push(entrada);
}

/**
 * Monta a atividade da escolha e pendura na linha do tempo do combatente.
 * A acao comeca em `tempo + custo da via`, nunca no instante da decisao.
 */
export function aplicarEscolhas(estado: EstadoDuelo, ctx: Contexto, escolhas: Escolha[]): EstadoDuelo {
  const novo = clonar(estado);
  // Avisos que nascem da propria escolha (o inimigo ve a Guarda Armada).
  const novosAvisos: Aviso[] = [];

  for (const escolha of escolhas) {
    const id = escolha.combatenteId;
    const eu = novo.combatentes[id];
    const ficha = fichaDe(ctx, id);
    const opcoes = opcoesPara(novo, ctx, id);
    const opcao = opcoes.find((o) => o.id === escolha.opcaoId);
    if (!opcao) continue;
    const origem = escolha.origem ? ` (${escolha.origem})` : '';

    if (opcao.id === 'espera') continue;

    if (!opcao.disponivel) {
      logar(novo, {
        tempo: novo.tempo,
        combatenteId: id,
        texto: `${ficha.nome}: ${opcao.rotulo} nao acontece (${opcao.motivo}).`,
        tom: 'aviso'
      });
      continue;
    }

    const via = escolha.via ?? opcao.viaSugerida ?? 'reacao';

    if (opcao.id === 'guarda_armada:segurar' && eu.atividade) {
      // O golpe fica pendurado: sem impacto marcado ate' alguem soltar.
      eu.atividade.segurando = true;
      eu.atividade.fimExecucao = Infinity;
      eu.atividade.fimRetomada = Infinity;
      logar(novo, {
        tempo: novo.tempo,
        combatenteId: id,
        texto: `${ficha.nome} segura o ${eu.atividade.nome} em Guarda Armada${origem}.`,
        contas: [
          'pode andar segurando',
          'o adversario passa a saber exatamente qual e o golpe',
          'defender agora custa voltar a guarda + reacao + execucao'
        ],
        tom: 'ataque'
      });
      novosAvisos.push({
        combatenteId: inimigoDe(novo, id),
        motivo: 'inimigo_moveu',
        situacao: `armado:${eu.atividade.golpeId}`,
        texto: `${ficha.nome} esta parado com o ${eu.atividade.nome} armado.`
      });
      continue;
    }

    if (opcao.id === 'cancelar' && eu.atividade) {
      const momento = novo.tempo + custoDaVia(ficha, via);
      if (momento > eu.atividade.cancelavelAte) {
        logar(novo, {
          tempo: novo.tempo,
          combatenteId: id,
          texto: `${ficha.nome} tenta cancelar, mas o golpe passa do comprometimento antes: sai mesmo assim.`,
          contas: [`cancelar fica pronto em ${momento}cs, o limite era ${eu.atividade.cancelavelAte}cs`],
          tom: 'aviso'
        });
        continue;
      }
      // O golpe vira finta: a armacao para no instante do cancelamento.
      eu.atividade.ehFinta = true;
      eu.atividade.fimExecucao = momento;
      eu.atividade.fimRetomada = momento;
      eu.atividade.cancelavelAte = momento;
      logar(novo, {
        tempo: novo.tempo,
        combatenteId: id,
        texto: `${ficha.nome} cancela o ${eu.atividade.nome}${origem}, parado em ${momento}cs.`,
        tom: 'neutro'
      });
      continue;
    }

    // Em Guarda Armada, qualquer defesa paga antes o desmanche do golpe pronto.
    const golpeSegurado =
      eu.atividade?.segurando && eu.atividade.golpeId
        ? golpeDe(ctx, novo, id, eu.atividade.golpeId)
        : null;
    const defesa = opcao.tipo === 'parry' || opcao.tipo === 'rebater' || opcao.tipo === 'esquiva';
    const extraGuarda = golpeSegurado && defesa ? voltarAGuarda(golpeSegurado, ctx.regras) : 0;
    const custo = custoDaVia(ficha, via) + extraGuarda;
    const inicio = novo.tempo + custo;

    const atividade = montarAtividade(novo, ctx, id, opcao, escolha, inicio);
    if (!atividade) continue;

    if (atividade.parte === 'pernas') eu.pernas = atividade;
    else eu.atividade = atividade;

    const parcelas =
      custo > 0
        ? ` (${via}${extraGuarda ? ` + voltar a guarda ${extraGuarda}` : ''}: +${custo}cs)`
        : ' (sem custo)';
    logar(novo, {
      tempo: novo.tempo,
      combatenteId: id,
      texto: `${ficha.nome} escolhe ${opcao.rotulo}${origem}${parcelas}, comeca em ${inicio}cs.`,
      tom: atividade.tipo === 'ataque' ? 'ataque' : 'neutro',
      contas:
        atividade.tipo === 'ataque' && !atividade.ehFinta
          ? [
              `armacao ate ${atividade.fimArmacao}cs`,
              `impacto em ${atividade.fimExecucao}cs`,
              `retomada ate ${atividade.fimRetomada}cs`,
              `da' para cancelar ate ${atividade.cancelavelAte}cs`
            ]
          : [`termina em ${atividade.fimRetomada}cs`]
    });
  }

  novo.avisos = novosAvisos;
  return novo;
}

function montarAtividade(
  estado: EstadoDuelo,
  ctx: Contexto,
  id: string,
  opcao: OpcaoAcao,
  escolha: Escolha,
  inicio: Cs
): Atividade | null {
  const ficha = fichaDe(ctx, id);
  const eu = estado.combatentes[id];
  const outro = estado.combatentes[inimigoDe(estado, id)];
  const arma = armaDe(ctx, estado, id);
  const d = distanciaEntre(estado, ctx);
  const base = { id: `${id}-${opcao.id}-${inicio}`, nome: opcao.rotulo, inicio, alvoId: inimigoDe(estado, id) };

  switch (opcao.tipo) {
    case 'ataque': {
      // Soltar a Guarda Armada: a armacao ja' foi paga, sai so' a execucao.
      if (opcao.id === 'guarda_armada:soltar' && eu.atividade?.segurando) {
        const golpe = golpeDe(ctx, estado, id, eu.atividade.golpeId!)!;
        const alvo = Math.min(escolha.distancia ?? d, golpe.alcanceMax);
        const execucao = arred(execucaoAte(golpe, alvo));
        return {
          ...base,
          parte: 'bracos',
          tipo: 'ataque',
          nome: golpe.nome,
          fimArmacao: inicio,
          fimExecucao: inicio + execucao,
          fimRetomada: inicio + execucao + golpe.retomada,
          cancelavelAte: inicio,
          golpeId: golpe.id,
          distancia: alvo,
          linha: golpe.linha
        };
      }

      const golpe = golpeDe(ctx, estado, id, opcao.golpeId!)!;
      const meioPasso = opcao.id.startsWith('meio_passo:');
      // No meio passo, a ponta so' precisa cobrir o que as pernas nao cobriram.
      const dPonta = meioPasso ? Math.max(0, d - ctx.regras.meioPasso) : d;
      const alvo = Math.min(escolha.distancia ?? dPonta, golpe.alcanceMax);
      const impacto = instanteImpacto(golpe, alvo);
      return {
        ...base,
        parte: meioPasso ? 'corpo' : 'bracos',
        tipo: 'ataque',
        fimArmacao: inicio + golpe.armacao,
        fimExecucao: inicio + impacto,
        fimRetomada: inicio + impacto + golpe.retomada,
        cancelavelAte: inicio + instanteComprometimento(golpe, ctx.regras),
        golpeId: golpe.id,
        distancia: alvo,
        linha: golpe.linha,
        segurando: false,
        ehFinta: false,
        meioPasso
      };
    }

    case 'finta': {
      // Arma o golpe de verdade e desiste no limite do comprometimento.
      const golpe = golpeDe(ctx, estado, id, opcao.golpeId!)!;
      const cancela = inicio + instanteComprometimento(golpe, ctx.regras);
      return {
        ...base,
        parte: 'bracos',
        tipo: 'ataque',
        nome: `Finta de ${golpe.nome}`,
        fimArmacao: inicio + golpe.armacao,
        fimExecucao: cancela,
        fimRetomada: cancela,
        cancelavelAte: cancela,
        golpeId: golpe.id,
        linha: golpe.linha,
        ehFinta: true
      };
    }

    case 'parry': {
      const parry = parryEfetivo(ficha, arma, ctx);
      return {
        ...base,
        parte: 'bracos',
        tipo: 'parry',
        fimArmacao: inicio,
        fimExecucao: inicio + parry,
        fimRetomada: inicio + parry,
        cancelavelAte: inicio,
        linha: opcao.linha
      };
    }

    case 'rebater': {
      // Os bracos batem na arma do inimigo e as pernas saem da linha, juntos.
      const parry = parryEfetivo(ficha, arma, ctx);
      const f = ficha.esquiva.deslocamento;
      const saida = f.armacao + f.execucao + f.retomada;
      return {
        ...base,
        parte: 'corpo',
        tipo: 'rebater',
        fimArmacao: inicio,
        fimExecucao: inicio + parry,
        fimSaida: inicio + saida,
        fimRetomada: inicio + Math.max(parry, saida),
        cancelavelAte: inicio,
        linha: opcao.linha,
        direcao: 'esquerda',
        quadrados: 0.5
      };
    }

    case 'esquiva': {
      const fases = ficha.esquiva[opcao.variante ?? 'tronco'];
      return {
        ...base,
        parte: 'corpo',
        tipo: 'esquiva',
        fimArmacao: inicio + fases.armacao,
        fimExecucao: inicio + fases.armacao + fases.execucao,
        fimRetomada: inicio + fases.armacao + fases.execucao + fases.retomada,
        // Passo e esquiva nao cancelam depois de comecar.
        cancelavelAte: inicio,
        direcao: opcao.variante === 'deslocamento' ? 'esquerda' : 'tras',
        quadrados: opcao.variante === 'tronco' ? 0 : 0.5
      };
    }

    case 'passo':
    case 'passo_rapido': {
      const quadrados = escolha.quadrados ?? opcao.quadrados ?? 1;
      const porQuadrado =
        opcao.tipo === 'passo_rapido'
          ? ficha.passo.rapido
          : opcao.direcao === 'frente'
            ? ficha.passo.avanco
            : opcao.direcao === 'tras'
              ? ficha.passo.recuo
              : ficha.passo.lateral;
      const total = arred(porQuadrado * quadrados);
      return {
        ...base,
        parte: 'pernas',
        tipo: opcao.tipo,
        fimArmacao: inicio,
        fimExecucao: inicio + total,
        fimRetomada: inicio + total,
        cancelavelAte: inicio,
        direcao: opcao.direcao,
        quadrados
      };
    }

    case 'corrida': {
      const quadrados = escolha.quadrados ?? opcao.quadrados ?? 5;
      const t = tempoCorrida(ficha, quadrados, ctx.regras);
      return {
        ...base,
        parte: 'corpo',
        tipo: 'corrida',
        fimArmacao: inicio + t.armacao,
        fimExecucao: inicio + t.armacao + t.execucao,
        fimRetomada: inicio + t.armacao + t.execucao + t.retomada,
        cancelavelAte: inicio,
        direcao: opcao.direcao,
        // Quem corre nao para na frente da lanca por decisao, para onde a
        // fisica deixa.
        quadrados: quadrados + t.quadradosFrenagem
      };
    }

    case 'virar': {
      const final = orientacaoPara(eu.posicao, outro.posicao);
      const total = arred((degrausEntre(eu.orientacao, final) * ficha.passo.lateral) / 2);
      return {
        ...base,
        parte: 'pernas',
        tipo: 'virar',
        fimArmacao: inicio,
        fimExecucao: inicio + total,
        fimRetomada: inicio + total,
        cancelavelAte: inicio,
        orientacaoFinal: final
      };
    }

    case 'finta_corpo':
      return {
        ...base,
        parte: 'pernas',
        tipo: 'finta_corpo',
        fimArmacao: inicio,
        fimExecucao: inicio + ctx.regras.fintaCorpo,
        fimRetomada: inicio + ctx.regras.fintaCorpo,
        cancelavelAte: inicio
      };

    case 'troca_arma': {
      const novaArmaId = opcao.id.split(':')[1];
      const nova = ctx.armas[novaArmaId];
      const total = arma.largar + nova.sacar;
      return {
        ...base,
        parte: 'bracos',
        tipo: 'troca_arma',
        nome: `Trocar para ${nova.nome}`,
        fimArmacao: inicio + arma.largar,
        fimExecucao: inicio + total,
        fimRetomada: inicio + total,
        cancelavelAte: inicio + arma.largar,
        golpeId: novaArmaId
      };
    }

    case 'espera':
    default:
      return null;
  }
}

// =============================================================================
// AVANCO DO RELOGIO
// =============================================================================

type Slot = 'atividade' | 'pernas';

interface Evento {
  tempo: Cs;
  tipo: MotivoParada;
  combatenteId: string;
  slot: Slot;
  /** Quem observa (identificacao e carta sao do lado de la'). */
  observadorId?: string;
}

/** Acoes que o outro lado percebe quando comecam. */
function avisaAoComecar(at: Atividade): boolean {
  if (at.tipo === 'ataque' || at.tipo === 'troca_arma' || at.tipo === 'finta_corpo') return true;
  if (at.tipo === 'passo' || at.tipo === 'passo_rapido' || at.tipo === 'corrida') {
    return at.direcao === 'frente' || at.direcao === 'tras';
  }
  return false;
}

function eventosFuturos(estado: EstadoDuelo, ctx: Contexto): Evento[] {
  const eventos: Evento[] = [];
  const t = estado.tempo;

  for (const id of estado.ordem) {
    const eu = estado.combatentes[id];
    const inimigoId = inimigoDe(estado, id);

    for (const slot of ['atividade', 'pernas'] as Slot[]) {
      const at = eu[slot];
      if (!at) continue;

      // Golpe pendurado em Guarda Armada nao tem nada marcado: ele so' volta
      // a existir na linha do tempo quando alguem decidir soltar.
      if (at.segurando) continue;

      // `>=` e nao `>`: acao que comeca no mesmo instante da decisao tambem
      // tem que avisar, e o flag evita repetir.
      if (at.inicio >= t && !at.avisouInicio && avisaAoComecar(at)) {
        eventos.push({ tempo: at.inicio, tipo: 'inimigo_comecou_acao', combatenteId: id, slot, observadorId: inimigoId });
      }

      if (at.tipo === 'ataque') {
        if (!at.ehFinta) {
          // Fim da ARMACAO e' troca de fase, nao fim da acao: e' aqui que da'
          // para segurar em Guarda Armada.
          if (at.fimArmacao > t) {
            eventos.push({ tempo: at.fimArmacao, tipo: 'fim_armacao', combatenteId: id, slot });
          }
          if (at.cancelavelAte > t) {
            eventos.push({ tempo: at.cancelavelAte, tipo: 'comprometimento', combatenteId: id, slot });
          }
          if (at.fimExecucao > t) {
            eventos.push({ tempo: at.fimExecucao, tipo: 'impacto', combatenteId: id, slot });
          }
        }

        // Identificacao pela leitura, do lado de quem observa. A finta se
        // le igual: por fora, ela e' um golpe sendo armado. Golpe solto da
        // Guarda Armada nao tem armacao para ler: o outro ja' sabia qual era.
        if (!estado.combatentes[inimigoId].identificou && at.golpeId && at.fimArmacao > at.inicio) {
          const arma = armaDe(ctx, estado, id);
          const base = arma.golpes.find((g) => g.id === at.golpeId);
          if (base) {
            const id0 = instanteIdentificacao(fichaDe(ctx, inimigoId), arma, base, ctx, fichaDe(ctx, id));
            const quando = at.inicio + id0;
            if (quando > t && quando < Math.min(at.fimExecucao, at.fimRetomada)) {
              eventos.push({ tempo: quando, tipo: 'identificou_golpe', combatenteId: id, slot, observadorId: inimigoId });
            }
          }
        }
      }

      // Defesa segurando a linha nao tem fim marcado: ela cai quando o golpe
      // chega (ou quando o dono escolhe outra coisa).
      if (at.sustentando) continue;

      if (at.fimRetomada >= t) {
        eventos.push({
          tempo: at.fimRetomada,
          tipo: slot === 'pernas' || at.tipo === 'corrida' ? 'movimento_terminou' : 'acao_terminou',
          combatenteId: id,
          slot
        });
      }
    }
  }

  // Instante infinito nao e' evento: e' golpe segurado esperando decisao.
  return eventos.filter((e) => Number.isFinite(e.tempo)).sort((a, b) => a.tempo - b.tempo);
}

/**
 * Anda o relogio ate' o proximo evento e devolve o estado parado nele.
 * Se ninguem tem nada marcado, o duelo fica onde esta': sem acao, sem tempo.
 */
export function avancar(estado: EstadoDuelo, ctx: Contexto): EstadoDuelo {
  if (estado.terminado) return estado;

  const eventos = eventosFuturos(estado, ctx);
  if (eventos.length === 0) return estado;

  const novo = clonar(estado);
  const proximo = eventos[0].tempo;
  const noInstante = eventos.filter((e) => e.tempo === proximo);
  novo.tempo = proximo;
  novo.avisos = [];

  for (const evento of noInstante) {
    aplicarEvento(novo, ctx, evento);
    if (novo.terminado) break;
  }

  novo.motivo = noInstante[0].tipo;
  return novo;
}

function aplicarEvento(estado: EstadoDuelo, ctx: Contexto, evento: Evento) {
  const dono = estado.combatentes[evento.combatenteId];
  const ficha = fichaDe(ctx, evento.combatenteId);
  const at = dono[evento.slot];
  if (!at) return;

  switch (evento.tipo) {
    case 'inimigo_comecou_acao': {
      at.avisouInicio = true;
      perceberInicio(estado, ctx, evento.combatenteId, evento.observadorId!, at);
      break;
    }

    case 'identificou_golpe': {
      const observadorId = evento.observadorId!;
      estado.combatentes[observadorId].identificou = true;
      const golpe = at.golpeId ? golpeDe(ctx, estado, evento.combatenteId, at.golpeId) : null;
      const quantoFalta = at.fimExecucao - estado.tempo;
      estado.avisos.push({
        combatenteId: observadorId,
        motivo: 'identificou_golpe',
        situacao: `ataque:${at.golpeId}`,
        texto: `Identificou: ${golpe?.nome ?? 'golpe'} (linha ${golpe?.linha ?? '?'}).`,
        contas: [
          `identificou em ${estado.tempo - at.inicio}cs de armacao`,
          at.ehFinta ? 'impacto ainda nao marcado' : `impacto chega em ${at.fimExecucao}cs (faltam ${quantoFalta}cs)`
        ]
      });
      logar(estado, {
        tempo: estado.tempo,
        combatenteId: observadorId,
        texto: `${fichaDe(ctx, observadorId).nome} identifica o ${golpe?.nome ?? 'golpe'}.`,
        contas: at.ehFinta ? [] : [`faltam ${quantoFalta}cs para o impacto`],
        tom: 'defesa'
      });
      break;
    }

    case 'fim_armacao': {
      logar(estado, {
        tempo: estado.tempo,
        combatenteId: evento.combatenteId,
        texto: `${ficha.nome}: armacao do ${at.nome} completa, o golpe esta a caminho.`,
        contas: [`impacto em ${at.fimExecucao}cs`],
        tom: 'ataque'
      });
      // Armacao fechada e' a janela da Guarda Armada: quem quiser segurar,
      // decide aqui.
      estado.avisos.push({
        combatenteId: evento.combatenteId,
        motivo: 'fim_armacao',
        texto: `Armacao completa. Soltar agora (impacto em ${at.fimExecucao}cs) ou segurar em Guarda Armada.`
      });
      break;
    }

    case 'comprometimento': {
      logar(estado, {
        tempo: estado.tempo,
        combatenteId: evento.combatenteId,
        texto: `${ficha.nome} passou do comprometimento: o golpe sai.`,
        tom: 'ataque'
      });
      break;
    }

    case 'impacto': {
      resolverGolpe(estado, ctx, evento.combatenteId);
      break;
    }

    case 'movimento_terminou':
    case 'acao_terminou': {
      concluirAtividade(estado, ctx, evento.combatenteId, evento.slot);
      break;
    }

    default:
      break;
  }
}

/** O observador ve uma acao do inimigo comecar. */
function perceberInicio(
  estado: EstadoDuelo,
  ctx: Contexto,
  donoId: string,
  observadorId: string,
  at: Atividade
) {
  const ficha = fichaDe(ctx, donoId);
  const observador = estado.combatentes[observadorId];

  if (at.tipo === 'ataque') {
    observador.identificou = false;
    const semArmacao = at.fimArmacao <= at.inicio;
    logar(estado, {
      tempo: estado.tempo,
      combatenteId: donoId,
      texto: semArmacao ? `${ficha.nome} solta o golpe que estava pronto.` : `${ficha.nome} comeca a armar.`,
      tom: 'ataque'
    });

    // Reflexo e condicao disparam com o INICIO do movimento ofensivo, sem
    // checar qual golpe e'. Por isso a finta os queima.
    const carta = dispararCarta(estado, ctx, observadorId, donoId, at);
    estado.avisos.push(
      carta
        ? {
            combatenteId: observadorId,
            motivo: 'carta_disparou',
            texto: `${fichaDe(ctx, observadorId).nome}: ${carta}`,
            contas: []
          }
        : {
            combatenteId: observadorId,
            motivo: 'inimigo_comecou_acao',
            texto: `${ficha.nome} comecou uma acao ofensiva. Ainda nao da' para saber qual.`
          }
    );
    return;
  }

  if (at.tipo === 'finta_corpo') {
    // Fingir um passo: se convencer, o outro percebe uma aproximacao.
    const r = resolverFinta({
      fintador: ficha,
      alvo: fichaDe(ctx, observadorId),
      fintasFalhadasAntes: observador.fintasFalhadas.corpo ?? 0,
      regras: ctx.regras,
      rolagemFintador: d100(estado),
      rolagemAlvo: d100(estado)
    });
    if (r.venceu) {
      logar(estado, {
        tempo: estado.tempo,
        combatenteId: donoId,
        texto: `${ficha.nome} finge um passo e ${fichaDe(ctx, observadorId).nome} acredita.`,
        contas: r.contas,
        tom: 'aviso'
      });
      estado.avisos.push({
        combatenteId: observadorId,
        motivo: 'inimigo_moveu',
        situacao: 'aproximacao',
        texto: `${ficha.nome} parece avancar.`
      });
    } else {
      observador.fintasFalhadas.corpo = (observador.fintasFalhadas.corpo ?? 0) + 1;
      logar(estado, {
        tempo: estado.tempo,
        combatenteId: observadorId,
        texto: `${fichaDe(ctx, observadorId).nome} percebe que o passo era fingido.`,
        contas: [...r.contas, `+${ctx.regras.ganhoPerPorFintaFalhada} de PER contra esse gesto`],
        tom: 'defesa'
      });
    }
    return;
  }

  // Passo, corrida, troca de arma: o outro ve e a folha pode responder.
  let situacao: Situacao | null = null;
  let texto = '';
  if (at.tipo === 'troca_arma') {
    situacao = 'troca_arma';
    texto = `${ficha.nome} esta trocando de arma.`;
  } else if (at.direcao === 'frente') {
    situacao = 'aproximacao';
    texto = `${ficha.nome} avanca.`;
  } else if (at.direcao === 'tras') {
    situacao = 'distanciamento';
    texto = `${ficha.nome} recua.`;
  }
  if (situacao) {
    estado.avisos.push({ combatenteId: observadorId, motivo: 'inimigo_moveu', situacao, texto });
  }
}

/** Dispara reflexo ou condicao do observador, se houver carta de pe. */
function dispararCarta(
  estado: EstadoDuelo,
  ctx: Contexto,
  observadorId: string,
  atacanteId: string,
  ataque: Atividade
): string | null {
  const obs = estado.combatentes[observadorId];
  const ficha = fichaDe(ctx, observadorId);
  const disponiveis = obs.cartas.filter((c) => !c.gasta);
  if (disponiveis.length === 0) return null;

  // Bracos ocupados atacando nao aparam: atacar e aparar sao os mesmos bracos.
  const segurando = obs.atividade?.segurando;
  if (obs.atividade && !segurando && obs.atividade.tipo !== 'parry') return null;

  // Ordem de preferencia: condicao que ACERTOU o palpite, depois reflexo, e
  // por ultimo uma condicao que errou, que so' serve para ser queimada.
  const carta =
    disponiveis.find((c) => c.tipo === 'condicao' && c.golpeEsperado === ataque.golpeId) ??
    disponiveis.find((c) => c.tipo === 'reflexo') ??
    disponiveis[0];

  // Esquiva pede as pernas tambem.
  if (carta.resposta.tipo === 'esquiva' && obs.pernas) return null;

  // Finta contra reflexo: d100 + HAB de quem finta contra d100 + PER de quem
  // observa, que ganha +15 a cada finta igual que ja' reconheceu.
  if (ataque.ehFinta && ataque.golpeId) {
    const r = resolverFinta({
      fintador: fichaDe(ctx, atacanteId),
      alvo: ficha,
      fintasFalhadasAntes: obs.fintasFalhadas[ataque.golpeId] ?? 0,
      regras: ctx.regras,
      rolagemFintador: d100(estado),
      rolagemAlvo: d100(estado)
    });
    if (!r.venceu) {
      obs.fintasFalhadas[ataque.golpeId] = (obs.fintasFalhadas[ataque.golpeId] ?? 0) + 1;
      logar(estado, {
        tempo: estado.tempo,
        combatenteId: observadorId,
        texto: `${ficha.nome} nao cai na finta: o reflexo fica de pe.`,
        contas: r.contas,
        tom: 'defesa'
      });
      return null;
    }
    const contrape = sortearContrape(estado, ctx);
    obs.contrapePendente = contrape;
    logar(estado, {
      tempo: estado.tempo,
      combatenteId: observadorId,
      texto: `${ficha.nome} cai na finta: o reflexo dispara a toa.`,
      contas: [...r.contas, `contrape de ${contrape}cs na proxima defesa`],
      tom: 'aviso'
    });
  }

  const serve =
    carta.tipo === 'reflexo' || (carta.tipo === 'condicao' && carta.golpeEsperado === ataque.golpeId);

  carta.gasta = true;

  if (!serve) {
    // Apostou no golpe errado: a carta se perde E deixa o contrape para a
    // proxima defesa de verdade.
    const contrape = sortearContrape(estado, ctx);
    obs.contrapePendente = contrape;
    logar(estado, {
      tempo: estado.tempo,
      combatenteId: observadorId,
      texto: `${ficha.nome}: a carta de condicao era para outro golpe e se perdeu.`,
      contas: [`contrape de ${contrape}cs na proxima defesa`],
      tom: 'aviso'
    });
    return `a carta apostou em outro golpe e se perdeu (contrape ${contrape}cs)`;
  }

  const custo = carta.tipo === 'reflexo' ? ficha.reacao.simples : ficha.reacao.condicao;
  const arma = armaDe(ctx, estado, observadorId);
  // Estava em Guarda Armada: primeiro desfaz o golpe pendurado.
  const golpeSegurado =
    segurando && obs.atividade?.golpeId ? golpeDe(ctx, estado, observadorId, obs.atividade.golpeId) : null;
  const extra = golpeSegurado ? voltarAGuarda(golpeSegurado, ctx.regras) : 0;
  const variante = carta.resposta.variante ?? 'tronco';
  const execucao =
    carta.resposta.tipo === 'parry'
      ? parryEfetivo(ficha, arma, ctx)
      : ficha.esquiva[variante].armacao + ficha.esquiva[variante].execucao;

  const inicio = estado.tempo + custo + extra;
  obs.atividade = {
    id: `${observadorId}-carta-${estado.tempo}`,
    parte: carta.resposta.tipo === 'parry' ? 'bracos' : 'corpo',
    tipo: carta.resposta.tipo === 'parry' ? 'parry' : 'esquiva',
    nome: carta.resposta.tipo === 'parry' ? `Aparar (${carta.resposta.linha})` : `Esquiva de ${variante}`,
    inicio,
    fimArmacao: inicio,
    fimExecucao: inicio + execucao,
    fimRetomada: inicio + execucao,
    cancelavelAte: inicio,
    linha: carta.resposta.linha,
    direcao: variante === 'deslocamento' ? 'esquerda' : 'tras',
    quadrados: carta.resposta.tipo === 'parry' || variante === 'tronco' ? 0 : 0.5
  };

  logar(estado, {
    tempo: estado.tempo,
    combatenteId: observadorId,
    texto: `${ficha.nome} dispara a carta de ${carta.tipo}: ${obs.atividade.nome}.`,
    contas: [
      `${carta.tipo} ${custo}cs${extra ? ` + voltar a guarda ${extra}cs` : ''} + execucao ${execucao}cs = pronta em ${obs.atividade.fimExecucao}cs`
    ],
    tom: 'defesa'
  });

  return `carta de ${carta.tipo} disparou: ${obs.atividade.nome} pronta em ${obs.atividade.fimExecucao}cs`;
}

/**
 * Libera a defesa que o defensor sustentava esperando o golpe. Defesa que
 * ainda nao terminou segue ate' o fim dela.
 */
function soltarDefesa(estado: EstadoDuelo, ctx: Contexto, defensorId: string) {
  const defensor = estado.combatentes[defensorId];
  const defesa = defensor.atividade;
  if (!defesa?.sustentando) return;
  // A esquiva que ja' terminou leva o corpo para onde ela ia.
  if (defesa.fimRetomada <= estado.tempo && defesa.quadrados && defesa.direcao) {
    moverCombatente(estado, ctx, defensorId, defesa.direcao, defesa.quadrados);
  }
  defensor.atividade = null;
  rearmarReflexo(defensor);
}

/** O golpe nao chegou ao corpo: avisa os dois lados. */
function golpeNoVazio(estado: EstadoDuelo, ctx: Contexto, atacanteId: string, texto: string) {
  const defensorId = inimigoDe(estado, atacanteId);
  logar(estado, { tempo: estado.tempo, combatenteId: atacanteId, texto, tom: 'aviso' });
  soltarDefesa(estado, ctx, defensorId);
  estado.combatentes[defensorId].identificou = false;
  estado.avisos.push(
    { combatenteId: defensorId, motivo: 'impacto', situacao: 'retomada', texto },
    { combatenteId: atacanteId, motivo: 'resultado_golpe', situacao: 'meu_ataque_falhou', texto }
  );
  if (estado.combatentes[atacanteId].caido) {
    estado.terminado = true;
    logar(estado, { tempo: estado.tempo, texto: 'Duelo encerrado.', tom: 'dano' });
  }
}

/** O golpe chegou: compara com a defesa do outro e resolve. */
function resolverGolpe(estado: EstadoDuelo, ctx: Contexto, atacanteId: string) {
  const atacante = estado.combatentes[atacanteId];
  const at = atacante.atividade!;
  const defensorId = inimigoDe(estado, atacanteId);
  const defensor = estado.combatentes[defensorId];
  const fichaAtacante = fichaDe(ctx, atacanteId);
  const fichaDefensor = fichaDe(ctx, defensorId);
  const golpe = golpeDe(ctx, estado, atacanteId, at.golpeId!)!;

  // Meio passo atacando: as pernas levaram o corpo meio quadrado para dentro.
  if (at.meioPasso) {
    moverCombatente(estado, ctx, atacanteId, 'frente', ctx.regras.meioPasso);
    at.meioPasso = false;
  }

  // Atacar so' funciona para a frente: quem saiu do angulo nao e' atingido.
  if (!naFrente(atacante.posicao, atacante.orientacao, defensor.posicao)) {
    golpeNoVazio(
      estado,
      ctx,
      atacanteId,
      `${golpe.nome} de ${fichaAtacante.nome} passa ao lado: ${fichaDefensor.nome} saiu do angulo.`
    );
    return;
  }

  // A distancia pode ter mudado desde a declaracao: sair da zona faz o golpe
  // passar longe.
  const d = distanciaEntre(estado, ctx);
  if (!dentroDoAlcance(golpe, d)) {
    golpeNoVazio(
      estado,
      ctx,
      atacanteId,
      `${golpe.nome} passa no vazio: o alvo esta a ${d.toFixed(1)} quad (${golpe.alcanceMin} a ${golpe.alcanceMax}).`
    );
    return;
  }

  const defesa = defensor.atividade;
  const defesaAtiva =
    defesa && (defesa.tipo === 'parry' || defesa.tipo === 'esquiva' || defesa.tipo === 'rebater');
  const variante = defesa?.tipo === 'esquiva' ? varianteDaEsquiva(defesa) : null;
  let defesaProntaEm: Cs | null = null;
  let cobre = false;
  let categorico = false;

  if (defesaAtiva) {
    const rolagem = d100(estado);
    const variacao = variacaoDefesa(defesa!.fimExecucao - defesa!.inicio, ctx.regras, rolagem);
    const atraso = variacao.acrescimo + defensor.contrapePendente;
    const pronta = defesa!.fimExecucao + atraso;
    // Aparar tambem so' funciona para a frente.
    const deFrente = naFrente(defensor.posicao, defensor.orientacao, atacante.posicao);

    if (atraso > 0) {
      logar(estado, {
        tempo: estado.tempo,
        combatenteId: defensorId,
        texto: `Defesa de ${fichaDefensor.nome} atrasa ${atraso}cs.`,
        contas: [
          `d100 ${variacao.rolagem} / ${ctx.regras.divisorD100Defesa} = +${variacao.percentual.toFixed(1)}%`,
          defensor.contrapePendente > 0 ? `contrape +${defensor.contrapePendente}cs` : ''
        ].filter(Boolean),
        tom: 'defesa'
      });
    }
    defensor.contrapePendente = 0;

    if (variante === 'recuo' && pronta <= at.fimExecucao) {
      // O recuo fica na mesma linha do ataque: dentro do alcance, so' atrasa.
      moverCombatente(estado, ctx, defensorId, 'tras', defesa!.quadrados ?? 0.5);
      defensor.atividade = null;
      rearmarReflexo(defensor);
      const d2 = distanciaEntre(estado, ctx);
      if (!dentroDoAlcance(golpe, d2)) {
        golpeNoVazio(
          estado,
          ctx,
          atacanteId,
          `${fichaDefensor.nome} recua para fora do alcance: ${golpe.nome} passa no vazio (${d2.toFixed(1)} quad).`
        );
        return;
      }
      const atrasoGolpe = Math.max(1, arred(csPorQuadrado(golpe) * (defesa!.quadrados ?? 0.5)));
      at.fimExecucao += atrasoGolpe;
      at.fimRetomada += atrasoGolpe;
      at.atrasado = true;
      const texto = `${fichaDefensor.nome} recua, mas continua no alcance: o ${golpe.nome} chega ${atrasoGolpe}cs depois, em ${at.fimExecucao}cs.`;
      logar(estado, { tempo: estado.tempo, combatenteId: defensorId, texto, tom: 'defesa' });
      estado.avisos.push({ combatenteId: defensorId, motivo: 'golpe_atrasado', texto });
      return;
    }

    if (defesa!.tipo === 'parry') {
      defesaProntaEm = pronta;
      cobre = deFrente && parryCobre(defesa!.linha, golpe.linha);
    } else if (defesa!.tipo === 'rebater') {
      // Primeiro os bracos tentam desviar; se nao der, as pernas tiram da linha.
      const saida = (defesa!.fimSaida ?? defesa!.fimRetomada) + atraso;
      const rebateu = pronta <= at.fimExecucao && deFrente && parryCobre(defesa!.linha, golpe.linha);
      if (rebateu) {
        defesaProntaEm = pronta;
        cobre = true;
      } else if (saida <= at.fimExecucao) {
        defesaProntaEm = saida;
        categorico = true;
      } else {
        defesaProntaEm = pronta;
        cobre = deFrente && parryCobre(defesa!.linha, golpe.linha);
      }
    } else if (variante === 'deslocamento') {
      defesaProntaEm = pronta;
      categorico = true;
    } else if (variante === 'tronco') {
      logar(estado, {
        tempo: estado.tempo,
        combatenteId: defensorId,
        texto: 'Esquiva de tronco ainda sem efeito definido no playtest: nao defende.',
        tom: 'aviso'
      });
    } else {
      // Recuo atrasado: o golpe chega antes.
      defesaProntaEm = pronta;
      cobre = false;
    }
  }

  const resultado = resolverImpacto({
    golpe,
    defensor: fichaDefensor,
    regras: ctx.regras,
    instanteImpacto: at.fimExecucao,
    defesaProntaEm,
    cobreALinha: cobre,
    escapeCategorico: categorico
  });

  if (!resultado.defendeu) {
    defensor.hp = Math.max(0, defensor.hp - resultado.dano);
  } else if (resultado.efeito) {
    defensor.penalidadeRetomada = resultado.efeito.acrescimoRetomada;
    if (resultado.efeito.recuo > 0) {
      moverCombatente(estado, ctx, defensorId, 'tras', resultado.efeito.recuo);
    }
  }

  // A guarda cumpriu (ou falhou) o papel: o corpo volta a ficar livre.
  soltarDefesa(estado, ctx, defensorId);
  defensor.identificou = false;

  logar(estado, {
    tempo: estado.tempo,
    combatenteId: atacanteId,
    texto: `${fichaAtacante.nome}: ${resultado.texto}`,
    contas: resultado.contas,
    tom: resultado.defendeu ? 'defesa' : 'dano'
  });

  // O defensor ve o atacante entrar na retomada; se foi acertado, tambem
  // sente o golpe. Vale a pergunta mais acima da folha.
  estado.avisos.push({
    combatenteId: defensorId,
    motivo: 'impacto',
    situacao: 'retomada',
    texto: resultado.texto,
    contas: resultado.contas
  });
  if (!resultado.defendeu) {
    estado.avisos.push({ combatenteId: defensorId, motivo: 'impacto', situacao: 'fui_acertado', texto: resultado.texto });
  }
  estado.avisos.push({
    combatenteId: atacanteId,
    motivo: 'resultado_golpe',
    situacao: resultado.defendeu ? 'meu_ataque_falhou' : 'meu_ataque_acertou',
    texto: resultado.texto
  });

  // Quem atacou ja' caido: o golpe comprometido saiu, agora acabou.
  if (atacante.caido) {
    estado.terminado = true;
    logar(estado, { tempo: estado.tempo, texto: 'Duelo encerrado.', tom: 'dano' });
    return;
  }

  const desiste = folhaAtual(defensor).desisteComHp;
  if (defensor.hp <= 0) {
    tirarDeCena(estado, ctx, defensorId, `${fichaDefensor.nome} cai.`);
  } else if (!resultado.defendeu && desiste !== undefined && defensor.hp <= desiste) {
    tirarDeCena(estado, ctx, defensorId, `${fichaDefensor.nome} desiste com ${defensor.hp} de vida.`);
  }
}

/**
 * Caiu ou desistiu. Se o golpe dele ja' tinha passado do comprometimento, ele
 * sai mesmo assim e o duelo so' acaba quando chegar.
 */
function tirarDeCena(estado: EstadoDuelo, ctx: Contexto, id: string, texto: string) {
  const c = estado.combatentes[id];
  const at = c.atividade;
  const comprometido =
    at?.tipo === 'ataque' && !at.ehFinta && !at.segurando && estado.tempo >= at.cancelavelAte && at.fimExecucao >= estado.tempo;
  c.pernas = null;
  c.cartas = [];
  if (!comprometido) {
    c.atividade = null;
    estado.terminado = true;
    logar(estado, { tempo: estado.tempo, texto: `${texto} Duelo encerrado.`, tom: 'dano' });
    return;
  }
  c.caido = true;
  logar(estado, {
    tempo: estado.tempo,
    combatenteId: id,
    texto: `${texto} O ${at!.nome} dele ja passou do comprometimento: sai mesmo assim.`,
    contas: [`impacto em ${at!.fimExecucao}cs`],
    tom: 'dano'
  });
}

function varianteDaEsquiva(at: Atividade): 'tronco' | 'deslocamento' | 'recuo' {
  const nome = at.nome.toLowerCase();
  if (nome.includes('deslocamento')) return 'deslocamento';
  if (nome.includes('recuo')) return 'recuo';
  return 'tronco';
}

/**
 * Move o combatente respeitando paredes e o contato, e vira o corpo para o
 * inimigo se a virada couber no passo (ate' 90 graus nao custa tempo).
 */
function moverCombatente(estado: EstadoDuelo, ctx: Contexto, id: string, direcao: Direcao, quadrados: Quad) {
  const eu = estado.combatentes[id];
  const ficha = fichaDe(ctx, id);
  const alvo = estado.combatentes[inimigoDe(estado, id)].posicao;
  const dir = vetorDaDirecao(eu.posicao, alvo, direcao);

  // Indo para cima do inimigo, o avanco para no contato: sem isto, um
  // movimento longo o bastante passava POR CIMA dele.
  const dAtual = distancia(eu.posicao, alvo, ctx.regras);
  const teto = direcao === 'frente' ? Math.max(0, dAtual - ctx.regras.contatoMinimo) : Infinity;
  const quadradosEfetivos = Math.min(quadrados, teto);
  const destino = mover(eu.posicao, dir, quadradosEfetivos, ctx.regras);

  // Ninguem atravessa ninguem: cada um ocupa um quadrado.
  if (distancia(destino, alvo, ctx.regras) < ctx.regras.contatoMinimo) {
    let usados = quadradosEfetivos;
    while (usados > 0) {
      const tentativa = mover(eu.posicao, dir, usados, ctx.regras);
      if (distancia(tentativa, alvo, ctx.regras) >= ctx.regras.contatoMinimo) {
        eu.posicao = tentativa;
        break;
      }
      usados -= 0.5;
    }
    if (usados <= 0) {
      logar(estado, {
        tempo: estado.tempo,
        combatenteId: id,
        texto: `${ficha.nome} nao tem para onde avancar: ja esta no contato.`,
        tom: 'aviso'
      });
    }
  } else {
    eu.posicao = destino;
  }

  const nova = orientacaoPara(eu.posicao, alvo);
  if (degrausEntre(eu.orientacao, nova) <= 2) eu.orientacao = nova;
}

/**
 * Depois que alguem se move: o outro ainda o tem na frente? Alguem ficou
 * perto demais para a propria arma? Quem andou encostou na parede?
 */
function verificarPosicoes(estado: EstadoDuelo, ctx: Contexto, moveuId: string) {
  const outroId = inimigoDe(estado, moveuId);
  const d = distanciaEntre(estado, ctx);

  if (!inimigoNaFrente(estado, outroId)) {
    estado.avisos.push({
      combatenteId: outroId,
      motivo: 'inimigo_moveu',
      situacao: 'quebra_angulo',
      texto: `${fichaDe(ctx, moveuId).nome} saiu da sua frente.`
    });
  }

  for (const id of estado.ordem) {
    const arma = armaDe(ctx, estado, id);
    if (d < arma.alcanceMin) {
      estado.avisos.push({
        combatenteId: id,
        motivo: 'inimigo_moveu',
        situacao: 'perto_demais',
        texto: `A ${d.toFixed(1)} quad, perto demais para a ${arma.nome} (${arma.alcanceMin} a ${arma.alcanceMax}).`
      });
    }
  }

  const eu = estado.combatentes[moveuId];
  const arma = armaDe(ctx, estado, moveuId);
  const precisa = Math.max(...arma.golpes.map((g) => g.espacoTraseiro));
  const frente = direcaoPara(eu.posicao, estado.combatentes[outroId].posicao);
  const atras = espacoLivre(eu.posicao, { x: -frente.x, y: -frente.y }, ctx.regras);
  if (atras < precisa) {
    estado.avisos.push({
      combatenteId: moveuId,
      motivo: 'inimigo_moveu',
      situacao: 'parede_atras',
      texto: `Parede a ${atras.toFixed(1)} quad atras (a ${arma.nome} pede ${precisa}).`
    });
  }
}

/** Fim da atividade: aplica o efeito que faltava e libera a parte do corpo. */
function concluirAtividade(estado: EstadoDuelo, ctx: Contexto, id: string, slot: Slot) {
  const eu = estado.combatentes[id];
  const at = eu[slot];
  if (!at) return;
  const ficha = fichaDe(ctx, id);
  const outroId = inimigoDe(estado, id);
  const outro = estado.combatentes[outroId];

  // Defesa que ficou pronta antes do golpe segura a linha ate' ele chegar.
  if (at.tipo === 'parry' || at.tipo === 'esquiva' || at.tipo === 'rebater') {
    const ataque = outro.atividade;
    const golpeAVir =
      ataque &&
      ataque.tipo === 'ataque' &&
      !ataque.segurando &&
      !ataque.ehFinta &&
      ataque.fimExecucao > estado.tempo;
    if (golpeAVir) {
      at.sustentando = true;
      logar(estado, {
        tempo: estado.tempo,
        combatenteId: id,
        texto: `${ficha.nome} fica com ${at.nome} de pe esperando o golpe.`,
        contas: [`golpe chega em ${ataque!.fimExecucao}cs`],
        tom: 'defesa'
      });
      return;
    }
  }

  let moveu = false;
  if (
    (at.tipo === 'passo' || at.tipo === 'passo_rapido' || at.tipo === 'corrida' || at.tipo === 'esquiva' || at.tipo === 'rebater') &&
    at.quadrados &&
    at.direcao
  ) {
    moverCombatente(estado, ctx, id, at.direcao, at.quadrados);
    moveu = true;
  }

  if (at.tipo === 'virar' && at.orientacaoFinal !== undefined) {
    eu.orientacao = at.orientacaoFinal;
  }

  if (at.tipo === 'troca_arma' && at.golpeId) {
    eu.armaEmMaos = at.golpeId;
  }

  if (at.tipo === 'ataque') {
    outro.identificou = false;
    if (at.ehFinta) {
      // A armacao parou antes de virar golpe: a defesa do outro pode cair.
      soltarDefesa(estado, ctx, outroId);
      estado.avisos.push({
        combatenteId: outroId,
        motivo: 'inimigo_moveu',
        texto: `${ficha.nome} parou a armacao: era finta.`
      });
    }
  }

  eu[slot] = null;
  if (slot === 'atividade') rearmarReflexo(eu);

  const d = distanciaEntre(estado, ctx);
  logar(estado, {
    tempo: estado.tempo,
    combatenteId: id,
    texto: `${ficha.nome} termina ${at.nome}. Distancia: ${d.toFixed(1)} quad.`,
    tom: 'neutro'
  });

  estado.avisos.push({
    combatenteId: id,
    motivo: slot === 'pernas' || at.tipo === 'corrida' ? 'movimento_terminou' : 'acao_terminou',
    texto: `${at.nome} terminou. Escolha a proxima acao.`
  });

  if (moveu || at.tipo === 'virar') verificarPosicoes(estado, ctx, id);
}

// =============================================================================
// CARTAS
// =============================================================================

/** O reflexo da folha volta a ficar armado quando os bracos ficam livres. */
function rearmarReflexo(c: EstadoCombatente) {
  const reflexo = folhaAtual(c).reflexo;
  c.cartas = c.cartas.filter((x) => !x.gasta);
  if (!reflexo) return;
  if (c.cartas.some((x) => x.tipo === 'reflexo')) return;
  c.cartas.push({ tipo: 'reflexo', resposta: { tipo: reflexo.tipo, linha: reflexo.linha } });
}

export function prepararCarta(estado: EstadoDuelo, id: string, carta: Carta): EstadoDuelo {
  const novo = clonar(estado);
  // Varias cartas separadas de uma vez.
  novo.combatentes[id].cartas = [...novo.combatentes[id].cartas.filter((x) => !x.gasta), carta];
  novo.log.push({
    tempo: novo.tempo,
    combatenteId: id,
    texto: `Carta de ${carta.tipo} preparada: ${carta.resposta.tipo}${
      carta.resposta.linha ? ` (${carta.resposta.linha})` : ''
    }${carta.golpeEsperado ? ` esperando ${carta.golpeEsperado}` : ''}.`,
    tom: 'defesa'
  });
  return novo;
}

/** Tira todas as cartas da mesa (usado na preparacao). */
export function limparCartas(estado: EstadoDuelo, id: string): EstadoDuelo {
  const novo = clonar(estado);
  novo.combatentes[id].cartas = [];
  return novo;
}

// =============================================================================
// FOLHA DE REACAO
// =============================================================================

/** Grava a folha de uma arma (preparacao ou meio do combate). */
export function definirFolha(estado: EstadoDuelo, id: string, armaId: string, folha: FolhaReacao): EstadoDuelo {
  const novo = clonar(estado);
  const c = novo.combatentes[id];
  c.folhas = { ...c.folhas, [armaId]: JSON.parse(JSON.stringify(folha)) as FolhaReacao };
  if (armaId === c.armaEmMaos) {
    // O reflexo da folha manda: troca a carta de reflexo de pe pela nova.
    c.cartas = c.cartas.filter((x) => x.tipo !== 'reflexo');
    rearmarReflexo(c);
  }
  return novo;
}

/** Prioridade da situacao: quanto menor, mais acima na folha. */
function prioridade(situacao: string): number {
  const i = SITUACOES.indexOf(situacao.split(':')[0] as Situacao);
  return i < 0 ? SITUACOES.length : i;
}

/** A faixa que vale para esta distancia, ou nada. */
export function faixaPara(faixas: FaixaResposta[] | undefined, d: Quad): FaixaResposta | null {
  if (!faixas) return null;
  return faixas.find((f) => f.ate === undefined || d <= f.ate + 1e-9) ?? null;
}

/**
 * Todas as acoes que uma resposta da folha pode pedir com esta arma, com o
 * mesmo id de `opcoesPara`. Vale para qualquer arma da ficha, nao so' a que
 * esta' na mao (cada arma tem a propria folha).
 */
export function vocabularioAcoes(ctx: Contexto, fichaId: string, armaId: string): { id: string; rotulo: string }[] {
  const ficha = fichaDe(ctx, fichaId);
  const arma = ctx.armas[armaId];
  const lista: { id: string; rotulo: string }[] = [{ id: 'espera', rotulo: 'Esperar' }];
  for (const g of arma?.golpes ?? []) {
    lista.push({ id: `ataque:${g.id}`, rotulo: g.nome });
    lista.push({ id: `meio_passo:${g.id}`, rotulo: `Meio passo + ${g.nome}` });
    lista.push({ id: `finta:${g.id}`, rotulo: `Fintar ${g.nome}` });
  }
  const linhas: Linha[] = ['central', 'alto', 'lateral', 'baixo'];
  for (const l of linhas) lista.push({ id: `parry:${l}`, rotulo: `Aparar (${l})` });
  for (const l of linhas) lista.push({ id: `rebater:${l}`, rotulo: `Rebater e sair da linha (${l})` });
  lista.push(
    { id: 'esquiva:deslocamento', rotulo: 'Deslocamento lateral' },
    { id: 'esquiva:recuo', rotulo: 'Recuo (esquiva)' },
    { id: 'esquiva:tronco', rotulo: 'Esquiva de tronco' },
    { id: 'passo:frente', rotulo: 'Passo frente' },
    { id: 'passo:tras', rotulo: 'Passo tras' },
    { id: 'passo:esquerda', rotulo: 'Passo esquerda' },
    { id: 'passo:direita', rotulo: 'Passo direita' },
    { id: 'passo_rapido:frente', rotulo: 'Passo rapido (frente)' },
    { id: 'corrida:frente', rotulo: 'Correr' },
    { id: 'virar', rotulo: 'Virar para o inimigo' },
    { id: 'finta_corpo', rotulo: 'Finta de corpo' },
    { id: 'cancelar', rotulo: 'Cancelar o golpe' },
    { id: 'guarda_armada:soltar', rotulo: 'Soltar o golpe segurado' }
  );
  for (const outra of ficha.armas.filter((x) => x !== armaId)) {
    lista.push({ id: `troca_arma:${outra}`, rotulo: `Trocar para ${ctx.armas[outra]?.nome ?? outra}` });
  }
  return lista;
}

/** Texto curto da situacao, para o log. */
export function textoSituacao(chave: string): string {
  const [s, golpe] = chave.split(':');
  const base = ROTULO_SITUACAO[s as Situacao] ?? s;
  return golpe ? `${base} (${golpe})` : base;
}

/**
 * A folha responde ao que cada um percebeu. Se duas situacoes acontecem
 * juntas, vale a que esta' mais acima. Devolve as escolhas e quem ficou sem
 * resposta para algo que pedia decisao.
 */
function responderFolhas(e: EstadoDuelo, ctx: Contexto): { escolhas: Escolha[]; semResposta: Aviso[] } {
  const escolhas: Escolha[] = [];
  const semResposta: Aviso[] = [];
  const d = distanciaEntre(e, ctx);

  for (const id of e.ordem) {
    const avisos = e.avisos.filter((a) => a.combatenteId === id);
    if (avisos.length === 0 || e.combatentes[id].caido) continue;
    const folha = folhaAtual(e.combatentes[id]);
    const ficha = fichaDe(ctx, id);

    const comSituacao = avisos
      .filter((a) => a.situacao)
      .sort((a, b) => prioridade(a.situacao!) - prioridade(b.situacao!));

    const eu = e.combatentes[id];
    const ataqueInimigo = e.combatentes[inimigoDe(e, id)].atividade;

    let respondeu = false;
    for (const aviso of comSituacao) {
      // Ja' esta' com a guarda na linha do golpe identificado: trocar por
      // outra defesa so' atrasaria.
      const guarda = eu.atividade;
      if (
        aviso.situacao!.startsWith('ataque:') &&
        guarda &&
        (guarda.tipo === 'parry' || guarda.tipo === 'rebater') &&
        guarda.linha === ataqueInimigo?.linha
      ) {
        logar(e, {
          tempo: e.tempo,
          combatenteId: id,
          texto: `${ficha.nome} ja esta com ${guarda.nome} na linha do golpe: mantem a guarda.`,
          tom: 'defesa'
        });
        respondeu = true;
        break;
      }

      const faixa = faixaPara(folha.respostas[aviso.situacao!], d);
      if (!faixa) continue;
      if (faixa.opcaoId === 'espera') {
        respondeu = true;
        break;
      }
      const opcao = opcoesPara(e, ctx, id).find((o) => o.id === faixa.opcaoId);
      if (!opcao) continue;
      if (!opcao.disponivel) {
        logar(e, {
          tempo: e.tempo,
          combatenteId: id,
          texto: `${ficha.nome}: a folha pedia ${opcao.rotulo} (${textoSituacao(aviso.situacao!)}), e nao da agora.`,
          contas: [opcao.motivo ?? 'acao indisponivel'],
          tom: 'aviso'
        });
        continue;
      }
      escolhas.push({
        combatenteId: id,
        opcaoId: faixa.opcaoId,
        quadrados: faixa.quadrados,
        // Toda mudanca custa uma reacao, mesmo que ja' estivesse na folha.
        via: 'reacao',
        origem: `folha: ${textoSituacao(aviso.situacao!).toLowerCase()}`
      });
      respondeu = true;
      break;
    }

    if (respondeu) continue;
    const pedeDecisao = avisos.find((a) => MOTIVOS_COM_FOLHA.includes(a.motivo));
    if (pedeDecisao) semResposta.push(pedeDecisao);
  }

  return { escolhas, semResposta };
}

/**
 * Responde e aplica. Uma resposta pode gerar percepcao nova do outro lado (a
 * Guarda Armada que ele ve), entao repete algumas voltas ate' acalmar.
 */
function responderPendentes(e: EstadoDuelo, ctx: Contexto): { estado: EstadoDuelo; semResposta: Aviso[] } {
  let estado = e;
  let semResposta: Aviso[] = [];
  for (let volta = 0; volta < 3; volta++) {
    const r = responderFolhas(estado, ctx);
    if (volta === 0) semResposta = r.semResposta;
    if (r.escolhas.length === 0) break;
    estado = aplicarEscolhas(estado, ctx, r.escolhas);
  }
  return { estado, semResposta };
}

// =============================================================================
// ALGORITMO E EXECUCAO AUTOMATICA
// =============================================================================

/** Grava o plano de um combatente (o "se nada acontecer"). */
export function definirAlgoritmo(estado: EstadoDuelo, id: string, algoritmo: Algoritmo): EstadoDuelo {
  const novo = clonar(estado);
  novo.combatentes[id].algoritmo = algoritmo;
  novo.combatentes[id].indicePasso = 0;
  novo.combatentes[id].repeticoesFeitas = 0;
  return novo;
}

/** Fecha a preparacao e solta o relogio. */
export function iniciarCombate(estado: EstadoDuelo, ctx: Contexto): EstadoDuelo {
  const novo = clonar(estado);
  novo.fase = 'rodando';
  novo.log.push({
    tempo: novo.tempo,
    texto: 'Combate iniciado. Os dois se movem ao mesmo tempo.',
    contas: novo.ordem.map((id) => {
      const c = novo.combatentes[id];
      const cartas = c.cartas.filter((x) => !x.gasta);
      const respostas = Object.values(folhaAtual(c).respostas).filter((f) => f.length > 0).length;
      return `${ctx.fichas[id].nome}: folha com ${respostas} resposta(s), plano com ${c.algoritmo.passos.length} passo(s)${
        c.algoritmo.emLoop ? ' em loop' : ''
      }, ${cartas.length ? cartas.map((x) => x.tipo).join(' + ') : 'sem cartas'}`;
    }),
    tom: 'neutro'
  });
  return novo;
}

/** O passo que este combatente deveria estar executando agora. */
export function passoPendente(c: EstadoCombatente): PassoAlgoritmo | null {
  const { passos, emLoop } = c.algoritmo;
  if (passos.length === 0) return null;
  if (c.indicePasso >= passos.length) {
    if (!emLoop) return null;
    return passos[0];
  }
  return passos[c.indicePasso];
}

/** O passo que vem depois do atual (para a espera saber o que espera). */
function passoSeguinte(c: EstadoCombatente): PassoAlgoritmo | null {
  const { passos, emLoop } = c.algoritmo;
  if (passos.length === 0) return null;
  const atual = c.indicePasso >= passos.length && emLoop ? 0 : c.indicePasso;
  const proximo = atual + 1;
  if (proximo < passos.length) return passos[proximo];
  return emLoop ? passos[0] : null;
}

/**
 * A condicao de parada do passo ja' esta' satisfeita?
 *
 * Confere ANTES de executar: "passo rapido ate' 3,5 quad" com o inimigo ja' a
 * 3 quad nao da' nem um passo, vai direto para a proxima carta do plano.
 */
export function condicaoSatisfeita(condicao: CondicaoPasso, estado: EstadoDuelo, ctx: Contexto): boolean {
  const d = distanciaEntre(estado, ctx);
  switch (condicao.tipo) {
    case 'distancia_ate':
      return d <= condicao.valor;
    case 'distancia_pelo_menos':
      return d >= condicao.valor;
    default:
      return true;
  }
}

/** Texto curto da condicao, para a lista do plano e para o log. */
export function textoCondicao(condicao: CondicaoPasso): string {
  return condicao.tipo === 'distancia_ate' ? `ate chegar a ${condicao.valor} quad` : `ate abrir ${condicao.valor} quad`;
}

/** Marca o passo como feito, respeitando `repetir` e o loop. */
function consumirPasso(c: EstadoCombatente) {
  const { passos, emLoop } = c.algoritmo;
  if (passos.length === 0) return;
  const indice = c.indicePasso >= passos.length && emLoop ? 0 : c.indicePasso;
  const passo = passos[indice];
  if (!passo) return;

  // Passo com condicao de parada nao anda pelo numero de repeticoes: quem
  // decide quando ele acaba e' a condicao, conferida antes de cada volta.
  if (passo.ate) {
    c.repeticoesFeitas += 1;
    return;
  }

  const repetir = passo.repetir ?? 1;
  if (c.repeticoesFeitas + 1 < repetir) {
    c.indicePasso = indice;
    c.repeticoesFeitas += 1;
    return;
  }

  c.repeticoesFeitas = 0;
  c.indicePasso = indice + 1;
  if (c.indicePasso >= passos.length && emLoop) c.indicePasso = 0;
}

/** Fecha um passo com condicao: pula para o proximo, zerando o contador. */
function encerrarPassoCondicional(c: EstadoCombatente) {
  const { passos, emLoop } = c.algoritmo;
  const indice = c.indicePasso >= passos.length && emLoop ? 0 : c.indicePasso;
  c.repeticoesFeitas = 0;
  c.indicePasso = indice + 1;
  if (c.indicePasso >= passos.length && emLoop) c.indicePasso = 0;
}

/** Livre para o proximo passo do plano: bracos sem acao (ou segurando) e pernas paradas. */
function livreParaPlano(c: EstadoCombatente): boolean {
  return !c.caido && (!c.atividade || Boolean(c.atividade.segurando)) && !c.pernas;
}

/**
 * Sem plano, vale a folha: primeiro a pergunta 14 (se nada acontecer), depois
 * a distancia que ele mantem (pergunta 1). Devolve a acao, ou nada se ja' esta'
 * onde quer ou nao tem como andar.
 */
function passoDeDistancia(e: EstadoDuelo, ctx: Contexto, id: string): Escolha | null {
  const c = e.combatentes[id];
  if (c.atividade) return null;
  const folha = folhaAtual(c);
  const d = distanciaEntre(e, ctx);
  const outro = e.combatentes[inimigoDe(e, id)];

  // Inimigo armando um golpe nao e' "nada acontecendo": fica em guarda e
  // espera ler o golpe.
  if (outro.atividade?.tipo === 'ataque') return null;

  const faixa = faixaPara(folha.respostas.nada, d);
  if (faixa) {
    if (faixa.opcaoId === 'espera') return null;
    const opcao = opcoesPara(e, ctx, id).find((o) => o.id === faixa.opcaoId);
    if (opcao?.disponivel) {
      // Nao depende do inimigo: nao custa reacao.
      return { combatenteId: id, opcaoId: faixa.opcaoId, quadrados: faixa.quadrados, via: 'antecipacao', origem: 'folha: se nada acontecer' };
    }
  }

  const manter = folha.distanciaManter;
  if (!manter) return null;

  if (!inimigoNaFrente(e, id)) return { combatenteId: id, opcaoId: 'virar', via: 'antecipacao' };
  if (d > manter + 0.25) {
    if (d - ctx.regras.contatoMinimo < 0.5) return null;
    return { combatenteId: id, opcaoId: 'passo:frente', via: 'antecipacao' };
  }
  if (d < manter - 0.25) {
    const frente = direcaoPara(c.posicao, outro.posicao);
    const atras = espacoLivre(c.posicao, { x: -frente.x, y: -frente.y }, ctx.regras);
    if (atras < 0.5) return null;
    return { combatenteId: id, opcaoId: 'passo:tras', via: 'antecipacao' };
  }
  return null;
}

/**
 * O que INTERROMPE a execucao automatica sem a folha: perceber alguma coisa.
 * Fim da propria acao nao interrompe (e' so' a deixa do proximo passo).
 */
const MOTIVOS_DE_PERCEPCAO: MotivoParada[] = [
  'inimigo_comecou_acao',
  'identificou_golpe',
  'impacto',
  'golpe_atrasado',
  'carta_disparou',
  'finta_resolvida'
];

/**
 * Com a folha ligada, so' param o relogio as percepcoes que pedem decisao e
 * que a folha nao respondeu. O inicio da armacao nao para: ali ainda nao da'
 * para saber o golpe, quem responde e' o reflexo.
 */
const MOTIVOS_COM_FOLHA: MotivoParada[] = ['identificou_golpe', 'impacto', 'golpe_atrasado'];

/**
 * Roda o duelo sozinho, cada um seguindo a folha e o plano, e para quando
 * alguem percebe algo que a folha nao responde.
 *
 * Tambem para quando o plano nao cabe na realidade (o passo declarado ficou
 * fora de alcance, sem espaco, com a arma errada). Isso tambem e' informacao.
 */
export function rodarAtePercepcao(estado: EstadoDuelo, ctx: Contexto, limite = 400): EstadoDuelo {
  if (estado.fase === 'preparacao' || estado.terminado) return estado;
  const comFolha = ctx.regras.folhaResponde;

  // Clone proprio: o laco consome passos mexendo no estado, e o estado que o
  // jogador ja' viu nao pode andar por baixo dele.
  let e: EstadoDuelo = { ...clonar(estado), fase: 'rodando' };

  // Distancia da ultima vez que cada passo condicional rodou. Se ele repete e
  // a distancia nao muda, a condicao nunca vai fechar.
  const progresso = new Map<string, number>();

  // Percepcoes que sobraram da ultima parada e que a folha ainda responde
  // (ele viu o outro segurar o golpe em Guarda Armada, por exemplo).
  if (comFolha) e = responderPendentes(e, ctx).estado;

  for (let i = 0; i < limite; i++) {
    if (e.terminado) break;

    // 0. Sem a folha: plano acabou e o combatente esta' parado e' ponto de
    // decisao. Com a folha, ele fica em guarda reagindo.
    if (!comFolha) {
      const semPlano = e.ordem.filter((id) => {
        const c = e.combatentes[id];
        return livreParaPlano(c) && !c.atividade && !passoPendente(c);
      });
      if (semPlano.length > 0 && i > 0) {
        e = {
          ...e,
          fase: 'decisao',
          avisos: [
            ...e.avisos,
            ...semPlano.map((id) => ({
              combatenteId: id,
              motivo: 'acao_terminou' as MotivoParada,
              texto: 'O algoritmo acabou. Escolha a proxima acao ou acrescente passos ao plano.'
            }))
          ]
        };
        break;
      }
    }

    // 1. Quem esta' parado pega o proximo passo do proprio plano.
    const escolhas: Escolha[] = [];
    let planoQuebrado = false;
    let esperaResolvida = false;

    for (const id of e.ordem) {
      const c = e.combatentes[id];
      if (!livreParaPlano(c)) continue;

      const passo = passoPendente(c);
      if (!passo) {
        // Se nada acontecer: mantem a distancia da folha.
        if (comFolha) {
          const ajuste = passoDeDistancia(e, ctx, id);
          if (ajuste) escolhas.push(ajuste);
        }
        continue;
      }

      // Condicao de parada: satisfeita, o passo nem acontece; o plano segue.
      if (passo.ate) {
        if (condicaoSatisfeita(passo.ate, e, ctx)) {
          logar(e, {
            tempo: e.tempo,
            combatenteId: id,
            texto: `${ctx.fichas[id].nome}: "${passo.rotulo}" cumpriu a condicao (${textoCondicao(
              passo.ate
            )}). Segue para o proximo passo do plano.`,
            tom: 'neutro'
          });
          encerrarPassoCondicional(c);
          esperaResolvida = true;
          continue;
        }

        const chave = `${id}:${c.indicePasso}`;
        const distanciaAgora = distanciaEntre(e, ctx);
        if (progresso.get(chave) === distanciaAgora && c.repeticoesFeitas > 0) {
          e = {
            ...e,
            fase: 'decisao',
            avisos: [
              ...e.avisos,
              {
                combatenteId: id,
                motivo: 'acao_terminou' as MotivoParada,
                texto: `"${passo.rotulo}" nao esta chegando mais perto: a condicao (${textoCondicao(
                  passo.ate
                )}) nao vai fechar sozinha.`,
                contas: [`distancia parada em ${distanciaAgora.toFixed(1)} quad`]
              }
            ]
          };
          planoQuebrado = true;
          break;
        }
        progresso.set(chave, distanciaAgora);
      }

      // "Esperar" e' ficar em guarda ate' o que vem depois ficar possivel.
      if (passo.opcaoId === 'espera') {
        const seguinte = passoSeguinte(c);
        const opcaoSeguinte = seguinte ? opcoesPara(e, ctx, id).find((o) => o.id === seguinte.opcaoId) : null;
        if (opcaoSeguinte?.disponivel) {
          consumirPasso(c);
          esperaResolvida = true;
        }
        continue;
      }

      const opcao = opcoesPara(e, ctx, id).find((o) => o.id === passo.opcaoId);
      if (!opcao || !opcao.disponivel) {
        // O plano nao cabe aqui. Devolve a decisao em vez de queimar o passo.
        e = {
          ...e,
          fase: 'decisao',
          motivo: 'acao_terminou',
          avisos: [
            ...e.avisos,
            {
              combatenteId: id,
              motivo: 'acao_terminou' as MotivoParada,
              texto: `O plano pedia "${passo.rotulo}", e isso nao da' para fazer agora.`,
              contas: [opcao?.motivo ?? 'acao indisponivel']
            }
          ]
        };
        planoQuebrado = true;
        break;
      }

      escolhas.push({
        combatenteId: id,
        opcaoId: passo.opcaoId,
        // O que nao depende do inimigo nao custa nada.
        via: 'antecipacao',
        quadrados: passo.quadrados,
        distancia: passo.distancia
      });
    }

    if (planoQuebrado) break;

    // A espera acabou de liberar o passo seguinte: refaz a volta para pega-lo.
    if (esperaResolvida && escolhas.length === 0) continue;

    if (escolhas.length > 0) {
      const planejados = escolhas.filter((x) => passoPendente(e.combatentes[x.combatenteId]));
      e = aplicarEscolhas(e, ctx, escolhas);
      for (const escolha of planejados) consumirPasso(e.combatentes[escolha.combatenteId]);
      continue;
    }

    // 2. Ninguem tem passo novo: anda o relogio.
    const antes = e;
    e = avancar(e, ctx);

    if (e === antes) {
      // Nada marcado e nenhum plano sobrando: quem decide e' o jogador.
      e = { ...e, fase: 'decisao' };
      break;
    }

    if (e.terminado) break;

    if (!comFolha) {
      if (e.avisos.some((a) => MOTIVOS_DE_PERCEPCAO.includes(a.motivo))) {
        e = { ...e, fase: 'decisao' };
        break;
      }
      continue;
    }

    // 3. A folha responde ao que cada um percebeu.
    const { estado: respondido, semResposta } = responderPendentes(e, ctx);
    e = respondido;
    if (semResposta.length > 0) {
      e = { ...e, fase: 'decisao', avisos: [...e.avisos.filter((a) => !semResposta.includes(a)), ...semResposta] };
      break;
    }
  }

  if (e.terminado) return { ...e, fase: 'terminado' };

  // Bateu no limite de eventos sem ninguem precisar decidir: devolve o
  // controle em vez de parecer que travou.
  if (e.fase === 'rodando') {
    e = {
      ...e,
      fase: 'decisao',
      avisos: [
        ...e.avisos,
        ...e.ordem.map((id) => ({
          combatenteId: id,
          motivo: 'acao_terminou' as MotivoParada,
          texto: `O relogio rodou ${limite} eventos sem nada que pedisse decisao. Rode de novo para continuar.`
        }))
      ]
    };
  }
  return e;
}

/** Volta a rodar depois de uma interrupcao, sem mexer no plano. */
export function retomar(estado: EstadoDuelo, ctx: Contexto): EstadoDuelo {
  if (estado.terminado) return estado;
  // So' ficam as percepcoes de movimento: as que pediam decisao ja' foram
  // decididas (ou deixadas de lado) pelo jogador.
  const avisos = estado.avisos.filter((a) => a.motivo === 'inimigo_moveu');
  return rodarAtePercepcao({ ...estado, fase: 'rodando', avisos }, ctx);
}

// =============================================================================
// UTILITARIOS
// =============================================================================

/**
 * Sorteio do duelo. Mesma semente, mesma sequencia de d100.
 */
let sementeGlobal = 1;
function rng(estado: EstadoDuelo): number {
  sementeGlobal = (sementeGlobal * 1103515245 + 12345 + estado.tempo) % 2147483648;
  return sementeGlobal / 2147483648;
}

function d100(estado: EstadoDuelo): number {
  return Math.floor(rng(estado) * 100) + 1;
}

function sortearContrape(estado: EstadoDuelo, ctx: Contexto): Cs {
  const faixa = ctx.regras.contrapeMax - ctx.regras.contrapeMin;
  return ctx.regras.contrapeMin + Math.round(rng(estado) * faixa);
}

export function definirSemente(valor: number) {
  sementeGlobal = valor;
}

function clonar(estado: EstadoDuelo): EstadoDuelo {
  return {
    ...estado,
    combatentes: Object.fromEntries(
      Object.entries(estado.combatentes).map(([id, c]) => [
        id,
        {
          ...c,
          posicao: { ...c.posicao },
          cartas: c.cartas.map((x) => ({ ...x })),
          fintasFalhadas: { ...c.fintasFalhadas },
          // O plano tambem e' copiado: consumir passo em um estado nao pode
          // mexer no estado anterior (a tela guarda historico).
          algoritmo: { ...c.algoritmo, passos: c.algoritmo.passos.map((p) => ({ ...p })) },
          atividade: c.atividade ? { ...c.atividade } : null,
          pernas: c.pernas ? { ...c.pernas } : null,
          // Folhas nunca sao mexidas no lugar (definirFolha troca o objeto).
          folhas: { ...c.folhas }
        }
      ])
    ),
    ordem: [...estado.ordem],
    log: [...estado.log],
    avisos: [...estado.avisos]
  };
}
