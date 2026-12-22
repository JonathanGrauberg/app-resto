"use client";

import { cn } from "@/lib/format";
import { useFormAction } from "@/lib/use-form-action";
import { enterChamuDemo } from "./actions";

export function DemoPinForm() {
  const [state, action, pending] = useFormAction(enterChamuDemo, undefined);
  return (
    <form onSubmit={action} className="space-y-4">
      <label className="block">
        <span className="mb-1.5 block text-sm font-bold">Código de 6 números</span>
        <input
          name="pin"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]{6}"
          maxLength={6}
          required
          autoFocus
          placeholder="••••••"
          className="w-full rounded-xl border-[3px] border-black bg-white px-4 py-3 text-center text-3xl font-black tracking-[0.4em] text-black shadow-[4px_4px_0_#fcee21] outline-none placeholder:text-black/25 focus:shadow-[4px_4px_0_#ff6fb1]"
        />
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
        {pending ? "Entrando…" : "Ver la demo"}
      </button>
    </form>
  );
}
