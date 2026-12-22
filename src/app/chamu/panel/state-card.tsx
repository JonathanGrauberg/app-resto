"use client";

import { useState, useTransition } from "react";
import { chamuPixel } from "@/app/chamu/fonts";
import { cn } from "@/lib/format";
import { useFormAction } from "@/lib/use-form-action";
import { saveChamuSchedule, setChamuState } from "./actions";
import { Help, box, btn } from "./panel";

type State = "OPEN" | "PAUSED" | "CLOSED";

const LOOK: Record<State, { label: string; text: string; bg: string; dot: string }> = {
  OPEN: { label: "ABIERTO", text: "La gente puede entrar, chatear y escribir en la pantalla.", bg: "bg-[#7ed957]", dot: "bg-black animate-pulse" },
  PAUSED: { label: "EN PAUSA", text: "Nadie puede escribir ni entrar. Los perfiles y chats se guardan hasta que lo reanudes.", bg: "bg-chamu", dot: "bg-black" },
  CLOSED: { label: "CERRADO", text: "Nadie puede entrar. Lo de la noche ya se borró.", bg: "bg-pop-pink", dot: "bg-black/40" },
};

/** Abrir, pausar o cerrar Chamu (y el horario automático para no tener que acordarse). */
export function StateCard({
  state,
  scheduled,
  open,
  close,
  demo,
}: {
  state: State;
  /** Cerrado porque está fuera del horario (no a mano). */
  scheduled: boolean;
  open: string | null;
  close: string | null;
  demo?: boolean;
}) {
  const [pending, start] = useTransition();
  const [hours, setHours] = useState(!!(open && close));
  const [schedState, schedAction, schedPending] = useFormAction(saveChamuSchedule, undefined);
  const look = LOOK[state];
  const go = (s: State) => start(() => setChamuState(s));
  const field = "rounded-lg border-[3px] border-black bg-white px-2 py-1.5 font-bold text-black";

  return (
    <section className={cn(box, look.bg, "p-5 text-black")}>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
        <div className="mr-auto min-w-0">
          <p className={cn(chamuPixel.className, "flex items-center gap-2 text-sm leading-relaxed")}>
            <span className={cn("size-3 rounded-full", look.dot)} /> CHAMU {look.label}
          </p>
          <p className="mt-1 max-w-md text-sm font-semibold">
            {scheduled && open ? `Fuera de horario: abre solo a las ${open}. Lo de la noche ya se borró.` : look.text}
          </p>
        </div>
        {!scheduled && (
          <div className="flex flex-wrap gap-2">
            {state === "OPEN" && (
              <button disabled={pending} onClick={() => go("PAUSED")} className={cn(btn, "bg-white")}>
                ⏸ Pausar
              </button>
            )}
            {state === "PAUSED" && (
              <button disabled={pending} onClick={() => go("OPEN")} className={cn(btn, "bg-[#7ed957]")}>
                ▶ Reanudar
              </button>
            )}
            {state !== "CLOSED" && (
              <button
                disabled={pending}
                onClick={() => {
                  if (confirm("¿Cerrar Chamu por esta noche? Se borran todos los perfiles, chats y fotos, y nadie más puede entrar hasta que lo vuelvas a abrir."))
                    go("CLOSED");
                }}
                className={cn(btn, "bg-black text-white")}
              >
                ⏹ Cerrar la noche
              </button>
            )}
            {state === "CLOSED" && (
              <button disabled={pending} onClick={() => go("OPEN")} className={cn(btn, "bg-[#7ed957]")}>
                ▶ Abrir Chamu
              </button>
            )}
          </div>
        )}
      </div>

      <form onSubmit={schedAction} className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 border-t-[3px] border-dashed border-black/25 pt-4 text-sm font-bold">
        <label className="flex items-center gap-2">
          <input type="checkbox" name="on" value="1" checked={hours} onChange={(e) => setHours(e.target.checked)} className="size-5 accent-black" />
          Horario automático
        </label>
        <Help>
          Chamu abre y cierra solo todos los días. Al llegar la hora de cierre se borra todo lo de la noche y nadie puede seguir usándolo desde su casa.
        </Help>
        {hours && (
          <>
            <span>abre</span>
            <input type="time" name="open" defaultValue={open ?? "20:00"} required className={field} />
            <span>cierra</span>
            <input type="time" name="close" defaultValue={close ?? "02:00"} required className={field} />
          </>
        )}
        <button disabled={schedPending || demo} className={cn(btn, "bg-white px-3 py-1.5 text-sm")}>
          {schedPending ? "Guardando…" : "Guardar horario"}
        </button>
        {schedState?.error && <span className="rounded-lg bg-white px-2 py-1 text-pop-pink">{schedState.error}</span>}
        {schedState?.ok && <span className="rounded-lg bg-white px-2 py-1">✓ {schedState.ok}</span>}
      </form>
    </section>
  );
}
