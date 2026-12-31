import "server-only";
import { BLENDS } from "@/lib/blends";
import { GOALS } from "@/lib/profile";
import type { Count, OrderRow, Range, ReviewRow } from "@/lib/admin";
import { rows } from "./db";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

/** Midnight in Lagos (UTC+1, no daylight saving) on the day that holds `ms`. */
const lagosMidnight = (ms: number) => Math.floor((ms + HOUR) / DAY) * DAY - HOUR;

// Sections in page order. The label is what the team would call them.
const SECTIONS: [string, string][] = [
  ["hero", "Opening"],
  ["blends", "Blends"],
  ["order", "Your order"],
  ["profile", "Wellness profile"],
  ["make", "Philosophy"],
  ["farm", "The farm"],
  ["events", "Offices and events"],
  ["reviews", "Reviews"],
  ["close", "Contact"],
];

type Totals = { visitors: number; buyers: number; orders: number; bottles: number; rating: number | null; ratings: number };

async function totals(from: number, to: number): Promise<Totals> {
  const [[v], [o], [r]] = await Promise.all([
    rows<{ n: number }>("SELECT COUNT(DISTINCT session) AS n FROM events WHERE created_at >= ? AND created_at < ?", [from, to]),
    rows<{ n: number; bottles: number; buyers: number }>(
      `SELECT COUNT(*) AS n, COALESCE(SUM(bottles), 0) AS bottles,
              COUNT(DISTINCT CASE WHEN session IN (SELECT session FROM events WHERE created_at >= ? AND created_at < ?) THEN session END) AS buyers
       FROM orders WHERE created_at >= ? AND created_at < ?`,
      [from, to, from, to],
    ),
    rows<{ n: number; mean: number | null }>("SELECT COUNT(*) AS n, AVG(rating) AS mean FROM reviews WHERE created_at >= ? AND created_at < ?", [from, to]),
  ]);
  return { visitors: v.n, buyers: o.buyers, orders: o.n, bottles: o.bottles, rating: r.mean, ratings: r.n };
}

export type Overview = {
  now: Totals;
  before: Totals;
  days: { at: number; value: number }[];
  reach: Count[];
  blends: Count[];
  referrers: Count[];
  devices: Count[];
  goals: Count[];
  chats: number;
};

export async function overview(range: Range): Promise<Overview> {
  const to = Date.now() + 1;
  const today = lagosMidnight(to);
  const from = today - (range - 1) * DAY;

  const [now, before, perDay, reach, referrers, devices, orders, [chats]] = await Promise.all([
    totals(from, to),
    totals(from - range * DAY, from),
    rows<{ d: number; n: number }>(
      "SELECT CAST((created_at + 3600000) / 86400000 AS INTEGER) AS d, COUNT(DISTINCT session) AS n FROM events WHERE created_at >= ? GROUP BY d",
      [from],
    ),
    rows<{ detail: string; n: number }>(
      "SELECT detail, COUNT(DISTINCT session) AS n FROM events WHERE type = 'section' AND created_at >= ? GROUP BY detail",
      [from],
    ),
    rows<{ label: string | null; value: number }>(
      "SELECT referrer AS label, COUNT(DISTINCT session) AS value FROM events WHERE type = 'visit' AND created_at >= ? GROUP BY referrer ORDER BY value DESC LIMIT 6",
      [from],
    ),
    rows<Count>(
      "SELECT device AS label, COUNT(DISTINCT session) AS value FROM events WHERE type = 'visit' AND created_at >= ? GROUP BY device ORDER BY value DESC",
      [from],
    ),
    rows<{ items: string; goals: string }>("SELECT items, goals FROM orders WHERE created_at >= ?", [from]),
    rows<{ n: number }>("SELECT COUNT(DISTINCT session) AS n FROM events WHERE type = 'whatsapp' AND created_at >= ?", [from]),
  ]);

  const visitorsOn = new Map(perDay.map((r) => [r.d, r.n]));
  const reached = new Map(reach.map((r) => [r.detail, r.n]));
  const bottles = new Map<string, number>();
  const goals = new Map<string, number>();
  for (const o of orders) {
    for (const i of JSON.parse(o.items) as { slug: string; qty: number }[]) bottles.set(i.slug, (bottles.get(i.slug) ?? 0) + i.qty);
    for (const g of JSON.parse(o.goals) as string[]) goals.set(g, (goals.get(g) ?? 0) + 1);
  }
  const ranked = (list: Count[]) => list.filter((c) => c.value > 0).sort((a, b) => b.value - a.value);

  return {
    now,
    before,
    days: Array.from({ length: range }, (_, i) => {
      const at = from + i * DAY;
      return { at, value: visitorsOn.get(Math.floor((at + HOUR) / DAY)) ?? 0 };
    }),
    reach: SECTIONS.map(([key, label]) => ({ label, value: reached.get(key) ?? 0 })),
    blends: ranked(BLENDS.map((b) => ({ label: b.name, value: bottles.get(b.slug) ?? 0 }))),
    referrers: referrers.map((r) => ({ label: r.label ?? "Direct or unknown", value: r.value })),
    devices,
    goals: ranked(GOALS.map((g) => ({ label: g, value: goals.get(g) ?? 0 }))),
    chats: chats.n,
  };
}

export async function waiting() {
  const [[o], [r]] = await Promise.all([
    rows<{ n: number }>("SELECT COUNT(*) AS n FROM orders WHERE status = 'new'"),
    rows<{ n: number }>("SELECT COUNT(*) AS n FROM reviews WHERE status = 'new'"),
  ]);
  return { orders: o.n, reviews: r.n };
}

export const LIST_LIMIT = 300;
const nameOf = new Map(BLENDS.map((b) => [b.slug, b.name]));

export async function orderList(): Promise<OrderRow[]> {
  type Row = { ref: string; kind: OrderRow["kind"]; items: string; bottles: number; occasion: string | null; has_profile: number; status: OrderRow["status"]; created_at: number };
  const list = await rows<Row>(
    `SELECT ref, kind, items, bottles, occasion, has_profile, status, created_at FROM orders ORDER BY created_at DESC LIMIT ${LIST_LIMIT}`,
  );
  return list.map((o) => ({
    ref: o.ref,
    kind: o.kind,
    items: (JSON.parse(o.items) as { slug: string; qty: number }[]).map((i) => ({ name: nameOf.get(i.slug) ?? i.slug, qty: i.qty })),
    bottles: o.bottles,
    occasion: o.occasion,
    hasProfile: !!o.has_profile,
    status: o.status,
    at: o.created_at,
  }));
}

export async function reviewList(): Promise<ReviewRow[]> {
  type Row = { id: number; name: string; about: string; rating: number; body: string; can_publish: number; status: ReviewRow["status"]; created_at: number };
  const list = await rows<Row>(`SELECT * FROM reviews ORDER BY created_at DESC LIMIT ${LIST_LIMIT}`);
  return list.map((r) => ({
    id: r.id, name: r.name, about: r.about, rating: r.rating, body: r.body, canPublish: !!r.can_publish, status: r.status, at: r.created_at,
  }));
}
