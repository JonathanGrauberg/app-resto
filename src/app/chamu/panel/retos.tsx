"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { Monitor, MonitorOff, Pause, Play, Trash2, Trophy, X } from "lucide-react";
import { cn } from "@/lib/format";
import { useFormAction } from "@/lib/use-form-action";
import { chamuPixel } from "../fonts";
import { createChallenge, deleteChallenge, deleteEntry, pickWinner, redeemVoucher, setChallengeActive, setEntryOnScreen } from "./actions";
import { Help, Title, box, btn } from "./panel";

const pixel = chamuPixel.className;

/** Ideas para armar un reto con un toque. */
const IDEAS = [
  "Foto con alguien vestido de rojo",
  "Selfie con el cartel del bar",
  "Brindis con alguien que conociste en Chamu",
  "La mejor foto grupal de la noche",
  "Foto con el trago más lindo",
  "Imitá la cara del cubo de Chamu 😁",
];
const PRIZES = ["Un trago gratis", "2x1 en tragos", "Una ronda de shots", "Postre de regalo", "10% de descuento"];

type Entry = { id: string; name: string; photo: string; winner: boolean; code: string | null; redeemed: boolean; onScreen: boolean; at: string; votes: number };
type Challenge = { id: string; title: string; prize: string | null; active: boolean; publicVote: boolean; entries: Entry[] };

export function RetosCard({ challenges, screen }: { challenges: Challenge[]; screen: boolean }) {
  const toDeliver = challenges.flatMap((c) => c.entries.filter((e) => e.winner && !e.redeemed).map((e) => ({ ...e, prize: c.prize, title: c.title })));

  return (
    <section className={cn(box, "bg-[#ff8a3d] p-5 text-black")}>
      <Title help="Armás un reto, la gente saca la foto con su celular y te llega acá. Elegís al ganador: le aparece un código para cobrar el premio en la barra. Si querés, pasás la foto por la pantalla gigante.">
        <Trophy className="size-4" aria-hidden /> RETOS
      </Title>

      {toDeliver.length > 0 && (
        <div className="mb-5 rounded-2xl border-[3px] border-black bg-chamu p-4">
          <p className="mb-2 flex items-center gap-1.5 text-sm font-black">
            Premios para entregar
            <Help>Cuando el ganador pida su premio, fijate que el código de su celular sea el mismo y tocá “Entregado”.</Help>
          </p>
          <ul className="space-y-2">
            {toDeliver.map((v) => (
              <Voucher key={v.id} id={v.id} code={v.code} name={v.name} prize={v.prize} title={v.title} />
            ))}
          </ul>
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-[340px_1fr] lg:items-start">
        <NewChallenge />
        <div className="space-y-4">
          {challenges.length === 0 ? (
            <p className="rounded-2xl border-[3px] border-dashed border-black/40 p-5 text-sm font-bold">
              Todavía no hay retos. Elegí una idea de la izquierda y publicalo: aparece al instante en el Chamu de todos.
            </p>
          ) : (
            challenges.map((c) => <ChallengeBlock key={c.id} c={c} screen={screen} />)
          )}
        </div>
      </div>
    </section>
  );
}

function Voucher({ id, code, name, prize, title }: { id: string; code: string | null; name: string; prize: string | null; title: string }) {
  const [pending, start] = useTransition();
  return (
    <li className="flex flex-wrap items-center gap-3 rounded-xl border-[3px] border-black bg-white p-2.5">
      <span className={cn(pixel, "rounded-lg border-2 border-black bg-pop-cream px-2 py-1.5 text-xs tracking-widest")}>{code}</span>
      <span className="min-w-0 flex-1 text-sm">
        <b>{name}</b> · {prize ?? "Premio"} <span className="text-black/50">({title})</span>
      </span>
      <button disabled={pending} onClick={() => start(() => redeemVoucher(id))} className={cn(btn, "bg-pop-teal px-3 py-1.5 text-sm shadow-[2px_2px_0_#000]")}>
        Entregado ✓
      </button>
    </li>
  );
}

function NewChallenge() {
  const [state, action, pending] = useFormAction(createChallenge, undefined);
  const title = useRef<HTMLInputElement>(null);
  const prize = useRef<HTMLInputElement>(null);
  const form = useRef<HTMLFormElement>(null);
  // Publicado: se vacía para armar el siguiente.
  const okAt = state?.ok ? state.at : undefined;
  useEffect(() => {
    if (okAt) form.current?.reset();
  }, [okAt]);
  const field = "w-full rounded-xl border-[3px] border-black bg-white px-3 py-2.5 font-semibold outline-none focus:shadow-[3px_3px_0_#fcee21]";
  const chip = "rounded-full border-2 border-black bg-white/70 px-2.5 py-1 text-xs font-bold hover:bg-white";

  return (
    <form
      ref={form}
      onSubmit={action}
      className="space-y-3 rounded-2xl border-[3px] border-black bg-pop-cream p-4"
    >
      <p className="text-sm font-black">Nuevo reto</p>
      <input ref={title} name="title" required maxLength={80} placeholder="Ej. Foto con alguien de rojo" className={field} aria-label="Reto" />
      <div className="flex flex-wrap gap-1.5">
        {IDEAS.map((i) => (
          <button key={i} type="button" onClick={() => title.current && (title.current.value = i)} className={chip}>
            {i}
          </button>
        ))}
      </div>
      <input ref={prize} name="prize" maxLength={40} placeholder="Premio (opcional)" className={field} aria-label="Premio" />
      <div className="flex flex-wrap gap-1.5">
        {PRIZES.map((p) => (
          <button key={p} type="button" onClick={() => prize.current && (prize.current.value = p)} className={chip}>
            🎁 {p}
          </button>
        ))}
      </div>
      <fieldset>
        <legend className="mb-1.5 flex items-center gap-1.5 text-sm font-black">
          ¿Quién elige al ganador?
          <Help>
            Elige la casa: las fotos solo las ves vos y elegís la mejor. Vota la gente: todos en el Chamu ven las fotos y las votan; vos ves los votos y le das
            el premio (al más votado o al que quieras).
          </Help>
        </legend>
        <div className="grid grid-cols-2 gap-2">
          {(
            [
              ["house", "🏠 Elige la casa"],
              ["people", "❤️ Vota la gente"],
            ] as const
          ).map(([v, label]) => (
            <label key={v} className="cursor-pointer">
              <input type="radio" name="vote" value={v} defaultChecked={v === "house"} className="peer sr-only" />
              <span className="block rounded-xl border-[3px] border-black bg-white px-2 py-2 text-center text-sm font-black peer-checked:bg-chamu peer-checked:shadow-[3px_3px_0_#000] peer-focus-visible:outline-2">
                {label}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      {state?.error && <p className="rounded-lg bg-pop-pink px-3 py-2 text-sm font-bold">{state.error}</p>}
      {state?.ok && <p className="rounded-lg bg-chamu px-3 py-2 text-sm font-bold">✓ {state.ok}</p>}
      <button disabled={pending} className={cn(btn, "w-full bg-chamu")}>
        {pending ? "Publicando…" : "Publicar reto"}
      </button>
    </form>
  );
}

function ChallengeBlock({ c, screen }: { c: Challenge; screen: boolean }) {
  const [pending, start] = useTransition();
  const [big, setBig] = useState<Entry | null>(null);

  return (
    <div className={cn("rounded-2xl border-[3px] border-black bg-white p-4", !c.active && "opacity-70")}>
      <div className="flex flex-wrap items-start gap-2">
        <div className="mr-auto min-w-0">
          <p className="font-black">
            {c.title} {!c.active && <span className="ml-1 rounded-full bg-black px-2 py-0.5 text-[10px] text-white">PAUSADO</span>}
          </p>
          <p className="text-xs font-bold text-black/60">
            {c.prize ? `🎁 ${c.prize}` : "Sin premio"} · {c.entries.length} {c.entries.length === 1 ? "foto" : "fotos"} ·{" "}
            {c.publicVote ? "❤️ vota la gente" : "🏠 elige la casa"}
          </p>
        </div>
        <button
          disabled={pending}
          onClick={() => start(() => setChallengeActive(c.id, !c.active))}
          className="inline-flex items-center gap-1 rounded-lg border-2 border-black px-2.5 py-1 text-xs font-bold hover:bg-black/5"
        >
          {c.active ? <Pause className="size-3.5" aria-hidden /> : <Play className="size-3.5" aria-hidden />} {c.active ? "Pausar" : "Activar"}
        </button>
        <button
          disabled={pending}
          onClick={() => confirm(`¿Borrar el reto "${c.title}" y sus fotos?`) && start(() => deleteChallenge(c.id))}
          aria-label="Borrar reto"
          title="Borrar reto"
          className="rounded-lg p-1.5 text-[#d6005c] hover:bg-black/5"
        >
          <Trash2 className="size-4" aria-hidden />
        </button>
      </div>

      {c.entries.length === 0 ? (
        <p className="mt-3 text-sm font-semibold text-black/50">Todavía no llegaron fotos.</p>
      ) : (
        <>
          {c.publicVote && !c.entries.some((e) => e.winner) && c.entries[0]?.votes > 0 && (
            <button
              disabled={pending}
              onClick={() => start(() => pickWinner(c.entries[0].id))}
              className={cn(btn, "mt-3 bg-chamu px-3 py-1.5 text-sm shadow-[2px_2px_0_#000]")}
            >
              🏆 Premiar a la más votada ({c.entries[0].name}, {c.entries[0].votes} ❤️)
            </button>
          )}
          <ul className="mt-3 grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-3">
            {c.entries.map((e) => (
              <EntryTile key={e.id} e={e} screen={screen} votes={c.publicVote} onOpen={() => setBig(e)} />
            ))}
          </ul>
        </>
      )}

      {big && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4" role="dialog" aria-modal aria-label={`Foto de ${big.name}`} onClick={() => setBig(null)}>
          <div className="relative w-full max-w-lg" onClick={(ev) => ev.stopPropagation()}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={big.photo} alt={`Foto de ${big.name}`} className="w-full rounded-2xl border-[3px] border-black" />
            <p className="mt-2 text-center font-black text-white">
              {big.name} · {big.at}
            </p>
            <button onClick={() => setBig(null)} aria-label="Cerrar" className="absolute -top-3 -right-3 rounded-full border-[3px] border-black bg-chamu p-1.5">
              <X className="size-5" aria-hidden />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function EntryTile({ e, screen, votes, onOpen }: { e: Entry; screen: boolean; votes: boolean; onOpen: () => void }) {
  const [pending, start] = useTransition();
  return (
    <li className={cn("overflow-hidden rounded-xl border-[3px] border-black bg-pop-cream", e.winner && "shadow-[4px_4px_0_#fcee21]")}>
      <button onClick={onOpen} className="relative block w-full" aria-label={`Ver la foto de ${e.name} en grande`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={e.photo} alt="" className="aspect-square w-full object-cover" />
        {e.winner && <span className="absolute top-1.5 left-1.5 rounded-full border-2 border-black bg-chamu px-2 py-0.5 text-xs font-black">🏆 {e.code}</span>}
        {e.onScreen && (
          <span className="absolute top-1.5 right-1.5 rounded-full border-2 border-black bg-pop-pink p-1" title="En la pantalla">
            <Monitor className="size-3.5" aria-hidden />
          </span>
        )}
      </button>
      <div className="p-2">
        <p className="flex items-baseline gap-1 text-xs">
          <b className="truncate">{e.name}</b> <span className="shrink-0">· {e.at}</span>
          {votes && <span className="ml-auto shrink-0 font-black">❤️ {e.votes}</span>}
        </p>
        {!e.winner && (
          <button
            disabled={pending}
            onClick={() => start(() => pickWinner(e.id))}
            className="mt-1.5 w-full rounded-lg border-2 border-black bg-chamu px-2 py-1 text-xs font-black whitespace-nowrap hover:brightness-95"
          >
            🏆 Ganador
          </button>
        )}
        <div className="mt-1 flex gap-1">
          {screen && (
            <button
              disabled={pending}
              onClick={() => start(() => setEntryOnScreen(e.id, !e.onScreen))}
              title={e.onScreen ? "Sacar de la pantalla" : "Pasar a la pantalla gigante"}
              aria-label={e.onScreen ? "Sacar de la pantalla" : "Pasar a la pantalla gigante"}
              className={cn("flex-1 rounded-lg border-2 border-black px-2 py-1", e.onScreen ? "bg-pop-pink" : "bg-white hover:bg-black/5")}
            >
              {e.onScreen ? <MonitorOff className="mx-auto size-4" aria-hidden /> : <Monitor className="mx-auto size-4" aria-hidden />}
            </button>
          )}
          {!e.winner && (
            <button
              disabled={pending}
              onClick={() => confirm(`¿Borrar la foto de ${e.name}?`) && start(() => deleteEntry(e.id))}
              aria-label="Borrar foto"
              title="Borrar foto"
              className="flex-1 rounded-lg border-2 border-black bg-white px-2 py-1 text-[#d6005c] hover:bg-black/5"
            >
              <Trash2 className="mx-auto size-4" aria-hidden />
            </button>
          )}
        </div>
      </div>
    </li>
  );
}
