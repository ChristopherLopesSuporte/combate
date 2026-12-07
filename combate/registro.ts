import type { Cs, Parte, Vetor } from './tipos.ts';

// Registro do duelo. O tempo é absoluto. A "troca" é só apresentação: recomeça em 0 quando alguém fica livre.

export type Evento =
  | 'armacao'
  | 'execucao'
  | 'fimExecucao'
  | 'segurando'
  | 'defesaPronta'
  | 'cancelou'
  | 'realinhou'
  | 'desfez'
  | 'partesLivres'
  | 'livre'
  | 'percebe'
  | 've'
  | 'entraArea'
  | 'saiArea'
  | 'contato'
  | 'ferimento'
  | 'raspao'
  | 'defendido'
  | 'errou'
  | 'recusado'
  | 'troca'
  | 'fim';

export interface Entrada {
  t: Cs;
  troca: number;
  /** cs contados do início da troca. */
  tTroca: Cs;
  evento: Evento;
  quem?: string;
  texto: string;
  /** Quem pode ver no modo jogador. */
  visivelPara: string[] | 'todos';
  pos?: Vetor;
  dados?: Record<string, unknown>;
}

export interface Troca {
  numero: number;
  inicio: Cs;
  /** cs que faltam para cada um ficar livre. Infinity = segurando armação ou defesa. */
  saldo: Record<string, number>;
}

export interface TrechoParte {
  quem: string;
  parte: Parte;
  rotulo: string;
  fase: string;
  inicio: Cs;
  fim: Cs;
}

export interface Registro {
  entradas: Entrada[];
  trocas: Troca[];
  partes: TrechoParte[];
}

export const novoRegistro = (ids: string[]): Registro => ({
  entradas: [],
  trocas: [{ numero: 0, inicio: 0, saldo: Object.fromEntries(ids.map((id) => [id, 0])) }],
  partes: [],
});

export const anotar = (
  reg: Registro,
  t: Cs,
  evento: Evento,
  texto: string,
  extra: Partial<Pick<Entrada, 'quem' | 'visivelPara' | 'pos' | 'dados'>> = {},
) => {
  const troca = reg.trocas[reg.trocas.length - 1];
  reg.entradas.push({
    t,
    troca: troca.numero,
    tTroca: t - troca.inicio,
    evento,
    texto,
    visivelPara: extra.visivelPara ?? 'todos',
    quem: extra.quem,
    pos: extra.pos,
    dados: extra.dados,
  });
};

export const visivel = (e: Entrada, jogador?: string) =>
  !jogador || e.visivelPara === 'todos' || e.visivelPara.includes(jogador);

const fmtSaldo = (v: number) => (v === Infinity ? 'segurando' : `${v}cs`);

// Linha do tempo principal no formato do documento: "cs | o que aconteceu", uma tabela por troca.
export const registroEmTexto = (reg: Registro, jogador?: string): string => {
  const linhas: string[] = [];
  for (const troca of reg.trocas) {
    const doTrecho = reg.entradas.filter((e) => e.troca === troca.numero && visivel(e, jogador));
    linhas.push(`Troca ${troca.numero} (começa no ${troca.inicio} do combate)`);
    if (troca.numero > 0) {
      linhas.push(
        `Saldo: ${Object.entries(troca.saldo)
          .map(([id, v]) => `${id} ${fmtSaldo(v)}`)
          .join(', ')}`,
      );
    }
    linhas.push('');
    linhas.push('| cs | O que aconteceu |');
    linhas.push('| --- | --- |');
    for (const e of doTrecho) linhas.push(`| ${e.tTroca} | ${e.texto} |`);
    linhas.push('');
  }
  return linhas.join('\n');
};
