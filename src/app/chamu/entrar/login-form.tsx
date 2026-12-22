"use client";

import Link from "next/link";
import { loginWithPassword } from "@/app/login/actions";
import { cn } from "@/lib/format";
import { useFormAction } from "@/lib/use-form-action";

const field =
  "w-full rounded-xl border-[3px] border-black bg-white px-4 py-3 text-base font-semibold text-black shadow-[4px_4px_0_#fcee21] outline-none placeholder:text-black/40 focus:shadow-[4px_4px_0_#ff6fb1]";

export function ChamuLoginForm() {
  const [state, action, pending] = useFormAction(loginWithPassword, undefined);

  return (
    <form onSubmit={action} className="space-y-4">
      <input type="hidden" name="via" value="chamu" />
      <label className="block">
        <span className="mb-1.5 block text-sm font-bold">Email</span>
        <input name="email" type="email" autoComplete="username" autoCapitalize="none" spellCheck={false} required className={field} />
      </label>
      <label className="block">
        <span className="mb-1.5 flex items-baseline justify-between text-sm font-bold">
          Contraseña
          <Link href="/login/recuperar" className="text-xs font-semibold text-chamu">
            ¿Te la olvidaste?
          </Link>
        </span>
        <input name="password" type="password" autoComplete="current-password" required className={field} />
      </label>
      {state?.error && (
        <p role="alert" className="rounded-xl border-[3px] border-black bg-pop-pink px-3 py-2 text-sm font-bold text-black">
          {state.error}
        </p>
      )}
      <button
        disabled={pending}
        className={cn(
          "w-full rounded-xl border-[3px] border-black bg-chamu px-4 py-3.5 text-lg font-black text-black shadow-[5px_5px_0_#fff] transition-transform active:translate-x-[3px] active:translate-y-[3px] active:shadow-[2px_2px_0_#fff] disabled:opacity-60",
        )}
      >
        {pending ? "Entrando…" : "Entrar"}
      </button>
    </form>
  );
}
