// The rules of Nani's kitchen. Steps go in; what happened, the result and its cause come out.
// No AI, no clock and no screen in here, so the same steps always give the same answer.
import type { LineId } from '../words/lines.ts';
import type { Contents, Detail, GameEvent, Item, Kitchen, OopsId, Outcome, Place, Step, Tasting } from './types.ts';

/** what "all of it" means when nobody says how much */
const WHOLE: Contents = { milk: 4, water: 4, tea: 20, sugar: 20, ginger: 6, cardamom: 10 };
const BOILS_AFTER = 2, FOAMS_AFTER = 15; // minutes
const TOO_MUCH = 8; // spoons

const nothing = (): Contents => ({ milk: 0, water: 0, tea: 0, sugar: 0, ginger: 0, cardamom: 0 });

export const newKitchen = (): Kitchen => ({
  pan: 'shelf', cup: 'shelf', strainer: 'shelf', gas: false, heat: 0, boiled: false, foam: false, asleep: false,
  inPan: nothing(), inCup: null, onStove: [], onTable: false,
});

const wet = (c: Contents) => c.milk + c.water > 0;
const panIsDown = (k: Kitchen) => k.pan === 'stove' || k.pan === 'table';
const heating = (k: Kitchen) => k.gas && k.pan === 'stove' && wet(k.inPan);

const num = (d: Detail | null | undefined): number | null => (typeof d?.value === 'number' && d.value >= 0 ? d.value : null);
const said = (d: Detail | null | undefined): string | null => (typeof d?.value === 'string' ? d.value : null);

/** What one step does. `after` holds only what changed. */
type Result = Omit<GameEvent, 'stepId' | 'before' | 'after'> & { after?: Partial<Kitchen>; stop?: true };

function put(k: Kitchen, s: Step): Result {
  const item = s.item === 'cup' || s.item === 'strainer' ? s.item : 'pan', on = said(s.details.on) as Place | null, at = k[item];
  if (!on) {
    if (at !== 'shelf') return { act: 'puzzled', item, line: 'where_to' };
    return { act: 'put_on_head', item, to: 'head', oops: 'on_head', line: 'oops_on_head', after: { [item]: 'head' } };
  }
  if (item === 'cup' && on === 'stove') return { act: 'refuse', item, line: 'refuse_cup_stove' };
  if (item === 'strainer' && on === 'cup' && k.cup !== 'table') return { act: 'puzzled', item, line: 'no_cup_yet' };
  const to: Place = item === 'strainer' ? (on === 'cup' ? 'cup' : 'table') : on === 'stove' ? 'stove' : 'table';
  if (at === to) return { act: 'puzzled', item, line: 'where_to' };
  const line: LineId = item === 'pan' ? (to === 'stove' ? 'pan_on_stove' : 'pan_on_table') : item === 'cup' ? 'cup_on_table' : to === 'cup' ? 'strainer_on_cup' : 'put_down';
  return { act: 'put', item, to, line, after: { [item]: to } };
}

/** milk, water, tea, sugar, ginger and cardamom all go in the same way */
function addIn(k: Kitchen, s: Step, item: keyof Contents, amount: Detail | null | undefined): Result {
  const act = item === 'milk' || item === 'water' ? 'pour' : 'add', n = num(amount), much = n ?? WHOLE[item], whole = n === null;
  if (said(s.details.into) === 'cup') {
    if (k.cup === 'head') return { act: 'refuse', item, line: 'refuse_head' };
    if (k.cup !== 'table') return { act: 'fill_table', item, whole, oops: 'no_cup', line: 'oops_no_cup', after: { onTable: true } };
    const cup = k.inCup ?? { ...nothing(), hot: false, leaves: false };
    return { act, item, to: 'cup', whole, ...tooVague(s, whole, act), after: { inCup: { ...cup, [item]: cup[item] + much, leaves: cup.leaves || (item === 'tea' && much > 0) } } };
  }
  if (!panIsDown(k)) return { act: 'spill', item, whole, oops: 'no_pan', line: 'oops_no_pan', after: { onStove: [...k.onStove, item] } };
  return { act, item, to: 'pan', whole, ...tooVague(s, whole, act), after: { inPan: { ...k.inPan, [item]: k.inPan[item] + much } } };
}
const tooVague = (s: Step, whole: boolean, act: string): { oops?: OopsId; line: LineId } =>
  whole ? { oops: 'no_amount', line: s.vague ? 'oops_andaaz' : 'oops_no_amount' } : { line: act === 'pour' ? 'poured' : 'added' };

/** out of the pan: poured, or poured through the strainer */
function serveOut(k: Kitchen, s: Step, strained: boolean): Result {
  const item: Item = 'chai', into = said(s.details.into);
  if (!wet(k.inPan)) return { act: 'puzzled', item, line: 'nothing_to_pour' };
  if (into === 'pan') return { act: 'puzzled', item, line: 'where_to' };
  if (into === 'cup' && k.cup === 'head') return { act: 'refuse', item, line: 'refuse_head' };
  // she always keeps a little in the pan
  const part = (f: number) => Object.fromEntries(Object.entries(k.inPan).map(([i, v]) => [i, v * f])) as Contents, inPan = part(.4);
  if (into !== 'cup' || k.cup !== 'table') return { act: 'fill_table', item, strained, oops: 'no_cup', line: into === 'cup' ? 'oops_no_cup' : 'oops_no_into', after: { onTable: true, inPan } };
  const clean = strained || k.strainer === 'cup', cup = k.inCup ?? { ...nothing(), hot: false, leaves: false }, poured = part(.6);
  const mixed = Object.fromEntries(Object.entries(poured).map(([i, v]) => [i, v + cup[i as keyof Contents]])) as Contents;
  return { act: 'fill_cup', item, to: 'cup', strained: clean, line: strained ? 'strained' : 'in_cup', after: { inPan, inCup: { ...mixed, hot: k.boiled, leaves: cup.leaves || (!clean && k.inPan.tea > 0) } } };
}

function wait(k: Kitchen, s: Step): Result {
  const secs = num(s.details.seconds), mins = num(s.details.minutes) ?? (secs === null ? null : secs / 60);
  if (mins !== null) {
    if (!heating(k)) return { act: 'wait', line: wet(k.inPan) && !k.boiled ? 'waited_cold' : 'waited' };
    const heat = k.heat + mins, boiled = k.boiled || heat >= BOILS_AFTER;
    if (heat >= FOAMS_AFTER) return { act: 'boil_over', oops: 'gas_left_on', line: 'oops_boil_over', after: { heat, boiled, foam: true } };
    return boiled && !k.boiled ? { act: 'boil', line: 'boiled', after: { heat, boiled } } : { act: 'wait', line: 'waited', after: { heat } };
  }
  if (said(s.details.until) === 'boiling') {
    if (k.boiled) return { act: 'wait', line: 'already_boiled' };
    if (heating(k)) return { act: 'boil', line: 'boiled', after: { heat: k.heat + BOILS_AFTER, boiled: true } };
    return { act: 'wait_cold', oops: 'cold_milk', line: 'oops_cold_wait', stop: true, after: { asleep: true } };
  }
  return { act: 'sleep', oops: 'endless_wait', line: 'oops_endless', stop: true, after: { asleep: true } };
}

function doStep(k: Kitchen, s: Step): Result {
  switch (s.action) {
    case 'put': return put(k, s);
    case 'pour': return s.item === 'milk' || s.item === 'water' ? addIn(k, s, s.item, s.details.cups) : serveOut(k, s, false);
    case 'strain': return serveOut(k, s, true);
    case 'add': {
      const item = s.item === 'sugar' || s.item === 'ginger' || s.item === 'cardamom' ? s.item : 'tea';
      return addIn(k, s, item, item === 'tea' || item === 'sugar' ? s.details.spoons : s.details.pieces);
    }
    case 'stir': return panIsDown(k) && wet(k.inPan) ? { act: 'stir', line: 'stirred' } : { act: 'stir_air', line: 'stir_air' };
    case 'gas': {
      const on = said(s.details.state) !== 'off';
      if (on === k.gas) return { act: 'puzzled', line: 'gas_same' };
      return { act: on ? 'gas_on' : 'gas_off', line: on ? 'gas_on' : 'gas_off', after: { gas: on } };
    }
    case 'wait': return wait(k, s);
    // the lid belongs to the pressure cooker, and never gets this far
    default: return { act: 'puzzled', line: 'where_to' };
  }
}

export function run(steps: Step[]): Outcome {
  const events: GameEvent[] = [];
  let kitchen = newKitchen();
  for (const s of steps) {
    const { after, stop, ...did } = doStep(kitchen, s), before = kitchen;
    kitchen = { ...before, ...after };
    events.push({ stepId: s.id, ...did, before, after: kitchen });
    if (stop) break;
  }
  const last = events.at(-1), stopped = kitchen.asleep && last ? { stoppedAt: last.stepId } : {};
  return { events, kitchen, oops: [...new Set(events.flatMap((e) => (e.oops ? [e.oops] : [])))], ...stopped };
}

/** Nani tastes it and points at one thing: the first that went wrong. */
export function taste(steps: Step[]): Tasting {
  if (!steps.length) return { works: false, line: 'taste_nothing' };
  const { events, kitchen: k, stoppedAt } = run(steps);
  const find = (...acts: GameEvent['act'][]) => events.findLast((e) => acts.includes(e.act))?.stepId;
  const oops = (id: OopsId, line: LineId, causeStepId?: string): Tasting => ({ works: false, oops: id, ...(causeStepId && { causeStepId }), line });

  if (stoppedAt) return events.at(-1)!.oops === 'cold_milk' ? oops('cold_milk', k.gas ? 'taste_cold_pan' : 'taste_cold', stoppedAt) : oops('endless_wait', 'taste_asleep', stoppedAt);
  if (!wet(k.inPan) && !k.inCup) return k.onStove.length ? oops('no_pan', 'taste_no_pan', events.find((e) => e.act === 'spill')!.stepId) : { works: false, line: 'taste_empty' };
  if (k.foam) return oops('gas_left_on', 'taste_boiled_over', find('boil_over'));
  if (!k.boiled) {
    const lit = find('gas_on');
    return lit ? oops('too_early', 'taste_too_early', find('wait') ?? lit) : oops('cold_milk', 'taste_cold', find('pour'));
  }
  if (k.gas) return oops('gas_left_on', 'taste_gas_left_on', find('gas_on'));
  if (!(k.inCup ?? k.inPan).tea) return oops('just_milk', 'taste_just_milk', find('pour'));
  if (!k.inCup || !wet(k.inCup)) return oops('no_cup', 'taste_no_cup', find('fill_table') ?? events.at(-1)!.stepId);
  if (k.inCup.leaves) return { works: true, oops: 'chewy', causeStepId: find('fill_cup')!, line: 'taste_chewy' };
  return { works: true, line: k.inCup.sugar >= TOO_MUCH ? 'taste_sweet' : k.inCup.tea >= TOO_MUCH ? 'taste_strong' : k.inCup.milk ? 'taste_good' : 'taste_black' };
}

/** A nudge about the next thing to say, never the answer. */
export function hint(steps: Step[]): LineId {
  if (!steps.length) return 'hint_start';
  const t = taste(steps), k = run(steps).kitchen;
  if (k.pan === 'head' || k.cup === 'head') return 'hint_on_head';
  if (k.foam) return 'hint_boiled_over';
  if (t.oops === 'no_cup' && k.cup === 'table') return 'hint_into_cup';
  if (t.oops) return `hint_${t.oops}`;
  if (!t.works) return 'hint_empty';
  return steps.some((s) => Object.values(s.details).includes(null)) ? 'hint_no_amount' : 'hint_done';
}
