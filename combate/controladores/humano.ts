// Controlador humano: as decisões do jogador, na ordem das chamadas.
// Sem decisão gravada para a chamada atual, a simulação pausa (PausaDecisao) e a tela pergunta.
// Depois de responder, roda de novo do zero com a decisão nova: o motor é determinístico.

import { PausaDecisao } from '../motor.ts';
import type { Acao, Controlador, Visao } from '../tipos.ts';

/** Acao[] = fila nova. "roteiro" = deixa o roteiro decidir. "manter" = segue a fila atual. */
export type Decisao = Acao[] | 'roteiro' | 'manter';

export interface OpcoesHumano {
  id: string;
  /** Quem decide quando o jogador não decide. */
  roteiro: Controlador;
  decisoes: Decisao[];
  /** Em que chamadas parar para perguntar. Padrão: todas. */
  perguntarQuando?: (v: Visao) => boolean;
  /** Nas chamadas em que não pergunta: o roteiro decide (padrão) ou segue a fila do jogador. */
  semPerguntar?: 'roteiro' | 'manter';
  /** Acabaram as decisões gravadas: pausa e pergunta (padrão) ou o roteiro decide o resto. */
  depois?: 'perguntar' | 'roteiro';
}

export const criarHumano = ({ id, roteiro, decisoes, perguntarQuando, semPerguntar = 'roteiro', depois = 'perguntar' }: OpcoesHumano): Controlador => {
  let chamada = 0;
  return {
    decidir(v) {
      // O roteiro roda sempre, para guardar o próprio estado e sugerir.
      const sugestao = roteiro.decidir(v);
      // Os lembretes que o roteiro marcou seguem valendo.
      const lembrar = (sugestao ?? []).filter((a) => a.tipo === 'lembrar');
      const manter = () => (lembrar.length > 0 ? [...lembrar, ...v.eu.fila] : undefined);
      if (perguntarQuando && !perguntarQuando(v)) return semPerguntar === 'roteiro' ? sugestao : manter();
      const n = chamada++;
      if (n >= decisoes.length) {
        if (depois === 'roteiro') return sugestao;
        throw new PausaDecisao(id, n, v, sugestao);
      }
      const d = decisoes[n];
      if (d === 'roteiro') return sugestao;
      if (d === 'manter') return manter();
      return [...lembrar, ...d];
    },
  };
};
