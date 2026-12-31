// Models the people of the farm scene and saves them as one small file, public/farm/people.bin.
// Each part (head, arms, shirt, skirt...) is described as smooth solids, turned into a mesh, and tied to the bones
// that src/components/farm/people.ts moves. Metres, feet at y = 0, facing +z, the figure's left is +x.
// Run: node scripts/build-people.mjs
import { writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";

export const BONES = ["hips", "spine", "chest", "neck", "head", "uaL", "faL", "haL", "uaR", "faR", "haR", "thL", "shL", "ftL", "thR", "shR", "ftR"];
const B = Object.fromEntries(BONES.map((b, i) => [b, i]));
const { max, min, abs, hypot, sqrt, sin, cos, atan2, exp } = Math;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const clamp = (v, a = 0, b = 1) => max(a, min(b, v)), step = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25; }, smax = (a, b, k) => -smin(-a, -b, k);

/* solids */
const cone = (a, b, r1, r2) => { // a rounded, tapering limb
  const ba = sub(b, a), l2 = dot(ba, ba), rr = r1 - r2, a2 = l2 - rr * rr, il2 = 1 / l2;
  return (p) => { const pa = sub(p, a), y = dot(pa, ba), z = y - l2, q = [pa[0] * l2 - ba[0] * y, pa[1] * l2 - ba[1] * y, pa[2] * l2 - ba[2] * y], x2 = dot(q, q), y2 = y * y * l2, z2 = z * z * l2, k = Math.sign(rr) * rr * rr * x2;
    if (Math.sign(z) * a2 * z2 > k) return sqrt(x2 + z2) * il2 - r2; if (Math.sign(y) * a2 * y2 < k) return sqrt(x2 + y2) * il2 - r1; return (sqrt(x2 * a2 * il2) + y * rr) * il2 - r1; };
};
const egg = (c, r, rot = 0) => { const cr = cos(rot), sr = sin(rot); return (p) => { let [x, y, z] = sub(p, c); if (rot) [x, y] = [x * cr + y * sr, -x * sr + y * cr]; const k0 = hypot(x / r[0], y / r[1], z / r[2]), k1 = hypot(x / r[0] ** 2, y / r[1] ** 2, z / r[2] ** 2); return k1 < 1e-9 ? -min(...r) : (k0 * (k0 - 1)) / k1; }; };
const mirror = (f) => (p) => f([-p[0], p[1], p[2]]);
const flipBone = (b) => (b.endsWith("L") ? b.slice(0, -1) + "R" : b);
const both = (list) => [...list, ...list.map(([b, f, k, c]) => [flipBone(b), mirror(f), k, c])];

/* the skeleton at rest: arms held away from the body */
const D = [0.64, -0.768, 0], N = [-0.768, -0.64, 0]; // along the left arm, and out of its palm
const SH = [0.165, 1.385, -0.01], EL = add(SH, D, 0.27), WR = add(EL, D, 0.245), HIP = [0.085, 0.9, 0], KN = [0.095, 0.49, 0.01], AN = [0.095, 0.08, -0.01];
const inHand = (d, n, z) => [WR[0] + D[0] * d + N[0] * n, WR[1] + D[1] * d + N[1] * n, WR[2] + z];

/* parts: [bone, solid, blend, tint] */
const finger = (z, l) => [["haL", cone(inHand(0.075, 0.002, z), inHand(0.075 + l * 0.5, 0.012, z * 1.12), 0.0105, 0.0095), 0.008], ["haL", cone(inHand(0.075 + l * 0.5, 0.012, z * 1.12), inHand(0.075 + l * 0.88, 0.034, z * 1.1), 0.0095, 0.008), 0.004]];
const PALM = [0.92, 0.72, 0.62];
const arm = [["uaL", cone(SH, EL, 0.047, 0.038), 0.03], ["uaL", egg(add(SH, D, 0.13), [0.043, 0.075, 0.044], 0.69), 0.03], ["faL", cone(EL, WR, 0.038, 0.0245), 0.02], ["faL", cone(add(EL, D, 0.03), add(EL, D, 0.12), 0.036, 0.034), 0.03], ["haL", cone(inHand(0, 0, -0.008), inHand(0.075, 0, -0.018), 0.0215, 0.02), 0.018], ["haL", cone(inHand(0, 0, 0.008), inHand(0.075, 0, 0.018), 0.0215, 0.02), 0.018], ...finger(-0.029, 0.072), ...finger(-0.0098, 0.086), ...finger(0.0098, 0.083), ...finger(0.029, 0.066), ["haL", cone(inHand(0.02, 0.004, 0.026), inHand(0.062, 0.02, 0.055), 0.0125, 0.0105), 0.012], ["haL", cone(inHand(0.062, 0.02, 0.055), inHand(0.092, 0.032, 0.058), 0.0105, 0.0085), 0.004]];
const skull = egg([0, 1.657, -0.01], [0.081, 0.094, 0.1]);
const LIP = [0.86, 0.5, 0.46], smile = (f) => (p) => f([p[0], p[1] - 8 * p[0] * p[0], p[2] + 5 * p[0] * p[0]]);
const face = [["head", skull, 0.02], ["head", egg([0, 1.588, 0.02], [0.062, 0.086, 0.07]), 0.035], ["head", egg([0, 1.523, 0.056], [0.029, 0.022, 0.026]), 0.03], ...both([["head", egg([0.037, 1.598, 0.06], [0.025, 0.024, 0.024]), 0.025], ["head", egg([0.034, 1.652, 0.076], [0.026, 0.0095, 0.015]), 0.016], ["head", egg([0.0135, 1.6, 0.098], [0.0125, 0.0105, 0.012]), 0.01], ["head", egg([0.084, 1.618, -0.004], [0.011, 0.031, 0.019]), 0.008]]), ["head", cone([0, 1.643, 0.084], [0, 1.604, 0.108], 0.0085, 0.0135), 0.014], ["head", smile(egg([0, 1.565, 0.0885], [0.029, 0.0074, 0.0125])), 0.005, LIP], ["head", smile(egg([0, 1.5525, 0.0865], [0.0245, 0.0088, 0.0125])), 0.005, LIP], ["neck", cone([0, 1.38, -0.018], [0, 1.545, -0.012], 0.06, 0.052), 0.03]];
const shin = [["shL", cone(KN, AN, 0.05, 0.034), 0.02], ["shL", egg([0.095, 0.36, -0.022], [0.045, 0.1, 0.045]), 0.03], ["thL", cone(add(HIP, [0, -0.1, 0]), KN, 0.07, 0.05), 0.03], ["ftL", cone([0.095, 0.05, -0.05], [0.102, 0.036, 0.09], 0.036, 0.032), 0.03], ["ftL", egg([0.103, 0.024, 0.125], [0.043, 0.02, 0.045]), 0.02]];
const wrinkle = (p, a) => a * (sin(p[1] * 38 + sin(p[0] * 21) * 2.6 + p[2] * 34) * 0.6 + sin(p[0] * 47 - p[1] * 29 + p[2] * 20) * 0.5);
const torso = [["chest", egg([0, 1.285, -0.006], [0.172, 0.155, 0.113]), 0.05], ["chest", cone([-0.14, 1.385, -0.012], [0.14, 1.385, -0.012], 0.058, 0.058), 0.05], ["spine", egg([0, 1.11, 0.004], [0.148, 0.18, 0.108]), 0.06], ["hips", egg([0, 0.95, 0], [0.168, 0.14, 0.13]), 0.06], ["hips", egg([0, 0.86, 0], [0.178, 0.1, 0.138]), 0.05]];
const sleeve = (r, l) => [["uaL", cone(add(SH, D, -0.01), add(SH, D, l + 0.05), r, r * 0.98), 0.045]];
const bust = [["chest", egg([0, 1.29, -0.008], [0.152, 0.148, 0.1]), 0.05], ["chest", cone([-0.125, 1.383, -0.012], [0.125, 1.383, -0.012], 0.052, 0.052), 0.045], ...both([["chest", egg([0.06, 1.272, 0.058], [0.062, 0.06, 0.056]), 0.04]]), ["spine", egg([0, 1.12, 0], [0.122, 0.16, 0.092]), 0.06], ["hips", egg([0, 0.985, 0], [0.15, 0.1, 0.118]), 0.05]];
const sleeveEnd = (d, p, l) => { const q = [abs(p[0]), p[1], p[2]], along = dot(sub(q, SH), D); return q[0] > 0.2 && along > 0 ? smax(d, along - l, 0.008) : d; };
const neckHole = (d, p, r, y, z) => smax(d, r - hypot(p[0], (p[1] - y) * 0.9, p[2] - z), 0.012);
const legs = [["hips", egg([0, 0.92, -0.004], [0.142, 0.1, 0.106]), 0.05], ...both([["thL", cone(HIP, KN, 0.09, 0.066), 0.03], ["shL", cone(KN, [0.095, 0.13, -0.01], 0.066, 0.058), 0.03]])];
const boot = both([["shL", cone([0.095, 0.29, -0.012], [0.095, 0.09, -0.012], 0.066, 0.05), 0.02], ["ftL", cone([0.095, 0.055, -0.045], [0.103, 0.042, 0.11], 0.05, 0.043), 0.03]]);
const sole = both([["ftL", egg([0.1, 0.008, 0.04], [0.05, 0.014, 0.135]), 0.01], ["ftL", cone([0.058, 0.03, 0.085], [0.102, 0.064, 0.05], 0.007, 0.008), 0.006], ["ftL", cone([0.102, 0.064, 0.05], [0.146, 0.03, 0.08], 0.008, 0.007), 0.006]]);
const wrapDome = [["head", egg([0, 1.7, -0.022], [0.098, 0.088, 0.118]), 0.02]], knot = [["head", egg([0.068, 1.732, 0.072], [0.04, 0.03, 0.034], 0.5), 0.012], ["head", egg([0.108, 1.768, 0.05], [0.046, 0.021, 0.03], 0.95), 0.012], ["head", egg([0.118, 1.712, 0.062], [0.044, 0.02, 0.028], -0.35), 0.012], ["head", egg([0, 1.63, -0.12], [0.05, 0.045, 0.035]), 0.02]];

const blend = (list) => (p) => { let d = 1e9; for (const [, f, k] of list) d = d > 1e8 ? f(p) : smin(d, f(p), k); return d; };
const base = { torso: blend(torso), bust: blend(bust), legs: blend(legs), dome: blend(wrapDome), knot: blend(knot), sole: blend(sole), boot: blend(boot) };
const shirtList = [...torso, ...both(sleeve(0.066, 0.15))], blouseList = [...bust, ...both(sleeve(0.068, 0.1))];
const shirt = blend(shirtList), blouse = blend(blouseList);
const skirtR = (y) => { const t = clamp((1.05 - y) / 0.92), hip = exp(-(((y - 0.89) / 0.13) ** 2)); return [0.125 + 0.028 * hip + 0.085 * t, 0.1 + 0.03 * hip + 0.085 * t]; };
const skirt = (p) => { const [rx, rz] = skirtR(p[1]), a = atan2(p[2] / rz, p[0] / rx), low = step(0.95, 0.25, p[1]), f = 1 + low * (0.045 * sin(a * 7 + p[1] * 3) + 0.02 * sin(a * 13 - p[1] * 5)) + (a > 1.1 && a < 2.4 ? 0.04 * step(1.1, 1.25, a) : 0); return max((hypot(p[0] / (rx * f), p[2] / (rz * f)) - 1) * min(rx, rz), p[1] - 1.065 - 0.008 * sin(a * 3), 0.13 + 0.012 * sin(a * 7) - p[1]) * 0.8; };
const drape = blend([...torso, ["hips", egg([0, 0.72, 0.022], [0.18, 0.4, 0.17]), 0.06]]);

const PARTS = [
  { name: "head", cell: 0.0095, box: [[-0.115, 1.37, -0.13], [0.115, 1.77, 0.135]], list: face, d: (p) => { let v = blend(face)(p); for (const s of [-1, 1]) v = smax(v, 0.0165 - hypot(p[0] - s * 0.0325, (p[1] - 1.63) * 1.25, p[2] - 0.0985), 0.012); return v; } },
  { name: "arms", cell: 0.0132, box: [[-0.66, 0.78, -0.09], [0.66, 1.46, 0.09]], list: both(arm), d: blend(both(arm)), side: true },
  { name: "shins", cell: 0.019, box: [[-0.19, -0.01, -0.13], [0.19, 0.66, 0.2]], list: both(shin), d: blend(both(shin)) },
  { name: "sandals", cell: 0.012, box: [[-0.19, -0.02, -0.13], [0.19, 0.1, 0.2]], list: sole, d: base.sole },
  { name: "boots", cell: 0.0185, box: [[-0.2, -0.02, -0.13], [0.2, 0.33, 0.2]], list: boot, d: (p) => max(smax(base.boot(p), p[1] - 0.3, 0.012), -p[1]) },
  { name: "shirt", cell: 0.022, box: [[-0.4, 0.8, -0.18], [0.4, 1.48, 0.18]], list: shirtList, d: (p) => neckHole(smax(sleeveEnd(shirt(p) + wrinkle(p, 0.0032), p, 0.16), 0.865 - p[1], 0.012), p, 0.074, 1.462, 0.012) },
  { name: "blouse", cell: 0.02, box: [[-0.36, 0.95, -0.18], [0.36, 1.47, 0.18]], list: blouseList, d: (p) => neckHole(max(sleeveEnd(blouse(p) + wrinkle(p, 0.0026), p, 0.115), 1.035 - p[1]), p, 0.088, 1.462, 0.028) },
  { name: "trousers", cell: 0.022, box: [[-0.2, 0.1, -0.16], [0.2, 1.06, 0.16]], list: legs, d: (p) => max(base.legs(p) + wrinkle(p, 0.0035), 0.14 - p[1]) },
  { name: "skirt", cell: 0.022, box: [[-0.27, 0.1, -0.24], [0.27, 1.09, 0.24]], d: skirt, weigh: (p) => { const l = step(-0.085, 0.085, p[0]), low = step(0.93, 0.62, p[1]) * 0.8, sh = step(0.6, 0.3, p[1]) * 0.42; return [[B.hips, 1 - low], [B.thL, (low - sh) * l], [B.thR, (low - sh) * (1 - l)], [B.shL, sh * l], [B.shR, sh * (1 - l)]]; } },
  { name: "wrap", cell: 0.0125, box: [[-0.13, 1.55, -0.18], [0.18, 1.84, 0.13]], list: [...wrapDome, ...knot], d: (p) => { const lines = 0.0034 * sin(p[1] * 150 + p[0] * 70 * (p[0] > 0 ? -1 : 1) + p[2] * 45); return smin(smax(base.dome(p) + lines, 1.632 + p[2] * 0.42 - p[1], 0.012), base.knot(p) + 0.002 * sin(p[0] * 190 + p[1] * 90), 0.014); } },
  { name: "apron", cell: 0.0155, box: [[-0.17, 0.5, 0.0], [0.17, 1.36, 0.27]], list: [...torso, ...both([["thL", cone(HIP, KN, 0.1, 0.09), 0.03]])], d: (p) => max(abs(drape(p) - 0.022) - 0.0125, abs(p[0]) - (p[1] > 1.08 ? 0.095 : 0.145), p[1] - 1.31, 0.54 - p[1], 0.03 - p[2]) },
  { name: "hair", cell: 0.0115, box: [[-0.12, 1.52, -0.14], [0.12, 1.79, 0.13]], list: [["head", skull, 0.01]], d: (p) => smax(skull(p) - 0.0095, 1.683 + p[2] * 0.62 - p[1], 0.01) },
];

/** a mesh through every place where the solid's surface crosses the grid, pulled exactly onto the surface */
function mesh(d, [lo, hi], h) {
  const n = lo.map((v, i) => Math.ceil((hi[i] - v) / h) + 1), idx = (x, y, z) => x + n[0] * (y + n[1] * z), F = new Float32Array(n[0] * n[1] * n[2]);
  for (let z = 0; z < n[2]; z++) for (let y = 0; y < n[1]; y++) for (let x = 0; x < n[0]; x++) F[idx(x, y, z)] = d([lo[0] + x * h, lo[1] + y * h, lo[2] + z * h]);
  const id = new Int32Array(F.length).fill(-1), P = [], T = [], C = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [i & 1, (i >> 1) & 1, i >> 2]);
  for (let z = 0; z < n[2] - 1; z++) for (let y = 0; y < n[1] - 1; y++) for (let x = 0; x < n[0] - 1; x++) {
    const v = C.map((c) => F[idx(x + c[0], y + c[1], z + c[2])]); let s = 0; for (const q of v) s += q < 0 ? 1 : 0; if (s === 0 || s === 8) continue;
    let m = [0, 0, 0], k = 0; for (let a = 0; a < 8; a++) for (const b of [a | 1, a | 2, a | 4]) if (b !== a && v[a] < 0 !== v[b] < 0) { const t = v[a] / (v[a] - v[b]); for (let i = 0; i < 3; i++) m[i] += C[a][i] + (C[b][i] - C[a][i]) * t; k++; }
    id[idx(x, y, z)] = P.length; P.push([lo[0] + (x + m[0] / k) * h, lo[1] + (y + m[1] / k) * h, lo[2] + (z + m[2] / k) * h]);
  }
  const quad = (a, b, c, e, flip) => { if (min(a, b, c, e) < 0) return; flip ? T.push(a, c, b, a, e, c) : T.push(a, b, c, a, c, e); };
  for (let z = 1; z < n[2] - 1; z++) for (let y = 1; y < n[1] - 1; y++) for (let x = 1; x < n[0] - 1; x++) { const s = F[idx(x, y, z)] < 0;
    if (s !== F[idx(x + 1, y, z)] < 0) quad(id[idx(x, y - 1, z - 1)], id[idx(x, y, z - 1)], id[idx(x, y, z)], id[idx(x, y - 1, z)], !s);
    if (s !== F[idx(x, y + 1, z)] < 0) quad(id[idx(x - 1, y, z - 1)], id[idx(x - 1, y, z)], id[idx(x, y, z)], id[idx(x, y, z - 1)], !s);
    if (s !== F[idx(x, y, z + 1)] < 0) quad(id[idx(x - 1, y - 1, z)], id[idx(x, y - 1, z)], id[idx(x, y, z)], id[idx(x - 1, y, z)], !s); }
  const e = h * 0.35, grad = (p) => { const g = [0, 1, 2].map((i) => { const a = [...p], b = [...p]; a[i] += e; b[i] -= e; return d(a) - d(b); }), l = hypot(...g) || 1; return g.map((v) => v / l); };
  for (const p of P) for (let k = 0; k < 2; k++) { const g = grad(p), v = clamp(d(p), -h * 0.5, h * 0.5); for (let i = 0; i < 3; i++) p[i] -= g[i] * v; }
  return { P, T, G: P.map(grad) };
}
const everything = { man: (p) => min(blend(face)(p), blend(both(arm))(p), shirt(p), base.legs(p)), woman: (p) => min(blend(face)(p), blend(both(arm))(p), blouse(p), skirt(p)) };
const shade = (p, g, all) => { let o = 0, k = 1; for (const r of [0.012, 0.03, 0.06, 0.1]) { o += k * max(0, r - max(0, all(add(p, g, r)))); k *= 0.62; } return clamp(1 - o * 6.5, 0.35, 1); };

const chunks = [], head = [], meshes = PARTS.map((part) => {
  const { P, T, G } = mesh(part.d, part.box, part.cell), v = P.length; if (v > 65535) throw new Error(part.name);
  const pos = new Int16Array(v * 3), nor = new Int8Array(v * 4), col = new Uint8Array(v * 4), bi = new Uint8Array(v * 4), bw = new Uint8Array(v * 4), all = ["blouse", "skirt", "wrap", "shins", "sandals"].includes(part.name) ? everything.woman : everything.man;
  P.forEach((p, i) => {
    for (let a = 0; a < 3; a++) { pos[i * 3 + a] = Math.round((p[a] / 2) * 32767); nor[i * 4 + a] = Math.round(G[i][a] * 127); }
    let w, tint = [1, 1, 1];
    if (part.weigh) w = part.weigh(p); else { const ds = part.list.map(([b, f]) => [B[b], f(p)]), m = min(...ds.map((q) => q[1])), sum = {}; for (const [b, q] of ds) sum[b] = max(sum[b] ?? 0, exp(-(q - m) / 0.017)); w = Object.entries(sum).map(([b, q]) => [+b, q]); const near = part.list[ds.findIndex((q) => q[1] === m)]; if (near[3]) tint = near[3]; if (part.name === "arms") { const q = [abs(p[0]), p[1], p[2]], inside = dot(G[i], [N[0] * Math.sign(p[0]), N[1], 0]); if (dot(sub(q, WR), D) > 0.01 && inside > 0.35) tint = PALM.map((t) => 1 + (1.35 * t - 1) * step(0.35, 0.8, inside) * 0.55); } }
    w.sort((a, b) => b[1] - a[1]); w = w.slice(0, 4); const s = w.reduce((n, q) => n + q[1], 0); let left = 255; w.forEach(([b, q], k) => { const x = k === w.length - 1 ? left : min(left, Math.round((q / s) * 255)); bi[i * 4 + k] = b; bw[i * 4 + k] = x; left -= x; }); if (left > 0) bw[i * 4] += left;
    const ao = shade(p, G[i], all); for (let a = 0; a < 3; a++) col[i * 4 + a] = Math.round(clamp((ao * tint[a]) / 1.25) * 255); col[i * 4 + 3] = 255;
  });
  // every column on its own, as steps from one value to the next: packs to about half the size
  const steps = (a, k) => { const o = new a.constructor(a.length), n = a.length / k; for (let c = 0, w = 0; c < k; c++) for (let j = 0, last = 0; j < n; j++) { const q = a[j * k + c]; o[w++] = q - last; last = q; } return o; };
  chunks.push(steps(pos, 3), steps(nor, 4), steps(col, 4), steps(bi, 4), steps(bw, 4), steps(new Uint16Array(T), 3)); return { name: part.name, v, i: T.length };
});
const pad = (b) => { const r = Buffer.alloc(Math.ceil(b.length / 4) * 4); b.copy(r); return r; };
const json = pad(Buffer.from(JSON.stringify({ meshes }).padEnd(1024))), size = Buffer.alloc(4); size.writeUInt32LE(json.length);
const raw = Buffer.concat([size, json, ...chunks.map((c) => pad(Buffer.from(c.buffer)))]), zip = gzipSync(raw, { level: 9 });
writeFileSync("public/farm/people.bin", zip);
console.log(meshes.map((m) => `${m.name} ${m.v}`).join(", "), "|", Math.round(raw.length / 1024), "KB,", Math.round(zip.length / 1024), "KB packed");
