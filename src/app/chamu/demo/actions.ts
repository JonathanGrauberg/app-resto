"use server";

import { redirect } from "next/navigation";
import { fail, type ActionState } from "@/lib/actions";
import { clientIpHash } from "@/lib/auth/devices";
import { ADMIN_ROLES } from "@/lib/auth/permissions";
import { createSession } from "@/lib/auth/session";
import { refreshChamuDemo } from "@/lib/chamu/demo";
import { db } from "@/lib/db";

const MAX_FAILURES = 10;
const LOCK_MINUTES = 15;

/** Entrar a la demo de Chamu con el código que le pasamos a quien la pidió. Frena 15 min a los 10 intentos fallidos. */
export async function enterChamuDemo(_: ActionState, formData: FormData): Promise<ActionState> {
  const pin = String(formData.get("pin") ?? "").replace(/\D/g, "");
  const demo = await db.tenantSettings.findFirst({
    where: { chamuDemoPin: { not: null }, tenant: { active: true } },
    select: { tenantId: true, chamuDemoPin: true },
  });
  if (!demo) return fail("La demo no está disponible ahora. Escribinos y te la mostramos.");

  const id = { tenantId: demo.tenantId, ipHash: await clientIpHash() };
  const key = { tenantId_ipHash: id };
  const lock = await db.staffLoginLock.findUnique({ where: key });
  if (lock?.lockedUntil && lock.lockedUntil > new Date()) return fail(`Demasiados intentos. Probá de nuevo en ${LOCK_MINUTES} minutos.`);

  if (pin.length !== 6 || pin !== demo.chamuDemoPin) {
    const l = await db.staffLoginLock.upsert({ where: key, create: { ...id, failures: 1 }, update: { failures: { increment: 1 } } });
    if (l.failures >= MAX_FAILURES) {
      await db.staffLoginLock.update({ where: key, data: { failures: 0, lockedUntil: new Date(Date.now() + LOCK_MINUTES * 60_000) } });
    }
    return fail("Ese código no es. Revisalo o pedinos uno nuevo.");
  }
  await db.staffLoginLock.deleteMany({ where: id });

  const owner = await db.membership.findFirst({
    where: { tenantId: demo.tenantId, active: true, role: { in: [...ADMIN_ROLES] } },
    orderBy: { createdAt: "asc" },
    select: { id: true, userId: true },
  });
  if (!owner) return fail("La demo no está disponible ahora. Escribinos y te la mostramos.");

  await refreshChamuDemo(demo.tenantId);
  await createSession({ userId: owner.userId, tenantId: demo.tenantId, membershipId: owner.id, kind: "demo" });
  redirect("/chamu/panel");
}
