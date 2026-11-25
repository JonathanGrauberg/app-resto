import { cn } from "@/lib/format";

/**
 * Logo de Chamu (la app social que se suma a Yatay): el cubo amarillo con la sonrisa.
 * Se arma por capas a partir del SVG del style guide para poder girarlo (ver ChamuIntro):
 * - FACE: la cara amarilla.
 * - SMILE: la sonrisa negra con el ojo.
 * - El cuerpo negro es la cara repetida desde su lugar hasta OFFSET (el "volumen" del cubo).
 */
export const CHAMU_YELLOW = "#fcee21";
export const FACE_D =
  "M77.66,24.13h120.94c8.13,0,15.47-2,18.91,7.08,1.03,2.73,1.91,15,2.34,18.41l7.74,60.89,4.88,38.41c.65,5.09,2.3,13.35,2.25,18.5-.03,2.57-.89,5.35-2.68,7.27-.25.26-3.94,2.65-4.4,2.87-1.11.53-56.73.16-61.45.17l-57.39.16c-3.46,0-18.39.78-21.59-.33-.21-.07-2.86-1.73-3.06-1.91-.28-.25-2.25-3.19-2.49-3.63-1.31-2.51-4.89-41.05-5.13-43.28l-7.47-69.4c-.42-3.91-3.32-23.36-2.33-27.36,1.5-6.04,5.6-7.03,10.9-7.84Z";
export const SMILE_D =
  "M156.55,143.86c-.26-1.54-.51-4.42-.96-5.74-3.64-10.78-13.9-14.44-24.32-12.35-1.88.38-6.82,2.33-7.82,3.94-.02.03-.19,1.9-.2,2.05-.72,7.22,14.53,11.96,20.29,12.68,3.48.44,9.43.1,13.01-.57ZM113.31,101.96c14.57,7.58,26.38,13.01,43.24,13.01,1.8,0,5.05.25,6.73-.04,3.42-.59,7.59-1.03,10.87-1.87,2.29-.59,16.26-6.12,16.45-6.12,4.88-.03,7.11,2.77,6.7,7.46-.06.72-.98,3.1-1.23,3.91-2.73,8.64-8.17,16.24-15.33,21.82-16.52,12.85-36.38,12.18-54.07,2.45-1.3-.71-9.63-7.36-9.9-7.66-1.91-2.07-2.7-2.98-4.4-5.22-4.22-5.56-14.68-24.48-3.25-27.74.49-.14,3.44,0,4.21,0Z";

/** Hacia dónde se ve el volumen en el logo (el cubo "mira" arriba a la derecha). */
export const CUBE_OFFSET = { x: -41, y: 43 } as const;
/** Copias de la cara que forman el volumen. */
export const CUBE_STEPS = 16;
/** Borde negro alrededor de la cara y contorno amarillo (versión para fondo oscuro). */
export const BODY_STROKE = 34;
export const OUTLINE_STROKE = 51;
/** Lugar para que el cubo gire hacia cualquier diagonal sin cortarse. */
export const CUBE_VIEWBOX = "0 -45 302 292";
/** Recorte del logo quieto (mirando arriba a la derecha). */
const STATIC_VIEWBOX = "0 0 262.04 246.7";

/** Cuánto se corre cada capa según hacia dónde mira el cubo (en la pose del logo, nada). */
export const faceShift = (x: number, y: number) => ({ x: -(x - CUBE_OFFSET.x) * 0.05, y: -(y - CUBE_OFFSET.y) * 0.05 });
export const smileShift = (x: number, y: number) => ({ x: -(x - CUBE_OFFSET.x) * 0.16, y: -(y - CUBE_OFFSET.y) * 0.16 });

/** Las capas del cubo mirando hacia (x, y). Sirve igual para el logo quieto y como punto de partida de la animación. */
export function CubeLayers({ x = CUBE_OFFSET.x, y = CUBE_OFFSET.y, outline = true }: { x?: number; y?: number; outline?: boolean }) {
  const steps = Array.from({ length: CUBE_STEPS + 1 }, (_, i) => i / CUBE_STEPS);
  const f = faceShift(x, y);
  const s = smileShift(x, y);
  return (
    <>
      {outline && (
        <g data-layer="outline" fill={CHAMU_YELLOW} stroke={CHAMU_YELLOW} strokeWidth={OUTLINE_STROKE} strokeLinejoin="round">
          {steps.map((t) => (
            <path key={t} d={FACE_D} transform={`translate(${x * t} ${y * t})`} />
          ))}
        </g>
      )}
      <g data-layer="body" fill="#000" stroke="#000" strokeWidth={BODY_STROKE} strokeLinejoin="round">
        {steps.map((t) => (
          <path key={t} d={FACE_D} transform={`translate(${x * t} ${y * t})`} />
        ))}
      </g>
      <path data-layer="face" d={FACE_D} fill={CHAMU_YELLOW} transform={`translate(${f.x} ${f.y})`} />
      <path data-layer="smile" d={SMILE_D} fill="#000" transform={`translate(${s.x} ${s.y})`} />
    </>
  );
}

/** El cubo de Chamu. `outline` = contorno amarillo, para que se vea sobre fondo oscuro. */
export function ChamuMark({ className, title = "Chamu", outline = true }: { className?: string; title?: string; outline?: boolean }) {
  return (
    <svg viewBox={STATIC_VIEWBOX} className={cn("h-8 w-auto", className)} role="img" aria-label={title}>
      <CubeLayers outline={outline} />
    </svg>
  );
}

/** Cubo + "Chamu". */
export function ChamuWordmark({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2 font-black tracking-tight", className)}>
      <ChamuMark className="h-[1.5em]" />
      Chamu
    </span>
  );
}
