import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { criarHumano, type Decisao } from '../../../combate/controladores/humano.ts';
import { criarRoteiro } from '../../../combate/controladores/roteiro.ts';
import { perguntarAoJogador } from '../../../combate/declarar.ts';
import { ROTEIROS } from '../../../combate/controladores/padrao.ts';
import { ESPADACHIM, LANCEIRO } from '../../../combate/dados/personagens.ts';
import { resumoEmTexto, rodarLote } from '../../../combate/lote.ts';
import { simularDuelo, type ResultadoDuelo } from '../../../combate/motor.ts';
import { instantesDoRegistro, quadroEm } from '../../../combate/quadro.ts';
import { registroEmTexto } from '../../../combate/registro.ts';
import type { Vetor } from '../../../combate/tipos.ts';

export interface Montagem {
  lanceiro: Vetor;
  espadachim: Vetor;
  semente: number;
  /** d10 digitados à mão, separados por espaço ou vírgula. Saem antes da semente. */
  dados: string;
}

/** "mestre" mostra tudo. Um id mostra só o que aquele personagem percebeu. */
export type Modo = 'mestre' | 'lanceiro' | 'espadachim';

// 1 cs = 1 centésimo de segundo: velocidade 1 = tempo real.
const CS_POR_SEGUNDO = 100;

export const MONTAGEM_PADRAO: Montagem = { lanceiro: { x: 7, y: 5 }, espadachim: { x: 13, y: 5 }, semente: 1, dados: '' };

const lerDados = (texto: string) =>
  texto
    .split(/[\s,;]+/)
    .map(Number)
    .filter((n) => Number.isInteger(n) && n >= 1 && n <= 10);

const lados = (m: Montagem) =>
  [
    { dados: LANCEIRO, roteiro: ROTEIROS.lanceiro, pos: m.lanceiro },
    { dados: ESPADACHIM, roteiro: ROTEIROS.espadachim, pos: m.espadachim },
  ] as const;

/** Quem o jogador controla e o que já decidiu. O outro fica com o roteiro. */
export interface Jogo {
  humano: 'nenhum' | 'lanceiro' | 'espadachim';
  decisoes: Decisao[];
  /** Roteiro decide o resto depois das decisões gravadas. */
  resto: boolean;
}
export const SEM_JOGO: Jogo = { humano: 'nenhum', decisoes: [], resto: false };

export const duelar = (m: Montagem, jogo: Jogo = SEM_JOGO): ResultadoDuelo => {
  const [a, b] = lados(m);
  const controlador = (eu: typeof a | typeof b, outro: typeof a | typeof b) => {
    const roteiro = criarRoteiro(eu.roteiro, { eu: eu.dados, inimigo: outro.dados });
    if (jogo.humano !== eu.dados.id) return roteiro;
    return criarHumano({
      id: eu.dados.id,
      roteiro,
      decisoes: jogo.decisoes,
      perguntarQuando: perguntarAoJogador,
      semPerguntar: 'manter',
      depois: jogo.resto ? 'roteiro' : 'perguntar',
    });
  };
  return simularDuelo(
    [
      { dados: a.dados, pos: a.pos, controlador: controlador(a, b) },
      { dados: b.dados, pos: b.pos, controlador: controlador(b, a) },
    ],
    { semente: m.semente, dados: lerDados(m.dados) },
  );
};

export function useDuelo(ativo: boolean) {
  const [montagem, setMontagem] = useState<Montagem>(MONTAGEM_PADRAO);
  const [resultado, setResultado] = useState<ResultadoDuelo | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [t, setT] = useState(0);
  const [modo, setModo] = useState<Modo>('mestre');
  const [tocando, setTocando] = useState(false);
  const [velocidade, setVelocidade] = useState(0.25);
  const [lote, setLote] = useState<string | null>(null);
  const [jogo, setJogo] = useState<Jogo>(SEM_JOGO);

  // Com jogador, vai para o instante em que ele precisa decidir.
  const simular = useCallback((m: Montagem, j: Jogo = SEM_JOGO) => {
    try {
      const r = duelar(m, j);
      setResultado(r);
      setErro(null);
      setT(j.humano === 'nenhum' ? 0 : r.pausa?.t ?? r.fim?.t ?? 0);
    } catch (e) {
      setResultado(null);
      setErro((e as Error).message);
      setT(0);
    }
    setJogo(j);
    setTocando(false);
  }, []);

  useEffect(() => {
    if (ativo && !resultado && !erro) simular(montagem);
  }, [ativo, resultado, erro, montagem, simular]);

  const jogar = (humano: Jogo['humano']) => {
    if (humano !== 'nenhum') setModo(humano);
    simular(montagem, { humano, decisoes: [], resto: false });
  };
  const decidir = (d: Decisao) => simular(montagem, { ...jogo, decisoes: [...jogo.decisoes, d] });
  const desfazerDecisao = () => simular(montagem, { ...jogo, decisoes: jogo.decisoes.slice(0, -1), resto: false });
  const roteiroNoResto = () => simular(montagem, { ...jogo, resto: true });

  const jogador = modo === 'mestre' ? undefined : modo;
  const tFim = resultado?.fim?.t ?? resultado?.pausa?.t ?? 0;
  const quadro = useMemo(() => (resultado ? quadroEm(resultado, t, jogador) : null), [resultado, t, jogador]);
  const instantes = useMemo(() => (resultado ? instantesDoRegistro(resultado, jogador) : [0]), [resultado, jogador]);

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
    const titulo = `Duelo, semente ${montagem.semente}${montagem.dados ? `, dados ${montagem.dados}` : ''}${jogador ? `, visto por ${jogador}` : ''}`;
    const texto = `${titulo}\n\n${registroEmTexto(resultado.registro, jogador)}`;
    const url = URL.createObjectURL(new Blob([texto], { type: 'text/plain;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `duelo-semente-${montagem.semente}${jogador ? `-${jogador}` : ''}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const rodarEmLote = (n: number) => {
    const [a, b] = lados(montagem);
    setLote(resumoEmTexto(rodarLote({ n, semente: montagem.semente, lados: [{ ...a }, { ...b }] })));
  };

  return {
    montagem,
    setMontagem,
    simular: (m: Montagem) => simular(m, jogo.humano === 'nenhum' ? SEM_JOGO : { humano: jogo.humano, decisoes: [], resto: false }),
    jogo,
    jogar,
    decidir,
    desfazerDecisao,
    roteiroNoResto,
    pausa: resultado?.pausa ?? null,
    resultado,
    erro,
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
    setLote,
    rodarEmLote,
  };
}

export type Duelo = ReturnType<typeof useDuelo>;
