import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

const COOKIE = "noir_admin";
const LIFE = 60 * 60 * 12;

export const adminReady = () => Boolean(process.env.ADMIN_PASSWORD && process.env.SESSION_SECRET);

const sign = (value: string) => createHmac("sha256", process.env.SESSION_SECRET!).update(value).digest("hex");

function same(a: string, b: string) {
  const x = createHmac("sha256", "cmp").update(a).digest();
  const y = createHmac("sha256", "cmp").update(b).digest();
  return timingSafeEqual(x, y);
}

export async function signIn(password: string) {
  if (!adminReady() || !same(password, process.env.ADMIN_PASSWORD!)) return false;
  const until = String(Math.floor(Date.now() / 1000) + LIFE);
  (await cookies()).set(COOKIE, `${until}.${sign(until)}`, {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/admin",
    maxAge: LIFE,
  });
  return true;
}

export async function signOut() {
  (await cookies()).set(COOKIE, "", { path: "/admin", maxAge: 0 });
}

export async function isAdmin() {
  if (!adminReady()) return false;
  const [until, mark] = ((await cookies()).get(COOKIE)?.value ?? "").split(".");
  if (!until || !mark || Number(until) < Date.now() / 1000) return false;
  return same(mark, sign(until));
}

export async function requireAdmin() {
  if (!(await isAdmin())) redirect("/admin/login");
}
