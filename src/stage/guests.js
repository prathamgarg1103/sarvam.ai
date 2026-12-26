// guests.js - two children and two grown-ups at the counter: how they look, how they rest, and how they are served.
import { box, cyl, ball, ring, group } from './engine/core.js';
import { bake, TOP } from './kitchen.js';
import { hold, lerp, seg, V } from './moves.js';

const WHERE = { grandpa: [-1.02, .1], girl: [-.62, .2], boy: [.62, .2], aunt: [1.02, .1] };
const LOOKS = {
  grandpa: { tall: 1, top: '#f3ead6', skin: '#b9794e', hair: '#e9e6e0' }, girl: { top: '#f2b51d', skin: '#c98658', hair: '#231a1c' },
  boy: { top: '#2f8f93', skin: '#a9693f', hair: '#231a1c' }, aunt: { tall: 1, top: '#8a3f9b', skin: '#c08053', hair: '#2b1d20' },
};
const HIDE = ['pan', 'cup', 'strainer', 'milk', 'water', 'tea', 'sugar', 'cardamom', 'ginger', 'cooker', 'lid', 'dal', 'salt', 'haldi'];

function person(name) {
  const { tall, top, skin, hair } = LOOKS[name], r = tall ? .15 : .135, y = tall ? .69 : .4, dark = '#1c1518';
  const still = [cyl(tall ? .11 : .09, tall ? .21 : .165, tall ? .56 : .3, { c: top, seg: 8, at: [0, tall ? .28 : .15, 0] }), cyl(.05, .055, .08, { c: skin, seg: 6, at: [0, y - r - .01, 0] }), ball(r, { c: skin, detail: 1, at: [0, y, 0] })];
  for (const s of [-1, 1]) still.push(box(.026, .036, .012, { c: dark, at: [s * .052, y + .015, r - .008] }), ball(.026, { c: skin, detail: 0, at: [s * r, y, 0] }));
  still.push(ball(r * 1.07, { c: hair, detail: 1, at: [0, y + .035, -.035], s: [1, .92, .9] }));
  if (name === 'grandpa') still.push(box(.1, .026, .02, { c: hair, at: [0, y - .045, r - .002] }), box(.27, .05, .27, { c: '#7b2f2a', at: [0, y + r + .005, -.02] }));
  if (name === 'girl') for (const s of [-1, 1]) still.push(ball(.05, { c: hair, detail: 0, at: [s * .15, y + .09, -.03] }), ball(.02, { c: '#e2603f', detail: 0, at: [s * .12, y + .075, 0] }));
  if (name === 'boy') still.push(box(.05, .06, .05, { c: hair, at: [.03, y + r + .02, .02], rot: [0, 0, -25] }));
  if (name === 'aunt') still.push(ball(.075, { c: hair, detail: 0, at: [0, y + .1, -.13] }), ball(.013, { c: '#d32f2f', detail: 0, at: [0, y + .062, r - .012] }));
  const o = bake(group({}, ...still)), at = [0, y - .068, r - .012];
  // one mouth is shown at a time
  o.mouths = { happy: ring(.036, .008, { c: dark, sides: 3, seg: 6, arc: 180, at: [0, y - .05, r - .008], rot: [0, 0, 180] }), waits: box(.05, .01, .01, { c: dark, at }), yuck: group({ at }, box(.066, .036, .01, { c: '#5a1420' }), box(.036, .034, .012, { c: '#ef7f86', at: [0, -.022, .004] })) };
  o.add(...Object.values(o.mouths));
  const milk = bake(group({}, cyl(.036, .03, .085, { c: '#fdfbf4', seg: 8, at: [0, .043, 0] }), cyl(.038, .036, .014, { c: '#9fd4ee', seg: 8, at: [0, .09, 0] })));
  const chai = bake(group({}, cyl(.05, .04, .12, { c: '#b9763e', seg: 8, at: [0, .06, 0] }), cyl(.052, .05, .014, { c: '#fff6e2', seg: 8, at: [0, .126, 0] })));
  milk.scale.setScalar(1.45); chai.scale.setScalar(1.35); o.drinks = { milk, chai }; o.position.set(WHERE[name][0], TOP - .02, WHERE[name][1]); return o;
}
export function buildGuests(scene, K) { K.guests = Object.fromEntries(Object.keys(WHERE).map((n) => { const o = person(n); scene.add(o, o.drinks.milk, o.drinks.chai); return [n, o]; })); }

const place = (name, drink) => [WHERE[name][0] * .93 + (drink === 'milk' ? -.045 : .05), TOP, .43];
const wrong = (g) => g.has.includes(g.child ? 'chai' : 'milk');
/** Everybody in their place, with what they were given and the face to match. */
export function restGuests(S, k) {
  const { K, t, calm } = S, here = !!k.guests;
  if (here) for (const n of HIDE) K[n].visible = false;
  for (const [i, name] of Object.keys(WHERE).entries()) {
    const o = K.guests[name], g = k.guests?.find((x) => x.name === name); o.visible = here;
    for (const d of ['milk', 'chai']) { o.drinks[d].visible = !!g?.has.includes(d); o.drinks[d].position.set(...place(name, d)); }
    if (!g) continue;
    const mood = wrong(g) ? 'yuck' : g.has.length ? 'happy' : 'waits';
    for (const [m, x] of Object.entries(o.mouths)) x.visible = m === mood;
    o.position.y = TOP - .02 + (calm ? 0 : Math.abs(Math.sin(t * (mood === 'happy' ? 5 : 1.6) + i * 1.3)) * (mood === 'happy' ? .022 : .008)); o.rotation.z = mood === 'yuck' && !calm ? Math.sin(t * 16) * .05 : 0; o.rotation.y = Math.sin(t * .8 + i * 2) * .12 - Math.sign(WHERE[name][0]) * .15;
  }
}

/** One drink slides to each guest the rule is about. */
function serveGuests(S, e) {
  const item = e.item, now = e.after.guests.filter((g) => g.has.includes(item) && !e.before.guests.find((b) => b.name === g.name).has.includes(item)).map((g) => g.name), gap = .55, start = .35, end = start + now.length * gap + .3, bad = !!e.oops;
  return { dur: end + (bad ? 1.3 : .8), talk: end - .1, cam: 'wide', sounds: now.map((_, i) => [start + i * gap + .35, 'clink']), draw(t) {
    let hands = {}, look = 0;
    now.forEach((name, i) => {
      const a = start + i * gap, o = S.K.guests[name], cup = o.drinks[item], to = place(name, item), side = Math.sign(to[0]), from = [side * .16, TOP, .5], k = seg(t, a, a + .45);
      cup.visible = t > a - .1; cup.position.set(lerp(from[0], to[0], k), TOP, lerp(from[2], to[2], k));
      if (t > a + .45) { const g = e.after.guests.find((x) => x.name === name), mood = wrong(g) ? 'yuck' : 'happy'; for (const [m, x] of Object.entries(o.mouths)) x.visible = m === mood; }
      const h = hold(t, a - .2, a, a + .25, a + .5); if (h > .02) { hands = { [side > 0 ? 'R' : 'L']: { at: V([lerp(from[0], side * .42, k), TOP + .1, .62]), k: h } }; look = side; }
    });
    const late = t > end - .1; return { hands, look, pose: late ? (bad ? 'shrug' : 'hips') : 'work', face: late ? (bad ? 'smug' : 'proud') : 'happy' };
  } };
}
export const GUEST_ACTS = { serve_guests: serveGuests };
export const GUEST_REACT = {
  taste_guests_good: { pose: 'cheer', face: 'excited', party: true, sound: 'tada' }, taste_child_chai: { pose: 'gasp', face: 'shock', sound: 'hm' },
  taste_baby_milk: { pose: 'shrug', face: 'smug', sound: 'hm' }, taste_empty_hands: { pose: 'shrug', face: 'sad', sound: 'hm' },
};
