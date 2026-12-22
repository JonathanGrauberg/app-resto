import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ChamuMark } from "@/components/chamu-mark";
import { getSession } from "@/lib/auth/session";
import { cn } from "@/lib/format";
import { chamuFont, chamuPixel } from "../fonts";
import { ChamuLoginForm } from "./login-form";

export const metadata: Metadata = { title: { absolute: "Entrar · Chamu" }, robots: { index: false } };

/** Login de Chamu para el local (dueño o encargado). Usa las mismas cuentas que Yatay. */
export default async function ChamuLoginPage() {
  const session = await getSession();
  if (session?.membership) redirect("/chamu/panel");

  return (
    <main className={cn(chamuFont.className, "relative flex min-h-dvh flex-1 flex-col items-center justify-center overflow-hidden bg-black px-5 py-10 text-white")}>
      {/* Cuadrícula de puntitos de fondo, como en la landing */}
      <div aria-hidden className="pointer-events-none absolute inset-0 opacity-20 [background-image:radial-gradient(#fcee21_1px,transparent_1px)] [background-size:22px_22px]" />
      <div className="relative w-full max-w-sm">
        <Link href="/chamu" aria-label="Chamu" className="mx-auto mb-6 block w-fit">
          <ChamuMark className="chamu-pop h-28" />
        </Link>
        <h1 className={cn(chamuPixel.className, "mb-2 text-center text-sm leading-relaxed text-chamu")}>PANEL DEL LOCAL</h1>
        <p className="mb-6 text-center text-sm text-white/70">Entrá para manejar el Chamu de tu bar: el QR, la pantalla y los reportes.</p>
        <ChamuLoginForm />
        <p className="mt-6 text-center text-xs text-white/50">
          ¿Usás Yatay? Es la misma cuenta.
          <br />
          ¿Tu local todavía no tiene Chamu?{" "}
          <Link href="/chamu" className="font-bold text-chamu underline-offset-2 hover:underline">
            Conocelo
          </Link>
        </p>
      </div>
    </main>
  );
}
