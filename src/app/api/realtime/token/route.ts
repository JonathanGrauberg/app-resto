import { NextResponse, type NextRequest } from "next/server";
import { getSession } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { readDiner } from "@/lib/diner";
import { currentProfile } from "@/lib/chamu/data";
import { chamuChatChannel, chamuLobbyChannel, chamuPersonChannel, chatChannel, createSubscribeToken, realtimeEnabled, staffChannel, tableChannel, wallChannel } from "@/lib/realtime/server";

/**
 * Permisos temporales de tiempo real (solo escuchar).
 *   ?scope=staff            → personal logueado: canal de su local
 *   ?scope=mesa&slug=<slug> → comensal con cookie de mesa: solo el canal de su mesa
 *   ?scope=muro&code=<code> → pantalla o invitados de un muro (código del QR o de la pantalla)
 *   ?scope=chat&code=<code> → quienes están en un chat abierto
 *   ?scope=chamu&slug=<slug> → persona en el Chamu del local: la lista de gente y sus avisos
 *   ?scope=chamuchat&slug=<slug>&code=<chatId> → una de las dos personas de un chat de Chamu
 * Si el tiempo real no está configurado responde { disabled: true } y la pantalla
 * usa actualización periódica.
 */
export async function GET(request: NextRequest) {
  if (!realtimeEnabled()) return NextResponse.json({ disabled: true });
  const scope = request.nextUrl.searchParams.get("scope");

  if (scope === "staff") {
    const session = await getSession();
    if (!session?.membership || !session.tenant) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    const token = await createSubscribeToken(`staff:${session.membership.id}`, [staffChannel(session.tenant.id)]);
    return NextResponse.json(token);
  }

  if (scope === "mesa") {
    const slug = request.nextUrl.searchParams.get("slug") ?? "";
    const tenant = await db.tenant.findUnique({ where: { slug }, select: { id: true, active: true } });
    if (!tenant?.active) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    const diner = await readDiner(tenant.id);
    if (!diner) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    const open = await db.tableSession.findFirst({
      where: { id: diner.sessionId, tenantId: tenant.id, status: { not: "CLOSED" } },
      select: { id: true },
    });
    if (!open) return NextResponse.json({ error: "La mesa ya se cerró" }, { status: 401 });
    const token = await createSubscribeToken(`comensal:${diner.dinerId}`, [tableChannel(tenant.id, open.id)]);
    return NextResponse.json(token);
  }

  if (scope === "muro") {
    const code = request.nextUrl.searchParams.get("code") ?? "";
    const wall = await db.wall.findFirst({ where: { OR: [{ code }, { screenToken: code }] }, select: { id: true, tenantId: true } });
    if (!wall) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    return NextResponse.json(await createSubscribeToken(`muro:${wall.id}`, [wallChannel(wall.tenantId, wall.id)]));
  }

  if (scope === "chat") {
    const code = request.nextUrl.searchParams.get("code") ?? "";
    const room = await db.chatRoom.findFirst({ where: { code, closedAt: null }, select: { id: true, tenantId: true } });
    if (!room) return NextResponse.json({ error: "El chat se cerró" }, { status: 401 });
    return NextResponse.json(await createSubscribeToken(`chat:${room.id}`, [chatChannel(room.tenantId, room.id)]));
  }

  if (scope === "chamu" || scope === "chamuchat") {
    const slug = request.nextUrl.searchParams.get("slug") ?? "";
    const tenant = await db.tenant.findUnique({ where: { slug }, select: { id: true, active: true } });
    if (!tenant?.active) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    const me = await currentProfile(tenant.id);
    if (!me || me.banned) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    if (scope === "chamu") {
      return NextResponse.json(await createSubscribeToken(`chamu:${me.id}`, [chamuLobbyChannel(tenant.id), chamuPersonChannel(tenant.id, me.id)]));
    }
    const code = request.nextUrl.searchParams.get("code") ?? "";
    const chat = await db.chamuChat.findFirst({ where: { id: code, tenantId: tenant.id, OR: [{ aId: me.id }, { bId: me.id }] }, select: { id: true } });
    if (!chat) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    return NextResponse.json(await createSubscribeToken(`chamu:${me.id}`, [chamuChatChannel(tenant.id, chat.id)]));
  }

  return NextResponse.json({ error: "scope inválido" }, { status: 400 });
}
