import { CHAMU } from "@/lib/brand";
import { chamuTenant } from "@/lib/chamu/data";
import { chamuManifest } from "@/lib/chamu/manifest";

/** App del Chamu de un local (para la gente): queda con el nombre del bar y se abre directo en su Chamu. */
export async function GET(_req: Request, { params }: RouteContext<"/chamu/[slug]/app.webmanifest">) {
  const { slug } = await params;
  const ctx = await chamuTenant(slug);
  if (!ctx) return new Response("Not found", { status: 404 });
  const name = ctx.tenant.name;
  const base = `/chamu/${slug}`;
  return chamuManifest({
    id: base,
    start: base,
    scope: base,
    name: `${CHAMU.name} · ${name}`,
    short: name.length <= 12 ? name : CHAMU.name,
    description: `El Chamu de ${name}: conocé gente, chateá, mandá brindis y sumate a los retos de la noche.`,
  });
}
