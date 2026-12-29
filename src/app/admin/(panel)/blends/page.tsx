import type { Metadata } from "next";
import { BlendsPage } from "@/components/admin/Blends";
import { requireAdmin } from "@/server/auth";
import { allBlends } from "@/server/catalogue";

export const metadata: Metadata = { title: "Blends and prices" };

export default async function Page() {
  await requireAdmin();
  const blends = (await allBlends()).map(({ slug, name, line, available, priceNgn }) => ({ slug, name, line, available, priceNgn }));
  return <BlendsPage blends={blends} />;
}
