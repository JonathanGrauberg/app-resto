"use client";

import { Button } from "@/components/ui/button";
import { Field, FormError, Input } from "@/components/ui/field";
import { PASSWORD_MIN_HINT } from "@/lib/password-rules";
import { useFormAction } from "@/lib/use-form-action";
import { resetPasswordAction } from "../actions";

export function ResetForm({ token, email }: { token: string; email: string }) {
  const [state, action, pending] = useFormAction(resetPasswordAction.bind(null, token), undefined);
  const fe = state?.fieldErrors ?? {};

  return (
    <form onSubmit={action} className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold">Elegí tu contraseña nueva</h1>
        <p className="mt-1 text-sm text-muted">
          Para <strong>{email}</strong>. Al guardarla se cierran las sesiones abiertas en otros equipos.
        </p>
      </div>
      {/* Para que el gestor de contraseñas la guarde con el email correcto. */}
      <input type="email" name="username" value={email} autoComplete="username" readOnly hidden />
      <Field label="Contraseña nueva" htmlFor="password" hint={PASSWORD_MIN_HINT} error={fe.password}>
        <Input id="password" name="password" type="password" autoComplete="new-password" required />
      </Field>
      <Field label="Repetila" htmlFor="repeat" error={fe.repeat}>
        <Input id="repeat" name="repeat" type="password" autoComplete="new-password" required />
      </Field>
      <FormError message={state?.fieldErrors ? undefined : state?.error} />
      <Button type="submit" className="w-full" size="lg" disabled={pending}>
        {pending ? "Guardando…" : "Guardar contraseña"}
      </Button>
    </form>
  );
}
