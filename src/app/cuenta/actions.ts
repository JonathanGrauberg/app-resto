"use server";

import { z } from "zod";
import { fail, success, type ActionState } from "@/lib/actions";
import { requireUser } from "@/lib/auth/guards";
import { changePassword } from "@/lib/auth/password-reset";
import { PASSWORD_MIN } from "@/lib/password-rules";

const schema = z
  .object({
    current: z.string().min(1, "Escribí tu contraseña actual"),
    password: z.string().min(PASSWORD_MIN, `Mínimo ${PASSWORD_MIN} caracteres`).max(100),
    repeat: z.string(),
  })
  .refine((d) => d.password === d.repeat, { path: ["repeat"], message: "No coinciden" })
  .refine((d) => d.password !== d.current, { path: ["password"], message: "Tiene que ser distinta de la actual" });

/** Cambiar la contraseña estando adentro (pide la actual). */
export async function changePasswordAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireUser();
  if (session.demo) return { error: "En la demo no se puede cambiar esto." };
  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail(parsed.error);
  const ok = await changePassword(session.user.id, session.id, parsed.data.current, parsed.data.password);
  if (!ok) return { error: "Revisá los campos marcados", fieldErrors: { current: "No es tu contraseña actual" } };
  return success("Listo, guardamos tu contraseña nueva. Cerramos las sesiones abiertas en otros equipos.");
}
