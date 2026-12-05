import React, { lazy, Suspense } from 'react';

// Jogo escondido: troque para true para voltar a mostrar o boneco 3D.
const MOSTRAR_JOGO = false;

const Cena = lazy(() => import('./boneco/Cena'));

const App = () => {
  if (MOSTRAR_JOGO) {
    return (
      <Suspense fallback={null}>
        <Cena />
      </Suspense>
    );
  }

  return (
    <main className="min-h-screen bg-stone-950 text-stone-200 flex items-center justify-center px-6 py-16">
      <div className="max-w-2xl w-full">
        <h1 className="text-5xl sm:text-6xl font-bold tracking-tight text-stone-50">
          Contínuo combate
        </h1>
        <p className="mt-4 text-lg text-stone-400">
          Esse é um sistema de combate sem turno em desenvolvimento.
        </p>

        <section className="mt-14 border-t border-stone-800 pt-10">
          <h2 className="text-2xl font-semibold text-amber-500">Arena Contínuo</h2>
          <blockquote className="mt-4 border-l-2 border-amber-600 pl-5 text-xl italic text-stone-300">
            "Você foi capturado e levado como escravo para lutar em uma arena."
          </blockquote>
        </section>
      </div>
    </main>
  );
};

export default App;
