import { useCallback, useEffect, useState } from 'react';
import { bibliotecaPadrao, errosBiblioteca, type Biblioteca } from '../../combate/biblioteca.ts';

// Guarda a biblioteca no navegador. Qualquer falha cai no padrão, com aviso.

const CHAVE = 'continuo.biblioteca';
const CHAVE_COM_ERRO = 'continuo.biblioteca.comErro';

export interface Carga {
  biblioteca: Biblioteca;
  aviso: string | null;
}

export const carregarBiblioteca = (): Carga => {
  let texto: string | null = null;
  try {
    texto = localStorage.getItem(CHAVE);
  } catch {
    return { biblioteca: bibliotecaPadrao(), aviso: 'O navegador não deixou ler os dados salvos. Usando o padrão.' };
  }
  if (!texto) return { biblioteca: bibliotecaPadrao(), aviso: null };
  try {
    const json: unknown = JSON.parse(texto);
    const erros = errosBiblioteca(json);
    if (erros.length === 0) return { biblioteca: json as Biblioteca, aviso: null };
    guardarComErro(texto);
    return { biblioteca: bibliotecaPadrao(), aviso: `Os dados salvos tinham erro (${erros[0]}). Voltei ao padrão e guardei uma cópia.` };
  } catch {
    guardarComErro(texto);
    return { biblioteca: bibliotecaPadrao(), aviso: 'Os dados salvos não abriram. Voltei ao padrão e guardei uma cópia.' };
  }
};

const guardarComErro = (texto: string) => {
  try {
    localStorage.setItem(CHAVE_COM_ERRO, texto);
  } catch {
    // Sem espaço: fica só o aviso.
  }
};

/** Devolve null se salvou, ou o motivo. */
export const salvarBiblioteca = (b: Biblioteca): string | null => {
  try {
    localStorage.setItem(CHAVE, JSON.stringify(b));
    return null;
  } catch {
    return 'Não salvou no navegador (sem espaço ou bloqueado). Exporte para não perder.';
  }
};

export function useBiblioteca() {
  const [carga] = useState(carregarBiblioteca);
  const [biblioteca, setBiblioteca] = useState<Biblioteca>(carga.biblioteca);
  const [aviso, setAviso] = useState<string | null>(carga.aviso);
  const [erroSalvar, setErroSalvar] = useState<string | null>(null);

  useEffect(() => {
    setErroSalvar(salvarBiblioteca(biblioteca));
  }, [biblioteca]);

  const mudar = useCallback((f: (b: Biblioteca) => Biblioteca) => setBiblioteca((b) => f(b)), []);
  return { biblioteca, mudar, substituir: setBiblioteca, aviso, fecharAviso: () => setAviso(null), erroSalvar };
}

export const baixarJson = (nome: string, dados: unknown) => {
  const url = URL.createObjectURL(new Blob([JSON.stringify(dados, null, 2)], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = nome;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
