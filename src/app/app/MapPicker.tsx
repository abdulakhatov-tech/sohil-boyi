"use client";

import { useEffect, useRef } from "react";
import "leaflet/dist/leaflet.css";
import type * as LT from "leaflet";
import { useT } from "@/components/LangProvider";
import { readBrandColor } from "@/components/ThemeProvider";

type LatLng = { lat: number; lng: number };

interface Props {
  value: LatLng | null;
  onChange: (p: LatLng) => void;
  center?: LatLng | null; // zona markazi (do'kon)
  radiusKm?: number; // zona radiusi
  heightClass?: string;
}

// Oddiy tomchi-pin (Leaflet standart rasm yo'llari bundlerда buziladi — divIcon ishlatamiz)
function pinIcon(L: typeof LT) {
  return L.divIcon({
    className: "",
    html: `<div style="transform:translate(-50%,-100%);font-size:34px;line-height:1;filter:drop-shadow(0 2px 3px rgba(0,0,0,.5))">📍</div>`,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
}

const FALLBACK: LatLng = { lat: 40.2, lng: 67.9 }; // O'zbekiston (keng ko'rinish) — markaz sozlanmagan holat uchun

export default function MapPicker({ value, onChange, center, radiusKm, heightClass = "h-60" }: Props) {
  const t = useT();
  const elRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<LT.Map | null>(null);
  const markerRef = useRef<LT.Marker | null>(null);
  const circleRef = useRef<LT.Circle | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const centerRef = useRef(center);
  centerRef.current = center;
  const radiusRef = useRef(radiusKm);
  radiusRef.current = radiusKm;

  // Zona doirasini chizadi/yangilaydi (xarita tayyor bo'lganda chaqiriladi)
  const drawZone = (L: typeof LT) => {
    const map = mapRef.current;
    if (!map) return;
    if (circleRef.current) { circleRef.current.remove(); circleRef.current = null; }
    const c = centerRef.current;
    const r = radiusRef.current;
    if (c && c.lat != null && c.lng != null && r && r > 0) {
      const brand = readBrandColor();
      circleRef.current = L.circle([c.lat, c.lng], {
        radius: r * 1000,
        color: brand,
        weight: 1.5,
        fillColor: brand,
        fillOpacity: 0.08,
      }).addTo(map);
    }
  };

  // Xaritani bir marta yaratamiz
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const L = (await import("leaflet")).default;
      if (cancelled || !elRef.current || mapRef.current) return;

      const start = value ?? center ?? FALLBACK;
      const zoom = value || center ? 15 : 13;
      const map = L.map(elRef.current, { zoomControl: true, attributionControl: true }).setView([start.lat, start.lng], zoom);
      mapRef.current = map;

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: "&copy; OpenStreetMap",
      }).addTo(map);

      const place = (lat: number, lng: number, fly = false) => {
        const p = { lat: +lat.toFixed(6), lng: +lng.toFixed(6) };
        if (!markerRef.current) {
          markerRef.current = L.marker([p.lat, p.lng], { draggable: true, icon: pinIcon(L) }).addTo(map);
          markerRef.current.on("dragend", () => {
            const ll = markerRef.current!.getLatLng();
            onChangeRef.current({ lat: +ll.lat.toFixed(6), lng: +ll.lng.toFixed(6) });
          });
        } else {
          markerRef.current.setLatLng([p.lat, p.lng]);
        }
        if (fly) map.panTo([p.lat, p.lng]);
        onChangeRef.current(p);
      };

      // Zona doirasi (xarita endi tayyor)
      drawZone(L);

      // Xaritaga bosilsa — pin o'sha joyga
      map.on("click", (e: LT.LeafletMouseEvent) => place(e.latlng.lat, e.latlng.lng));

      // Boshlang'ich pin: FAQAT oldindan tanlangan qiymat bo'lsa (masalan, admin saqlagan markaz).
      // Mijoz yetkazish nuqtasini ataylab belgilashi shart — markazni avtomatik pin qilib qo'ymaymiz,
      // aks holda tekshirilmagan buyurtma "zona ichida" deb o'tib ketadi.
      if (value) place(value.lat, value.lng);

      // Xarita konteyneri kech o'lcham olsa (sheet/animatsiya) — qayta hisoblash
      setTimeout(() => map.invalidateSize(), 200);
    })();

    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
      markerRef.current = null;
      circleRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Markaz/radius o'zgarsa — doirani qayta chizamiz (xarita allaqachon tayyor)
  useEffect(() => {
    if (!mapRef.current) return;
    (async () => drawZone((await import("leaflet")).default))();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [center?.lat, center?.lng, radiusKm]);

  // "Mening joylashuvim"
  const useMyLocation = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const p = { lat: +pos.coords.latitude.toFixed(6), lng: +pos.coords.longitude.toFixed(6) };
        const map = mapRef.current;
        if (map) {
          if (markerRef.current) markerRef.current.setLatLng([p.lat, p.lng]);
          map.setView([p.lat, p.lng], 16);
        }
        onChangeRef.current(p);
      },
      () => {},
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  };

  return (
    <div>
      <div ref={elRef} className={`${heightClass} w-full overflow-hidden rounded-xl border border-line`} style={{ background: "#1d1611" }} />
      <div className="mt-2 flex items-center justify-between gap-2">
        <p className="text-xs text-muted">{t("Pinni suring yoki xaritaga bosib yetkazish nuqtasini belgilang")}</p>
        <button type="button" onClick={useMyLocation} className="shrink-0 rounded-lg border border-line bg-card-2 px-3 py-1.5 text-xs font-semibold text-brand">
          📍 {t("Mening joylashuvim")}
        </button>
      </div>
    </div>
  );
}
