"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { ExternalLink, Flag, Monitor, QrCode, UserX, Users } from "lucide-react";
import { QrDialog } from "@/components/qr-dialog";
import { buttonClass } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/format";
import { banChamuProfile, dismissChamuReport, setChamuScreen } from "./actions";

type Report = { id: string; toId: string; toName: string; fromName: string; reason: string; context: string | null; at: string };

/**
 * "Chamu del local": un solo QR para todo el bar (sin mesas), la pantalla y lo que hay que mirar (reportes).
 * Todo viene prendido: el dueño solo apaga lo que no quiere.
 */
export function ChamuPanel({
  slug,
  venue,
  screen,
  screenPath,
  moderatePath,
  people,
  online,
  reports,
}: {
  slug: string;
  venue: string;
  screen: boolean;
  screenPath: string;
  moderatePath: string;
  people: number;
  online: number;
  reports: Report[];
}) {
  const [qr, setQr] = useState(false);
  const [pending, start] = useTransition();
  const path = `/chamu/${slug}`;

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center gap-3 border-b border-line bg-[#fcee21]/15 p-4">
        <div className="mr-auto">
          <h2 className="font-semibold">Chamu del local</h2>
          <p className="text-sm text-muted">Un solo QR para todo el bar. La gente entra, arma su perfil y chatea de a dos. Se borra todo a la mañana.</p>
        </div>
        <button onClick={() => setQr(true)} className={buttonClass("primary", "md")}>
          <QrCode className="size-4" aria-hidden /> QR para imprimir
        </button>
        <Link href={path} target="_blank" className={buttonClass("secondary", "md")}>
          <ExternalLink className="size-4" aria-hidden /> Ver como cliente
        </Link>
      </div>

      <div className="grid gap-px bg-line sm:grid-cols-2">
        <div className="flex items-center gap-3 bg-surface p-4">
          <Users className="size-5 text-muted" aria-hidden />
          <div>
            <p className="text-2xl font-black">{online}</p>
            <p className="text-sm text-muted">
              en Chamu ahora · {people} esta noche
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3 bg-surface p-4">
          <Monitor className="size-5 text-muted" aria-hidden />
          <div className="mr-auto">
            <p className="font-semibold">Pantalla gigante</p>
            <p className="text-sm text-muted">{screen ? "La gente puede escribir para la tele" : "Apagada: no aparece en la app"}</p>
          </div>
          <button
            role="switch"
            aria-checked={screen}
            aria-label="Pantalla gigante"
            disabled={pending}
            onClick={() => start(() => setChamuScreen(!screen))}
            className={cn("relative h-7 w-12 rounded-full transition-colors", screen ? "bg-ok" : "bg-line")}
          >
            <span className={cn("absolute top-1 size-5 rounded-full bg-white shadow transition-all", screen ? "left-6" : "left-1")} />
          </button>
          {screen && (
            <div className="flex w-full gap-2">
              <Link href={screenPath} target="_blank" className={buttonClass("secondary", "sm")}>
                Abrir en la tele
              </Link>
              <Link href={moderatePath} className={buttonClass("ghost", "sm")}>
                Moderar mensajes
              </Link>
            </div>
          )}
        </div>
      </div>

      {reports.length > 0 && (
        <div className="border-t border-line p-4">
          <p className="mb-3 flex items-center gap-2 font-semibold text-danger">
            <Flag className="size-4" aria-hidden /> Reportes para revisar ({reports.length})
          </p>
          <ul className="space-y-3">
            {reports.map((r) => (
              <li key={r.id} className="rounded-xl border border-line p-3">
                <p className="text-sm">
                  <b>{r.fromName}</b> reportó a <b>{r.toName}</b> · <span className="text-muted">{r.at}</span>
                </p>
                <p className="mt-1 text-sm">{r.reason}</p>
                {r.context && <pre className="mt-2 max-h-40 overflow-auto rounded-lg bg-bg p-2 font-sans text-xs whitespace-pre-wrap text-muted">{r.context}</pre>}
                <div className="mt-3 flex flex-wrap gap-2">
                  <button disabled={pending} onClick={() => start(() => banChamuProfile(r.toId))} className={buttonClass("danger", "sm")}>
                    <UserX className="size-4" aria-hidden /> Sacar a {r.toName} por esta noche
                  </button>
                  <button disabled={pending} onClick={() => start(() => dismissChamuReport(r.id))} className={buttonClass("ghost", "sm")}>
                    Descartar
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {qr && <QrDialog path={path} title="Chamu" venue={venue} caption="Escaneá y entrá al Chamu del bar (+18)" onClose={() => setQr(false)} />}
    </Card>
  );
}
