"use client";

import { useState, useTransition } from "react";
import { Loader2, Watch } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/alert";
import { inputClass } from "@/components/ui/field";
import { connectWatch } from "./actions";

/** Digita o código de 6 números que aparece no relógio. */
export function ConnectWatchForm() {
  const [code, setCode] = useState("");
  const [state, setState] = useState<{ ok?: string; error?: string } | null>(null);
  const [pending, start] = useTransition();
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => setState(await connectWatch(code)));
      }}
    >
      <label className="block">
        <span className="mb-1 block text-sm font-semibold">Código do relógio</span>
        <input
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
          inputMode="numeric"
          autoComplete="one-time-code"
          placeholder="000000"
          className={`${inputClass} text-center font-display text-3xl tracking-[0.4em]`}
          aria-label="Código de 6 números do relógio"
        />
      </label>
      <FormMessage state={state ?? undefined} />
      <Button type="submit" size="lg" className="w-full" disabled={code.length !== 6 || pending}>
        {pending ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <Watch className="size-5" aria-hidden />}
        Conectar relógio
      </Button>
    </form>
  );
}
