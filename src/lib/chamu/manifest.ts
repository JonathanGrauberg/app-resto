/** Manifest de la app instalable de Chamu (separada de Yatay: su ícono, su nombre y arranca en Chamu). */
export function chamuManifest(opts: { id: string; start: string; scope: string; name: string; short: string; description: string }) {
  const body = {
    id: opts.id,
    name: opts.name,
    short_name: opts.short,
    description: opts.description,
    start_url: opts.start,
    scope: opts.scope,
    display: "standalone",
    orientation: "portrait",
    background_color: "#000000",
    theme_color: "#000000",
    lang: "es",
    icons: [
      { src: "/chamu/pwa-192.png", sizes: "192x192", type: "image/png" },
      { src: "/chamu/pwa-512.png", sizes: "512x512", type: "image/png" },
      { src: "/chamu/pwa-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
  return new Response(JSON.stringify(body), {
    headers: { "Content-Type": "application/manifest+json", "Cache-Control": "public, max-age=3600" },
  });
}
