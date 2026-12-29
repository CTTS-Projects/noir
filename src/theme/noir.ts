import { defineTheme } from "@astryxdesign/core/theme";
import { neutralTheme } from "@astryxdesign/theme-neutral";

export const colorModes = ["light"];

// The admin's Astryx theme, in the brand's cream, forest and gold.
// After editing: npm run theme
export const noirTheme = defineTheme({
  name: "noir",
  extends: neutralTheme,
  typography: {
    scale: { base: 16, ratio: 1.2 },
    body: { family: "var(--face-text)", fallbacks: "'Gill Sans', sans-serif" },
    heading: { family: "var(--face-display)", fallbacks: "Optima, serif", weight: "400" },
  },
  tokens: {
    "--color-accent": "#193e2d",
    "--color-on-accent": "#f5f1e6",
    "--color-accent-muted": "#193e2d14",
    "--color-text-accent": "#193e2d",
    "--color-text-primary": "#171717",
    "--color-text-secondary": "#4d4b45",
    "--color-text-disabled": "#8b887e",
    "--color-background-body": "#f5f1e6",
    "--color-background-surface": "#fdfbf6",
    "--color-background-card": "#fdfbf6",
    "--color-background-popover": "#fdfbf6",
    "--color-background-muted": "#eee8d8",
    "--color-border": "#193e2d26",
    "--color-border-emphasized": "#8d9a8a",
    "--color-border-control": "#8d9a8a",
    "--color-neutral": "#193e2d12",
    "--color-track": "#8d9a8a",
    "--color-overlay-hover": "#193e2d0f",
    "--color-overlay-pressed": "#193e2d1f",
  },
});
