// Turns the product photos into web assets: the photos, the logo, the favicon and the paper grain.
// assets/source holds the photos as supplied (about 896 x 1200).
// assets/photos holds the same photos enlarged to twice the size, which is what the site is built from.
// Run: node scripts/build-assets.mjs
import sharp from "sharp";
import { mkdirSync } from "node:fs";

const SRC = "assets/source/";
const MASTERS = "assets/photos/";
const PHOTOS = "public/photos/";
const BRAND = "public/brand/";
for (const d of [PHOTOS, BRAND]) mkdirSync(d, { recursive: true });

const slugs = [
  "watermelon-pineapple",
  "cucumber-ginger",
  "turmeric-ginger",
  "beetroot-watermelon",
  "tiger-nut",
  "bitterleaf-scent-leaf",
];

for (const slug of slugs)
  await sharp(`${MASTERS}${slug}.png`).resize(1792, 2400, { fit: "cover", kernel: "lanczos3" }).webp({ quality: 92 }).toFile(`${PHOTOS}${slug}.webp`);

// Traced on a 3x crop of the supplied photo; OFF is the crop's corner.
const S = 3;
const OFF = [235, 395];

// Logo: lift the printed mark off the cream label by distance from the local paper colour.
const cut = async (box, scale, skip = () => false) => {
  const { data, info } = await sharp(`${SRC}watermelon-pineapple.png`).removeAlpha().extract(box)
    .resize(Math.round(box.width * scale), null, { kernel: "lanczos3" }).sharpen({ sigma: 1.1 })
    .raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  // Measured on the photo: the paper never drops below luminance 170, the ink never rises above 100,
  // and the gold leaf is far more yellow than the paper.
  const ramp = (v, lo, hi) => { const q = Math.min(1, Math.max(0, (v - lo) / (hi - lo))); return q * q * (3 - 2 * q); };
  const dark = Buffer.alloc(w * h * 4), light = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const p = (y * w + x) * 3, o = (y * w + x) * 4;
    const c = [data[p], data[p + 1], data[p + 2]];
    const lum = c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11;
    const yellow = ramp(c[0] - c[2], 62, 90);
    const a = skip(x / w, y / h) ? 0 : Math.max(1 - ramp(lum, 96, 156), yellow);
    const gold = c[0] >= c[1] && c[0] - c[2] > 44;
    // edge pixels carry some paper: pull them back to ink so no pale fringe is left
    const ink = gold ? c : c.map((v, i) => v + (Math.min(v, [30, 52, 30][i]) - v) * (1 - a * a));
    const lifted = gold ? c : [245, 241, 230];
    for (let i = 0; i < 3; i++) { dark[o + i] = ink[i]; light[o + i] = lifted[i]; }
    dark[o + 3] = light[o + 3] = Math.round(a * 255);
  }
  const raw = { raw: { width: w, height: h, channels: 4 } };
  return { dark: sharp(dark, raw), light: sharp(light, raw) };
};
const px = (x0, y0, x1, y1) => ({
  left: Math.round(OFF[0] + x0 / S), top: Math.round(OFF[1] + y0 / S),
  width: Math.round((x1 - x0) / S), height: Math.round((y1 - y0) / S),
});
// the arch of the label crosses the top corners of this crop: ignore them
const word = await cut(px(236, 118, 1092, 612), 2, (u, v) => v < 0.44 && (u < 0.23 || u > 0.7));
await word.dark.webp({ quality: 92 }).toFile(`${BRAND}noir.webp`);
await word.light.webp({ quality: 92 }).toFile(`${BRAND}noir-light.webp`);
const leaf = await cut(px(448, 122, 800, 362), 3);
const leafPng = await leaf.dark.resize(400, 400, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
await sharp({ create: { width: 512, height: 512, channels: 4, background: "#f5f1e6" } })
  .composite([{ input: leafPng, gravity: "centre" }]).png().toBuffer()
  .then((icon) => sharp(icon).resize(192).png({ palette: true }).toFile("src/app/icon.png"));

// Paper grain: neutral noise carried in the alpha channel, tileable.
const N = 256, g = Buffer.alloc(N * N * 4);
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
for (let i = 0; i < N * N; i++) {
  const n = (rnd() + rnd() + rnd()) / 3 - 0.5;
  const v = n > 0 ? 255 : 20;
  g[i * 4] = g[i * 4 + 1] = g[i * 4 + 2] = v;
  g[i * 4 + 3] = Math.min(255, Math.abs(n) * 330);
}
await sharp(g, { raw: { width: N, height: N, channels: 4 } }).png({ palette: true, colours: 64 }).toFile(`${BRAND}grain.png`);
console.log("assets built");
