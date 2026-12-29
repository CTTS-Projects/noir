import type { Metadata, Viewport } from "next";
import { Alegreya_Sans, Marcellus } from "next/font/google";
import "./site.css";

const display = Marcellus({ weight: "400", subsets: ["latin"], variable: "--face-display", display: "swap" });
const text = Alegreya_Sans({ weight: ["400", "500", "700"], subsets: ["latin", "latin-ext"], variable: "--face-text", display: "swap" });

const description =
  "Fresh juice blends from Nigeria, made with fruits, nuts, roots and botanicals. Pick your 250ml bottles and order on WhatsApp.";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: "NOIR Fresh Juices | Naturally refreshed",
  description,
  openGraph: { title: "NOIR Fresh Juices", description, type: "website", locale: "en_NG", siteName: "NOIR Fresh Juices" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#f5f1e6", colorScheme: "light" };

// Runs before first paint: blocks may only start hidden when there is a script to show them again.
const boot = `document.documentElement.classList.add("js")`;

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${text.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: boot }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
