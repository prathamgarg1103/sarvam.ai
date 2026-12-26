// cooker.js - the pressure cooker: its parts, how they rest, and how each step with it is acted out.
import { THREE, box, cyl, ball, lathe, group, tex, emitter, clamp, recolor, mixc } from './engine/core.js';
import { bake, jar, SPOTS, TOP } from './kitchen.js';
import { arm, between, hold, lerp, seg, set, spot, tilted } from './moves.js';

const AT = (p, r = [0, 0, 0]) => ({ p, r }), HIGH = .172; // where the lid sits
const STOVE = SPOTS.pan.stove.p, PARTS = ['cooker', 'lid', 'dal', 'salt', 'haldi'], CHAI = ['pan', 'cup', 'strainer', 'milk', 'tea', 'sugar', 'cardamom', 'ginger'];
Object.assign(SPOTS, {
  cooker: { shelf: AT([-.8, 1.335, -.2], [0, 150, 0]), stove: AT(STOVE), table: AT([-.02, TOP, .66]) },
  lid: { shelf: AT([.44, TOP + .004, .6], [0, 200, 0]) },
  dal: { shelf: AT([-.62, 1.755, -.2]) }, salt: { shelf: AT([-.8, 1.755, -.2]) }, haldi: { shelf: AT([-.96, 1.755, -.2]) },
});

export function buildCooker(scene, K) {
  const add = (name, o, more = {}) => { K[name] = Object.assign(o, more); scene.add(o); return o; };
  const steel = tex('brushed', { c: '#c3ccd6' }), dark = '#25252d';
  const cooker = add('cooker', group({}, lathe([[.001, 0], [.158, 0], [.176, .022], [.178, .165], [.186, .172], [.166, .172], [.164, .03], [.001, .014]], { tex: steel, seg: 16, side: 'double' }), box(.2, .036, .05, { c: dark, at: [-.27, .14, 0] }), box(.07, .032, .07, { c: dark, at: [.205, .14, 0] })), { grip: [-.34, .14, 0], side: 'L' });
  cooker.food = cyl(.162, .162, .012, { c: '#e8b63a', seg: 14 }); cooker.add(cooker.food);
  const lid = add('lid', group({}, lathe([[.19, 0], [.19, .02], [.13, .044], [.03, .056], [.001, .056]], { tex: tex('brushed', { c: '#aeb8c4' }), seg: 16, side: 'double' }), box(.21, .026, .046, { c: dark, at: [-.2, .038, 0] })), { grip: [-.05, .07, .04], side: 'R' });
  lid.weight = bake(group({}, cyl(.017, .021, .042, { c: '#3a3d49', seg: 8, at: [0, .021, 0] }), ball(.021, { c: '#e2603f', detail: 1, at: [0, .05, 0] }))); lid.add(lid.weight);
  for (const [name, inside, top] of [['dal', '#eab93c', '#e2603f'], ['salt', '#fdfbf4', '#2f8f93'], ['haldi', '#e08a12', '#7ea35a']]) add(name, jar(inside, top), { grip: [-.05, .07, .02], lip: [.06, .15, 0], side: 'L', colour: inside });
  K.hiss = emitter({ at: [0, 0, 0], n: 16, life: .5, speed: 1.15, dir: [0, 1, 0], spread: .3, size: .06, c: '#ffffff', alpha: .75, grow: 2.4 });
  K.smoke = emitter({ at: [0, 0, 0], n: 14, life: 1.8, speed: .4, dir: [0, 1, 0], spread: .4, size: .1, c: '#3b3a42', alpha: .6, grow: 1.7 });
  scene.add(K.hiss.obj, K.smoke.obj);
}

const top = (o) => [o.position.x, o.position.y + HIGH, o.position.z];
const onCooker = (S, k) => { const c = SPOTS.cooker[k.pot.at] ?? SPOTS.cooker.shelf; return AT([c.p[0], c.p[1] + HIGH, c.p[2]], [0, 0, 0]); };

/** Everything in its place. Only one dish has its things out at a time. */
export function restCooker(S, k) {
  const { K } = S, p = k.pot;
  for (const n of CHAI) K[n].visible = !p; for (const n of PARTS) K[n].visible = !!p;
  K.hiss.obj.visible = K.smoke.obj.visible = false; if (!p) return;
  if (p.at !== 'head') set(K.cooker, SPOTS.cooker[p.at]);
  set(K.lid, p.lid ? onCooker(S, k) : SPOTS.lid.shelf); K.lid.weight.position.set(0, .05, 0); K.lid.weight.rotation.z = 0;
  for (const n of ['dal', 'salt', 'haldi']) { set(K[n], SPOTS[n].shelf); K[n].lid.visible = true; }
  food(K, p);
  const at = top(K.cooker), out = p.lid ? [at[0], at[1] + .12, at[2]] : at;
  K.steam.obj.visible = p.at !== 'head' && !p.burnt && (p.steam || (!p.lid && p.whistles > 0)); K.steam.at = out; K.hiss.at = out; K.smoke.at = out; K.smoke.obj.visible = p.burnt;
}
function food(K, p) {
  const all = p.dal + p.water, f = K.cooker.food; f.visible = all + p.salt + p.haldi > .01; if (!f.visible) return;
  f.position.y = .03 + .11 * clamp(all / 6, .04, 1);
  const dal = mixc('#ead08a', '#eaa91c', clamp(p.haldi / 1.5)), cooked = p.whistles > 0;
  recolor(f, p.burnt ? '#1d1a1c' : !p.dal ? (p.water ? mixc('#9fd4ee', '#e9b23a', clamp(p.haldi / 2)) : '#fdfbf4') : !p.water || cooked ? dal : mixc('#9fd4ee', dal, .55));
}

/** dal, salt, haldi or water: into the cooker, or all over the stove */
function tip(S, e) {
  const o = S.K[e.item], pours = e.item === 'water', sign = o.side === 'R' ? 1 : -1, home = SPOTS[e.item].shelf, p0 = e.before.pot, p1 = e.after.pot, spilled = e.act === 'spill';
  const at = spilled ? STOVE : SPOTS.cooker[p0.at].p, up = p0.lid ? .5 : .36, lip = [at[0] + sign * .03, at[1] + up, at[2]], far = e.whole ? 165 : 110, a = .95, b = a + (e.whole ? 1.45 : .75);
  return { dur: b + (spilled ? 1.1 : .75), cam: 'work', sounds: [[.25, 'pick'], [a, pours ? (e.whole ? 'gush' : 'pour') : 'sprinkle'], ...(spilled ? [[a + .35, 'splat']] : [])], draw(t) {
    const go = hold(t, .26, .75, b + .15, b + .6), tilt = lerp(20, far, hold(t, .74, a + .05, b - .05, b + .18)) + (pours ? 0 : Math.sin(t * 28) * 9 * hold(t, a, a + .05, b - .05, b));
    set(o, between(home, tilted(o, lip, sign * tilt), go, 0)); if (o.lid) o.lid.visible = go < .5;
    const from = spot(o, o.lip), f = seg(t, a + .08, b + .04);
    if (pours) S.pourLine(S.K.stream, from, spilled ? TOP + .1 : at[1] + .08, o.colour, e.whole ? 2.6 : 1.3, seg(t, a, a + .13), seg(t, b, b + .1)); else S.sprinkle(from, o.colour, t > a && t < b);
    if (spilled) S.puddle(S.K.spill, f, o.colour); else food(S.K, Object.fromEntries(Object.keys(p1).map((i) => [i, typeof p1[i] === 'number' ? lerp(p0[i], p1[i], f) : p1[i]])));
    const late = t > b - .1; return { hands: arm(o, hold(t, 0, .24, b + .5, b + .75)), face: spilled ? (late ? 'shock' : 'think') : e.whole ? 'excited' : 'happy', look: -sign, pose: spilled && late ? 'gasp' : 'work' };
  } };
}

function lid(S, e) {
  const on = e.act === 'lid_on', o = S.K.lid, table = SPOTS.lid.shelf, there = onCooker(S, e.before), [from, to] = on ? [table, there] : [there, table];
  return { dur: 1.4, cam: 'work', sounds: [[.25, 'pick'], [1, on ? 'clank' : 'clink']], draw(t) {
    set(o, between(from, to, seg(t, .28, 1), .3)); return { hands: arm(o, hold(t, 0, .26, 1.08, 1.35)), face: on ? 'normal' : t > .8 ? 'excited' : 'happy', look: -1 };
  } };
}

/** one blow of the whistle: the weight jumps and steam shoots out */
function blow(S, t, starts, long) {
  const at = starts.findLast((s) => t >= s), u = at === undefined ? 9 : (t - at) / long, on = u < 1, w = S.K.lid.weight;
  w.position.y = .05 + (on ? Math.abs(Math.sin(u * Math.PI * 4)) * .035 : 0); w.rotation.z = on ? Math.sin(u * 40) * .25 : 0; S.K.hiss.obj.visible = on; return on;
}
function whistle(S, e) {
  const [a, b] = e.whistles, n = Math.min(b - a, 9), burnt = !!e.oops, gap = n > 5 ? .5 : .95, first = .9, starts = Array.from({ length: n }, (_, i) => first + i * gap), end = first + n * gap, skip = b - a - n;
  return { dur: end + (burnt ? 1.9 : .7), talk: burnt ? end + .1 : end - .2, cam: 'work', sounds: [[.2, 'tick'], [.5, 'tick'], ...starts.map((s) => [s, 'whistle'])], counts: starts.map((s, i) => [s, a + i + 1 + (i === n - 1 ? skip : 0)]), draw(t) {
    S.minutes = seg(t, .1, end) * 20 * n; S.flame(1.2); const on = blow(S, t, starts, gap * .6), black = burnt && t > end - .3; S.K.smoke.obj.visible = black; if (black) S.K.steam.obj.visible = false;
    return black ? { pose: t > end + .2 ? 'gasp' : 'crossed', face: 'shock', look: -1 } : { pose: 'crossed', face: on ? 'wide' : 'happy', look: -1 };
  } };
}
/** no number to stop at: she counts until night, and falls asleep counting */
function night(S) {
  const starts = Array.from({ length: 16 }, (_, i) => .8 + i * .24), end = 5.2;
  return { dur: end, cam: 'low', sounds: [...starts.filter((_, i) => i % 2 === 0).map((s) => [s, 'whistle']), [end - .6, 'snore']], counts: starts.map((s, i) => [s, i < 6 ? i + 1 : Math.round(6 * 1.75 ** (i - 5))]), draw(t) {
    S.minutes = seg(t, .3, end - .6) * 900; S.flame(1.2); blow(S, t, starts, .16); const late = t > end - .9;
    return { pose: late ? 'sleep' : 'crossed', face: t > 2.4 ? 'bored' : 'wide', eyes: late ? 'closed' : t > 3 ? 'half' : undefined, look: -1, dark: seg(t, 2, 4) };
  } };
}
function smoke(S) {
  return { dur: 3, talk: 1.2, cam: 'work', sounds: [[.2, 'tick'], [.6, 'tick'], [1.1, 'puff'], [1.6, 'puff']], draw(t) {
    S.minutes = seg(t, .1, 1.5) * 40; S.flame(1.2); S.K.smoke.obj.visible = t > .9; return { pose: t > 1.3 ? 'gasp' : 'crossed', face: t > 1.2 ? 'shock' : 'bored', look: -1 };
  } };
}
export const COOKER_ACTS = { pour: tip, add: tip, spill: tip, lid_on: lid, lid_off: lid, whistle, whistle_night: night, smoke };

export const COOKER_REACT = {
  taste_dal_good: { pose: 'cheer', face: 'excited', party: true, sound: 'tada' }, taste_mushy: { pose: 'dance', face: 'happy', party: true, sound: 'tada' }, taste_no_salt: { pose: 'think', face: 'smug', party: true, sound: 'tada' },
  taste_burnt: { pose: 'gasp', face: 'shock', sound: 'hm' }, taste_raw_dal: { pose: 'think', face: 'suspicious', chews: true, sound: 'crunch' }, taste_lid_on: { pose: 'shrug', face: 'suspicious', sound: 'hm' }, taste_no_dal: { pose: 'shrug', face: 'sad', sound: 'hm' },
  taste_dal_spill: { pose: 'point_left', face: 'sad', sound: 'hm' }, taste_no_whistle: { pose: 'gasp', face: 'wide', sound: 'snore' }, taste_whistle_night: { pose: 'gasp', face: 'wide', sound: 'whistle' },
};
/** gas still on when she tastes it: it burns while she watches */
export const burns = (S, k) => ({ ...smoke(S), end: { ...k, pot: { ...k.pot, burnt: true } } });
