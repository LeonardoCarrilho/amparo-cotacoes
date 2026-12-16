// Consulta à tabela FIPE (API pública parallelum v2), feita pelo servidor.
// Assim o navegador não esbarra em CORS, a resposta fica em cache (a API tem limite de pedidos)
// e só quem está logado usa.
import { cacheLife } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { usuarioAtual } from "@/servidor/sessao";

const API = "https://fipe.parallelum.com.br/api/v2";
const TIPOS: Record<string, string> = { carro: "cars", moto: "motorcycles", caminhao: "trucks" };
const CODIGO = /^[0-9A-Za-z-]{1,20}$/;

class ErroFipe extends Error {
  constructor(public status: number) {
    super(`FIPE respondeu ${status}`);
  }
}

// Só respostas boas entram no cache: um erro (ex.: 429) é lançado e não fica guardado.
async function buscarNaFipe(caminho: string): Promise<unknown> {
  "use cache";
  cacheLife("days");
  const r = await fetch(`${API}${caminho}`, { headers: { accept: "application/json" } });
  if (!r.ok) throw new ErroFipe(r.status);
  return r.json();
}

export async function GET(request: NextRequest) {
  if (!(await usuarioAtual())) return NextResponse.json({ erro: "Sua sessão terminou. Entre de novo para buscar o valor FIPE." }, { status: 401 });
  const p = request.nextUrl.searchParams;
  const tipo = TIPOS[p.get("tipo") ?? ""];
  const [marca, modelo, ano] = ["marca", "modelo", "ano"].map((k) => p.get(k));
  if (!tipo || [marca, modelo, ano].some((v) => v !== null && !CODIGO.test(v))) {
    return NextResponse.json({ erro: "Escolha a marca, o modelo e o ano na lista para buscar o valor FIPE." }, { status: 400 });
  }
  let caminho = `/${tipo}/brands`;
  if (marca) caminho += `/${marca}/models`;
  if (marca && modelo) caminho += `/${modelo}/years`;
  if (marca && modelo && ano) caminho += `/${ano}`;

  try {
    return NextResponse.json(await buscarNaFipe(caminho));
  } catch (e) {
    const limite = e instanceof ErroFipe && e.status === 429;
    const erro = limite
      ? "A consulta FIPE atingiu o limite de pedidos. Digite o valor à mão."
      : "A consulta FIPE não respondeu. Digite o valor à mão.";
    return NextResponse.json({ erro }, { status: 502 });
  }
}
