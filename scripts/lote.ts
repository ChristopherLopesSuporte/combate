// npm run duelo:lote -- [N] [semente]           resumo de N duelos (padrão 200, semente 1)
// npm run duelo:lote -- --duelo <semente>        linha do tempo de um duelo
import { duelarRoteiros, LADOS_PADRAO, resumoEmTexto, rodarLote } from '../combate/lote.ts';
import { registroEmTexto } from '../combate/registro.ts';

const args = process.argv.slice(2);
const k = args.indexOf('--duelo');
if (k >= 0) {
  const semente = Number(args[k + 1] ?? 1);
  const { registro } = duelarRoteiros(LADOS_PADRAO(), semente);
  console.log(registroEmTexto(registro));
} else {
  const n = Number(args[0] ?? 200);
  const semente = Number(args[1] ?? 1);
  console.log(resumoEmTexto(rodarLote({ n, semente })));
}
