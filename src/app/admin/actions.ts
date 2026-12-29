"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { ORDER_STATUS, type OrderStatus } from "@/lib/admin";
import { BLENDS } from "@/lib/blends";
import { requireAdmin, signIn, signOut } from "@/server/auth";
import { allBlends } from "@/server/catalogue";
import { rows, run } from "@/server/db";
import { allow } from "@/server/limits";

export type Result = { error?: string };

const slug = z.enum(BLENDS.map((b) => b.slug) as [string, ...string[]]);
const orderStatus = z.enum(ORDER_STATUS.map((s) => s.value) as [OrderStatus, ...OrderStatus[]]);

export async function logIn(_: Result, form: FormData): Promise<Result> {
  const password = z.string().min(1).max(200).safeParse(form.get("password"));
  if (!password.success) return { error: "Enter the password." };
  if (!(await allow("login", 10, 15 * 60_000))) return { error: "Too many tries. Wait 15 minutes, then try again." };
  if (!(await signIn(password.data))) return { error: "That password isn't right." };
  redirect("/admin");
}

export async function logOut() {
  await signOut();
  redirect("/admin/login");
}

export async function setOrderStatus(ref: string, status: string): Promise<Result> {
  await requireAdmin();
  const next = orderStatus.safeParse(status);
  if (!next.success) return { error: "That status doesn't exist." };
  const done = await run("UPDATE orders SET status = ? WHERE ref = ?", [next.data, String(ref)]);
  if (!done.rowsAffected) return { error: "That order is no longer in the list." };
  revalidatePath("/admin", "layout");
  return {};
}

export async function setReview(id: number, show: boolean): Promise<Result> {
  await requireAdmin();
  const [review] = await rows<{ can_publish: number }>("SELECT can_publish FROM reviews WHERE id = ?", [Number(id)]);
  if (!review) return { error: "That review is no longer in the list." };
  if (show && !review.can_publish) return { error: "This customer asked for their review to stay private." };
  await run("UPDATE reviews SET status = ? WHERE id = ?", [show ? "published" : "hidden", Number(id)]);
  revalidatePath("/");
  revalidatePath("/admin", "layout");
  return {};
}

async function saveBlend(which: string, change: { available?: boolean; priceNgn?: number | null }): Promise<Result> {
  const all = await allBlends();
  const now = all.find((b) => b.slug === which)!;
  const next = { available: now.available, priceNgn: now.priceNgn, ...change };
  if (!next.available && !all.some((b) => b.available && b.slug !== which))
    return { error: "Keep at least one blend on sale. The home page is built around them." };
  await run(
    `INSERT INTO blends (slug, available, price_ngn) VALUES (?, ?, ?)
     ON CONFLICT (slug) DO UPDATE SET available = excluded.available, price_ngn = excluded.price_ngn`,
    [which, next.available ? 1 : 0, next.priceNgn],
  );
  revalidatePath("/");
  revalidatePath("/admin/blends");
  return {};
}

export async function setAvailable(which: string, available: boolean): Promise<Result> {
  await requireAdmin();
  const s = slug.safeParse(which);
  if (!s.success) return { error: "That blend doesn't exist." };
  return saveBlend(s.data, { available: !!available });
}

export async function setPrice(which: string, price: number | null): Promise<Result> {
  await requireAdmin();
  const s = slug.safeParse(which);
  const p = z.number().int().min(1).max(1_000_000).nullable().safeParse(price);
  if (!s.success || !p.success) return { error: "Enter a whole number of naira, or clear the price." };
  return saveBlend(s.data, { priceNgn: p.data });
}
