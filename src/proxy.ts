// Renova a sessão do Supabase a cada pedido e manda quem não está logado para a entrada.
// É só uma checagem otimista: as páginas e ações conferem o login de novo (exigirUsuario) e a RLS protege o banco.
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const ROTAS_INTERNAS = ["/inicio", "/negociacoes", "/cotacoes", "/configuracao"];

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Proposta pública: confere se o token existe antes de a página começar a ser enviada. Com
 * Cache Components, o notFound() dentro da página chega depois do início da resposta e o status
 * fica 200; aqui ainda dá para responder 404 (guia do Next, loading.md, "Status codes").
 * Lê só o número, não o retrato.
 */
async function propostaExiste(token: string): Promise<boolean> {
  if (!UUID.test(token)) return false;
  const url = new URL("/rest/v1/rpc/proposta_por_token", process.env.NEXT_PUBLIC_SUPABASE_URL!);
  url.searchParams.set("p_token", token);
  url.searchParams.set("select", "numero");
  const chave = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
  const r = await fetch(url, { headers: { apikey: chave, Authorization: `Bearer ${chave}` }, cache: "no-store" });
  if (!r.ok) return true; // em caso de falha, deixa a página decidir
  const linhas: unknown = await r.json();
  return Array.isArray(linhas) && linhas.length > 0;
}

export async function proxy(request: NextRequest) {
  const proposta = request.nextUrl.pathname.match(/^\/p\/([^/]+)\/?$/);
  if (proposta) {
    if (await propostaExiste(proposta[1])) return NextResponse.next();
    return NextResponse.rewrite(new URL("/proposta-nao-encontrada", request.url), { status: 404 });
  }
  let response = NextResponse.next({ request });
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (lista) => {
          for (const { name, value } of lista) request.cookies.set(name, value);
          response = NextResponse.next({ request });
          for (const { name, value, options } of lista) response.cookies.set(name, value, options);
        },
      },
    },
  );
  const { data } = await supabase.auth.getUser();
  const caminho = request.nextUrl.pathname;
  const interna = ROTAS_INTERNAS.some((r) => caminho === r || caminho.startsWith(`${r}/`));
  if (interna && !data.user) {
    return NextResponse.redirect(new URL("/", request.url));
  }
  if (caminho === "/" && data.user) {
    return NextResponse.redirect(new URL("/inicio", request.url));
  }
  return response;
}

export const config = {
  matcher: ["/", "/p/:token", "/inicio/:path*", "/negociacoes/:path*", "/cotacoes/:path*", "/configuracao/:path*", "/api/fipe/:path*"],
};
