import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Download } from "lucide-react";
import { Card, PageTitle } from "@/components/ui/card";
import { requireRole } from "@/lib/auth";
import { ConnectWatchForm } from "./connect-form";

export const metadata: Metadata = { title: "Relógio" };

export default async function RelogioPage() {
  await requireRole("aluno");
  return (
    <>
      <Link href="/aluno/perfil" className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-muted hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden /> Perfil
      </Link>
      <PageTitle sub="Galaxy Watch e outros relógios com Wear OS: ficha do dia, séries e descanso no pulso.">⌚ Relógio</PageTitle>

      <Card className="mb-4 space-y-2 text-sm">
        <p className="font-display text-lg font-bold">Como conectar</p>
        <ol className="list-decimal space-y-1 pl-5 text-muted">
          <li>Instale o BoraTreinar no relógio (veja abaixo).</li>
          <li>Abra o app no relógio: ele mostra um código de 6 números.</li>
          <li>Digite o código aqui. Pronto: o relógio entra na sua conta, sem senha.</li>
        </ol>
      </Card>

      <Card className="mb-4">
        <ConnectWatchForm />
      </Card>

      <Card className="space-y-2 text-sm">
        <p className="font-display text-lg font-bold">Instalar no relógio</p>
        <p className="text-muted">
          Enquanto o app não está na Play Store, a instalação é pela depuração do relógio: no relógio, ative{" "}
          <strong>Opções do desenvolvedor → Depuração ADB e Depurar via Wi‑Fi</strong>; no celular, use um app como o{" "}
          <strong>Bugjaeger</strong> ou o <strong>Wear Installer 2</strong> para enviar o arquivo.
        </p>
        <a
          href="/api/app/baixar-relogio"
          className="inline-flex items-center gap-2 rounded-2xl bg-bandeira-500 px-4 py-2 font-display font-bold text-white hover:bg-bandeira-600"
        >
          <Download className="size-4" aria-hidden /> Baixar o app do relógio
        </a>
      </Card>
    </>
  );
}
