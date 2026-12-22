"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { fail, type ActionState } from "@/lib/actions";
import { requestPasswordReset, resetPassword } from "@/lib/auth/password-reset";
import { PASSWORD_MIN } from "@/lib/password-rules";

const emailSchema = z.object({ email: z.string().trim().email("Escribí un email válido").max(200) });

/** Pide el link por email. La respuesta es siempre la misma, tenga cuenta o no. */
export async function requestResetAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = emailSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail(parsed.error);
  await requestPasswordReset(parsed.data.email);
  return { ok: "sent", at: Date.now() };
}

const newPassword = z
  .object({
    password: z.string().min(PASSWORD_MIN, `Mínimo ${PASSWORD_MIN} caracteres`).max(100),
    repeat: z.string(),
  })
  .refine((d) => d.password === d.repeat, { path: ["repeat"], message: "No coinciden" });

/** Guarda la contraseña nueva desde el link y vuelve a entrar. */
export async function resetPasswordAction(token: string, _: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = newPassword.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail(parsed.error);
  if (!(await resetPassword(token, parsed.data.password))) {
    return { error: "Este link ya se usó o venció. Pedí uno nuevo." };
  }
  redirect("/login?clave=nueva");
}
