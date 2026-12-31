// The people of the farm scene, in 3D. Everything is placed in the painting's own units (2400 x 1200, y downwards);
// a person is built in metres and scaled to the spot they stand on. public/farm/depth.webp holds, for every pixel of the
// painted crops and machines, how near they are, so people walk behind what is in front of them.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

type V3 = [number, number, number];
export type View = { x: number; y: number; w: number; h: number; pxW: number; pxH: number };
export type Farm = { frame: (seconds: number, tractorX: number) => void; view: (v: View) => void; dispose: () => void };

const { PI, sin, cos, max, min, abs, floor, sqrt, atan2 } = Math, TAU = PI * 2;
const v3 = (a: V3 | number[]) => new THREE.Vector3(a[0], a[1], a[2]);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const step = (a: number, b: number, v: number) => { const t = max(0, min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const mod = (a: number, n: number) => ((a % n) + n) % n;

/* ---------- the skeleton: must match scripts/build-people.mjs ---------- */
const D: V3 = [0.64, -0.768, 0], N: V3 = [-0.768, -0.64, 0], UP = 0.27, FORE = 0.245;
const flip = (a: V3): V3 => [-a[0], a[1], a[2]];
const SHOULDER: V3 = [0.165, 1.385, -0.01], ELBOW: V3 = [0.3378, 1.1776, -0.01], WRIST: V3 = [0.4946, 0.9895, -0.01], HIP: V3 = [0.085, 0.9, 0], KNEE: V3 = [0.095, 0.49, 0.01], ANKLE: V3 = [0.095, 0.08, -0.01];
const JOINT: V3[] = [[0, 0.93, 0], [0, 1.05, 0], [0, 1.24, 0], [0, 1.44, -0.01], [0, 1.53, 0], SHOULDER, ELBOW, WRIST, flip(SHOULDER), flip(ELBOW), flip(WRIST), HIP, KNEE, ANKLE, flip(HIP), flip(KNEE), flip(ANKLE)];
const basis = (() => { const m = new THREE.Matrix4(), y = new THREE.Vector3(), z = new THREE.Vector3(); return (dir: THREE.Vector3, hint: THREE.Vector3) => { y.copy(hint).addScaledVector(dir, -hint.dot(dir)).normalize(); z.crossVectors(dir, y); return new THREE.Quaternion().setFromRotationMatrix(m.makeBasis(dir, y, z)); }; })();
const restOf = (dir: V3, hint: V3) => basis(v3(dir).normalize(), v3(hint)).invert();
const diff = (a: V3, b: V3): V3 => [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
const REST = [1, -1].map((s) => { const m = (a: V3): V3 => [a[0] * s, a[1], a[2]]; return { arm: restOf(m(D), [0, 0, -1]), hand: restOf(m(D), m(N)), thigh: restOf(m(diff(HIP, KNEE)), [0, 0, 1]), shin: restOf(m(diff(KNEE, ANKLE)), [0, 0, 1]) }; });

type Foot = { at: V3; yaw?: number; pitch?: number };
type Pose = {
  hips?: V3; yaw?: number; lean?: number; side?: number; twist?: number; head?: [number, number];
  hands: [V3, V3]; elbows?: [V3, V3]; /** the way each palm faces, and the way the fingers point */ grip?: [[V3, V3], [V3, V3]]; gripAmount?: number; feet: [Foot, Foot];
};
const STAND: [Foot, Foot] = [{ at: [0.11, 0, 0.02], yaw: 0.2 }, { at: [-0.11, 0, -0.02], yaw: -0.2 }];
const HOLD: Pose["grip"] = [[[-1, -0.15, 0], [-0.1, -0.35, 1]], [[1, -0.15, 0], [0.1, -0.35, 1]]];

/** eased track through keys [time, ...values] that repeats every `period` seconds and never overshoots */
function track(keys: number[][], period: number) {
  const n = keys.length, k = (i: number) => { const q = floor(i / n), r = keys[mod(i, n)]; return [r[0] + q * period, ...r.slice(1)]; };
  const slope = (i: number, c: number) => { const a = k(i - 1), b = k(i), d = k(i + 1), s0 = (b[c] - a[c]) / (b[0] - a[0]), s1 = (d[c] - b[c]) / (d[0] - b[0]); return s0 * s1 <= 0 ? 0 : (2 * s0 * s1) / (s0 + s1); };
  return (time: number) => {
    const t = mod(time - keys[0][0], period) + keys[0][0]; let i = 0; while (i < n - 1 && keys[i + 1][0] <= t) i++;
    const a = k(i), b = k(i + 1), h = b[0] - a[0], u = (t - a[0]) / h, u2 = u * u, u3 = u2 * u;
    return a.slice(1).map((v, j) => (2 * u3 - 3 * u2 + 1) * v + (u3 - 2 * u2 + u) * h * slope(i, j + 1) + (-2 * u3 + 3 * u2) * b[j + 1] + (u3 - u2) * h * slope(i + 1, j + 1));
  };
}

/* ---------- materials ---------- */
const VIEW = { value: new THREE.Vector4(0, 1200, 1, 1) }, MASK: { value: THREE.Texture | null } = { value: null };
type Depth = { base: { value: number }; hole: { value: THREE.Vector4 } };
const HIDE = /* glsl */ `
  uniform sampler2D uMask; uniform vec4 uView; uniform float uBase; uniform vec4 uHole;
  float inFront(ivec2 p) { return step(uBase + 3.0, texelFetch(uMask, clamp(p, ivec2(0), textureSize(uMask, 0) - 1), 0).r * 500.0 + 700.0); }
  float shown() {
    vec2 at = vec2(uView.x + gl_FragCoord.x * uView.z, uView.y - gl_FragCoord.y * uView.w), q = at * 0.5 - 0.5, f = fract(q); ivec2 i = ivec2(floor(q));
    float cover = mix(mix(inFront(i), inFront(i + ivec2(1, 0)), f.x), mix(inFront(i + ivec2(0, 1)), inFront(i + ivec2(1, 1)), f.x), f.y);
    return (1.0 - cover) * smoothstep(-1.0, 1.0, distance(at, uHole.xy) - uHole.z) * (1.0 - smoothstep(uHole.w - 14.0, uHole.w, at.y));
  }
  float hash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  float brush(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); vec2 e = vec2(0.0, 1.0); return mix(mix(mix(hash(i), hash(i + e.yxx), f.x), mix(hash(i + e.xyx), hash(i + e.yyx), f.x), f.y), mix(mix(hash(i + e.xxy), hash(i + e.yxy), f.x), mix(hash(i + e.xyy), hash(i + e.yyy), f.x), f.y), f.z); }`;
type Look = { under?: number; color?: string; map?: THREE.Texture; print?: THREE.Texture; tiles?: [number, number]; rough?: number; tinted?: boolean; double?: boolean; metal?: number };
function material(d: Depth, o: Look) {
  const m = new THREE.MeshStandardMaterial({ color: o.color ?? "#ffffff", map: o.map ?? null, roughness: o.rough ?? 0.82, metalness: o.metal ?? 0, vertexColors: o.tinted ?? false, transparent: true, side: o.double ? THREE.DoubleSide : THREE.FrontSide });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uMask: MASK, uView: VIEW, uBase: d.base, uHole: d.hole, uPrint: { value: o.print ?? null }, uTiles: { value: new THREE.Vector2(...(o.tiles ?? [1, 1])) } });
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vRest;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvRest = position;")
      .replace("#include <project_vertex>", `#include <project_vertex>${o.under ? `\ngl_Position.z += ${(o.under * 0.0011).toFixed(4)};` : ""}`); // clothes worn under others stay under them when the body bends
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vRest; uniform sampler2D uPrint; uniform vec2 uTiles;\n${HIDE}`)
      .replace("#include <map_fragment>", `#include <map_fragment>\n float vis = shown(); if (vis < 0.02) discard; diffuseColor.a *= vis; diffuseColor.rgb *= 0.9 + 0.2 * brush(vRest * vec3(70.0, 26.0, 70.0) + vRest.yzx * 30.0);` + (o.print ? `
        vec2 cloth = vec2(atan(vRest.x, vRest.z) / 6.28318 * uTiles.x, vRest.y * uTiles.y), gx = dFdx(cloth), gy = dFdy(cloth);
        if (abs(gx.x) > uTiles.x * 0.5) gx.x -= sign(gx.x) * uTiles.x; if (abs(gy.x) > uTiles.x * 0.5) gy.x -= sign(gy.x) * uTiles.x;
        diffuseColor.rgb *= textureGrad(uPrint, cloth, gx, gy).rgb;` : ""));
  };
  m.customProgramCacheKey = () => `farm${o.print ? 1 : 0}${o.under ?? 0}`;
  return m;
}

function picture(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, repeat = false) {
  const e = document.createElement("canvas"); e.width = w; e.height = h; draw(e.getContext("2d")!);
  const t = new THREE.CanvasTexture(e); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
/** wax-print cloth */
const cloth = (ground: string, a: string, b: string, kind: number) => picture(128, 128, (c) => {
  c.fillStyle = ground; c.fillRect(0, 0, 128, 128);
  const dot = (x: number, y: number, r: number, f: string) => { for (const ox of [-128, 0, 128]) for (const oy of [-128, 0, 128]) { c.fillStyle = f; c.beginPath(); c.arc(x + ox, y + oy, r, 0, TAU); c.fill(); } };
  if (kind === 0) for (const [x, y] of [[32, 32], [96, 96]]) { dot(x, y, 27, a); dot(x, y, 19, ground); dot(x, y, 11, b); for (let i = 0; i < 8; i++) dot(x + cos(i * TAU / 8) * 37, y + sin(i * TAU / 8) * 37, 4.5, b); }
  else if (kind === 1) for (let i = -1; i < 5; i++) { c.fillStyle = i % 2 ? a : b; c.beginPath(); for (let x = 0; x <= 128; x += 16) c.lineTo(x, i * 32 + (x / 16 % 2 ? 0 : 18)); for (let x = 128; x >= 0; x -= 16) c.lineTo(x, i * 32 + 13 + (x / 16 % 2 ? 0 : 18)); c.fill(); }
  else for (const [x, y] of [[32, 32], [96, 96], [96, 32], [32, 96]]) for (let i = 0; i < 5; i++) { c.save(); c.translate(x, y); c.rotate(i * TAU / 5); c.fillStyle = (x + y) % 128 ? a : b; c.beginPath(); c.ellipse(0, -13, 6.5, 13, 0, 0, TAU); c.fill(); c.restore(); }
}, true);

/* ---------- things they carry ---------- */
type Thing = "melon" | "pineapple" | "beet" | "bottle" | "basket" | "crate" | "hat" | "greens";
function painted(g: THREE.BufferGeometry, color: string, shade?: (x: number, y: number, z: number) => number) {
  const q = g.index ? g.toNonIndexed() : g; q.deleteAttribute("uv"); const p = q.attributes.position, c = new THREE.Color(color), a = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const k = shade ? shade(p.getX(i), p.getY(i), p.getZ(i)) : 1; a[i * 3] = c.r * k; a[i * 3 + 1] = c.g * k; a[i * 3 + 2] = c.b * k; }
  q.setAttribute("color", new THREE.BufferAttribute(a, 3)); return q;
}
/** colours whole faces, two triangles at a time */
function faced(g: THREE.BufferGeometry, color: string, shade: (x: number, y: number, z: number, quad: number) => number) { const q = painted(g, color), p = q.attributes.position, c = q.attributes.color; for (let i = 0; i < p.count; i += 3) { let x = 0, y = 0, z = 0; for (let j = 0; j < 3; j++) { x += p.getX(i + j) / 3; y += p.getY(i + j) / 3; z += p.getZ(i + j) / 3; } const k = shade(x, y, z, floor(i / 6)); for (let j = 0; j < 3; j++) c.setXYZ(i + j, c.getX(i + j) * k, c.getY(i + j) * k, c.getZ(i + j) * k); } return q; }
const place = (g: THREE.BufferGeometry, p: V3, r: V3 = [0, 0, 0], s: V3 | number = 1) => g.applyMatrix4(new THREE.Matrix4().compose(v3(p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), typeof s === "number" ? new THREE.Vector3(s, s, s) : v3(s)));
const leaf = (l: number, w: number, color: string, p: V3, r: V3) => { const g = new THREE.SphereGeometry(1, 6, 5); g.scale(w, l / 2, w * 0.3); g.translate(0, l / 2, 0); return painted(place(g, p, r), color, (_, y) => 0.75 + 0.5 * min(1, abs(y) * 2)); };
const lathe = (pts: number[][], seg = 28) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg);
function shapes() {
  const crown = (y: number, k: number) => Array.from({ length: 16 }, (_, i) => leaf((0.17 - floor(i / 6) * 0.025) * k, 0.017 * k, i % 3 ? "#4f8f4a" : "#86b356", [0, y, 0], [cos(i * 2.4) * (0.75 - floor(i / 6) * 0.25), 0, sin(i * 2.4) * (0.75 - floor(i / 6) * 0.25)]));
  const pineapple = () => { const b = new THREE.SphereGeometry(1, 40, 28), p = b.attributes.position; for (let i = 0; i < p.count; i++) { const a = atan2(p.getX(i), p.getZ(i)) * 5, h = p.getY(i) * 11, k = 0.94 + 0.1 * sqrt(abs(sin(a + h) * sin(a - h))); p.setXYZ(i, p.getX(i) * k * 0.084, p.getY(i) * k * 0.125, p.getZ(i) * k * 0.084); } b.computeVertexNormals(); return mergeGeometries([painted(b, "#eba62a", (x, y, z) => { const a = atan2(x, z) * 5, h = (y / 0.125) * 11; return 0.42 + 0.72 * sqrt(abs(sin(a + h) * sin(a - h))); }), ...crown(0.105, 1)])!; };
  const melon = () => { const b = new THREE.SphereGeometry(1, 40, 22); b.rotateZ(PI / 2); b.scale(0.2, 0.165, 0.165); const q = painted(b, "#ffffff"), p = q.attributes.position, c = q.attributes.color, light = new THREE.Color("#7fb04a"), dark = new THREE.Color("#1f5a2c"), m = new THREE.Color(); for (let i = 0; i < p.count; i++) { const a = atan2(p.getY(i), p.getZ(i)); m.copy(dark).lerp(light, step(-0.25, 0.3, sin(a * 9 + sin(p.getX(i) * 70 + a * 3) * 0.7))); c.setXYZ(i, m.r, m.g, m.b); } return q; };
  const beet = () => mergeGeometries([painted(place(new THREE.SphereGeometry(0.062, 16, 12), [0, 0, 0]), "#8a1f4a"), painted(place(new THREE.ConeGeometry(0.014, 0.1, 8), [0, -0.09, 0], [PI, 0, 0]), "#7a1b40"), ...Array.from({ length: 6 }, (_, i) => leaf(0.16, 0.008, "#c03a68", [0, 0.05, 0], [cos(i * 1.05) * 0.45, 0, sin(i * 1.05) * 0.45])), ...Array.from({ length: 6 }, (_, i) => { const a = i * 1.05; return leaf(0.2, 0.036, i % 2 ? "#3f8a3e" : "#5aa048", [-sin(a) * 0.055, 0.17, cos(a) * 0.055], [cos(a) * 0.6, 0, sin(a) * 0.6]); })])!;
  const basket = (fill: () => THREE.BufferGeometry[]) => mergeGeometries([faced(lathe([[0, 0], [0.17, 0], ...Array.from({ length: 8 }, (_, i) => [0.17 + 0.094 * sqrt((i + 1) / 8), 0.02 + i * 0.0185]), [0.274, 0.158], [0.262, 0.17], [0.24, 0.15], [0.2, 0.05], [0, 0.03]], 56), "#c98f49", (x, y, z) => (y > 0.153 ? 1.12 : (floor((atan2(x, z) / TAU) * 28 + 28) + floor((y + 0.002) / 0.0185)) % 2 ? 1.18 : 0.6)), ...fill()])!;
  const at = (g: THREE.BufferGeometry, p: V3, r: V3, s = 1) => place(g, p, r, s);
  const box = (w: number, h: number, d: number, p: V3, c: string) => painted(place(new THREE.BoxGeometry(w, h, d), p), c);
  return {
    melon: melon(), pineapple: pineapple(), beet: beet(),
    greens: mergeGeometries(Array.from({ length: 12 }, (_, i) => leaf(0.26, 0.034, ["#4f9a45", "#79b352", "#2f7a3c"][i % 3], [0, -0.09, 0], [cos(i * 2.4) * 0.42, 0, sin(i * 2.4) * 0.42])))!,
    bottle: mergeGeometries([painted(lathe([[0, 0], [0.05, 0], [0.055, 0.012], [0.055, 0.1], [0.045, 0.13], [0.022, 0.145], [0.022, 0.158]], 20), "#e0523f"), painted(lathe([[0.027, 0.15], [0.027, 0.182], [0, 0.183]], 18), "#c9312b"), painted(lathe([[0.0565, 0.03], [0.0565, 0.09]], 20), "#f6efdb")])!,
    basket: basket(() => [[0, 0.02, 0.1], [0.13, -0.05, 1.4], [-0.13, -0.03, 2.6], [0.03, 0.14, 4], [-0.05, -0.15, 5.2]].map(([x, z, r]) => at(pineapple(), [x, 0.2, z], [0.25 * cos(r), r, 0.25 * sin(r)], 0.95))),
    crate: mergeGeometries([...[0.03, 0.105, 0.18].flatMap((y) => [box(0.46, 0.06, 0.018, [0, y, 0.15], "#c9975a"), box(0.46, 0.06, 0.018, [0, y, -0.15], "#a97a44"), box(0.018, 0.06, 0.3, [0.225, y, 0], "#bb8a4f"), box(0.018, 0.06, 0.3, [-0.225, y, 0], "#bb8a4f")]), box(0.44, 0.015, 0.29, [0, 0.01, 0], "#8d6437"), ...[-0.14, 0, 0.14].flatMap((x, i) => [-0.07, 0.07].map((z, j) => at(beet(), [x, 0.2, z], [0.5 - j, i * 2 + j, 0.4 - i * 0.4], 0.95)))])!,
    hat: mergeGeometries([painted(lathe([[0, 0.112], [0.055, 0.108], [0.09, 0.085], [0.1, 0.02], [0.108, 0.004], [0.16, -0.004], [0.225, -0.026], [0.228, -0.02], [0.16, 0.006], [0.112, 0.014], [0.106, 0.03]], 44), "#e8c67c", (x, y, z) => 0.8 + 0.24 * sin(sqrt(x * x + z * z) * 420 + y * 300)), painted(lathe([[0.1035, 0.012], [0.1015, 0.042]], 36), "#8e3b27")])!,
  } satisfies Record<Thing, THREE.BufferGeometry>;
}

/* ---------- a person ---------- */
type Parts = Record<string, THREE.BufferGeometry>;
const LID = -0.4; // how far the upper eyelids are open
type Style = { skin: string; hat?: boolean; wrap?: string; hair?: string; top: string | THREE.Texture; bottom: string | THREE.Texture; kind: "trousers" | "skirt"; boots?: string; apron?: string; width?: number; blink?: number };
class Person {
  group = new THREE.Group(); bones: THREE.Bone[]; eyes: THREE.Object3D[] = []; depth: Depth = { base: { value: 0 }, hole: { value: new THREE.Vector4(-1e4, 0, 0, 1e4) } };
  shadow: THREE.Mesh; s = 100; x = 0; y = 0; yaw = 0;
  constructor(public parts: Parts, public things: Record<Thing, THREE.BufferGeometry>, public style: Style, shade: THREE.Texture) {
    this.bones = JOINT.map((j) => { const b = new THREE.Bone(); b.position.set(...j); return b; }); this.group.add(...this.bones);
    const skeleton = new THREE.Skeleton(this.bones, JOINT.map((j) => new THREE.Matrix4().makeTranslation(-j[0], -j[1], -j[2])));
    const wear = (name: string, o: Look) => { const m = new THREE.SkinnedMesh(parts[name], material(this.depth, { tinted: true, ...o })); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.bind(skeleton, new THREE.Matrix4()); this.group.add(m); };
    const fabric = (f: string | THREE.Texture, tiles: [number, number]): Look => (typeof f === "string" ? { color: f, rough: 0.9 } : { print: f, tiles, rough: 0.9 });
    const { skin } = style, woman = style.kind === "skirt";
    wear("head", { color: skin, rough: 0.58 }); wear("arms", { color: skin, rough: 0.62 }); wear("hair", { color: style.hair ?? "#1d1512", rough: 0.95 });
    wear(woman ? "blouse" : "shirt", fabric(style.top, [7, 7])); wear(woman ? "skirt" : "trousers", { ...fabric(style.bottom, [6, 5.2]), under: 1 });
    if (woman) { wear("shins", { color: skin, rough: 0.65, under: 3 }); wear("sandals", { color: "#5a3a24" }); } else wear("boots", { color: style.boots ?? "#2f5d43", rough: 0.42 });
    if (style.wrap) wear("wrap", { color: style.wrap, rough: 0.85 }); if (style.apron) wear("apron", { color: style.apron, rough: 0.9 });
    const head = this.bones[4], add = (g: THREE.BufferGeometry, o: Look, p: V3) => { const m = new THREE.Mesh(g, material(this.depth, o)); m.position.set(...p); m.castShadow = m.receiveShadow = true; head.add(m); return m; };
    const ball = new THREE.SphereGeometry(1, 16, 12), half = new THREE.SphereGeometry(1, 16, 8, 0, TAU, 0, PI / 2);
    for (const s of [-1, 1]) { const e = new THREE.Group(); e.position.set(s * 0.0325, 0.0995, 0.0815); const white = new THREE.Mesh(ball, material(this.depth, { color: "#d8cbbb", rough: 0.35 })), iris = new THREE.Mesh(ball, material(this.depth, { color: "#24140c", rough: 0.2 })), lid = new THREE.Mesh(half, material(this.depth, { color: skin, rough: 0.58 })), under = new THREE.Mesh(half, lid.material); white.scale.setScalar(0.0146); iris.scale.setScalar(0.0112); iris.position.set(-s * 0.0006, -0.0006, 0.0052); lid.scale.setScalar(0.0163); lid.rotation.x = LID; under.scale.set(0.0161, -0.0161, 0.0161); under.rotation.x = 0.5; e.add(white, iris, lid, under); head.add(e); this.eyes.push(lid);
      add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.0165, 0.1295, 0.0985], [0.0345, 0.1355, 0.0925], [0.0525, 0.1285, 0.0795]].map(([x, y, z]) => new THREE.Vector3(x * s, y, z))), 10, 0.0036, 6), { color: "#1d1512", rough: 0.95 }, [0, 0, 0]); }
    if (style.hat) { const h = add(things.hat, { tinted: true, double: true, rough: 0.95 }, [0, 0.172, -0.014]); h.rotation.x = -0.13; }
    head.scale.setScalar(1.09);
    this.shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.1), new THREE.MeshBasicMaterial({ map: shade, transparent: true, depthWrite: false, opacity: 0.5 })); this.shadow.rotation.x = -PI / 2; this.shadow.renderOrder = -1;
    this.pose({ hands: [[0.3, 0.9, 0.1], [-0.3, 0.9, 0.1]], feet: STAND });
  }
  /** something fixed to the person: on a bone, or loose in their own space */
  give(kind: Thing, bone?: number, size = 1, color?: string) { const m = new THREE.Mesh(this.things[kind], material(this.depth, { tinted: true, double: kind === "basket" || kind === "bottle", rough: kind === "melon" || kind === "bottle" ? 0.35 : 0.75, color })); m.scale.setScalar(size); m.castShadow = m.receiveShadow = true; (bone === undefined ? this.group : this.bones[bone]).add(m); return m; }
  /** stand at a spot of the painting; `near` is how close they are for hiding, if not the feet */
  stand(x: number, y: number, s: number, yaw: number, pitch: number, near = y) {
    Object.assign(this, { x, y, s, yaw }); this.depth.base.value = near; const w = this.style.width ?? 1;
    this.group.position.set(x, 1200 - y, near * 2); this.group.scale.set(s * w, s, s * w); this.group.quaternion.setFromEuler(new THREE.Euler(pitch, 0, 0)).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw));
    this.shadow.position.set(x - 0.2 * s, 1200 - y - 0.015 * s, near * 2 - 300); this.shadow.rotation.set(0, 0, 0); this.shadow.scale.set(s, s * 0.34, 1); this.group.updateMatrixWorld(true);
  }
  /** a point of the painting, in this person's own metres */
  reach(x: number, y: number, out = 0): V3 { this.group.updateMatrixWorld(true); return this.group.worldToLocal(new THREE.Vector3(x, 1200 - y, this.group.position.z + out * this.s)).toArray() as V3; }
  blink(t: number) { const k = mod(t + (this.style.blink ?? 0), 3.7), v = k < 0.18 ? 1 - abs(k - 0.09) / 0.09 : 0; for (const e of this.eyes) e.rotation.x = LID + v * 0.95; }
  set(i: number, p: THREE.Vector3, q: THREE.Quaternion) { this.bones[i].position.copy(p); this.bones[i].quaternion.copy(q); }
  limb(s: number, first: number, from: THREE.Vector3, to: THREE.Vector3, pole: THREE.Vector3, l1: number, l2: number, r1: THREE.Quaternion, r2: THREE.Quaternion) {
    const dir = to.clone().sub(from), d = min(dir.length(), (l1 + l2) * 0.9985); dir.normalize(); const end = from.clone().addScaledVector(dir, d), a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = sqrt(max(0, l1 * l1 - a * a)), bend = pole.clone().addScaledVector(dir, -pole.dot(dir)).normalize(), mid = from.clone().addScaledVector(dir, a).addScaledVector(bend, h);
    const q1 = basis(mid.clone().sub(from).normalize(), bend).multiply(r1), q2 = basis(end.clone().sub(mid).normalize(), bend).multiply(r2); this.set(first, from, q1); this.set(first + 1, mid, q2); return { end, q: q2 };
  }
  pose(p: Pose) {
    const e = (x: number, y: number, z: number) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, "YXZ")), lean = p.lean ?? 0, side = p.side ?? 0, twist = p.twist ?? 0;
    const H = v3(p.hips ?? [0, 0.905, 0]), qH = e(lean * 0.42, p.yaw ?? 0, side * 0.3), S = H.clone().add(v3([0, 0.12, 0]).applyQuaternion(qH)), qS = qH.clone().multiply(e(lean * 0.3, twist * 0.45, side * 0.35)), C = S.clone().add(v3([0, 0.19, 0]).applyQuaternion(qS)), qC = qS.clone().multiply(e(lean * 0.28, twist * 0.55, side * 0.35));
    const [hp, hy] = p.head ?? [0, 0], K = C.clone().add(v3([0, 0.174, -0.002]).applyQuaternion(qC)), qK = qC.clone().multiply(e(hp * 0.4 - lean * 0.22, hy * 0.4, -side * 0.3)), A = K.clone().add(v3([0, 0.062, 0.012]).applyQuaternion(qK)), qA = qK.clone().multiply(e(hp * 0.6 - lean * 0.2, hy * 0.6, -side * 0.3));
    this.set(0, H, qH); this.set(1, S, qS); this.set(2, C, qC); this.set(3, K, qK); this.set(4, A, qA);
    [1, -1].forEach((s, i) => {
      const to = v3(p.hands[i]), sh = v3([0.165 * s, 0.145, -0.01]).applyQuaternion(qC).add(C), up = step(0.05, 0.45, to.y - sh.y) * 0.045; sh.add(v3([-0.012 * s * (up / 0.045), up, 0]).applyQuaternion(qC));
      const { end, q } = this.limb(s, i ? 8 : 5, sh, to, v3(p.elbows?.[i] ?? [0.55 * s, -0.35, -0.8]).applyQuaternion(qH), UP, FORE, REST[i].arm, REST[i].arm); let hand = q;
      if (p.grip) { const [n, f] = p.grip[i]; hand = q.clone().slerp(basis(v3(f).normalize(), v3(n)).multiply(REST[i].hand), p.gripAmount ?? 1); } this.set(i ? 10 : 7, end, hand);
      const f = p.feet[i], yaw = f.yaw ?? 0, tilt = f.pitch ?? 0, qF = e(tilt, yaw, 0), an = v3(f.at).add(new THREE.Vector3(0, 0.08 + max(0, sin(tilt)) * 0.13, 0)), hip = v3([0.085 * s, -0.03, 0]).applyQuaternion(qH).add(H);
      const leg = this.limb(s, i ? 14 : 11, hip, an, new THREE.Vector3(sin(yaw) + 0.12 * s, 0, 1), 0.4103, 0.4105, REST[i].thigh, REST[i].shin); this.set(i ? 16 : 13, leg.end, qF);
    });
  }
}

/* ---------- walking ---------- */
const STEP = 1.16; // seconds for two steps
function gait(t: number, half: number) { // feet and body for a walk of the given half stride
  const foot = (o: number, s: number): Foot => { const p = mod(t / STEP + o, 1); if (p < 0.6) { const u = p / 0.6; return { at: [0.07 * s, 0, lerp(half, -half, u)], pitch: u < 0.16 ? -0.28 * (1 - u / 0.16) * (half / 0.24) : max(0, u - 0.68) * 1.5 * (half / 0.24) }; } const u = (p - 0.6) / 0.4, k = u * u * (3 - 2 * u); return { at: [0.07 * s, sin(PI * u) * 0.085 * min(1, half / 0.12 + 0.3), lerp(-half, half, k)], pitch: lerp(0.48, -0.28, k) * (half / 0.24) }; };
  const a = (t / STEP) * TAU; return { feet: [foot(0, 1), foot(0.5, -1)] as [Foot, Foot], bob: cos(a * 2 - 0.9) * 0.014 * (half / 0.24), sway: sin(a - 0.4) * 0.02, swing: cos(a) * (half / 0.24) };
}
const speed = (half: number) => (2 * half) / (0.6 * STEP); // metres a second, so the feet do not slide

const ground = (X: number, z: number): [number, number] => [1200 + (X * 200) / z, 430 + 800 / z], size = (z: number) => (200 / z) * 1.28, tilt = (z: number) => Math.atan(0.5 / z);

export async function createFarm(canvas: HTMLCanvasElement, only?: "driver" | "crew"): Promise<Farm> {
  const [packed, mask] = await Promise.all([fetch("/farm/people.bin").then((r) => { if (!r.ok || !r.body) throw new Error("people"); return new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer(); }), new THREE.TextureLoader().loadAsync("/farm/depth.webp")]);
  mask.flipY = false; mask.generateMipmaps = false; mask.minFilter = mask.magFilter = THREE.NearestFilter; mask.colorSpace = THREE.NoColorSpace; MASK.value = mask;
  const parts: Parts = {}; { const len = new DataView(packed).getUint32(0, true), { meshes } = JSON.parse(new TextDecoder().decode(new Uint8Array(packed, 4, len))) as { meshes: { name: string; v: number; i: number }[] }; let at = 4 + len; type Ints = Int16Array | Int8Array | Uint8Array | Uint16Array; const take = <T extends Ints>(T: { new (b: ArrayBuffer, o: number, n: number): T; new (n: number): T }, n: number, bytes: number, k: number) => { const a = new T(packed, at, n), o = new T(n); at += Math.ceil((n * bytes) / 4) * 4; for (let c = 0, r = 0; c < k; c++) for (let j = 0, last = 0; j < n / k; j++) { o[j * k + c] = last + a[r++]; last = o[j * k + c]; } return o; };
    for (const { name, v, i } of meshes) { const g = new THREE.BufferGeometry(), p = take(Int16Array, v * 3, 2, 3), n = take(Int8Array, v * 4, 1, 4), c = take(Uint8Array, v * 4, 1, 4), bi = take(Uint8Array, v * 4, 1, 4), bw = take(Uint8Array, v * 4, 1, 4), ix = take(Uint16Array, i, 2, 3); g.setAttribute("position", new THREE.BufferAttribute(Float32Array.from(p, (q) => (q / 32767) * 2), 3)); g.setAttribute("normal", new THREE.BufferAttribute(n, 4, true)); g.setAttribute("color", new THREE.BufferAttribute(Float32Array.from({ length: v * 3 }, (_, k) => (c[floor(k / 3) * 4 + (k % 3)] / 255) * 1.25), 3)); g.setAttribute("skinIndex", new THREE.BufferAttribute(bi, 4)); g.setAttribute("skinWeight", new THREE.BufferAttribute(bw, 4, true)); g.setIndex(new THREE.BufferAttribute(ix, 1)); parts[name] = g; } }
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" }); renderer.setClearColor(0, 0); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(0, 1, 1, 0, 1, 9000); camera.position.z = 6000;
  // the low sun is behind them on the right; the sky and a softer light from the front keep faces readable
  scene.add(new THREE.HemisphereLight("#fff6e4", "#9a9560", 2.0)); const key = new THREE.DirectionalLight("#ffe9c6", 2.45), rim = new THREE.DirectionalLight("#ffc873", 2.3); key.castShadow = true; key.shadow.normalBias = 1.2; key.shadow.bias = -0.0004; key.shadow.radius = 2.5; rim.position.set(0.9, 0.55, -0.9); scene.add(key, key.target, rim);
  const things = shapes(), shade = picture(64, 64, (c) => { const g = c.createRadialGradient(32, 32, 2, 32, 32, 31); g.addColorStop(0, "rgba(22,40,24,.95)"); g.addColorStop(0.45, "rgba(22,40,24,.6)"); g.addColorStop(1, "rgba(22,40,24,0)"); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });
  const crowd: Person[] = [], acts: ((t: number, tractorX: number) => void)[] = [], hire = (style: Style) => { const p = new Person(parts, things, style, shade); scene.add(p.group, p.shadow); crowd.push(p); return p; };

  /** bends for something, lifts it and puts it down elsewhere, over and over */
  const mover = (p: Person, o: { period: number; from: V3; hold?: V3; to: V3; item: Thing; size?: number; wide: number; spin?: V3; bend?: [number, number]; shift?: number; vanish?: boolean; color?: string; low?: V3; turn?: [number, number] }) => {
    const T = o.period, item = p.give(o.item, undefined, o.size ?? 1, o.color), hold = o.hold ?? [0, 1.08, 0.34], [b0, b1] = o.bend ?? [1.05, 0.35], [w0, w1] = o.turn ?? [0, 0];
    const path = track([[0, ...o.to], [0.22 * T, ...o.from], [0.31 * T, ...o.from], [0.52 * T, ...hold], [0.62 * T, ...hold], [0.8 * T, ...o.to], [0.88 * T, ...o.to]], T), drop = (b: number): [number, number] => [0.905 - 0.15 * max(0, b - 0.3), -0.2 * b];
    const body = track([[0, b1, w1], [0.21 * T, b0, w0], [0.3 * T, b0, w0], [0.5 * T, 0.03, w0 * 0.3], [0.61 * T, 0.02, w1 * 0.4], [0.79 * T, b1, w1], [0.87 * T, b1, w1]], T), open = track([[0, 0.09], [0.2 * T, 0.07], [0.26 * T, 0], [0.84 * T, 0], [0.91 * T, 0.07]], T), rise = track([[0, 0.1], [0.12 * T, 0.12], [0.24 * T, 0], [0.84 * T, 0], [0.93 * T, 0.09]], T);
    return (t: number) => {
      const k = mod(t, T) / T, c = path(t), [lean, twist] = body(t + 0.04), [late] = body(t - 0.08), gap = open(t)[0] + o.wide, up = rise(t)[0], [hy, hz] = drop(lean), held = k > 0.25 && k < 0.86, breath = sin(t * 1.7) * 0.004;
      const q: V3 = [c[0], c[1] + up * 0.6, c[2]]; const cw = cos(twist), sw = sin(twist);
      p.pose({ hips: [0, hy + breath, hz], lean, twist, head: [0.22 + late * 0.18, 0], hands: [[q[0] + gap * cw, q[1], q[2] - gap * sw - 0.07], [q[0] - gap * cw, q[1], q[2] + gap * sw - 0.07]], grip: HOLD, gripAmount: 0.85, feet: [{ at: [0.15, 0, 0.09], yaw: 0.25 }, { at: [-0.15, 0, -0.07], yaw: -0.3 }] });
      item.visible = held || (!o.vanish && k >= 0.86); item.position.set(...(held ? c : o.to) as V3); item.rotation.set(...(o.spin ?? [0, 0, 0])); item.rotation.y += twist; item.scale.setScalar((o.size ?? 1) * step(0.24, 0.29, k) * (o.vanish ? 1 : 1 - step(0.95, 1, k))); p.blink(t);
    };
  };
  /** goes up and down a lane between the plants with a basket on the head */
  const carrier = (p: Person, X: number, far: number, near: number, offset: number) => {
    const half = 0.2, v = speed(half), length = (far - near) * 8, walk = length / v, turn = 2.1, all = 2 * (walk + turn), basket = p.give("basket", 4);
    basket.position.set(0, 0.246, -0.01);
    return (time: number) => {
      const t = mod(time + offset, all), back = t >= walk + turn, u = back ? t - walk - turn : t, w = min(1, u / walk), r = step(0, 1, (u - walk) / turn), z = back ? lerp(near, far, w) : lerp(far, near, w), yaw = (back ? PI : 0) + r * PI + Math.atan(-X / 8) * (back ? 0 : 1), s = u < walk ? half * step(0, 0.5, u) * lerp(1, 0.35, step(walk - 0.5, walk, u)) + 0.02 : 0.05, g = gait(time, s);
      const [x, y] = ground(X, z); p.stand(x, y, size(z), yaw, tilt(z)); const breath = sin(time * 1.6) * 0.003;
      p.pose({ hips: [g.sway, 0.893 + g.bob + breath, 0], yaw: g.swing * 0.09, side: -g.sway * 1.6, lean: 0.03, twist: -g.swing * 0.12, head: [-0.02, sin(time * 0.31) * 0.12], hands: [[0.27, 0.93 + abs(g.swing) * 0.03, 0.05 - g.swing * 0.17], [-0.262, 1.83 + g.bob, 0.045]], elbows: [[0.4, -0.1, -1], [-1, -0.1, 0.35]], feet: g.feet }); p.blink(time);
    };
  };

  if (only !== "driver") {
    /* up and down the pineapple rows */
    acts.push(carrier(hire({ skin: "#a26a48", wrap: "#23847f", top: "#f6ecd0", bottom: cloth("#c93f2c", "#f3c24c", "#1f5b48", 0), kind: "skirt", blink: 1 }), -0.55, 2.32, 1.2, 6.2));
    acts.push(carrier(hire({ skin: "#8a5538", wrap: "#e0523a", top: "#eb9440", bottom: cloth("#2b6ea6", "#f6ead0", "#f2b73f", 2), kind: "skirt", width: 1.05 }), -2.52, 2.3, 1.42, 17));
    /* picking pineapples */
    { const p = hire({ skin: "#965f3f", hat: true, top: "#ece4cc", bottom: "#4a6549", kind: "trousers", boots: "#c98f2e", blink: 2 }), [x, y] = ground(1.42, 1.9); p.stand(x, y, size(1.9), -0.85, tilt(1.9)); p.depth.hole.value.w = y - 6; const go = mover(p, { period: 6, item: "pineapple", from: [0, 0.5, 0.52], hold: [0, 1.12, 0.33], to: p.reach(x + 34, y - 44, 0.42), wide: 0.085, bend: [0.92, 0.85], vanish: true }); acts.push((t) => go(t + 2.6)); }
    /* pulling beetroot */
    { const p = hire({ skin: "#9c6342", hat: true, top: "#6aa3c4", bottom: "#6d5a40", kind: "trousers", width: 1.04 }), [x, y] = ground(-5.1, 1.86); p.stand(x, y, size(1.86), 0.95, tilt(1.86)); p.depth.hole.value.w = y - 26; const go = mover(p, { period: 5.2, item: "beet", size: 1.35, from: [-0.12, 0.2, 0.5], hold: [0, 0.98, 0.36], to: p.reach(x + 82, y - 48, 0.1), wide: 0.055, bend: [1.2, 0.8], vanish: true }); acts.push((t) => go(t + 1.2)); }
    /* gathering leaves, one hand after the other */
    { const p = hire({ skin: "#935b3c", wrap: "#e2662f", top: "#2f9490", bottom: cloth("#7c2f46", "#f0b444", "#f7e8cd", 1), kind: "skirt", blink: 0.6 }), [x, y] = ground(-5.05, 1.3), bunch = p.give("greens"); p.stand(x, y, size(1.3), 0.62, tilt(1.3)); p.depth.hole.value.w = y - 62; const T = 3.4, path = track([[0, 0.02, 0.52, 0.5], [0.8, -0.2, 0.2, 0.62], [1.15, -0.2, 0.2, 0.6], [2, 0.06, 0.62, 0.48], [2.5, 0.08, 0.6, 0.47]], T);
      acts.push((t) => { const c = path(t), d = sin((t / T) * TAU) * 0.05, look = sin(t * 0.5) * 0.1; p.pose({ hips: [0, 0.84 + d * 0.15, -0.2], lean: 1.02 + d, twist: -0.14 - d * 1.5, head: [0.12 + d, look], hands: [[0.14, 0.62 + d * 0.3, 0.44], c as V3], feet: [{ at: [0.14, 0, 0.12], yaw: 0.2 }, { at: [-0.14, 0, -0.1], yaw: -0.25 }] }); bunch.position.set(0.05, 0.62 + d * 0.3, 0.5); bunch.rotation.set(0.5, 0, -0.9); bunch.scale.setScalar(1.25); p.blink(t); }); }
    /* bringing a crate along the road */
    { const p = hire({ skin: "#865235", hat: true, top: "#cf4f33", bottom: "#57503f", kind: "trousers", boots: "#2f5d43" }), crate = p.give("crate"), half = 0.25, z = 2.5, s = size(z), [, y] = ground(0, z), v = speed(half) * s;
      acts.push((t) => { const g = gait(t, half); p.stand(mod(t * v + 250, 2900) - 160, y, s, PI / 2 - 0.28, tilt(z)); p.pose({ hips: [g.sway * 0.7, 0.892 + g.bob, 0], lean: -0.06, yaw: g.swing * 0.06, twist: -g.swing * 0.05, head: [0.02, -0.1 - sin(t * 0.4) * 0.2], hands: [[0.24, 1.0 + g.bob, 0.3], [-0.24, 1.0 + g.bob, 0.3]], elbows: [[0.7, -0.5, -0.8], [-0.7, -0.5, -0.8]], grip: [[[-0.6, 0.8, 0], [-0.2, 0.1, 1]], [[0.6, 0.8, 0], [0.2, 0.1, 1]]], feet: g.feet }); crate.position.set(0, 0.95 + g.bob, 0.4); p.blink(t); }); }

    /* the press: fruit goes on the belt in turn from two people, and every piece rides up into the hopper */
    const T = 4.4, crew = 112, by = 842.4, from = [1556, 760], to = [1856, 648], ride = 11, angle = atan2(from[1] - to[1], to[0] - from[0]), near: Depth = { base: { value: by + 1 }, hole: { value: new THREE.Vector4(-1e4, 0, 0, 1e4) } }, behind: Depth = { base: { value: by - 4 }, hole: near.hole };
    const onBelt = (u: number): [number, number] => [lerp(from[0], to[0], u), lerp(from[1], to[1], u)];
    const riders = (kind: Thing, start: number, lift: number, k: number, r: V3, delay: number) => { const m = Array.from({ length: Math.ceil(ride / T) + 1 }, () => { const g = new THREE.Mesh(things[kind], material(near, { tinted: true, rough: 0.5 })), h = new THREE.Mesh(things[kind], material(behind, { tinted: true, rough: 0.5 })); for (const q of [g, h]) { q.castShadow = q.receiveShadow = true; scene.add(q); } return [g, h]; });
      return (t: number) => m.forEach((pair, i) => { const age = mod(t - delay - i * T, m.length * T), u = start + age / ride, fall = max(0, (u - 1) * ride), [x, y] = onBelt(min(u, 1.02)); pair.forEach((q, j) => { q.visible = fall < 0.6 && (j === 1) === fall > 0; q.position.set(x + fall * 30, 1200 - (y - lift * crew) - fall * 40 - fall * fall * 330, 1690); q.rotation.set(r[0], r[1], r[2] + angle - fall * 2); q.scale.setScalar(crew * k); }); }); };
    { const p = hire({ skin: "#956040", hat: true, top: "#f0b93f", bottom: "#6b4a34", kind: "trousers", boots: "#2f5d43", width: 1.05, blink: 1.6 }); p.stand(1474, by + 3, crew, 1.12, tilt(1.94)); const [bx, y] = onBelt(0.04), go = mover(p, { period: T, item: "melon", from: p.reach(1546, by - 46, 0.12), hold: [0, 1.06, 0.36], to: p.reach(bx, y - 0.165 * crew), wide: 0.185, bend: [0.98, 0.3], vanish: true, spin: [0, PI / 2, 0] }); acts.push(go, riders("melon", 0.04, 0.165, 1, [0, -0.45, 0], 0.86 * T)); }
    { const p = hire({ skin: "#8d583a", wrap: "#f0b93a", top: "#d9573a", bottom: cloth("#2c5f73", "#f0c052", "#f6ead0", 1), kind: "skirt", apron: "#f3ecd8", blink: 3 }); p.stand(1662, by - 10, crew, 0, tilt(1.94)); const u = 0.33, [bx, y] = onBelt(u), go = mover(p, { period: T, item: "pineapple", size: 0.95, from: [-0.36, 0.62, 0.22], hold: [-0.1, 1.2, 0.3], to: p.reach(bx, y - 0.09 * crew, 0.34), wide: 0.08, bend: [0.75, 0.2], turn: [-0.4, 0.05], vanish: true, spin: [0, 0, -1.2] }); acts.push((t) => go(t + T / 2), riders("pineapple", u, 0.08, 0.95, [0, 0, -1.35], 0.36 * T)); }
    acts.push(riders("beet", 0.18, 0.06, 1.15, [0, 0, -1.2], 0.12 * T));
    /* filling and capping */
    { const p = hire({ skin: "#a0684a", hat: true, top: "#2f8f8a", bottom: "#40583f", kind: "trousers", apron: "#f3ecd8" }); p.stand(2212, by - 10, crew, -0.12, tilt(1.94)); const a = p.reach(2234, 762, 0.42), b = p.reach(2172, 762, 0.42), T2 = 5, bottle = p.give("bottle", undefined, 1.75), path = track([[0, ...b], [0.9, ...a], [1.25, ...a], [2.2, 0.02, 1.12, 0.34], [3.3, 0.02, 1.12, 0.34], [4.2, ...b], [4.6, ...b]], T2);
      acts.push((t) => { const k = mod(t, T2), c = path(t) as V3, cap = step(2.1, 2.5, k) * (1 - step(3.1, 3.5, k)), lean = 0.3 - 0.2 * cap; p.pose({ hips: [0, 0.9, -0.04], lean, twist: (c[0] - 0.02) * 0.5, head: [0.3, (c[0] - 0.02) * 0.7], hands: [[lerp(0.24, c[0] + 0.045, cap), lerp(0.9, c[1] + 0.3, cap), lerp(0.36, c[2] - 0.03, cap)], [c[0] - 0.09, c[1] + 0.12, c[2] - 0.06]], elbows: [[0.8, -0.3, -0.5], [-0.8, -0.3, -0.5]], feet: STAND }); const held = k > 1.05 && k < 4.45; bottle.visible = k > 0.7; bottle.position.set(...(held ? c : k <= 1.05 ? a : b)); bottle.rotation.y = cap * sin(k * 7) * 0.7; bottle.scale.setScalar(1.75 * step(0.7, 0.95, k)); p.blink(t); }); }
  }
  if (only !== "crew") {
    /* driving the tractor: sits on the painted seat and waves now and then */
    const p = hire({ skin: "#8f5a3c", hat: true, top: "#f0c24a", bottom: "#3f5f86", kind: "trousers", blink: 2.4 }); p.shadow.visible = false; const s = 96;
    acts.push((t, x) => {
      const shake = sin(t * 23) * 0.0022 + sin(t * 5.1) * 0.004, wave = step(0, 0.6, mod(t, 13) - 6) * (1 - step(2.6, 3.2, mod(t, 13) - 6)), y = 722 - 1.4 * 88;
      p.stand(x + 6, y + 0.93 * s, s, PI / 2 - 0.42, 0.1, 724); p.depth.hole.value.set(x, 722 - 0.82 * 88, 92, 722 - 1.1 * 88);
      p.pose({ hips: [0, 0.93 + shake, 0], lean: 0.05, twist: -wave * 0.35, head: [0.02, -0.12 - wave * 0.75], hands: [[0.12, 1.24 + shake, 0.42], [lerp(-0.12, -0.34, wave), lerp(1.24, 1.66, wave) + shake, lerp(0.42, 0.38, wave) + sin(t * 8) * 0.05 * wave]], elbows: [[0.5, -0.8, -0.4], [lerp(-0.9, -0.2, wave), lerp(-0.5, -1, wave), lerp(-0.2, 0.7, wave)]], feet: [{ at: [0.1, 0.42, 0.42] }, { at: [-0.1, 0.42, 0.42] }] }); p.blink(t);
    });
  }

  await renderer.compileAsync(scene, camera); // without holding up the page
  return {
    frame(t, x) { for (const act of acts) act(t, x); for (const p of crowd) p.group.visible = p.x > camera.left - 170 && p.x < camera.right + 170; renderer.render(scene, camera); },
    view({ x, y, w, h, pxW, pxH }) {
      renderer.setSize(pxW, pxH, false); Object.assign(camera, { left: x, right: x + w, top: 1200 - y, bottom: 1200 - y - h }); camera.updateProjectionMatrix(); VIEW.value.set(x, y + h, w / pxW, h / pxH);
      const cx = x + w / 2, dir = new THREE.Vector3(0.62, 0.78, 0.75).normalize(); key.target.position.set(cx, 330, 1850); key.position.copy(key.target.position).addScaledVector(dir, 2200); const c = key.shadow.camera, r = w / 2 + 160; Object.assign(c, { left: -r, right: r, top: 620, bottom: -620, near: 200, far: 4200 }); c.updateProjectionMatrix(); const q = w > 1500 ? 2048 : 1024; if (key.shadow.mapSize.x !== q) { key.shadow.mapSize.set(q, q); key.shadow.map?.dispose(); key.shadow.map = null; }
    },
    dispose() { scene.traverse((o) => { if (o instanceof THREE.Mesh) (o.material as THREE.Material).dispose(); }); Object.values(parts).forEach((g) => g.dispose()); Object.values(things).forEach((g) => g.dispose()); mask.dispose(); renderer.dispose(); },
  };
}
