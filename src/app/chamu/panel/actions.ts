"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { fail, success, type ActionState } from "@/lib/actions";
import { requireTenantRole } from "@/lib/auth/guards";
import { ADMIN_ROLES } from "@/lib/auth/permissions";
import { destroySession, getSession } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { confirmImage, deleteImageByUrl } from "@/lib/storage";
import { randomInt } from "node:crypto";
import { notifyStatus, validTime, wipeNight } from "@/lib/chamu/data";
import { validCoords } from "@/lib/chamu/entry";
import { findBlocked } from "@/lib/muro/filter";
import { getRegion } from "@/lib/region-server";
import { chamuLobbyChannel, chamuPersonChannel, notifyChannel, wallChannel } from "@/lib/realtime/server";

/** Salir del panel de Chamu: vuelve al login de Chamu. */
export async function logoutChamu() {
  const session = await getSession();
  await destroySession();
  redirect(session?.demo ? "/chamu" : "/chamu/entrar");
}

const schema = z.object({
  name: z.string().trim().min(2, "Nombre demasiado corto").max(60),
  /** "" = sin cambios · "remove" = quitar · clave = imagen nueva ya subida. */
  coverKey: z.string().default(""),
});

/** Lo único que hace falta configurar: cómo se llama el local y la foto de fondo de la bienvenida. */
export async function saveChamuVenue(_: ActionState, formData: FormData): Promise<ActionState> {
  const { tenant, demo } = await requireTenantRole(ADMIN_ROLES, "MURO");
  if (demo) return fail("En la demo no se puede cambiar esto.");
  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail(parsed.error);
  const { name, coverKey } = parsed.data;

  const previous = await db.tenantSettings.findUnique({ where: { tenantId: tenant.id }, select: { coverImageUrl: true } });
  let cover: string | null | undefined;
  if (coverKey === "remove") cover = null;
  else if (coverKey) {
    cover = await confirmImage(tenant.id, coverKey);
    if (!cover) return { error: "No se pudo guardar la foto. Probá subirla de nuevo." };
  }

  await db.$transaction([
    db.tenant.update({ where: { id: tenant.id }, data: { name } }),
    ...(cover !== undefined
      ? [db.tenantSettings.upsert({ where: { tenantId: tenant.id }, update: { coverImageUrl: cover }, create: { tenantId: tenant.id, coverImageUrl: cover } })]
      : []),
  ]);
  if (cover !== undefined && previous?.coverImageUrl && previous.coverImageUrl !== cover) await deleteImageByUrl(tenant.id, previous.coverImageUrl);

  revalidatePath("/chamu/panel");
  revalidatePath(`/chamu/${tenant.slug}`, "layout");
  revalidatePath(`/${tenant.slug}`, "layout");
  return success("Guardado");
}

// ─────────────────────────────────────────────────────────────
// Retos
// ─────────────────────────────────────────────────────────────

const admin = () => requireTenantRole(ADMIN_ROLES, "MURO");

function refreshRetos(slug: string) {
  revalidatePath("/chamu/panel");
  revalidatePath(`/chamu/${slug}`, "layout");
}

/** Avisa a la pantalla de Chamu que cambió la foto destacada. */
async function notifyScreen(tenantId: string) {
  const wallId = (await db.tenantSettings.findUnique({ where: { tenantId }, select: { chamuWallId: true } }))?.chamuWallId;
  if (wallId) await notifyChannel(wallChannel(tenantId, wallId));
}

const challengeSchema = z.object({
  title: z.string().trim().min(4, "Escribí el reto (ej. Foto con alguien de rojo)").max(80, "Máximo 80 caracteres"),
  prize: z.string().trim().max(40, "Máximo 40 caracteres").optional(),
  vote: z.enum(["house", "people"]).default("house"),
});

export async function createChallenge(_: ActionState, formData: FormData): Promise<ActionState> {
  const { tenant } = await admin();
  const parsed = challengeSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail(parsed.error);
  const { title, prize, vote } = parsed.data;
  const country = (await getRegion(tenant.id)).country;
  if (findBlocked(`${title} ${prize ?? ""}`, country, [])) return { error: "El reto tiene palabras que no están permitidas" };
  if ((await db.chamuChallenge.count({ where: { tenantId: tenant.id, active: true } })) >= 6) {
    return { error: "Hay 6 retos activos: pausá alguno antes de sumar otro." };
  }
  await db.chamuChallenge.create({ data: { tenantId: tenant.id, title, prize: prize || null, publicVote: vote === "people" } });
  await notifyChannel(chamuLobbyChannel(tenant.id));
  refreshRetos(tenant.slug);
  return success("¡Reto publicado!");
}

/** Pausar o volver a activar un reto (las fotos de esta noche quedan). */
export async function setChallengeActive(id: string, active: boolean) {
  const { tenant } = await admin();
  await db.chamuChallenge.updateMany({ where: { id, tenantId: tenant.id }, data: { active } });
  await notifyChannel(chamuLobbyChannel(tenant.id));
  refreshRetos(tenant.slug);
}

export async function deleteChallenge(id: string) {
  const { tenant } = await admin();
  await db.chamuChallenge.deleteMany({ where: { id, tenantId: tenant.id } });
  await notifyChannel(chamuLobbyChannel(tenant.id));
  await notifyScreen(tenant.id);
  refreshRetos(tenant.slug);
}

/** Código corto y fácil de leer en voz alta (sin 0/O ni 1/I). */
function voucherCode() {
  const abc = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return "CH-" + Array.from({ length: 4 }, () => abc[randomInt(abc.length)]).join("");
}

/** Elegir ganador: le llega el premio con un código para mostrar en la barra. */
export async function pickWinner(entryId: string) {
  const { tenant } = await admin();
  const e = await db.chamuEntry.findFirst({ where: { id: entryId, tenantId: tenant.id } });
  if (!e || e.winner) return;
  await db.chamuEntry.update({ where: { id: e.id }, data: { winner: true, voucherCode: voucherCode() } });
  await notifyChannel(chamuPersonChannel(tenant.id, e.profileId));
  await notifyChannel(chamuLobbyChannel(tenant.id));
  refreshRetos(tenant.slug);
}

/** Pasar una foto a la pantalla gigante (reemplaza a la que estaba) o sacarla. */
export async function setEntryOnScreen(entryId: string, on: boolean) {
  const { tenant } = await admin();
  const e = await db.chamuEntry.findFirst({ where: { id: entryId, tenantId: tenant.id } });
  if (!e) return;
  await db.$transaction([
    db.chamuEntry.updateMany({ where: { tenantId: tenant.id, onScreen: true }, data: { onScreen: false } }),
    ...(on ? [db.chamuEntry.update({ where: { id: e.id }, data: { onScreen: true } })] : []),
  ]);
  await notifyScreen(tenant.id);
  await notifyChannel(chamuPersonChannel(tenant.id, e.profileId));
  refreshRetos(tenant.slug);
}

/** Borrar una foto que no corresponde. */
export async function deleteEntry(entryId: string) {
  const { tenant } = await admin();
  const e = await db.chamuEntry.findFirst({ where: { id: entryId, tenantId: tenant.id } });
  if (!e) return;
  await db.chamuEntry.delete({ where: { id: e.id } });
  if (e.onScreen) await notifyScreen(tenant.id);
  await notifyChannel(chamuPersonChannel(tenant.id, e.profileId));
  refreshRetos(tenant.slug);
}

/** El personal marca el premio como entregado. */
export async function redeemVoucher(entryId: string) {
  const { tenant } = await admin();
  const e = await db.chamuEntry.findFirst({ where: { id: entryId, tenantId: tenant.id, winner: true, redeemedAt: null } });
  if (!e) return;
  await db.chamuEntry.update({ where: { id: e.id }, data: { redeemedAt: new Date() } });
  await notifyChannel(chamuPersonChannel(tenant.id, e.profileId));
  refreshRetos(tenant.slug);
}

// ─────────────────────────────────────────────────────────────
// Abrir, pausar, cerrar y horario
// ─────────────────────────────────────────────────────────────

/** Pausar (nadie puede escribir, se guarda todo), reanudar/abrir, o cerrar la noche (se borra todo y nadie puede entrar). */
export async function setChamuState(state: "OPEN" | "PAUSED" | "CLOSED") {
  const { tenant } = await requireTenantRole(ADMIN_ROLES, "MURO");
  if (!["OPEN", "PAUSED", "CLOSED"].includes(state)) return;
  const s = await db.tenantSettings.findUnique({ where: { tenantId: tenant.id }, select: { chamuWallId: true } });
  if (state === "CLOSED") await wipeNight(tenant.id, s?.chamuWallId ?? null);
  await db.tenantSettings.upsert({
    where: { tenantId: tenant.id },
    update: { chamuState: state, chamuStateAt: new Date() },
    create: { tenantId: tenant.id, chamuState: state },
  });
  await notifyStatus(tenant.id, s?.chamuWallId ?? null);
  revalidatePath("/chamu/panel");
  revalidatePath(`/chamu/${tenant.slug}`, "layout");
}

/** Horario automático: abre y cierra solo todos los días. Vacío = sin horario (se maneja a mano). */
export async function saveChamuSchedule(_: ActionState, formData: FormData): Promise<ActionState> {
  const { tenant, demo } = await requireTenantRole(ADMIN_ROLES, "MURO");
  if (demo) return fail("En la demo no se puede cambiar esto.");
  const on = formData.get("on") === "1";
  const open = String(formData.get("open") ?? "");
  const close = String(formData.get("close") ?? "");
  if (on && (!validTime(open) || !validTime(close))) return fail("Elegí la hora de apertura y la de cierre");
  if (on && open === close) return fail("La apertura y el cierre no pueden ser a la misma hora");
  const s = await db.tenantSettings.upsert({
    where: { tenantId: tenant.id },
    update: { chamuOpenTime: on ? open : null, chamuCloseTime: on ? close : null, chamuStateAt: new Date() },
    create: { tenantId: tenant.id, chamuOpenTime: on ? open : null, chamuCloseTime: on ? close : null },
    select: { chamuWallId: true },
  });
  await notifyStatus(tenant.id, s.chamuWallId);
  revalidatePath("/chamu/panel");
  revalidatePath(`/chamu/${tenant.slug}`, "layout");
  return success(on ? `Listo: abre a las ${open} y cierra a las ${close}, todos los días` : "Horario quitado: lo abrís y cerrás vos");
}

/** Guarda dónde está el local (el dueño lo toca parado en el local). */
export async function saveChamuLocation(lat: number, lng: number): Promise<{ ok?: string; error?: string }> {
  const { tenant, demo } = await requireTenantRole(ADMIN_ROLES, "MURO");
  if (demo) return { error: "En la demo no se puede cambiar esto." };
  if (!validCoords(lat, lng)) return { error: "No pudimos leer la ubicación. Probá de nuevo." };
  await db.tenantSettings.upsert({
    where: { tenantId: tenant.id },
    update: { chamuLat: lat, chamuLng: lng },
    create: { tenantId: tenant.id, chamuLat: lat, chamuLng: lng },
  });
  revalidatePath("/chamu/panel");
  return { ok: "Ubicación del local guardada" };
}

/** "Solo gente en el local": prender o apagar (hace falta la ubicación guardada). */
export async function setChamuGeo(on: boolean): Promise<{ ok?: string; error?: string }> {
  const { tenant, demo } = await requireTenantRole(ADMIN_ROLES, "MURO");
  if (demo) return { error: "En la demo no se puede cambiar esto." };
  const s = await db.tenantSettings.findUnique({ where: { tenantId: tenant.id }, select: { chamuLat: true, chamuWallId: true } });
  if (on && s?.chamuLat == null) return { error: "Primero guardá la ubicación del local." };
  await db.tenantSettings.update({ where: { tenantId: tenant.id }, data: { chamuGeo: on } });
  if (s?.chamuWallId) await notifyChannel(wallChannel(tenant.id, s.chamuWallId));
  revalidatePath("/chamu/panel");
  revalidatePath(`/chamu/${tenant.slug}`, "layout");
  return { ok: on ? "Listo: solo entra gente que está en el local" : "Listo: entra cualquiera con el QR" };
}
