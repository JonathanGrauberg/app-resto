import "server-only";
import { randomBytes } from "node:crypto";
import { db } from "@/lib/db";
import { muroTenant } from "@/lib/muro/data";
import { readGuest } from "@/lib/muro/guest";
import { getEnabledModules } from "@/lib/modules";
import { localParts } from "@/lib/booking";
import { chamuLobbyChannel, notifyChannel, wallChannel } from "@/lib/realtime/server";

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
    select: { chamuScreen: true, coverImageUrl: true, chamuGeo: true, chamuLat: true, chamuLng: true, ...STATUS_SELECT },
  });
  const status = await chamuStatus(ctx.tenant.id, ctx.region.timezone, settings);
  const venueAt = settings?.chamuLat != null && settings.chamuLng != null ? { lat: settings.chamuLat, lng: settings.chamuLng } : null;
  return {
    ...ctx,
    screen: settings?.chamuScreen ?? true,
    wallId: settings?.chamuWallId ?? null,
    cover: settings?.coverImageUrl ?? null,
    status,
    /** "Solo gente en el local" (prendido y con la ubicación guardada). */
    geo: settings?.chamuGeo && venueAt ? venueAt : null,
    nightAt: nightStart(settings?.chamuNightAt),
  };
}

// ─────────────────────────────────────────────────────────────
// Abierto, en pausa o cerrado (a mano o por horario)
// ─────────────────────────────────────────────────────────────

export type ChamuState = "OPEN" | "PAUSED" | "CLOSED";
export const STATUS_SELECT = { chamuState: true, chamuStateAt: true, chamuOpenTime: true, chamuCloseTime: true, chamuWallId: true, chamuNightAt: true } as const;
type StatusSettings = { chamuState: string; chamuStateAt: Date; chamuOpenTime: string | null; chamuCloseTime: string | null; chamuWallId: string | null; chamuNightAt?: Date } | null;

const toMin = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));
export const validTime = (v: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(v);

/** Último instante (antes de ahora) en que el reloj del local marcó `hhmm`. */
function lastAt(hhmm: string, tz: string, now: Date) {
  const nowMin = toMin(localParts(now, tz).time);
  const diff = (nowMin - toMin(hhmm) + 1440) % 1440;
  return new Date(now.getTime() - diff * 60_000 - now.getSeconds() * 1000);
}

/** Lo que se mandó a la pantalla queda 7 días en el historial del panel (por si pasó algo y lo quieren revisar). */
export const HISTORY_DAYS = 7;

/** Desde cuándo se cuenta "esta noche": la última vez que se cerró, y como mucho 12 h para atrás. */
export function nightStart(nightAt: Date | null | undefined) {
  const min = Date.now() - NIGHT_MS;
  return new Date(Math.max(nightAt?.getTime() ?? 0, min));
}

/**
 * Cierra la noche: borra los perfiles (y con ellos chats, likes, reportes y fotos de retos) y empieza una noche nueva.
 * Los mensajes de la pantalla no se borran: pasan al historial y se borran solos a los 7 días.
 */
export async function wipeNight(tenantId: string, wallId: string | null) {
  await db.chamuProfile.deleteMany({ where: { tenantId } });
  await db.tenantSettings.updateMany({ where: { tenantId }, data: { chamuNightAt: new Date() } });
  if (wallId) await purgeHistory(wallId);
}

/** Borra los mensajes de la pantalla de hace más de 7 días. */
export async function purgeHistory(wallId: string) {
  await db.wallMessage.deleteMany({ where: { wallId, createdAt: { lt: new Date(Date.now() - HISTORY_DAYS * 86_400_000) } } });
}

/** Avisa a los celulares y a la tele que cambió el estado (se recargan solos). */
export async function notifyStatus(tenantId: string, wallId: string | null) {
  await notifyChannel(chamuLobbyChannel(tenantId));
  if (wallId) await notifyChannel(wallChannel(tenantId, wallId));
}

/**
 * Estado real de Chamu ahora. Con horario: fuera de horario está cerrado (y la primera vez que se pasa la hora de cierre
 * se borra la noche); al llegar la hora de apertura se abre solo, aunque lo hayan cerrado a mano la noche anterior.
 */
export async function chamuStatus(tenantId: string, tz: string, s: StatusSettings) {
  const now = new Date();
  let state = (s?.chamuState ?? "OPEN") as ChamuState;
  const open = s?.chamuOpenTime ?? null;
  const close = s?.chamuCloseTime ?? null;
  if (!s || !open || !close) return { state, scheduled: false, open, close } as const;

  const m = toMin(localParts(now, tz).time);
  const o = toMin(open);
  const c = toMin(close);
  const inside = o < c ? m >= o && m < c : m >= o || m < c;
  if (!inside) {
    if (s.chamuStateAt < lastAt(close, tz, now)) {
      await wipeNight(tenantId, s.chamuWallId);
      await db.tenantSettings.update({ where: { tenantId }, data: { chamuState: "OPEN", chamuStateAt: now } });
      await notifyStatus(tenantId, s.chamuWallId);
    }
    return { state: "CLOSED" as ChamuState, scheduled: true, open, close } as const;
  }
  if (state !== "OPEN" && s.chamuStateAt < lastAt(open, tz, now)) {
    await db.tenantSettings.update({ where: { tenantId }, data: { chamuState: "OPEN", chamuStateAt: now } });
    state = "OPEN";
  }
  return { state, scheduled: false, open, close } as const;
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
