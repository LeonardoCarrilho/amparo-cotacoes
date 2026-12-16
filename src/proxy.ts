// Renova a sessão do Supabase a cada pedido e manda quem não está logado para a entrada.
// É só uma checagem otimista: as páginas e ações conferem o login de novo (exigirUsuario) e a RLS protege o banco.
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const ROTAS_INTERNAS = ["/inicio", "/negociacoes", "/cotacoes", "/configuracao"];

export async function proxy(request: NextRequest) {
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
  matcher: ["/", "/inicio/:path*", "/negociacoes/:path*", "/cotacoes/:path*", "/configuracao/:path*", "/api/fipe/:path*"],
};
