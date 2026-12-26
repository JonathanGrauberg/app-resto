import type { Metadata, Viewport } from "next";
import { CHAMU } from "@/lib/brand";

/** Todo lo de Chamu se instala como su propia app (no la de Yatay). Cada local pisa el manifest con el suyo. */
export const metadata: Metadata = {
  manifest: "/chamu/app.webmanifest",
  appleWebApp: { capable: true, title: CHAMU.name, statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = { themeColor: "#000000" };

export default function ChamuLayout({ children }: LayoutProps<"/chamu">) {
  return children;
}
