import type { Metadata } from "next";
import { OverviewPage } from "@/components/admin/Overview";
import { RANGES, type Range } from "@/lib/admin";
import { overview } from "@/server/analytics";
import { requireAdmin } from "@/server/auth";

export const metadata: Metadata = { title: "Overview" };

export default async function Page({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  await requireAdmin();
  const asked = Number((await searchParams).days) as Range;
  const range = RANGES.includes(asked) ? asked : 30;
  return <OverviewPage range={range} data={await overview(range)} />;
}
