"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { api } from "@/components/admin/api";
import { Button, Card, ErrorText, inputCls, Label, Toggle } from "@/components/admin/ui";
import OrderCleanup from "@/components/admin/OrderCleanup";
import { isOpenNow } from "@/lib/hours";

const MapPicker = dynamic(() => import("@/app/app/MapPicker"), {
  ssr: false,
  loading: () => <div className="h-60 w-full animate-pulse rounded-xl border border-line bg-card-2" />,
});

interface Settings {
  shopName: string; slogan: string; phone: string; address: string; workHours: string;
  deliveryFee: number; minOrder: number; isOpen: boolean; instagram: string; adminChatId: number | null;
  lat: number | null; lng: number | null; deliveryRadiusKm: number;
  etaMin: number; etaMax: number;
  autoHours: boolean; openTime: string; closeTime: string;
  manualClosed: boolean; closedNote: string;
}

export default function SettingsPage() {
  const [s, setS] = useState<Settings | null>(null);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [setupMsg, setSetupMsg] = useState("");

  useEffect(() => {
    api<{ settings: Settings }>("/api/admin/settings")
      .then((d) => setS({ ...d.settings, autoHours: d.settings.autoHours ?? false, openTime: d.settings.openTime || "10:00", closeTime: d.settings.closeTime || "23:00", manualClosed: d.settings.manualClosed ?? false, closedNote: d.settings.closedNote ?? "" }))
      .catch((e) => setError(e.message));
  }, []);
  if (!s) return <p className="text-muted">{error || "Yuklanmoqda..."}</p>;

  const set = <K extends keyof Settings>(k: K, v: Settings[K]) => setS({ ...s, [k]: v });

  const save = async (patch?: Partial<Settings>) => {
    setMsg(""); setError("");
    try {
      const { settings } = await api<{ settings: Settings }>("/api/admin/settings", {
        method: "PATCH",
        json: patch ?? {
          shopName: s.shopName, slogan: s.slogan, phone: s.phone, address: s.address, workHours: s.workHours,
          deliveryFee: Number(s.deliveryFee) || 0, minOrder: Number(s.minOrder) || 0, isOpen: s.isOpen,
          instagram: s.instagram ?? "", adminChatId: s.adminChatId ? Number(s.adminChatId) : null,
          lat: s.lat ?? null, lng: s.lng ?? null, deliveryRadiusKm: Number(s.deliveryRadiusKm) || 0,
          etaMin: Number(s.etaMin) || 0, etaMax: Number(s.etaMax) || 0,
          autoHours: s.autoHours, openTime: s.openTime, closeTime: s.closeTime,
          manualClosed: s.manualClosed, closedNote: s.closedNote ?? "",
        },
      });
      setS(settings);
      setMsg("✅ Saqlandi");
    } catch (e) { setError((e as Error).message); }
  };

  const setup = async () => {
    setSetupMsg("Ulanmoqda...");
    try {
      const r = await api<{ webhook: string; bot: string | null; menuWarning: string | null }>("/api/admin/setup", { method: "POST" });
      let msg = `✅ Bot ulandi${r.bot ? `: @${r.bot}` : ""}`;
      if (r.menuWarning) {
        msg += `\n⚠️ Telegramdagi "Menyu" tugmasi (Mini App) o'rnatilmadi: ${r.menuWarning}. Vaqtincha oddiy menyu qoldirildi.`;
      }
      setSetupMsg(msg);
    } catch (e) { setSetupMsg(`❌ ${(e as Error).message}`); }
  };

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold">Sozlamalar</h1>

      <Card className={`space-y-3 ${s.manualClosed ? "border-red-500/40 bg-red-500/5" : ""}`}>
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="font-bold">{s.manualClosed ? "🔴 Do'kon hozir yopiq (vaqtincha)" : "⏸️ Vaqtincha yopish"}</div>
            <div className="text-sm text-muted">
              Ish vaqti bo&apos;lsa ham do&apos;konni darhol yopadi (shaxsiy sabab, tanaffus va h.k.). Mijozlar &quot;Vaqtincha yopiq&quot; deb ko&apos;radi va buyurtma bera olmaydi. Qaytadan ochish uchun o&apos;chiring.
            </div>
          </div>
          <Toggle checked={s.manualClosed} onChange={(v) => { set("manualClosed", v); save({ manualClosed: v, closedNote: s.closedNote ?? "" }); }} />
        </div>
        {s.manualClosed && (
          <Label text="Mijozga izoh (ixtiyoriy)">
            <input value={s.closedNote ?? ""} onChange={(e) => set("closedNote", e.target.value)}
              onBlur={() => save({ manualClosed: true, closedNote: s.closedNote ?? "" })}
              className={inputCls} maxLength={120}
              placeholder="Masalan: Shaxsiy sabablarga ko'ra 18:00 gacha yopiqmiz" />
          </Label>
        )}
        {msg && <p className="text-sm text-green-300">{msg}</p>}
      </Card>

      <Card className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="font-bold">🕒 Avtomatik ish vaqti</div>
            <div className="text-sm text-muted">Yoqilsa, do&apos;kon belgilangan vaqtda o&apos;zi ochilib-yopiladi — har kuni qo&apos;lda bosish shart emas.</div>
          </div>
          <Toggle
            checked={s.autoHours}
            onChange={(v) => {
              set("autoHours", v);
              save({ autoHours: v, openTime: s.openTime, closeTime: s.closeTime, workHours: v ? `${s.openTime} – ${s.closeTime}` : s.workHours });
            }}
          />
        </div>

        {s.autoHours ? (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <Label text="Ochilish vaqti">
                <input type="time" value={s.openTime} onChange={(e) => set("openTime", e.target.value)}
                  onBlur={() => s.openTime && s.closeTime && save({ openTime: s.openTime, closeTime: s.closeTime, workHours: `${s.openTime} – ${s.closeTime}` })}
                  className={inputCls} />
              </Label>
              <Label text="Yopilish vaqti">
                <input type="time" value={s.closeTime} onChange={(e) => set("closeTime", e.target.value)}
                  onBlur={() => s.openTime && s.closeTime && save({ openTime: s.openTime, closeTime: s.closeTime, workHours: `${s.openTime} – ${s.closeTime}` })}
                  className={inputCls} />
              </Label>
            </div>
            <p className={`text-sm font-semibold ${isOpenNow(s) ? "text-green-300" : "text-red-300"}`}>
              {isOpenNow(s) ? "🟢 Hozir ochiq (avtomatik)" : "🔴 Hozir yopiq (avtomatik)"}
            </p>
            {msg && <p className="text-sm text-green-300">{msg}</p>}
            <p className="text-xs text-muted">Yarim tundan oshadigan vaqt ham ishlaydi (masalan 18:00 – 02:00).</p>
          </>
        ) : (
          <div className="flex items-center justify-between gap-3 border-t border-line pt-4">
            <div>
              <div className="font-bold">{s.isOpen ? "🟢 Buyurtma qabul qilinmoqda" : "🔴 Do'kon yopiq"}</div>
              <div className="text-sm text-muted">Qo&apos;lda boshqaruv. Yopiq bo&apos;lsa, mijozlar menyuni ko&apos;radi, lekin buyurtma bera olmaydi.</div>
            </div>
            <Toggle checked={s.isOpen} onChange={(v) => { set("isOpen", v); save({ isOpen: v }); }} />
          </div>
        )}
      </Card>

      <Card className="space-y-4">
        <h2 className="font-bold">Do&apos;kon ma&apos;lumotlari</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <Label text="Nomi"><input value={s.shopName} onChange={(e) => set("shopName", e.target.value)} className={inputCls} /></Label>
          <Label text="Shior"><input value={s.slogan} onChange={(e) => set("slogan", e.target.value)} className={inputCls} /></Label>
          <Label text="Telefon"><input value={s.phone} onChange={(e) => set("phone", e.target.value)} className={inputCls} /></Label>
          <Label text="Ish vaqti (ko'rinadigan matn)">
            <input value={s.workHours} onChange={(e) => set("workHours", e.target.value)} disabled={s.autoHours}
              className={`${inputCls} ${s.autoHours ? "opacity-60" : ""}`} placeholder="10:00 – 23:00"
              title={s.autoHours ? "Avtomatik ish vaqti yoqilgan — bu matn ochilish/yopilish vaqtidan olinadi" : undefined} />
          </Label>
          <Label text="Manzil"><input value={s.address} onChange={(e) => set("address", e.target.value)} className={inputCls} /></Label>
          <Label text="Instagram (havola yoki @foydalanuvchi)">
            <input value={s.instagram ?? ""} onChange={(e) => set("instagram", e.target.value)} className={inputCls} placeholder="https://instagram.com/... yoki @nomi" />
          </Label>
          <Label text="Yetkazib berish narxi (so'm)">
            <input value={s.deliveryFee} inputMode="numeric" onChange={(e) => set("deliveryFee", Number(e.target.value.replace(/\D/g, "")))} className={inputCls} />
          </Label>
          <Label text="Minimal buyurtma (so'm, 0 = cheklovsiz)">
            <input value={s.minOrder} inputMode="numeric" onChange={(e) => set("minOrder", Number(e.target.value.replace(/\D/g, "")))} className={inputCls} />
          </Label>
          <Label text="Taxminiy vaqt — eng kam (daqiqa)">
            <input value={s.etaMin} inputMode="numeric" onChange={(e) => set("etaMin", Number(e.target.value.replace(/\D/g, "")))} className={inputCls} placeholder="25" />
          </Label>
          <Label text="Taxminiy vaqt — eng ko'p (daqiqa, 0 = ko'rsatilmaydi)">
            <input value={s.etaMax} inputMode="numeric" onChange={(e) => set("etaMax", Number(e.target.value.replace(/\D/g, "")))} className={inputCls} placeholder="40" />
          </Label>
          <Label text="Buyurtmalar guruhi ID (/id)">
            <input value={s.adminChatId ?? ""} onChange={(e) => set("adminChatId", e.target.value ? (Number(e.target.value.replace(/[^\d-]/g, "")) || null) : null)}
              className={inputCls} placeholder="-1001234567890" />
          </Label>
        </div>
        <ErrorText text={error} />
        {msg && <p className="text-sm text-green-300">{msg}</p>}
        <Button onClick={() => save()}>Saqlash</Button>
      </Card>

      <Card className="space-y-4">
        <div>
          <h2 className="font-bold">🛵 Yetkazib berish zonasi</h2>
          <p className="text-sm text-muted">
            Do&apos;kon joyini xaritada belgilang va radiusni kiriting. Mijoz yetkazish nuqtasini shu doira ichida belgilashi shart —
            tashqaridagi buyurtma avtomatik rad etiladi. Radius 0 bo&apos;lsa — tekshiruv o&apos;chiq.
          </p>
        </div>
        <Label text="Zona radiusi (km, 0 = cheklovsiz)">
          <input value={s.deliveryRadiusKm ?? 0} inputMode="decimal"
            onChange={(e) => set("deliveryRadiusKm", Number(e.target.value.replace(/[^\d.]/g, "")) || 0)}
            className={inputCls} placeholder="5" />
        </Label>
        <MapPicker
          value={s.lat != null && s.lng != null ? { lat: s.lat, lng: s.lng } : null}
          onChange={(p) => setS({ ...s, lat: p.lat, lng: p.lng })}
          center={s.lat != null && s.lng != null ? { lat: s.lat, lng: s.lng } : null}
          radiusKm={Number(s.deliveryRadiusKm) || 0}
        />
        <p className="text-xs text-muted">
          {s.lat != null && s.lng != null ? `📍 Markaz: ${s.lat}, ${s.lng}` : "Markaz belgilanmagan"}
        </p>
        <ErrorText text={error} />
        {msg && <p className="text-sm text-green-300">{msg}</p>}
        <Button onClick={() => save()}>Saqlash</Button>
      </Card>

      <Card className="space-y-3">
        <h2 className="font-bold">🤖 Telegram bot</h2>
        <p className="text-sm text-muted">
          Saytni serverga joylagandan keyin bir marta bosing: webhook, chat pastidagi &quot;🍲 Menyu&quot; tugmasi va buyruqlar sozlanadi.
        </p>
        <Button variant="ghost" onClick={setup}>Botni ulash</Button>
        {setupMsg && <p className="whitespace-pre-line break-words text-sm">{setupMsg}</p>}
      </Card>

      <OrderCleanup />
    </div>
  );
}
