// Paints the farm on canvas. Units: 2400 x 1200. y = 430 + 800/z on the ground, 200/z pixels to the metre.
const W = 2400, H = 1200, K = 1.2, HY = 430;
let seed = 11; const R = () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const rr = (a, b) => a + (b - a) * R(), pick = (a) => a[Math.floor(R() * a.length)], TAU = Math.PI * 2;
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const css = (c, a = 1) => `rgba(${c.map((v) => Math.max(0, Math.min(255, Math.round(v)))).join(",")},${a})`;
const col = (c) => (typeof c === "string" ? hex(c) : c);
const mix = (a, b, t) => { a = col(a); b = col(b); return a.map((v, i) => v + (b[i] - v) * t); };
const jit = (c, n = 14) => { const d = rr(-n, n); return col(c).map((v) => v + d + rr(-n / 3, n / 3)); };
const canvas = (w = W, h = H, k = K) => { const e = document.createElement("canvas"); e.width = Math.round(w * k); e.height = Math.round(h * k); const c = e.getContext("2d", { willReadFrequently: true }); c.scale(k, k); c.lineCap = c.lineJoin = "round"; return c; };
const gy = (z) => HY + 800 / z, ppm = (z) => 200 / z, gx = (X, z) => 1200 + (X * 200) / z;

function dab(c, x, y, len, w, ang, color, a = 1) { c.strokeStyle = css(col(color), a); c.lineWidth = w; c.beginPath(); c.moveTo(x - (Math.cos(ang) * len) / 2, y - (Math.sin(ang) * len) / 2); c.lineTo(x + (Math.cos(ang) * len) / 2, y + (Math.sin(ang) * len) / 2); c.stroke(); }
function blob(c, x, y, rx, ry, color, a = 1, rot = 0) { c.fillStyle = typeof color === "object" && !Array.isArray(color) ? color : css(col(color), a); c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); c.fill(); }
function poly(c, pts, color) { c.fillStyle = typeof color === "object" && !Array.isArray(color) ? color : css(col(color)); c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); c.closePath(); c.fill(); }
function line(c, pts, w, color, a = 1) { c.strokeStyle = css(col(color), a); c.lineWidth = w; c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); c.stroke(); }
function curve(c, pts, w, color, a = 1) { c.strokeStyle = css(col(color), a); c.lineWidth = w; c.beginPath(); c.moveTo(...pts[0]); pts.length === 3 ? c.quadraticCurveTo(...pts[1], ...pts[2]) : c.bezierCurveTo(...pts[1], ...pts[2], ...pts[3]); c.stroke(); }
const lin = (c, x0, y0, x1, y1, ...stops) => { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach(([t, k, a = 1]) => g.addColorStop(t, css(col(k), a))); return g; };
/** a leaf blade from base to tip, bending through a middle point */
function blade(c, x0, y0, mx, my, x1, y1, w, color) { const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, nx = (-dy / l) * w, ny = (dx / l) * w; c.fillStyle = css(col(color)); c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(mx + nx, my + ny, x1, y1); c.quadraticCurveTo(mx - nx, my - ny, x0, y0); c.fill(); }

/* ---------- fruit and plants, drawn in metres around the origin on the ground ---------- */
function melon(c, x, y, r, rot = 0) {
  c.save(); c.translate(x, y); c.rotate(rot); c.beginPath(); c.ellipse(0, 0, r * 1.22, r, 0, 0, TAU); c.clip();
  c.fillStyle = "#5f9a3a"; c.fillRect(-r * 1.3, -r, r * 2.6, r * 2);
  for (let i = -3; i <= 3; i++) { const o = (i / 3.4) * r; c.strokeStyle = "#1f4f2a"; c.lineWidth = r * 0.15 * (1 - Math.abs(i) * 0.15); c.beginPath(); for (let t = 0; t <= 14; t++) { const u = -1.22 + (2.44 * t) / 14, k = Math.sqrt(Math.max(0, 1 - (u / 1.22) ** 2)); const yy = o * k + (t % 2 ? 0.035 : -0.035) * r * rr(0.4, 1.4); t ? c.lineTo(u * r, yy) : c.moveTo(u * r, yy); } c.stroke(); }
  const g = c.createRadialGradient(r * 0.45, -r * 0.5, r * 0.05, 0, 0, r * 1.35); g.addColorStop(0, "rgba(255,246,190,.62)"); g.addColorStop(0.35, "rgba(255,240,170,.08)"); g.addColorStop(1, "rgba(8,34,24,.62)"); c.fillStyle = g; c.fillRect(-r * 1.3, -r, r * 2.6, r * 2); c.restore();
}
function wedge(c, x, y, r, rot = 0) { c.save(); c.translate(x, y); c.rotate(rot); const arc = (k, f) => { c.fillStyle = f; c.beginPath(); c.arc(0, 0, r * k, 0, Math.PI); c.closePath(); c.fill(); }; arc(1, "#2f6b35"); arc(0.93, "#e9efc3"); arc(0.84, "#dd3d43"); c.fillStyle = "#3a1512"; for (let i = 0; i < 6; i++) { const a = 0.35 + i * 0.48; c.beginPath(); c.ellipse(Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55, r * 0.035, r * 0.06, a, 0, TAU); c.fill(); } c.restore(); }
function pine(c, x, y, h, rot = 0) { // fruit standing on (x,y)
  c.save(); c.translate(x, y); c.rotate(rot); const w = h * 0.33;
  for (let i = 0; i < 13; i++) { const a = -Math.PI / 2 + (i - 6) * 0.17, l = h * rr(0.42, 0.62) * (1 - Math.abs(i - 6) * 0.05); blade(c, 0, -h * 0.93, Math.cos(a) * l * 0.5, -h * 0.93 + Math.sin(a) * l * 0.62, Math.cos(a) * l, -h * 0.93 + Math.sin(a) * l * 0.85, h * 0.05, mix("#2f6b3c", "#8fb756", R())); }
  c.beginPath(); c.ellipse(0, -h * 0.5, w, h * 0.5, 0, 0, TAU); c.save(); c.clip(); c.fillStyle = "#dd9a22"; c.fillRect(-w, -h, w * 2, h);
  c.strokeStyle = "rgba(120,66,14,.75)"; c.lineWidth = h * 0.022; for (let i = -7; i < 14; i++) { c.beginPath(); c.moveTo(-w, -h + i * h * 0.13); c.lineTo(w, -h + i * h * 0.13 + w * 1.5); c.moveTo(w, -h + i * h * 0.13); c.lineTo(-w, -h + i * h * 0.13 + w * 1.5); c.stroke(); }
  c.fillStyle = lin(c, -w, 0, w, 0, [0, "#4b2a10", 0.6], [0.45, "#f3b63a", 0], [1, "#fff0a8", 0.55]); c.fillRect(-w, -h, w * 2, h); c.restore(); c.restore();
}
function beet(c, x, y, r, tops = true) { if (tops) for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + (i - 2.5) * 0.3, l = r * rr(2.6, 3.8); curve(c, [[x, y - r * 0.8], [x + Math.cos(a) * l * 0.4, y - r + Math.sin(a) * l * 0.6], [x + Math.cos(a) * l, y - r + Math.sin(a) * l]], r * 0.2, "#b02a55"); blob(c, x + Math.cos(a) * l * 1.05, y - r + Math.sin(a) * l * 1.05, r * 0.5, r * 0.95, jit("#3d7a35", 16), 1, a + Math.PI / 2); } blob(c, x, y, r, r * 0.95, "#7b1c40"); blob(c, x + r * 0.3, y - r * 0.32, r * 0.42, r * 0.34, "#c2557c", 0.75); line(c, [[x, y + r * 0.8], [x - r * 0.1, y + r * 1.6]], r * 0.13, "#7b1c40"); }
function pinePlant(c, fruit) { for (let ring = 0; ring < 2; ring++) for (let i = 0; i < 13; i++) { const a = Math.PI + ((i + 0.5) / 13) * Math.PI + rr(-0.08, 0.08), l = rr(0.62, 0.82) * (ring ? 0.82 : 1), up = ring ? 1.05 : 0.7; blade(c, Math.cos(a) * 0.05, -0.04, Math.cos(a) * l * 0.55, -0.08 + Math.sin(a) * l * up, Math.cos(a) * l, Math.sin(a) * l * up * 0.78 + 0.02, 0.055, mix(mix("#1d5140", "#5f9c62", R()), "#c7d683", Math.cos(a) > 0.2 ? 0.28 * R() : 0)); } if (fruit) { line(c, [[0, 0], [0, -0.42]], 0.05, "#557f3c"); pine(c, 0, -0.36, 0.5, rr(-0.08, 0.08)); } for (let i = 0; i < 6; i++) { const a = Math.PI + ((i + 0.5) / 6) * Math.PI; blade(c, 0, 0.03, Math.cos(a) * 0.3, -0.1 + Math.sin(a) * 0.32, Math.cos(a) * 0.52, Math.sin(a) * 0.24 + 0.03, 0.055, jit("#3c7d58", 18)); } }
function beetPlant(c) { for (let i = 0; i < 11; i++) { const a = Math.PI + ((i + 0.5) / 11) * Math.PI + rr(-0.12, 0.12), l = rr(0.34, 0.56), ex = Math.cos(a) * l * 0.95, ey = Math.sin(a) * l; curve(c, [[0, 0], [ex * 0.35, ey * 0.75], [ex, ey]], 0.03, "#b2274f"); blob(c, ex * 1.06, ey * 1.06, 0.095, 0.2, jit(R() < 0.25 ? "#6d9a3c" : "#33702f", 18), 1, a + Math.PI / 2 + rr(-0.3, 0.3)); curve(c, [[ex * 0.75, ey * 0.75], [ex, ey], [ex * 1.25, ey * 1.25]], 0.018, "#c94a6c"); } blob(c, 0.02, 0, 0.13, 0.09, "#82203f"); blob(c, 0.06, -0.03, 0.05, 0.03, "#c8638a", 0.7); }
function gingerPlant(c) { for (let i = 0; i < 6; i++) { const x = rr(-0.16, 0.16), lean = rr(-0.22, 0.22), h = rr(0.85, 1.15); curve(c, [[x, 0], [x + lean * 0.3, -h * 0.5], [x + lean, -h]], 0.035, "#7fa349"); for (let k = 1; k < 8; k++) { const t = k / 8, px = x + lean * t * t, py = -h * t, d = k % 2 ? 1 : -1; blade(c, px, py, px + d * 0.18, py - 0.17, px + d * 0.36, py - 0.1, 0.055, jit(d > 0 ? "#8dbb4b" : "#4f8a3a", 16)); } } }
function melonPatch(c, n) { const leaf = (x, y, s) => { const k = jit(pick(["#3f7f3a", "#5b9a45", "#2f6b36", "#7fb04f"]), 12); for (let j = 0; j < 5; j++) { const a = (j / 5) * TAU + 0.3; blob(c, x + Math.cos(a) * s * 0.55, y + Math.sin(a) * s * 0.36, s * 0.42, s * 0.27, k, 1, a); } }; for (let i = 0; i < 9; i++) leaf(rr(-0.6, 0.6), rr(-0.18, 0.1), rr(0.13, 0.2)); for (let i = 0; i < n; i++) { const r = rr(0.17, 0.25), x = rr(-0.35, 0.35); blob(c, x - 0.05, 0.05, r * 1.3, r * 0.4, "#173322", 0.45); melon(c, x, -r * 0.65, r, rr(-0.25, 0.25)); } for (let i = 0; i < 5; i++) leaf(rr(-0.55, 0.55), rr(0.02, 0.16), rr(0.1, 0.17)); if (R() < 0.5) blob(c, rr(-0.4, 0.4), 0.02, 0.05, 0.05, "#f2cf3a"); }

let DEPTH = null, near = 0;
/** notes how near a drawing is, wherever it covers the picture */
function mark(src, x, y, w, h, base) { if (!DEPTH) return; const t = document.createElement("canvas"); t.width = src.width; t.height = src.height; const q = t.getContext("2d"); q.drawImage(src, 0, 0); q.globalCompositeOperation = "source-in"; const v = Math.max(0, Math.min(255, Math.round(((base - 700) / 500) * 255))); q.fillStyle = `rgb(${v},${v},${v})`; q.fillRect(0, 0, t.width, t.height); DEPTH.drawImage(t, x, y, w, h); }
/** draws something in metres at a ground point, with a cast shadow and the low sun on its right side */
function stand(c, x, y, s, fn, o = {}) {
  const w = (o.w ?? 1.6) * s, h = (o.h ?? 2.4) * s, m = 0.35 * s, L = canvas(w * 2, h + m); L.translate(w, h); L.save(); L.scale((o.flip ? -1 : 1) * s, s); fn(L); L.restore();
  L.globalCompositeOperation = "source-atop"; L.fillStyle = lin(L, -(o.lw ?? 0.45) * s, 0, (o.lw ?? 0.45) * s, 0, [0, "#12302c", o.dark ?? 0.42], [0.55, "#3a4a20", 0.05], [0.8, "#ffd98a", 0.12], [1, "#fff0b8", o.light ?? 0.42]); L.fillRect(-w, -h, w * 2, h + m); L.fillStyle = lin(L, 0, -h, 0, 0, [0, "#ffe9b0", 0.1], [0.6, "#ffffff", 0], [1, "#0f2b22", 0.32]); L.fillRect(-w, -h, w * 2, h + m);
  if (o.shadow !== 0) { c.save(); c.globalCompositeOperation = "multiply"; c.filter = `blur(${0.03 * s * K}px)`; blob(c, x - (o.shadow ?? 0.45) * s * 0.7, y + 0.03 * s, (o.shadow ?? 0.45) * s * 1.35, 0.1 * s, "#4a5a3c", 0.7); c.restore(); }
  c.drawImage(L.canvas, x - w, y - h, w * 2, h + m); mark(L.canvas, x - w, y - h, w * 2, h + m, near || y);
}

/* ---------- the land ---------- */
const wave = (x, s, a) => a.reduce((t, [amp, f], i) => t + amp * Math.sin(x * f + s * (i + 1.7)), 0);
function ridge(c, base, waves, s, top, bot, dabs, shade) { c.fillStyle = lin(c, 0, base - 90, 0, base + 90, [0, top], [1, bot]); const y = (x) => base + wave(x, s, waves); c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W; x += 6) c.lineTo(x, y(x)); c.lineTo(W, H); c.fill(); for (let i = 0; i < dabs; i++) { const x = rr(0, W), d = rr(0, 1) ** 1.4 * 90; dab(c, x, y(x) + d + 3, rr(8, 26), rr(3, 8), rr(-0.4, 0.4), jit(mix(top, shade, R()), 10), 0.55); } return y; }
function sky(c) {
  c.fillStyle = lin(c, 0, 0, 0, 470, [0, "#f5f1e6"], [0.14, "#f5f1e6"], [0.5, "#cfe2e0"], [0.78, "#f4e2b8"], [1, "#fbd692"]); c.fillRect(0, 0, W, 480);
  const g = c.createRadialGradient(1690, 380, 10, 1690, 380, 620); g.addColorStop(0, "rgba(255,240,190,.95)"); g.addColorStop(0.12, "rgba(255,224,140,.6)"); g.addColorStop(1, "rgba(255,220,150,0)"); c.fillStyle = g; c.fillRect(0, 0, W, 480); c.fillStyle = lin(c, 0, 0, 0, 210, [0, "#f5f1e6", 1], [0.4, "#f5f1e6", 0.85], [1, "#f5f1e6", 0]); c.fillRect(0, 0, W, 210); c.save(); c.filter = "blur(5px)"; blob(c, 1690, 366, 38, 38, "#fffbe6"); c.restore();
  for (const [cx, cy, w, puffs] of [[400, 232, 400, 8], [985, 178, 300, 6], [2120, 205, 380, 8], [1370, 270, 230, 5], [60, 318, 260, 5], [760, 318, 210, 5]]) {
    const tops = Array.from({ length: puffs }, (_, i) => { const u = ((i + 0.5) / puffs) * 2 - 1 + rr(-0.08, 0.08); return [cx + u * w * 0.44, cy - rr(4, 16) * (1 - u * u), w * rr(0.07, 0.12) * (1.15 - Math.abs(u) * 0.6)]; });
    for (let i = 0; i < puffs * 46; i++) { const [px, py, r] = pick(tops), a = rr(0, TAU), d = Math.sqrt(R()), x = px + Math.cos(a) * d * r * 1.5, y = Math.min(cy + 9, py + Math.sin(a) * d * r * 0.75), low = (y - py) / r; dab(c, x, y, rr(12, 38), rr(7, 16), rr(-0.35, 0.35), low > 0.12 ? mix("#dcd6cf", "#c4d3d6", R()) : mix("#fffdf6", x > px ? "#ffeccb" : "#f3efe6", R()), 0.36); }
  }
  for (const [x, y, r] of [[1120, 236, 13], [1162, 222, 10], [1190, 246, 9], [1075, 254, 8]]) for (const d of [-1, 1]) curve(c, [[x, y], [x + d * r * 0.6, y - r * 0.7], [x + d * r * 1.35, y - r * 0.15]], 2.2, "#5b6a66", 0.8);
}
function tree(c, x, y, r, hue) { line(c, [[x, y], [x + r * 0.05, y - r * 0.9]], r * 0.14, "#5c4630"); for (let i = 0; i < 210; i++) { const a = rr(0, TAU), d = Math.sqrt(R()), px = x + Math.cos(a) * d * r, py = y - r * 1.45 + Math.sin(a) * d * r * 0.78, l = (px - x) / r * 0.55 - (py - (y - r * 1.45)) / r * 0.75; dab(c, px, py, rr(0.1, 0.2) * r, rr(0.07, 0.13) * r, rr(0, 3), jit(mix(mix(hue, "#123a2b", 0.5), mix(hue, "#eadb78", 0.45), l * 0.6 + 0.42), 12), 0.92); } }
function palm(c, x, y, h, dates) { curve(c, [[x, y], [x + h * 0.05, y - h * 0.5], [x + h * 0.02, y - h]], h * 0.045, "#7a5f40"); curve(c, [[x + h * 0.012, y], [x + h * 0.062, y - h * 0.5], [x + h * 0.032, y - h]], h * 0.014, "#c39d66"); const tx = x + h * 0.02, ty = y - h; const fr = [-3.3, -2.75, -2.3, -1.95, -1.57, -1.2, -0.85, -0.4, 0.15, -3.0, -2.5, -0.62, -0.1]; fr.forEach((a0, i) => { const a = a0 + rr(-0.1, 0.1), l = h * rr(0.36, 0.47), ex = tx + Math.cos(a) * l, ey = ty + Math.sin(a) * l * 0.55 + Math.abs(Math.cos(a)) * h * 0.2, mx = tx + Math.cos(a) * l * 0.6, my = ty + Math.sin(a) * l * 0.7 - h * 0.09, sun = Math.cos(a) > -0.1; curve(c, [[tx, ty], [mx, my], [ex, ey]], h * 0.009, sun ? "#8aa650" : "#3f6b40"); for (let t = 0.1; t < 1; t += 0.035) { const u = 1 - t, px = u * u * tx + 2 * u * t * mx + t * t * ex, py = u * u * ty + 2 * u * t * my + t * t * ey, T = Math.atan2(2 * u * (my - ty) + 2 * t * (ey - my), 2 * u * (mx - tx) + 2 * t * (ex - mx)), q = h * 0.1 * Math.sin(Math.PI * Math.min(1, t * 0.8 + 0.18)) + h * 0.012; for (const side of [-1, 1]) { const g = T + side * 0.75, dx = Math.cos(g), dy = Math.sin(g) + 0.45, n = Math.hypot(dx, dy); line(c, [[px, py], [px + (dx / n) * q, py + (dy / n) * q]], h * 0.0085, jit(sun ? (side < 0 ? "#9dba55" : "#5f8e44") : side < 0 ? "#4f8048" : "#28583a", 14), 0.95); } } }); if (dates) for (let i = 0; i < 46; i++) blob(c, tx + pick([-1, 1]) * rr(0.03, 0.085) * h, ty + rr(0.03, 0.15) * h, h * 0.011, h * 0.015, jit("#a8541e", 24)); }

function farFields(c) {
  const blocks = [[-99, -27, ["#7da04a", "#5f8a3e"], "#a6b85c"], [-27, -17, ["#d9b544", "#c79a32"], "#ecd47a"], [-17, -8, ["#4f8a44", "#2f6b3a"], "#86ad55"], [-8, 1, ["#8a3a4d", "#4f7a3a"], "#7a9a4a"], [1, 9, ["#93b34c", "#6f9a40"], "#c8d27a"], [9, 18, ["#e0b94a", "#b98c2e"], "#f0dc8c"], [18, 99, ["#5c9448", "#33703c"], "#9dbb60"]];
  for (const [a, b, cs, soil] of blocks) { poly(c, [[gx(a, 14), gy(14)], [gx(b, 14), gy(14)], [gx(b, 3.1), gy(3.1)], [gx(a, 3.1), gy(3.1)]], mix(soil, "#a77b45", 0.25)); }
  for (let z = 14; z > 3.12; z *= 0.983) { const haze = Math.min(1, (z - 3) / 13); for (const [a, b, cs] of blocks) for (let X = Math.max(a, -6 * z - 1); X < Math.min(b, 6 * z + 1); X += 0.85) { const x = gx(X + rr(-0.07, 0.07), z), s = ppm(z); if (x < -20 || x > W + 20) continue; dab(c, x, gy(z) - s * 0.13, s * rr(0.3, 0.5), s * rr(0.2, 0.34), rr(-0.7, 0.7), mix(jit(cs[R() < 0.62 ? 0 : 1], 14), "#f1dfae", haze * 0.42), 0.95); } }
  for (const [X] of [[-27], [-17], [-8], [1], [9], [18]]) line(c, [[gx(X, 14), gy(14)], [gx(X, 3.1), gy(3.1)]], 5, "#c79c63", 0.7);
}
function road(c) { c.fillStyle = lin(c, 0, 676, 0, 762, [0, "#d9ab72"], [0.55, "#c98f58"], [1, "#a8703f"]); c.fillRect(0, 680, W, 90); for (let i = 0; i < 1500; i++) dab(c, rr(0, W), rr(680, 768), rr(14, 60), rr(2, 6), rr(-0.05, 0.05), jit(pick(["#d8a86c", "#c48a52", "#e6c08a", "#a86f42"]), 12), 0.6); for (const y of [706, 733]) for (let x = 0; x < W; x += 16) dab(c, x, y + rr(-2, 2), 26, 7, 0, jit("#9a6237", 10), 0.55); for (let i = 0; i < 760; i++) { const top = R() < 0.55, x = rr(0, W), y = top ? rr(672, 686) : rr(756, 772); dab(c, x, y, rr(8, 20), rr(2, 4), -Math.PI / 2 + rr(-0.5, 0.5), jit(pick(["#6f9a42", "#4a7f3a", "#a3b856"]), 14)); } }
function shed(c) { // the packing shed behind the road
  const x0 = 1640, x1 = 2230, yb = 676; blob(c, 1930, yb, 330, 12, "#3b4a2a", 0.4); poly(c, [[x0 + 20, 520], [x1 - 20, 520], [x1 - 20, yb], [x0 + 20, yb]], "#5b4532"); c.fillStyle = lin(c, x0, 0, x1, 0, [0, "#33281f", 0.9], [1, "#7a5a3a", 0.4]); c.fillRect(x0 + 20, 520, x1 - x0 - 40, yb - 520);
  for (let i = 0; i < 26; i++) { const x = x0 + 60 + (i % 13) * 40, y = yb - 30 - Math.floor(i / 13) * 34; c.fillStyle = pick(["#c8792f", "#2f6b46", "#b84a34", "#d6a23c"]); c.fillRect(x, y, 36, 28); for (let k = 0; k < 5; k++) blob(c, x + 5 + k * 6.5, y - 1, 5, 5, pick(["#d9a02c", "#8a2145", "#4f8a3a", "#d3473f"])); }
  for (let x = x0 + 14; x <= x1 - 10; x += 139) { poly(c, [[x, 505], [x + 13, 505], [x + 13, yb + 3], [x, yb + 3]], "#8a6844"); poly(c, [[x + 9, 505], [x + 13, 505], [x + 13, yb + 3], [x + 9, yb + 3]], "#d9b483"); }
  poly(c, [[x0 - 34, 528], [x0 + 70, 428], [x1 - 70, 428], [x1 + 34, 528]], lin(c, x0, 0, x1, 0, [0, "#9c4229"], [0.6, "#c9603a"], [1, "#e58a52"])); for (let i = 0; i <= 44; i++) { const t = i / 44; line(c, [[x0 + 70 + t * (x1 - x0 - 140), 430], [x0 - 34 + t * (x1 - x0 + 68), 526]], 2.2, "#7c3220", 0.5); } line(c, [[x0 - 34, 528], [x1 + 34, 528]], 6, "#7c3220"); line(c, [[x0 + 68, 429], [x1 - 68, 429]], 6, "#f0a870");
}

/* ---------- machines ---------- */
function wheel(c, r) { blob(c, 0, 0, r, r, "#24241f"); for (let i = 0; i < 20; i++) { const a = (i / 20) * TAU; line(c, [[Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.8], [Math.cos(a + 0.12) * r * 1.03, Math.sin(a + 0.12) * r * 1.03]], r * 0.09, "#3b3a32"); } blob(c, 0, 0, r * 0.66, r * 0.66, "#171713"); blob(c, 0, 0, r * 0.58, r * 0.58, "#e9c66a"); blob(c, 0, 0, r * 0.47, r * 0.47, "#c99a3c"); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; blob(c, Math.cos(a) * r * 0.31, Math.sin(a) * r * 0.31, r * 0.085, r * 0.085, "#5a4218"); } blob(c, 0, 0, r * 0.15, r * 0.15, "#f7e2a0"); }
function tractor(c, body = "#c93a28", low = "#8f2a1e") { // rear axle at x=0, facing right; wheels are separate
  line(c, [[-0.9, -0.62], [-0.2, -0.7]], 0.1, "#2c2b26"); poly(c, [[-0.1, -0.55], [2.15, -0.5], [2.15, -0.8], [-0.1, -1.0]], "#2e2d28"); c.fillStyle = body; c.beginPath(); c.moveTo(0.85, -0.82); c.lineTo(0.85, -1.58); c.quadraticCurveTo(1.9, -1.6, 2.42, -1.42); c.quadraticCurveTo(2.56, -1.1, 2.5, -0.78); c.closePath(); c.fill(); poly(c, [[0.95, -1.4], [2.35, -1.3], [2.35, -1.2], [0.95, -1.28]], "#f4e6c4"); for (let i = 0; i < 5; i++) line(c, [[1.35 + i * 0.13, -1.12], [1.35 + i * 0.13, -0.92]], 0.045, "#6d1d15"); poly(c, [[2.42, -1.4], [2.56, -1.3], [2.56, -0.78], [2.42, -0.78]], "#2b2a25"); blob(c, 2.5, -1.18, 0.07, 0.1, "#fff3c0");
  line(c, [[1.45, -1.55], [1.45, -2.25]], 0.075, "#3a3833"); poly(c, [[0.25, -0.75], [0.85, -0.75], [0.85, -1.3], [0.3, -1.2]], low); line(c, [[0.85, -1.5], [0.62, -1.68]], 0.05, "#2b2a25"); blob(c, 0.6, -1.7, 0.04, 0.17, "#1d1c19", 1, 0.5);
  for (const x of [-0.45, 0.78]) line(c, [[x, -1.25], [x, -2.5]], 0.05, "#2b2a25"); c.fillStyle = body; c.beginPath(); c.moveTo(-0.72, -2.46); c.quadraticCurveTo(0.15, -2.72, 1.05, -2.46); c.lineTo(1.05, -2.4); c.lineTo(-0.72, -2.4); c.fill();
  c.strokeStyle = body; c.lineWidth = 0.17; c.lineCap = "butt"; c.beginPath(); c.arc(0, -0.82, 0.96, Math.PI * 1.12, Math.PI * 1.86); c.stroke(); c.lineCap = "round";
}
function trailer(c) { // axle at x=0
  line(c, [[1.35, -0.62], [2.5, -0.62]], 0.09, "#2c2b26"); for (let i = 0; i < 26; i++) { const x = -1.25 + (i % 9) * 0.31 + Math.floor(i / 9) * 0.14, y = -1.3 - Math.floor(i / 9) * 0.2; if (x < 1.3 - Math.floor(i / 9) * 0.1) i % 4 === 3 ? pine(c, x, y + 0.14, 0.5, rr(-0.5, 0.5)) : melon(c, x, y, 0.2, rr(-0.4, 0.4)); } poly(c, [[-1.5, -1.35], [1.5, -1.35], [1.42, -0.62], [-1.42, -0.62]], "#2a5c42"); for (const y of [-1.16, -0.96, -0.78]) line(c, [[-1.46, y], [1.46, y]], 0.025, "#153a28"); for (const x of [-1.42, -0.7, 0, 0.7, 1.42]) line(c, [[x, -1.35], [x * 0.97, -0.64]], 0.06, "#e3bd62"); line(c, [[-1.5, -1.35], [1.5, -1.35]], 0.06, "#e3bd62");
}
const JUICE = ["#e8604f", "#7d9a35", "#e0a51f", "#8c1737", "#efe2c4", "#3f6f2b"];
function bottle(c, x, y, h, k, cap) { c.fillStyle = css(mix(k, "#ffffff", 0.05)); c.beginPath(); c.moveTo(x - h * 0.3, y); c.lineTo(x - h * 0.3, y - h * 0.45); c.quadraticCurveTo(x - h * 0.3, y - h * 0.72, x - h * 0.12, y - h * 0.76); c.lineTo(x + h * 0.12, y - h * 0.76); c.quadraticCurveTo(x + h * 0.3, y - h * 0.72, x + h * 0.3, y - h * 0.45); c.lineTo(x + h * 0.3, y); c.fill(); c.fillStyle = cap; c.fillRect(x - h * 0.14, y - h * 0.98, h * 0.28, h * 0.22); c.fillStyle = "#f7efda"; c.beginPath(); c.arc(x, y - h * 0.36, h * 0.19, Math.PI, 0); c.lineTo(x + h * 0.19, y - h * 0.08); c.lineTo(x - h * 0.19, y - h * 0.08); c.fill(); blob(c, x, y - h * 0.33, h * 0.09, h * 0.05, "#1f4b36"); c.fillStyle = "rgba(255,255,255,.55)"; c.fillRect(x + h * 0.21, y - h * 0.55, h * 0.045, h * 0.42); }
const BELT = { x0: 0.1, y0: -0.78, x1: 3.35, y1: -2.0 };
function station(c, fruitless) { // the press: belt, hopper, press, tank, filling line
  const steel = (x, w) => lin(c, x, 0, x + w, 0, [0, "#6f7f80"], [0.25, "#dfe6e2"], [0.45, "#a9b7b6"], [0.8, "#f6f4ea"], [1, "#93a3a2"]);
  const { x0, y0, x1, y1 } = BELT; for (const t of [0.08, 0.5, 0.9]) { const x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t; line(c, [[x, y], [x - 0.12, 0]], 0.07, "#2a5c42"); line(c, [[x, y], [x + 0.14, 0]], 0.07, "#2a5c42"); } line(c, [[x0, y0 + 0.12], [x1, y1 + 0.12]], 0.17, "#23382e"); line(c, [[x0, y0 + 0.03], [x1, y1 + 0.03]], 0.07, "#4b4f49"); line(c, [[x0, y0 + 0.2], [x1, y1 + 0.2]], 0.06, "#e3bd62"); blob(c, x0, y0 + 0.11, 0.14, 0.14, "#c99a3c"); blob(c, x1, y1 + 0.11, 0.14, 0.14, "#c99a3c");
  // hopper and press
  poly(c, [[3.2, -2.1], [4.55, -2.1], [4.2, -1.5], [3.55, -1.5]], steel(3.2, 1.35)); line(c, [[3.18, -2.1], [4.57, -2.1]], 0.07, "#f6f4ea"); c.fillStyle = steel(3.35, 1.1); c.fillRect(3.35, -1.52, 1.1, 1.18); c.fillStyle = "#2a5c42"; c.fillRect(3.27, -0.42, 1.28, 0.3); for (const x of [3.35, 4.45]) line(c, [[x, -0.15], [x, 0]], 0.1, "#1d3a2b"); blob(c, 3.9, -0.95, 0.3, 0.3, "#2b2a25"); blob(c, 3.9, -0.95, 0.25, 0.25, "#d8473f"); blob(c, 3.98, -1.03, 0.09, 0.07, "#ffb9a4", 0.8); c.fillStyle = "#e3bd62"; c.fillRect(3.5, -1.42, 0.8, 0.07);
  // tank with a glass front
  line(c, [[4.45, -1.2], [4.78, -1.2], [4.78, -2.0], [5.1, -2.0]], 0.11, "#c4cfcc"); c.fillStyle = steel(4.98, 1.15); c.beginPath(); c.moveTo(4.98, -1.95); c.quadraticCurveTo(5.55, -2.45, 6.13, -1.95); c.lineTo(6.13, -0.62); c.quadraticCurveTo(5.55, -0.4, 4.98, -0.62); c.fill(); for (const x of [5.1, 6.0]) line(c, [[x, -0.6], [x, 0]], 0.09, "#7c8c8b"); c.fillStyle = "#24332c"; c.fillRect(5.3, -1.85, 0.5, 1.12); c.fillStyle = lin(c, 0, -1.75, 0, -0.75, [0, "#f0925a"], [0.3, "#e2553f"], [1, "#a3203a"]); c.fillRect(5.34, -1.66, 0.42, 0.9); c.fillStyle = "rgba(255,255,255,.5)"; c.fillRect(5.64, -1.78, 0.05, 0.98); line(c, [[4.98, -1.95], [6.13, -1.95]], 0.05, "#e3bd62");
  // filling line
  line(c, [[6.13, -1.1], [6.45, -1.1], [6.45, -1.62], [7.6, -1.62]], 0.1, "#c4cfcc"); for (let i = 0; i < 4; i++) { const x = 6.62 + i * 0.3; line(c, [[x, -1.62], [x, -1.42]], 0.07, "#8b9a99"); } for (const x of [6.4, 7.95]) line(c, [[x, -0.8], [x, 0]], 0.08, "#2a5c42"); c.fillStyle = "#23382e"; c.fillRect(6.2, -0.84, 2.0, 0.16); c.fillStyle = "#e3bd62"; c.fillRect(6.2, -0.7, 2.0, 0.05); JUICE.forEach((k, i) => bottle(c, 6.4 + i * 0.31, -0.84, 0.5, k, ["#c9312b", "#2a7a45", "#e6b91e", "#b01f2b", "#6b3a26", "#2a7a45"][i]));
}
function crate(c, w, h, fill) { fill(); for (let i = 0; i < 3; i++) { c.fillStyle = css(jit("#c28c4e", 10)); c.fillRect(-w / 2, -h + (i * h) / 3, w, h / 3 - 0.025); } for (const x of [-w / 2, w / 2 - 0.07]) { c.fillStyle = "#8e6233"; c.fillRect(x, -h - 0.02, 0.07, h + 0.02); } }

/* ---------- putting it together ---------- */
function back(c) {
  sky(c);
  ridge(c, 372, [[26, 0.0042], [13, 0.011], [6, 0.027]], 1.3, "#a9c4c2", "#d5dcc8", 500, "#c7d6cd");
  ridge(c, 412, [[24, 0.0051], [11, 0.013], [5, 0.031]], 4.1, "#7fa995", "#bccba0", 900, "#a4c09c");
  const h = ridge(c, 452, [[14, 0.0047], [8, 0.012]], 2.2, "#6c9a63", "#a9bd72", 1400, "#8fb062");
  for (let i = 0; i < 60; i++) { const x = rr(-20, W + 20); tree(c, x, h(x) + rr(14, 26), rr(13, 24), pick(["#4f8a4a", "#6b9a48", "#3d7750", "#87a548"])); }
  farFields(c);
  for (const [x, y, r, k] of [[70, 610, 74, "#4a8a42"], [200, 582, 56, "#7a9d3e"], [330, 566, 44, "#3f7d4a"], [2330, 610, 80, "#4f8f45"], [1540, 548, 40, "#5f9442"], [1475, 540, 30, "#3f7d4a"]]) { blob(c, x - r * 0.4, y, r * 1.2, r * 0.13, "#2c4a2a", 0.4); tree(c, x, y, r, k); }
  for (const [x, y, s, d] of [[470, 620, 236, 1], [565, 594, 180, 1], [880, 566, 128, 0], [945, 572, 146, 1], [1330, 570, 138, 0], [2290, 650, 270, 1]]) palm(c, x, y, s, d);
  c.save(); c.translate(gx(-9.6, 4.9), gy(4.9)); c.scale(36, 36); tractor(c, "#2f6f96", "#1f4d6a"); for (const [x, r] of [[0, 0.82], [2.1, 0.5]]) { c.save(); c.translate(x, -r); wheel(c, r); c.restore(); } c.restore();
  shed(c); road(c);
}
function front(c) { // the people are not painted: src/components/farm/people.ts adds them
  const soil = (a, b, k) => poly(c, [[gx(a, 2.5), gy(2.5)], [gx(b, 2.5), gy(2.5)], [gx(b, 0.95), gy(0.95)], [gx(a, 0.95), gy(0.95)]], k);
  c.save(); const m = canvas(); m.beginPath(); m.moveTo(0, H); m.lineTo(0, 768); for (let x = 0; x <= W; x += 14) m.lineTo(x, 764 + wave(x, 3, [[4, 0.02], [3, 0.07]])); m.lineTo(W + 9, 768); m.lineTo(W + 9, H); m.closePath(); m.clip(); const keep = c; c = m;
  soil(-20, -3.4, "#7d4f30"); soil(-3.4, 3.1, "#94603a"); soil(3.1, 20, "#8a7a3e"); for (let i = 0; i < 5200; i++) { const z = rr(0.96, 2.46), x = rr(0, W); dab(c, x, gy(z), rr(8, 34) / z, rr(2, 7) / z, rr(-0.2, 0.2), jit(x > gx(3.1, z) ? pick(["#7f9a45", "#9a8a4a", "#6b8a3c"]) : pick(["#8a5836", "#a56d42", "#6d4128", "#b98252"]), 12), 0.6); }
  for (const X of [-3.4, 3.1]) for (let z = 2.46; z > 0.96; z *= 0.985) dab(c, gx(X, z), gy(z), 90 / z, 16 / z, 0, jit("#c99663", 12), 0.6);
  keep.drawImage(m.canvas, 0, 0, W, H); c = keep; c.restore();
  for (let i = 0; i < 5200; i++) { const z = rr(1.3, 2.46), x = rr(gx(3.2, z), W + 20), lit = Math.sin(x * 0.011 + z * 5) * 0.5 + 0.5; dab(c, x, gy(z), rr(7, 17) / z, rr(2, 4) / z, -Math.PI / 2 + rr(-0.6, 0.6), jit(mix(mix("#5d8a3c", "#8fae4c", lit), "#d9c877", R() * 0.4), 12), 0.85); }
  const items = []; const put = (y, fn) => items.push([y, fn]);
  const folk = [[-5.1, 1.86], [-4.4, 1.84], [-5.05, 1.3], [1.42, 1.9], [1.7, 1.78]], clear = (x, y) => folk.some(([X, z]) => Math.abs(gx(X, z) - x) < 60 / z && y > gy(z) - 14 && y - gy(z) < 60 / z);
  for (let z = 2.44; z > 1.0; z -= 0.082) { const s = ppm(z), y = gy(z);
    for (let X = -14; X < -3.7; X += 0.72) { const x = gx(X + rr(-0.05, 0.05), z), gin = X < -9.2 || (X > -7.05 && X < -6.2); if (x < -60 || clear(x, y)) continue; put(y, () => stand(c, x, y, s * (gin ? 0.92 : 1.12), gin ? gingerPlant : beetPlant, { w: 0.8, h: 1.4, lw: 0.5, shadow: 0.3, dark: 0.35, light: 0.25 })); }
    for (let X = -3.0; X < 2.9; X += 0.98) { const x = gx(X + rr(-0.12, 0.12), z); if (clear(x, y)) continue; const f = R() < 0.52; put(y, () => stand(c, x, y + rr(-5, 5) / z, s * rr(0.84, 1.04), (q) => pinePlant(q, f), { w: 1, h: 1.4, lw: 0.6, shadow: 0.4, dark: 0.38, light: 0.3 })); }
    if (z < 1.5) for (let X = 3.5; X < 7.5; X += 1.05) { const x = gx(X + rr(-0.15, 0.15), z); if (x > W + 60) continue; put(y, () => stand(c, x, y, s, (q) => melonPatch(q, pick([1, 1, 2])), { w: 1, h: 0.8, lw: 0.6, shadow: 0.35, dark: 0.25, light: 0.2 })); }
  }
  const P = (X, z, fn, o) => put(gy(z) + 2, () => stand(c, gx(X, z), gy(z), ppm(z) * 1.12, fn, { lw: 0.5, light: 0.2, dark: 0.26, ...o }));
  P(-4.25, 1.84, (q) => crate(q, 0.75, 0.36, () => { for (let i = 0; i < 9; i++) beet(q, -0.3 + (i % 5) * 0.15, -0.36 - Math.floor(i / 5) * 0.08, 0.085, i % 2); }), { w: 0.8, h: 1.1, shadow: 0.35 });
  P(1.72, 1.78, (q) => crate(q, 0.72, 0.36, () => { for (let i = 0; i < 6; i++) pine(q, -0.27 + (i % 4) * 0.18, -0.24 - Math.floor(i / 4) * 0.08, 0.36, rr(-0.35, 0.35)); }), { w: 0.8, h: 1.2, shadow: 0.35 });
  // the press and its crew
  const sz = 1.94, sx = 1530, sy = gy(sz), sc = 97; const at = (m, up = 0) => [sx + m * sc, sy - up * sc];
  put(sy - 14, () => stand(c, 1612, sy - 11, sc, (q) => crate(q, 0.8, 0.5, () => { for (let i = 0; i < 6; i++) pine(q, -0.28 + (i % 4) * 0.19, -0.36 - Math.floor(i / 4) * 0.09, 0.36, rr(-0.35, 0.35)); }), { w: 0.8, h: 1.3, shadow: 0.3 }));
  put(sy, () => { c.save(); c.globalCompositeOperation = "multiply"; c.filter = "blur(7px)"; blob(c, ...at(3.7, -0.02), 4.4 * sc, 0.17 * sc, "#4a5a3c", 0.75); c.restore(); const t = canvas(); t.translate(sx, sy); t.scale(sc, sc); station(t); c.drawImage(t.canvas, 0, 0, W, H); mark(t.canvas, 0, 0, W, H, sy); });
  put(sy + 14, () => stand(c, 1548, sy + 19, sc, (q) => crate(q, 0.86, 0.38, () => { for (let i = 0; i < 7; i++) i % 2 ? pine(q, -0.3 + i * 0.1, -0.26, 0.36, rr(-0.3, 0.3)) : melon(q, -0.3 + i * 0.1, -0.4, 0.13); }), { w: 0.8, h: 1.1, shadow: 0.3 }));
  put(sy + 16, () => stand(c, ...at(2.35, -0.14), sc, (q) => crate(q, 0.8, 0.38, () => { for (let i = 0; i < 9; i++) beet(q, -0.32 + (i % 5) * 0.16, -0.38 - Math.floor(i / 5) * 0.09, 0.09, i % 2); }), { w: 0.8, h: 1.1, shadow: 0.3 }));
  put(sy + 17, () => stand(c, ...at(4.9, -0.15), sc, (q) => crate(q, 0.9, 0.4, () => JUICE.forEach((k, i) => bottle(q, -0.34 + i * 0.135, -0.12, 0.46, k, ["#c9312b", "#2a7a45", "#e6b91e", "#b01f2b", "#6b3a26", "#2a7a45"][i]))), { w: 0.8, h: 1.1, shadow: 0.3 }));
  items.sort((a, b) => a[0] - b[0]).forEach(([, f]) => f());
  // foreground leaves, going down into the brand green of the next band
  const lead = canvas(); { const under = c; c = lead; 
  for (let i = 0; i < 250; i++) { const x = rr(-40, W + 40), t = i / 250, y = 1150 + t * 90, a = -Math.PI / 2 + rr(-0.95, 0.95), l = rr(70, 175) * (1.05 - t * 0.45), k = mix(mix("#3c7a48", "#79a24a", R() * 0.6), "#193e2d", 0.35 + t * 0.65); blade(c, x, y, x + Math.cos(a) * l * 0.4 + rr(-20, 20), y + Math.sin(a) * l * 0.6, x + Math.cos(a) * l, y + Math.sin(a) * l, rr(11, 24), k); }
  for (const [x, y, r, o] of [[165, 1128, 58, -0.15], [298, 1150, 44, 0.2], [2210, 1126, 62, 0.12], [2070, 1156, 42, -0.2]]) melon(c, x, y, r, o); wedge(c, 395, 1118, 50, -0.2); pine(c, 1205, 1165, 118, -0.1); pine(c, 1282, 1172, 100, 0.16); beet(c, 720, 1140, 30); beet(c, 785, 1150, 26); beet(c, 1650, 1142, 29);
  for (let i = 0; i < 170; i++) { const x = rr(-40, W + 40), a = -Math.PI / 2 + rr(-1.1, 1.1), l = rr(40, 105); blade(c, x, 1225, x + Math.cos(a) * l * 0.4, 1225 + Math.sin(a) * l * 0.6, x + Math.cos(a) * l, 1225 + Math.sin(a) * l, rr(9, 18), mix("#2c6040", "#193e2d", rr(0.35, 1))); }
  c = under; } c.drawImage(lead.canvas, 0, 0, W, H); mark(lead.canvas, 0, 0, W, H, 1200);
  c.fillStyle = lin(c, 0, 1120, 0, 1198, [0, "#193e2d", 0], [1, "#193e2d", 1]); c.fillRect(0, 1120, W, 80);
}

/** Repaints a picture with brush strokes: broad ones first, then finer ones wherever detail was lost. */
function paint(src, passes) {
  const w = src.canvas.width, h = src.canvas.height, S = src.getImageData(0, 0, w, h).data, out = canvas(w, h, 1); out.drawImage(src.canvas, 0, 0);
  const lum = new Float32Array(w * h); for (let i = 0; i < w * h; i++) lum[i] = S[i * 4] * 0.3 + S[i * 4 + 1] * 0.59 + S[i * 4 + 2] * 0.11;
  for (const { r, len, limit, a } of passes) {
    const D = out.getImageData(0, 0, w, h).data, todo = [];
    for (let y = r; y < h; y += r) for (let x = r; x < w; x += r) { const px = Math.min(w - 2, Math.max(1, Math.round(x + rr(-r, r) * 0.6))), py = Math.min(h - 2, Math.max(1, Math.round(y + rr(-r, r) * 0.6))), i = py * w + px; const e = Math.abs(S[i * 4] - D[i * 4]) + Math.abs(S[i * 4 + 1] - D[i * 4 + 1]) + Math.abs(S[i * 4 + 2] - D[i * 4 + 2]); let edge = 0; const q = Math.max(1, Math.round(r * 0.7)); const g = (dx, dy) => lum[Math.min(h - 1, Math.max(0, py + dy)) * w + Math.min(w - 1, Math.max(0, px + dx))]; const gxx = g(q, 0) - g(-q, 0), gyy = g(0, q) - g(0, -q); edge = Math.hypot(gxx, gyy); if (limit.max && edge > limit.max) continue; if (limit.err && e < limit.err) continue; todo.push([px, py, edge > 9 ? Math.atan2(gyy, gxx) + Math.PI / 2 : Math.sin(px * 0.004) * 0.5 + Math.cos(py * 0.011) * 0.35, i, edge]); }
    for (let k = todo.length - 1; k > 0; k--) { const j = Math.floor(R() * (k + 1)); [todo[k], todo[j]] = [todo[j], todo[k]]; }
    for (const [x, y, ang, i, edge] of todo) { const d = rr(-7, 7); dab(out, x, y, len * rr(0.6, 1.2) * (edge > 45 ? 0.6 : 1), r * rr(0.8, 1.35), ang + rr(-0.14, 0.14), [S[i * 4] + d, S[i * 4 + 1] + d, S[i * 4 + 2] + d * 0.7], a); }
  }
  return out;
}
const soft = [{ r: 9, len: 30, limit: { max: 26 }, a: 0.75 }, { r: 5, len: 15, limit: { max: 60 }, a: 0.6 }, { r: 3, len: 8, limit: { max: 120 }, a: 0.5 }, { r: 2, len: 4, limit: { err: 34 }, a: 0.7 }];
function masked(painted, alpha) { const o = canvas(painted.canvas.width, painted.canvas.height, 1); o.drawImage(painted.canvas, 0, 0); o.globalCompositeOperation = "destination-in"; o.drawImage(alpha.canvas, 0, 0); return o; }

window.build = () => {
  const out = {}; const B = canvas(); back(B); const F = canvas(); DEPTH = canvas(W, H, 0.5); DEPTH.fillStyle = '#000'; DEPTH.fillRect(0, 0, W, H); front(F); out.depth = DEPTH.canvas; DEPTH = null; const all = canvas(); all.drawImage(B.canvas, 0, 0, W, H); all.drawImage(F.canvas, 0, 0, W, H);
  const glow = (q) => { q.save(); q.globalCompositeOperation = "source-atop"; let g = q.createRadialGradient(1690, 400, 40, 1690, 400, 1500); g.addColorStop(0, "rgba(255,214,120,.26)"); g.addColorStop(0.5, "rgba(255,214,130,.09)"); g.addColorStop(1, "rgba(255,214,130,0)"); q.fillStyle = g; q.fillRect(0, 0, W, H); const v = canvas(); v.fillStyle = lin(v, 1500, 0, 0, 0, [0, "#143c3c", 0], [1, "#143c3c", 0.16]); v.fillRect(0, 0, W, H); v.globalCompositeOperation = "destination-in"; v.fillStyle = lin(v, 0, 420, 0, 700, [0, "#000000", 0], [1, "#000000", 1]); v.fillRect(0, 0, W, H); q.drawImage(v.canvas, 0, 0, W, H); q.restore(); }; glow(B); glow(F); glow(all);
  out.back = paint(B, soft).canvas; out.front = masked(paint(all, soft), F).canvas;
  // moving parts are drawn larger than shown, so they stay crisp
  const sprite = (w, h, ox, oy, s, fn, lw) => { const t = canvas(w, h, 2); stand(t, ox, oy, s, fn, { w: w / s, h: oy / s, lw: lw ?? 2.2, shadow: 0, dark: 0.3, light: 0.3 }); const bg = canvas(w, h, 2); bg.fillStyle = "#b98a55"; bg.fillRect(0, 0, w, h); bg.drawImage(t.canvas, 0, 0, w, h); return masked(paint(bg, [{ r: 5, len: 14, limit: { max: 40 }, a: 0.55 }, { r: 3, len: 7, limit: { max: 110 }, a: 0.45 }]), t).canvas; };
  const s = 88; out.tractor = sprite(320, 260, 95, 250, s, (q) => tractor(q)); out.trailer = sprite(370, 220, 140, 210, s, trailer);
  for (const [n, r] of [["wheel", 0.82]]) { const t = canvas(160, 160, 2); t.translate(80, 80); t.scale(88, 88); wheel(t, r); const bg = canvas(160, 160, 2); bg.fillStyle = "#55452f"; bg.fillRect(0, 0, 160, 160); bg.drawImage(t.canvas, 0, 0, 160, 160); out[n] = masked(paint(bg, [{ r: 4, len: 9, limit: { max: 70 }, a: 0.5 }]), t).canvas; }
  return Object.keys(out).map((k) => { window["_" + k] = out[k]; return [k, out[k].width, out[k].height]; });
};
