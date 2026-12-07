// npm run duelo:lote -- [N] [semente]           resumo de N duelos (padrão 200, semente 1)
// npm run duelo:lote -- --duelo <semente>        linha do tempo de um duelo
// --playtest                                     usa as fichas antigas do playtest
import { duelarRoteiros, LADOS_PADRAO, LADOS_PLAYTEST, resumoEmTexto, rodarLote } from '../combate/lote.ts';
import { registroEmTexto } from '../combate/registro.ts';

const todos = process.argv.slice(2);
const lados = todos.includes('--playtest') ? LADOS_PLAYTEST() : LADOS_PADRAO();
const args = todos.filter((a) => a !== '--playtest');
const k = args.indexOf('--duelo');
if (k >= 0) {
  const semente = Number(args[k + 1] ?? 1);
  const { registro } = duelarRoteiros(lados, semente);
  console.log(registroEmTexto(registro));
} else {
  const n = Number(args[0] ?? 200);
  const semente = Number(args[1] ?? 1);
  console.log(resumoEmTexto(rodarLote({ n, semente, lados })));
}
