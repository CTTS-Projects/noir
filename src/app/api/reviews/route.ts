import { z } from "zod";
import { run } from "@/server/db";
import { allow } from "@/server/limits";

const Body = z.strictObject({
  name: z.string().trim().min(1, "Add your name").max(60),
  about: z.string().trim().min(1).max(60),
  rating: z.number().int().min(1, "Choose a rating").max(5),
  body: z.string().trim().min(3, "Write a few words").max(1200),
  canPublish: z.boolean(),
  website: z.string().max(0).optional(), // left empty by people, filled by bots
});

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: parsed.error.issues[0]?.message ?? "Check the form" }, { status: 400 });
  if (!(await allow("review", 5, 3_600_000)))
    return Response.json({ error: "That's a few reviews in one hour. Please try again later." }, { status: 429 });
  const r = parsed.data;
  await run("INSERT INTO reviews (name, about, rating, body, can_publish, created_at) VALUES (?, ?, ?, ?, ?, ?)", [
    r.name, r.about, r.rating, r.body, r.canPublish ? 1 : 0, Date.now(),
  ]);
  return Response.json({ ok: true });
}
