import type { Metadata } from "next";
import Link from "next/link";
import { KeyRound } from "lucide-react";
import { BrandMark } from "@/components/brand-mark";
import { Card } from "@/components/ui/card";
import { FormSuccess } from "@/components/ui/field";
import { BRAND } from "@/lib/brand";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Entrar" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { next, clave } = await searchParams;

  return (
    <main className="flex flex-1 items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm space-y-6">
        <div className="flex flex-col items-center text-center">
          <Link href="/" aria-label="Inicio">
            <BrandMark className="h-16" priority />
          </Link>
          <p className="mt-1 text-sm text-muted">{BRAND.tagline}</p>
        </div>
        {clave === "nueva" && <FormSuccess message="Listo, guardamos tu contraseña nueva. Entrá con ella." />}
        <Card className="p-5 sm:p-6">
          <LoginForm next={typeof next === "string" ? next : undefined} />
        </Card>
        <p className="text-center text-sm text-muted">
          ¿Tu local todavía no usa {BRAND.name}?{" "}
          <Link href="/registro" className="font-medium text-brand">
            Crealo gratis
          </Link>
        </p>
        <p className="text-center text-sm text-muted">
          ¿Sos mozo, cocina o bar?{" "}
          <Link href="/login/pin" className="inline-flex items-center gap-1 font-medium text-brand">
            <KeyRound className="size-4" aria-hidden /> Entrar con PIN
          </Link>
        </p>
      </div>
    </main>
  );
}
