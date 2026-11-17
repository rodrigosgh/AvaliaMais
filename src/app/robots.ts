import type { MetadataRoute } from "next";

// Sistema interno da loja: bloqueia todos os buscadores.
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", disallow: "/" } };
}
