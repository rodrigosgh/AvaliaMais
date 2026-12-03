import type { MetadataRoute } from "next";

// Só a página de apresentação é indexada; o sistema das lojas, não.
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/$", disallow: "/" } };
}
