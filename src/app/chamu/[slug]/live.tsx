"use client";

import { useLive } from "@/lib/realtime/use-live";

/** Refresca la pantalla cuando llega un aviso en tiempo real (o cada tanto si no hay conexión). */
export function Live({
  scope,
  slug,
  code,
  channel,
  fallbackMs = 15_000,
}: {
  scope: "chamu" | "chamuchat" | "muro";
  slug?: string;
  code?: string;
  channel: string;
  fallbackMs?: number;
}) {
  useLive({ scope, slug, code, channel, fallbackMs });
  return null;
}
