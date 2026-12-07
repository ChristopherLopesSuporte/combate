import { useMemo, useState } from 'react';

/**
 * Edição com salvamento automático: cada mudança válida vai direto para a biblioteca.
 * Com erro (ou com um texto que não abre, em `bloqueios`), fica só no rascunho.
 */
export function useRascunho<T>(inicial: T, validar: (x: T) => string[], salvar: (x: T) => void) {
  const [rascunho, setRascunho] = useState<T>(inicial);
  const [bloqueios, setBloqueios] = useState<Record<string, string>>({});
  const erros = useMemo(() => [...Object.values(bloqueios), ...validar(rascunho)], [rascunho, bloqueios, validar]);

  const aplicar = (novo: T, novosBloqueios: Record<string, string>) => {
    setRascunho(novo);
    setBloqueios(novosBloqueios);
    if (Object.keys(novosBloqueios).length === 0 && validar(novo).length === 0) salvar(novo);
  };
  const mudar = (f: (x: T) => T) => aplicar(f(rascunho), bloqueios);
  /** Texto que não abriu (JSON): trava o salvamento até corrigir. null = abriu. */
  const bloquear = (chave: string, msg: string | null, novo?: T) => {
    const b = { ...bloqueios };
    if (msg) b[chave] = msg;
    else delete b[chave];
    aplicar(novo ?? rascunho, b);
  };
  return { rascunho, mudar, bloquear, erros };
}
