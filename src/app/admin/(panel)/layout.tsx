import { Frame } from "@/components/admin/Frame";
import { waiting } from "@/server/analytics";
import { requireAdmin } from "@/server/auth";

export const dynamic = "force-dynamic";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return <Frame waiting={await waiting()}>{children}</Frame>;
}
