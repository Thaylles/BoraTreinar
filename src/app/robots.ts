import type { MetadataRoute } from "next";
import { appUrl } from "@/lib/env";

/** Buscadores: só as páginas públicas. O convite usa "noindex" na própria página, para o WhatsApp ainda ler a prévia do link. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/auth/", "/aluno", "/personal", "/admin", "/painel"] },
    sitemap: `${appUrl}/sitemap.xml`,
  };
}
