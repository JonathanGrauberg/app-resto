import { CHAMU } from "@/lib/brand";
import { chamuManifest } from "@/lib/chamu/manifest";

/** App de Chamu para el local: se abre en el panel (o en el login si no hay sesión). */
export function GET() {
  return chamuManifest({
    id: "/chamu/panel",
    start: "/chamu/panel",
    scope: "/chamu/",
    name: `${CHAMU.name} · Panel del local`,
    short: CHAMU.name,
    description: "Manejá el Chamu de tu local: gente, retos, pantalla gigante y reportes.",
  });
}
