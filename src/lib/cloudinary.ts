import { createHash } from "node:crypto";

/** Cloudinary sozlamalari (env). Hammasi bo'lmasa — null (Cloudinary ishlatilmaydi). */
export function cloudinaryConfig() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !apiSecret) return null;
  return { cloudName, apiKey, apiSecret };
}

/**
 * Cloudinary'dan rasmni o'chiradi (signed destroy).
 * - `publicId` bo'sh yoki Cloudinary sozlanmagan bo'lsa — jim o'tadi (xato tashlamaydi).
 * - Rasm topilmasa Cloudinary {result:"not found"} qaytaradi — bu ham muammosiz.
 * Buyurtma/mahsulot o'chirishini bloklamasligi uchun hech qachon throw qilmaydi.
 */
export async function destroyCloudinaryImage(publicId?: string | null): Promise<boolean> {
  if (!publicId) return false;
  const c = cloudinaryConfig();
  if (!c) return false;

  const timestamp = Math.floor(Date.now() / 1000);
  // Imzo: alifbo tartibidagi parametrlar + api_secret ning sha1 hash'i (admin/images bilan bir xil uslub)
  const toSign = `public_id=${publicId}&timestamp=${timestamp}`;
  const signature = createHash("sha1").update(toSign + c.apiSecret).digest("hex");

  const body = new URLSearchParams({
    public_id: publicId,
    timestamp: String(timestamp),
    api_key: c.apiKey,
    signature,
  });

  try {
    const res = await fetch(`https://api.cloudinary.com/v1_1/${c.cloudName}/image/destroy`, {
      method: "POST",
      body,
    });
    const data = (await res.json().catch(() => ({}))) as { result?: string };
    if (!res.ok) {
      console.error("Cloudinary destroy failed", publicId, res.status, data);
      return false;
    }
    return data.result === "ok";
  } catch (e) {
    console.error("Cloudinary destroy error", publicId, e);
    return false;
  }
}
