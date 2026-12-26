import type { Metadata } from "next";
import { ChamuMark } from "@/components/chamu-mark";
import { chamuTenant } from "@/lib/chamu/data";
import { cn } from "@/lib/format";
import { chamuLobbyChannel } from "@/lib/realtime/server";
import { chamuFont, chamuPixel } from "../fonts";
import { Live } from "./live";

export async function generateMetadata({ params }: LayoutProps<"/chamu/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const ctx = await chamuTenant(slug);
  const name = ctx?.tenant.name;
  const title = name ? `Chamu · ${name}` : "Chamu";
  const description = name
    ? `Entrá al Chamu de ${name}: conocé gente, chateá, mandá brindis y sumate a los retos de la noche.`
    : "Conocé gente, chateá, mandá brindis y sumate a los retos de la noche.";
  return { title: { absolute: title }, description, openGraph: { title, description, images: [{ url: "/chamu/opengraph-image.png", width: 1200, height: 630, alt: "Chamu" }] }, robots: { index: false }, manifest: `/chamu/${slug}/app.webmanifest`, appleWebApp: { capable: true, title: name ?? "Chamu", statusBarStyle: "black-translucent" } };
}

/** Chamu de un local: app aparte, fondo negro y estilo pop. Si el local lo pausó o lo cerró, se muestra eso en vez de la app. */
export default async function ChamuVenueLayout({ children, params }: LayoutProps<"/chamu/[slug]">) {
  const { slug } = await params;
  const ctx = await chamuTenant(slug);
  const state = ctx?.status.state ?? "OPEN";
  return (
    <div className={cn(chamuFont.className, "flex min-h-dvh flex-1 flex-col bg-black text-white")}>
      {ctx && state !== "OPEN" ? (
        <main className="relative flex flex-1 flex-col items-center justify-center overflow-hidden px-6 text-center">
          <Live scope="chamu" slug={slug} channel={chamuLobbyChannel(ctx.tenant.id)} fallbackMs={30_000} />
          <div aria-hidden className="pointer-events-none absolute inset-0 opacity-20 [background-image:radial-gradient(#fcee21_1px,transparent_1px)] [background-size:22px_22px]" />
          <ChamuMark className="chamu-pop relative h-28" />
          <p className={cn(chamuPixel.className, "relative mt-8 text-sm leading-relaxed text-chamu")}>{state === "PAUSED" ? "EN PAUSA" : "CHAMU CERRÓ"}</p>
          <h1 className="relative mt-3 text-3xl font-black text-balance">
            {state === "PAUSED" ? "Volvemos en un ratito" : "¡Gracias por venir!"}
          </h1>
          <p className="relative mt-3 max-w-xs text-white/70">
            {state === "PAUSED"
              ? `${ctx.tenant.name} pausó Chamu. Tus chats siguen acá: se abre solo cuando vuelva.`
              : ctx.status.open
                ? `Chamu de ${ctx.tenant.name} abre de nuevo a las ${ctx.status.open}. Lo de esta noche ya se borró.`
                : `Chamu de ${ctx.tenant.name} cerró por hoy y lo de esta noche ya se borró. ¡Nos vemos la próxima!`}
          </p>
        </main>
      ) : (
        children
      )}
    </div>
  );
}
