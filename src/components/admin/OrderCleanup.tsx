"use client";

import { useState } from "react";
import { api } from "@/components/admin/api";
import { Button, Card, ErrorText, inputCls, Label, useConfirm } from "@/components/admin/ui";

interface Preview { deletable: number; active: number }

const today = new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD (lokal)

export default function OrderCleanup() {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [preview, setPreview] = useState<Preview | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");
  const { confirm, confirmUI } = useConfirm();

  const qs = `from=${from}&to=${to}`;

  const check = async () => {
    setError(""); setDone(""); setPreview(null);
    if (!from || !to) { setError("Boshlanish va tugash sanasini tanlang"); return; }
    setBusy(true);
    try {
      setPreview(await api<Preview>(`/api/admin/orders/cleanup?${qs}`));
    } catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  };

  const remove = async () => {
    if (!preview || preview.deletable === 0) return;
    const ok = await confirm({
      title: `${preview.deletable} ta buyurtma o'chirilsinmi?`,
      body: `${from} — ${to} oralig'idagi tugallangan va bekor qilingan buyurtmalar butunlay o'chadi. Bu amalni ortga qaytarib bo'lmaydi.${preview.active > 0 ? `\n\n${preview.active} ta faol buyurtma saqlanadi.` : ""}`,
      confirmLabel: "Ha, o'chirish",
      danger: true,
    });
    if (!ok) return;
    setBusy(true); setError("");
    try {
      const r = await api<{ deleted: number }>(`/api/admin/orders/cleanup?${qs}`, { method: "DELETE" });
      setDone(`✅ ${r.deleted} ta buyurtma o'chirildi`);
      setPreview(null);
    } catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  };

  return (
    <Card className="space-y-4">
      <div>
        <h2 className="font-bold">🧹 Buyurtmalarni tozalash</h2>
        <p className="mt-1 text-sm text-muted">
          Baza to&apos;lib qolmasligi uchun eski buyurtmalarni sana oralig&apos;i bo&apos;yicha o&apos;chiring.
          Faqat <b>tugallangan</b> va <b>bekor qilingan</b> buyurtmalar o&apos;chadi — <b>faol</b> buyurtmalarga
          tegilmaydi. (Kunlik hisobotlar bazada saqlanmaydi, shuning uchun ularni o&apos;chirish shart emas.)
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Label text="Sanadan">
          <input type="date" value={from} max={to || today} onChange={(e) => { setFrom(e.target.value); setPreview(null); setDone(""); }} className={inputCls} />
        </Label>
        <Label text="Sanagacha">
          <input type="date" value={to} min={from || undefined} max={today} onChange={(e) => { setTo(e.target.value); setPreview(null); setDone(""); }} className={inputCls} />
        </Label>
      </div>

      <ErrorText text={error} />
      {done && <p className="rounded-xl bg-green-500/15 p-3 text-sm text-green-300">{done}</p>}

      {preview && (
        <div className="rounded-xl border border-line bg-ink p-3 text-sm">
          <p>🗑️ O&apos;chiriladi (tugallangan/bekor): <b className="text-red-300">{preview.deletable} ta</b></p>
          <p className="text-muted">🔒 Saqlanadi (faol): {preview.active} ta</p>
          {preview.deletable === 0 && <p className="mt-1 text-muted">Bu oraliqda o&apos;chiriladigan buyurtma yo&apos;q.</p>}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <Button variant="ghost" onClick={check} disabled={busy}>Hisoblash</Button>
        {preview && preview.deletable > 0 && (
          <Button variant="danger" onClick={remove} disabled={busy}>🗑️ O&apos;chirish ({preview.deletable} ta)</Button>
        )}
      </div>

      {confirmUI}
    </Card>
  );
}
