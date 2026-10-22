/**
 * =============================================================================
 * DUELO - SISTEMA CONTINUO (v11 + v3)
 * =============================================================================
 *
 * Tela de teste do sistema sem turno: relogio em cs que para em cada decisao.
 * O motor e' o de `game/duelo`; esta pagina so' da' a casca de tela cheia.
 */

import React, { Suspense, lazy } from 'react';

const TelaDuelo = lazy(() => import('../game/duelo/ui/TelaDuelo'));

const DueloPage = () => (
  <div className="min-h-screen bg-gray-950">
    <Suspense
      fallback={
        <div className="flex h-96 items-center justify-center text-gray-400">
          Carregando o duelo...
        </div>
      }
    >
      <TelaDuelo />
    </Suspense>
  </div>
);

export default DueloPage;
