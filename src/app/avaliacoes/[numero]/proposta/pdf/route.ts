import { renderToBuffer, type DocumentProps } from "@react-pdf/renderer";
import { createElement, type ReactElement } from "react";
import { exigirUsuario } from "@/lib/auth";
import { obterAvaliacao } from "@/lib/avaliacoes";
import { obterConfiguracao } from "@/lib/dados";
import { PropostaPdf } from "@/lib/pdf/PropostaPdf";
import { montarProposta } from "@/lib/proposta";

/** PDF da proposta. O banco só devolve a avaliação a quem pode vê-la. */
export async function GET(_requisicao: Request, ctx: RouteContext<"/avaliacoes/[numero]/proposta/pdf">) {
  const usuario = await exigirUsuario();
  const { numero } = await ctx.params;
  if (!/^\d{1,9}$/.test(numero)) return new Response("Não encontrado", { status: 404 });

  const [avaliacao, config] = await Promise.all([
    obterAvaliacao(usuario.loja.id, Number(numero)),
    obterConfiguracao(usuario.loja.id),
  ]);
  if (!avaliacao) return new Response("Não encontrado", { status: 404 });

  const proposta = montarProposta(avaliacao, config.loja);
  // PropostaPdf retorna um <Document>; a tipagem da biblioteca exige o elemento direto.
  const documento = createElement(PropostaPdf, { p: proposta }) as unknown as ReactElement<DocumentProps>;
  const pdf = await renderToBuffer(documento);

  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${proposta.nomeArquivo}"`,
      // Contém dados do cliente: nunca guardar em cache compartilhado.
      "Cache-Control": "private, no-store",
    },
  });
}
