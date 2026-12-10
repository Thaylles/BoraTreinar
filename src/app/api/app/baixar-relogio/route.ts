import { NextResponse } from "next/server";
import { latestAppRelease } from "@/lib/app-release";

/** Link fixo para baixar o APK mais novo do relógio (Wear OS). */
export async function GET(req: Request) {
  const release = await latestAppRelease();
  return NextResponse.redirect(release?.watchUrl ?? new URL("/aluno/relogio", req.url));
}
