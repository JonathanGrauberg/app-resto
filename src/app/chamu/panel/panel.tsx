"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition, type ReactNode } from "react";
import { Ban, Check, CircleHelp, ExternalLink, EyeOff, Flag, History, MapPin, MessageCircle, Monitor, QrCode, RotateCcw, UserX, Users } from "lucide-react";
import { QrDialog } from "@/components/qr-dialog";
import { ImageUpload } from "@/components/image-upload";
import { cn } from "@/lib/format";
import { useFormAction } from "@/lib/use-form-action";
import { banChamuProfile, blockWallAuthor, dismissChamuReport, saveBlockedWords, setChamuScreen, setWallMessage, setWallModeration } from "@/app/admin/muro/actions";
import { chamuPixel } from "../fonts";
import { saveChamuLocation, saveChamuVenue, setChamuGeo } from "./actions";

const pixel = chamuPixel.className;
export const box = "rounded-2xl border-[3px] border-black shadow-[6px_6px_0_#000]";
export const btn =
  "inline-flex items-center justify-center gap-2 rounded-xl border-[3px] border-black px-4 py-2.5 font-extrabold text-black shadow-[4px_4px_0_#000] transition-transform active:translate-x-[3px] active:translate-y-[3px] active:shadow-[1px_1px_0_#000] disabled:opacity-50";

/** Se actualiza solo cada 20 s (gente conectada, reportes y mensajes nuevos). */
export function AutoRefresh() {
  const router = useRouter();
  useEffect(() => {
    const id = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, 20_000);
    return () => clearInterval(id);
  }, [router]);
  return null;
}

/** Ayuda corta: un "?" que despliega una explicación (anda con el dedo, no solo con el mouse). */
export function Help({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <span className="relative inline-block align-middle">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-label="Ayuda" aria-expanded={open} className="text-current opacity-60 hover:opacity-100">
        <CircleHelp className="size-4" aria-hidden />
      </button>
      {open && (
        <span
          role="note"
          className="fixed inset-x-4 bottom-6 z-50 rounded-xl sm:absolute sm:inset-x-auto sm:top-6 sm:bottom-auto sm:left-1/2 sm:w-64 sm:-translate-x-1/2 border-[3px] border-black bg-white p-3 text-left text-xs font-semibold text-black normal-case shadow-[4px_4px_0_#000]"
        >
          {children}
        </span>
      )}
    </span>
  );
}

export function Title({ children, help }: { children: ReactNode; help?: ReactNode }) {
  return (
    <h2 className="mb-3 flex items-center gap-2">
      <span className={cn(pixel, "flex items-center gap-2 text-[11px] leading-relaxed")}>{children}</span>
      {help && <Help>{help}</Help>}
    </h2>
  );
}

/** Arriba de todo: cuánta gente hay esta noche + el QR. */
export function NightCard({
  slug,
  venue,
  online,
  people,
  chats,
  reports,
}: {
  slug: string;
  venue: string;
  online: number;
  people: number;
  chats: number;
  reports: number;
}) {
  const [qr, setQr] = useState(false);
  const path = `/chamu/${slug}`;
  const stats = [
    { icon: Users, n: online, label: "en el Chamu ahora", tip: "Personas que usaron Chamu en los últimos 45 minutos." },
    { icon: Users, n: people, label: "pasaron esta noche", tip: "Perfiles creados en las últimas 12 horas. A las 12 horas se borran solos." },
    { icon: MessageCircle, n: chats, label: "chats abiertos", tip: "Conversaciones de a dos. Solo empiezan si la otra persona acepta la invitación." },
    { icon: Flag, n: reports, label: "reportes", tip: "Alguien reportó a otra persona. Revisalos acá abajo." },
  ];

  return (
    <section className={cn(box, "overflow-hidden bg-chamu text-black")}>
      <div className="flex flex-wrap items-end gap-4 p-5">
        <div className="mr-auto">
          <p className={cn(pixel, "text-[11px] leading-relaxed")}>CHAMU ESTA NOCHE</p>
          <p className="mt-1 max-w-md text-sm font-semibold">
            Un solo QR para todo el local. La gente lo escanea, arma su perfil y chatea de a dos. Todo se borra solo a la mañana.
          </p>
        </div>
        <button onClick={() => setQr(true)} className={cn(btn, "bg-white text-base")}>
          <QrCode className="size-5" aria-hidden /> QR para imprimir
        </button>
        <Link href={path} target="_blank" className={cn(btn, "bg-pop-teal text-base")}>
          <ExternalLink className="size-5" aria-hidden /> Ver como cliente
        </Link>
      </div>
      <div className="grid grid-cols-2 border-t-[3px] border-black sm:grid-cols-4">
        {stats.map((s, i) => (
          <div key={s.label} className={cn("bg-black/5 p-4", i % 2 === 1 && "border-l-[3px] border-black", i >= 2 && "border-t-[3px] sm:border-t-0 border-black", i === 2 && "sm:border-l-[3px]")}>
            <p className={cn("text-3xl font-black", s.label === "reportes" && s.n > 0 && "text-[#d6005c]")}>{s.n}</p>
            <p className="flex items-center gap-1 text-xs font-bold">
              {s.label} <Help>{s.tip}</Help>
            </p>
          </div>
        ))}
      </div>
      {qr && <QrDialog path={path} title="Chamu" venue={venue} caption="Escaneá y entrá al Chamu del bar (+18)" onClose={() => setQr(false)} />}
    </section>
  );
}

type Report = { id: string; toId: string; toName: string; fromName: string; reason: string; context: string | null; at: string };

export function ReportsCard({ reports }: { reports: Report[] }) {
  const [pending, start] = useTransition();
  return (
    <section className={cn(box, "bg-white p-5 text-black")}>
      <Title help="Cuando alguien reporta a otra persona, aparece acá con los últimos mensajes entre los dos. Quien reportó ya no ve más a esa persona.">
        <Flag className="size-4" aria-hidden /> REPORTES
      </Title>
      {reports.length === 0 ? (
        <p className="text-sm font-semibold text-black/60">Todo tranquilo: no hay nada para revisar. 👌</p>
      ) : (
        <ul className="space-y-3">
          {reports.map((r) => (
            <li key={r.id} className="rounded-xl border-[3px] border-black bg-pop-cream p-3">
              <p className="text-sm">
                <b>{r.fromName}</b> reportó a <b>{r.toName}</b> · <span className="text-black/60">{r.at}</span>
              </p>
              <p className="mt-1 text-sm font-bold">{r.reason}</p>
              {r.context && (
                <pre className="mt-2 max-h-40 overflow-auto rounded-lg border-2 border-black/20 bg-white p-2 font-sans text-xs whitespace-pre-wrap">{r.context}</pre>
              )}
              <div className="mt-3 flex flex-wrap gap-2">
                <button disabled={pending} onClick={() => start(() => banChamuProfile(r.toId))} className={cn(btn, "bg-pop-pink py-2 text-sm")}>
                  <UserX className="size-4" aria-hidden /> Sacar a {r.toName} por esta noche
                </button>
                <button disabled={pending} onClick={() => start(() => dismissChamuReport(r.id))} className="px-3 py-2 text-sm font-bold text-black/60 hover:text-black">
                  Descartar
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

type ScreenMessage = { id: string; name: string; text: string; status: string; at: string };

/** Pantalla gigante: prender/apagar, abrirla en la tele, y los mensajes (aprobar, ocultar, bloquear). */
export function ScreenCard({
  on,
  wallId,
  approve,
  screenPath,
  messages,
}: {
  on: boolean;
  wallId: string;
  approve: boolean;
  screenPath: string;
  messages: ScreenMessage[];
}) {
  const [pending, start] = useTransition();
  const waiting = messages.filter((m) => m.status === "PENDING");
  const rest = messages.filter((m) => m.status !== "PENDING");

  return (
    <section className={cn(box, "bg-pop-pink p-5 text-black")}>
      <div className="flex items-start gap-3">
        <Monitor className="mt-0.5 size-6 shrink-0" aria-hidden />
        <div className="mr-auto">
          <Title help="La gente escribe desde Chamu y los mensajes salen en la tele o el proyector del local. Abrí el link en la compu conectada a la tele y ponelo en pantalla completa.">
            PANTALLA GIGANTE
          </Title>
          <p className="-mt-2 text-sm font-semibold">{on ? "Prendida: la gente puede escribir para la tele." : "Apagada: no aparece en Chamu."}</p>
        </div>
        <button
          role="switch"
          aria-checked={on}
          aria-label="Pantalla gigante"
          disabled={pending}
          onClick={() => start(() => setChamuScreen(!on))}
          className={cn("relative h-8 w-14 shrink-0 rounded-full border-[3px] border-black transition-colors", on ? "bg-chamu" : "bg-white")}
        >
          <span className={cn("absolute top-0.5 size-5 rounded-full border-2 border-black bg-black transition-all", on ? "left-7" : "left-0.5")} />
        </button>
      </div>

      {on && (
        <>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href={screenPath} target="_blank" className={cn(btn, "bg-white py-2 text-sm")}>
              <ExternalLink className="size-4" aria-hidden /> Abrir en la tele
            </Link>
            <Link href="/chamu/panel/historial" className="ml-auto inline-flex items-center gap-1.5 self-center rounded-lg px-2 py-1 text-sm font-bold text-black/70 hover:bg-black/5 hover:text-black">
              <History className="size-4" aria-hidden /> Historial
            </Link>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2">
            {(
              [
                [false, "Salen directo", "Con el filtro de palabras"],
                [true, "Las apruebo yo", "Nada sale sin tu ok"],
              ] as const
            ).map(([mode, label, hint]) => (
              <button
                key={label}
                disabled={pending}
                onClick={() => start(() => setWallModeration(wallId, mode ? "APPROVE" : "AUTO"))}
                aria-pressed={approve === mode}
                className={cn(
                  "rounded-xl border-[3px] border-black p-3 text-left transition-colors",
                  approve === mode ? "bg-black text-chamu" : "bg-white/60 hover:bg-white",
                )}
              >
                <span className="block text-sm font-black">{label}</span>
                <span className="block text-xs font-semibold opacity-80">{hint}</span>
              </button>
            ))}
          </div>

          <div className="mt-4 space-y-2">
            {waiting.length > 0 && <p className="text-sm font-black">Esperan tu ok ({waiting.length})</p>}
            {waiting.map((m) => (
              <MessageRow key={m.id} m={m} />
            ))}
            {rest.length > 0 && <p className="pt-2 text-sm font-black">Últimos mensajes</p>}
            {rest.slice(0, 12).map((m) => (
              <MessageRow key={m.id} m={m} />
            ))}
            {messages.length === 0 && <p className="text-sm font-semibold text-black/70">Esta noche todavía nadie escribió para la pantalla.</p>}
          </div>
        </>
      )}
    </section>
  );
}

function MessageRow({ m }: { m: ScreenMessage }) {
  const [pending, start] = useTransition();
  const hidden = m.status === "HIDDEN";
  return (
    <div className="flex items-start gap-2 rounded-xl border-[3px] border-black bg-white p-2.5">
      <div className={cn("min-w-0 flex-1", hidden && "opacity-50")}>
        <p className="text-xs text-black/60">
          <b className="text-black">{m.name}</b> · {m.at}
          {hidden && " · oculto"}
        </p>
        <p className={cn("text-sm font-semibold break-words", hidden && "line-through")}>{m.text}</p>
      </div>
      {m.status === "PENDING" && (
        <button disabled={pending} onClick={() => start(() => setWallMessage(m.id, "VISIBLE"))} className={cn(btn, "bg-chamu px-2.5 py-1.5 text-xs shadow-[2px_2px_0_#000]")}>
          <Check className="size-4" aria-hidden /> Mostrar
        </button>
      )}
      {hidden ? (
        <button disabled={pending} onClick={() => start(() => setWallMessage(m.id, "VISIBLE"))} title="Volver a mostrar" aria-label="Volver a mostrar" className="p-1.5 hover:bg-black/5">
          <RotateCcw className="size-4" aria-hidden />
        </button>
      ) : (
        <button disabled={pending} onClick={() => start(() => setWallMessage(m.id, "HIDDEN"))} title="Sacar de la pantalla" aria-label="Sacar de la pantalla" className="p-1.5 hover:bg-black/5">
          <EyeOff className="size-4" aria-hidden />
        </button>
      )}
      <button
        disabled={pending}
        onClick={() => start(() => blockWallAuthor(m.id))}
        title={`Bloquear a ${m.name} y ocultar todos sus mensajes`}
        aria-label={`Bloquear a ${m.name}`}
        className="p-1.5 text-[#d6005c] hover:bg-black/5"
      >
        <Ban className="size-4" aria-hidden />
      </button>
    </div>
  );
}

/** Lo poco que se configura: nombre, foto de la bienvenida y palabras prohibidas. */
type Geo = { on: boolean; saved: boolean; code: string };

/** "Solo gente en el local": ubicación del celular al entrar, o el código de la tele como plan B. */
function GeoSection({ geo, demo }: { geo: Geo; demo?: boolean }) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok?: string; error?: string } | null>(null);
  const [locating, setLocating] = useState(false);

  const saveHere = () => {
    setMsg(null);
    if (!("geolocation" in navigator)) return setMsg({ error: "Este navegador no deja usar la ubicación." });
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setLocating(false);
        start(async () => setMsg(await saveChamuLocation(p.coords.latitude, p.coords.longitude)));
      },
      () => {
        setLocating(false);
        setMsg({ error: "No pudimos ver la ubicación. Fijate que el celular tenga el GPS prendido y le des permiso." });
      },
      { enableHighAccuracy: true, timeout: 15_000, maximumAge: 0 },
    );
  };

  return (
    <div className="mb-6 space-y-3 border-b-[3px] border-dashed border-black/20 pb-5">
      <div className="flex items-start gap-3">
        <MapPin className="mt-0.5 size-5 shrink-0" aria-hidden />
        <div className="mr-auto">
          <p className="flex items-center gap-1.5 text-sm font-black">
            Solo gente en el local
            <Help>
              Para entrar a Chamu, el celular tiene que estar cerca del local (se pide la ubicación una sola vez, al entrar, y no se guarda). Si alguien no
              da el permiso o el GPS falla, entra con el código de la tele, que cambia cada 10 minutos. Así nadie se suma desde su casa con un QR pasado por
              WhatsApp.
            </Help>
          </p>
          <p className="text-xs font-semibold text-black/60">
            {geo.on ? "Prendido: para entrar hay que estar en el local o tener el código." : "Apagado: entra cualquiera que tenga el QR."}
          </p>
        </div>
        <button
          role="switch"
          aria-checked={geo.on}
          aria-label="Solo gente en el local"
          disabled={pending || demo || (!geo.on && !geo.saved)}
          title={!geo.saved ? "Primero guardá la ubicación del local" : undefined}
          onClick={() => start(async () => setMsg(await setChamuGeo(!geo.on)))}
          className={cn("relative h-8 w-14 shrink-0 rounded-full border-[3px] border-black transition-colors disabled:opacity-40", geo.on ? "bg-chamu" : "bg-white")}
        >
          <span className={cn("absolute top-0.5 size-5 rounded-full border-2 border-black bg-black transition-all", geo.on ? "left-7" : "left-0.5")} />
        </button>
      </div>

      <button type="button" onClick={saveHere} disabled={pending || locating || demo} className={cn(btn, "w-full bg-white py-2 text-sm")}>
        <MapPin className="size-4" aria-hidden />
        {locating ? "Buscando la ubicación…" : geo.saved ? "Estoy en el local: actualizar ubicación" : "Estoy en el local: guardar ubicación"}
      </button>
      {!geo.saved && <p className="text-xs font-semibold text-black/60">Tocalo parado en el local, con el celular. Se hace una sola vez.</p>}

      {geo.on && (
        <div className="flex items-center gap-3 rounded-xl border-[3px] border-black bg-chamu p-3">
          <div className="mr-auto">
            <p className="text-sm font-black">Código para entrar</p>
            <p className="text-xs font-semibold text-black/70">Sale en la tele. Cambia cada 10 minutos.</p>
          </div>
          <p className={cn(pixel, "text-2xl tracking-[0.2em]")}>{geo.code}</p>
        </div>
      )}
      {msg?.error && <p className="rounded-lg bg-pop-pink px-3 py-2 text-sm font-bold">{msg.error}</p>}
      {msg?.ok && <p className="rounded-lg bg-chamu px-3 py-2 text-sm font-bold">✓ {msg.ok}</p>}
    </div>
  );
}

export function SettingsCard({
  name,
  slug,
  cover,
  words,
  demo,
  geo,
}: {
  name: string;
  slug: string;
  cover: string | null;
  words: string[];
  demo?: boolean;
  geo: Geo;
}) {
  const [venueState, venueAction, venuePending] = useFormAction(saveChamuVenue, undefined);
  const [wordsState, wordsAction, wordsPending] = useFormAction(saveBlockedWords, undefined);
  const field = "w-full rounded-xl border-[3px] border-black bg-white px-3 py-2.5 font-semibold text-black outline-none focus:shadow-[3px_3px_0_#ff6fb1]";

  return (
    <section className={cn(box, "bg-pop-cream p-5 text-black")}>
      <Title help="Esto es todo lo que hay para configurar. Lo demás ya viene listo.">TU LOCAL EN CHAMU</Title>
      {demo && <p className="mb-4 rounded-lg bg-black px-3 py-2 text-sm font-bold text-chamu">En la demo esto se ve, pero no se guarda.</p>}
      <GeoSection geo={geo} demo={demo} />

      <form onSubmit={venueAction} className="space-y-4">
        <label className="block">
          <span className="mb-1 block text-sm font-black">Nombre que ve la gente</span>
          <input name="name" defaultValue={name} required maxLength={60} className={field} />
        </label>
        <div>
          <p className="mb-1 flex items-center gap-1.5 text-sm font-black">
            Foto de fondo de la bienvenida
            <Help>Una foto del local (la barra, la pista, la fachada). En la bienvenida se ve muy oscura, detrás del cubo de Chamu.</Help>
          </p>
          {demo ? (
            <div className="grid aspect-[16/9] w-full place-items-center rounded-xl border-[3px] border-dashed border-black/30 text-sm font-bold text-black/50">
              Foto del local
            </div>
          ) : (
            <ImageUpload name="coverKey" kind="cover" initialUrl={cover} seed={slug + "cover"} label="Foto de fondo" className="aspect-[16/9] w-full rounded-xl border-[3px] border-black" />
          )}
        </div>
        {venueState?.error && <p className="rounded-lg bg-pop-pink px-3 py-2 text-sm font-bold">{venueState.error}</p>}
        {venueState?.ok && <p className="rounded-lg bg-chamu px-3 py-2 text-sm font-bold">✓ {venueState.ok}</p>}
        <button disabled={venuePending || demo} className={cn(btn, "w-full bg-chamu")}>
          {venuePending ? "Guardando…" : "Guardar"}
        </button>
      </form>

      <form onSubmit={wordsAction} className="mt-6 space-y-2 border-t-[3px] border-dashed border-black/20 pt-5">
        <p className="flex items-center gap-1.5 text-sm font-black">
          Palabras prohibidas
          <Help>
            Ya vienen bloqueados los insultos comunes, los teléfonos y los usuarios de redes. Acá sumás las tuyas: por ejemplo, el nombre de la competencia o
            del personal.
          </Help>
        </p>
        <textarea name="words" rows={3} defaultValue={words.join(", ")} placeholder="Separalas con coma" className={field} />
        {wordsState?.error && <p className="rounded-lg bg-pop-pink px-3 py-2 text-sm font-bold">{wordsState.error}</p>}
        {wordsState?.ok && <p className="rounded-lg bg-chamu px-3 py-2 text-sm font-bold">✓ {wordsState.ok}</p>}
        <button disabled={wordsPending || demo} className={cn(btn, "w-full bg-white")}>
          {wordsPending ? "Guardando…" : "Guardar palabras"}
        </button>
      </form>
    </section>
  );
}
