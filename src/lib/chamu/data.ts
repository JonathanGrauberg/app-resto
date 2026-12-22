import "server-only";
import { randomBytes } from "node:crypto";
import { db } from "@/lib/db";
import { muroTenant } from "@/lib/muro/data";
import { readGuest } from "@/lib/muro/guest";
import { getEnabledModules } from "@/lib/modules";

/**
 * Chamu como app aparte (estilo boliche): un solo QR para todo el local, sin mesas.
 * Cada persona arma su perfil de la noche; todo se borra cuando vence (12 h).
 */
export const NIGHT_MS = 12 * 3_600_000;
/** "En el Chamu ahora": se movió en los últimos 45 minutos. */
export const ONLINE_MS = 45 * 60_000;

export const AVATAR_COLORS = ["#fcee21", "#2ec4b6", "#ff5fa2", "#ff8a3d", "#8b5cf6"] as const;

/** Local con Chamu (módulo MURO) activo + si deja escribir a la pantalla. */
export async function chamuTenant(slug: string) {
  const ctx = await muroTenant(slug);
  if (!ctx) return null;
  const settings = await db.tenantSettings.findUnique({
    where: { tenantId: ctx.tenant.id },
    select: { chamuScreen: true, chamuWallId: true, coverImageUrl: true },
  });
  return { ...ctx, screen: settings?.chamuScreen ?? true, wallId: settings?.chamuWallId ?? null, cover: settings?.coverImageUrl ?? null };
}

/** Borra los perfiles vencidos del local (y en cascada sus likes, invitaciones, chats y reportes). */
export async function cleanupNight(tenantId: string) {
  await db.chamuProfile.deleteMany({ where: { tenantId, expiresAt: { lt: new Date() } } });
}

/** Perfil de quien está mirando (por la cookie), si sigue vigente. */
export async function currentProfile(tenantId: string) {
  const guest = await readGuest();
  if (!guest) return null;
  const p = await db.chamuProfile.findUnique({ where: { tenantId_guestKey: { tenantId, guestKey: guest.key } } });
  if (!p || p.expiresAt < new Date()) return null;
  return p;
}

/** Igual que currentProfile, pero marca que sigue activo (como mucho una vez por minuto). */
export async function touchProfile(tenantId: string) {
  const p = await currentProfile(tenantId);
  if (p && !p.banned && Date.now() - p.lastSeenAt.getTime() > 60_000) {
    await db.chamuProfile.update({ where: { id: p.id }, data: { lastSeenAt: new Date() } });
  }
  return p;
}

/** Nivel tipo videojuego: los likes valen 1 y cada chat 2. Sube rápido al principio. */
export function levelOf(likes: number, chats: number) {
  const xp = likes + chats * 2;
  const level = Math.floor(Math.sqrt(xp / 2)) + 1;
  const from = 2 * (level - 1) ** 2;
  const to = 2 * level ** 2;
  return { level, xp, progress: Math.min(1, (xp - from) / (to - from)) };
}

/** Los chats se guardan con el par ordenado, así hay uno solo por pareja. */
export const pair = (x: string, y: string) => (x < y ? { aId: x, bId: y } : { aId: y, bId: x });

/** ¿Alguno de los dos bloqueó al otro? */
export const blockedBetween = (p: { id: string; blockedIds: string[] }, q: { id: string; blockedIds: string[] }) =>
  p.blockedIds.includes(q.id) || q.blockedIds.includes(p.id);

/** Muro permanente para la pantalla de Chamu (se crea la primera vez que hace falta). */
export async function ensureChamuWall(tenantId: string, wallId: string | null) {
  if (wallId) {
    const w = await db.wall.findFirst({ where: { id: wallId, tenantId } });
    if (w) return w;
  }
  const now = new Date();
  const w = await db.wall.create({
    data: {
      tenantId,
      name: "Chamu",
      startsAt: now,
      endsAt: new Date(now.getTime() + 10 * 365 * 24 * 3_600_000),
      code: randomBytes(6).toString("base64url"),
      screenToken: randomBytes(16).toString("base64url"),
    },
  });
  await db.tenantSettings.update({ where: { tenantId }, data: { chamuWallId: w.id } });
  return w;
}

/** Cantidad de pendientes para la card de chats: invitaciones recibidas + chats con mensajes sin leer. */
export async function inboxCounts(profileId: string) {
  const [invites, chats] = await Promise.all([
    db.chamuInvite.count({ where: { toId: profileId, status: "PENDING" } }),
    db.chamuChat.findMany({
      where: { OR: [{ aId: profileId }, { bId: profileId }], closedAt: null },
      select: { aId: true, aReadAt: true, bReadAt: true, lastAt: true, messages: { orderBy: { createdAt: "desc" }, take: 1, select: { fromId: true } } },
    }),
  ]);
  const unread = chats.filter((c) => {
    const read = c.aId === profileId ? c.aReadAt : c.bReadAt;
    return c.lastAt > read && c.messages[0] && c.messages[0].fromId !== profileId;
  }).length;
  return { invites, unread, chats: chats.length };
}

/** Desde cuándo se cuenta "en el Chamu ahora". */
export const onlineSince = () => new Date(Date.now() - ONLINE_MS);
/** Los muros de evento terminan en menos de 5 años; el de Chamu dura 10 (así no se lista con los eventos). */
export const eventWallsUntil = () => new Date(Date.now() + 5 * 365 * 24 * 3_600_000);

/** Local que tiene solo Chamu (sin carta, mesas ni nada de Yatay): su casa es el panel de Chamu. */
export async function isChamuOnly(tenantId: string) {
  const mods = await getEnabledModules(tenantId);
  return mods.size === 1 && mods.has("MURO");
}
