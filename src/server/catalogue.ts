import "server-only";
import { BLENDS, DEFAULT_PRICE_NGN, type LiveBlend } from "@/lib/blends";
import { rows } from "./db";

type Row = { slug: string; available: number; price_ngn: number | null };

export async function allBlends(): Promise<(LiveBlend & { available: boolean })[]> {
  const saved = new Map((await rows<Row>("SELECT slug, available, price_ngn FROM blends")).map((r) => [r.slug, r]));
  return BLENDS.map((b) => {
    const s = saved.get(b.slug);
    // a saved row without a price means the price was cleared in the admin, so it stays empty
    return { ...b, available: s ? !!s.available : b.availableByDefault, priceNgn: s ? s.price_ngn : DEFAULT_PRICE_NGN };
  });
}

/** Blends on sale now. The site still works if the database is unreachable. */
export async function liveBlends(): Promise<LiveBlend[]> {
  try {
    return (await allBlends()).filter((b) => b.available);
  } catch (e) {
    console.error("Could not read blends, using the defaults", e);
    return BLENDS.filter((b) => b.availableByDefault).map((b) => ({ ...b, priceNgn: DEFAULT_PRICE_NGN }));
  }
}

export type PublicReview = { id: number; name: string; about: string; rating: number; body: string };

export async function publishedReviews(): Promise<PublicReview[]> {
  try {
    return await rows<PublicReview>(
      "SELECT id, name, about, rating, body FROM reviews WHERE status = 'published' AND can_publish = 1 ORDER BY created_at DESC LIMIT 24",
    );
  } catch (e) {
    console.error("Could not read reviews", e);
    return [];
  }
}
