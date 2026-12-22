"use client";

import { useState } from "react";
import { Camera, Trash2 } from "lucide-react";
import { cn } from "@/lib/format";
import { ChamuCamera } from "./camera";
import { AVATARS, Avatar, pop } from "./ui";

export type ProfileDraft = { name: string; bio: string; photo: string | null; avatar: number };

/** Apodo, frase, foto (opcional) o color del cubo. Se usa al entrar y al editar el perfil. */
export function ProfileFields({ value, onChange }: { value: ProfileDraft; onChange: (v: ProfileDraft) => void }) {
  const [camera, setCamera] = useState(false);
  const set = (patch: Partial<ProfileDraft>) => onChange({ ...value, ...patch });

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4">
        <Avatar photo={value.photo} avatar={value.avatar} name={value.name || "?"} size={84} className="shadow-[4px_4px_0_#fcee21]" />
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setCamera(true)} className={cn(pop, "inline-flex items-center gap-1.5 rounded-lg bg-chamu px-3 py-2 text-sm font-extrabold text-black shadow-[3px_3px_0_#fff]")}>
              <Camera className="size-4" aria-hidden /> {value.photo ? "Otra foto" : "Sacarme una foto"}
            </button>
            {value.photo && (
              <button type="button" onClick={() => set({ photo: null })} aria-label="Sacar la foto" className="rounded-lg border-2 border-white/30 p-2 text-white/80">
                <Trash2 className="size-4" aria-hidden />
              </button>
            )}
          </div>
          {!value.photo && (
            <div className="flex gap-2" role="radiogroup" aria-label="Color del cubo">
              {AVATARS.map((c, i) => (
                <button
                  key={c}
                  type="button"
                  role="radio"
                  aria-checked={value.avatar === i}
                  aria-label={`Color ${i + 1}`}
                  onClick={() => set({ avatar: i })}
                  style={{ background: c }}
                  className={cn("size-8 rounded-lg border-[3px] border-black", value.avatar === i && "ring-[3px] ring-white")}
                />
              ))}
            </div>
          )}
          <p className="text-xs text-white/60">La foto es opcional: si no, aparecés con tu cubo.</p>
        </div>
      </div>

      <label className="block">
        <span className="mb-1.5 block text-sm font-bold">¿Cómo querés aparecer?</span>
        <input
          value={value.name}
          onChange={(e) => set({ name: e.target.value })}
          placeholder="Tu apodo"
          maxLength={20}
          required
          autoComplete="nickname"
          className="h-12 w-full rounded-xl border-[3px] border-black bg-white px-4 text-base font-semibold text-black"
        />
      </label>
      <label className="block">
        <span className="mb-1.5 block text-sm font-bold">
          Una frase <span className="font-medium text-white/60">(opcional)</span>
        </span>
        <input
          value={value.bio}
          onChange={(e) => set({ bio: e.target.value })}
          placeholder="Ej: Vengo por el fernet 🍹"
          maxLength={60}
          className="h-12 w-full rounded-xl border-[3px] border-black bg-white px-4 text-base text-black"
        />
      </label>

      {camera && (
        <ChamuCamera
          onClose={() => setCamera(false)}
          onShot={(photo) => {
            set({ photo });
            setCamera(false);
          }}
        />
      )}
    </div>
  );
}
