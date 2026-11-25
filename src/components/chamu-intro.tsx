"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/format";
import { CubeLayers, CUBE_OFFSET, CUBE_STEPS, CUBE_VIEWBOX, faceShift, smileShift } from "./chamu-mark";

/**
 * Entrada de la landing de Chamu: el cubo aparece, mira hacia las cuatro diagonales,
 * se corre a la izquierda y "CHAMU" sale de adentro del cubo, de izquierda a derecha.
 * Con "reducir movimiento" se muestra el logo armado de una.
 */

const { x: X, y: Y } = CUBE_OFFSET;
/** Hacia dónde se ve el volumen en cada pose (el cubo mira hacia el lado contrario). */
const POSES = [
  { x: X, y: Y }, // arriba a la derecha (como en el logo)
  { x: -X, y: Y }, // arriba a la izquierda
  { x: -X, y: -Y }, // abajo a la izquierda
  { x: X, y: -Y }, // abajo a la derecha
  { x: X, y: Y }, // vuelve
];
const POP_MS = 450;
const MOVE_MS = 380;
const HOLD_MS = 240;

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

export function ChamuIntro({ className, onDone }: { className?: string; onDone?: () => void }) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [phase, setPhase] = useState<"cube" | "word">("cube");
  const doneRef = useRef(onDone);

  useEffect(() => {
    doneRef.current = onDone;
  }, [onDone]);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const finish = () => {
      setPhase("word");
      doneRef.current?.();
    };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      svg.style.transform = "none";
      svg.style.opacity = "1";
      finish();
      return;
    }

    const layers = (name: string) => Array.from(svg.querySelectorAll<SVGPathElement>(`[data-layer="${name}"] path`));
    const outline = layers("outline");
    const body = layers("body");
    const face = svg.querySelector<SVGPathElement>('[data-layer="face"]');
    const smile = svg.querySelector<SVGPathElement>('[data-layer="smile"]');
    const pose = (x: number, y: number) => {
      for (let i = 0; i <= CUBE_STEPS; i++) {
        const t = `translate(${(x * i) / CUBE_STEPS} ${(y * i) / CUBE_STEPS})`;
        outline[i]?.setAttribute("transform", t);
        body[i]?.setAttribute("transform", t);
      }
      const f = faceShift(x, y);
      const s = smileShift(x, y);
      face?.setAttribute("transform", `translate(${f.x} ${f.y})`);
      smile?.setAttribute("transform", `translate(${s.x} ${s.y})`);
    };

    const segment = MOVE_MS + HOLD_MS;
    const total = POP_MS + HOLD_MS + segment * (POSES.length - 1);
    let start = 0;
    let raf = 0;
    let finished = false;
    const end = () => {
      if (finished) return;
      finished = true;
      cancelAnimationFrame(raf);
      svg.style.opacity = "1";
      svg.style.transform = "none";
      pose(X, Y);
      finish();
    };
    // Seguro: si la pestaña está en segundo plano o algo frena la animación, igual se muestra todo.
    const fallback = window.setTimeout(end, total + 1500);
    const tick = (now: number) => {
      if (!start) start = now;
      const el = now - start;
      // Aparece: crece con un rebote chiquito.
      const p = Math.min(el / POP_MS, 1);
      const back = 1 + 2.2 * (p - 1) ** 3 + 1.2 * (p - 1) ** 2;
      svg.style.opacity = String(Math.min(p * 2, 1));
      svg.style.transform = `scale(${0.4 + 0.6 * back})`;
      // Mira hacia cada diagonal.
      const k = Math.max(0, el - POP_MS - HOLD_MS);
      const i = Math.min(Math.floor(k / segment), POSES.length - 2);
      const t = ease(Math.min((k - i * segment) / MOVE_MS, 1));
      const a = POSES[i];
      const b = POSES[i + 1];
      pose(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t);
      if (el < total) raf = requestAnimationFrame(tick);
      else end();
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(fallback);
    };
  }, []);

  const word = phase === "word";
  return (
    <div
      className={cn("grid items-center transition-[grid-template-columns] duration-700 ease-out", className)}
      style={{ gridTemplateColumns: word ? "auto 1fr" : "auto 0fr" }}
      role="img"
      aria-label="Chamu"
    >
      {/* El cubo queda por encima: las letras salen de atrás de él. */}
      <svg ref={svgRef} viewBox={CUBE_VIEWBOX} className="relative z-10 h-full w-auto opacity-0" aria-hidden>
        <CubeLayers />
      </svg>
      <div className="min-w-0 overflow-hidden">
        <span
          className={cn(
            "-ml-[0.35em] block pl-[0.45em] text-[1em] leading-none font-black tracking-tight text-white transition-transform duration-700 ease-out",
            word ? "translate-x-0 delay-150" : "-translate-x-full",
          )}
          aria-hidden
        >
          CHAMU
        </span>
      </div>
    </div>
  );
}
