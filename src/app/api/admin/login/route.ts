import { NextResponse } from "next/server";
import { createHash, timingSafeEqual } from "node:crypto";
import { ADMIN_COOKIE, adminCookieOptions, createAdminToken } from "@/lib/admin-auth";
import { isRole, Role } from "@/lib/roles";
import { checkThrottle, registerFail, clearThrottle } from "@/lib/login-throttle";

const hash = (s: string) => createHash("sha256").update(s).digest();

/** So'rovdan klient IP (proxy orqasida). */
function clientIp(req: Request): string {
  const xff = req.headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0].trim();
  return req.headers.get("x-real-ip")?.trim() || "unknown";
}

/** Har rol uchun alohida parol. Agar rolniki sozlanmagan bo'lsa — ADMIN_PASSWORD'ga tushadi. */
function passwordFor(role: Role): string | undefined {
  const own =
    role === "owner" ? process.env.OWNER_PASSWORD
    : role === "superadmin" ? process.env.SUPERADMIN_PASSWORD
    : process.env.ADMIN_PASSWORD;
  return own || process.env.ADMIN_PASSWORD;
}

export async function POST(req: Request) {
  const ip = clientIp(req);

  // Brute-force cheklovi — bloklangan bo'lsa darhol 429.
  const retryAfter = checkThrottle(ip);
  if (retryAfter > 0) {
    return NextResponse.json(
      { error: "Juda ko'p urinish. Birozdan keyin qayta urinib ko'ring." },
      { status: 429, headers: { "Retry-After": String(retryAfter) } },
    );
  }

  const { role, password } = (await req.json().catch(() => ({}))) as { role?: string; password?: string };
  if (!isRole(role)) return NextResponse.json({ error: "Rolni tanlang" }, { status: 400 });

  const expected = passwordFor(role);
  if (!expected) return NextResponse.json({ error: "Parol sozlanmagan (.env)" }, { status: 500 });

  // Parolni taxmin qilishni sekinlashtirish
  await new Promise((r) => setTimeout(r, 400));
  if (!password || !timingSafeEqual(hash(password), hash(expected))) {
    registerFail(ip);
    return NextResponse.json({ error: "Parol noto'g'ri" }, { status: 401 });
  }

  clearThrottle(ip);
  const res = NextResponse.json({ ok: true, role });
  res.cookies.set(ADMIN_COOKIE, await createAdminToken(role), adminCookieOptions);
  return res;
}
