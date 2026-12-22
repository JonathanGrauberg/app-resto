import type { Metadata } from "next";
import { cn } from "@/lib/format";
import { chamuFont } from "../fonts";

export const metadata: Metadata = { title: { absolute: "Chamu" }, robots: { index: false } };

/** Chamu de un local: app aparte, fondo negro y estilo pop. */
export default function ChamuVenueLayout({ children }: LayoutProps<"/chamu/[slug]">) {
  return <div className={cn(chamuFont.className, "flex min-h-dvh flex-1 flex-col bg-black text-white")}>{children}</div>;
}
