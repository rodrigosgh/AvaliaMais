import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "@/lib/supabase/config";

// A página de apresentação (/) e o login são abertos ao público.
const ROTAS_PUBLICAS = ["/", "/login"];

/**
 * Executado antes de cada página: renova a sessão do Supabase e
 * redireciona para o login quem não estiver autenticado.
 */
export async function proxy(request: NextRequest) {
  let resposta = NextResponse.next({ request });

  const supabase = createServerClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesParaDefinir, cabecalhos) {
        for (const { name, value } of cookiesParaDefinir) {
          request.cookies.set(name, value);
        }
        resposta = NextResponse.next({ request });
        for (const { name, value, options } of cookiesParaDefinir) {
          resposta.cookies.set(name, value, options);
        }
        for (const [chave, valor] of Object.entries(cabecalhos)) {
          resposta.headers.set(chave, valor);
        }
      },
    },
  });

  // getClaims valida a assinatura do token; não confiar apenas no cookie.
  const { data } = await supabase.auth.getClaims();
  const autenticado = Boolean(data?.claims);
  const { pathname } = request.nextUrl;
  const rotaPublica = ROTAS_PUBLICAS.includes(pathname);

  // O proxy apenas barra quem não tem sessão. Quem já está logado e abre
  // /login é redirecionado pela própria página, que também confere o perfil;
  // decidir nos dois lugares com critérios diferentes causava loop.
  if (!autenticado && !rotaPublica) {
    return redirecionar(request, resposta, "/login");
  }
  return resposta;
}

function redirecionar(request: NextRequest, resposta: NextResponse, destino: string) {
  const url = request.nextUrl.clone();
  url.pathname = destino;
  url.search = "";
  const redirecionamento = NextResponse.redirect(url);
  for (const cookie of resposta.cookies.getAll()) {
    redirecionamento.cookies.set(cookie);
  }
  return redirecionamento;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|robots.txt).*)"],
};
