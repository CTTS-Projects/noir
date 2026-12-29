import type { Metadata, Viewport } from "next";
import { Alegreya_Sans, Marcellus } from "next/font/google";
import { Providers } from "@/components/admin/Providers";
import "@astryxdesign/core/reset.css";
import "@astryxdesign/core/astryx.css";
import "@/theme/built/noir.css";
import "./admin.css";

const display = Marcellus({ weight: "400", subsets: ["latin"], variable: "--face-display", display: "swap" });
const text = Alegreya_Sans({ weight: ["400", "500", "700"], subsets: ["latin", "latin-ext"], variable: "--face-text", display: "swap" });

export const metadata: Metadata = {
  title: { default: "NOIR admin", template: "%s | NOIR admin" },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#f5f1e6", colorScheme: "light" };

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${text.variable}`}>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
