import type { Metadata } from "next";
import Link from "next/link";
import { BrandMark } from "@/components/brand-mark";
import { Card } from "@/components/ui/card";
import { ForgotForm } from "./forgot-form";

export const metadata: Metadata = { title: "Recuperar contraseña" };

/** "¿Te olvidaste la contraseña?": se pide un link por email. */
export default function RecuperarPage() {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm space-y-6">
        <div className="flex justify-center">
          <Link href="/" aria-label="Inicio">
            <BrandMark className="h-14" />
          </Link>
        </div>
        <Card className="p-5 sm:p-6">
          <ForgotForm />
        </Card>
        <p className="text-center text-sm">
          <Link href="/login" className="font-medium text-brand">
            Volver a entrar
          </Link>
        </p>
      </div>
    </main>
  );
}
