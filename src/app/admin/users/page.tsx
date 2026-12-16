"use client";

import { useEffect, useState } from "react";
import { api } from "@/components/admin/api";
import { Card, ErrorText, inputCls } from "@/components/admin/ui";

interface Cust {
  id: string; tgId: number; name: string; username: string; phone: string;
  ordersCount: number; subscribed: boolean; blocked: boolean; createdAt: string;
}
interface Data {
  stats: { total: number; subscribed: number; ordered: number };
  shown: number;
  customers: Cust[];
}

function Stat({ icon, label, value }: { icon: string; label: string; value: number }) {
  return (
    <Card className="flex items-center gap-3">
      <span className="text-2xl">{icon}</span>
      <div>
        <div className="text-xl font-extrabold">{value}</div>
        <div className="text-xs text-muted">{label}</div>
      </div>
    </Card>
  );
}

export default function UsersPage() {
  const [data, setData] = useState<Data | null>(null);
  const [q, setQ] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const t = setTimeout(() => {
      api<Data>(`/api/admin/customers${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ""}`)
        .then((d) => { setData(d); setError(""); })
        .catch((e) => setError((e as Error).message));
    }, q ? 300 : 0);
    return () => clearTimeout(t);
  }, [q]);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-extrabold">👥 Mijozlar</h1>
        <p className="mt-1 text-sm text-muted">
          Botga kirgan va buyurtma bergan odamlar. Bot /start bosilganda avtomatik saqlanadi.
        </p>
      </div>

      {data && (
        <div className="grid grid-cols-3 gap-3">
          <Stat icon="👥" label="Jami foydalanuvchi" value={data.stats.total} />
          <Stat icon="🔔" label="Obunachilar" value={data.stats.subscribed} />
          <Stat icon="🛍️" label="Buyurtma bergan" value={data.stats.ordered} />
        </div>
      )}

      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        className={inputCls}
        placeholder="🔍 Ism, @username yoki telefon bo'yicha qidirish"
      />

      <ErrorText text={error} />

      {data === null ? (
        <p className="text-sm text-muted">Yuklanmoqda...</p>
      ) : data.customers.length === 0 ? (
        <Card className="text-sm text-muted">{q.trim() ? "Hech nima topilmadi." : "Hali mijoz yo'q."}</Card>
      ) : (
        <>
          <div className="space-y-2">
            {data.customers.map((c) => (
              <div key={c.id} className="rounded-xl border border-line bg-ink p-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold">{c.name || "Ism ko'rsatilmagan"}</span>
                      {c.username && (
                        <a href={`https://t.me/${c.username}`} target="_blank" rel="noopener noreferrer" className="text-sm text-brand hover:underline">
                          @{c.username}
                        </a>
                      )}
                      {!c.subscribed && <span className="rounded-full bg-card-2 px-2 py-0.5 text-xs text-muted">obuna emas</span>}
                      {c.blocked && <span className="rounded-full bg-red-500/15 px-2 py-0.5 text-xs text-red-300">botni bloklagan</span>}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-0.5 text-xs text-muted">
                      {c.phone && <span>📞 {c.phone}</span>}
                      <span>📅 {new Date(c.createdAt).toLocaleDateString("ru-RU")}</span>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-full bg-brand/15 px-2.5 py-1 text-xs font-semibold text-brand">
                    🛍️ {c.ordersCount}
                  </span>
                </div>
              </div>
            ))}
          </div>
          {data.shown >= 300 && (
            <p className="text-center text-xs text-muted">Eng so&apos;nggi 300 ta ko&apos;rsatildi — aniqrog&apos;i uchun qidiruvdan foydalaning.</p>
          )}
        </>
      )}
    </div>
  );
}
