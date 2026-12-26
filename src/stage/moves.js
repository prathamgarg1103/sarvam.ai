// moves.js - small sums every act uses: easing, placing things, and holding them.
import { THREE, D, lerp, smooth } from './engine/core.js';

export { lerp };
export const V = (p) => new THREE.Vector3(...p);
export const seg = (t, a, b) => smooth(a, b, t);
export const hold = (t, a, b, c, d) => seg(t, a, b) * (1 - seg(t, c, d));
export const set = (o, { p, r }) => { o.position.set(...p); o.rotation.set(r[0] * D, r[1] * D, r[2] * D); };
export const between = (a, b, k, lift = 0) => ({ p: a.p.map((v, i) => lerp(v, b.p[i], k) + (i === 1 ? Math.sin(Math.PI * k) * lift : 0)), r: a.r.map((v, i) => lerp(v, b.r[i], k)) });
export const spot = (o, local) => { o.updateWorldMatrix(true, false); return o.localToWorld(V(local)); };
/** where to hold something so that its lip is at `lip` while it is tilted */
export const tilted = (o, lip, deg) => { const c = Math.cos(deg * D), s = Math.sin(deg * D), [x, y] = o.lip; return { p: [lip[0] - (x * c - y * s), lip[1] - (x * s + y * c), lip[2]], r: [0, 0, deg] }; };
export const arm = (o, k) => ({ [o.side]: { at: spot(o, o.grip), k } });
