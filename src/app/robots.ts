import type { MetadataRoute } from "next";

// Só a tela de entrada é pública e indexável. Telas internas e propostas têm dados pessoais.
export default function robots(): MetadataRoute.Robots {
  const site = process.env.NEXT_PUBLIC_URL_DO_SITE ?? "http://localhost:3000";
  return {
    rules: { userAgent: "*", allow: "/$", disallow: ["/inicio", "/negociacoes", "/cotacoes", "/configuracao", "/api/"] },
    sitemap: `${site}/sitemap.xml`,
  };
}
