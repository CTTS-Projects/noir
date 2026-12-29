import type { Metadata } from "next";
import { ReviewsPage } from "@/components/admin/Reviews";
import { reviewList } from "@/server/analytics";
import { requireAdmin } from "@/server/auth";

export const metadata: Metadata = { title: "Reviews" };

export default async function Page() {
  await requireAdmin();
  return <ReviewsPage reviews={await reviewList()} />;
}
