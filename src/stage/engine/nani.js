// nani.js - Nani herself: simple shapes, one 64px face texture, rigid joints.
// Copied from the author's Low Poly Nani engine. New for the game: hands that reach for real things in the room.
import { pleats, drape } from './cloth.js';
import { THREE, D, Pix, tex, rgb, shade, clamp, lerp, backOut, rng, box, cyl, ball, ring, tube, cone, group, mesh, loftGeo, planarUV, shadow } from './core.js';

const SK = '#e6b193', HAIR = '#a3a5ad', KNIT = '#a98fd0', PLUM = '#7a3c5e', TEAL = '#2f8f93', PINK = '#f08fb4', GOLD = '#e0b552';

// ---------- face: one 64 x 64 square, expressions are other squares ----------
const faces = new Map();
function faceTex(eyes, brow, mouth, look) {
  const key = [eyes, brow, mouth, look].join();
  if (faces.has(key)) return faces.get(key);
  const p = new Pix(64, 64, 'face'), s1 = shade(SK, .22), s2 = shade(SK, -.13), s3 = shade(SK, -.28), L = '#5b3228';
  p.fill(SK);
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
    const d = Math.abs(x - 31.5) / 32;
    if (d > .8 || (d > .66 && (x + y) % 2)) p.px(x, y, s2);
    else if (d < .3 && y > 4 && y < 20 && (x + y) % 2) p.px(x, y, s1);
    if (y > 58 && (x + y) % 2) p.px(x, y, s2);
  }
  // wrinkles and cheeks
  p.rect(24, 9, 16, 1, s2).rect(21, 13, 22, 1, s2);
  for (const m of [0, 1]) {
    const X = (x, w = 1) => m ? 64 - x - w : x;
    for (let i = 0; i < 26; i++) { const x = 7 + p.r() * 11, y = 39 + p.r() * 7; p.px(X(x | 0), y | 0, '#e58f86'); }
    p.rect(X(21), 41, 1, 3, s3).rect(X(20), 44, 1, 3, s3).rect(X(19), 47, 1, 2, s3);
    p.rect(X(5, 3), 28, 3, 1, s3).rect(X(5, 2), 31, 2, 1, s3).rect(X(6, 2), 34, 2, 1, s3);
    // eyes, centre 20 (and 44), y 30
    const c = m ? 44 : 20, lk = look * 2, blob = (hw, y, col) => p.rows(c, y, hw, col);
    if (eyes === 'open' || eyes === 'wide' || eyes === 'half') {
      const w = eyes === 'wide', hw = w ? [4, 6, 7, 7, 7, 7, 7, 7, 7, 6, 4] : [4, 6, 7, 7, 7, 7, 7, 6, 4], y0 = w ? 24 : 26;
      blob(hw.map(v => v + 1), y0 - 1, L); blob(hw, y0, '#fffaf0');
      blob([5, 5], y0 + hw.length - 1, s3);
      const iw = w ? 2 : 3, ih = w ? 5 : 7, iy = w ? 27 : 27;
      p.rect(c - iw + lk, iy, iw * 2, ih, '#2c1710').rect(c - iw + lk, iy + ih - 2, iw * 2, 1, '#7a4a2c').rect(c - iw + lk + 1, iy + 1, 2, 2, '#ffffff');
      if (eyes === 'half') { blob([5, 7, 8, 8, 8], y0 - 1, s2); p.rect(c - 8, y0 + 4, 16, 1, L); }
    } else if (eyes === 'closed') { p.rect(c - 7, 31, 14, 2, L).rect(c - 8, 30, 2, 1, L).rect(c + 6, 30, 2, 1, L); p.rect(c - 6, 27, 12, 1, s2); }
    else if (eyes === 'happy') { p.rect(c - 7, 31, 3, 3, L).rect(c - 5, 29, 3, 3, L).rect(c - 3, 28, 6, 2, L).rect(c + 2, 29, 3, 3, L).rect(c + 4, 31, 3, 3, L); }
    // brows
    const inn = m ? -1 : 1, by = { flat: 19, up: 15, angry: 20, sad: 18, one: m ? 14 : 20 }[brow] ?? 19;
    for (let i = -7; i < 7; i++) { const sl = brow === 'angry' ? i * inn * .4 : brow === 'sad' ? -i * inn * .38 : brow === 'up' ? -Math.abs(i) * -.18 : Math.abs(i) * .12; p.rect(c + i, by + sl, 1, 3, '#77747e'); }
  }
  // nose shading
  p.rect(29, 32, 1, 7, s2).rect(34, 32, 1, 7, s2).rect(28, 40, 8, 1, s3).rect(30, 41, 4, 1, s2);
  // mouth, centre 32, y 50
  const lip = '#b9545c', dk = '#451019', tg = '#d8636b', th = '#fff6e6';
  const M = {
    smile() { p.rect(24, 49, 16, 2, lip).rect(22, 47, 3, 2, L).rect(39, 47, 3, 2, L).rect(25, 51, 14, 1, L); },
    flat() { p.rect(24, 50, 16, 2, lip).rect(24, 50, 16, 1, L); },
    frown() { p.rect(26, 48, 12, 2, lip).rect(24, 49, 3, 2, L).rect(37, 49, 3, 2, L).rect(23, 51, 2, 2, L).rect(39, 51, 2, 2, L); },
    smirk() { p.rect(25, 50, 13, 2, lip).rect(37, 48, 4, 2, L).rect(40, 46, 2, 2, L).rect(25, 50, 12, 1, L); },
    small() { p.rows(32, 47, [5, 6, 6, 5], lip); p.rows(32, 48, [5, 5], dk); },
    mid() { p.rows(32, 45, [6, 8, 9, 9, 8, 6], lip); p.rows(32, 46, [6, 8, 8, 6], dk); p.rect(26, 46, 12, 1, th).rect(28, 49, 8, 1, tg); },
    wide() { p.rows(32, 44, [7, 9, 10, 10, 10, 10, 9, 8, 6], lip); p.rows(32, 45, [7, 9, 9, 9, 9, 8, 6], dk); p.rect(24, 45, 16, 2, th).rows(32, 49, [5, 7, 5], tg); },
    o() { p.rows(32, 44, [3, 5, 6, 6, 6, 6, 5, 3], lip); p.rows(32, 45, [3, 4, 5, 5, 4, 3], dk); },
    grin() { p.rows(32, 45, [11, 11, 10, 9, 7], lip); p.rows(32, 46, [10, 9, 8], th); p.rect(22, 44, 2, 2, L).rect(40, 44, 2, 2, L); for (let x = 25; x < 40; x += 4) p.rect(x, 46, 1, 3, '#d8c8b8'); },
  };
  (M[mouth] || M.flat)();
  const t = p.tex(); faces.set(key, t); return t;
}
/** face name -> eyes, brows, resting mouth */
export const FACES = {
  normal: ['open', 'flat', 'smile'], happy: ['happy', 'up', 'grin'], wide: ['wide', 'up', 'o'], shock: ['wide', 'sad', 'wide'], smug: ['half', 'one', 'smirk'],
  angry: ['open', 'angry', 'frown'], sad: ['open', 'sad', 'frown'], bored: ['half', 'flat', 'flat'], suspicious: ['half', 'angry', 'flat'], think: ['open', 'one', 'flat'], proud: ['closed', 'up', 'smirk'], excited: ['wide', 'up', 'grin'],
};

// ---------- poses. A hand is [x, y, z, ex, ey, ez]: where the palm goes, measured from the waist (shoulders .43 up, chin .66,
// eyes .93, top of head 1.2; x + is outward, z + is toward the viewer) and which way the elbow points. R is the arm on the RIGHT of the screen. ----------
const A = { rest: [.37, -.11, .1, .7, 0, -.7], hip: [.34, .04, .14, 1, 0, -.5], side: [.9, .46, .12, 0, -1, -.2], up: [.48, 1.02, .08, 1, 0, 0] };
export const POSES = {
  idle: { R: A.rest, L: A.rest },
  hips: { R: A.hip, L: A.hip, head: [0, 0, 4] },
  explain: { R: [.38, .3, .44, .7, -1, -.2], L: [.38, .3, .44, .7, -1, -.2], torso: [4, 0, 0] },
  point_right: { R: A.side, L: A.hip, hr: 'point', torso: [0, 10, -5], head: [0, 20, 0], x: .03 },
  point_left: { L: A.side, R: A.hip, hl: 'point', torso: [0, -10, 5], head: [0, -20, 0], x: -.03 },
  point_up: { R: [.42, 1.05, .12, 1, -.2, 0], L: A.hip, hr: 'point', head: [-8, 0, -4] },
  point_cam: { R: [.16, .46, .66, .8, -1, 0], L: A.hip, hr: 'point', torso: [6, -10, 0], head: [2, 4, 0] },
  wave: { R: [.6, .84, .16, .7, -1, 0], L: A.hip, head: [0, 0, -8], anim: 'wave' },
  cheer: { R: A.up, L: A.up, y: .06, head: [-8, 0, 0], anim: 'bounce' },
  shrug: { R: [.6, .44, .28, .2, -1, -.2], L: [.6, .44, .28, .2, -1, -.2], head: [4, 0, 12], y: .03 },
  think: { R: [.06, .63, .34, .6, -1, .2], L: [-.1, .2, .36, 1, -.4, .1], hr: 'fist', head: [-6, 12, 8] },
  crossed: { R: [-.13, .33, .35, 1, -.5, .2], L: [-.13, .22, .39, 1, -.5, .2], head: [4, 0, 0] },
  facepalm: { R: [.05, .88, .4, .8, -.8, .2], L: A.rest, head: [16, 0, -6], torso: [6, 0, 0] },
  scold: { R: [.26, .62, .46, .8, -1, 0], L: A.hip, hr: 'point', torso: [6, -4, 0], head: [4, 0, -4], anim: 'wag' },
  present_right: { R: [.74, .34, .32, .1, -1, -.3], L: A.rest, torso: [0, 8, -3], head: [0, 14, 0] },
  present_left: { L: [.74, .34, .32, .1, -1, -.3], R: A.rest, torso: [0, -8, 3], head: [0, -14, 0] },
  present_both: { R: [.7, .36, .34, .1, -1, -.3], L: [.7, .36, .34, .1, -1, -.3], head: [-4, 0, 0] },
  lean_in: { R: [.36, -.12, .24, 1, 0, -.3], L: [.36, -.12, .24, 1, 0, -.3], torso: [18, 0, 0], head: [-10, 0, 0], z: .2 },
  gasp: { R: [.3, .8, .26, .9, -1, .1], L: [.3, .8, .26, .9, -1, .1], head: [-4, 0, 0], torso: [-6, 0, 0], y: .04 },
  flex: { R: [.52, .82, .08, 1, -.3, 0], L: [.52, .82, .08, 1, -.3, 0], hr: 'fist', hl: 'fist', head: [0, 0, 6] },
  hold: { R: [.14, .24, .46, 1, -.7, 0], L: [.14, .24, .46, 1, -.7, 0], head: [10, 0, 0] },
  sleep: { R: A.rest, L: A.rest, torso: [12, 0, 6], head: [24, 0, 14] },
  dance: { R: [.6, .6, .2, .6, -.8, 0], L: [.6, .6, .2, .6, -.8, 0], anim: 'dance' },
  look_up: { R: A.rest, L: A.rest, head: [-24, 0, 0], torso: [-4, 0, 0] },
  look_down: { R: A.hip, L: A.hip, head: [24, 0, 0], torso: [10, 0, 0] },
  run: { R: [.3, .22, .2, .6, -.3, -1], L: [.3, .22, .2, .6, -.3, -1], torso: [12, 0, 0], anim: 'run' },
  star: { R: [.86, .6, .05, 0, -1, 0], L: [.86, .6, .05, 0, -1, 0], head: [-8, 0, 0], y: .1 },
  listen: { R: [.4, .93, .1, 1, -.3, -.2], L: A.hip, torso: [8, -8, -4], head: [2, -16, -12] },
  ready: { R: [.36, .07, .33, .9, -.6, -.3], L: [.36, .07, .33, .9, -.6, -.3], head: [5, 0, 0], torso: [4, 0, 0] },
  work: { R: [.3, .16, .4, .8, -1, -.2], L: [.3, .16, .4, .8, -1, -.2], head: [12, 0, 0], torso: [5, 0, 0] },
};
const Z3 = [0, 0, 0];
const flat = n => { const p = POSES[n]; if (!p) throw new Error(`unknown pose "${n}". Use one of: ${Object.keys(POSES).join(', ')}`); return [...(p.R || A.rest), ...(p.L || A.rest), ...(p.torso || Z3), ...(p.head || Z3), p.x || 0, p.y || 0, p.z || 0]; };

const HR = [[0, .11, .12, .05], [.07, .21, .195, .03], [.19, .28, .24, .01], [.34, .29, .255, 0], [.47, .27, .24, -.01], [.56, .195, .175, -.015], [.60, .09, .09, -.02]];
const ANG = [-36, 36, 74, 108, 145, 215, 252, 286];
const prof = y => { for (let i = 0; i < HR.length - 1; i++) if (y <= HR[i + 1][0]) { const t = clamp((y - HR[i][0]) / (HR[i + 1][0] - HR[i][0])); return HR[i].map((v, k) => lerp(v, HR[i + 1][k], t)); } return HR.at(-1); };

export class Nani {
  constructor() {
    const J = this.j = {}, knit = { tex: tex('knit', { c: KNIT }), rep: [1, 1] };
    this.root = group({ name: 'nani' });
    this.body = group({}); this.root.add(this.body); this.shadow = shadow(.55); this.root.add(this.shadow);
    // legs and slippers
    for (const s of [-1, 1]) {
      const leg = group({ at: [s * .13, .3, 0] }, cyl(.062, .06, .24, { c: SK, seg: 6, at: [0, -.12, 0] }), box(.19, .11, .33, { tex: tex('fur', { c: PINK }), at: [0, -.245, .06] }), ball(.05, { c: '#ffffff', detail: 0, at: [0, -.18, .19] }));
      J[s > 0 ? 'legR' : 'legL'] = leg; this.body.add(leg);
    }
    this.skirt = mesh(loftGeo([[.2, .43, .36], [.5, .36, .3], [.86, .265, .21]], [22, 67, 112, 157, 202, 247, 292, 337]), { tex: tex('cloth', { c: PLUM }) }); this.body.add(this.skirt);
    // torso with cardigan and blouse painted on
    const T = J.torso = group({ at: [0, .82, 0] }); this.body.add(T);
    const front = new Pix(64, 64, 'cardi'), k = tex('knit', { c: KNIT }).image; front.x.drawImage(k, 0, 0);
    const fl = tex('floral', { c: '#f3e8cd' }).image;
    for (let y = 0; y < 64; y++) { const hw = y < 22 ? 13 - y * .3 : 6.5 + (y - 22) * .05; front.x.drawImage(fl, 32 - hw, y, hw * 2, 1, 32 - hw, y, hw * 2, 1); front.rect(32 - hw - 3, y, 3, 1, shade(KNIT, y % 2 ? -.3 : -.22)).rect(32 + hw, y, 3, 1, shade(KNIT, y % 2 ? -.3 : -.22)); }
    for (let y = 20; y < 62; y += 10) front.rect(31, y, 2, 2, '#b9925a');
    front.rect(22, 3, 8, 4, '#fffaf0').rect(34, 3, 8, 4, '#fffaf0').rect(24, 7, 5, 2, '#fffaf0').rect(35, 7, 5, 2, '#fffaf0');
    for (let x = 0; x < 64; x += 2) if (x < 25 || x > 38) front.rect(x, 57, 1, 7, shade(KNIT, -.3));
    for (const x of [6, 46]) front.rect(x, 40, 13, 1, shade(KNIT, -.36)).rect(x, 40, 1, 12, shade(KNIT, -.26)).rect(x + 12, 40, 1, 12, shade(KNIT, -.26));
    const body = [[-.06, .315, .255], [0, .33, .265], [.2, .315, .25], [.38, .28, .215], [.5, .215, .165], [.55, .11, .1]];
    this.top = mesh(planarUV(loftGeo(body, [-30, 30, 72, 108, 150, 210, 252, 288]), [-.33, .33], [-.06, .55]), { tex: front.tex() }); T.add(this.top); this.sleeves = [];
    T.add(cyl(.085, .095, .12, { c: shade(SK, -.08), seg: 6, at: [0, .58, 0] }));
    // arms
    for (const s of [-1, 1]) {
      const K = s > 0 ? 'R' : 'L';
      const hand = group({ at: [0, -.29, 0] });
      const palm = box(.115, .13, .075, { c: SK, at: [0, -.06, 0] }), thumb = box(.038, .08, .05, { c: shade(SK, -.06), at: [-s * .072, -.045, .02], rot: [0, 0, -s * 24] });
      const fist = box(.12, .1, .1, { c: SK, at: [0, -.05, 0] }), finger = box(.04, .14, .042, { c: shade(SK, .05), at: [0, -.155, .01] });
      hand.add(palm, thumb, fist, finger); hand.userData = { palm, thumb, fist, finger };
      const low = cyl(.08, .068, .28, { ...knit, seg: 6, at: [0, -.13, 0] }), cuff = cyl(.08, .08, .05, { c: shade(KNIT, -.25), seg: 6, at: [0, -.255, 0] }), cap = ball(.1, { ...knit, detail: 0 }), up = cyl(.094, .08, .32, { ...knit, seg: 6, at: [0, -.15, 0] }), elb = ball(.08, { ...knit, detail: 0, at: [0, -.3, 0] });
      const fore = group({ at: [0, -.3, 0] }, low, cuff, hand), arm = group({ at: [s * .262, .43, 0] }, cap, up, elb, fore); this.sleeves.push({ low, cuff, cap, up, elb, fore, arm });
      J['arm' + K] = arm; J['fore' + K] = fore; J['hand' + K] = hand; T.add(arm);
    }
    // head
    const H = J.head = group({ at: [0, .61, 0] }); T.add(H);
    this.face = mesh(planarUV(loftGeo(HR, ANG), [-.3, .3], [0, .6]), { tex: faceTex('open', 'flat', 'smile', 0), affine: false }); H.add(this.face);
    H.add(cone(.05, .1, { c: shade(SK, -.04), seg: 4, at: [0, .235, .225], rot: [-14, 45, 0], s: [1, 1, .8] }));
    const low = [.475, .475, .3, .16, .04, .04, .16, .3], hairT = tex('hair', { c: HAIR });
    H.add(mesh(loftGeo([0, .3, .62, .86, 1].map(s => i => { const y = lerp(low[i], .625, s), q = prof(Math.min(y, .6)), g = s === 1 ? .2 : 1.09; return [y + (s === 1 ? .015 : 0), q[1] * g + (s === 1 ? 0 : .012), q[2] * g + (s === 1 ? 0 : .012), q[3] - .006]; }), ANG, { cap: true }), { tex: hairT }));
    for (const s of [-1, 1]) H.add(box(.17, .075, .06, { tex: hairT, at: [s * .1, .505, .21], rot: [-20, s * 14, s * -20] }));
    J.bun = group({ at: [0, .7, -.08] }, ball(.155, { tex: hairT, detail: 1, s: [1.08, .92, 1] }), ring(.1, .03, { c: PINK, at: [0, -.1, 0], rot: [90, 0, 0], sides: 4, seg: 8 }),
      group({ rot: [0, 0, 58] }, box(.022, .52, .022, { c: '#d9b27c' }), ball(.036, { c: TEAL, detail: 0, at: [0, .27, 0] })), group({ rot: [0, 0, -58], at: [0, 0, .02] }, box(.022, .52, .022, { c: '#d9b27c' }), ball(.036, { c: PINK, detail: 0, at: [0, .27, 0] })));
    H.add(J.bun);
    // glasses
    for (const s of [-1, 1]) H.add(ring(.098, .0125, { c: GOLD, lit: .55, sides: 4, seg: 10, at: [s * .116, .318, .236], rot: [0, s * 6, 18] }), box(.012, .012, .24, { c: GOLD, at: [s * .245, .33, .12], rot: [0, s * 14, 0] }));
    H.add(box(.05, .014, .014, { c: GOLD, lit: .55, at: [0, .33, .244] }));
    // headset
    H.add(ring(.335, .03, { c: '#2a2a33', sides: 4, seg: 10, arc: 180, at: [0, .32, -.02], s: [1, 1.02, 1.5] }));
    for (const s of [-1, 1]) H.add(cyl(.12, .12, .07, { c: '#23232b', seg: 8, at: [s * .315, .29, -.01], rot: [0, 0, 90] }), cyl(.092, .105, .05, { c: TEAL, seg: 8, at: [s * .368, .29, -.01], rot: [0, 0, s * -90] }));
    this.led = box(.02, .05, .05, { c: '#7dffb8', lit: 0, at: [.398, .29, -.01] }); H.add(this.led);
    H.add(tube([[.34, .21, .02], [.32, .1, .16], [.2, .055, .27]], .013, { c: '#23232b', sides: 4, n: 5 }), box(.055, .04, .04, { c: '#23232b', at: [.185, .055, .275] }));
  }
  /** dress({ c, border, blouse }) - saree with a bindi, bangles and jasmine in her bun, instead of the cardigan */
  dress({ c = '#c2266b', border = '#ffcf4a', blouse = '#1f7a66' } = {}) {
    const put = (m, t, col) => { const u = m.material.uniforms; u.uHasMap.value = t ? 1 : 0; if (t) u.uMap.value = t; u.uColor.value.setRGB(...rgb(col || '#ffffff')); }, bl = tex('cloth', { c: blouse }), T = this.j.torso;
    this.body.remove(this.skirt); this.skirt = mesh(loftGeo([[.07, .39, .33], [.45, .345, .285], [.88, .275, .22]], [22, 67, 112, 157, 202, 247, 292, 337]), { tex: pleats(c, border), rep: [2, 1] }); this.body.add(this.skirt);
    put(this.top, drape(c, border, blouse, SK)); T.add(box(.17, .05, .36, { c, at: [.17, .505, -.01], rot: [0, 0, -30] }), box(.03, .055, .365, { c: border, at: [.105, .54, -.01], rot: [0, 0, -30] }), box(.24, .62, .04, { tex: pleats(c, border), at: [.17, .22, -.27], rot: [-6, 0, 0] }));
    for (const s of this.sleeves) { put(s.cap, bl); put(s.up, null, SK); put(s.elb, null, SK); put(s.low, null, SK); put(s.cuff, null, border); s.arm.add(cyl(.102, .1, .15, { tex: bl, seg: 6, at: [0, -.08, 0] }), cyl(.104, .104, .025, { c: border, seg: 6, at: [0, -.155, 0] })); s.fore.add(cyl(.083, .083, .022, { c: '#d3303a', seg: 6, at: [0, -.212, 0] }), cyl(.083, .083, .022, { c: '#2fae6a', seg: 6, at: [0, -.18, 0] })); }
    this.j.head.add(cyl(.021, .021, .014, { c: '#c4161f', lit: .35, seg: 8, at: [0, .432, .238], rot: [90, 0, 0] })); this.j.bun.add(ring(.165, .036, { tex: tex('fur', { c: '#fff9e2' }), seg: 10, sides: 5, at: [0, -.075, 0], rot: [84, 0, 0] }));
  }
  update(t, s) {
    const a = flat(s.from), b = flat(s.to), k = backOut((t - s.since) / .3), v = a.map((x, i) => lerp(x, b[i], k)), P = POSES[s.to], J = this.j;
    const q = Math.sin(t * 2.1), an = P.anim, w = clamp((t - s.since) / .3);
    const V = (x, y, z) => new THREE.Vector3(x, y, z);
    // The body goes first, so that the hands can aim at things in the room.
    const nod = s.nod || 0, sway = an === 'dance' ? Math.sin(t * 8) * 8 : 0, shake = s.shake || 0;
    J.torso.rotation.set((v[12] + nod * 2 + (s.lean || 0)) * D, (v[13] + Math.sin(t * 1.1) * 1.5) * D, (v[14] + sway) * D); J.torso.scale.set(1, 1 + q * .007, 1);
    const hop = clamp(1 - Math.abs((t - s.since) / .3 * 2 - 1)) * .05 * (t >= s.since && t < s.since + .3 ? 1 : 0), bob = an === 'bounce' ? Math.abs(Math.sin(t * 7)) * .12 * w : an === 'dance' ? Math.abs(Math.sin(t * 8)) * .05 : an === 'run' ? Math.abs(Math.sin(t * 16)) * .07 : 0;
    this.body.position.set(v[18] + Math.sin(t * 90) * .012 * shake, v[19] + hop + bob, v[20]);
    this.root.position.set(s.x || 0, s.y || 0, s.z || 0); this.root.rotation.y = (s.r || 0) * D;
    J.torso.updateWorldMatrix(true, false);
    /** s.hands = { R: { at: Vector3 in the room, k: 0..1 } } */
    const arm = (K, o, sg) => { // two-bone reach: upper arm .30, forearm to palm .35
      let [x, y, z, ex, ey, ez] = v.slice(o, o + 6); const ph = sg > 0 ? 0 : Math.PI; y += q * .006;
      if (an === 'wave' && K === 'R') x += Math.sin(t * 13) * .13 * w; if (an === 'wag' && K === 'R') x += Math.sin(t * 15) * .06 * w;
      if (an === 'bounce') y += Math.sin(t * 14 + ph) * .05 * w; if (an === 'dance') y += Math.sin(t * 8 + ph) * .34 * w; if (an === 'run') { z += Math.sin(t * 16 + ph) * .3 * w; y += Math.cos(t * 16 + ph) * .1 * w; }
      const to = V(sg * x, y, z), h1 = s.hands?.[K]; if (h1?.k > 0) { to.lerp(J.torso.worldToLocal(h1.at.clone()), h1.k); ex = lerp(ex, .7, h1.k); ey = lerp(ey, -1, h1.k); ez = lerp(ez, -.3, h1.k); }
      const m = J['arm' + K], a = .3, b = .35, d = to.sub(m.position); let len = d.length(); const dir = d.divideScalar(len || 1); len = clamp(len, .1, a + b - .004);
      const ca = clamp((a * a + len * len - b * b) / (2 * a * len), -1, 1), pole = V(sg * ex, ey, ez); pole.addScaledVector(dir, -pole.dot(dir)); if (pole.lengthSq() < 1e-6) pole.set(0, -1, .01); pole.normalize();
      const U = dir.clone().multiplyScalar(ca).addScaledVector(pole, Math.sqrt(1 - ca * ca)), F = dir.clone().multiplyScalar(len).addScaledVector(U, -a).normalize(), ce = clamp(F.dot(U), -1, 1);
      let Zv = F.clone().addScaledVector(U, -ce); if (Zv.lengthSq() < 1e-5) Zv = pole.clone().negate(); Zv.normalize(); const Y = U.clone().negate(), X = Y.clone().cross(Zv);
      m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Zv)); J['fore' + K].rotation.x = -Math.acos(ce);
      const h = J['hand' + K].userData, st = h1?.k > .5 ? 'fist' : P['h' + K.toLowerCase()] || 'open';
      h.palm.visible = h.thumb.visible = st === 'open'; h.fist.visible = st !== 'open'; h.finger.visible = st === 'point';
    };
    arm('R', 0, 1); arm('L', 6, -1);
    J.head.rotation.set((v[15] + nod * 9 + Math.sin(t * 1.7) * 1.2) * D, (v[16] + Math.sin(t * .9) * 2.4 + (s.no || 0) * Math.sin(t * 14) * 16) * D, (v[17] + Math.sin(t * 1.3 + 1) * 1.6 - sway) * D);
    J.bun.rotation.set(nod * .12, 0, Math.sin(t * 3.1) * .03);
    for (const [L, sg] of [[J.legR, 0], [J.legL, Math.PI]]) L.rotation.x = an === 'run' ? Math.sin(t * 16 + sg) * .8 : 0;
    // face: talk level picks the mouth, otherwise the resting mouth of the expression
    const F = FACES[s.face] || FACES.normal; if (s.face && !FACES[s.face]) throw new Error(`unknown face "${s.face}". Use one of: ${Object.keys(FACES).join(', ')}`);
    const e = s.talk || 0, mouth = e > .62 ? 'wide' : e > .34 ? 'mid' : e > .13 ? 'small' : F[2];
    let eyes = F[0]; if (s.eyes) eyes = s.eyes; const bk = Math.floor(t / 2.9), r = rng(bk * 77 + 5), bt = bk * 2.9 + r() * 2.4; if (!s.eyes && t > bt && t < bt + .13 && eyes !== 'happy') eyes = 'closed';
    this.face.material.uniforms.uMap.value = faceTex(eyes, F[1], mouth, clamp(Math.round(s.look || 0), -1, 1));
    this.led.visible = Math.sin(t * 5) > -.6;
    this.shadow.position.y = .012 - (s.y || 0);
  }
}
