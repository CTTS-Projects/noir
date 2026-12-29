import { Site } from "@/components/Site";
import { liveBlends, publishedReviews } from "@/server/catalogue";

// Rebuilt at most once a minute, and straight away when something changes in /admin.
export const revalidate = 60;

export default async function Page() {
  const [blends, reviews] = await Promise.all([liveBlends(), publishedReviews()]);
  return <Site blends={blends} reviews={reviews} />;
}
