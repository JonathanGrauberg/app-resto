"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { HeartHandshake, KeyRound, MapPin, MessageCircle, Monitor, ShieldCheck } from "lucide-react";
import { ChamuMark } from "@/components/chamu-mark";
import { cn } from "@/lib/format";
import { joinChamu } from "./actions";
import { ProfileFields, type ProfileDraft } from "./profile-fields";
import { pixel, pop, popBtn } from "./ui";

const RULES = [
  "Nadie te puede escribir si no aceptás su invitación.",
  "Nada de insultos, acoso ni contenido sexual.",
  "No se pasan teléfonos ni redes por el chat.",
  "Podés bloquear y reportar con un toque. El local puede sacar a quien no respete.",
  "Tu perfil y tus chats se borran al terminar la noche. Lo que mandás a la pantalla el local lo guarda 7 días.",
];

/** Bienvenida (foto del local casi negra + el cubo) y después el perfil para entrar. */
/** Ubicación del celular para "Solo gente en el local" (no se guarda: se usa solo para entrar). */
function getPosition(): Promise<{ lat: number; lng: number; acc: number } | null> {
  return new Promise((resolve) => {
    if (!("geolocation" in navigator)) return resolve(null);
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy }),
      () => resolve(null),
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 60_000 },
    );
  });
}

export function Welcome({
  slug,
  venue,
  cover,
  screen,
  geo = false,
  presetCode = "",
}: {
  slug: string;
  venue: string;
  cover: string | null;
  screen: boolean;
  /** "Solo gente en el local": se pide la ubicación o el código de la tele. */
  geo?: boolean;
  /** Código que viene en el QR de la tele. */
  presetCode?: string;
}) {
  const router = useRouter();
  const [step, setStep] = useState<"intro" | "perfil">("intro");
  const [draft, setDraft] = useState<ProfileDraft>({ name: "", bio: "", photo: null, avatar: 0 });
  const [adult, setAdult] = useState(false);
  const [rules, setRules] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [code, setCode] = useState(presetCode.replace(/\D/g, "").slice(0, 4));
  const [needCode, setNeedCode] = useState(false);
  const [locating, setLocating] = useState(false);

  const points = [
    { icon: HeartHandshake, text: "Mirá quién está en el bar, dale like o mandale un brindis 🥂" },
    { icon: MessageCircle, text: "Si acepta, chatean de a dos" },
    ...(screen ? [{ icon: Monitor, text: "Escribí para la pantalla gigante" }] : []),
  ];

  return (
    <main className="relative flex flex-1 flex-col overflow-hidden">
      {/* Fondo: la foto del local, casi negra. */}
      {cover && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={cover} alt="" aria-hidden className="pointer-events-none absolute inset-0 size-full object-cover opacity-25 blur-[2px]" />
      )}
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/70 via-black/80 to-black" />

      <div className="relative mx-auto flex w-full max-w-md flex-1 flex-col px-5 py-8">
        {step === "intro" ? (
          <div className="flex flex-1 flex-col items-center justify-center text-center">
            <ChamuMark className="h-32 w-auto animate-[chamu-pop_0.9s_cubic-bezier(0.2,0.8,0.3,1.3)_both] sm:h-40" />
            <p className={cn(pixel, "mt-8 text-[10px] leading-relaxed text-chamu")}>BIENVENIDO A CHAMU EN</p>
            <h1 className="mt-2 text-4xl font-black tracking-tight text-balance">{venue}</h1>
            <ul className="mt-8 w-full space-y-3 text-left">
              {points.map(({ icon: Icon, text }, i) => (
                <li
                  key={text}
                  style={{ animationDelay: `${0.35 + i * 0.12}s` }}
                  className="flex animate-fade-up items-center gap-3 rounded-2xl border-2 border-white/15 bg-white/5 px-4 py-3 text-sm font-semibold"
                >
                  <Icon className="size-5 shrink-0 text-chamu" aria-hidden /> {text}
                </li>
              ))}
            </ul>
            <button onClick={() => setStep("perfil")} className={cn(popBtn, "mt-8 w-full bg-chamu py-4 text-lg shadow-[5px_5px_0_#fff]")}>
              Entrar
            </button>
            <p className="mt-4 text-xs text-white/50">Solo +18 · Sin bajar nada · Se borra al terminar la noche</p>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setError(null);
              start(async () => {
                let position: Awaited<ReturnType<typeof getPosition>> = null;
                if (geo && code.length !== 4) {
                  setLocating(true);
                  position = await getPosition();
                  setLocating(false);
                  if (!position) {
                    setNeedCode(true);
                    return setError("No pudimos ver tu ubicación. Poné el código que sale en la tele o pedilo en la barra.");
                  }
                }
                const res = await joinChamu(slug, { ...draft, adult, rules, geo: position, code: code || undefined });
                if (res.error) {
                  if (res.needCode) setNeedCode(true);
                  return setError(res.error);
                }
                router.refresh();
              });
            }}
            className="space-y-5"
          >
            <div className="flex items-center gap-3">
              <ChamuMark className="h-10" />
              <p className={cn(pixel, "text-[10px] leading-relaxed text-chamu")}>ARMÁ TU PERFIL DE LA NOCHE</p>
            </div>

            <ProfileFields value={draft} onChange={setDraft} />

            <div className={cn(pop, "rounded-2xl bg-pop-cream p-4 text-black shadow-[4px_4px_0_#2ec4b6]")}>
              <p className="mb-2 flex items-center gap-2 text-sm font-black">
                <ShieldCheck className="size-4" aria-hidden /> Reglas de Chamu
              </p>
              <ul className="list-disc space-y-1 pl-5 text-sm font-medium">
                {RULES.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            </div>

            <label className="flex items-start gap-3 text-sm font-semibold">
              <input type="checkbox" checked={adult} onChange={(e) => setAdult(e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-[#fcee21]" />
              Soy mayor de 18 años.
            </label>
            <label className="flex items-start gap-3 text-sm font-semibold">
              <input type="checkbox" checked={rules} onChange={(e) => setRules(e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-[#fcee21]" />
              Acepto las reglas.
            </label>

            {geo && (needCode || code) ? (
              <label className="block">
                <span className="mb-1.5 flex items-center gap-2 text-sm font-black">
                  <KeyRound className="size-4 text-chamu" aria-hidden /> Código de la tele
                </span>
                <input
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 4))}
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder="0000"
                  aria-label="Código de la tele"
                  className={cn(pixel, "w-full rounded-xl border-[3px] border-black bg-white px-4 py-3 text-center text-xl tracking-[0.5em] text-black outline-none focus:shadow-[3px_3px_0_#fcee21]")}
                />
                <span className="mt-1.5 block text-xs text-white/60">Sale en la tele del bar, abajo del QR. También te lo pasan en la barra.</span>
              </label>
            ) : geo ? (
              <p className="flex items-start gap-2 text-xs text-white/60">
                <MapPin className="mt-0.5 size-4 shrink-0 text-chamu" aria-hidden />
                Al entrar te pedimos la ubicación, solo para chequear que estás en {venue}. No la guardamos.
              </p>
            ) : null}

            {error && <p className="rounded-xl border-2 border-black bg-pop-pink px-3 py-2 text-sm font-bold text-black">{error}</p>}
            <div className="flex gap-3">
              <button type="button" onClick={() => setStep("intro")} className="rounded-xl px-4 font-bold text-white/70">
                Atrás
              </button>
              <button
                type="submit"
                disabled={pending || !adult || !rules || draft.name.trim().length < 2}
                className={cn(popBtn, "flex-1 bg-chamu py-4 text-lg shadow-[5px_5px_0_#fff]")}
              >
                {locating ? "Buscando tu ubicación…" : pending ? "Entrando…" : "¡Vamos!"}
              </button>
            </div>
          </form>
        )}
      </div>
    </main>
  );
}
