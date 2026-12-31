import type { Metadata, Viewport } from "next";
import { fonts } from "../fonts";
import "./site.css";

const description =
  "Fresh juice blends from the farm, made with fruits, nuts, roots and botanicals. 100% organic 🍍 Pick your 250ml bottles and order on WhatsApp.";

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
    <html lang="en" className={fonts} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: boot }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
