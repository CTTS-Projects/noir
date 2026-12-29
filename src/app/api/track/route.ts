import { z } from "zod";
import { run } from "@/server/db";
import { allow } from "@/server/limits";

const Body = z.object({
  type: z.enum(["visit", "section", "blend", "whatsapp", "profile", "review"]),
  detail: z.string().max(60).optional(),
  session: z.string().max(40),
  referrer: z.string().max(120).optional(),
});

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return new Response(null, { status: 400 });
  const ua = req.headers.get("user-agent") ?? "";
  if (/bot|crawl|spider|preview|headlesschrome/i.test(ua)) return new Response(null, { status: 204 });
  if (!(await allow("track", 400, 3_600_000))) return new Response(null, { status: 429 });
  const { type, detail, session } = parsed.data;
  // l.facebook.com, m.youtube.com and www.google.com are the same places without the prefix
  const referrer = parsed.data.referrer?.toLowerCase().replace(/^(www|l|lm|m|out)\./, "");
  const device = /ipad|tablet/i.test(ua) ? "Tablet" : /mobi|android|iphone/i.test(ua) ? "Phone" : "Computer";
  await run("INSERT INTO events (type, session, detail, referrer, device, created_at) VALUES (?, ?, ?, ?, ?, ?)", [
    type, session, detail ?? null, referrer ?? null, device, Date.now(),
  ]);
  return new Response(null, { status: 204 });
}
