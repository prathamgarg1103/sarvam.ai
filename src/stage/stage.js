// stage.js - the live director. It shows a kitchen exactly as the rules say it is, and acts out each event.
// Every frame starts from the resting kitchen, so the picture can never drift away from the rules.
import { THREE, D, G, EMITTERS, setSize, clamp, lerp, smooth, recolor, fade } from './engine/core.js';
import { Nani } from './engine/nani.js';
import { buildCooker, burns, COOKER_ACTS, COOKER_REACT, restCooker } from './cooker.js';
import { buildGuests, GUEST_ACTS, GUEST_REACT, restGuests } from './guests.js';
import { arm, between, hold, seg, set, spot, tilted, V } from './moves.js';
import { brew, buildKitchen, daylight, SPOTS, TOP } from './kitchen.js';

const mixed = (a, b, k) => Object.fromEntries(Object.keys(b).map((i) => [i, typeof b[i] === 'number' ? lerp(a?.[i] ?? 0, b[i], k) : b[i]]));
const wet = (c) => (c ? c.milk + c.water : 0);

const STOVE = SPOTS.pan.stove.p, CUP = SPOTS.cup.table.p, MESS = [.3, TOP, .66];
const CAMS = {
  wide: { t: [0, 1.43, 0], d: 4.5, el: 9 }, work: { t: [-.04, 1.33, .25], d: 3.5, el: 17 }, cup: { t: [.12, 1.35, .3], d: 3.4, el: 16 },
  face: { t: [0, 1.75, 0], d: 3.5, el: 5 }, low: { t: [0, 1.3, .2], d: 4.1, el: 13 },
};

export class Stage {
  constructor(canvas, { calm = false, onSound = () => {} } = {}) {
    this.canvas = canvas; this.calm = calm; this.onSound = onSound; this.loudness = () => 0;
    this.gl = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'low-power' });
    this.gl.setPixelRatio(1); this.gl.outputColorSpace = THREE.LinearSRGBColorSpace; this.gl.toneMapping = THREE.NoToneMapping;
    this.scene = new THREE.Scene(); this.lens = new THREE.PerspectiveCamera(30, 1, .1, 30);
    this.K = buildKitchen(this.scene); buildCooker(this.scene, this.K); buildGuests(this.scene, this.K); this.nani = new Nani(); this.nani.dress({}); this.scene.add(this.nani.root);
    this.t = 1; this.clock = 610; this.dark = 0; this.mode = 'idle'; this.face = null; this.stance = { from: 'ready', to: 'ready', since: 0 };
    this.k = null; this.job = null; this.cam = { ...CAMS.wide, t: [...CAMS.wide.t] }; this.running = false;
    this.finish = finishPass(); this.resize();
  }

  // ---------- what the game calls ----------
  /** Show this kitchen at once. Whatever she was doing stops. */
  show(kitchen) { this.stopJob(); this.k = kitchen; }
  /** Act out one event. Resolves when she is done. */
  play(event, options = {}) { this.stopJob(); this.k = event.before; return this.begin(((event.before.pot && COOKER_ACTS[event.act]) || GUEST_ACTS[event.act] || ACTS[event.act])(this, event), event.after, options); }
  /** Taste it: the ending the rules decided on. */
  serve(tasting, kitchen, options = {}) { this.stopJob(); this.k = kitchen; const act = tasteAct(this, tasting, kitchen); return this.begin(act, act.end ?? kitchen, options); }
  /** 'idle' | 'listen' | 'think' | 'talk', and the face to pull while she talks */
  mood(mode, face = null) { this.mode = mode; this.face = face; }
  start() { if (this.running) return; this.running = true; let last = 0; const loop = (now) => { if (!this.running) return; this.raf = requestAnimationFrame(loop); this.tick(Math.min(.05, (now - last) / 1000 || 0)); last = now; this.draw(); }; this.raf = requestAnimationFrame(loop); }
  stop() { this.running = false; cancelAnimationFrame(this.raf); }
  dispose() { this.stop(); this.stopJob(); EMITTERS.length = 0; this.finish.target.dispose(); this.gl.dispose(); }
  resize() {
    const w = this.canvas.clientWidth || 390, h = this.canvas.clientHeight || 400, dpr = Math.min(4, window.devicePixelRatio || 1), px = Math.max(1, Math.round((h * dpr) / 420));
    const W = Math.max(120, Math.round((w * dpr) / px)), H = Math.max(120, Math.round((h * dpr) / px));
    this.gl.setSize(W, H, false); this.finish.target.setSize(W, H); setSize(W, H); this.lens.aspect = W / H; this.lens.updateProjectionMatrix();
  }

  // ---------- the clockwork ----------
  /** onTalk: the moment her line should start. onPhoto: a small picture of the last moment. */
  begin(act, end, { speed = 1, onTalk, onPhoto, onCount }) { return new Promise((done) => { this.job = { act, end, speed, onTalk, onPhoto, onCount, t: 0, said: 0, counted: 0, done }; }); }
  stopJob() { const j = this.job; this.job = null; this.K.grains.on = [0, -1]; if (j) { this.k = j.end; j.done(); } }
  tick(dt) {
    this.t += dt; const j = this.job; if (!j) return;
    j.t += dt * j.speed; const s = j.act.sounds ?? [];
    while (j.said < s.length && s[j.said][0] <= j.t) { if (j.speed <= 1.5) this.onSound(s[j.said][1]); j.said++; }
    for (const c = j.act.counts ?? []; j.counted < c.length && c[j.counted][0] <= j.t; j.counted++) j.onCount?.(c[j.counted][1]);
    if (j.onTalk && j.t >= (j.act.talk ?? .1)) { const talk = j.onTalk; j.onTalk = null; talk(); }
    if (j.t < j.act.dur) return;
    if (j.onPhoto) { j.t = j.act.dur - .02; this.draw(); j.onPhoto(this.photo()); }
    if (this.job === j) this.stopJob();
  }
  photo(size = 168) {
    const c = document.createElement('canvas'), { width: w, height: h } = this.canvas, side = Math.min(w, h); c.width = c.height = size;
    const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(this.canvas, (w - side) / 2, h - side, side, side, 0, 0, size, size); return c.toDataURL('image/jpeg', .82);
  }

  draw() {
    const { K, k, nani, t, job } = this; if (!k) return;
    this.minutes = 0; this.rest(k);
    const quiet = k.asleep ? { pose: 'sleep', face: 'bored', eyes: 'closed', dark: 1 } : MOODS[this.mode](this);
    const a = job ? { pose: 'work', ...job.act.draw(job.t) } : quiet, talk = this.loudness();
    // her body
    if (a.pose !== this.stance.to) this.stance = { from: this.stance.to, to: a.pose, since: t };
    const hands = a.hands ?? {}, body = lean(hands);
    nani.update(t, { ...this.stance, face: a.face ?? 'normal', look: a.look, eyes: a.eyes, talk: a.eyes === 'closed' ? talk * .5 : Math.max(talk, a.chew ?? 0), nod: a.nod ?? Math.max(0, talk - .55), shake: this.calm ? 0 : a.shake, no: a.no, hands, ...body, y: a.y });
    this.stack(k, a);
    // light, clock, particles
    const dark = a.dark ?? 0; this.dark += (dark - this.dark) * .08; daylight(this.dark); fade(K.night, Math.min(.999, this.dark));
    const m = this.clock + this.minutes; K.clock.big.rotation.z = -m / 60 * Math.PI * 2; K.clock.small.rotation.z = -m / 720 * Math.PI * 2;
    K.z.forEach((z, i) => { const on = a.pose === 'sleep', u = (t * .4 + i / 3) % 1; z.visible = on; z.position.set(.3 + u * .3 + Math.sin(u * 7) * .05, 1.85 + u * .55, .35); z.scale.setScalar((.5 + u * .8) * (1 - u * u)); z.rotation.z = Math.sin(t + i) * .25; });
    K.petals.forEach((p, i) => { const on = !!a.party && !this.calm, u = (t * (.3 + (i % 5) * .04) + i * .137) % 1; p.visible = on; p.position.set(-1.1 + ((i * .618) % 1) * 2.2 + Math.sin(t * 2 + i) * .08, 2.7 - u * 2, -.3 + (i % 7) * .18); p.rotation.set(t * 3 + i, t * 2 + i, i); });
    EMITTERS.forEach((e) => e.update(t));
    this.film(job?.act.cam ?? (k.asleep ? 'face' : 'wide'));
  }

  /** Everything in its place for this kitchen. */
  rest(k) {
    const { K } = this;
    for (const n of ['pan', 'cup', 'strainer']) if (k[n] !== 'head') set(K[n], SPOTS[n][k[n]] ?? SPOTS[n].shelf);
    for (const n of ['milk', 'water', 'tea', 'sugar', 'cardamom', 'ginger', 'ladle']) { set(K[n], SPOTS[n].shelf); K[n].scale.setScalar(1); if (K[n].lid) K[n].lid.visible = true; }
    this.fill('pan', k.inPan, k.boiled); this.fill('cup', k.inCup, k.boiled);
    this.flame(k.gas ? 1 : 0); this.boiling(k.gas && k.boiled && k.pan === 'stove' && wet(k.inPan) ? .55 : 0);
    K.steam.obj.visible = k.boiled && wet(k.inPan) > 0 && k.pan !== 'head'; K.steam.at = [K.pan.position.x, K.pan.position.y + .16, K.pan.position.z]; K.cupSteam.obj.visible = !!k.inCup?.hot && k.cup === 'table';
    const wetSpill = k.onStove.find((i) => i === 'milk' || i === 'water'), dry = k.onStove.find((i) => i !== 'milk' && i !== 'water'), over = wet(k.inPan) > 4.2 && k.pan === 'stove';
    this.puddle(K.spill, wetSpill || over ? 1 : 0, wetSpill ? K[wetSpill].colour : brew(k.inPan, k.boiled)); this.heap(dry ? 1 : 0, dry);
    this.puddle(K.mess, k.onTable ? 1 : 0, brew(wet(k.inPan) ? k.inPan : { milk: 1, water: 0, tea: 1 }, k.boiled));
    this.foaming(k.foam ? 1 : 0); K.stream.visible = K.stream2.visible = false;
    restCooker(this, k); restGuests(this, k);
  }
  fill(name, c, boiled) {
    const o = this.K[name], w = wet(c), on = w > 0.001, level = clamp(w / (name === 'pan' ? 4 : 1.2));
    o.liquid.visible = on; if (on) recolor(o.liquid, brew(c, boiled));
    const y = name === 'pan' ? .03 + .108 * level : .02 + .13 * level;
    if (name === 'pan') { o.liquid.position.y = y; o.froth.position.y = y; } else { o.liquid.scale.set(1, Math.max(.05, level), 1); o.liquid.position.y = .018 + .065 * level; }
    o.leaves.visible = !!c && c.tea > .01 && (name === 'pan' || c.leaves); o.leaves.position.y = (on ? y : .02) + .008; o.leaves.scale.setScalar(clamp(.55 + (c?.tea ?? 0) / 12, 0, 1.05));
  }
  flame(v) { const { K, t } = this, f = K.fire; f.visible = v > .02; f.scale.set(1, v * (1 + Math.sin(t * 31) * .16 + Math.sin(t * 47) * .12), 1); f.rotation.y = Math.sin(t * 9) * .05; K.knob.rotation.z = -v * Math.PI / 2; G.uLamp.value.set(STOVE[0], 1.02, STOVE[2] + .3, v * .55); G.uLampC.value.setRGB(1, .78, .5); }
  boiling(v) { const { K, t } = this, f = K.pan.froth; f.visible = v > .02; f.scale.set(.5 + .5 * v, v * (1 + Math.sin(t * 13) * .18), .5 + .5 * v); f.rotation.y = t * .7; }
  puddle(o, v, colour) { o.visible = v > .02; if (o.visible) { o.scale.set(v, 1, v); o.paint(colour); } }
  heap(v, item) { const o = this.K.heap; o.visible = v > .02 && !!item; if (o.visible) { o.scale.set(.4 + v * .6, v, .4 + v * .6); recolor(o, this.K[item].colour ?? '#ffffff'); } }
  foaming(v) { this.K.foam.forEach((b, i) => { const s = seg(v, b.late, Math.min(1, b.late + .3)); b.visible = s > .01; b.scale.setScalar(s * (1 + Math.sin(this.t * 2.4 + i) * .04)); b.position.set(b.home[0], TOP + (b.home[1] - TOP) * (.3 + .7 * s), b.home[2]); }); }
  /** a falling stream from a point down to a height */
  pourLine(o, from, floorY, colour, thick, a, b) { const top = lerp(from.y, floorY, b), low = lerp(from.y, floorY, a); o.visible = top - low > .01; if (!o.visible) return; recolor(o, colour); o.position.set(from.x, (top + low) / 2, from.z); o.scale.set(thick * (1 + Math.sin(this.t * 40) * .12), top - low, thick); }
  sprinkle(at, colour, on) { const g = this.K.grains; if (on) { if (g.on[1] < this.t) g.on = [this.t, 1e9]; g.at = [at.x, at.y, at.z]; recolor(g.obj, colour); } else if (g.on[1] > this.t) g.on = [g.on[0], this.t]; }

  /** where a thing is standing in this kitchen, her head included */
  where(name, k) { if (name === 'cooker') return k.pot.at === 'head' ? this.onHead(name, k) : SPOTS.cooker[k.pot.at]; return k[name] === 'head' ? this.onHead(name, k) : SPOTS[name][k[name]] ?? SPOTS[name].shelf; }
  onHead(name, k) {
    const h = this.nani.j.head; h.updateWorldMatrix(true, false); let y = .635;
    for (const [n, tall] of [['pan', .155], ['cup', .165], ['strainer', .06]]) { if (n === name) break; if (k[n] === 'head') y += tall; }
    const e = new THREE.Euler().setFromQuaternion(h.getWorldQuaternion(new THREE.Quaternion())), upside = name === 'pan' || name === 'cooker';
    return { p: h.localToWorld(V([0, upside ? y + (name === 'pan' ? .155 : .172) : y, -.02])).toArray(), r: [e.x / D, e.y / D, e.z / D + (upside ? 180 : 0)] };
  }
  stack(k, a) { let any = false; for (const n of ['pan', 'cup', 'strainer']) if (k[n] === 'head') { any = true; if (a.holding !== n) set(this.K[n], this.onHead(n, k)); } if (k.pot?.at === 'head') { any = true; if (a.holding !== 'cooker') set(this.K.cooker, this.onHead('cooker', k)); } this.nani.j.bun.visible = !any && !a.hat; }

  film(name) {
    const { cam, lens, t } = this, to = CAMS[this.calm ? 'wide' : name], k = this.cut ? 1 : .07; this.cut = false;
    for (let i = 0; i < 3; i++) cam.t[i] += (to.t[i] - cam.t[i]) * k; cam.d += (to.d - cam.d) * k; cam.el += (to.el - cam.el) * k;
    const d = cam.d * Math.max(1, .92 / lens.aspect), el = cam.el * D, az = this.calm ? 0 : Math.sin(t * .23) * .03;
    lens.position.set(cam.t[0] + Math.sin(az) * Math.cos(el) * d, cam.t[1] + Math.sin(el) * d, cam.t[2] + Math.cos(az) * Math.cos(el) * d); lens.lookAt(...cam.t);
    this.gl.setRenderTarget(this.finish.target); this.gl.render(this.scene, lens); this.gl.setRenderTarget(null); this.gl.render(this.finish.scene, this.finish.lens);
  }
  /** for checking by eye: this event, t seconds in */
  still(event, at) { this.show(event.before); this.t = 1; this.stance = { from: 'ready', to: 'ready', since: 0 }; this.play(event); for (let i = 0; i < at * 30; i++) { this.tick(1 / 30); this.cut = i < 2; this.draw(); } }
}

/** A step sideways or a lean forward when something is out of reach. */
function lean(hands) {
  let x = 0, z = 0;
  for (const [side, h] of Object.entries(hands)) if (h.k > 0) {
    const dx = h.at.x - (side === 'R' ? .262 : -.262), dy = h.at.y - 1.25, dz = h.at.z, far = Math.hypot(dx, dz) || 1, need = Math.max(0, far - Math.sqrt(Math.max(.01, .36 - dy * dy)));
    x += dx / far * need * h.k; z += dz / far * need * h.k;
  }
  const l = clamp(z / .0072, 0, 22); return { x: clamp(x, -.45, .45), z: clamp(z - l * .0072, -.3, .08), lean: l };
}

const MOODS = {
  idle: (s) => { const u = Math.floor(s.t / 5.5) % 4; return { pose: ['ready', 'hips', 'ready', 'look_down'][u], face: u === 1 ? 'happy' : 'normal', look: Math.sin(s.t * .7) > .75 ? 1 : 0 }; },
  listen: () => ({ pose: 'listen', face: 'wide', look: 1 }),
  think: (s) => ({ pose: 'think', face: 'think', look: Math.sin(s.t * 3) > 0 ? 1 : -1 }),
  talk: (s) => ({ pose: s.face === 'shock' ? 'gasp' : s.face === 'sad' || s.face === 'suspicious' ? 'shrug' : s.face === 'proud' ? 'hips' : 'explain', face: s.face ?? 'normal' }),
};

// ---------- one act for each thing that can happen ----------

/** pick something up and put it somewhere */
function put(S, e) {
  const o = S.K[e.item], from = S.where(e.item, e.before), onHead = e.to === 'head';
  return { dur: onHead ? 1.7 : 1.2, cam: onHead ? 'wide' : e.item === 'pan' || e.item === 'cooker' ? 'work' : 'cup', sounds: [[.25, 'pick'], [.9, e.item === 'cup' ? 'clink' : 'clank']], draw(t) {
    const k = seg(t, .26, .92); set(o, between(from, onHead ? S.onHead(e.item, e.after) : SPOTS[e.item][e.to], k, onHead ? .3 : .12));
    return { hands: arm(o, hold(t, 0, .24, 1, 1.2)), holding: e.item, hat: onHead && t > .6, pose: onHead && t > 1.05 ? 'hips' : 'work', face: onHead ? (t > 1 ? 'proud' : 'think') : 'normal' };
  } };
}

/** milk, water, tea, sugar, ginger, cardamom: into the pan, the cup, the stove or the table */
function tip(S, e) {
  const o = S.K[e.item], pours = e.item === 'milk' || e.item === 'water', sign = o.side === 'R' ? 1 : -1, home = SPOTS[e.item].shelf, k = e.before;
  const inCup = e.to === 'cup', spilled = e.act === 'spill', table = e.act === 'fill_table', P = S.where('pan', k).p, gain = Math.abs((e.after.inPan[e.item] - k.inPan[e.item]) || ((e.after.inCup?.[e.item] ?? 0) - (k.inCup?.[e.item] ?? 0)) || 2);
  const at = inCup ? CUP : table ? MESS : spilled ? STOVE : P, lip = [at[0] + sign * .03, at[1] + (inCup ? .27 : .33), at[2]], far = e.whole ? 165 : 108, a = .95, b = a + (e.whole ? 1.45 : pours ? clamp(.35 + gain * .2, .4, 1.3) : clamp(.2 + gain * .2, .4, 1.3)), surf = inCup ? CUP[1] + .1 : table ? TOP : spilled ? TOP + .08 : P[1] + .06;
  return { dur: b + (spilled || table ? 1.1 : .75), cam: inCup || table ? 'cup' : 'work', sounds: [[.25, 'pick'], [a, pours ? (e.whole ? 'gush' : 'pour') : 'sprinkle'], ...(spilled || table ? [[a + .35, 'splat']] : [])], draw(t) {
    const go = hold(t, .26, .75, b + .15, b + .6), tilt = lerp(20, far, hold(t, .74, a + .05, b - .05, b + .18)) + (pours ? 0 : Math.sin(t * 28) * 9 * hold(t, a, a + .05, b - .05, b));
    set(o, between(home, tilted(o, lip, sign * tilt), go, 0)); if (o.lid) o.lid.visible = go < .5; if (e.whole && pours) o.scale.set(lerp(1, .5, hold(t, a + .2, b, b + .3, b + .6)), 1, 1);
    const p = spot(o, o.lip), f = seg(t, a + .08, b + .04);
    if (pours) S.pourLine(S.K.stream, p, surf, o.colour, e.whole ? 2.6 : 1.3, seg(t, a, a + .13), seg(t, b, b + .1)); else S.sprinkle(p, o.colour, t > a && t < b);
    if (spilled) { if (pours) S.puddle(S.K.spill, Math.max(f, k.onStove.includes('milk') ? 1 : 0), o.colour); else S.heap(f, e.item); }
    else if (table) S.puddle(S.K.mess, f, o.colour); else if (inCup) S.fill('cup', mixed(k.inCup, e.after.inCup, f), k.boiled); else S.fill('pan', mixed(k.inPan, e.after.inPan, f), k.boiled);
    const late = t > b - .1; return { hands: arm(o, hold(t, 0, .24, b + .5, b + .75)), face: spilled || table ? (late ? 'shock' : 'think') : e.whole ? (t > a + .3 ? 'excited' : 'normal') : 'happy', look: -sign, pose: late && (spilled || table) && t > b + .55 ? 'gasp' : 'work' };
  } };
}

function stir(S, e) {
  const o = S.K.ladle, home = SPOTS.ladle.shelf, k = e.before, real = e.act === 'stir', P = k.pan === 'stove' || k.pan === 'table' ? S.where('pan', k).p : STOVE;
  return { dur: 2.1, cam: 'work', sounds: real ? [[.6, 'stir'], [1.1, 'stir']] : [[.7, 'whoosh'], [1.2, 'whoosh']], draw(t) {
    const go = hold(t, .22, .6, 1.6, 1.95), a = t * 9; set(o, between(home, { p: [P[0] + Math.cos(a) * .075, P[1] + (real ? .05 : .1), P[2] + Math.sin(a) * .075], r: [14, 0, -16] }, go, .14)); S.K.pan.leaves.rotation.y = real ? -a * .6 : 0;
    return { hands: arm(o, hold(t, 0, .2, 1.85, 2.1)), face: real ? 'happy' : 'bored', look: -1 };
  } };
}

function gas(S, e) {
  const on = e.act === 'gas_on', o = S.K.knob;
  return { dur: 1.05, cam: 'work', sounds: [[.42, 'click'], [.48, on ? 'fwoop' : 'puff']], draw(t) {
    const v = on ? seg(t, .45, .6) * (1 + .5 * hold(t, .5, .6, .65, .9)) : 1 - seg(t, .45, .6); S.flame(v);
    return { hands: { L: { at: spot(o, [0, .01, .05]), k: hold(t, 0, .36, .6, .95) } }, face: on && t > .5 ? 'happy' : 'normal', look: -1 };
  } };
}

function boil(S, e) {
  const over = e.act === 'boil_over', b = over ? 3.4 : 2.5;
  return { dur: b, talk: over ? 1.5 : 1.3, cam: over ? 'low' : 'work', sounds: [[.2, 'tick'], [.6, 'tick'], [1, 'bubble'], ...(over ? [[1.7, 'gush'], [2.3, 'splat']] : [[1.7, 'bubble']])], draw(t) {
    S.minutes = seg(t, .1, over ? 2 : 1.5) * (over ? 180 : 60); const v = seg(t, .7, 1.8); S.flame(1 + v * .25); S.fill('pan', e.before.inPan, v > .5); S.boiling(over ? v * 1.6 : v * (1.25 - .7 * seg(t, 2, 2.5))); S.K.steam.obj.visible = t > .9; if (over) S.foaming(seg(t, 1.5, 3));
    return over ? { pose: t > 1.7 ? 'gasp' : 'crossed', face: t > 1.6 ? 'shock' : 'bored' } : { pose: t > 1.5 ? 'cheer' : 'crossed', face: t > 1.4 ? 'excited' : 'normal', look: -1 };
  } };
}

const wait = (S) => ({ dur: 1.5, cam: 'wide', sounds: [[.2, 'tick'], [.6, 'tick'], [1, 'tick']], draw(t) { S.minutes = seg(t, .1, 1.3) * 60; return { pose: 'crossed', face: 'bored', look: Math.sin(t * 5) > 0 ? 1 : -1 }; } });

/** the wait that never ends, with or without a reason */
function sleep(S, e) {
  const cold = e.act === 'wait_cold', b = cold ? 4 : 3.2;
  return { dur: b, cam: cold ? 'low' : 'face', sounds: [[.2, 'tick'], [.6, 'tick'], [1, 'tick'], [1.4, 'tick'], [b - .7, 'snore']], draw(t) {
    S.minutes = seg(t, .1, b - .6) * 900; const late = t > b - 1.1; return { pose: late ? 'sleep' : t > 1.3 ? 'think' : 'crossed', face: t > 1.1 ? 'bored' : 'normal', eyes: late ? 'closed' : undefined, look: Math.sin(t * 4) > 0 ? 1 : -1, dark: cold ? .5 - .5 * Math.cos(seg(t, .4, b - .2) * Math.PI * 3) : seg(t, .8, 2) };
  } };
}

/** out of the pan: into the cup or onto the table, with or without the strainer */
function serveOut(S, e) {
  const o = S.K.pan, from = S.where('pan', e.before), str = S.K.strainer, held = e.strained && e.before.strainer !== 'cup', cup = e.act === 'fill_cup', colour = brew(e.before.inPan, e.before.boiled);
  const lip = cup ? [CUP[0] - .02, e.strained ? 1.13 : 1.09, CUP[2]] : [MESS[0], 1.1, MESS[2]], a = held ? 1.25 : .95, b = a + 1, home = S.where('strainer', e.before), above = { p: cup ? SPOTS.strainer.cup.p : [MESS[0], 1.02, MESS[2]], r: [0, 0, 0] };
  return { dur: b + (cup ? .85 : 1.2), cam: 'cup', sounds: [[.25, 'pick'], [a, 'pour'], ...(cup ? [] : [[a + .3, 'splat']])], draw(t) {
    const go = hold(t, .26, a - .15, b + .1, b + .6), tilt = lerp(4, 50, hold(t, a - .2, a + .1, b, b + .2)), f = seg(t, a + .05, b); set(o, between(from, tilted(o, lip, -tilt), go, .06)); S.fill('pan', mixed(e.before.inPan, e.after.inPan, f), e.before.boiled); S.K.steam.obj.visible = false; S.boiling(0);
    if (held) set(str, between(home, above, hold(t, .2, a - .25, b + .15, b + .65), .1));
    const p = spot(o, o.lip), s0 = seg(t, a, a + .1), s1 = seg(t, b, b + .1), low = cup ? CUP[1] + .1 : TOP; if (e.strained) { S.pourLine(S.K.stream, p, above.p[1], colour, 1.3, s0, s1); S.pourLine(S.K.stream2, V([above.p[0], above.p[1] - .06, above.p[2]]), low, colour, 1.2, seg(t, a + .08, a + .18), seg(t, b + .06, b + .16)); } else S.pourLine(S.K.stream, p, low, colour, 1.5, s0, s1);
    if (cup) S.fill('cup', mixed(e.before.inCup, e.after.inCup, f), e.before.boiled); else S.puddle(S.K.mess, f, colour);
    const late = !cup && t > b - .2; return { hands: { ...arm(o, hold(t, 0, .24, b + .5, b + .8)), ...(held ? arm(str, hold(t, 0, .2, b + .5, b + .8)) : {}) }, face: cup ? 'happy' : late ? 'wide' : 'smug', look: 1 };
  } };
}

const puzzled = () => ({ dur: 1.1, cam: 'wide', sounds: [[.1, 'hm']], draw: () => ({ pose: 'shrug', face: 'suspicious' }) });
const refuse = () => ({ dur: 1.5, cam: 'face', sounds: [[.1, 'no']], draw: (t) => ({ pose: 'scold', face: 'angry', no: hold(t, .1, .3, 1.1, 1.4) }) });

const ACTS = { put, put_on_head: put, pour: tip, add: tip, spill: tip, stir, stir_air: stir, gas_on: gas, gas_off: gas, boil, boil_over: boil, wait, wait_cold: sleep, sleep, fill_cup: serveOut, fill_table: (S, e) => (e.item === 'chai' ? serveOut : tip)(S, e), puzzled, refuse };

// ---------- tasting ----------
const REACT = {
  taste_good: { pose: 'cheer', face: 'excited', party: true, sound: 'tada' }, taste_black: { pose: 'flex', face: 'proud', party: true, sound: 'tada' }, taste_chewy: { pose: 'think', face: 'suspicious', chews: true, sound: 'crunch' },
  taste_sweet: { pose: 'dance', face: 'happy', party: true, sound: 'tada' }, taste_strong: { pose: 'flex', face: 'shock', shake: 1, party: true, sound: 'zing' },
  taste_cold: { pose: 'crossed', face: 'sad', shake: .8, sound: 'brr' }, taste_cold_pan: { pose: 'shrug', face: 'sad', shake: .5, sound: 'brr' }, taste_too_early: { pose: 'shrug', face: 'suspicious', sound: 'hm' }, taste_just_milk: { pose: 'shrug', face: 'smug', sound: 'hm' },
  taste_no_pan: { pose: 'point_left', face: 'sad', sound: 'hm' }, taste_no_cup: { pose: 'shrug', face: 'wide', sound: 'hm' }, taste_boiled_over: { pose: 'gasp', face: 'shock', sound: 'splat' }, taste_asleep: { pose: 'gasp', face: 'wide', sound: 'snore' }, taste_empty: { pose: 'shrug', face: 'sad', sound: 'hm' }, taste_nothing: { pose: 'shrug', face: 'smug', sound: 'hm' },
};
function tasteAct(S, { line }, k) {
  if (line === 'taste_cooker_left_on') return burns(S, k);
  if (line === 'taste_gas_left_on') { const act = boil(S, { act: 'boil_over', before: k }); return { ...act, end: { ...k, foam: true } }; }
  if (line === 'taste_no_cup' && !k.onTable && wet(k.inPan)) { const after = { ...k, onTable: true }; return { ...serveOut(S, { act: 'fill_table', before: k, after }), end: after }; }
  const R = REACT[line] ?? COOKER_REACT[line] ?? GUEST_REACT[line] ?? REACT.taste_empty, o = S.K.cup, sips = k.inCup && wet(k.inCup) > 0 && k.cup === 'table', home = SPOTS.cup.table, r0 = sips ? 1.9 : .5;
  const react = (t) => ({ pose: R.pose, face: R.face, party: R.party, shake: R.shake, chew: R.chews ? (Math.sin(t * 16) > 0 ? .3 : 0) : 0, eyes: R.chews ? 'half' : undefined });
  return { dur: r0 + 1.8, talk: r0, cam: sips ? 'face' : 'wide', sounds: [...(sips ? [[.25, 'pick'], [1.05, 'sip']] : []), [r0, R.sound]], draw(t) {
    if (!sips) return t < r0 ? { pose: 'look_down', face: 'think' } : react(t);
    const go = hold(t, .26, .85, 1.55, 1.95), tip = hold(t, .85, 1.15, 1.4, 1.6), mouth = S.nani.j.head.localToWorld(V([0, .17, .31])), a = -(12 + tip * 38) * D, y = .165 * Math.cos(a) + .06 * Math.sin(a), z = .165 * Math.sin(a) - .06 * Math.cos(a);
    set(o, between(home, { p: [mouth.x, mouth.y - y, mouth.z - z], r: [a / D, 0, 0] }, go, 0)); S.K.cupSteam.obj.visible = go < .05 && !!k.inCup.hot;
    return { ...(t > r0 ? react(t) : { pose: 'work', face: 'normal', eyes: tip > .3 ? 'closed' : undefined }), hands: arm(o, hold(t, 0, .24, 1.8, 2.05)) };
  } };
}

/** the last pass: fewer colours, a light dither and faint lines, like an old television */
function finishPass() {
  const target = new THREE.WebGLRenderTarget(4, 4, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false });
  const look = new THREE.ShaderMaterial({ uniforms: { t: { value: target.texture } }, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: `uniform sampler2D t; varying vec2 v;
  void main(){ vec3 c=texture2D(t,v).rgb; float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,1.14); c=(c-.5)*1.05+.5;
    ivec2 p=ivec2(gl_FragCoord.xy)%4; float m[16]=float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
    c=floor(c*27.+.5+((m[p.x+p.y*4]+.5)/16.-.5)*.8)/27.; c*=1.-.03*float(int(gl_FragCoord.y)%2); gl_FragColor=vec4(c,1.); }` });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), look); quad.frustumCulled = false; const scene = new THREE.Scene(); scene.add(quad); return { target, scene, lens: new THREE.Camera() };
}
