import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/format";
import { chamuPixel } from "../fonts";

/** Colores de los cubos de perfil (mismo orden que AVATAR_COLORS en lib/chamu/data). */
export const AVATARS = ["#fcee21", "#2ec4b6", "#ff5fa2", "#ff8a3d", "#8b5cf6"] as const;

/** Borde negro grueso + sombra dura: la base del estilo pop. */
export const pop = "border-[3px] border-black shadow-[5px_5px_0_#000]";
export const popBtn = cn(
  pop,
  "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 font-extrabold text-black transition-transform active:translate-x-[3px] active:translate-y-[3px] active:shadow-[2px_2px_0_#000] disabled:opacity-50",
);
export const pixel = chamuPixel.className;

/** Foto de perfil, o un cubo de color con la inicial. */
export function Avatar({ photo, avatar, name, size = 56, className }: { photo: string | null; avatar: number; name: string; size?: number; className?: string }) {
  const style = { width: size, height: size };
  if (photo) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={photo} alt={name} style={style} className={cn("shrink-0 rounded-2xl border-[3px] border-black object-cover", className)} />
    );
  }
  return (
    <span
      aria-label={name}
      role="img"
      style={{ ...style, background: AVATARS[avatar % AVATARS.length], fontSize: size * 0.42 }}
      className={cn("relative inline-flex shrink-0 items-center justify-center rounded-2xl border-[3px] border-black font-black text-black uppercase", className)}
    >
      {name.trim().charAt(0) || "?"}
      {/* Sonrisa del cubo */}
      <svg viewBox="0 0 20 8" className="absolute bottom-[14%] w-[38%]" aria-hidden>
        <path d="M1 1 Q10 9 19 1" fill="none" stroke="#000" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    </span>
  );
}

/** Barra de arriba de cada sección: volver + título 8 bits. */
export function TopBar({ slug, title, right }: { slug: string; title: string; right?: ReactNode }) {
  return (
    <header className="sticky top-0 z-20 flex items-center gap-3 border-b-[3px] border-black bg-black/90 px-4 py-3 backdrop-blur">
      <Link href={`/chamu/${slug}`} aria-label="Volver" className={cn(pop, "rounded-lg bg-chamu p-1.5 text-black shadow-[3px_3px_0_#fff]")}>
        <ArrowLeft className="size-5" aria-hidden />
      </Link>
      <h1 className={cn(pixel, "mr-auto text-xs leading-relaxed text-chamu sm:text-sm")}>{title}</h1>
      {right}
    </header>
  );
}

/** Contador chiquito (badge) para las cards. */
export function Count({ n, className }: { n: number; className?: string }) {
  if (!n) return null;
  return (
    <span className={cn(pixel, "inline-flex min-w-7 items-center justify-center rounded-full border-2 border-black bg-pop-pink px-1.5 py-1 text-[10px] text-black", className)}>
      {n > 99 ? "99+" : n}
    </span>
  );
}
