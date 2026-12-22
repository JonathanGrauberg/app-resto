import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LogOut } from "lucide-react";
import { ChamuMark } from "@/components/chamu-mark";
import { getSession } from "@/lib/auth/session";
import { ADMIN_ROLES, hasRole, staffHome } from "@/lib/auth/permissions";
import { getEnabledModules } from "@/lib/modules";
import { cn } from "@/lib/format";
import { chamuFont, chamuPixel } from "../fonts";
import { logoutChamu } from "./actions";

export const metadata: Metadata = { title: { absolute: "Panel · Chamu" }, robots: { index: false } };

/** Panel de Chamu del local: una sola pantalla, con la marca de Chamu y nada de Yatay a la vista. */
export default async function ChamuPanelLayout({ children }: LayoutProps<"/chamu/panel">) {
  const session = await getSession();
  if (!session?.membership || !session.tenant) redirect("/chamu/entrar");
  if (!hasRole(session.membership, ADMIN_ROLES)) redirect(staffHome(session.membership.role));
  const modules = await getEnabledModules(session.tenant.id);
  if (!modules.has("MURO")) redirect("/admin");
  const alsoYatay = modules.size > 1;

  return (
    <div className={cn(chamuFont.className, "flex min-h-dvh flex-1 flex-col bg-black text-white")}>
      <header className="sticky top-0 z-30 border-b-[3px] border-black bg-black/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-3">
          <ChamuMark className="h-10 shrink-0" />
          <div className="mr-auto min-w-0">
            <p className={cn(chamuPixel.className, "text-[10px] leading-relaxed text-chamu")}>PANEL</p>
            <p className="truncate font-black">{session.tenant.name}</p>
          </div>
          {alsoYatay && (
            <Link href="/admin" className="rounded-lg border-2 border-white/30 px-3 py-1.5 text-sm font-bold hover:border-white">
              Ir a Yatay
            </Link>
          )}
          <form action={logoutChamu}>
            <button className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm font-bold text-white/70 hover:text-white" title="Salir">
              <LogOut className="size-4" aria-hidden /> <span className="hidden sm:inline">Salir</span>
            </button>
          </form>
        </div>
      </header>
      <div className="mx-auto w-full max-w-5xl flex-1 px-4 py-6">{children}</div>
      <footer className="mx-auto flex w-full max-w-5xl flex-wrap gap-x-5 gap-y-1 px-4 pb-8 text-xs text-white/50">
        <Link href="/cuenta" className="hover:text-white">
          Tu cuenta y contraseña
        </Link>
        <Link href="/admin/plan" className="hover:text-white">
          Tu plan
        </Link>
        <span className="ml-auto">{session.user.name}</span>
      </footer>
    </div>
  );
}
