import type { Metadata } from "next";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { baseUrl } from "@/lib/base-url";
import { db } from "@/lib/db";
import { STATUS_SELECT, chamuStatus, nightStart } from "@/lib/chamu/data";
import { entryCode } from "@/lib/chamu/entry";
import { muroTenant } from "@/lib/muro/data";
import { wallChannel } from "@/lib/realtime/server";
import { ChamuScreen } from "./chamu-screen";
import { ScreenView } from "./screen-view";

export const metadata: Metadata = { title: "Pantalla", robots: { index: false } };

/**
 * Pantalla del muro para la tele o el proyector (enlace secreto del local).
 * `?modo=overlay`: fondo transparente y solo los mensajes, para poner encima del video (OBS, etc.).
 */
export default async function ScreenPage({ params, searchParams }: PageProps<"/[slug]/pantalla/[token]">) {
  const { slug, token } = await params;
  const { modo } = await searchParams;
  const ctx = await muroTenant(slug);
  if (!ctx) notFound();
  const wall = await db.wall.findFirst({ where: { screenToken: token, tenantId: ctx.tenant.id } });
  if (!wall) notFound();
  // La pantalla de Chamu (app aparte) invita a entrar a Chamu, no a un muro de evento.
  const settings = await db.tenantSettings.findUnique({
    where: { tenantId: ctx.tenant.id },
    select: { coverImageUrl: true, chamuGeo: true, chamuLat: true, ...STATUS_SELECT },
  });
  const isChamu = settings?.chamuWallId === wall.id;
  // En Chamu solo se ve lo de esta noche (lo anterior queda en el historial del panel).
  const messages = await db.wallMessage.findMany({
    where: { wallId: wall.id, status: "VISIBLE", ...(isChamu ? { createdAt: { gte: nightStart(settings?.chamuNightAt) } } : {}) },
    orderBy: { createdAt: "desc" },
    take: 8,
  });
  // "Solo gente en el local": la tele muestra el código y el QR ya lo lleva puesto.
  const entry = isChamu && settings?.chamuGeo && settings.chamuLat != null ? entryCode(ctx.tenant.id) : null;
  const joinUrl = isChamu ? `${await baseUrl()}/chamu/${slug}${entry ? `?c=${entry}` : ""}` : `${await baseUrl()}/${slug}/muro/${wall.code}`;
  // Foto de un reto que el local eligió pasar por la pantalla.
  const spotlight = isChamu
    ? await db.chamuEntry.findFirst({
        where: { tenantId: ctx.tenant.id, onScreen: true, profile: { banned: false } },
        select: { id: true, photoData: true, winner: true, profile: { select: { name: true } }, challenge: { select: { title: true } } },
      })
    : null;
  const qr = await QRCode.toString(joinUrl, { type: "svg", margin: 0, errorCorrectionLevel: "M", color: { dark: "#000000", light: "#ffffff" } });

  if (isChamu) {
    const status = await chamuStatus(ctx.tenant.id, ctx.region.timezone, settings);
    return (
      <ChamuScreen
        state={status.state}
        opensAt={status.open}
        code={token}
        channel={wallChannel(ctx.tenant.id, wall.id)}
        venue={ctx.tenant.name}
        cover={settings?.coverImageUrl ?? null}
        qr={qr}
        joinHost={joinUrl.replace(/^https?:\/\//, "").replace(/\?.*$/, "")}
        entryCode={entry}
        messages={messages.map((m) => ({ id: m.id, author: m.authorName, text: m.text, at: m.createdAt.toISOString() }))}
        spotlight={
          spotlight
            ? { id: spotlight.id, photo: spotlight.photoData, name: spotlight.profile.name, title: spotlight.challenge.title, winner: spotlight.winner }
            : null
        }
      />
    );
  }

  return (
    <ScreenView
      code={token}
      channel={wallChannel(ctx.tenant.id, wall.id)}
      overlay={modo === "overlay"}
      venue={ctx.tenant.name}
      videoUrl={wall.videoUrl}
      event={isChamu ? "Escaneá y entrá al Chamu" : wall.name}
      qr={qr}
      joinHost={joinUrl.replace(/^https?:\/\//, "").replace(/\/muro\/.*/, "")}
      messages={messages.map((m) => ({ id: m.id, author: m.authorName, text: m.text }))}
      qrLabel={isChamu ? "Escaneá y entrá al Chamu" : undefined}
      spotlight={
        spotlight
          ? { id: spotlight.id, photo: spotlight.photoData, name: spotlight.profile.name, title: spotlight.challenge.title, winner: spotlight.winner }
          : null
      }
    />
  );
}
