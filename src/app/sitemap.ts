import type { MetadataRoute } from "next";
import { appUrl } from "@/lib/env";

/** Páginas públicas para os buscadores. */
export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", "/como-usar", "/cadastro", "/entrar", "/termos"].map((path) => ({
    url: `${appUrl}${path === "/" ? "" : path}`,
    priority: path === "/" ? 1 : 0.5,
  }));
}
