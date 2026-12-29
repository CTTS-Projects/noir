// Turns the product photos into web assets: the photos, the joined line-up, the logo, the favicon and the paper grain.
// assets/source holds the photos as supplied (about 896 x 1200).
// assets/photos holds the same photos enlarged to twice the size, which is what the site is built from.
// Run: node scripts/build-assets.mjs
import sharp from "sharp";
import { mkdirSync } from "node:fs";

const SRC = "assets/source/";
const MASTERS = "assets/photos/";
const PHOTOS = "public/photos/";
const SHELF = "public/shelf/";
const BRAND = "public/brand/";
for (const d of [PHOTOS, SHELF, BRAND]) mkdirSync(d, { recursive: true });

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

// The line-up. Every bottle stands in the same spot of its photo, so each one is cut out with half a gap either side.
// The gap is one shared strip of empty wall and table (from the Tiger Nut photo, the only clear one), and the wall is
// brought to the same tone in every photo. Any two tiles therefore meet without a visible join, in any order.
const K = 2; // pixels per unit of the 896 x 1195 photo grid used below
const W = 896 * K, H = 1195 * K;
const L = 188 * K, R = 710 * K; // the bottle's sides
const GAP = 110 * K, HALF = GAP / 2;
const TOP = -110 * K; // the wall is mirrored upwards to leave air above the caps
const TILE_W = R - L + GAP, TILE_H = 1146 * K - TOP;

const ease = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const load = (slug) => sharp(`${MASTERS}${slug}.png`).removeAlpha().resize(W, H, { fit: "cover", kernel: "lanczos3" }).raw().toBuffer();
const at = (d, x, y, c) => d[(y * W + x) * 3 + c];
const plate = await load("tiger-nut");

// mirrored about its middle, so light and shadow carry on into the next tile
const gap = new Float32Array(GAP * H * 3);
for (let y = 0; y < H; y++) for (let u = 0; u < GAP; u++) {
  const m = Math.min(u, GAP - 1 - u) * (52 / 55), x0 = Math.floor(m), f = m - x0;
  for (let c = 0; c < 3; c++) gap[(y * GAP + u) * 3 + c] = at(plate, R + x0, y, c) * (1 - f) + at(plate, R + x0 + 1, y, c) * f;
}
// streaks in the table's shadow would repeat in every gap: soften them
{
  const src = gap.slice(), q = 4 * K;
  for (let y = 970 * K; y < H; y++) {
    const m = ease((y / K - 970) / 20);
    for (let u = 0; u < GAP; u++) for (let c = 0; c < 3; c++) {
      let t = 0, n = 0;
      for (let j = -q; j <= q; j += K) for (const e of [-6, 0, 6]) { t += src[(Math.min(H - 1, y + j) * GAP + clamp(u + e * K, 0, GAP - 1)) * 3 + c]; n++; }
      const i = (y * GAP + u) * 3 + c;
      gap[i] = src[i] * (1 - m) + (t / n) * m;
    }
  }
}
const bare = (x, y, c) => gap[(y * GAP + x) * 3 + c];

// average colour of a narrow column, row by row, smoothed down the photo
const smooth = (r, w) => {
  const o = new Float32Array(r.length);
  for (let c = 0; c < 3; c++) {
    const g = (y) => r[clamp(y, 0, H - 1) * 3 + c];
    let s = 0;
    for (let j = -w; j <= w; j++) s += g(j);
    for (let y = 0; y < H; y++) { o[y * 3 + c] = s / (2 * w + 1); s += g(y + w + 1) - g(y - w); }
  }
  return o;
};
const tone = (get, x0, x1) => {
  const r = new Float32Array(H * 3);
  for (let y = 0; y < H; y++) for (let c = 0; c < 3; c++) { let s = 0; for (let x = x0; x < x1; x++) s += get(x, y, c); r[y * 3 + c] = s / (x1 - x0); }
  return smooth(r, 14 * K);
};
const ratio = (a, b, limit, soft) => smooth(Float32Array.from(a, (v, j) => clamp(v / b[j], 1 - limit, 1 + limit)), soft * K);

// where fruit touches the bottle, hand over to the empty strip sooner; on the bare table, later
const fruit = (y) => ease((y / K - 760) / 40) * (1 - ease((y / K - 950) / 40));
const feather = Float32Array.from({ length: H }, (_, y) => (14 - 9 * fruit(y) + 22 * ease((y / K - 1050) / 30)) * K);
const F = 14 * K;
// below the bottle, fruit in the foreground creeps in at the sides: use the clear table there
const clear = (d) => (x, y, c) => {
  const v = at(d, x, y, c), m = ease((y / K - 1044) / 12) * ease((Math.abs(x / K - 449) - 180) / 34);
  return m ? v * (1 - m) + at(plate, clamp(x, L, R + 50 * K), y, c) * m : v;
};

const shots = [];
for (const slug of slugs) {
  const get = clear(await load(slug));
  shots.push({ slug, get, l: tone(get, L - F, L - 2 * K), r: tone(get, R + 2 * K, R + F) });
}
const wall = new Float32Array(H * 3).map((_, j) => shots.reduce((n, s) => n + (s.l[j] + s.r[j]) / 2, 0) / shots.length);
const stripTone = tone(bare, 2 * K, F), strip = ratio(wall, stripTone, 0.4, 5);

for (const { slug, get, l, r } of shots) {
  const kl = ratio(wall, l, 0.08, 40), kr = ratio(wall, r, 0.08, 40), out = Buffer.alloc(TILE_W * TILE_H * 3);
  for (let row = 0; row < TILE_H; row++) {
    const y = Math.abs(row + TOP);
    for (let i = 0; i < TILE_W; i++) {
      const x = i + L - HALF, side = x < L ? -1 : x >= R ? 1 : 0, across = ease((x - L) / (R - L));
      for (let c = 0; c < 3; c++) {
        const j = y * 3 + c;
        let v = get(x, y, c) * (kl[j] * (1 - across) + kr[j] * across);
        if (side) {
          const dist = side > 0 ? x - R : L - 1 - x;
          const full = (side > 0 ? r[j] * kr[j] : l[j] * kl[j]) / (stripTone[j] * strip[j]);
          const own = full + (clamp(full, 0.98, 1.02) - full) * fruit(y);
          const s = bare(side > 0 ? dist : GAP - 1 - dist, y, c) * strip[j] * (1 + (own - 1) * (1 - ease(dist / (HALF - 2 * K))));
          const a = ease(dist / feather[y]);
          v = v * (1 - a) + s * a;
        }
        out[(row * TILE_W + i) * 3 + c] = clamp(Math.round(v), 0, 255);
      }
    }
  }
  await sharp(out, { raw: { width: TILE_W, height: TILE_H, channels: 3 } }).webp({ quality: 92 }).toFile(`${SHELF}${slug}.webp`);
}

// The empty strip on its own: it repeats, and carries the wall on past the first and last bottle on wide screens.
{
  const trim = 8 * K, w = GAP - trim * 2; // its outermost pixels still show the edge of a bottle
  const out = Buffer.alloc(w * TILE_H * 3);
  for (let row = 0; row < TILE_H; row++) for (let x = 0; x < w; x++) for (let c = 0; c < 3; c++) {
    const y = Math.abs(row + TOP);
    out[(row * w + x) * 3 + c] = clamp(Math.round(bare(x + trim, y, c) * strip[y * 3 + c]), 0, 255);
  }
  await sharp(out, { raw: { width: w, height: TILE_H, channels: 3 } }).webp({ quality: 90 }).toFile(`${SHELF}wall.webp`);
}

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
