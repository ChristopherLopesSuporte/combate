import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Biblioteca } from '../../../combate/biblioteca.ts';
import { criarHumano, type Decisao } from '../../../combate/controladores/humano.ts';
import { criarRoteiro } from '../../../combate/controladores/roteiro.ts';
import { perguntarAoJogador } from '../../../combate/declarar.ts';
import { ladosDaMontagem, montagemPadrao, type Montagem } from '../../../combate/montagem.ts';
import { simularDuelo, type ResultadoDuelo } from '../../../combate/motor.ts';
import { instantesDoRegistro, quadroEm } from '../../../combate/quadro.ts';
import { registroEmTexto } from '../../../combate/registro.ts';
import { carregarBiblioteca } from '../../fichas/armazem.ts';

export type { Montagem };

// 1 cs = 1 centésimo de segundo: velocidade 1 = tempo real.
const CS_POR_SEGUNDO = 100;

const lerDados = (texto: string) =>
  texto
    .split(/[\s,;]+/)
    .map(Number)
    .filter((n) => Number.isInteger(n) && n >= 1 && n <= 10);

/** Quem o jogador controla (id da ficha, null = ninguém) e o que já decidiu. O outro fica com o roteiro. */
export interface Jogo {
  humano: string | null;
  decisoes: Decisao[];
  /** Roteiro decide o resto depois das decisões gravadas. */
  resto: boolean;
}
export const SEM_JOGO: Jogo = { humano: null, decisoes: [], resto: false };

export const duelar = (b: Biblioteca, m: Montagem, jogo: Jogo = SEM_JOGO): ResultadoDuelo => {
  const [a, c] = ladosDaMontagem(b, m);
  const config = { arena: m.arena };
  const controlador = (eu: typeof a, outro: typeof a) => {
    const roteiro = criarRoteiro(eu.roteiro, { eu: eu.ficha, inimigo: outro.ficha, config });
    if (jogo.humano !== eu.ficha.id) return roteiro;
    return criarHumano({
      id: eu.ficha.id,
      roteiro,
      decisoes: jogo.decisoes,
      perguntarQuando: perguntarAoJogador,
      semPerguntar: 'manter',
      depois: jogo.resto ? 'roteiro' : 'perguntar',
    });
  };
  return simularDuelo(
    [
      { ficha: a.ficha, pos: a.pos, controlador: controlador(a, c) },
      { ficha: c.ficha, pos: c.pos, controlador: controlador(c, a) },
    ],
    { semente: m.semente, dados: lerDados(m.dados), config },
  );
};

export interface Lote {
  feitos: number;
  n: number;
  texto: string | null;
  erro: string | null;
}

export function useDuelo(ativo: boolean) {
  const [biblioteca, setBiblioteca] = useState<Biblioteca>(() => carregarBiblioteca().biblioteca);
  const [montagem, setMontagem] = useState<Montagem>(() => montagemPadrao(biblioteca));
  // A montagem do resultado na tela (a de cima pode estar sendo editada).
  const [simulada, setSimulada] = useState<Montagem>(montagem);
  const [resultado, setResultado] = useState<ResultadoDuelo | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [t, setT] = useState(0);
  /** null = mestre (vê tudo). Um id mostra só o que aquele personagem percebeu. */
  const [modo, setModo] = useState<string | null>(null);
  const [tocando, setTocando] = useState(false);
  const [velocidade, setVelocidade] = useState(0.25);
  const [lote, setLote] = useState<Lote | null>(null);
  const [jogo, setJogo] = useState<Jogo>(SEM_JOGO);

  // Fichas editadas em outra aba: lê de novo.
  useEffect(() => {
    const aoMudar = (e: StorageEvent) => {
      if (e.key === null || e.key === 'continuo.biblioteca') setBiblioteca(carregarBiblioteca().biblioteca);
    };
    window.addEventListener('storage', aoMudar);
    return () => window.removeEventListener('storage', aoMudar);
  }, []);

  // Com jogador, vai para o instante em que ele precisa decidir.
  const simular = useCallback(
    (m: Montagem, j: Jogo = SEM_JOGO) => {
      try {
        const r = duelar(biblioteca, m, j);
        setResultado(r);
        setErro(null);
        setT(j.humano === null ? 0 : r.pausa?.t ?? r.fim?.t ?? 0);
        // Modo e jogador de um par que não está mais na tela voltam ao padrão.
        const ids = r.lutadores.map((l) => l.id);
        setModo((x) => (x && !ids.includes(x) ? null : x));
        if (j.humano && !ids.includes(j.humano)) j = SEM_JOGO;
      } catch (e) {
        setResultado(null);
        setErro((e as Error).message);
        setT(0);
      }
      setSimulada(m);
      setJogo(j);
      setTocando(false);
    },
    [biblioteca],
  );

  useEffect(() => {
    if (ativo && !resultado && !erro) simular(montagem);
  }, [ativo, resultado, erro, montagem, simular]);

  const jogar = (humano: string | null) => {
    if (humano) setModo(humano);
    simular(montagem, { humano, decisoes: [], resto: false });
  };
  const decidir = (d: Decisao) => simular(simulada, { ...jogo, decisoes: [...jogo.decisoes, d] });
  const desfazerDecisao = () => simular(simulada, { ...jogo, decisoes: jogo.decisoes.slice(0, -1), resto: false });
  const roteiroNoResto = () => simular(simulada, { ...jogo, resto: true });

  const jogador = modo ?? undefined;
  const tFim = resultado?.fim?.t ?? resultado?.pausa?.t ?? 0;
  const quadro = useMemo(() => (resultado ? quadroEm(resultado, t, jogador) : null), [resultado, t, jogador]);
  const instantes = useMemo(() => (resultado ? instantesDoRegistro(resultado, jogador) : [0]), [resultado, jogador]);

  /** Os dois lados do resultado na tela: id, nome e cor. */
  const lados = useMemo(() => (resultado?.lutadores ?? []).map((l) => ({ id: l.id, nome: l.ficha.nome, cor: l.ficha.cor })), [resultado]);
  const cores = useMemo(() => Object.fromEntries(lados.map((l) => [l.id, l.cor])), [lados]);
  const nomes = useMemo(() => Object.fromEntries(lados.map((l) => [l.id, l.nome])), [lados]);

  // Tocar: avança em tempo real vezes a velocidade.
  const ultimo = useRef<number | null>(null);
  useEffect(() => {
    if (!tocando) return;
    let id = 0;
    const passo = (agora: number) => {
      const antes = ultimo.current ?? agora;
      ultimo.current = agora;
      setT((x) => {
        const novo = x + ((agora - antes) / 1000) * CS_POR_SEGUNDO * velocidade;
        if (novo >= tFim) {
          setTocando(false);
          return tFim;
        }
        return novo;
      });
      id = requestAnimationFrame(passo);
    };
    id = requestAnimationFrame(passo);
    return () => {
      cancelAnimationFrame(id);
      ultimo.current = null;
    };
  }, [tocando, velocidade, tFim]);

  const irPara = (x: number) => {
    setTocando(false);
    setT(Math.min(Math.max(0, x), tFim));
  };
  const agora = Math.floor(t);
  const anterior = () => irPara([...instantes].reverse().find((x) => x < agora) ?? 0);
  const proximo = () => irPara(instantes.find((x) => x > agora) ?? tFim);

  const exportar = () => {
    if (!resultado) return;
    const m = simulada;
    const par = lados.map((l) => l.nome).join(' x ');
    const visto = jogador ? nomes[jogador] ?? jogador : null;
    const titulo = `${par}, semente ${m.semente}${m.dados ? `, dados ${m.dados}` : ''}, arena ${m.arena.largura} x ${m.arena.altura}${visto ? `, visto por ${visto}` : ''}`;
    const texto = `${titulo}\n\n${registroEmTexto(resultado.registro, jogador)}`;
    const url = URL.createObjectURL(new Blob([texto], { type: 'text/plain;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `duelo-${lados.map((l) => l.id).join('-x-')}-semente-${m.semente}${jogador ? `-${jogador}` : ''}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Lote em segundo plano: a tela não trava.
  const trabalhador = useRef<Worker | null>(null);
  const pararLote = () => {
    trabalhador.current?.terminate();
    trabalhador.current = null;
  };
  useEffect(() => pararLote, []);
  const rodarEmLote = (n: number) => {
    pararLote();
    const w = new Worker(new URL('./loteWorker.ts', import.meta.url), { type: 'module' });
    trabalhador.current = w;
    setLote({ feitos: 0, n, texto: null, erro: null });
    w.onmessage = (e: MessageEvent<{ tipo: 'avanco'; feitos: number } | { tipo: 'fim'; texto: string } | { tipo: 'erro'; erro: string }>) => {
      const msg = e.data;
      if (msg.tipo === 'avanco') setLote((l) => l && { ...l, feitos: msg.feitos });
      else {
        setLote((l) => l && { ...l, feitos: msg.tipo === 'fim' ? l.n : l.feitos, texto: msg.tipo === 'fim' ? msg.texto : null, erro: msg.tipo === 'erro' ? msg.erro : null });
        pararLote();
      }
    };
    w.onerror = (e) => {
      setLote((l) => l && { ...l, erro: e.message || 'O lote parou com erro.' });
      pararLote();
    };
    w.postMessage({ biblioteca, montagem, n });
  };
  const cancelarLote = () => {
    pararLote();
    setLote((l) => l && (l.texto ? l : { ...l, erro: `Cancelado em ${l.feitos} de ${l.n}.` }));
  };
  const fecharLote = () => {
    pararLote();
    setLote(null);
  };

  return {
    biblioteca,
    montagem,
    setMontagem,
    simulada,
    simular: (m: Montagem) => simular(m, jogo.humano === null ? SEM_JOGO : { humano: jogo.humano, decisoes: [], resto: false }),
    jogo,
    jogar,
    decidir,
    desfazerDecisao,
    roteiroNoResto,
    pausa: resultado?.pausa ?? null,
    resultado,
    erro,
    lados,
    cores,
    nomes,
    t,
    agora,
    tFim,
    irPara,
    anterior,
    proximo,
    tocando,
    setTocando,
    velocidade,
    setVelocidade,
    modo,
    setModo,
    jogador,
    quadro,
    exportar,
    lote,
    rodarEmLote,
    cancelarLote,
    fecharLote,
  };
}

export type Duelo = ReturnType<typeof useDuelo>;
