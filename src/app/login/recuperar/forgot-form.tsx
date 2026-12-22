"use client";

import { MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormError, Input, Label } from "@/components/ui/field";
import { useFormAction } from "@/lib/use-form-action";
import { requestResetAction } from "./actions";

export function ForgotForm() {
  const [state, action, pending] = useFormAction(requestResetAction, undefined);

  if (state?.ok) {
    return (
      <div className="space-y-3 text-center">
        <MailCheck className="mx-auto size-10 text-brand" aria-hidden />
        <h1 className="text-xl font-semibold">Revisá tu email</h1>
        <p className="text-sm text-muted">
          Si ese email tiene cuenta, en unos minutos te llega un link para elegir una contraseña nueva. Vence en 1 hora. Fijate también en spam.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={action} className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold">¿Te olvidaste la contraseña?</h1>
        <p className="mt-1 text-sm text-muted">Escribí tu email y te mandamos un link para elegir una nueva.</p>
      </div>
      <div>
        <Label htmlFor="email">Email</Label>
        <Input id="email" name="email" type="email" autoComplete="email" required />
        {state?.fieldErrors?.email && <p className="mt-1 text-sm text-danger">{state.fieldErrors.email}</p>}
      </div>
      <FormError message={state?.fieldErrors ? undefined : state?.error} />
      <Button type="submit" className="w-full" size="lg" disabled={pending}>
        {pending ? "Mandando…" : "Mandame el link"}
      </Button>
      <p className="text-xs text-muted">¿Sos del personal y entrás con PIN? El PIN te lo cambia el encargado desde Personal.</p>
    </form>
  );
}
