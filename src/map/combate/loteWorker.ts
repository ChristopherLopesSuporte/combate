// Roda o lote fora da tela, para ela não travar.

import type { Biblioteca } from '../../../combate/biblioteca.ts';
import { resumoEmTexto, rodarLote } from '../../../combate/lote.ts';
import { ladosDaMontagem, type Montagem } from '../../../combate/montagem.ts';

const eu = self as unknown as { postMessage: (m: unknown) => void; onmessage: ((e: MessageEvent) => void) | null };

eu.onmessage = (e: MessageEvent<{ biblioteca: Biblioteca; montagem: Montagem; n: number }>) => {
  const { biblioteca, montagem, n } = e.data;
  try {
    const r = rodarLote({
      n,
      semente: montagem.semente,
      lados: ladosDaMontagem(biblioteca, montagem),
      config: { arena: montagem.arena },
      aoAvancar: (feitos) => {
        if (feitos % 5 === 0 && feitos < n) eu.postMessage({ tipo: 'avanco', feitos });
      },
    });
    eu.postMessage({ tipo: 'fim', texto: resumoEmTexto(r) });
  } catch (err) {
    eu.postMessage({ tipo: 'erro', erro: (err as Error).message });
  }
};
