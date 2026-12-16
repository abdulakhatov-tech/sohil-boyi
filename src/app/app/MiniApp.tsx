"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import SiteFooter from "@/components/SiteFooter";
import dynamic from "next/dynamic";
import { getTg, TgWebApp } from "@/lib/telegram-webapp";
import { useT } from "@/components/LangProvider";
import LangSwitcher from "@/components/LangSwitcher";
import ThemeSwitcher from "@/components/ThemeSwitcher";
import { readBrandColor } from "@/components/ThemeProvider";
import { discountedPrice, orderSteps, som, STATUS_LABEL } from "@/lib/format";
import { inDeliveryZone, isDeliveryZoneSet } from "@/lib/geo";
import { promoDiscountAmount, type PromoLike } from "@/lib/promo";

// Xarita faqat brauzerда yuklanadi (Leaflet window'ga tayanadi)
const MapPicker = dynamic(() => import("./MapPicker"), {
  ssr: false,
  loading: () => <div className="h-60 w-full animate-pulse rounded-xl border border-line bg-card-2" />,
});

// ---------- Tiplar ----------
interface Size { label: string; price: number }
interface Product { id: string; name: string; description: string; image: string | null; discountPercent: number; sizes: Size[] }
interface CategoryT { id: string; name: string; emoji: string; products: Product[] }
interface Shop {
  name: string; slogan: string; phone: string; address: string; workHours: string;
  deliveryFee: number; minOrder: number; isOpen: boolean; manualClosed?: boolean; closedNote?: string; botUsername: string | null; instagram: string | null;
  lat: number | null; lng: number | null; deliveryRadiusKm: number;
  etaMin: number; etaMax: number;
}
interface CartLine { productId: string; sizeIndex: number; qty: number; note?: string }
interface MyOrder {
  id: string; number: number; status: string; total: number; type: string; createdAt: string;
  items: { productId: string | null; name: string; size: string; qty: number }[];
  history?: { status: string; at: string }[];
  scheduledAt?: string | null;
}
type View = "menu" | "cart" | "checkout" | "done" | "orders";
type Payment = "cash" | "click" | "card";

const CART_KEY = "gg_cart_v1";
const PROFILE_KEY = "gg_profile_v1";
const WEB_ORDERS_KEY = "gg_web_orders_v1";

interface Profile { name?: string; phone?: string; address?: string }
interface WebOrderRef { id: string; token: string }

const loadCart = (): CartLine[] => {
  try { return JSON.parse(localStorage.getItem(CART_KEY) ?? "[]"); } catch { return []; }
};
const saveCart = (c: CartLine[]) => {
  try { localStorage.setItem(CART_KEY, JSON.stringify(c)); } catch { /* storage yo'q bo'lishi mumkin */ }
};

const loadProfile = (): Profile => {
  try { return JSON.parse(localStorage.getItem(PROFILE_KEY) ?? "{}"); } catch { return {}; }
};
const saveProfile = (p: Profile) => {
  try { localStorage.setItem(PROFILE_KEY, JSON.stringify(p)); } catch { /* storage yo'q bo'lishi mumkin */ }
};
const loadWebOrders = (): WebOrderRef[] => {
  try { return JSON.parse(localStorage.getItem(WEB_ORDERS_KEY) ?? "[]"); } catch { return []; }
};
const saveWebOrder = (ref: WebOrderRef) => {
  try {
    const arr = loadWebOrders().filter((r) => r.id !== ref.id);
    localStorage.setItem(WEB_ORDERS_KEY, JSON.stringify([ref, ...arr].slice(0, 10)));
  } catch { /* storage yo'q bo'lishi mumkin */ }
};

export default function MiniApp() {
  const t = useT();
  const [tg, setTg] = useState<TgWebApp | null>(null);
  const [shop, setShop] = useState<Shop | null>(null);
  const [categories, setCategories] = useState<CategoryT[]>([]);
  const [loadError, setLoadError] = useState("");
  const [cart, setCart] = useState<CartLine[]>([]);
  const [view, setView] = useState<View>("menu");
  const [sheet, setSheet] = useState<{ product: Product; emoji: string } | null>(null);
  const [activeCat, setActiveCat] = useState(""); // "" = Hammasi
  const [onlyDiscount, setOnlyDiscount] = useState(false);
  const [priceBucket, setPriceBucket] = useState(0); // 0 = hamma narx
  const [showPrice, setShowPrice] = useState(false);
  const [search, setSearch] = useState("");
  const [bump, setBump] = useState(0);
  const [toast, setToast] = useState("");
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Checkout formasi
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("+998 ");
  const [type, setType] = useState<"delivery" | "pickup">("delivery");
  const [address, setAddress] = useState("");
  const [geo, setGeo] = useState<{ lat: number; lng: number } | null>(null);
  const [comment, setComment] = useState("");
  const [schedule, setSchedule] = useState<"now" | "later">("now");
  const [scheduledAt, setScheduledAt] = useState(""); // datetime-local qiymati
  const [payment, setPayment] = useState<Payment>("cash");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  // Promo-kod
  const [promoText, setPromoText] = useState("");
  const [promo, setPromo] = useState<(PromoLike & { code: string }) | null>(null);
  const [promoMsg, setPromoMsg] = useState("");
  const [promoBusy, setPromoBusy] = useState(false);
  const [placed, setPlaced] = useState<{ id: string; number: number; total: number; token?: string } | null>(null);
  const [myOrders, setMyOrders] = useState<MyOrder[] | null>(null);
  const [hasWebOrders, setHasWebOrders] = useState(false);

  // Holat o'zgarishini aniqlash (ovoz/bildirishnoma uchun) va audio
  const prevStatusRef = useRef<Record<string, string>>({});
  const audioCtxRef = useRef<AudioContext | null>(null);

  // Qisqa "ding" ovozi (fayl kerak emas — WebAudio)
  const playDing = useCallback(() => {
    try {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return;
      const ctx = audioCtxRef.current ?? (audioCtxRef.current = new Ctx());
      if (ctx.state === "suspended") ctx.resume().catch(() => {});
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain); gain.connect(ctx.destination);
      osc.type = "sine";
      osc.frequency.setValueAtTime(880, now);
      osc.frequency.setValueAtTime(1320, now + 0.12);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.35, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.4);
      osc.start(now); osc.stop(now + 0.42);
    } catch { /* ovoz chalib bo'lmadi — jim o'tamiz */ }
  }, []);

  // ---------- Boshlash ----------
  useEffect(() => {
    const tgw = getTg();
    setTg(tgw);
    if (tgw) {
      tgw.ready();
      tgw.expand();
      try { tgw.setHeaderColor("#14100d"); tgw.setBackgroundColor("#14100d"); } catch { /* eski versiya */ }
      if (tgw.initDataUnsafe.user) setName(tgw.initDataUnsafe.user.first_name);
    }
    setCart(loadCart());

    fetch("/api/menu")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => {
        setShop(d.shop);
        setCategories(d.categories);
      })
      .catch(() => setLoadError(t("Menyuni yuklab bo'lmadi. Internetni tekshirib, qayta oching.")));

    if (tgw) {
      fetch("/api/orders/mine", { headers: { "x-telegram-init-data": tgw.initData } })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (d?.profile) {
            if (d.profile.name) setName(d.profile.name);
            if (d.profile.phone) setPhone(d.profile.phone);
            if (d.profile.address) setAddress(d.profile.address);
          }
          if (d?.orders) {
            prevStatusRef.current = Object.fromEntries((d.orders as MyOrder[]).map((o) => [o.id, o.status]));
            setMyOrders(d.orders);
          }
        })
        .catch(() => {});
    } else {
      // Telegramsiz (brauzerda): oldingi ma'lumotlarni va buyurtmalar bor-yo'qligini localStorage'dan olamiz
      const p = loadProfile();
      if (p.name) setName(p.name);
      if (p.phone) setPhone(p.phone);
      if (p.address) setAddress(p.address);
      setHasWebOrders(loadWebOrders().length > 0);
    }
  }, []);

  useEffect(() => saveCart(cart), [cart]);

  // ---------- Savat hisoblari ----------
  const productById = useMemo(() => {
    const m = new Map<string, Product>();
    categories.forEach((c) => c.products.forEach((p) => m.set(p.id, p)));
    return m;
  }, [categories]);

  const lines = useMemo(
    () =>
      cart
        .map((l) => {
          const p = productById.get(l.productId);
          const size = p?.sizes[l.sizeIndex];
          return p && size ? { ...l, product: p, size, price: discountedPrice(size.price, p.discountPercent) } : null;
        })
        .filter((x): x is NonNullable<typeof x> => x !== null),
    [cart, productById],
  );
  const itemsTotal = lines.reduce((s, l) => s + l.price * l.qty, 0);
  const itemsCount = lines.reduce((s, l) => s + l.qty, 0);
  const deliveryFee = type === "delivery" ? shop?.deliveryFee ?? 0 : 0;
  // Promo chegirma — kod qo'llangan bo'lsa, joriy itemsTotal'dan hisoblanadi (server qayta tekshiradi)
  const promoDiscount = promo ? promoDiscountAmount(promo, itemsTotal) : 0;
  const total = Math.max(0, itemsTotal + deliveryFee - promoDiscount);
  const belowMin = !!shop?.minOrder && itemsTotal < shop.minOrder;

  // Yetkazib berish zonasi
  const zoneCenter = shop && shop.lat != null && shop.lng != null ? { lat: shop.lat, lng: shop.lng } : null;
  const zoneOn = shop ? isDeliveryZoneSet(zoneCenter, shop.deliveryRadiusKm) : false;
  const pinInZone = !geo || !shop ? true : inDeliveryZone(geo, zoneCenter, shop.deliveryRadiusKm);

  // Rejалashtirish uchun eng erta vaqt (datetime-local, mahalliy): hozir + 10 daqiqа
  const minDateTime = new Date(Date.now() + 10 * 60000 - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16);

  // ---------- Filtrlar (kategoriya + chegirma + narx + qidiruv) ----------
  // Barcha mahsulotlar (kategoriya belgisi bilan) va eng arzon narxi
  const allProducts = useMemo(
    () =>
      categories.flatMap((c) =>
        c.products.map((p) => ({ ...p, catId: c.id, emoji: c.emoji, minPrice: Math.min(...p.sizes.map((s) => s.price)) })),
      ),
    [categories],
  );
  const discountCount = useMemo(() => allProducts.filter((p) => (p.discountPercent ?? 0) > 0).length, [allProducts]);

  // Narx oralig'i chegaralari (ma'lumotdan, 5000 gacha yaxlitlab)
  const { maxP, t1, t2 } = useMemo(() => {
    if (!allProducts.length) return { maxP: 0, t1: 0, t2: 0 };
    const ps = allProducts.map((p) => p.minPrice);
    const lo = Math.min(...ps), hi = Math.max(...ps);
    const r5 = (n: number) => Math.round(n / 5000) * 5000;
    return { maxP: hi, t1: r5(lo + (hi - lo) / 3), t2: r5(lo + (2 * (hi - lo)) / 3) };
  }, [allProducts]);
  const km = (n: number) => `${Math.round(n / 1000)}k`;
  const priceBuckets = [
    { label: t("Hamma narx"), short: t("Narx") },
    { label: t("{x} gacha", { x: km(t1) }), short: `≤${km(t1)}` },
    { label: `${km(t1)}–${km(t2)}`, short: `${km(t1)}–${km(t2)}` },
    { label: t("{x} dan", { x: km(t2) }), short: `${km(t2)}+` },
  ];
  const passPrice = (mp: number) =>
    priceBucket === 0 ||
    (priceBucket === 1 && mp <= t1) ||
    (priceBucket === 2 && mp > t1 && mp <= t2) ||
    (priceBucket === 3 && mp > t2);

  const q = search.trim().toLowerCase();
  const filtered = useMemo(
    () =>
      allProducts.filter((p) => {
        if (activeCat && p.catId !== activeCat) return false;
        if (onlyDiscount && !((p.discountPercent ?? 0) > 0)) return false;
        if (!passPrice(p.minPrice)) return false;
        if (q && !(p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q))) return false;
        return true;
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [allProducts, activeCat, onlyDiscount, priceBucket, t1, t2, q],
  );
  const anyFilter = !!activeCat || onlyDiscount || priceBucket > 0 || q !== "";
  const clearFilters = () => { setActiveCat(""); setOnlyDiscount(false); setPriceBucket(0); setSearch(""); setShowPrice(false); };

  // "Mashhur taomlar": chegirmadagilar va rasmli taomlar oldinda
  const popular = useMemo(() => {
    const score = (p: (typeof allProducts)[number]) => ((p.discountPercent ?? 0) > 0 ? 2 : 0) + (p.image ? 1 : 0);
    return [...allProducts].sort((a, b) => score(b) - score(a)).slice(0, 10);
  }, [allProducts]);

  const haptic = useCallback((s: "light" | "medium" = "light") => tg?.HapticFeedback?.impactOccurred(s), [tg]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 1800);
  }, []);
  useEffect(() => () => { if (toastTimer.current) clearTimeout(toastTimer.current); }, []);

  const addToCart = (productId: string, sizeIndex: number, qty: number) => {
    setCart((c) => {
      const i = c.findIndex((l) => l.productId === productId && l.sizeIndex === sizeIndex);
      if (i === -1) return [...c, { productId, sizeIndex, qty }];
      const next = [...c];
      next[i] = { ...next[i], qty: next[i].qty + qty };
      return next;
    });
    setBump((b) => b + 1);
    haptic("medium");
    const p = productById.get(productId);
    if (p) showToast(t("{name} savatga qo'shildi", { name: p.name }));
  };
  const changeQty = (productId: string, sizeIndex: number, delta: number) => {
    haptic();
    setCart((c) =>
      c
        .map((l) => (l.productId === productId && l.sizeIndex === sizeIndex ? { ...l, qty: l.qty + delta } : l))
        .filter((l) => l.qty > 0),
    );
  };
  const qtyInCart = (productId: string) => cart.filter((l) => l.productId === productId).reduce((s, l) => s + l.qty, 0);
  const setItemNote = (productId: string, sizeIndex: number, note: string) =>
    setCart((c) => c.map((l) => (l.productId === productId && l.sizeIndex === sizeIndex ? { ...l, note } : l)));

  // ---------- Promo-kod ----------
  const applyPromo = async () => {
    const code = promoText.trim();
    if (!code) return;
    setPromoBusy(true); setPromoMsg("");
    try {
      const res = await fetch("/api/promo/validate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ code, itemsTotal }),
      });
      const d = await res.json();
      if (!d.ok) { setPromo(null); setPromoMsg(d.error || t("Kod ishlamadi")); return; }
      setPromo({ code: d.code, type: d.type, value: d.value, minOrder: d.minOrder });
      setPromoMsg("");
      haptic("medium");
      showToast(t("Promo-kod qo'llandi") + " 🎟");
    } catch { setPromoMsg(t("Kodni tekshirib bo'lmadi")); }
    finally { setPromoBusy(false); }
  };
  const clearPromo = () => { setPromo(null); setPromoText(""); setPromoMsg(""); };

  // ---------- Buyurtma yuborish ----------
  const submit = useCallback(async () => {
    setFormError("");
    if (!name.trim()) return setFormError(t("Ismingizni kiriting"));
    if (phone.replace(/\D/g, "").length < 9) return setFormError(t("Telefon raqamingizni to'liq kiriting"));
    if (type === "delivery") {
      if (!geo) return setFormError(t("Yetkazish nuqtasini xaritada belgilang"));
      const c = shop && shop.lat != null && shop.lng != null ? { lat: shop.lat, lng: shop.lng } : null;
      if (shop && !inDeliveryZone(geo, c, shop.deliveryRadiusKm))
        return setFormError(t("Afsus, bu joyda xizmatimiz hozircha mavjud emas. Yetkazib berish faqat {km} km radiusda. Iltimos, yetkazish nuqtasini zona ichida belgilang.", { km: shop.deliveryRadiusKm }));
    }
    if (belowMin) return setFormError(t("Minimal buyurtma: {x}", { x: som(shop!.minOrder) }));
    if (schedule === "later") {
      if (!scheduledAt) return setFormError(t("Buyurtma vaqtini tanlang"));
      const ts = new Date(scheduledAt).getTime();
      if (isNaN(ts) || ts < Date.now() + 10 * 60000) return setFormError(t("Vaqt kamida 10 daqiqa keyin bo'lsin"));
    }

    setSubmitting(true);
    tg?.MainButton.showProgress();
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "content-type": "application/json", ...(tg ? { "x-telegram-init-data": tg.initData } : {}) },
        body: JSON.stringify({
          items: lines.map((l) => ({ productId: l.productId, sizeIndex: l.sizeIndex, qty: l.qty, note: l.note || undefined })),
          name, phone, type, payment,
          address: type === "delivery" ? address : undefined,
          location: type === "delivery" && geo ? geo : undefined,
          comment: comment || undefined,
          scheduledAt: schedule === "later" && scheduledAt ? new Date(scheduledAt).toISOString() : undefined,
          promoCode: promo?.code || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? t("Xatolik yuz berdi"));
      tg?.HapticFeedback?.notificationOccurred("success");
      setPlaced({ id: data.id, number: data.number, total: data.total, token: data.token });
      if (!tg && data.token) {
        saveWebOrder({ id: data.id, token: data.token });
        saveProfile({ name, phone, address });
        setHasWebOrders(true);
      }
      setCart([]);
      setComment("");
      setGeo(null);
      setSchedule("now");
      setScheduledAt("");
      setPromo(null);
      setPromoText("");
      setView("done");
      setMyOrders(null);
    } catch (e) {
      tg?.HapticFeedback?.notificationOccurred("error");
      setFormError(e instanceof Error ? e.message : t("Xatolik yuz berdi"));
    } finally {
      setSubmitting(false);
      tg?.MainButton.hideProgress();
    }
  }, [tg, name, phone, type, address, geo, comment, payment, lines, belowMin, shop, schedule, scheduledAt, promo, t]);

  // Yangi ma'lumotни qo'llaymiz va holat o'zgargan bo'lsa ovoz/bildirishnoma beramiz
  const applyOrders = useCallback((orders: MyOrder[]) => {
    const prev = prevStatusRef.current;
    const hadPrev = Object.keys(prev).length > 0;
    const changed = orders.some((o) => prev[o.id] && prev[o.id] !== o.status);
    prevStatusRef.current = Object.fromEntries(orders.map((o) => [o.id, o.status]));
    setMyOrders(orders);
    if (hadPrev && changed) {
      playDing();
      tg?.HapticFeedback?.notificationOccurred("success");
      showToast(t("🔔 Buyurtma holati yangilandi"));
    }
  }, [playDing, showToast, tg, t]);

  // Qayta buyurtma: o'tgan buyurtmадаги taomlarni (mavjudlarini) savatga qo'shadi
  const reorder = (o: MyOrder) => {
    haptic("medium");
    const adds: CartLine[] = [];
    let missing = 0;
    for (const it of o.items) {
      const p = it.productId ? productById.get(it.productId) : undefined;
      if (!p) { missing++; continue; }
      let si = p.sizes.findIndex((s) => s.label === it.size);
      if (si < 0) si = 0;
      adds.push({ productId: it.productId as string, sizeIndex: si, qty: it.qty });
    }
    if (adds.length === 0) { showToast(t("Bu taomlar hozir mavjud emas")); return; }
    setCart((c) => {
      const next = [...c];
      for (const a of adds) {
        const i = next.findIndex((l) => l.productId === a.productId && l.sizeIndex === a.sizeIndex);
        if (i === -1) next.push(a);
        else next[i] = { ...next[i], qty: next[i].qty + a.qty };
      }
      return next;
    });
    setView("cart");
    showToast(missing ? t("Savatga qo'shildi · {n} ta taom hozir yo'q", { n: missing }) : t("Savatga qo'shildi") + " 🔁");
  };

  // Mijoz o'z buyurtmasini bekor qiladi (faqat "new" holatда)
  const cancelOrder = (o: MyOrder) => {
    const doCancel = async () => {
      haptic("medium");
      const token = tg ? undefined : loadWebOrders().find((r) => r.id === o.id)?.token;
      try {
        const r = await fetch("/api/orders/cancel", {
          method: "POST",
          headers: { "content-type": "application/json", ...(tg ? { "x-telegram-init-data": tg.initData } : {}) },
          body: JSON.stringify({ id: o.id, token }),
        });
        const d = await r.json();
        if (!r.ok) throw new Error(d.error ?? t("Xatolik yuz berdi"));
        tg?.HapticFeedback?.notificationOccurred("success");
        showToast(t("Buyurtma bekor qilindi"));
        loadMyOrders();
      } catch (e) {
        showToast(e instanceof Error ? e.message : t("Bekor qilib bo'lmadi"));
      }
    };
    const msg = t("#{n} buyurtmani bekor qilasizmi?", { n: o.number });
    if (tg?.showConfirm) tg.showConfirm(msg, (ok) => { if (ok) doCancel(); });
    else if (typeof window !== "undefined" && window.confirm(msg)) doCancel();
  };

  const loadMyOrders = useCallback(async () => {
    if (tg) {
      const r = await fetch("/api/orders/mine", { headers: { "x-telegram-init-data": tg.initData } });
      if (r.ok) applyOrders((await r.json()).orders ?? []);
    } else {
      const refs = loadWebOrders();
      if (refs.length === 0) { setMyOrders([]); return; }
      const r = await fetch("/api/orders/track", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ orders: refs }),
      });
      if (r.ok) applyOrders((await r.json()).orders ?? []);
    }
  }, [tg, applyOrders]);

  // ---------- Telegram MainButton / BackButton ----------
  const mainAction = useRef<() => void>(() => {});
  const backAction = useRef<() => void>(() => {});

  const mainButton = (() => {
    if (sheet) return null;
    if (view === "menu" && itemsCount > 0) return { text: `🛒 ${t("Savat")} · ${t("{n} ta", { n: itemsCount })} · ${som(itemsTotal)}`, action: () => setView("cart") };
    if (view === "cart" && itemsCount > 0) return { text: `${t("Rasmiylashtirish")} · ${som(itemsTotal)}`, action: () => setView("checkout") };
    if (view === "checkout" && itemsCount > 0) return { text: `${t("Buyurtma berish")} · ${som(total)}`, action: submit };
    if (view === "done") return { text: t("Menyuga qaytish"), action: () => setView("menu") };
    return null;
  })();
  mainAction.current = mainButton?.action ?? (() => {});
  backAction.current = () => {
    if (sheet) setSheet(null);
    else if (view === "checkout") setView("cart");
    else setView("menu");
  };

  useEffect(() => {
    if (!tg) return;
    const onMain = () => mainAction.current();
    const onBack = () => backAction.current();
    tg.MainButton.onClick(onMain);
    tg.BackButton.onClick(onBack);
    return () => { tg.MainButton.offClick(onMain); tg.BackButton.offClick(onBack); };
  }, [tg]);

  useEffect(() => {
    if (!tg) return;
    // Mahsulot oynasi ochiq bo'lsa, MainButton'ni o'sha oyna boshqaradi
    if (sheet) { tg.BackButton.show(); return; }
    if (mainButton) {
      tg.MainButton.setParams({ text: mainButton.text, color: readBrandColor(), text_color: "#ffffff", is_active: !submitting, is_visible: true });
    } else tg.MainButton.hide();
    if (view !== "menu" || sheet) tg.BackButton.show();
    else tg.BackButton.hide();
  }, [tg, mainButton?.text, submitting, view, sheet]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (view === "orders") loadMyOrders();
    window.scrollTo({ top: 0 });
  }, [view, loadMyOrders]);

  // "Buyurtmalarim" ochiq turganda holatni avtomatik yangilab turamiz (har 20 s), faqat sahifa ko'rinib turganда.
  useEffect(() => {
    if (view !== "orders") return;
    const tick = () => { if (document.visibilityState === "visible") loadMyOrders(); };
    const id = setInterval(tick, 20000);
    document.addEventListener("visibilitychange", tick);
    return () => { clearInterval(id); document.removeEventListener("visibilitychange", tick); };
  }, [view, loadMyOrders]);

  // Brauzer avtomatik ovozni bloklamasligi uchun birinchi bosishда audio'ni "ochamiz".
  useEffect(() => {
    const unlock = () => {
      try {
        const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (Ctx) { const ctx = audioCtxRef.current ?? (audioCtxRef.current = new Ctx()); ctx.resume?.().catch(() => {}); }
      } catch { /* e'tiborsiz */ }
      window.removeEventListener("pointerdown", unlock);
    };
    window.addEventListener("pointerdown", unlock, { once: true });
    return () => window.removeEventListener("pointerdown", unlock);
  }, []);

  // Kategoriya filtri o'zgarganda tepaga qaytamiz (natijalar yangilanadi)
  const chooseCat = (id: string) => { haptic(); setActiveCat((prev) => (prev === id ? "" : id)); window.scrollTo({ top: 0, behavior: "smooth" }); };

  // ---------- Render ----------
  if (loadError) return <Centered emoji="😕" text={loadError} />;
  if (!shop) return <MenuSkeleton />;

  return (
    <div className={`mx-auto w-full max-w-6xl ${tg ? "pb-6" : "pb-28"}`}>
      {toast && (
        <div className="animate-toast pointer-events-none fixed inset-x-0 bottom-24 z-[60] flex justify-center px-4">
          <div className="flex items-center gap-2 rounded-full bg-green-500 px-4 py-2.5 text-sm font-bold text-white shadow-xl shadow-green-500/40">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 shrink-0" aria-hidden="true">
              <path d="M5 13l4 4L19 7" />
            </svg>
            <span className="line-clamp-1 max-w-[75vw]">{toast}</span>
          </div>
        </div>
      )}
      {view === "menu" && (
        <>
          <Header shop={shop} onOrders={() => setView("orders")} hasOrders={!!myOrders?.length || hasWebOrders} showHome={!tg} />

          {/* Hero banner — ko'zga tashlanadigan, mijozni darhol tortadigan */}
          <section className="px-4 pt-4 md:px-6">
            <div className="relative overflow-hidden rounded-3xl border border-brand/30 bg-gradient-to-br from-brand/25 via-card to-ink p-5 shadow-xl shadow-brand/10 md:p-7">
              <div className="pointer-events-none absolute -right-6 -top-6 text-[8rem] opacity-20 blur-[1px] md:text-[11rem]">🍲</div>
              <div className="pointer-events-none absolute right-10 bottom-2 animate-float text-5xl opacity-30 md:text-6xl">🔥</div>
              <div className="relative max-w-lg">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-brand/20 px-3 py-1 text-xs font-bold text-brand ring-1 ring-brand/40">
                  ⚡ {t("Issiq va tez yetkazib beramiz")}
                </span>
                <h1 className="mt-3 text-2xl font-black leading-tight text-fg md:text-4xl">
                  {t("Mazza qiladigan taomlar")}<br />{t("bir bosishda.")}
                </h1>
                <p className="mt-2 text-sm text-fg/70 md:text-base">{shop.slogan || t("Eng sara masalliqlar, issiqqina yetib keladi.")}</p>
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  {discountCount > 0 && (
                    <button
                      onClick={() => { haptic(); setOnlyDiscount(true); window.scrollTo({ top: 0, behavior: "smooth" }); }}
                      className="inline-flex items-center gap-2 rounded-full bg-brand px-4 py-2 text-[13px] font-bold text-white shadow-lg shadow-brand/40 transition hover:-translate-y-0.5 hover:bg-brand-dark md:px-5 md:py-2.5 md:text-sm"
                    >
                      🔥 {t("Chegirmalar")} · {t("{n} ta", { n: discountCount })}
                    </button>
                  )}
                  <div className="flex items-center gap-3 text-xs font-semibold text-fg/70">
                    <span className="inline-flex items-center gap-1">🚀 {shop.deliveryFee > 0 ? som(shop.deliveryFee) : t("Bepul")} {t("yetkazish")}</span>
                    <span className="inline-flex items-center gap-1">🕒 {shop.workHours}</span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Sticky filtr paneli */}
          <div className="sticky top-0 z-20 mt-4 border-y border-line bg-ink/95 backdrop-blur">
            <div className="px-4 pt-3 md:px-6">
              <div className="relative">
                <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-base text-muted">🔍</span>
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={t("Taom qidirish...")}
                  className="w-full rounded-2xl border border-line bg-card py-3 pl-11 pr-11 text-sm text-fg placeholder:text-muted outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/25"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    aria-label={t("Qidiruvni tozalash")}
                    className="absolute right-3 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full bg-card-2 text-xs text-muted transition hover:text-fg"
                  >
                    ✕
                  </button>
                )}
              </div>
            </div>

            {/* Filtr chiplari: chegirma, narx, kategoriyalar */}
            <div className="no-scrollbar flex items-center gap-2 overflow-x-auto px-4 py-3 md:px-6">
              <FilterChip active={onlyDiscount} onClick={() => { haptic(); setOnlyDiscount((v) => !v); }}>
                🔥 {t("Chegirma")}{discountCount > 0 ? ` ${discountCount}` : ""}
              </FilterChip>
              {maxP > 0 && (
                <FilterChip active={priceBucket > 0 || showPrice} onClick={() => { haptic(); setShowPrice((v) => !v); }}>
                  💰 {priceBucket > 0 ? priceBuckets[priceBucket].short : t("Narx")} <span className="text-[10px] opacity-70">▾</span>
                </FilterChip>
              )}
              <span className="mx-0.5 h-5 w-px shrink-0 bg-line" />
              <FilterChip active={!activeCat} onClick={() => chooseCat("")}>{t("Hammasi")}</FilterChip>
              {categories.map((c) => (
                <FilterChip key={c.id} active={activeCat === c.id} onClick={() => chooseCat(c.id)}>
                  {c.emoji} {c.name}
                </FilterChip>
              ))}
            </div>

            {/* Narx oralig'i tanlovi (ochilganda) */}
            {showPrice && maxP > 0 && (
              <div className="animate-fade flex flex-wrap gap-2 border-t border-line/60 px-4 pb-3 pt-3 md:px-6">
                {priceBuckets.map((b, i) => (
                  <button
                    key={i}
                    onClick={() => { haptic(); setPriceBucket(i); }}
                    className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                      priceBucket === i ? "border-gold bg-gold/15 text-gold" : "border-line bg-card text-fg/70 hover:border-gold/40"
                    }`}
                  >
                    {b.label}
                  </button>
                ))}
              </div>
            )}

            {/* Faol filtrlar soni + tozalash */}
            {anyFilter && (
              <div className="flex items-center justify-between border-t border-line/60 px-4 py-2 text-xs md:px-6">
                <span className="font-semibold text-muted">{t("{n} ta taom topildi", { n: filtered.length })}</span>
                <button onClick={() => { haptic(); clearFilters(); }} className="inline-flex items-center gap-1 font-bold text-brand transition hover:text-brand-dark">
                  ✕ {t("Tozalash")}
                </button>
              </div>
            )}
          </div>

          {!shop.isOpen && (
            <div className="mx-4 mt-4 rounded-2xl border border-gold/30 bg-gold/10 p-4 text-sm text-gold">
              {shop.manualClosed ? (
                <>
                  ⏸️ {t("Hozircha vaqtincha yopiqmiz — tez orada qaytamiz! Menyuni ko'rib turishingiz mumkin.")}
                  {shop.closedNote ? <span className="mt-1 block opacity-90">{shop.closedNote}</span> : null}
                </>
              ) : (
                <>⏰ {t("Hozir yopiqmiz. Ish vaqti: {h}. Menyuni ko'rishingiz mumkin.", { h: shop.workHours })}</>
              )}
            </div>
          )}

          {categories.length === 0 && <Centered emoji="🍲" text={t("Menyu tez orada qo'shiladi")} />}

          {anyFilter ? (
            /* Filtrlangan natijalar — tekis grid */
            filtered.length === 0 ? (
              <Centered emoji="🔍" text={t("Bu filtrlar bo'yicha taom topilmadi")} action={{ label: t("Filtrlarni tozalash"), onClick: clearFilters }} />
            ) : (
              <section className="animate-fade px-4 pt-5 md:px-6">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:gap-4 lg:grid-cols-4 xl:grid-cols-5">
                  {filtered.map((p) => (
                    <ProductCard
                      key={p.id}
                      product={p}
                      emoji={p.emoji}
                      inCart={qtyInCart(p.id)}
                      onOpen={() => { haptic(); setSheet({ product: p, emoji: p.emoji }); }}
                      onQuickAdd={() => (p.sizes.length === 1 ? addToCart(p.id, 0, 1) : setSheet({ product: p, emoji: p.emoji }))}
                    />
                  ))}
                </div>
              </section>
            )
          ) : (
            <>
              {/* Mashhur taomlar — gorizontal karusel */}
              {popular.length > 0 && (
                <section className="pt-5">
                  <h2 className="mb-3 px-4 text-xl font-extrabold md:px-6 md:text-2xl">🔥 {t("Mashhur taomlar")}</h2>
                  <div className="no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1 md:px-6 md:gap-4">
                    {popular.map((p) => (
                      <div key={p.id} className="w-40 shrink-0 snap-start sm:w-44 md:w-48">
                        <ProductCard
                          product={p}
                          emoji={p.emoji}
                          inCart={qtyInCart(p.id)}
                          onOpen={() => { haptic(); setSheet({ product: p, emoji: p.emoji }); }}
                          onQuickAdd={() => (p.sizes.length === 1 ? addToCart(p.id, 0, 1) : setSheet({ product: p, emoji: p.emoji }))}
                        />
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Kategoriya bo'limlari */}
              {categories.map((c) => (
                <section key={c.id} className="px-4 pt-6 md:px-6">
                  <h2 className="mb-3 text-xl font-extrabold md:text-2xl">{c.emoji} {c.name}</h2>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:gap-4 lg:grid-cols-4 xl:grid-cols-5">
                    {c.products.map((p) => (
                      <ProductCard
                        key={p.id}
                        product={p}
                        emoji={c.emoji}
                        inCart={qtyInCart(p.id)}
                        onOpen={() => { haptic(); setSheet({ product: p, emoji: c.emoji }); }}
                        onQuickAdd={() => (p.sizes.length === 1 ? addToCart(p.id, 0, 1) : setSheet({ product: p, emoji: c.emoji }))}
                      />
                    ))}
                  </div>
                </section>
              ))}
            </>
          )}

          <SiteFooter shopName={shop.name} phone={shop.phone} botUsername={shop.botUsername} instagram={shop.instagram} className="mt-12" />
        </>
      )}

      {view === "cart" && (
        <Page title={`🛒 ${t("Savat")}`} onBack={tg ? undefined : () => setView("menu")}>
          {lines.length === 0 ? (
            <Centered emoji="🛒" text={t("Savatingiz bo'sh")} action={{ label: t("Menyuga o'tish"), onClick: () => setView("menu") }} />
          ) : (
            <>
              <div className="space-y-3">
                {lines.map((l) => (
                  <div key={`${l.productId}-${l.sizeIndex}`} className="rounded-2xl bg-card p-3">
                    <div className="flex items-center gap-3">
                      <Thumb src={l.product.image} emoji="🍲" emojiSize="text-3xl" className="h-16 w-16 rounded-xl" />
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-semibold">{l.product.name}</div>
                        {l.size.label && <div className="text-xs text-muted">{l.size.label}</div>}
                        <div className="mt-1 flex items-center gap-2 text-sm">
                          {l.product.discountPercent > 0 && <span className="text-xs text-muted line-through">{som(l.size.price * l.qty)}</span>}
                          <span className="font-bold text-price">{som(l.price * l.qty)}</span>
                        </div>
                      </div>
                      <Stepper qty={l.qty} onMinus={() => changeQty(l.productId, l.sizeIndex, -1)} onPlus={() => changeQty(l.productId, l.sizeIndex, 1)} />
                    </div>
                    <input
                      value={l.note ?? ""}
                      onChange={(e) => setItemNote(l.productId, l.sizeIndex, e.target.value)}
                      placeholder={t("Izoh (ixtiyoriy): piyozsiz, achchiqroq...")}
                      maxLength={200}
                      className="mt-2.5 w-full rounded-lg border border-line bg-card-2 px-3 py-2 text-xs text-fg placeholder:text-muted outline-none focus:border-brand"
                    />
                  </div>
                ))}
              </div>
              <button onClick={() => setView("menu")} className="mt-4 w-full rounded-2xl border border-dashed border-line py-3 text-sm text-muted">
                + {t("Yana qo'shish")}
              </button>
              <Totals itemsTotal={itemsTotal} />
              {belowMin && <p className="mt-3 text-sm text-gold">{t("Minimal buyurtma: {x}", { x: som(shop.minOrder) })}</p>}
              {!tg && <FallbackButton label={`${t("Rasmiylashtirish")} · ${som(itemsTotal)}`} onClick={() => setView("checkout")} />}
            </>
          )}
        </Page>
      )}

      {view === "checkout" && (
        <Page title={`📝 ${t("Buyurtmani rasmiylashtirish")}`} onBack={tg ? undefined : () => setView("cart")}>
          <Field label={t("Ismingiz")}>
            <input value={name} onChange={(e) => setName(e.target.value)} className={inputCls} placeholder={t("Ism")} />
          </Field>
          <Field label={t("Telefon raqam")}>
            <div className="flex gap-2">
              <input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" className={inputCls} placeholder="+998 90 123 45 67" />
              {tg?.requestContact && tg.isVersionAtLeast("6.9") && (
                <button
                  type="button"
                  onClick={() =>
                    tg.requestContact!((ok, res) => {
                      const p = res?.responseUnsafe?.contact?.phone_number;
                      if (ok && p) setPhone(p.startsWith("+") ? p : `+${p}`);
                    })
                  }
                  className="shrink-0 rounded-xl bg-card-2 px-3 text-sm"
                  title={t("Telegram raqamini ulashish")}
                >
                  📱
                </button>
              )}
            </div>
          </Field>

          <Field label={t("Qanday olasiz?")}>
            <Segmented
              value={type}
              onChange={(v) => setType(v as "delivery" | "pickup")}
              options={[
                { value: "delivery", label: `🚗 ${t("Yetkazib berish")}`, hint: shop.deliveryFee ? `+${som(shop.deliveryFee)}` : t("bepul") },
                { value: "pickup", label: `🏃 ${t("Olib ketaman")}`, hint: t("bepul") },
              ]}
            />
          </Field>

          {type === "delivery" ? (
            <>
              <Field label={t("Yetkazish nuqtasi (xaritada)")}>
                <MapPicker
                  value={geo}
                  onChange={(p) => setGeo(p)}
                  center={zoneCenter}
                  radiusKm={shop.deliveryRadiusKm}
                />
              </Field>
              {zoneOn && (
                <p className={`-mt-2 mb-2 text-xs ${geo ? (pinInZone ? "text-green-400" : "text-gold") : "text-muted"}`}>
                  {!geo
                    ? `🛵 ${t("Yetkazish manzilini xaritada belgilang (o'zingiz yoki uydagilar uchun). Zona: {km} km — to'q sariq doira ichida.", { km: shop.deliveryRadiusKm })}`
                    : pinInZone
                      ? `✅ ${t("Manzil yetkazish zonasi ichida.")}`
                      : `⚠️ ${t("Afsus, bu joyda xizmatimiz mavjud emas — zonadan tashqarida ({km} km).", { km: shop.deliveryRadiusKm })}`}
                </p>
              )}
              <Field label={t("Qo'shimcha (uy/kvartira, mo'ljal) — ixtiyoriy")}>
                <textarea value={address} onChange={(e) => setAddress(e.target.value)} rows={2} className={inputCls}
                  placeholder={t("Masalan: 3-uy, 2-qavat, do'kon yonida")} />
              </Field>
            </>
          ) : (
            <p className="mb-4 rounded-xl bg-card p-3 text-sm text-muted">📍 {t("Olib ketish manzili: {addr}", { addr: shop.address })}</p>
          )}

          <Field label={t("Qachon kerak?")}>
            <Segmented
              value={schedule}
              onChange={(v) => { haptic(); setSchedule(v as "now" | "later"); }}
              options={[
                { value: "now", label: `⚡ ${t("Hozir")}` },
                { value: "later", label: `⏰ ${t("Belgilangan vaqt")}` },
              ]}
            />
            {schedule === "later" && (
              <input
                type="datetime-local"
                value={scheduledAt}
                min={minDateTime}
                onChange={(e) => setScheduledAt(e.target.value)}
                className={`${inputCls} mt-3`}
              />
            )}
          </Field>

          <Field label={t("To'lov (buyurtma olganda)")}>
            <div className="grid grid-cols-3 gap-2">
              {([
                ["cash", "💵", "Naqd"],
                ["click", "📲", "Click"],
                ["card", "💳", "Karta"],
              ] as const).map(([v, icon, label]) => (
                <button key={v} type="button" onClick={() => { haptic(); setPayment(v); }}
                  className={`rounded-xl border py-3 text-sm font-semibold transition ${
                    payment === v ? "border-brand bg-brand/15 text-fg" : "border-line bg-card text-muted"
                  }`}>
                  <div className="text-xl">{icon}</div>{t(label)}
                </button>
              ))}
            </div>
          </Field>

          <Field label={t("Izoh (ixtiyoriy)")}>
            <input value={comment} onChange={(e) => setComment(e.target.value)} className={inputCls} placeholder={t("Masalan: piyozsiz, achchiqroq")} />
          </Field>

          <Field label={`🎟 ${t("Promo-kod")}`}>
            {promo ? (
              <div className="flex items-center justify-between rounded-xl border border-green-500/40 bg-green-500/10 px-3 py-2.5 text-sm">
                <span className="font-semibold text-green-300">✅ {promo.code} · −{som(promoDiscount)}</span>
                <button type="button" onClick={clearPromo} className="text-xs font-semibold text-muted hover:text-fg">✕ {t("Olib tashlash")}</button>
              </div>
            ) : (
              <div className="flex gap-2">
                <input value={promoText} onChange={(e) => { setPromoText(e.target.value.toUpperCase()); setPromoMsg(""); }}
                  onKeyDown={(e) => e.key === "Enter" && applyPromo()} className={inputCls} placeholder={t("Kodingiz bo'lsa kiriting")} maxLength={24} />
                <button type="button" onClick={applyPromo} disabled={promoBusy || !promoText.trim()}
                  className="shrink-0 rounded-xl bg-card-2 px-4 text-sm font-semibold text-fg transition active:scale-95 disabled:opacity-50">
                  {promoBusy ? "..." : t("Qo'llash")}
                </button>
              </div>
            )}
            {promoMsg && <p className="mt-1.5 text-xs text-red-300">{promoMsg}</p>}
          </Field>

          <Totals itemsTotal={itemsTotal} deliveryFee={deliveryFee} discount={promoDiscount} discountLabel={promo?.code} total={total} />
          {formError && <p className="mt-3 rounded-xl bg-red-500/15 p-3 text-sm text-red-300">{formError}</p>}
          {!tg && (
            <FallbackButton
              label={submitting ? t("Yuborilmoqda...") : `${t("Buyurtma berish")} · ${som(total)}`}
              onClick={submit}
              disabled={submitting}
            />
          )}
        </Page>
      )}

      {view === "done" && placed && (
        <div className="animate-fade flex min-h-dvh flex-col items-center justify-center px-6 text-center">
          <div className="animate-pop mb-4 text-7xl">🎉</div>
          <h1 className="text-2xl font-extrabold">{t("Buyurtma #{n} qabul qilindi!", { n: placed.number })}</h1>
          <p className="mt-2 text-muted">{t("Jami")}: <span className="font-bold text-price">{som(placed.total)}</span></p>
          <p className="mt-4 max-w-xs text-sm text-muted">
            {tg
              ? t("Operator tez orada tasdiqlaydi. Holat o'zgarganda Telegram orqali xabar beramiz.")
              : t("Operator tez orada siz bilan bog'lanadi. Holatni shu sahifadagi \"Buyurtmalarim\" bo'limida kuzatishingiz mumkin.")}
          </p>
          {!tg && placed.token && shop.botUsername && (
            <a
              href={`https://t.me/${shop.botUsername}?start=o_${placed.id}_${placed.token}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 inline-block rounded-2xl px-6 py-3 font-semibold text-white"
              style={{ backgroundColor: "#2AABEE" }}
            >
              📲 {t("Holatni Telegram'da kuzatish")}
            </a>
          )}
          <button onClick={() => setView("orders")} className="mt-6 text-sm font-semibold text-brand">{t("Buyurtmalarim")} →</button>
          {!tg && (
            <button onClick={() => setView("menu")} className="mt-3 text-sm font-semibold text-muted">{t("Menyuga qaytish")}</button>
          )}
        </div>
      )}

      {view === "orders" && (
        <Page title={`📦 ${t("Buyurtmalarim")}`} onBack={tg ? undefined : () => setView("menu")}>
          {myOrders === null ? (
            <Centered emoji="⏳" text={t("Yuklanmoqda...")} />
          ) : myOrders.length === 0 ? (
            <Centered emoji="📭" text={t("Hali buyurtma bermagansiz")} />
          ) : (
            <div className="space-y-3">
              {myOrders.map((o) => (
                <div key={o.id} className="rounded-2xl bg-card p-4">
                  <div className="flex items-center justify-between">
                    <span className="font-bold">#{o.number}</span>
                    <StatusChip status={o.status} />
                  </div>
                  <div className="mt-2 text-sm text-muted">
                    {o.items.map((i) => `${i.name}${i.size ? ` (${i.size})` : ""} × ${i.qty}`).join(", ")}
                  </div>
                  {o.status !== "done" && o.status !== "cancelled" && <OrderTimeline order={o} />}
                  {o.status !== "done" && o.status !== "cancelled" && (o.scheduledAt || shop.etaMax > 0) && (
                    <p className="mt-2 text-center text-xs text-muted">
                      {o.scheduledAt
                        ? `⏰ ${t("Rejalashtirilgan: {dt}", { dt: new Date(o.scheduledAt).toLocaleString("ru-RU", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) })}`
                        : o.status === "on_way"
                          ? `⏱️ ${t("Kuryer yo'lda — tez orada yetib boradi")}`
                          : `⏱️ ${o.type === "delivery"
                              ? t("Taxminan {a}–{b} daqiqada yetkazamiz", { a: shop.etaMin, b: shop.etaMax })
                              : t("Taxminan {a}–{b} daqiqada tayyor bo'ladi", { a: shop.etaMin, b: shop.etaMax })}`}
                    </p>
                  )}
                  <div className="mt-3 flex justify-between text-sm">
                    <span className="text-muted">{new Date(o.createdAt).toLocaleString("ru-RU", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}</span>
                    <span className="font-bold text-price">{som(o.total)}</span>
                  </div>
                  {o.status === "done" || o.status === "cancelled" ? (
                    <button
                      onClick={() => reorder(o)}
                      className="mt-3 w-full rounded-xl border border-brand/40 bg-brand/10 py-2.5 text-sm font-semibold text-brand transition active:scale-[0.99]"
                    >
                      🔁 {t("Yana buyurtma")}
                    </button>
                  ) : (
                    <div className="mt-3 flex gap-2">
                      <a
                        href={`tel:${(shop.phone || "").replace(/[^\d+]/g, "")}`}
                        className="flex-1 rounded-xl border border-line bg-card-2 py-2.5 text-center text-sm font-semibold text-fg transition active:scale-[0.99]"
                      >
                        📞 {t("Qo'ng'iroq")}
                      </a>
                      {o.status === "new" && (
                        <button
                          onClick={() => cancelOrder(o)}
                          className="flex-1 rounded-xl border border-red-500/40 bg-red-500/10 py-2.5 text-sm font-semibold text-red-300 transition active:scale-[0.99]"
                        >
                          ✕ {t("Bekor qilish")}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ))}
              <button onClick={loadMyOrders} className="w-full py-3 text-sm text-muted">↻ {t("Yangilash")}</button>
            </div>
          )}
        </Page>
      )}

      {/* Telegram tashqarisida (brauzerda sinash uchun) pastki tugma */}
      {!tg && view === "menu" && itemsCount > 0 && (
        <FallbackButton key={bump} label={`🛒 ${t("Savat")} · ${t("{n} ta", { n: itemsCount })} · ${som(itemsTotal)}`} onClick={() => setView("cart")} />
      )}

      {sheet && (
        <ProductSheet
          product={sheet.product}
          emoji={sheet.emoji}
          onClose={() => setSheet(null)}
          onAdd={(sizeIndex, qty) => { addToCart(sheet.product.id, sizeIndex, qty); setSheet(null); }}
          haptic={haptic}
          tg={tg}
        />
      )}
    </div>
  );
}

// ================= Komponentlar =================
const inputCls =
  "w-full rounded-xl border border-line bg-card px-4 py-3 text-[15px] text-fg placeholder:text-muted outline-none focus:border-brand";

// Menyu yuklanayotganda — bo'sh ekran o'rniga haqiqiy layoutга o'xshash skeleton
function Skel({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-xl bg-card-2 ${className}`} />;
}
function MenuSkeleton() {
  return (
    <div className="mx-auto w-full max-w-6xl pb-10">
      {/* Header */}
      <div className="flex items-center gap-3 px-4 pb-4 pt-5 md:px-6 md:pt-8">
        <Skel className="h-14 w-14 shrink-0 rounded-full md:h-20 md:w-20" />
        <div className="flex-1 space-y-2">
          <Skel className="h-5 w-40 max-w-[55%]" />
          <Skel className="h-3 w-28 max-w-[40%]" />
        </div>
      </div>
      {/* Hero */}
      <div className="px-4 pt-4 md:px-6">
        <Skel className="h-40 w-full rounded-3xl md:h-52" />
      </div>
      {/* Qidiruv + chiplar */}
      <div className="space-y-3 px-4 pt-5 md:px-6">
        <Skel className="h-11 w-full rounded-xl" />
        <div className="flex gap-2 overflow-hidden">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skel key={i} className="h-9 w-24 shrink-0 rounded-full" />
          ))}
        </div>
      </div>
      {/* Mahsulot kartalari */}
      <div className="grid grid-cols-2 gap-3 px-4 pt-5 md:grid-cols-3 md:px-6 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="overflow-hidden rounded-2xl border border-line bg-card">
            <Skel className="aspect-square w-full rounded-none" />
            <div className="space-y-2 p-3">
              <Skel className="h-4 w-4/5" />
              <Skel className="h-3 w-3/5" />
              <Skel className="mt-1 h-9 w-full rounded-lg" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Header({ shop, onOrders, hasOrders, showHome }: { shop: Shop; onOrders?: () => void; hasOrders: boolean; showHome?: boolean }) {
  const t = useT();
  return (
    <header className="glow-brand-header relative px-4 pb-4 pt-5 md:px-6 md:pt-8">
      <div className="relative flex items-center gap-2 md:gap-3">
        <Image src="/logo-sm.png" width={80} height={80} alt={shop.name} priority className="h-11 w-11 shrink-0 rounded-full ring-2 ring-brand/60 md:h-20 md:w-20" />
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-base font-extrabold leading-tight md:text-2xl">{shop.name}</h1>
          <p className="hidden truncate text-xs font-semibold tracking-wide text-gold sm:block">{shop.slogan}</p>
          <p className="mt-0.5 hidden truncate text-xs text-muted sm:block">
            <span className={shop.isOpen ? "text-green-400" : "text-red-400"}>●</span>{" "}
            {shop.isOpen ? t("Ochiq") : shop.manualClosed ? t("Vaqtincha yopiq") : t("Yopiq")}
            {!shop.manualClosed && <> · {shop.workHours}</>}
          </p>
        </div>
        <ThemeSwitcher />
        <LangSwitcher />
        {showHome && (
          <Link href="/" className="rounded-full border border-line bg-card/70 p-2 text-base backdrop-blur transition hover:border-brand/40 md:p-3 md:text-lg" aria-label={t("Bosh sahifa")} title={t("Bosh sahifa")}>🏠</Link>
        )}
        {onOrders && (
          <button onClick={onOrders} className="relative rounded-full border border-line bg-card/70 p-2 text-base backdrop-blur transition hover:border-brand/40 md:p-3 md:text-lg" aria-label={t("Buyurtmalarim")}>
            📦
            {hasOrders && <span className="absolute right-1 top-1 h-2.5 w-2.5 rounded-full bg-brand ring-2 ring-ink" />}
          </button>
        )}
      </div>
    </header>
  );
}

function Thumb({ src, emoji, className, emojiSize = "text-5xl sm:text-6xl" }: {
  src: string | null; emoji: string; className: string; emojiSize?: string;
}) {
  return src ? (
    <div className={`${className} relative overflow-hidden`}>
      <Image src={src} alt="" fill sizes="(max-width: 768px) 50vw, 400px" className="object-cover" />
    </div>
  ) : (
    <div className={`${className} placeholder-food relative flex items-center justify-center overflow-hidden`}>
      <span className={`select-none ${emojiSize} drop-shadow-[0_8px_16px_rgba(0,0,0,0.55)]`}>{emoji}</span>
      <span className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-white/5" />
    </div>
  );
}

function FilterChip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-[13px] font-semibold transition md:px-4 md:py-2 md:text-sm ${
        active
          ? "border-brand bg-brand text-white shadow-md shadow-brand/30"
          : "border-line bg-card text-fg/70 hover:border-brand/40 hover:text-fg"
      }`}
    >
      {children}
    </button>
  );
}

function ProductCard({ product, emoji, inCart, onOpen, onQuickAdd }: {
  product: Product; emoji: string; inCart: number; onOpen: () => void; onQuickAdd: () => void;
}) {
  const t = useT();
  const minPrice = Math.min(...product.sizes.map((s) => s.price));
  const discount = product.discountPercent ?? 0;
  const discMin = discountedPrice(minPrice, discount);
  const [added, setAdded] = useState(false);
  const addedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (addedTimer.current) clearTimeout(addedTimer.current); }, []);
  const handleAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    onQuickAdd();
    // Faqat bitta o'lchamli mahsulot to'g'ridan qo'shiladi — shunda ✓ ko'rsatamiz
    if (product.sizes.length === 1) {
      setAdded(true);
      if (addedTimer.current) clearTimeout(addedTimer.current);
      addedTimer.current = setTimeout(() => setAdded(false), 1100);
    }
  };
  return (
    <div
      className="card-elev group flex h-full cursor-pointer flex-col overflow-hidden rounded-2xl border border-line bg-card transition duration-200 hover:-translate-y-1 hover:border-brand/40"
      onClick={onOpen}
    >
      <div className="relative overflow-hidden">
        <Thumb src={product.image} emoji={emoji} className="aspect-square w-full transition-transform duration-300 group-hover:scale-[1.06]" />
        <span className="card-img-scrim pointer-events-none absolute inset-0" />
        {inCart > 0 && (
          <span className="absolute left-2 top-2 flex h-6 min-w-6 items-center justify-center rounded-full bg-brand px-2 text-xs font-bold text-white shadow-md shadow-brand/40">{inCart}</span>
        )}
        {discount > 0 && (
          <span className="absolute right-2 top-2 rounded-full bg-coral px-2 py-0.5 text-[11px] font-extrabold text-ink shadow-md shadow-coral/40">🔥 −{discount}%</span>
        )}
      </div>
      <div className="flex flex-1 flex-col p-2.5 sm:p-3">
        <h3 className="line-clamp-2 text-sm font-bold leading-tight">{product.name}</h3>
        {product.description && <p className="mt-1 line-clamp-2 text-xs text-muted">{product.description}</p>}
        <div className="mt-auto flex items-center justify-between gap-1 pt-3">
          {discount > 0 ? (
            <span className="flex min-w-0 flex-col leading-tight">
              <span className="text-[11px] text-muted line-through">{som(minPrice)}</span>
              <span className="text-[15px] font-extrabold text-price">{som(discMin)}</span>
            </span>
          ) : (
            <span className="min-w-0 whitespace-nowrap text-[15px] font-extrabold text-price">{som(minPrice)}</span>
          )}
          <button
            onClick={handleAdd}
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white shadow-md transition active:scale-90 ${added ? "bg-green-500 shadow-green-500/40" : "bg-brand shadow-brand/30 hover:bg-brand-dark"}`}
            aria-label={t("Savatga qo'shish")}
          >
            {added ? (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="animate-pop h-[18px] w-[18px]" aria-hidden="true">
                <path d="M5 13l4 4L19 7" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="h-[18px] w-[18px]" aria-hidden="true">
                <circle cx="9" cy="20" r="1.4" />
                <circle cx="18" cy="20" r="1.4" />
                <path d="M2.5 3h2l2.3 11.4a1.6 1.6 0 0 0 1.6 1.3h8.1a1.6 1.6 0 0 0 1.6-1.3L21 7H6" />
              </svg>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

function ProductSheet({ product, emoji, onClose, onAdd, haptic, tg }: {
  product: Product; emoji: string; onClose: () => void; onAdd: (sizeIndex: number, qty: number) => void;
  haptic: () => void; tg: TgWebApp | null;
}) {
  const t = useT();
  const [sizeIndex, setSizeIndex] = useState(0);
  const [qty, setQty] = useState(1);
  const discount = product.discountPercent ?? 0;
  const origPrice = product.sizes[sizeIndex].price * qty;
  const price = discountedPrice(product.sizes[sizeIndex].price, discount) * qty;

  const addRef = useRef(() => onAdd(sizeIndex, qty));
  addRef.current = () => onAdd(sizeIndex, qty);
  useEffect(() => {
    if (!tg) return;
    const cb = () => addRef.current();
    tg.MainButton.onClick(cb);
    return () => tg.MainButton.offClick(cb);
  }, [tg]);
  useEffect(() => {
    tg?.MainButton.setParams({ text: `${t("Savatga qo'shish")} · ${som(price)}`, color: readBrandColor(), text_color: "#ffffff", is_visible: true, is_active: true });
  }, [tg, price, t]);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6" onClick={onClose}>
      <div className="animate-fade absolute inset-0 bg-black/70" />
      <div className="animate-sheet relative max-h-[92dvh] w-full overflow-y-auto rounded-t-3xl bg-card pb-6 sm:max-w-lg sm:rounded-3xl md:max-w-3xl md:pb-0" onClick={(e) => e.stopPropagation()}>
        <div className="md:grid md:grid-cols-2">
        <div className="relative">
          <Thumb src={product.image} emoji={emoji} emojiSize="text-7xl sm:text-8xl" className="aspect-[4/3] w-full md:aspect-auto md:h-full md:min-h-[420px]" />
          {discount > 0 && (
            <span className="absolute left-3 top-3 rounded-full bg-red-500 px-2.5 py-1 text-xs font-extrabold shadow-md shadow-red-500/40">−{discount}%</span>
          )}
          <button onClick={onClose} className="absolute right-3 top-3 h-9 w-9 rounded-full bg-black/60 text-white text-lg" aria-label={t("Yopish")}>✕</button>
        </div>
        <div className="p-5 md:flex md:flex-col md:justify-center md:p-8">
          <h2 className="text-2xl font-extrabold md:text-3xl">{product.name}</h2>
          {product.description && <p className="mt-2 text-sm text-muted">{product.description}</p>}

          {product.sizes.length > 1 && (
            <div className="mt-5">
              <Segmented
                value={String(sizeIndex)}
                onChange={(v) => { haptic(); setSizeIndex(Number(v)); }}
                options={product.sizes.map((s, i) => ({ value: String(i), label: s.label || `${i + 1}`, hint: som(discountedPrice(s.price, discount)) }))}
              />
            </div>
          )}

          <div className="mt-6 flex items-center justify-between">
            <Stepper qty={qty} onMinus={() => { haptic(); setQty((q) => Math.max(1, q - 1)); }} onPlus={() => { haptic(); setQty((q) => Math.min(50, q + 1)); }} big />
            <span className="flex flex-col items-end leading-tight">
              {discount > 0 && <span className="text-sm text-muted line-through">{som(origPrice)}</span>}
              <span className="text-2xl font-extrabold text-price">{som(price)}</span>
            </span>
          </div>

          {!tg && (
            <button onClick={() => onAdd(sizeIndex, qty)} className="mt-6 w-full rounded-2xl bg-brand py-4 font-bold text-white active:bg-brand-dark">
              {t("Savatga qo'shish")} · {som(price)}
            </button>
          )}
        </div>
        </div>
      </div>
    </div>
  );
}

function Stepper({ qty, onMinus, onPlus, big }: { qty: number; onMinus: () => void; onPlus: () => void; big?: boolean }) {
  const t = useT();
  const btn = `${big ? "h-11 w-11 text-2xl" : "h-8 w-8 text-lg"} flex items-center justify-center rounded-full bg-card-2 font-bold active:scale-90`;
  return (
    <div className="flex items-center gap-3">
      <button onClick={onMinus} className={btn} aria-label={t("Kamaytirish")}>−</button>
      <span className={`${big ? "text-xl" : ""} min-w-6 text-center font-bold`}>{qty}</span>
      <button onClick={onPlus} className={btn} aria-label={t("Ko'paytirish")}>+</button>
    </div>
  );
}

function Segmented({ value, onChange, options }: {
  value: string; onChange: (v: string) => void; options: { value: string; label: string; hint?: string }[];
}) {
  return (
    <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
      {options.map((o) => (
        <button key={o.value} type="button" onClick={() => onChange(o.value)}
          className={`rounded-xl border px-2 py-3 text-sm font-semibold transition ${
            value === o.value ? "border-brand bg-brand/15 text-fg" : "border-line bg-card-2 text-muted"
          }`}>
          {o.label}
          {o.hint && <div className="mt-0.5 text-xs font-normal opacity-80">{o.hint}</div>}
        </button>
      ))}
    </div>
  );
}

function Totals({ itemsTotal, deliveryFee, discount, discountLabel, total }: { itemsTotal: number; deliveryFee?: number; discount?: number; discountLabel?: string; total?: number }) {
  const t = useT();
  return (
    <div className="mt-6 space-y-2 rounded-2xl bg-card p-4 text-sm">
      <Row label={t("Mahsulotlar")} value={som(itemsTotal)} />
      {deliveryFee !== undefined && <Row label={t("Yetkazib berish")} value={deliveryFee ? som(deliveryFee) : t("bepul")} />}
      {!!discount && <Row label={<span className="text-green-300">🎟 {t("Chegirma")}{discountLabel ? ` (${discountLabel})` : ""}</span>} value={<span className="text-green-300">−{som(discount)}</span>} />}
      <div className="border-t border-line pt-2">
        <Row label={<b className="text-base">{t("Jami")}</b>} value={<b className="text-base text-price">{som(total ?? itemsTotal)}</b>} />
      </div>
    </div>
  );
}
const Row = ({ label, value }: { label: React.ReactNode; value: React.ReactNode }) => (
  <div className="flex items-center justify-between"><span className="text-muted">{label}</span><span>{value}</span></div>
);

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="mb-4 block">
      <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted">{label}</span>
      {children}
    </label>
  );
}

function Page({ title, onBack, children }: { title: string; onBack?: () => void; children: React.ReactNode }) {
  return (
    <div className="animate-fade mx-auto w-full max-w-xl px-4 pt-5 md:pt-8">
      <div className="mb-5 flex items-center gap-3">
        {onBack && <button onClick={onBack} className="rounded-full bg-card-2 px-3 py-1.5 text-sm">←</button>}
        <h1 className="text-xl font-extrabold">{title}</h1>
      </div>
      {children}
    </div>
  );
}

function StatusChip({ status }: { status: string }) {
  const t = useT();
  const color =
    status === "done" ? "bg-green-500/15 text-green-300"
    : status === "cancelled" ? "bg-red-500/15 text-red-300"
    : "bg-brand/15 text-brand";
  return <span className={`rounded-full px-3 py-1 text-xs font-semibold ${color}`}>{t(STATUS_LABEL[status] ?? status)}</span>;
}

/** Buyurtma bosqichlari (progress) — bot xabaridagi kabi, lekin saytда chiroyliroq */
function OrderTimeline({ order }: { order: MyOrder }) {
  const t = useT();
  const steps = orderSteps(order.status, order.type, (order.history ?? []).map((h) => h.status));
  const n = steps.length;
  const activeIdx = steps.findIndex((s) => s.state === "current");
  const doneCount = steps.filter((s) => s.state === "done").length;
  const filledIdx = activeIdx >= 0 ? activeIdx : Math.max(0, doneCount - 1);
  const fill = n > 1 ? (filledIdx / (n - 1)) * 100 : 0;
  return (
    <div className="mt-3">
      <div className="relative flex justify-between">
        <div className="absolute left-3 right-3 top-3 h-0.5 bg-line" />
        <div className="absolute left-3 top-3 h-0.5 bg-brand transition-all duration-500" style={{ width: `calc((100% - 1.5rem) * ${fill} / 100)` }} />
        {steps.map((s) => (
          <div key={s.key} className="relative z-10 flex w-12 flex-col items-center">
            <div
              className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] leading-none ${
                s.state === "done"
                  ? "bg-brand text-white"
                  : s.state === "current"
                    ? "bg-brand text-white ring-4 ring-brand/25"
                    : "bg-card-2 text-muted ring-1 ring-line"
              }`}
            >
              {s.state === "done" ? "✓" : s.state === "current" ? s.emoji : ""}
            </div>
            <span className={`mt-1 text-center text-[10px] leading-tight ${s.state === "current" ? "font-bold text-brand" : s.state === "done" ? "text-fg/70" : "text-muted"}`}>
              {t(s.label)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function Centered({ emoji, text, action }: { emoji: string; text: string; action?: { label: string; onClick: () => void } }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-20 text-center">
      <div className="mb-3 text-5xl">{emoji}</div>
      <p className="text-muted">{text}</p>
      {action && <button onClick={action.onClick} className="mt-5 rounded-full bg-brand px-6 py-3 font-semibold text-white">{action.label}</button>}
    </div>
  );
}

function FallbackButton({ label, onClick, disabled }: { label: string; onClick: () => void; disabled?: boolean }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 bg-gradient-to-t from-ink via-ink to-transparent p-4 pt-8">
      <button onClick={onClick} disabled={disabled} className="animate-pop mx-auto block w-full max-w-md rounded-2xl bg-brand py-3 text-[15px] font-bold text-white shadow-lg shadow-brand/30 active:bg-brand-dark disabled:opacity-60 md:py-4 md:text-base">
        {label}
      </button>
    </div>
  );
}
