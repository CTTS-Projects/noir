import type { Metadata } from "next";
import { OrdersPage } from "@/components/admin/Orders";
import { orderList } from "@/server/analytics";
import { requireAdmin } from "@/server/auth";

export const metadata: Metadata = { title: "Orders" };

export default async function Page() {
  await requireAdmin();
  return <OrdersPage orders={await orderList()} />;
}
