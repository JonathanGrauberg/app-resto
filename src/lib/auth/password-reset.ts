import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { hashSecret, verifySecret } from "@/lib/auth/password";
import { baseUrl } from "@/lib/base-url";
import { BRAND } from "@/lib/brand";
import { db } from "@/lib/db";
import { bookingEmail, sendEmail } from "@/lib/email";

/**
 * Contraseña olvidada y cambio de contraseña (solo cuentas con email: dueños y encargados).
 * - El link vence en 1 hora y sirve una sola vez; se guarda solo el hash del token.
 * - Al elegir una contraseña nueva se cierran todas las sesiones abiertas y se avisa por email.
 * - Nunca se dice si un email tiene cuenta o no.
 */

export { PASSWORD_MIN } from "@/lib/password-rules";
const LINK_MINUTES = 60;
/** Links pedidos por cuenta en la última hora (para que no se use para llenar casillas). */
const MAX_LINKS_PER_HOUR = 3;

const hash = (token: string) => createHash("sha256").update(token).digest("hex");

/** Manda el link si el email tiene cuenta con contraseña. Siempre termina igual, para no revelar nada. */
export async function requestPasswordReset(rawEmail: string) {
  const email = rawEmail.trim().toLowerCase();
  const user = await db.user.findFirst({
    where: { email: { equals: email, mode: "insensitive" }, passwordHash: { not: null } },
    select: { id: true, name: true, email: true },
  });
  if (!user?.email) return;

  const since = new Date(Date.now() - 60 * 60 * 1000);
  const recent = await db.passwordReset.count({ where: { userId: user.id, createdAt: { gt: since } } });
  if (recent >= MAX_LINKS_PER_HOUR) return;

  const token = randomBytes(32).toString("base64url");
  await db.passwordReset.create({
    data: { userId: user.id, tokenHash: hash(token), expiresAt: new Date(Date.now() + LINK_MINUTES * 60 * 1000) },
  });
  const url = `${await baseUrl()}/login/recuperar/${token}`;
  const sent = await sendEmail({
    to: user.email,
    fromName: BRAND.name,
    subject: `Elegí tu nueva contraseña de ${BRAND.name}`,
    html: bookingEmail({
      venue: BRAND.name,
      title: "Contraseña nueva",
      intro: `Hola ${user.name}: pediste cambiar la contraseña de ${BRAND.name}. Tocá el botón para elegir una nueva.`,
      lines: [["Vence", "en 1 hora"]],
      link: { href: url, label: "Elegir contraseña nueva" },
      footer: "Si no lo pediste vos, ignorá este email: tu contraseña sigue igual.",
    }),
  });
  // En local, sin clave de Resend, el link se ve en la consola para poder probarlo.
  if ("skipped" in sent && process.env.NODE_ENV !== "production") console.info(`[recuperar contraseña] ${user.email}: ${url}`);
}

/** El link sirve si existe, no se usó y no venció. */
export async function findValidReset(token: string) {
  const reset = await db.passwordReset.findUnique({
    where: { tokenHash: hash(token) },
    select: { id: true, userId: true, usedAt: true, expiresAt: true, user: { select: { email: true } } },
  });
  if (!reset || reset.usedAt || reset.expiresAt < new Date()) return null;
  return reset;
}

/** Guarda la contraseña nueva desde el link: lo marca usado, borra los otros links y cierra todas las sesiones. */
export async function resetPassword(token: string, password: string) {
  const reset = await findValidReset(token);
  if (!reset) return false;
  const passwordHash = await hashSecret(password);
  const done = await db.$transaction(async (tx) => {
    const { count } = await tx.passwordReset.updateMany({ where: { id: reset.id, usedAt: null }, data: { usedAt: new Date() } });
    if (count !== 1) return false;
    await tx.user.update({ where: { id: reset.userId }, data: { passwordHash } });
    await tx.passwordReset.deleteMany({ where: { userId: reset.userId, id: { not: reset.id } } });
    await tx.authSession.deleteMany({ where: { userId: reset.userId } });
    return true;
  });
  if (done) await notifyPasswordChanged(reset.userId);
  return done;
}

/** Cambiar la contraseña estando adentro: pide la actual y cierra las demás sesiones (no esta). */
export async function changePassword(userId: string, sessionId: string, current: string, next: string) {
  const user = await db.user.findUnique({ where: { id: userId }, select: { passwordHash: true } });
  if (!user?.passwordHash || !(await verifySecret(current, user.passwordHash))) return false;
  await db.$transaction([
    db.user.update({ where: { id: userId }, data: { passwordHash: await hashSecret(next) } }),
    db.passwordReset.deleteMany({ where: { userId } }),
    db.authSession.deleteMany({ where: { userId, id: { not: sessionId } } }),
  ]);
  await notifyPasswordChanged(userId);
  return true;
}

/** Aviso de seguridad: si no fue la persona, que nos avise. */
async function notifyPasswordChanged(userId: string) {
  const user = await db.user.findUnique({ where: { id: userId }, select: { name: true, email: true } });
  if (!user?.email) return;
  const when = new Date().toLocaleString("es-AR", { dateStyle: "long", timeStyle: "short", timeZone: "America/Argentina/Buenos_Aires" });
  await sendEmail({
    to: user.email,
    fromName: BRAND.name,
    subject: `Cambiaste tu contraseña de ${BRAND.name}`,
    html: bookingEmail({
      venue: BRAND.name,
      title: "Tu contraseña cambió",
      intro: `Hola ${user.name}: la contraseña de tu cuenta se cambió recién. Por seguridad cerramos las sesiones abiertas en otros equipos.`,
      lines: [["Cuándo", when]],
      footer: "Si no fuiste vos, pedí una contraseña nueva desde “¿Te olvidaste la contraseña?” en la pantalla de entrar y avisanos.",
    }),
  });
}
