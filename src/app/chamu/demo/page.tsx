import type { Metadata } from "next";
import Link from "next/link";
import { ChamuMark } from "@/components/chamu-mark";
import { CHAMU, salesWhatsApp } from "@/lib/brand";
import { cn } from "@/lib/format";
import { chamuFont, chamuPixel } from "../fonts";
import { DemoPinForm } from "./pin-form";

export const metadata: Metadata = { title: { absolute: "Ver la demo · Chamu" }, robots: { index: false } };

/** Entrada a la demo de Chamu con el código de 6 números que le pasamos a quien la pidió. */
export default function ChamuDemoPage() {
  const ask = salesWhatsApp(`Hola! Vi ${CHAMU.name} y quiero un código para ver la demo.`);
  return (
    <main className={cn(chamuFont.className, "relative flex min-h-dvh flex-1 flex-col items-center justify-center overflow-hidden bg-black px-5 py-10 text-white")}>
      <div aria-hidden className="pointer-events-none absolute inset-0 opacity-20 [background-image:radial-gradient(#fcee21_1px,transparent_1px)] [background-size:22px_22px]" />
      <div className="relative w-full max-w-sm">
        <Link href="/chamu" aria-label="Chamu" className="mx-auto mb-6 block w-fit">
          <ChamuMark className="chamu-pop h-28" />
        </Link>
        <h1 className={cn(chamuPixel.className, "mb-2 text-center text-sm leading-relaxed text-chamu")}>VER LA DEMO</h1>
        <p className="mb-6 text-center text-sm text-white/70">Poné el código que te pasamos y recorré el panel de un bar de prueba, con gente y chats inventados.</p>
        <DemoPinForm />
        <p className="mt-6 text-center text-xs text-white/50">
          ¿No tenés código?{" "}
          {ask ? (
            <a href={ask} target="_blank" rel="noopener noreferrer" className="font-bold text-chamu underline-offset-2 hover:underline">
              Pedilo por WhatsApp
            </a>
          ) : (
            "Escribinos y te lo pasamos."
          )}
        </p>
      </div>
    </main>
  );
}
