import mongoose, { Schema, InferSchemaType, Model, Types } from "mongoose";

// ---------- Kategoriya ----------
const categorySchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    emoji: { type: String, default: "🍲" },
    sort: { type: Number, default: 0 },
    active: { type: Boolean, default: true },
  },
  { timestamps: true },
);

// ---------- Mahsulot ----------
const sizeSchema = new Schema(
  { label: { type: String, default: "" }, price: { type: Number, required: true, min: 0 } },
  { _id: false },
);
const productSchema = new Schema(
  {
    categoryId: { type: Schema.Types.ObjectId, ref: "Category", required: true, index: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    // Yangi: Cloudinary'dagi rasm. Legacy: bazadagi rasm (imageId).
    imageUrl: { type: String, default: null },
    imagePublicId: { type: String, default: null },
    imageId: { type: Schema.Types.ObjectId, ref: "Image", default: null },
    sizes: { type: [sizeSchema], validate: (v: unknown[]) => v.length > 0 },
    available: { type: Boolean, default: true },
    discountPercent: { type: Number, default: 0, min: 0, max: 90 },
    sort: { type: Number, default: 0 },
  },
  { timestamps: true },
);

// ---------- Rasm (bazada saqlanadi, alohida servis shart emas) ----------
const imageSchema = new Schema(
  {
    data: { type: Buffer, required: true },
    contentType: { type: String, required: true },
    size: Number,
  },
  { timestamps: true },
);

// ---------- Mijoz ----------
const customerSchema = new Schema(
  {
    tgId: { type: Number, required: true, unique: true },
    name: String,
    username: String,
    phone: String,
    lastAddress: String,
    ordersCount: { type: Number, default: 0 },
    // Promo/chegirma xabarlaridan voz kechgan (mijozning o'zi tanlagan)
    promoOptOut: { type: Boolean, default: false },
    // Botni bloklagan yoki hisobi o'chirilgan — kelgusi e'lonlarda o'tkazib yuboriladi
    botBlocked: { type: Boolean, default: false },
  },
  { timestamps: true },
);

// ---------- Buyurtma ----------
export const ORDER_STATUSES = ["new", "accepted", "ready", "on_way", "done", "cancelled"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];
export const PAYMENT_METHODS = ["cash", "click", "card"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

const orderItemSchema = new Schema(
  {
    productId: { type: Schema.Types.ObjectId, ref: "Product" },
    name: String,
    size: String,
    price: Number,
    qty: Number,
    note: String,
  },
  { _id: false },
);
const orderSchema = new Schema(
  {
    number: { type: Number, required: true, unique: true },
    customer: {
      tgId: { type: Number, index: true },
      name: String,
      phone: String,
    },
    items: [orderItemSchema],
    type: { type: String, enum: ["delivery", "pickup"], required: true },
    address: String,
    location: { lat: Number, lng: Number },
    comment: String,
    scheduledAt: { type: Date, default: null },
    payment: { type: String, enum: PAYMENT_METHODS, required: true },
    itemsTotal: Number,
    deliveryFee: Number,
    total: Number,
    status: { type: String, enum: ORDER_STATUSES, default: "new", index: true },
    source: { type: String, enum: ["telegram", "web"], default: "telegram" },
    accessToken: { type: String, select: false },
    ipHash: { type: String, index: true, select: false },
    history: [{ status: String, at: Date, by: String, _id: false }],
    // Promo-kod (ixtiyoriy): qo'llangan kod va u bergan chegirma (so'm)
    promoCode: { type: String, default: null },
    promoDiscount: { type: Number, default: 0 },
    adminMessageId: Number,
    adminChatId: Number,
    // "Qabul qilinmadi" eslatмаси xabari id'si — asl karta bilan birga sinxron tahrirlanadi
    staleMessageId: Number,
    // Mijozga boradigan bitta "holat" xabari id'si — har o'zgarishda shu xabar tahrirlanadi
    customerMessageId: Number,
    // Qabul qilinmay turgani uchun adminlarga eslatma yuborilgan vaqt (bir marta)
    staleNotifiedAt: { type: Date, select: false },
  },
  { timestamps: true },
);
orderSchema.index({ createdAt: -1 });

// ---------- Chegirma e'loni (broadcast) ----------
// Mijozlarga botdan ommaviy xabar. Vercel Hobby funksiya vaqti cheklangani uchun
// xabarlar kichik partiyalarda (batch) yuboriladi; `cursor` qayergacha yetganini saqlaydi.
const broadcastSchema = new Schema(
  {
    message: { type: String, required: true },
    total: { type: Number, default: 0 }, // yaratilgan paytdagi qabul qiluvchilar soni
    sent: { type: Number, default: 0 },
    failed: { type: Number, default: 0 },
    blocked: { type: Number, default: 0 }, // botni bloklagan/o'chirgan
    cursor: { type: Schema.Types.ObjectId, default: null }, // oxirgi qayta ishlangan mijoz _id
    status: { type: String, enum: ["sending", "done", "cancelled"], default: "sending", index: true },
    by: String,
  },
  { timestamps: true },
);
broadcastSchema.index({ createdAt: -1 });

// ---------- Promo-kod (chegirma kodi) ----------
// Mijoz buyurtmada kod kiritadi → chegirma. usedCount/revenue har buyurtmada
// yangilanadi — admin qaysi kampaniya qancha buyurtma/tushum keltirganini ko'radi.
const promoSchema = new Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    type: { type: String, enum: ["percent", "fixed"], default: "percent" },
    value: { type: Number, required: true, min: 0 }, // percent: 1–90 | fixed: so'm
    minOrder: { type: Number, default: 0 }, // shu summadan boshlab amal qiladi
    maxUses: { type: Number, default: 0 }, // 0 = cheksiz
    usedCount: { type: Number, default: 0 },
    revenue: { type: Number, default: 0 }, // shu kod bilan kelgan jami tushum
    active: { type: Boolean, default: true },
    showOnSite: { type: Boolean, default: true }, // asosiy sahifada reklama qilinsinmi
    expiresAt: { type: Date, default: null },
    label: { type: String, default: "" }, // masalan "Zafarobod guruhi"
  },
  { timestamps: true },
);

// ---------- Sozlamalar (bitta hujjat) ----------
const settingsSchema = new Schema({
  key: { type: String, default: "main", unique: true },
  shopName: { type: String, default: "Sohil bo'yi" },
  slogan: { type: String, default: "Mazali taomlar — yaxshi kayfiyat garovi" },
  phone: { type: String, default: "+998 95 747 05 60" },
  address: { type: String, default: "Zafarobod" },
  workHours: { type: String, default: "10:00 – 23:00" },
  deliveryFee: { type: Number, default: 0 },
  minOrder: { type: Number, default: 0 },
  isOpen: { type: Boolean, default: true },
  // Avtomatik ish vaqti: yoqilsa, do'kon openTime–closeTime oralig'ida o'zi ochiladi/yopiladi
  autoHours: { type: Boolean, default: false },
  openTime: { type: String, default: "10:00" }, // "HH:MM"
  closeTime: { type: String, default: "23:00" }, // "HH:MM"
  // Qo'lda vaqtincha yopish — ish vaqti bo'lsa ham do'konni darhol yopadi
  // (shaxsiy sabab, tanaffus va h.k.). autoHours/isOpen'dan ustun turadi.
  manualClosed: { type: Boolean, default: false },
  closedNote: { type: String, default: "" }, // mijozga ko'rsatiladigan ixtiyoriy izoh
  // Yetkazib berish zonasi: do'kon (markaz) koordinatasi va radius (km).
  // radius 0 yoki markaz bo'sh bo'lsa — zona tekshiruvi o'chiq.
  lat: { type: Number, default: null },
  lng: { type: Number, default: null },
  deliveryRadiusKm: { type: Number, default: 0 },
  // Taxminiy tayyorlanish/yetkazish vaqti (daqiqa) — mijozга ko'rsatiladi
  etaMin: { type: Number, default: 25 },
  etaMax: { type: Number, default: 40 },
  instagram: { type: String, default: "" },
  // Bot ulanganda (getMe) saqlanadi — footer va havolalar uchun
  botUsername: { type: String, default: "" },
  adminChatId: { type: Number, default: null },
});

// ---------- Buyurtma raqami hisoblagichi ----------
const counterSchema = new Schema({ _id: String, seq: { type: Number, default: 0 } });

function model<T extends Schema>(name: string, schema: T) {
  return (mongoose.models[name] as Model<InferSchemaType<T>>) ?? mongoose.model(name, schema);
}

export const Category = model("Category", categorySchema);
export const Product = model("Product", productSchema);
export const ImageModel = model("Image", imageSchema);
export const Customer = model("Customer", customerSchema);
export const Order = model("Order", orderSchema);
export const Settings = model("Settings", settingsSchema);
export const Counter = model("Counter", counterSchema);
export const Broadcast = model("Broadcast", broadcastSchema);
export const PromoCode = model("PromoCode", promoSchema);

export type OrderDoc = InferSchemaType<typeof orderSchema> & { _id: Types.ObjectId; createdAt: Date };
export type SettingsDoc = InferSchemaType<typeof settingsSchema>;
export type BroadcastDoc = InferSchemaType<typeof broadcastSchema> & { _id: Types.ObjectId; createdAt: Date };

export async function getSettings(): Promise<SettingsDoc> {
  const s = await Settings.findOneAndUpdate(
    { key: "main" },
    { $setOnInsert: { key: "main" } },
    { upsert: true, new: true, lean: true },
  );
  return s as SettingsDoc;
}

export async function nextOrderNumber(): Promise<number> {
  const c = await Counter.findOneAndUpdate(
    { _id: "order" },
    { $inc: { seq: 1 } },
    { upsert: true, new: true, lean: true },
  );
  return (c as { seq: number }).seq;
}
