import type { ReactNode } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { HeartHandshake, MessageCircle, Monitor, PartyPopper, QrCode, ShieldCheck, Sparkles } from "lucide-react";
import { BrandMark } from "@/components/brand-mark";
import { ChamuMark } from "@/components/chamu-mark";
import { BRAND, CHAMU, salesWhatsApp } from "@/lib/brand";
import { cn } from "@/lib/format";
import { ChamuSplash } from "./chamu-splash";
import { chamuFont, chamuPixel } from "./fonts";

export const metadata: Metadata = {
  title: { absolute: `${CHAMU.name} · ${CHAMU.tagline}` },
  description: "Conocé gente, chateá, mandá brindis y sumate a los retos de la noche. Para bares, boliches y eventos.",
  openGraph: {
    title: `${CHAMU.name} · ${CHAMU.tagline}`,
    description: "Conocé gente, chateá, mandá brindis y sumate a los retos de la noche. Para bares, boliches y eventos.",
  },
};

const font = chamuFont;
const pixel = chamuPixel;

/** Borde negro grueso + sombra dura: la base del estilo pop. */
const pop = "border-[3px] border-black shadow-[6px_6px_0_#000]";
const btn = cn(pop, "inline-flex items-center justify-center rounded-xl px-6 py-3 font-extrabold transition-transform hover:-translate-y-0.5 active:translate-x-[3px] active:translate-y-[3px] active:shadow-[3px_3px_0_#000]");

const FEATURES = [
  { icon: Monitor, title: "Pantalla gigante", text: "Los mensajes y fotos de la gente en la pantalla del lugar, moderados y con filtro de palabras.", bg: "bg-chamu" },
  { icon: MessageCircle, title: "Chat de mesa", text: "Cada mesa tiene su chat: se entra desde el QR, sin bajar nada.", bg: "bg-pop-pink" },
  { icon: HeartHandshake, title: "Chamullos entre mesas", text: "Una mesa le manda un chamullo a otra. Si aceptan, chatean. Si no, nadie insiste.", bg: "bg-pop-teal" },
  { icon: PartyPopper, title: "Para eventos", text: "Casamientos, cumples y boliches: un QR o un tótem en la entrada y todos adentro.", bg: "bg-white" },
];

const STEPS = [
  { n: "01", icon: QrCode, title: "Escanean el QR", text: "El de la mesa o el del tótem. Se abre en el celular, sin apps ni registro." },
  { n: "02", icon: MessageCircle, title: "Chatean y chamullan", text: "Con su mesa, con otras mesas, y lo que quieran a la pantalla grande." },
  { n: "03", icon: ShieldCheck, title: "Ustedes moderan", text: "Filtro de palabras, +18 y un botón para sacar lo que no va. Siempre en control." },
];

const MARQUEE = ["CHAT DE MESA", "CHAMULLOS", "PANTALLA GIGANTE", "SIN BAJAR APPS", "+18 Y MODERADO", "BARES", "BOLICHES", "EVENTOS"];

const WALL = [
  { who: "Mesa 4", text: "¡Feliz cumple Sofi! 🎂", bg: "bg-pop-pink" },
  { who: "Mesa 12", text: "¿Quién pide la última ronda? 🍻", bg: "bg-chamu" },
  { who: "Barra", text: "Temazo, súbanle 🔊", bg: "bg-pop-teal" },
  { who: "Mesa 7", text: "Los de la 9 bailan mejor 💃", bg: "bg-white" },
];

/** Página propia de Chamu (la app social de Yatay): presentación animada y landing pop. */
export default function ChamuPage() {
  const demo = salesWhatsApp(`Hola! Vi ${CHAMU.name} y quiero ver una demo para mi local.`);
  return (
    <div className={cn(font.className, "flex flex-1 flex-col bg-pop-cream text-black")}>
      <ChamuSplash pixelFont={pixel.className} />

      <header className="sticky top-0 z-30 border-b-[3px] border-black bg-pop-cream">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3 sm:px-6">
          <span className="mr-auto inline-flex items-center gap-2 text-2xl font-black tracking-tight">
            <ChamuMark className="h-9" outline={false} /> CHAMU
          </span>
          <Link href="/chamu/entrar" className={cn(btn, "bg-chamu px-4 py-2 text-sm shadow-[4px_4px_0_#000]")}>
            Tengo un local
          </Link>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="border-b-[3px] border-black bg-pop-teal">
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-14 sm:px-6 lg:grid-cols-[1.15fr_1fr] lg:py-20">
            <div>
              <p className={cn(pixel.className, pop, "inline-block rounded-lg bg-black px-3 py-2 text-[10px] leading-relaxed text-chamu shadow-[4px_4px_0_#fff8de] sm:text-xs")}>
                {CHAMU.tagline.toUpperCase()}
              </p>
              <h1 className="mt-6 text-5xl leading-[0.98] font-black tracking-tight text-balance sm:text-6xl xl:text-7xl">
                Que la noche pase{" "}
                <span className="whitespace-nowrap">
                  <span className={cn(pop, "inline-block -rotate-1 rounded-xl bg-chamu px-3 leading-[1.1]")}>entre mesas</span>,
                </span>{" "}
                no solo en cada una.
              </h1>
              <p className="mt-6 max-w-xl text-lg font-medium text-black/80">
                La gente escanea un QR y se suma: conoce a otros, chatea, manda brindis, juega retos con premio y sale en la pantalla gigante. Para
                bares, boliches y eventos. Sin apps que bajar, +18 y moderado.
              </p>
              <div className="mt-8 flex flex-wrap gap-4">
                {demo ? (
                  <a href={demo} target="_blank" rel="noopener noreferrer" className={cn(btn, "bg-chamu")}>
                    Pedir una demo
                  </a>
                ) : (
                  <Link href="/chamu/entrar" className={cn(btn, "bg-chamu")}>
                    Tengo un local
                  </Link>
                )}
                <Link href="/chamu/demo" className={cn(btn, "bg-pop-cream")}>
                  Ver la demo
                </Link>
              </div>
            </div>
            <PhoneMock />
          </div>
        </section>

        {/* Cinta */}
        <div className="overflow-hidden border-b-[3px] border-black bg-black py-3 text-chamu" aria-hidden>
          <div className={cn(pixel.className, "flex w-max animate-marquee gap-8 text-xs whitespace-nowrap motion-reduce:animate-none sm:text-sm")}>
            {[...MARQUEE, ...MARQUEE].map((t, i) => (
              <span key={i} className="flex items-center gap-8">
                {t} <span className="text-pop-pink">★</span>
              </span>
            ))}
          </div>
        </div>

        {/* Qué trae */}
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <SectionTitle kicker="QUÉ TRAE">Todo pasa desde el celu de cada mesa</SectionTitle>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map(({ icon: Icon, title, text, bg }) => (
              <div key={title} className={cn(pop, bg, "rounded-2xl p-5")}>
                <span className="flex size-12 items-center justify-center rounded-xl border-[3px] border-black bg-white">
                  <Icon className="size-6" strokeWidth={2.5} aria-hidden />
                </span>
                <h3 className="mt-4 text-xl font-black">{title}</h3>
                <p className="mt-1 font-medium text-black/80">{text}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Pantalla gigante */}
        <section className="border-y-[3px] border-black bg-pop-pink">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[1fr_1.3fr]">
            <div>
              <SectionTitle kicker="PANTALLA GIGANTE">Lo que escriben, en la pantalla del lugar</SectionTitle>
              <p className="mt-4 max-w-md text-lg font-medium">
                Saludos, dedicatorias y fotos de la gente pasando en la tele o el proyector. Con filtro de palabras y moderación: lo que no va, no sale.
              </p>
            </div>
            <div className={cn(pop, "overflow-hidden rounded-2xl bg-pop-cream")}>
              <div className="flex items-center gap-2 border-b-[3px] border-black bg-white px-4 py-2.5">
                {[0, 1, 2].map((i) => (
                  <span key={i} className="size-3 rounded-full border-2 border-black bg-pop-cream" />
                ))}
                <span className={cn(pixel.className, "ml-auto text-[9px]")}>EN VIVO ●</span>
              </div>
              <div className="grid gap-3 p-4 sm:grid-cols-2">
                {WALL.map((m) => (
                  <div key={m.who + m.text} className={cn(m.bg, "rounded-xl border-[3px] border-black p-3 shadow-[3px_3px_0_#000]")}>
                    <p className={cn(pixel.className, "text-[9px]")}>{m.who.toUpperCase()}</p>
                    <p className="mt-2 text-lg leading-tight font-black">{m.text}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Cómo funciona */}
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <SectionTitle kicker="CÓMO FUNCIONA">Tres pasos, cero vueltas</SectionTitle>
          <ol className="mt-10 grid gap-6 md:grid-cols-3">
            {STEPS.map(({ n, icon: Icon, title, text }) => (
              <li key={n} className={cn(pop, "rounded-2xl bg-white p-6")}>
                <div className="flex items-center justify-between">
                  <span className={cn(pixel.className, "text-2xl text-pop-teal [text-shadow:3px_3px_0_#000]")}>{n}</span>
                  <Icon className="size-7" strokeWidth={2.5} aria-hidden />
                </div>
                <h3 className="mt-5 text-xl font-black">{title}</h3>
                <p className="mt-1 font-medium text-black/75">{text}</p>
              </li>
            ))}
          </ol>
          <div className="mt-10 flex flex-wrap gap-3">
            {["Bares", "Boliches", "Casamientos", "Cumples", "After office", "Eventos de empresa"].map((t, i) => (
              <span key={t} className={cn("rounded-full border-[3px] border-black px-4 py-1.5 font-extrabold", ["bg-chamu", "bg-pop-pink", "bg-pop-teal"][i % 3])}>
                {t}
              </span>
            ))}
          </div>
        </section>

        {/* Llamado final */}
        <section className="px-4 pb-20 sm:px-6">
          <div className={cn(pop, "mx-auto flex max-w-6xl flex-col items-start gap-6 rounded-3xl bg-chamu p-8 sm:p-12 md:flex-row md:items-center")}>
            <ChamuMark className="h-24 shrink-0" outline={false} />
            <div className="flex-1">
              <h2 className="text-3xl font-black sm:text-4xl">¿Lo sumamos a tu bar?</h2>
              <p className="mt-2 text-lg font-medium">Se suma a Yatay o se contrata solo. Para una noche, un evento o todo el año.</p>
              <p className={cn(pixel.className, "mt-4 flex items-center gap-2 text-[10px] leading-relaxed")}>
                <Sparkles className="size-4 shrink-0" aria-hidden /> PRÓXIMAMENTE: VOTACIONES Y ÁLBUM DEL EVENTO
              </p>
            </div>
            {demo ? (
              <a href={demo} target="_blank" rel="noopener noreferrer" className={cn(btn, "bg-black text-chamu shadow-[6px_6px_0_#fff8de]")}>
                Pedir una demo
              </a>
            ) : (
              <Link href="/chamu/entrar" className={cn(btn, "bg-black text-chamu shadow-[6px_6px_0_#fff8de]")}>
                Tengo un local
              </Link>
            )}
          </div>
        </section>
      </main>

      <footer className="border-t-[3px] border-black bg-black text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-6 text-sm text-white/70 sm:px-6">
          <ChamuMark className="h-8" />
          <span className="font-black text-white">CHAMU</span>
          <span className="sm:ml-auto">Una app de</span>
          <Link href="/" aria-label={BRAND.name}>
            <BrandMark className="h-7" fixed="dark" />
          </Link>
        </div>
      </footer>
    </div>
  );
}

function SectionTitle({ kicker, children }: { kicker: string; children: ReactNode }) {
  return (
    <div>
      <p className={cn(pixel.className, "text-[10px] tracking-wider sm:text-xs")}>{kicker}</p>
      <h2 className="mt-3 max-w-2xl text-4xl leading-[1.02] font-black tracking-tight text-balance sm:text-5xl">{children}</h2>
    </div>
  );
}

/** Celular de muestra con el chat de una mesa y un chamullo entrante. */
function PhoneMock() {
  return (
    <div className="relative mx-auto w-full max-w-[320px]">
      <div className={cn(pop, "rotate-2 overflow-hidden rounded-[2.2rem] bg-black p-2.5 shadow-[10px_10px_0_#000]")}>
        <div className="overflow-hidden rounded-[1.7rem] bg-pop-cream">
          <div className="flex items-center gap-2 border-b-[3px] border-black bg-chamu px-4 pt-6 pb-3">
            <ChamuMark className="h-7" outline={false} />
            <div className="leading-tight">
              <p className="font-black">Mesa 7</p>
              <p className="text-xs font-bold text-black/70">4 en la mesa</p>
            </div>
          </div>
          <div className="space-y-2.5 p-4 text-sm font-semibold">
            <p className="w-fit max-w-[80%] rounded-2xl rounded-bl-sm border-2 border-black bg-white px-3 py-2">¿Pedimos otra de papas? 🍟</p>
            <p className="ml-auto w-fit max-w-[80%] rounded-2xl rounded-br-sm border-2 border-black bg-pop-teal px-3 py-2">Dale, y una ronda 🍻</p>
            <div className="rounded-2xl border-[3px] border-black bg-pop-pink p-3 shadow-[3px_3px_0_#000]">
              <p className={cn(pixel.className, "text-[8px] leading-relaxed")}>NUEVO CHAMULLO</p>
              <p className="mt-1.5 font-black">La mesa 12 les manda un brindis 🥂</p>
              <div className="mt-2.5 flex gap-2">
                <span className="flex-1 rounded-lg border-2 border-black bg-chamu py-1.5 text-center text-xs font-black">Aceptar</span>
                <span className="flex-1 rounded-lg border-2 border-black bg-white py-1.5 text-center text-xs font-black">Ahora no</span>
              </div>
            </div>
            <p className="w-fit max-w-[80%] rounded-2xl rounded-bl-sm border-2 border-black bg-white px-3 py-2">jajaja aceptá 😂</p>
          </div>
        </div>
      </div>
      <span className={cn(pixel.className, pop, "absolute -top-4 -left-3 -rotate-6 rounded-lg bg-chamu px-2.5 py-2 text-[9px] shadow-[4px_4px_0_#000]")}>
        +18 ✓
      </span>
    </div>
  );
}
