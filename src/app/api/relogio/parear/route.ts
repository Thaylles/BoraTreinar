import { NextResponse, type NextRequest } from "next/server";
import { claimPairing, createPairing } from "@/lib/watch-server";

/** Relógio: pede um código de 6 dígitos para a pessoa digitar no app/site. */
export async function POST() {
  try {
    return NextResponse.json(await createPairing());
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}

/** Relógio: consulta se a pessoa já confirmou o código (?code=&secret=). */
export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("code") ?? "";
  const secret = req.nextUrl.searchParams.get("secret") ?? "";
  if (!/^\d{6}$/.test(code) || secret.length < 20) return NextResponse.json({ status: "invalido" }, { status: 400 });
  const r = await claimPairing(code, secret);
  return NextResponse.json(r, { status: r.status === "ok" || r.status === "aguardando" ? 200 : 410, headers: { "cache-control": "no-store" } });
}
