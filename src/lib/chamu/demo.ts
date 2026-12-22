import "server-only";
import { randomInt } from "node:crypto";
import { db } from "@/lib/db";
import { NIGHT_MS, pair } from "./data";

/** Gente inventada de la demo. Se rearma sola cada vez que alguien entra y ya no queda (los perfiles vencen a las 12 h). */
const PEOPLE = [
  { key: "sofi", name: "Sofi", bio: "Vine por el fernet, me quedo por la música 🎶", avatar: 0 },
  { key: "nacho", name: "Nacho", bio: "El de la camisa floreada 🌺", avatar: 1 },
  { key: "caro", name: "Caro", bio: "Cumple de mi amiga, mesa del fondo 🎂", avatar: 2 },
  { key: "lucho", name: "Lucho", bio: "Pregúntenme por el partido ⚽", avatar: 3 },
  { key: "meli", name: "Meli", bio: "Busco quien me gane al truco 🃏", avatar: 4 },
  { key: "tomi", name: "Tomi", bio: "Primera vez acá, ¿qué me recomiendan?", avatar: 1 },
] as const;

const KEY = (k: string) => `demo-${k}`;
const MIN = 60_000;

/** Código de 6 dígitos para la demo. */
export const newDemoPin = () => String(randomInt(0, 1_000_000)).padStart(6, "0");

/** Deja la demo con movimiento: gente conectada, likes, dos chats, un brindis esperando, un reporte y un reto. */
export async function refreshChamuDemo(tenantId: string) {
  const now = Date.now();
  // Si alguien la pausó o la cerró probando, la demo vuelve abierta.
  await db.tenantSettings.update({ where: { tenantId }, data: { chamuState: "OPEN", chamuOpenTime: null, chamuCloseTime: null } });
  const alive = await db.chamuProfile.count({
    where: { tenantId, guestKey: { startsWith: "demo-" }, banned: false, expiresAt: { gt: new Date(now + 2 * 3_600_000) } },
  });
  if (alive === PEOPLE.length) {
    // Siguen ahí: solo los marco como conectados.
    await db.chamuProfile.updateMany({ where: { tenantId, guestKey: { startsWith: "demo-" } }, data: { lastSeenAt: new Date() } });
    return;
  }

  await db.chamuProfile.deleteMany({ where: { tenantId, guestKey: { startsWith: "demo-" } } });
  const expiresAt = new Date(now + NIGHT_MS);
  const ids: Record<string, string> = {};
  for (const [i, p] of PEOPLE.entries()) {
    const row = await db.chamuProfile.create({
      data: {
        tenantId,
        guestKey: KEY(p.key),
        name: p.name,
        bio: p.bio,
        avatar: p.avatar,
        expiresAt,
        lastSeenAt: new Date(now - i * 3 * MIN),
        createdAt: new Date(now - (40 - i * 5) * MIN),
      },
    });
    ids[p.key] = row.id;
  }

  const likes: [string, string][] = [
    ["nacho", "sofi"], ["sofi", "nacho"], ["tomi", "caro"], ["caro", "tomi"], ["lucho", "caro"],
    ["meli", "sofi"], ["lucho", "meli"], ["sofi", "meli"], ["tomi", "meli"],
  ];
  await db.chamuLike.createMany({ data: likes.map(([a, b]) => ({ fromId: ids[a], toId: ids[b] })) });

  const chat = async (a: string, b: string, lines: [string, string][], minsAgo: number) => {
    const c = await db.chamuChat.create({
      data: { tenantId, ...pair(ids[a], ids[b]), createdAt: new Date(now - minsAgo * MIN), lastAt: new Date(now - 2 * MIN) },
    });
    await db.chamuMessage.createMany({
      data: lines.map(([from, text], i) => ({ chatId: c.id, fromId: ids[from], text, createdAt: new Date(now - (minsAgo - i * 2) * MIN) })),
    });
  };
  await chat("sofi", "nacho", [
    ["nacho", "¡Salud! 🥂 Me gustó tu frase"],
    ["sofi", "Jaja gracias, ¿esa camisa es en serio?"],
    ["nacho", "Es mi camisa de la suerte 🌺"],
    ["sofi", "Vamos a ver si funciona 😏"],
  ], 14);
  await chat("caro", "tomi", [
    ["tomi", "¡Feliz cumple a tu amiga! 🎂"],
    ["caro", "¡Gracias! Vení a la mesa del fondo a brindar"],
    ["tomi", "Voy en 5 🍻"],
  ], 10);

  await db.chamuInvite.create({ data: { fromId: ids.lucho, toId: ids.meli, brindis: true, createdAt: new Date(now - 4 * MIN) } });
  await db.chamuReport.create({
    data: { tenantId, fromId: ids.meli, toId: ids.lucho, reason: "Insiste aunque le dije que no", createdAt: new Date(now - 3 * MIN) },
  });

  const retos = await db.chamuChallenge.count({ where: { tenantId, active: true } });
  if (retos === 0) {
    await db.chamuChallenge.createMany({
      data: [
        { tenantId, title: "Foto con alguien vestido de rojo", prize: "Un trago gratis" },
        { tenantId, title: "Selfie con el cartel del bar", prize: "2x1 en tragos" },
      ],
    });
  }
}
