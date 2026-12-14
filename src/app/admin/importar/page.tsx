import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PageTitle } from "@/components/ui/card";
import { requireAdmin } from "@/lib/admin-server";
import { ImportTool } from "./import-tool";

export const metadata: Metadata = { title: "Importar execuções · Admin" };
// A IA casa até ~40 nomes por vez (cada chamada pode levar alguns segundos).
export const maxDuration = 60;

export default async function ImportarPage() {
  await requireAdmin();
  return (
    <>
      <Link href="/admin/execucoes" className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-muted hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden /> Execuções
      </Link>
      <PageTitle sub="Solte vários GIFs (ou a pasta inteira, com subpastas por grupo). O site sugere o exercício de cada arquivo, cria os que faltam e publica no lugar da execução atual.">
        Importar execuções em lote
      </PageTitle>
      <ImportTool />
    </>
  );
}
