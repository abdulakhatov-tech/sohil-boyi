"use client";

import { useEffect, useState } from "react";
import { api } from "@/components/admin/api";
import { Button, Card, ErrorText, inputCls, Label, Select, Toggle, useConfirm } from "@/components/admin/ui";
import { som } from "@/lib/format";

interface Promo {
  _id: string; code: string; type: "percent" | "fixed"; value: number;
  minOrder: number; maxUses: number; usedCount: number; revenue: number;
  active: boolean; showOnSite: boolean; expiresAt: string | null; label: string;
}

const empty = { code: "", type: "percent" as "percent" | "fixed", value: "", minOrder: "", maxUses: "", expires: "", label: "", showOnSite: true };

export default function PromoCodes() {
  const [promos, setPromos] = useState<Promo[] | null>(null);
  const [f, setF] = useState(empty);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const { confirm, confirmUI } = useConfirm();

  const load = () => api<{ promos: Promo[] }>("/api/admin/promo").then((d) => setPromos(d.promos)).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  const num = (v: string) => Number(v.replace(/\D/g, "")) || 0;

  const create = async () => {
    setError("");
    if (!f.code.trim()) return setError("Kod kiriting");
    if (num(f.value) <= 0) return setError("Chegirma qiymatini kiriting");
    setBusy(true);
    try {
      await api("/api/admin/promo", {
        method: "POST",
        json: {
          code: f.code, type: f.type, value: num(f.value),
          minOrder: num(f.minOrder), maxUses: num(f.maxUses), label: f.label.trim(), active: true,
          showOnSite: f.showOnSite,
          expiresAt: f.expires ? new Date(`${f.expires}T23:59:59+05:00`).toISOString() : null,
        },
      });
      setF(empty);
      load();
    } catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  };

  const toggle = async (p: Promo) => {
    try { await api(`/api/admin/promo/${p._id}`, { method: "PATCH", json: { active: !p.active } }); load(); }
    catch (e) { setError((e as Error).message); }
  };

  const toggleSite = async (p: Promo) => {
    // Eski kodlarda maydon bo'lmasligi mumkin: yo'q/true = ko'rinadi, shuning uchun
    // "ko'rinadi" holatini false !== p.showOnSite orqali aniqlaymiz.
    try { await api(`/api/admin/promo/${p._id}`, { method: "PATCH", json: { showOnSite: p.showOnSite === false } }); load(); }
    catch (e) { setError((e as Error).message); }
  };

  const remove = async (p: Promo) => {
    if (!(await confirm({ title: `"${p.code}" kodi o'chirilsinmi?`, body: "Kod o'chadi, lekin unga bog'liq buyurtmalar saqlanadi.", confirmLabel: "Ha, o'chirish", danger: true }))) return;
    try { await api(`/api/admin/promo/${p._id}`, { method: "DELETE" }); load(); }
    catch (e) { setError((e as Error).message); }
  };

  return (
    <Card className="space-y-4">
      <div>
        <h2 className="font-bold">🎟 Promo-kodlar</h2>
        <p className="mt-1 text-sm text-muted">
          Mijoz checkout&apos;da kodni kiritadi → chegirma oladi. Har kod bo&apos;yicha nechta buyurtma va qancha tushum
          kelgani ko&apos;rinadi — qaysi reklama (masalan guruh) ishlayotganini bilasiz.
        </p>
      </div>

      {/* Yangi kod */}
      <div className="grid gap-3 rounded-xl border border-line bg-ink p-3 sm:grid-cols-2">
        <Label text="Kod (masalan ZAFAR10)">
          <input value={f.code} onChange={(e) => setF({ ...f, code: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "") })} className={inputCls} placeholder="ZAFAR10" maxLength={24} />
        </Label>
        <Label text="Turi">
          <Select value={f.type} onChange={(e) => setF({ ...f, type: e.target.value as "percent" | "fixed" })}>
            <option value="percent">Foiz (%)</option>
            <option value="fixed">So&apos;mda (belgilangan)</option>
          </Select>
        </Label>
        <Label text={f.type === "percent" ? "Necha foiz (1–90)" : "Necha so'm chegirma"}>
          <input value={f.value} inputMode="numeric" onChange={(e) => setF({ ...f, value: e.target.value })} className={inputCls} placeholder={f.type === "percent" ? "10" : "5000"} />
        </Label>
        <Label text="Minimal buyurtma (0 = cheklovsiz)">
          <input value={f.minOrder} inputMode="numeric" onChange={(e) => setF({ ...f, minOrder: e.target.value })} className={inputCls} placeholder="0" />
        </Label>
        <Label text="Nechta marta ishlatilsin (0 = cheksiz)">
          <input value={f.maxUses} inputMode="numeric" onChange={(e) => setF({ ...f, maxUses: e.target.value })} className={inputCls} placeholder="0" />
        </Label>
        <Label text="Amal qilish muddati (ixtiyoriy)">
          <input type="date" value={f.expires} onChange={(e) => setF({ ...f, expires: e.target.value })} className={inputCls} />
        </Label>
        <Label text="Izoh / kampaniya nomi (ixtiyoriy)">
          <input value={f.label} onChange={(e) => setF({ ...f, label: e.target.value })} className={inputCls} placeholder="Zafarobod guruhi" maxLength={60} />
        </Label>
        <div className="flex items-center justify-between gap-2 rounded-xl border border-line bg-card px-3 py-2 sm:col-span-2">
          <div>
            <div className="text-sm font-medium">🌐 Asosiy sahifada ko&apos;rsatilsin</div>
            <div className="text-xs text-muted">Maxsus (faqat guruh uchun) kodni bu yerdan o&apos;chiring — saytda ko&apos;rinmaydi.</div>
          </div>
          <Toggle checked={f.showOnSite} onChange={() => setF({ ...f, showOnSite: !f.showOnSite })} />
        </div>
        <div className="flex items-end sm:col-span-2">
          <Button onClick={create} disabled={busy} className="w-full">➕ Kod qo&apos;shish</Button>
        </div>
      </div>

      <ErrorText text={error} />

      {/* Ro'yxat */}
      {promos === null ? (
        <p className="text-sm text-muted">Yuklanmoqda...</p>
      ) : promos.length === 0 ? (
        <p className="text-sm text-muted">Hali promo-kod yo&apos;q.</p>
      ) : (
        <div className="space-y-2">
          {promos.map((p) => {
            const expired = p.expiresAt && new Date(p.expiresAt).getTime() < Date.now();
            const limitReached = p.maxUses > 0 && p.usedCount >= p.maxUses;
            return (
              <div key={p._id} className="rounded-xl border border-line bg-ink p-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-bold tracking-wide">{p.code}</span>
                    <span className="rounded-full bg-brand/15 px-2 py-0.5 text-xs font-semibold text-brand">
                      {p.type === "percent" ? `−${p.value}%` : `−${som(p.value)}`}
                    </span>
                    {!p.active && <span className="rounded-full bg-card-2 px-2 py-0.5 text-xs text-muted">o&apos;chiq</span>}
                    {expired && <span className="rounded-full bg-red-500/15 px-2 py-0.5 text-xs text-red-300">muddati tugagan</span>}
                    {limitReached && <span className="rounded-full bg-red-500/15 px-2 py-0.5 text-xs text-red-300">limit tugagan</span>}
                  </div>
                  <Toggle checked={p.active} onChange={() => toggle(p)} />
                </div>
                {p.label && <div className="mt-0.5 text-xs text-muted">{p.label}</div>}
                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
                  <span>📊 <b className="text-fg">{p.usedCount}</b> marta ishlatilgan{p.maxUses ? ` / ${p.maxUses}` : ""}</span>
                  <span>💰 Tushum: <b className="text-fg">{som(p.revenue)}</b></span>
                  {p.minOrder > 0 && <span>min: {som(p.minOrder)}</span>}
                  {p.expiresAt && <span>⏳ {new Date(p.expiresAt).toLocaleDateString("ru-RU")}</span>}
                  <button onClick={() => toggleSite(p)} className={p.showOnSite !== false ? "text-brand hover:underline" : "hover:underline"}>
                    {p.showOnSite !== false ? "🌐 Saytda ko'rinadi" : "🌐 Saytda yashirin"}
                  </button>
                  <button onClick={() => remove(p)} className="ml-auto text-red-300 hover:underline">O&apos;chirish</button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {confirmUI}
    </Card>
  );
}
