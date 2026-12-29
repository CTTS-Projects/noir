import "server-only";
import { createHmac } from "node:crypto";
import { headers } from "next/headers";
import { rows, run } from "./db";

const DAY = 86_400_000;

/** A salted hash, so the raw address is never stored. */
async function visitorKey(scope: string) {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0].trim() || h.get("x-real-ip") || "local";
  const salt = process.env.SESSION_SECRET ?? "noir";
  return `${scope}:${createHmac("sha256", salt).update(ip).digest("hex").slice(0, 24)}`;
}

/** True while the caller is under `max` hits in the window. Counts this hit. */
export async function allow(scope: string, max: number, windowMs: number) {
  const key = await visitorKey(scope);
  const now = Date.now();
  await run("DELETE FROM limits WHERE at < ?", [now - DAY]);
  const [{ n }] = await rows<{ n: number }>("SELECT COUNT(*) AS n FROM limits WHERE key = ? AND at > ?", [key, now - windowMs]);
  if (n >= max) return false;
  await run("INSERT INTO limits (key, at) VALUES (?, ?)", [key, now]);
  return true;
}
