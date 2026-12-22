import type { Metadata } from "next";
import { chamuTenant } from "@/lib/chamu/data";
import { cn } from "@/lib/format";
import { chamuFont } from "../fonts";

export async function generateMetadata({ params }: LayoutProps<"/chamu/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const ctx = await chamuTenant(slug);
  const name = ctx?.tenant.name;
  const title = name ? `Chamu · ${name}` : "Chamu";
  const description = name
    ? `Entrá al Chamu de ${name}: conocé gente, chateá, mandá brindis y sumate a los retos de la noche.`
    : "Conocé gente, chateá, mandá brindis y sumate a los retos de la noche.";
  return { title: { absolute: title }, description, openGraph: { title, description, images: [{ url: "/chamu/opengraph-image.png", width: 1200, height: 630, alt: "Chamu" }] }, robots: { index: false } };
}

/** Chamu de un local: app aparte, fondo negro y estilo pop. */
export default function ChamuVenueLayout({ children }: LayoutProps<"/chamu/[slug]">) {
  return <div className={cn(chamuFont.className, "flex min-h-dvh flex-1 flex-col bg-black text-white")}>{children}</div>;
}
