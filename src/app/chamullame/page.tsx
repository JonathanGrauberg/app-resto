import { permanentRedirect } from "next/navigation";

/** Chamullame ahora se llama Chamu: los links viejos van a la página nueva. */
export default function ChamullamePage() {
  permanentRedirect("/chamu");
}
