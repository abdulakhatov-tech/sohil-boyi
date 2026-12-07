// Yetkazib berish zonasi uchun masofa hisob-kitobi (brauzerda ham, serverda ham ishlaydi).
export type LatLng = { lat: number; lng: number };

/** Ikki nuqta orasidagi masofa (km) — haversine formulasi. */
export function haversineKm(a: LatLng, b: LatLng): number {
  const R = 6371; // Yer radiusi (km)
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const la1 = (a.lat * Math.PI) / 180;
  const la2 = (b.lat * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(la1) * Math.cos(la2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

type MaybeLatLng = { lat?: number | null; lng?: number | null } | null | undefined;

/** Zona sozlangan bo'lsa (markaz + radius) — nuqta zona ichidami. Sozlanmagan bo'lsa har doim true. */
export function isDeliveryZoneSet(center: MaybeLatLng, radiusKm: number | null | undefined): boolean {
  return !!center && center.lat != null && center.lng != null && !!radiusKm && radiusKm > 0;
}

/** Nuqta yetkazib berish zonasi ichidami. Zona sozlanmagan bo'lsa har doim true (tekshiruv o'chiq). */
export function inDeliveryZone(
  point: LatLng,
  center: MaybeLatLng,
  radiusKm: number | null | undefined,
): boolean {
  if (!isDeliveryZoneSet(center, radiusKm)) return true;
  return haversineKm(point, { lat: center!.lat!, lng: center!.lng! }) <= radiusKm!;
}
