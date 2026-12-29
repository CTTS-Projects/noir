import { z } from "zod";
import { BLENDS } from "@/lib/blends";
import { GOALS } from "@/lib/profile";
import { run } from "@/server/db";
import { allow } from "@/server/limits";

const slugs = BLENDS.map((b) => b.slug) as [string, ...string[]];

// Names, delivery areas, notes and health details are deliberately not accepted here:
// they go to WhatsApp only.
const Body = z.strictObject({
  ref: z.string().regex(/^NOIR-[2-9A-Z]{5}$/),
  kind: z.enum(["order", "event"]),
  items: z.array(z.object({ slug: z.enum(slugs), qty: z.number().int().min(1).max(500) })).max(12),
  bottles: z.number().int().min(1).max(5000),
  occasion: z.enum(["Office", "Event", "Something else"]).optional(),
  hasProfile: z.boolean().optional(),
  goals: z.array(z.enum(GOALS)).max(GOALS.length).optional(),
  session: z.string().max(40),
});

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return new Response(null, { status: 400 });
  if (!(await allow("order", 40, 3_600_000))) return new Response(null, { status: 429 });
  const o = parsed.data;
  await run(
    `INSERT INTO orders (ref, kind, items, bottles, occasion, goals, has_profile, session, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT (ref) DO UPDATE SET items = excluded.items, bottles = excluded.bottles, occasion = excluded.occasion,
       goals = excluded.goals, has_profile = excluded.has_profile
     WHERE orders.session = excluded.session AND orders.status = 'new'`,
    [o.ref, o.kind, JSON.stringify(o.items), o.bottles, o.occasion ?? null, JSON.stringify(o.goals ?? []), o.hasProfile ? 1 : 0, o.session, Date.now()],
  );
  return new Response(null, { status: 204 });
}
