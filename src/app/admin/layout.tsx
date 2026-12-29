import type { Metadata, Viewport } from "next";
import { fonts } from "../fonts";
import { Providers } from "@/components/admin/Providers";
import "@astryxdesign/core/reset.css";
import "@astryxdesign/core/astryx.css";
import "@/theme/built/noir.css";
import "./admin.css";

export const metadata: Metadata = {
  title: { default: "NOIR admin", template: "%s | NOIR admin" },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#f5f1e6", colorScheme: "light" };

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={fonts}>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
