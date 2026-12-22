import { redirect } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { BrandMark } from "@/components/brand-mark";
import { Card } from "@/components/ui/card";
import { requireUser } from "@/lib/auth/guards";
import { staffHome } from "@/lib/auth/permissions";
import { ChangePasswordForm } from "./change-password-form";

export const metadata: Metadata = { title: "Tu cuenta" };

/** Tu cuenta: datos y cambio de contraseña (para quien entra con email). */
export default async function CuentaPage() {
  const session = await requireUser();
  if (session.demo) redirect("/chamu/panel");
  const { user, membership } = session;
  const back = membership ? staffHome(membership.role) : user.isPlatformAdmin ? "/platform" : "/login";

  return (
    <main className="flex flex-1 items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm space-y-6">
        <div className="flex justify-center">
          <BrandMark className="h-14" />
        </div>
        <Card className="space-y-5 p-5 sm:p-6">
          <div>
            <h1 className="text-xl font-semibold">Tu cuenta</h1>
            <p className="mt-1 text-sm text-muted">
              {user.name}
              {user.email && (
                <>
                  {" · "}
                  {user.email}
                </>
              )}
            </p>
          </div>
          {user.passwordHash ? (
            <ChangePasswordForm email={user.email ?? ""} />
          ) : (
            <p className="rounded-xl bg-bg px-3 py-2.5 text-sm text-muted">
              Entrás con tu PIN, sin contraseña. Si necesitás cambiarlo, pedíselo al encargado: lo cambia desde Personal.
            </p>
          )}
        </Card>
        <p className="text-center text-sm">
          <Link href={back} className="inline-flex items-center gap-1 font-medium text-brand">
            <ArrowLeft className="size-4" aria-hidden /> Volver
          </Link>
        </p>
      </div>
    </main>
  );
}
