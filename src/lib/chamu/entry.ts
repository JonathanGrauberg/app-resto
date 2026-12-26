import "server-only";
import { createHmac } from "node:crypto";

/**
 * "Solo gente en el local": para entrar a Chamu hay que estar cerca del bar (ubicación del celular)
 * o tener el código de 4 números que se ve en la tele y en el panel (cambia cada 10 minutos).
 */
export const CODE_MINUTES = 10;
/** Radio del local en metros. El GPS adentro de un local tiene margen, así que se le suma la precisión (hasta 150 m). */
export const GEO_RADIUS = 150;
const MAX_ACCURACY = 150;

const slot = (offset = 0) => Math.floor(Date.now() / (CODE_MINUTES * 60_000)) + offset;

function codeFor(tenantId: string, n: number) {
  const secret = process.env.SESSION_SECRET ?? "chamu";
  const h = createHmac("sha256", secret).update(`chamu-entry:${tenantId}:${n}`).digest();
  return String(h.readUInt32BE(0) % 10_000).padStart(4, "0");
}

/** Código vigente para entrar a Chamu en este local. */
export const entryCode = (tenantId: string) => codeFor(tenantId, slot());

/** Sirve el código de ahora y el anterior (así no falla si cambió mientras lo escribían). */
export function checkEntryCode(tenantId: string, code: string | null | undefined) {
  const c = (code ?? "").replace(/\D/g, "");
  return c.length === 4 && (c === codeFor(tenantId, slot()) || c === codeFor(tenantId, slot(-1)));
}

/** Distancia en metros entre dos puntos (fórmula del haversine). */
export function distanceM(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6_371_000;
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}

export type GeoInput = { lat: number; lng: number; acc: number } | null | undefined;

/** ¿La persona está en el local? (no se guarda su ubicación: se usa solo para este control). */
export function nearVenue(venue: { lat: number; lng: number }, geo: GeoInput) {
  if (!geo || !Number.isFinite(geo.lat) || !Number.isFinite(geo.lng)) return false;
  const acc = Math.min(Math.max(Number(geo.acc) || 0, 0), MAX_ACCURACY);
  return distanceM(venue, geo) <= GEO_RADIUS + acc;
}

export const validCoords = (lat: number, lng: number) => Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
