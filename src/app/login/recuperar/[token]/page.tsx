import type { Metadata } from "next";
import Link from "next/link";
import { BrandMark } from "@/components/brand-mark";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { findValidReset } from "@/lib/auth/password-reset";
import { ResetForm } from "./reset-form";

export const metadata: Metadata = { title: "Contraseña nueva", robots: { index: false } };

/** Link del email: elegir la contraseña nueva (si el link sigue vigente). */
export default async function NuevaClavePage({ params }: PageProps<"/login/recuperar/[token]">) {
  const { token } = await params;
  const reset = await findValidReset(token);

  return (
    <main className="flex flex-1 items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm space-y-6">
        <div className="flex justify-center">
          <Link href="/" aria-label="Inicio">
            <BrandMark className="h-14" />
          </Link>
        </div>
        <Card className="p-5 sm:p-6">
          {reset ? (
            <ResetForm token={token} email={reset.user.email ?? ""} />
          ) : (
            <div className="space-y-3 text-center">
              <h1 className="text-xl font-semibold">Este link ya no sirve</h1>
              <p className="text-sm text-muted">Los links duran 1 hora y se usan una sola vez. Pedí uno nuevo.</p>
              <ButtonLink href="/login/recuperar" className="w-full">
                Pedir otro link
              </ButtonLink>
            </div>
          )}
        </Card>
      </div>
    </main>
  );
}
