"use client";

import { Button } from "@/components/ui/button";
import { Field, FormError, FormSuccess, Input } from "@/components/ui/field";
import { PASSWORD_MIN_HINT } from "@/lib/password-rules";
import { useFormAction } from "@/lib/use-form-action";
import { changePasswordAction } from "./actions";

export function ChangePasswordForm({ email }: { email: string }) {
  const [state, action, pending] = useFormAction(changePasswordAction, undefined);
  const fe = state?.fieldErrors ?? {};

  return (
    // `key`: al guardar con éxito (cambia `at`) los campos se vuelven a crear vacíos.
    <form key={state?.at ?? 0} onSubmit={action} className="space-y-4">
      <h2 className="font-medium">Cambiar contraseña</h2>
      <input type="email" name="username" value={email} autoComplete="username" readOnly hidden />
      <Field label="Contraseña actual" htmlFor="current" error={fe.current}>
        <Input id="current" name="current" type="password" autoComplete="current-password" required />
      </Field>
      <Field label="Contraseña nueva" htmlFor="password" hint={PASSWORD_MIN_HINT} error={fe.password}>
        <Input id="password" name="password" type="password" autoComplete="new-password" required />
      </Field>
      <Field label="Repetila" htmlFor="repeat" error={fe.repeat}>
        <Input id="repeat" name="repeat" type="password" autoComplete="new-password" required />
      </Field>
      <FormError message={state?.fieldErrors ? undefined : state?.error} />
      <FormSuccess message={state?.ok} />
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Guardando…" : "Guardar contraseña nueva"}
      </Button>
    </form>
  );
}
