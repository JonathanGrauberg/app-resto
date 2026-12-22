"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Ban, Flag, X } from "lucide-react";
import { cn } from "@/lib/format";
import { blockProfile, reportProfile } from "./actions";
import { pop, popBtn } from "./ui";

const REASONS = ["Me está molestando", "Mensajes ofensivos o sexuales", "Perfil o foto falsa", "Es menor de edad", "Otra cosa"];

/** Bloquear o reportar a alguien. Las dos cosas cortan el contacto al instante. */
export function SafetyMenu({ slug, otherId, name, onClose, after }: { slug: string; otherId: string; name: string; onClose: () => void; after?: string }) {
  const router = useRouter();
  const [mode, setMode] = useState<"menu" | "report">("menu");
  const [reason, setReason] = useState(REASONS[0]);
  const [detail, setDetail] = useState("");
  const [done, setDone] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const finish = (res: { ok?: string; error?: string }) => {
    if (res.error) return setError(res.error);
    setDone(res.ok ?? "Listo");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-4 sm:items-center" role="dialog" aria-modal aria-label={`Opciones de ${name}`}>
      <div className={cn(pop, "w-full max-w-sm rounded-3xl bg-pop-cream p-5 text-black shadow-[6px_6px_0_#ff5fa2]")}>
        <div className="mb-4 flex items-center justify-between gap-2">
          <p className="truncate text-lg font-black">{done ? "Listo" : mode === "report" ? `Reportar a ${name}` : name}</p>
          <button onClick={onClose} aria-label="Cerrar" className="rounded-full p-1.5 hover:bg-black/10">
            <X className="size-5" aria-hidden />
          </button>
        </div>

        {done ? (
          <>
            <p className="font-semibold">{done}</p>
            <button
              onClick={() => {
                onClose();
                if (after) router.push(after);
                else router.refresh();
              }}
              className={cn(popBtn, "mt-4 w-full bg-chamu")}
            >
              Entendido
            </button>
          </>
        ) : mode === "menu" ? (
          <div className="space-y-3">
            <button onClick={() => start(async () => finish(await blockProfile(slug, otherId)))} disabled={pending} className={cn(popBtn, "w-full justify-start bg-white")}>
              <Ban className="size-5" aria-hidden /> Bloquear
              <span className="ml-auto text-xs font-semibold text-black/60">No se ven más</span>
            </button>
            <button onClick={() => setMode("report")} className={cn(popBtn, "w-full justify-start bg-pop-pink")}>
              <Flag className="size-5" aria-hidden /> Reportar al local
            </button>
            <p className="text-xs font-medium text-black/60">{name} no se entera de que lo bloqueaste ni de que lo reportaste.</p>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              start(async () => finish(await reportProfile(slug, otherId, detail ? `${reason}: ${detail}` : reason)));
            }}
            className="space-y-3"
          >
            <div className="space-y-2">
              {REASONS.map((r) => (
                <label key={r} className="flex items-center gap-3 rounded-xl border-2 border-black bg-white px-3 py-2.5 text-sm font-bold">
                  <input type="radio" name="reason" checked={reason === r} onChange={() => setReason(r)} className="size-4 accent-black" />
                  {r}
                </label>
              ))}
            </div>
            <textarea
              value={detail}
              onChange={(e) => setDetail(e.target.value)}
              maxLength={150}
              rows={2}
              placeholder="Contanos más (opcional)"
              className="w-full rounded-xl border-2 border-black bg-white px-3 py-2 text-sm"
            />
            <p className="text-xs font-medium text-black/60">El local ve el reporte y los últimos mensajes entre ustedes. Además, lo bloqueamos.</p>
            {error && <p className="rounded-xl border-2 border-black bg-pop-pink px-3 py-2 text-sm font-bold">{error}</p>}
            <div className="flex gap-2">
              <button type="button" onClick={() => setMode("menu")} className="rounded-xl px-3 font-bold text-black/60">
                Atrás
              </button>
              <button type="submit" disabled={pending} className={cn(popBtn, "flex-1 bg-pop-pink")}>
                {pending ? "Enviando…" : "Reportar"}
              </button>
            </div>
          </form>
        )}
        {error && mode === "menu" && <p className="mt-3 rounded-xl border-2 border-black bg-pop-pink px-3 py-2 text-sm font-bold">{error}</p>}
      </div>
    </div>
  );
}
