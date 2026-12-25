// core.js - building blocks for the low-poly look: textures painted by code, one shader, simple shapes, particles.
// Copied from the author's own Low Poly Nani engine and trimmed for a live game on phones.
import * as THREE from 'three';
export { THREE };
THREE.ColorManagement.enabled = false;

export const D = Math.PI / 180;

// ---------- maths ----------
export function rng(seed) {
  let a = typeof seed === 'number' ? seed >>> 0
    : [...String(seed)].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);
  return () => {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const backOut = (t, s = 1.7) => { t = clamp(t); const u = t - 1; return 1 + (s + 1) * u * u * u + s * u * u; };

// ---------- colours ----------
export const rgb = c => {
  if (Array.isArray(c)) return c;
  c = c.replace('#', '');
  if (c.length === 3) c = [...c].map(x => x + x).join('');
  return [0, 2, 4].map(i => parseInt(c.substr(i, 2), 16) / 255);
};
export const css = a => '#' + a.map(v => Math.round(clamp(v) * 255).toString(16).padStart(2, '0')).join('');
export const shade = (c, k) => css(rgb(c).map(v => k >= 0 ? v + (1 - v) * k : v * (1 + k)));
export const mixc = (a, b, t) => { const A = rgb(a), B = rgb(b); return css(A.map((v, i) => lerp(v, B[i], t))); };

// ---------- tiny textures ----------
export class Pix {
  constructor(w = 64, h = w, seed = 1) {
    this.w = w; this.h = h; this.c = document.createElement('canvas'); this.c.width = w; this.c.height = h;
    this.x = this.c.getContext('2d'); this.r = rng(seed);
  }
  rect(x, y, w, h, c) { this.x.fillStyle = c; this.x.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); return this; }
  fill(c) { return this.rect(0, 0, this.w, this.h, c); }
  px(x, y, c) { return this.rect(x, y, 1, 1, c); }
  line(x0, y0, x1, y1, c, t = 1) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= n; i++) this.rect(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, t, t, c);
    return this;
  }
  rows(cx, y, hws, c) { hws.forEach((hw, i) => { if (hw > 0) this.rect(cx - hw, y + i, hw * 2, 1, c); }); return this; }
  disc(cx, cy, rx, ry, c) {
    for (let y = -ry; y <= ry; y++) { const hw = rx * Math.sqrt(Math.max(0, 1 - (y / ry) ** 2)); if (hw >= .5) this.rect(cx - hw, cy + y, hw * 2, 1, c); }
    return this;
  }
  speck(n, cs, s = 1) { for (let i = 0; i < n; i++) this.rect(this.r() * this.w, this.r() * this.h, s, s, cs[this.r() * cs.length | 0]); return this; }
  text(s, x, y, c, font = 'bold 12px Arial') { this.x.font = font; this.x.fillStyle = c; this.x.textAlign = 'center'; this.x.textBaseline = 'middle'; this.x.fillText(s, x, y); return this; }
  tex() {
    const t = new THREE.CanvasTexture(this.c);
    t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace;
    return t;
  }
}
const KINDS = {
  flat(p, c) { p.fill(c); },
  noise(p, c) { p.fill(c).speck(p.w * p.h * .28, [shade(c, -.12), shade(c, -.06), shade(c, .07), shade(c, .13)]); },
  planks(p, c) {
    const n = 4, w = p.w / n;
    for (let i = 0; i < n; i++) {
      const b = shade(c, -.09 + p.r() * .18); p.rect(i * w, 0, w, p.h, b);
      for (let j = 0; j < 7; j++) p.rect(i * w + 2 + p.r() * (w - 4), p.r() * p.h, 1, 5 + p.r() * 16, shade(b, -.15));
      p.rect(i * w, 0, 1, p.h, shade(c, -.48)); p.rect(i * w + 1, 0, 1, p.h, shade(b, .14));
      p.rect(i * w + w / 2, 3, 2, 2, shade(c, -.55)); p.rect(i * w + w / 2, p.h - 6, 2, 2, shade(c, -.55));
    }
  },
  bricks(p, c) {
    p.fill(shade(c, -.42));
    for (let y = 0, j = 0; y < p.h; y += 8, j++) for (let x = (j % 2) * -8; x < p.w; x += 16) { const b = shade(c, -.12 + p.r() * .26); p.rect(x, y, 15, 7, b); p.rect(x, y, 15, 1, shade(b, .16)); }
  },
  tiles(p, c, o) {
    const n = o.n || 4, s = p.w / n, c2 = o.c2 || shade(c, -.28);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const b = (x + y) % 2 ? c : c2; p.rect(x * s, y * s, s, s, b); p.rect(x * s, y * s, s, 1, shade(b, .18)); p.rect(x * s, y * s, 1, s, shade(b, .1)); p.rect(x * s, y * s + s - 1, s, 1, shade(b, -.25)); }
  },
  stripes(p, c, o) { const n = o.n || 4, s = p.w / n / 2, c2 = o.c2 || shade(c, .16); p.fill(c); for (let i = 0; i < n; i++) { p.rect(i * 2 * s, 0, s, p.h, c2); p.rect(i * 2 * s, 0, 1, p.h, shade(c2, -.12)); } },
  dots(p, c, o) { p.fill(c); const c2 = o.c2 || shade(c, .4), n = o.n || 4, s = p.w / n; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) p.rect(x * s + (y % 2) * s / 2 + 2, y * s + 2, 3, 3, c2); },
  checks(p, c, o) { const n = o.n || 8, s = p.w / n, c2 = o.c2 || '#fff'; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) p.rect(x * s, y * s, s, s, (x + y) % 2 ? c : c2); },
  stone(p, c) { KINDS.noise(p, c); for (let i = 0; i < 6; i++) { let x = p.r() * p.w, y = p.r() * p.h; for (let j = 0; j < 9; j++) { p.px(x, y, shade(c, -.36)); x += p.r() * 3 - 1; y += p.r() * 2; } } },
  metal(p, c) { for (let y = 0; y < p.h; y++) { const k = Math.sin(y / p.h * Math.PI * 2) * .13; p.rect(0, y, p.w, 1, shade(c, k)); } p.speck(p.w * 2, [shade(c, .22), shade(c, -.16)]); for (const [x, y] of [[4, 4], [p.w - 6, 4], [4, p.h - 6], [p.w - 6, p.h - 6]]) p.rect(x, y, 2, 2, shade(c, -.42)); },
  brushed(p, c) { p.fill(c); for (let y = 0; y < p.h; y++) if (p.r() < .6) p.rect(p.r() * p.w * .6, y, p.w * (.2 + p.r() * .7), 1, shade(c, -.1 + p.r() * .24)); },
  knit(p, c) { p.fill(c); for (let y = 0; y < p.h; y += 2) for (let x = 0; x < p.w; x += 4) { p.px(x, y, shade(c, -.17)); p.px(x + 1, y + 1, shade(c, -.17)); p.px(x + 2, y, shade(c, .13)); if (p.r() < .1) p.px(x + 3, y, shade(c, .22)); } },
  cloth(p, c) { p.fill(c); p.speck(p.w * p.h * .1, [shade(c, -.09), shade(c, .08)]); for (let i = 0; i < 6; i++) { const x = p.r() * p.w; p.rect(x, 0, 2, p.h, shade(c, -.17)); p.rect(x + 2, 0, 1, p.h, shade(c, .1)); } },
  floral(p, c) { p.fill(c); p.speck(60, [shade(c, -.07)]); for (let i = 0; i < 15; i++) { const x = p.r() * p.w | 0, y = p.r() * p.h | 0; p.rect(x, y, 3, 3, '#d8707c'); p.px(x + 1, y + 1, '#a83c50'); p.px(x + 3, y + 2, '#5d8a4c'); p.px(x - 1, y + 3, '#5d8a4c'); } },
  hair(p, c) { p.fill(c); for (let i = 0; i < p.w * 1.5; i++) p.rect(p.r() * p.w, p.r() * p.h, 1, 8 + p.r() * 26, shade(c, -.26 + p.r() * .56)); },
  fur(p, c) { p.fill(c); for (let i = 0; i < p.w * p.h * .2; i++) p.rect(p.r() * p.w, p.r() * p.h, 1, 2, shade(c, -.2 + p.r() * .45)); },
  snow(p, c) { p.fill(c).speck(p.w * p.h * .14, [shade(c, -.07), shade(c, -.13), '#ffffff']); },
  water(p, c) { p.fill(c); for (let i = 0; i < 40; i++) p.rect(p.r() * p.w, p.r() * p.h, 4 + p.r() * 9, 1, shade(c, -.15 + p.r() * .5)); },
  glass(p, c) { p.fill(c); for (let i = 0; i < 3; i++) { const x = 6 + i * 20; p.line(x, 40, x + 24, 16, shade(c, .55), 2); } },
  leaves(p, c) { p.fill(shade(c, -.25)); for (let i = 0; i < 160; i++) p.rect(p.r() * p.w, p.r() * p.h, 2, 2, shade(c, -.2 + p.r() * .5)); },
  paper(p, c) { p.fill(c).speck(80, [shade(c, -.06)]); for (let y = 8; y < p.h; y += 7) p.rect(6, y, p.w - 12 - (p.r() * 18 | 0), 1, shade(c, -.42)); },
};
const texCache = new Map();
/** tex('planks',{c:'#8a5a34'}) - 64px texture painted by code. See KINDS for the names. */
export function tex(kind, o = {}) {
  const key = kind + JSON.stringify(o);
  if (!texCache.has(key)) {
    if (!KINDS[kind]) throw new Error(`unknown texture "${kind}". Use one of: ${Object.keys(KINDS).join(', ')}`);
    const p = new Pix(o.size || 64, o.size || 64, o.seed || kind); KINDS[kind](p, o.c || '#999999', o); texCache.set(key, p.tex());
  }
  return texCache.get(key);
}
const white = (() => { const p = new Pix(2, 2); p.fill('#ffffff'); return p.tex(); })();

// ---------- the one material ----------
export const G = {
  uRes: { value: new THREE.Vector2(270, 270) }, uSun: { value: new THREE.Vector3(-.35, .75, .6).normalize() },
  uSunC: { value: new THREE.Color(.48, .44, .36) }, uAmb: { value: new THREE.Color(.64, .62, .66) },
  uLamp: { value: new THREE.Vector4(0, 3, 0, 0) }, uLampC: { value: new THREE.Color(1, .8, .5) },
};
/** the size of the picture in its own big pixels */
export const setSize = (w, h) => G.uRes.value.set(w, h);
const VS = `
attribute vec3 aCol; uniform vec2 uRes, uScroll; uniform float uSnap, uAffine; varying vec3 vP, vUvw, vC;
void main(){
  vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vec4 c=projectionMatrix*viewMatrix*w;
  if(uSnap>0.&&c.w>0.){ vec2 g=uRes*.5*uSnap; c.xy=floor(c.xy/c.w*g+.5)/g*c.w; }
  vUvw=vec3(uv+uScroll,1.)*(uAffine>.5?c.w:1.); vC=aCol; gl_Position=c;
}`;
const FS = `
uniform sampler2D uMap; uniform float uHasMap,uLit,uAlpha,uFlashK; uniform vec3 uColor,uSun,uSunC,uAmb,uFlash,uLampC; uniform vec4 uLamp;
varying vec3 vP,vUvw,vC;
void main(){
  vec4 tx=uHasMap>.5?texture2D(uMap,vUvw.xy/vUvw.z):vec4(1.); if(tx.a<.5) discard;
  vec3 c=tx.rgb*uColor*vC, cr=cross(dFdx(vP),dFdy(vP)); float L=length(cr); vec3 n=L>0.?cr/L:vec3(0.,0.,1.);
  vec3 lit=uAmb+uSunC*max(dot(n,uSun),0.);
  if(uLamp.w>0.){ vec3 q=uLamp.xyz-vP; float r=length(q); lit+=uLampC*uLamp.w*max(dot(n,q/r),0.)/(1.+r*r*3.); }
  c=mix(c*mix(vec3(1.),lit,uLit),uFlash,uFlashK); gl_FragColor=vec4(c,uAlpha);
}`;
const col = c => { const a = rgb(c); return new THREE.Color().setRGB(a[0], a[1], a[2]); };
const toTex = t => !t ? null : t.isTexture ? t : typeof t === 'string' ? tex(t) : tex(t.kind || t[0], t[1] || t);
/** Options: c colour, tex texture, rep repeat, tint, lit 0..1, alpha, side 'double'|'back', affine, snap */
export function mat(o = {}) {
  const map = toTex(o.tex), see = (o.alpha ?? 1) < 1;
  const u = {
    ...G, uMap: { value: map || white }, uHasMap: { value: map ? 1 : 0 }, uColor: { value: col(map ? o.tint || '#ffffff' : o.c || '#ffffff') },
    uLit: { value: o.lit ?? 1 }, uAffine: { value: o.affine === false ? 0 : 1 }, uAlpha: { value: o.alpha ?? 1 }, uScroll: { value: new THREE.Vector2() },
    uSnap: { value: o.snap ?? 1 }, uFlash: { value: new THREE.Color(1, 1, 1) }, uFlashK: { value: 0 },
  };
  return new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: FS, transparent: see, depthWrite: !see, side: o.side === 'back' ? THREE.BackSide : o.side === 'double' ? THREE.DoubleSide : THREE.FrontSide });
}

// ---------- shapes ----------
export function prep(g) {
  if (g.index) g = g.toNonIndexed();
  const n = g.attributes.position.count, set = (k, a, s = 3) => g.setAttribute(k, new THREE.BufferAttribute(a, s));
  if (!g.attributes.aCol) set('aCol', new Float32Array(n * 3).fill(1));
  if (!g.attributes.uv) set('uv', new Float32Array(n * 2), 2);
  return g;
}
export function place(m, o) {
  if (o.at) m.position.set(...o.at);
  if (o.rot) m.rotation.set(o.rot[0] * D, o.rot[1] * D, o.rot[2] * D);
  if (o.s != null) typeof o.s === 'number' ? m.scale.setScalar(o.s) : m.scale.set(...o.s);
  if (o.name) m.name = o.name;
  return m;
}
export function mesh(g, o = {}) {
  g = prep(g);
  if (o.rep) { const [a, b] = Array.isArray(o.rep) ? o.rep : [o.rep, o.rep], U = g.attributes.uv; for (let i = 0; i < U.count; i++) U.setXY(i, U.getX(i) * a, U.getY(i) * b); }
  const m = new THREE.Mesh(g, mat(o)); m.userData.o = o; m.frustumCulled = false; return place(m, o);
}
export const box = (w, h, d, o) => mesh(new THREE.BoxGeometry(w, h, d), o);
export const cyl = (rt, rb, h, o = {}) => { const s = o.seg || 8; return mesh(new THREE.CylinderGeometry(rt, rb, h, s, o.rows || 1, !!o.open).rotateY(Math.PI / s), o); };
export const cone = (r, h, o = {}) => mesh(new THREE.ConeGeometry(r, h, o.seg || 6), o);
export const ball = (r, o = {}) => mesh(o.detail != null ? new THREE.IcosahedronGeometry(r, o.detail) : new THREE.SphereGeometry(r, o.seg || 8, o.rings || 6), o);
export const ring = (r, t, o = {}) => mesh(new THREE.TorusGeometry(r, t, o.sides || 4, o.seg || 10, (o.arc || 360) * D), o);
/** points [radius, y] from bottom to top */
export const lathe = (pts, o = {}) => { const s = o.seg || 10; return mesh(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(Math.max(p[0], .0001), p[1])), s, Math.PI / s), o); };
export const tube = (pts, r, o = {}) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), !!o.closed), o.n || pts.length * 3, r, o.sides || 5, !!o.closed), o);
/** flat outline [[x,y],...] pushed out to a depth */
export const extrude = (pts, d, o = {}) => mesh(new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(...p))), { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2), o);
export const plane = (w, h, o = {}) => mesh(new THREE.PlaneGeometry(w, h, o.sx || 1, o.sy || 1), o);
export const floor = (w, d, o = {}) => mesh(new THREE.PlaneGeometry(w, d, o.sx || 1, o.sy || 1).rotateX(-Math.PI / 2), o);
export function group(o, ...ch) {
  if (o && (o.isObject3D || Array.isArray(o))) { ch.unshift(o); o = {}; }
  const g = new THREE.Group(); ch.flat().filter(Boolean).forEach(c => g.add(c)); return place(g, o || {});
}
/** Rings joined into a body. rings: [y, halfWidth, halfDepth, zShift], angles in degrees (0 = front). */
export function loftGeo(rings, ang, { cap = true, low } = {}) {
  const pos = [], uv = [], n = ang.length, m = rings.length;
  const pt = (j, i) => { const [y, w, d, z = 0] = typeof rings[j] === 'function' ? rings[j](i % n) : rings[j]; const a = ang[i % n] * D; return [w * Math.sin(a), y, d * Math.cos(a) + z]; };
  const tri = (a, b, c, ua, ub, uc) => { pos.push(...a, ...b, ...c); uv.push(...ua, ...ub, ...uc); };
  for (let j = 0; j < m - 1; j++) for (let i = 0; i < n; i++) {
    const a = pt(j, i), b = pt(j, i + 1), c = pt(j + 1, i + 1), d = pt(j + 1, i), u0 = i / n, u1 = (i + 1) / n, v0 = j / (m - 1), v1 = (j + 1) / (m - 1);
    tri(a, b, d, [u0, v0], [u1, v0], [u0, v1]); tri(b, c, d, [u1, v0], [u1, v1], [u0, v1]);
  }
  if (cap) for (const j of [0, m - 1]) {
    const q = ang.map((_, i) => pt(j, i)), o = q.reduce((s, p) => s.map((v, k) => v + p[k] / n), [0, 0, 0]), v = j ? 1 : 0;
    for (let i = 0; i < n; i++) { const a = q[i], b = q[(i + 1) % n]; j ? tri(a, b, o, [i / n, v], [(i + 1) / n, v], [i / n, v]) : tri(b, a, o, [i / n, v], [(i + 1) / n, v], [i / n, v]); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2));
  return g;
}
export function planarUV(g, [x0, x1], [y0, y1]) {
  if (g.index) g = g.toNonIndexed(); const P = g.attributes.position, u = new Float32Array(P.count * 2);
  for (let i = 0; i < P.count; i++) { u[i * 2] = clamp((P.getX(i) - x0) / (x1 - x0), .01, .99); u[i * 2 + 1] = clamp((P.getY(i) - y0) / (y1 - y0), .01, .99); }
  g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); return g;
}

// ---------- effects ----------
const each = (o, f) => o.traverse(m => { if (m.isMesh && m.material.uniforms?.uLit) f(m.material.uniforms, m); });
export const flash = (o, c, v) => each(o, u => { const a = rgb(c); u.uFlash.value.setRGB(...a); u.uFlashK.value = clamp(v); });
export const recolor = (o, c) => each(o, u => { u.uColor.value.setRGB(...rgb(c)); });
export const glow = (o, v) => each(o, u => { u.uLit.value = 1 - clamp(v); });
export const fade = (o, v) => each(o, (u, m) => { u.uAlpha.value = clamp(v); m.material.transparent = v < 1; m.material.depthWrite = v >= 1; m.visible = v > .01; });
export const scroll = (o, x, y) => each(o, u => u.uScroll.value.set(x, y));

export const EMITTERS = [];
/** Particles that are a pure function of time. on: [start,end] seconds (or a function returning it). */
export function emitter(o) {
  const { at = [0, 0, 0], n = 24, life = 1, speed = 1, dir = [0, 1, 0], spread = .3, g = 0, size = .06, c = ['#ffffff'], seed = 5, on = [0, 1e9], grow = 0, lit = 0, shape = 'box', alpha = 1, spin = 4 } = o;
  const root = new THREE.Group(), cs = [].concat(c), ps = [];
  for (let i = 0; i < n; i++) {
    const op = { c: cs[i % cs.length], lit, alpha }, m = shape === 'ball' ? ball(size, { ...op, detail: 0 }) : shape === 'tri' ? mesh(new THREE.CircleGeometry(size, 3), { ...op, side: 'double' }) : box(size, size, size, op);
    m.visible = false; root.add(m); ps.push(m);
  }
  const api = {
    obj: root, on, at,
    update(t) {
      const [a, b] = typeof api.on === 'function' ? api.on() : api.on, base = typeof api.at === 'function' ? api.at(t) : api.at;
      ps.forEach((m, i) => {
        const ph = i / n * life, cyc = Math.floor((t - a + ph) / life), born = a - ph + cyc * life, age = t - born;
        if (born < a - 1e-6 || born > b || t < a) { m.visible = false; return; }
        const r = rng(seed * 991 + i * 37 + cyc * 7919), s = () => (r() - .5) * 2 * spread, v = speed * (.7 + r() * .6), vx = dir[0] + s(), vy = dir[1] + s(), vz = dir[2] + s();
        m.position.set(base[0] + vx * v * age, base[1] + vy * v * age - .5 * g * age * age, base[2] + vz * v * age);
        const q = age / life; m.scale.setScalar(Math.max(.001, (1 + grow * q) * (q > .7 ? (1 - q) / .3 : 1))); m.rotation.set(age * spin * r(), age * spin * r(), 0); m.visible = true;
      });
    },
  };
  EMITTERS.push(api); return api;
}
/** soft dark blob under things */
export function shadow(r, o = {}) {
  const p = new Pix(32, 32); for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const d = Math.hypot(x - 15.5, y - 15.5) / 15.5; if (d < 1 && (d < .72 || (x + y) % 2)) p.px(x, y, '#000000'); }
  return floor(r * 2, r * 2 * (o.flat || .7), { tex: p.tex(), lit: 0, alpha: o.alpha ?? .28, at: [0, .012, 0], affine: false, snap: 0, ...o });
}
