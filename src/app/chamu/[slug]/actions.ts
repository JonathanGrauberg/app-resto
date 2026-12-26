"use server";

import { checkEntryCode, nearVenue, type GeoInput } from "@/lib/chamu/entry";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { saveGuest } from "@/lib/muro/guest";
import { checkText, tooFast } from "@/lib/muro/data";
import { findBlocked } from "@/lib/muro/filter";
import { AVATAR_COLORS, NIGHT_MS, blockedBetween, chamuTenant, currentProfile, ensureChamuWall, pair } from "@/lib/chamu/data";
import { chamuChatChannel, chamuLobbyChannel, chamuPersonChannel, notifyChannel, notifyStaff, wallChannel } from "@/lib/realtime/server";

type Result = { ok?: string; error?: string; id?: string; /** Hace falta el código de la tele ("Solo gente en el local"). */ needCode?: boolean };

const MAX_PHOTO = 140_000;
const validPhoto = (p: string | null | undefined) => !p || (p.startsWith("data:image/jpeg;base64,") && p.length <= MAX_PHOTO);

/** Local + perfil de quien actúa (o el error para mostrar). */
async function me(slug: string) {
  const ctx = await chamuTenant(slug);
  if (!ctx) return { error: "Este local no tiene Chamu activo" } as const;
  const closed = closedError(ctx.status.state);
  if (closed) return { error: closed } as const;
  const p = await currentProfile(ctx.tenant.id);
  if (!p) return { error: "Tu sesión de Chamu terminó. Volvé a entrar." } as const;
  if (p.banned) return { error: "El local te sacó de Chamu por esta noche." } as const;
  return { ctx, p } as const;
}

function closedError(state: string) {
  if (state === "PAUSED") return "Chamu está en pausa un ratito. Volvé en unos minutos.";
  if (state === "CLOSED") return "Chamu cerró por hoy. ¡Gracias por venir!";
  return null;
}

function cleanName(name: string) {
  return name.replace(/\s+/g, " ").trim().slice(0, 20);
}

/** Entrar a Chamu: apodo, frase y foto opcionales, +18 y reglas. */
export async function joinChamu(
  slug: string,
  input: { name: string; bio: string; photo: string | null; avatar: number; adult: boolean; rules: boolean; geo?: GeoInput; code?: string },
): Promise<Result> {
  const ctx = await chamuTenant(slug);
  if (!ctx) return { error: "Este local no tiene Chamu activo" };
  const closed = closedError(ctx.status.state);
  if (closed) return { error: closed };
  if (!input.adult) return { error: "Tenés que ser mayor de 18 años para entrar" };
  if (!input.rules) return { error: "Tenés que aceptar las reglas para entrar" };
  const name = cleanName(input.name);
  if (name.length < 2) return { error: "Poné un apodo (mínimo 2 letras)" };
  if (findBlocked(name, ctx.region.country, ctx.blockedWords)) return { error: "Ese apodo no está permitido" };
  const bio = input.bio.replace(/\s+/g, " ").trim().slice(0, 60);
  if (bio && findBlocked(bio, ctx.region.country, ctx.blockedWords)) return { error: "Esa frase tiene palabras que no están permitidas" };
  if (!validPhoto(input.photo)) return { error: "La foto no es válida. Probá sacarla de nuevo." };
  const avatar = Math.abs(Math.trunc(input.avatar)) % AVATAR_COLORS.length;

  const guest = await saveGuest(name);
  const existing = await db.chamuProfile.findUnique({ where: { tenantId_guestKey: { tenantId: ctx.tenant.id, guestKey: guest.key } } });
  if (existing?.banned && existing.expiresAt > new Date()) return { error: "El local te sacó de Chamu por esta noche." };
  const data = { name, bio: bio || null, photoData: input.photo, avatar, lastSeenAt: new Date() };
  const stillIn = !!existing && existing.expiresAt > new Date();
  // "Solo gente en el local": estar cerca del bar o tener el código de la tele. La ubicación no se guarda.
  if (!stillIn && ctx.geo && !checkEntryCode(ctx.tenant.id, input.code) && !nearVenue(ctx.geo, input.geo)) {
    return input.code
      ? { error: "Ese código no es. Miralo en la tele o pedilo en la barra (cambia cada 10 minutos).", needCode: true }
      : { error: `Parece que no estás en ${ctx.tenant.name}. Si estás acá, poné el código de la tele o pedilo en la barra.`, needCode: true };
  }
  if (stillIn && existing) {
    await db.chamuProfile.update({ where: { id: existing.id }, data });
  } else {
    if (existing) await db.chamuProfile.delete({ where: { id: existing.id } });
    await db.chamuProfile.create({
      data: { ...data, tenantId: ctx.tenant.id, guestKey: guest.key, expiresAt: new Date(Date.now() + NIGHT_MS) },
    });
  }
  await notifyChannel(chamuLobbyChannel(ctx.tenant.id));
  revalidatePath(`/chamu/${slug}`);
  return { ok: "¡Bienvenido!" };
}

/** Editar el perfil (apodo, frase, foto, color, invisible). */
export async function updateChamuProfile(
  slug: string,
  input: { name: string; bio: string; photo: string | null; avatar: number; hidden: boolean },
): Promise<Result> {
  const m = await me(slug);
  if ("error" in m) return { error: m.error };
  const { ctx, p } = m;
  const name = cleanName(input.name);
  if (name.length < 2) return { error: "Poné un apodo (mínimo 2 letras)" };
  if (findBlocked(name, ctx.region.country, ctx.blockedWords)) return { error: "Ese apodo no está permitido" };
  const bio = input.bio.replace(/\s+/g, " ").trim().slice(0, 60);
  if (bio && findBlocked(bio, ctx.region.country, ctx.blockedWords)) return { error: "Esa frase tiene palabras que no están permitidas" };
  if (!validPhoto(input.photo)) return { error: "La foto no es válida. Probá sacarla de nuevo." };
  await db.chamuProfile.update({
    where: { id: p.id },
    data: { name, bio: bio || null, photoData: input.photo, avatar: Math.abs(Math.trunc(input.avatar)) % AVATAR_COLORS.length, hidden: input.hidden },
  });
  if (name !== p.name) await saveGuest(name);
  await notifyChannel(chamuLobbyChannel(ctx.tenant.id));
  revalidatePath(`/chamu/${slug}`, "layout");
  return { ok: "Perfil guardado" };
}

/** Salir de Chamu: se borra el perfil y todo lo suyo (likes, chats, mensajes). */
export async function leaveChamu(slug: string): Promise<Result> {
  const ctx = await chamuTenant(slug);
  if (!ctx) return { error: "Este local no tiene Chamu activo" };
  const p = await currentProfile(ctx.tenant.id);
  if (!p) return { ok: "ok" };
  if (p.banned) return { error: "El local te sacó de Chamu por esta noche." };
  await db.chamuProfile.delete({ where: { id: p.id } });
  await notifyChannel(chamuLobbyChannel(ctx.tenant.id));
  revalidatePath(`/chamu/${slug}`, "layout");
  return { ok: "ok" };
}

/** Dar o sacar un like. */
export async function toggleLike(slug: string, toId: string): Promise<Result> {
  const m = await me(slug);
  if ("error" in m) return { error: m.error };
  const { ctx, p } = m;
  if (toId === p.id) return { error: "No te podés dar like a vos 😅" };
  const to = await db.chamuProfile.findFirst({ where: { id: toId, tenantId: ctx.tenant.id, banned: false, expiresAt: { gt: new Date() } } });
  if (!to || blockedBetween(p, to)) return { error: "Esa persona ya no está en Chamu" };
  const prev = await db.chamuLike.findUnique({ where: { fromId_toId: { fromId: p.id, toId } } });
  if (prev) await db.chamuLike.delete({ where: { id: prev.id } });
  else {
    await db.chamuLike.create({ data: { fromId: p.id, toId } });
    await notifyChannel(chamuPersonChannel(ctx.tenant.id, toId));
  }
  revalidatePath(`/chamu/${slug}`, "layout");
  return { ok: prev ? "unliked" : "liked" };
}

/**
 * Invitar a chatear (con brindis o sin). Si ya tienen chat, lleva al chat.
 * Si la otra persona ya te había invitado, se acepta sola.
 */
export async function sendInvite(slug: string, toId: string, brindis: boolean): Promise<Result> {
  const m = await me(slug);
  if ("error" in m) return { error: m.error };
  const { ctx, p } = m;
  if (toId === p.id) return { error: "Esa persona sos vos 😉" };
  const to = await db.chamuProfile.findFirst({ where: { id: toId, tenantId: ctx.tenant.id, banned: false, expiresAt: { gt: new Date() } } });
  if (!to || blockedBetween(p, to)) return { error: "Esa persona ya no está en Chamu" };

  const existing = await db.chamuChat.findUnique({ where: { aId_bId: pair(p.id, to.id) } });
  if (existing && !existing.closedAt) return { ok: "chat", id: existing.id };
  if (existing?.closedAt) return { error: "Ya no se pueden escribir esta noche" };

  const reverse = await db.chamuInvite.findFirst({ where: { fromId: to.id, toId: p.id, status: "PENDING" } });
  if (reverse) return answerInvite(slug, reverse.id, true);

  const mine = await db.chamuInvite.findFirst({ where: { fromId: p.id, toId: to.id }, orderBy: { createdAt: "desc" } });
  if (mine?.status === "PENDING") return { ok: "Ya le mandaste una invitación. Esperá que responda." };
  if (mine?.status === "REJECTED" && Date.now() - (mine.respondedAt ?? mine.createdAt).getTime() < 60 * 60_000) {
    return { error: "Esta persona no aceptó tu invitación. Podés volver a intentar más tarde." };
  }
  const lastHour = await db.chamuInvite.count({ where: { fromId: p.id, createdAt: { gte: new Date(Date.now() - 60 * 60_000) } } });
  if (lastHour >= 15) return { error: "Mandaste muchas invitaciones. Esperá un rato." };

  await db.chamuInvite.create({ data: { fromId: p.id, toId: to.id, brindis } });
  await notifyChannel(chamuPersonChannel(ctx.tenant.id, to.id));
  revalidatePath(`/chamu/${slug}`, "layout");
  return { ok: brindis ? "¡Brindis enviado! 🥂 Si acepta, se abre el chat." : "¡Invitación enviada! Si acepta, se abre el chat." };
}

/** Responder una invitación recibida. Si acepta, se abre el chat de a dos. */
export async function answerInvite(slug: string, inviteId: string, accept: boolean): Promise<Result> {
  const m = await me(slug);
  if ("error" in m) return { error: m.error };
  const { ctx, p } = m;
  const inv = await db.chamuInvite.findFirst({ where: { id: inviteId, toId: p.id, status: "PENDING" }, include: { from: true } });
  if (!inv) return { error: "Esa invitación ya no está" };
  if (inv.from.banned || inv.from.expiresAt < new Date()) {
    await db.chamuInvite.delete({ where: { id: inv.id } });
    return { error: "Esa persona ya no está en Chamu" };
  }
  await db.chamuInvite.update({ where: { id: inv.id }, data: { status: accept ? "ACCEPTED" : "REJECTED", respondedAt: new Date() } });
  let chatId: string | undefined;
  if (accept) {
    const key = pair(p.id, inv.fromId);
    const chat = await db.chamuChat.upsert({ where: { aId_bId: key }, update: {}, create: { tenantId: ctx.tenant.id, ...key } });
    chatId = chat.id;
    // Si se cruzaron invitaciones, la otra también queda aceptada.
    await db.chamuInvite.updateMany({ where: { fromId: p.id, toId: inv.fromId, status: "PENDING" }, data: { status: "ACCEPTED", respondedAt: new Date() } });
  }
  await notifyChannel(chamuPersonChannel(ctx.tenant.id, inv.fromId));
  revalidatePath(`/chamu/${slug}`, "layout");
  return accept ? { ok: "chat", id: chatId } : { ok: "Listo" };
}

/** Mandar un mensaje en un chat de a dos (mismo filtro que el muro: sin insultos, teléfonos ni redes). */
export async function sendChamuMessage(slug: string, chatId: string, text: string): Promise<Result> {
  const m = await me(slug);
  if ("error" in m) return { error: m.error };
  const { ctx, p } = m;
  const chat = await db.chamuChat.findFirst({ where: { id: chatId, tenantId: ctx.tenant.id, OR: [{ aId: p.id }, { bId: p.id }] }, include: { a: true, b: true } });
  if (!chat) return { error: "Este chat ya no está" };
  const other = chat.aId === p.id ? chat.b : chat.a;
  if (chat.closedAt || blockedBetween(p, other) || other.banned) return { error: "Este chat se cerró" };
  const checked = checkText(text, ctx.region.country, ctx.blockedWords);
  if ("error" in checked) return { error: checked.error };
  const recent = await db.chamuMessage.findMany({
    where: { fromId: p.id, createdAt: { gte: new Date(Date.now() - 60_000) } },
    select: { createdAt: true },
  });
  // En el chat de a dos se escribe más rápido que en el muro: hasta 20 por minuto, sin espera entre mensajes.
  if (recent.length >= 20) return { error: tooFast(recent.map((r) => r.createdAt)) ?? "Esperá un minuto." };
  const now = new Date();
  await db.$transaction([
    db.chamuMessage.create({ data: { chatId: chat.id, fromId: p.id, text: checked.text } }),
    db.chamuChat.update({ where: { id: chat.id }, data: { lastAt: now, ...(chat.aId === p.id ? { aReadAt: now } : { bReadAt: now }) } }),
  ]);
  await notifyChannel(chamuChatChannel(ctx.tenant.id, chat.id));
  await notifyChannel(chamuPersonChannel(ctx.tenant.id, other.id));
  return { ok: "ok" };
}

/** Marcar el chat como leído (al abrirlo o al llegar mensajes con el chat abierto). */
export async function markChatRead(slug: string, chatId: string): Promise<void> {
  const m = await me(slug);
  if ("error" in m) return;
  const { p } = m;
  const chat = await db.chamuChat.findFirst({ where: { id: chatId, OR: [{ aId: p.id }, { bId: p.id }] }, select: { aId: true } });
  if (!chat) return;
  await db.chamuChat.update({ where: { id: chatId }, data: chat.aId === p.id ? { aReadAt: new Date() } : { bReadAt: new Date() } });
}

/** Bloquear: no se ven más entre sí, se cierra el chat y se cancelan las invitaciones. */
export async function blockProfile(slug: string, otherId: string): Promise<Result> {
  const m = await me(slug);
  if ("error" in m) return { error: m.error };
  const { ctx, p } = m;
  if (otherId === p.id) return { error: "No te podés bloquear a vos" };
  const other = await db.chamuProfile.findFirst({ where: { id: otherId, tenantId: ctx.tenant.id } });
  if (!other) return { ok: "Listo" };
  await db.$transaction([
    db.chamuProfile.update({ where: { id: p.id }, data: { blockedIds: p.blockedIds.includes(otherId) ? p.blockedIds : [...p.blockedIds, otherId] } }),
    db.chamuChat.updateMany({ where: pair(p.id, otherId), data: { closedAt: new Date() } }),
    db.chamuInvite.deleteMany({ where: { OR: [{ fromId: p.id, toId: otherId }, { fromId: otherId, toId: p.id }], status: "PENDING" } }),
    db.chamuLike.deleteMany({ where: { OR: [{ fromId: p.id, toId: otherId }, { fromId: otherId, toId: p.id }] } }),
  ]);
  await notifyChannel(chamuPersonChannel(ctx.tenant.id, otherId));
  revalidatePath(`/chamu/${slug}`, "layout");
  return { ok: "Bloqueado. Ya no se van a ver." };
}

/** Reportar a alguien al local (copia los últimos mensajes del chat entre los dos, si hay). También lo bloquea. */
export async function reportProfile(slug: string, otherId: string, reason: string): Promise<Result> {
  const m = await me(slug);
  if ("error" in m) return { error: m.error };
  const { ctx, p } = m;
  const other = await db.chamuProfile.findFirst({ where: { id: otherId, tenantId: ctx.tenant.id } });
  if (!other || other.id === p.id) return { error: "No se pudo reportar" };
  const r = reason.replace(/\s+/g, " ").trim().slice(0, 200) || "Sin detalle";
  const chat = await db.chamuChat.findUnique({
    where: { aId_bId: pair(p.id, otherId) },
    include: { messages: { orderBy: { createdAt: "desc" }, take: 15 } },
  });
  const context = chat?.messages.length
    ? chat.messages
        .reverse()
        .map((msg) => `${msg.fromId === p.id ? p.name : other.name}: ${msg.text}`)
        .join("\n")
    : null;
  await db.chamuReport.create({ data: { tenantId: ctx.tenant.id, fromId: p.id, toId: otherId, reason: r, context } });
  await notifyStaff(ctx.tenant.id, { type: "muro" });
  await blockProfile(slug, otherId);
  return { ok: "Gracias. El local lo va a revisar, y ya no se van a ver." };
}

/** Escribir en la pantalla gigante del local (si la tiene prendida). */
export async function postToScreen(slug: string, text: string): Promise<Result> {
  const m = await me(slug);
  if ("error" in m) return { error: m.error };
  const { ctx, p } = m;
  if (!ctx.screen) return { error: "La pantalla no está activa esta noche" };
  const wall = await ensureChamuWall(ctx.tenant.id, ctx.wallId);
  if (wall.blockedKeys.includes(p.guestKey)) return { error: "El local te bloqueó en la pantalla" };
  const checked = checkText(text, ctx.region.country, ctx.blockedWords);
  if ("error" in checked) return { error: checked.error };
  const recent = await db.wallMessage.findMany({
    where: { wallId: wall.id, authorKey: p.guestKey, createdAt: { gte: new Date(Date.now() - 60_000) } },
    select: { createdAt: true },
  });
  const fast = tooFast(recent.map((r) => r.createdAt));
  if (fast) return { error: fast };
  const pending = wall.moderation === "APPROVE";
  await db.wallMessage.create({
    data: { tenantId: ctx.tenant.id, wallId: wall.id, authorKey: p.guestKey, authorName: p.name, text: checked.text, status: pending ? "PENDING" : "VISIBLE" },
  });
  await notifyChannel(wallChannel(ctx.tenant.id, wall.id));
  await notifyStaff(ctx.tenant.id, { type: "muro" });
  revalidatePath(`/chamu/${slug}/pantalla`);
  return { ok: pending ? "¡Enviado! Sale en la pantalla cuando el local lo apruebe." : "¡Ya está en la pantalla! 📺" };
}

// ─────────────────────────────────────────────────────────────
// Retos: la foto se saca en el momento y solo la ve el local (hasta que la pase a la pantalla).
// ─────────────────────────────────────────────────────────────

const MAX_RETO_PHOTO = 400_000;

/** Mandar (o cambiar) la foto de un reto. */
export async function submitEntry(slug: string, challengeId: string, photo: string): Promise<Result> {
  const m = await me(slug);
  if ("error" in m) return { error: m.error };
  const { ctx, p } = m;
  if (!photo.startsWith("data:image/jpeg;base64,") || photo.length > MAX_RETO_PHOTO) return { error: "La foto no es válida. Probá sacarla de nuevo." };
  const challenge = await db.chamuChallenge.findFirst({ where: { id: challengeId, tenantId: ctx.tenant.id, active: true } });
  if (!challenge) return { error: "Ese reto ya terminó." };
  const existing = await db.chamuEntry.findUnique({ where: { challengeId_profileId: { challengeId, profileId: p.id } } });
  if (existing?.winner) return { error: "Ya ganaste este reto: tu foto queda como está." };
  await db.chamuEntry.upsert({
    where: { challengeId_profileId: { challengeId, profileId: p.id } },
    update: { photoData: photo, onScreen: false, createdAt: new Date() },
    create: { tenantId: ctx.tenant.id, challengeId, profileId: p.id, photoData: photo },
  });
  revalidatePath(`/chamu/${slug}/retos`);
  revalidatePath("/chamu/panel");
  return { ok: "¡Foto enviada! El local elige al ganador." };
}

/** Sacar mi foto de un reto. */
export async function removeEntry(slug: string, challengeId: string): Promise<Result> {
  const m = await me(slug);
  if ("error" in m) return { error: m.error };
  const entry = await db.chamuEntry.findUnique({ where: { challengeId_profileId: { challengeId, profileId: m.p.id } } });
  if (!entry) return { ok: "Listo" };
  if (entry.winner) return { error: "Ya ganaste este reto: tu foto queda como está." };
  await db.chamuEntry.delete({ where: { id: entry.id } });
  if (entry.onScreen) {
    const wallId = (await db.tenantSettings.findUnique({ where: { tenantId: m.ctx.tenant.id }, select: { chamuWallId: true } }))?.chamuWallId;
    if (wallId) await notifyChannel(wallChannel(m.ctx.tenant.id, wallId));
  }
  revalidatePath(`/chamu/${slug}/retos`);
  revalidatePath("/chamu/panel");
  return { ok: "Sacaste tu foto" };
}

/** Votar (o sacar el voto) la foto de otra persona en un reto donde vota la gente. */
export async function toggleVote(slug: string, entryId: string): Promise<Result> {
  const m = await me(slug);
  if ("error" in m) return { error: m.error };
  const { ctx, p } = m;
  const e = await db.chamuEntry.findFirst({
    where: { id: entryId, tenantId: ctx.tenant.id, challenge: { active: true, publicVote: true }, profile: { banned: false } },
    select: { id: true, profileId: true },
  });
  if (!e) return { error: "Esa foto ya no está" };
  if (e.profileId === p.id) return { error: "No podés votar tu propia foto 😅" };
  const key = { entryId_profileId: { entryId: e.id, profileId: p.id } };
  const had = await db.chamuVote.findUnique({ where: key });
  if (had) await db.chamuVote.delete({ where: key });
  else await db.chamuVote.create({ data: { entryId: e.id, profileId: p.id } });
  await notifyChannel(chamuLobbyChannel(ctx.tenant.id));
  revalidatePath(`/chamu/${slug}/retos`);
  revalidatePath("/chamu/panel");
  return { ok: had ? "Voto sacado" : "¡Votado! ❤️" };
}
