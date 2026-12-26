// kitchen.js - the room and everything in it. Nothing here moves by itself; stage.js does the moving.
import { THREE, G, Pix, rgb, tex, shade, mixc, clamp, box, cyl, cone, ball, ring, lathe, plane, floor, group, mesh, emitter, shadow, recolor } from './engine/core.js';

export const TOP = .84; // height of the counter
const AT = (p, r = [0, 0, 0]) => ({ p, r });

/** Where each thing stands, for each place the rules know. */
export const SPOTS = {
  pan: { shelf: AT([-.8, 1.335, -.2], [0, 150, 0]), stove: AT([-.24, .957, .5]), table: AT([-.02, TOP, .66]) },
  cup: { shelf: AT([.66, 1.755, -.2]), table: AT([.42, TOP, .6]) },
  strainer: { shelf: AT([.88, 1.765, -.2], [0, 40, 0]), cup: AT([.42, 1.035, .6]), table: AT([.72, TOP + .06, .52]) },
  milk: { shelf: AT([.64, 1.335, -.2]) }, water: { shelf: AT([.9, 1.335, -.2]) },
  tea: { shelf: AT([-.62, 1.755, -.2]) }, sugar: { shelf: AT([-.8, 1.755, -.2]) }, cardamom: { shelf: AT([-.96, 1.755, -.2]) }, ginger: { shelf: AT([-1.0, 1.335, -.14]) },
  ladle: { shelf: AT([.74, TOP + .06, .34], [0, 0, -8]) },
};

/** Many small plain-coloured shapes become one, which phones draw much faster. */
export function bake(g) {
  g.updateMatrixWorld(true);
  const back = g.matrixWorld.clone().invert(), pos = [], cols = [], gone = [];
  g.traverse((m) => {
    if (!m.isMesh || m.material.uniforms.uHasMap.value || m.material.transparent || m.material.uniforms.uLit.value !== 1) return;
    const geo = m.geometry.clone().applyMatrix4(back.clone().multiply(m.matrixWorld)), a = geo.attributes.position.array, c = m.material.uniforms.uColor.value;
    for (let i = 0; i < a.length; i += 3) { pos.push(a[i], a[i + 1], a[i + 2]); cols.push(c.r, c.g, c.b); }
    gone.push(m);
  });
  gone.forEach((m) => m.removeFromParent());
  if (pos.length) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); geo.setAttribute('aCol', new THREE.BufferAttribute(new Float32Array(cols), 3));
    g.add(mesh(geo, {}));
  }
  return g;
}

/** What is in the pan or cup, as a colour. */
export function brew(c, boiled) {
  const wet = c.milk + c.water; if (!wet) return '#ffffff';
  const base = mixc('#9fd4ee', '#fbf6ea', c.milk / wet), strong = clamp(c.tea / (wet * 4));
  return c.tea ? mixc(base, c.milk ? mixc('#c98a4e', '#8a4a22', strong) : '#7a3010', boiled ? .62 + .38 * strong : .16 + .3 * strong) : base;
}

function sky(night) {
  const p = new Pix(64, 48, night ? 'night' : 'day');
  for (let y = 0; y < 48; y++) p.rect(0, y, 64, 1, night ? mixc('#0b1036', '#33407e', y / 48) : mixc('#58b4ee', '#d9f2ff', y / 40));
  if (night) { p.speck(34, ['#ffffff', '#9fb0ff']); p.disc(48, 12, 5, 5, '#fff3c4').disc(46, 11, 4, 4, '#141b4a'); }
  else { p.disc(50, 11, 5, 5, '#fff2a8'); for (const [x, y] of [[8, 9], [30, 16]]) p.rect(x, y, 12, 3, '#ffffff').rect(x + 3, y - 2, 6, 2, '#ffffff'); }
  p.disc(14, 50, 22, 14, night ? '#1c2f4c' : '#6cbf62').disc(48, 52, 26, 14, night ? '#16263f' : '#54a851');
  for (const x of [9, 26, 41, 57]) { p.rect(x, 34, 1, 6, night ? '#0e1a2c' : '#7a5233'); p.disc(x, 33, 3, 3, night ? '#1a3a44' : '#3f8f4a'); }
  return p.tex();
}

function label(text, c, bg) { const p = new Pix(64, 64, text); p.fill(bg).speck(60, [shade(bg, -.05)]); p.rect(0, 14, 64, 26, c).text(text, 32, 28, '#ffffff', 'bold 19px Arial'); return p.tex(); }
export const jar = (inside, lid, h = .15) => { const g = group({}, cyl(.072, .066, h, { c: inside, seg: 8, at: [0, h / 2, 0] }), cyl(.05, .05, .012, { c: '#fff6e2', seg: 8, at: [0, h + .004, 0] })); bake(g); g.lid = cyl(.078, .078, .04, { c: lid, seg: 8, at: [0, h + .02, 0] }); g.add(g.lid); return g; };

/** Builds the room into the scene and hands back the parts that move. */
export function buildKitchen(scene) {
  const K = {}, put = (name, o) => { K[name] = o; scene.add(o); return o; };

  // walls, window, clock
  scene.add(floor(8, 3.4, { tex: tex('tiles', { c: '#f2ead8', c2: '#d98a6a', n: 4 }), rep: [4, 2], at: [0, 0, -.2], affine: false }));
  scene.add(plane(8, 4.4, { tex: tex('tiles', { c: '#a8d8cf', c2: '#bfe5dc', n: 4 }), rep: [5, 2.75], at: [0, 2.2, -1.6], affine: false }));
  scene.add(plane(8, .16, { tex: tex('checks', { c: '#e2603f', c2: '#fff3dc', n: 4 }), rep: [22, .45], at: [0, 1.22, -1.59], affine: false, lit: .7 }));
  const frame = bake(group({ at: [0, 2.12, -1.56] }, box(1.76, .09, .07, { c: '#f6f0e2', at: [0, .62, 0] }), box(1.86, .1, .16, { c: '#f6f0e2', at: [0, -.62, .04] }), box(.09, 1.3, .07, { c: '#f6f0e2', at: [-.86, 0, 0] }), box(.09, 1.3, .07, { c: '#f6f0e2', at: [.86, 0, 0] }), box(.05, 1.2, .05, { c: '#f6f0e2' })));
  scene.add(frame, plane(1.68, 1.2, { tex: sky(false), lit: 0, at: [0, 2.12, -1.585], affine: false }));
  put('night', plane(1.68, 1.2, { tex: sky(true), lit: 0, alpha: .999, at: [0, 2.12, -1.58], affine: false }));
  const flowers = []; for (let i = 0; i < 30; i++) { const u = i / 29, x = -1.75 + u * 3.5; flowers.push(ball(.062, { c: ['#ff9a1f', '#ffc21f'][i % 2], detail: 0, at: [x, 2.98 - Math.abs(Math.sin(u * Math.PI * 3)) * .2, -1.5] })); }
  scene.add(bake(group({}, ...flowers)));
  const clock = put('clock', group({ at: [1.25, 2.15, -1.56] }, cyl(.21, .21, .05, { c: '#c2362f', seg: 16, rot: [90, 0, 0] }), cyl(.175, .175, .06, { c: '#fffaf0', seg: 16, rot: [90, 0, 0] })));
  for (let i = 0; i < 12; i += 3) clock.add(box(.02, .04, .01, { c: '#4a3a3a', at: [Math.sin(i / 6 * Math.PI) * .145, Math.cos(i / 6 * Math.PI) * .145, .035] }));
  bake(clock);
  clock.big = group({ at: [0, 0, .045] }, box(.018, .13, .01, { c: '#2a2a33', at: [0, .06, 0] })); clock.small = group({ at: [0, 0, .04] }, box(.024, .085, .01, { c: '#2a2a33', at: [0, .04, 0] })); clock.add(clock.big, clock.small);

  // racks left and right, the counter and the stove
  for (const s of [-1, 1]) scene.add(bake(group({ at: [s * .82, 0, -.2] }, ...[1.315, 1.735].map((y) => box(.64, .035, .27, { c: '#c98a4a', at: [0, y, 0] })), ...[-.3, .3].map((x) => box(.035, 2.12, .035, { c: '#8a5a30', at: [x, 1.06, -.11] })), ...[1.3, 1.72].map((y) => box(.64, .02, .015, { c: '#a86c36', at: [0, y, .135] })))));
  const cloth = new Pix(64, 32, 'cloth'); cloth.fill('#c2266b').rect(0, 0, 64, 5, '#ffcf4a').rect(0, 26, 64, 6, '#ffcf4a'); for (let x = 4; x < 64; x += 12) cloth.disc(x + 2, 15, 3, 4, '#ffcf4a').rect(x + 1, 13, 2, 4, '#c2266b').rect(x, 28, 4, 2, '#c2266b');
  scene.add(box(5, .05, .78, { tex: tex('stone', { c: '#f3efe6' }), rep: [6, 1], at: [0, TOP - .025, .62] }), box(4.9, .8, .7, { tex: tex('planks', { c: '#e0944a' }), rep: [5, 1], at: [0, .4, .62] }), plane(4.9, .26, { tex: cloth.tex(), rep: [9, 1], at: [0, TOP - .18, .985], affine: false }));
  const S = SPOTS.pan.stove.p, prongs = [0, 90, 180, 270].map((a) => box(.12, .02, .022, { c: '#1f1f26', at: [Math.cos(a * Math.PI / 180) * .12, .102, Math.sin(a * Math.PI / 180) * .12], rot: [0, -a, 0] }));
  scene.add(bake(group({ at: [S[0], TOP, S[2]] }, box(.56, .06, .42, { c: '#3a3d49', at: [0, .035, 0] }), box(.52, .012, .38, { c: '#dfe5ea', at: [0, .07, 0] }), cyl(.075, .085, .02, { c: '#2a2a33', seg: 10, at: [0, .082, 0] }), ...prongs)));
  put('knob', group({ at: [S[0], TOP + .035, S[2] + .215] }, cyl(.032, .032, .035, { c: '#e2603f', seg: 8, rot: [90, 0, 0] }), box(.012, .05, .02, { c: '#fff6e2', at: [0, 0, .02] })));
  const fire = []; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; fire.push(cone(.018, .055, { c: i % 2 ? '#3fa2ff' : '#86d3ff', seg: 4, at: [Math.cos(a) * .088, .026, Math.sin(a) * .088] })); }
  put('fire', bake(group({ at: [S[0], TOP + .09, S[2]] }, ...fire))); K.fire.children[0].material.uniforms.uLit.value = 0;

  // things she can pick up. grip: where the hand goes. lip: where it pours from.
  const steel = tex('brushed', { c: '#ccd4dc' }), pan = put('pan', group({}, lathe([[.001, 0], [.165, 0], [.19, .03], [.192, .15], [.202, .156], [.18, .156], [.176, .03], [.001, .014]], { tex: steel, seg: 14, side: 'double' }), box(.24, .032, .045, { c: '#2a2a33', at: [-.31, .128, 0] })));
  Object.assign(pan, { grip: [-.36, .13, 0], lip: [.19, .15, 0], side: 'L' });
  pan.liquid = cyl(.175, .175, .01, { c: '#ffffff', seg: 14 }); pan.leaves = specks(.15, 16); pan.froth = bake(group({}, ...bubbles(.14, 15, 3))); pan.add(pan.liquid, pan.leaves, pan.froth);
  const cup = put('cup', group({}, cyl(.064, .05, .165, { c: '#d8f0f6', alpha: .4, seg: 10, at: [0, .085, 0] }), ring(.063, .006, { c: '#ffffff', lit: .3, sides: 4, seg: 10, at: [0, .166, 0], rot: [90, 0, 0] }), cyl(.052, .052, .012, { c: '#cfe8ee', seg: 10, at: [0, .008, 0] })));
  Object.assign(cup, { grip: [.075, .08, .02], lip: [-.06, .165, 0], side: 'R' });
  cup.liquid = cyl(.057, .046, .13, { c: '#ffffff', seg: 10 }); cup.leaves = specks(.045, 9); cup.add(cup.liquid, cup.leaves);
  put('strainer', Object.assign(group({}, ring(.074, .009, { c: '#9aa3ad', sides: 4, seg: 10, rot: [90, 0, 0] }), mesh(new THREE.SphereGeometry(.07, 8, 4, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), { tex: tex('checks', { c: '#dfe5ea', c2: '#8a919c', n: 16 }), side: 'double' }), box(.2, .014, .022, { c: '#e2603f', at: [.17, .005, 0] })), { grip: [.22, .01, 0], side: 'R' }));
  put('milk', Object.assign(group({}, box(.17, .2, .07, { tex: label('MILK', '#2f7fd0', '#ffffff'), at: [0, .1, 0], affine: false }), box(.17, .02, .02, { c: '#2f7fd0', at: [0, .208, 0] })), { grip: [.05, .1, .02], lip: [-.07, .21, 0], side: 'R', colour: '#fbf6ea' }));
  put('water', Object.assign(group({}, lathe([[.001, 0], [.06, 0], [.085, .05], [.08, .11], [.05, .15], [.06, .19], [.052, .19], [.042, .15], [.001, .02]], { tex: tex('brushed', { c: '#c98a4e' }), seg: 10, side: 'double' })), { grip: [.05, .1, .02], lip: [-.055, .19, 0], side: 'R', colour: '#9fd4ee' }));
  for (const [name, inside, lid] of [['tea', '#4a2413', '#c2362f'], ['sugar', '#fdfbf4', '#2f7fd0'], ['cardamom', '#7ea35a', '#ffc21f']]) put(name, Object.assign(jar(inside, lid), { grip: [-.05, .07, .02], lip: [.06, .15, 0], side: 'L', colour: inside }));
  put('ginger', Object.assign(bake(group({}, lathe([[.001, 0], [.05, 0], [.085, .055], [.078, .055], [.001, .015]], { c: '#e2603f', seg: 8, side: 'double' }), ball(.036, { c: '#d9ad6c', detail: 0, at: [-.02, .06, 0], s: [1.4, .8, 1] }), ball(.03, { c: '#c99a58', detail: 0, at: [.03, .065, .02], s: [1, .9, 1.3] }))), { grip: [-.06, .04, .02], lip: [.075, .06, 0], side: 'L', colour: '#d9ad6c' }));
  put('ladle', Object.assign(bake(group({}, box(.018, .34, .018, { c: '#a86c36', at: [0, .19, 0] }), ball(.04, { c: '#8a5a30', detail: 0, at: [0, .02, 0], s: [1, .7, 1] }))), { grip: [0, .31, 0], side: 'R' }));
  scene.add(bake(group({ at: [.74, TOP, .34] }, cyl(.055, .045, .13, { c: '#2f8f93', seg: 8, at: [0, .065, 0] }), box(.014, .22, .014, { c: '#c0c6d0', at: [.02, .16, .01], rot: [0, 0, -14] }))));

  // spills, foam, sleep, celebration
  put('stream', cyl(.012, .016, 1, { c: '#ffffff', seg: 5, lit: .4 })); put('stream2', cyl(.009, .009, 1, { c: '#ffffff', seg: 5, lit: .4 }));
  put('spill', puddle([S[0], TOP + .082, S[2]], .27)); put('mess', puddle([.3, TOP + .004, .66], .24));
  put('heap', group({ at: [S[0], TOP + .08, S[2]] }, cone(.11, .1, { c: '#ffffff', seg: 7, at: [0, .05, 0] })));
  K.foam = []; const r = (i) => (Math.sin(i * 127.1) * 43758.5453) % 1; const fo = put('foamAll', group({}));
  for (let i = 0; i < 46; i++) { const u = Math.abs(r(i)), v = Math.abs(r(i + 99)), w = Math.abs(r(i + 51)), b = ball(.09 + w * .1, { c: ['#ffffff', '#fbf3e4', '#f3e6cf'][i % 3], detail: 1 }); b.home = i < 14 ? [S[0] + (u - .5) * .34, 1.1 + v * .16, S[2] + (w - .5) * .26] : [-1.15 + 2.3 * u, TOP + .02 + v * v * .42, .56 + w * .4]; b.late = i < 14 ? i / 14 * .25 : .22 + Math.abs(b.home[0] - S[0]) * .5; fo.add(b); K.foam.push(b); }
  const zz = new Pix(16, 16, 'z'); zz.rect(3, 2, 10, 3, '#ffffff').rect(3, 11, 10, 3, '#ffffff').line(10, 5, 4, 10, '#ffffff', 3); const zt = zz.tex(); K.z = [0, 1, 2].map(() => { const m = plane(.16, .16, { tex: zt, lit: 0, snap: 0, affine: false, side: 'double' }); scene.add(m); return m; });
  K.petals = Array.from({ length: 36 }, (_, i) => { const m = plane(.06, .045, { c: ['#ff9a1f', '#ffc21f', '#f25c8a', '#fff3dc'][i % 4], side: 'double', lit: .5 }); scene.add(m); return m; });
  K.steam = emitter({ at: [S[0], S[1] + .16, S[2]], n: 9, life: 1.7, speed: .34, dir: [0, 1, 0], spread: .22, size: .07, c: '#ffffff', alpha: .42, grow: 1.3 });
  K.cupSteam = emitter({ at: [.42, 1.02, .6], n: 5, life: 1.5, speed: .24, dir: [0, 1, 0], spread: .16, size: .035, c: '#ffffff', alpha: .5, grow: 1.4 });
  K.grains = emitter({ at: [0, 0, 0], n: 34, life: .34, speed: .25, dir: [0, -1, 0], spread: .45, g: 9, size: .017, c: '#4a2413', on: [0, -1], lit: 1 });
  scene.add(K.steam.obj, K.cupSteam.obj, K.grains.obj);
  for (const [x, z, s] of [[S[0], S[2], .34], [.42, .6, .1]]) scene.add(shadow(s, { at: [x, TOP + .002, z] }));
  return K;
}

function specks(r, n) { const g = []; for (let i = 0; i < n; i++) { const a = i * 2.4, q = r * Math.sqrt((i + .5) / n); g.push(box(.022, .005, .012, { c: i % 3 ? '#3a1c0e' : '#5a2c14', at: [Math.cos(a) * q, 0, Math.sin(a) * q], rot: [0, i * 50, 0] })); } return bake(group({}, ...g)); }
function bubbles(r, n, seed) { return Array.from({ length: n }, (_, i) => { const a = i * 2.4 + seed, q = r * Math.sqrt((i + .5) / n); return ball(.034 + (i % 3) * .012, { c: ['#ffffff', '#fdf4e4', '#f6e6cc'][i % 3], detail: 0, at: [Math.cos(a) * q, .02 * (1 - q / r) + .01, Math.sin(a) * q] }); }); }
function puddle(at, r) {
  const g = group({ at }, cyl(r, r, .008, { c: '#ffffff', seg: 11 }), cyl(r * .55, r * .55, .008, { c: '#ffffff', seg: 8, at: [r * .8, -.001, r * .2] }), cyl(r * .45, r * .45, .008, { c: '#ffffff', seg: 8, at: [-r * .7, -.001, r * .45] }));
  g.paint = (c) => recolor(g, c); return g;
}

/** The colour of the light, from noon (0) to midnight (1). */
export function daylight(n) {
  const L = (a, b) => a.map((v, i) => v + (b[i] - v) * n);
  G.uSunC.value.setRGB(...L([.48, .44, .36], [.16, .18, .34])); G.uAmb.value.setRGB(...L([.64, .62, .66], [.4, .4, .62]));
}
export { rgb };
