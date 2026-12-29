import { Gilda_Display, Hanken_Grotesk } from "next/font/google";

const display = Gilda_Display({ weight: "400", subsets: ["latin"], variable: "--face-display", display: "swap" });
// latin-ext carries the naira sign
const text = Hanken_Grotesk({ subsets: ["latin", "latin-ext"], variable: "--face-text", display: "swap" });

/** The brand's two typefaces, for the site and the admin alike. */
export const fonts = `${display.variable} ${text.variable}`;
