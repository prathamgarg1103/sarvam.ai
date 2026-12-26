// The pressure cooker: dal after exactly three whistles. This is where a child meets a loop: do nothing, again and again, until something is true.
import { idea, suggest } from './ideas.ts';
import type { Topic } from './ideas.ts';
import { toPython } from './program.ts';
import type { NewStep } from './program.ts';
import type { Action, Detail, GameEvent, Item, Kitchen, Outcome, Place, Pot, Step, Tasting } from './types.ts';
import { newKitchen } from './world.ts';
import type { LineId } from '../words/lines.ts';

/** what Nani wants */
export const WHISTLES = 3;
const MUSHY = 6, BLACK = 6; // above 3 and below 6 it is mushy, from 6 it is black
const MINUTES_A_WHISTLE = 3, STEAM_GONE = 3; // minutes
type Food = 'dal' | 'water' | 'salt' | 'haldi';
/** what "all of it" means when nobody says how much */
const WHOLE: Record<Food, number> = { dal: 6, water: 8, salt: 20, haldi: 20 };

const newPot = (): Pot => ({ at: 'shelf', lid: false, steam: false, whistles: 0, burnt: false, dal: 0, water: 0, salt: 0, haldi: 0 });
export const freshCooker = (): Kitchen => ({ ...newKitchen(), pot: newPot() });

const num = (d: Detail | null | undefined) => (typeof d?.value === 'number' && d.value >= 0 ? d.value : null);
const said = (d: Detail | null | undefined) => (typeof d?.value === 'string' ? d.value : null);
const down = (p: Pot) => p.at === 'stove' || p.at === 'table';
/** enough water to make steam */
const wet = (p: Pot) => p.water > 0 && p.water >= p.dal;
const cooking = (k: Kitchen, p: Pot) => k.gas && p.at === 'stove' && p.lid;

type Result = Omit<GameEvent, 'stepId' | 'before' | 'after'> & { pot?: Partial<Pot>; after?: Partial<Kitchen>; stop?: true };

function whistle(p: Pot, to: number): Result {
  const burnt = to >= BLACK;
  return { act: 'whistle', whistles: [p.whistles, to], line: burnt ? 'oops_burnt' : 'whistled', ...(burnt && { oops: 'burnt_dal' as const }), pot: { whistles: to, steam: true, burnt: p.burnt || burnt } };
}
const smoke = (): Result => ({ act: 'smoke', oops: 'burnt_dal', line: 'oops_dry', pot: { burnt: true } });

function wait(k: Kitchen, p: Pot, s: Step): Result {
  const { whistles, until, minutes } = s.details, most = num(whistles), mins = num(minutes);
  if (most !== null) {
    if (p.whistles >= most) return { act: 'wait', line: 'whistles_had' };
    if (!cooking(k, p)) return { act: 'wait_cold', oops: 'no_whistle', line: 'oops_no_whistle', stop: true, after: { asleep: true } };
    return wet(p) ? whistle(p, most) : smoke();
  }
  if (mins !== null) {
    if (cooking(k, p)) { const more = Math.floor(mins / MINUTES_A_WHISTLE); return !wet(p) ? smoke() : more ? whistle(p, p.whistles + more) : { act: 'wait', line: 'waited' }; }
    return p.steam && mins >= STEAM_GONE ? { act: 'wait', line: 'steam_gone', pot: { steam: false } } : { act: 'wait', line: 'waited' };
  }
  if (said(until) === 'nosteam' && !cooking(k, p)) return { act: 'wait', line: 'steam_gone', pot: { steam: false } };
  // a loop with no end: with the gas on she counts for ever, without it she falls asleep
  const loud = cooking(k, p) && wet(p);
  return { act: loud ? 'whistle_night' : 'sleep', oops: 'endless_whistles', line: 'oops_whistle_night', stop: true, after: { asleep: true } };
}

function doStep(k: Kitchen, p: Pot, s: Step): Result {
  const item = s.item;
  switch (s.action) {
    case 'put': {
      const on = said(s.details.on);
      if (!on && p.at === 'shelf') return { act: 'put_on_head', item: 'cooker', to: 'head', oops: 'on_head', line: 'oops_on_head', pot: { at: 'head' } };
      const to: Place = on === 'stove' ? 'stove' : 'table';
      if (!on || p.at === to) return { act: 'puzzled', item: 'cooker', line: 'where_to' };
      return { act: 'put', item: 'cooker', to, line: to === 'stove' ? 'cooker_on_stove' : 'cooker_on_table', pot: { at: to } };
    }
    case 'pour': case 'add': {
      const food = item as Food, n = num(food === 'dal' || food === 'water' ? s.details.cups : s.details.spoons), whole = n === null;
      if (!down(p) || p.lid) return { act: 'spill', item: food, whole, oops: 'dal_spill', line: p.lid ? 'oops_on_lid' : 'oops_no_cooker', after: { onStove: [...k.onStove, food] } };
      return { act: s.action, item: food, whole, ...(whole ? { oops: 'no_amount' as const, line: s.vague ? 'oops_andaaz' as const : 'oops_no_amount' as const } : { line: food === 'water' ? 'poured' as const : 'added' as const }), pot: { [food]: p[food] + (n ?? WHOLE[food]) } };
    }
    case 'close': return p.lid ? { act: 'puzzled', item, line: 'lid_same' } : down(p) ? { act: 'lid_on', item, line: 'lid_on', pot: { lid: true } } : { act: 'puzzled', item, line: 'lid_on_what' };
    case 'open': return !p.lid ? { act: 'puzzled', item, line: 'lid_same' } : p.steam ? { act: 'refuse', item, line: 'refuse_steam' } : { act: 'lid_off', item, line: 'lid_off', pot: { lid: false } };
    case 'gas': {
      const on = said(s.details.state) !== 'off';
      return on === k.gas ? { act: 'puzzled', line: 'gas_same' } : { act: on ? 'gas_on' : 'gas_off', line: on ? 'gas_on' : 'gas_off', after: { gas: on } };
    }
    default: return wait(k, p, s);
  }
}

export function runCooker(steps: Step[]): Outcome {
  const events: GameEvent[] = [];
  let kitchen = freshCooker();
  for (const s of steps) {
    const before = kitchen, { pot, after, stop, ...did } = doStep(before, before.pot!, s);
    kitchen = { ...before, ...after, pot: { ...before.pot!, ...pot } };
    events.push({ stepId: s.id, ...did, before, after: kitchen });
    if (stop) break;
  }
  const last = events.at(-1);
  return { events, kitchen, oops: [...new Set(events.flatMap((e) => (e.oops ? [e.oops] : [])))], ...(kitchen.asleep && last && { stoppedAt: last.stepId }) };
}

/** She points at one thing: the first that went wrong. */
export function tasteDal(steps: Step[]): Tasting {
  if (!steps.length) return { works: false, line: 'taste_nothing' };
  const { events, kitchen: k, stoppedAt } = runCooker(steps), p = k.pot!;
  const find = (...acts: GameEvent['act'][]) => events.findLast((e) => acts.includes(e.act))?.stepId;
  const bad = (line: LineId, cause: string | undefined, oops?: Tasting['oops']): Tasting => ({ works: false, line, ...(oops && { oops }), ...(cause && { causeStepId: cause }) });
  if (stoppedAt) return events.at(-1)!.oops === 'no_whistle' ? bad('taste_no_whistle', stoppedAt, 'no_whistle') : bad('taste_whistle_night', stoppedAt, 'endless_whistles');
  if (!p.dal) return k.onStove.includes('dal') ? bad('taste_dal_spill', events.find((e) => e.act === 'spill')?.stepId, 'dal_spill') : bad('taste_no_dal', undefined);
  if (p.burnt) return bad('taste_burnt', find('whistle', 'smoke'), 'burnt_dal');
  if (k.gas) return bad('taste_cooker_left_on', find('gas_on'), 'burnt_dal');
  if (p.whistles < WHISTLES) return bad('taste_raw_dal', find('whistle') ?? find('gas_off') ?? events.at(-1)!.stepId, 'crunchy_dal');
  if (p.lid) return bad('taste_lid_on', find('refuse') ?? find('lid_on'));
  return { works: true, line: p.whistles > WHISTLES && p.whistles < MUSHY ? 'taste_mushy' : p.salt ? 'taste_dal_good' : 'taste_no_salt' };
}

/** A nudge about the next thing to say, never the answer. */
export function hintCooker(steps: Step[]): LineId {
  if (!steps.length) return 'hint_cooker_start';
  const t = tasteDal(steps), k = runCooker(steps).kitchen;
  if (k.pot!.at === 'head') return 'hint_on_head';
  if (t.oops) return `hint_${t.oops}` as LineId;
  if (t.line === 'taste_lid_on') return 'hint_lid_on';
  if (!t.works) return 'hint_no_dal';
  return steps.some((s) => Object.values(s.details).includes(null)) ? 'hint_no_amount' : 'hint_done';
}

const THINGS: Partial<Record<Action, readonly Item[]>> = { put: ['cooker'], pour: ['water'], add: ['dal', 'salt', 'haldi'], close: ['lid'], open: ['lid'], gas: [], wait: [] };
export const MOST_COOKER: Record<string, number> = { cups: 100, spoons: 1000, whistles: 100, minutes: 1440 };
const PICK: Record<string, readonly string[]> = { on: ['stove', 'table'], state: ['on', 'off'], until: ['nosteam'] };
const ENDS = ['whistles', 'until', 'minutes'];

const needs = (action: Action, item?: Item) => (action === 'put' ? 'on' : action === 'gas' ? 'state' : action === 'pour' || item === 'dal' ? 'cups' : action === 'add' ? 'spoons' : null);

/** Turns anything into a step Nani knows, or null. Used on the AI's answers, links and saved games. */
export function cleanCooker(raw: unknown): NewStep | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const r = raw as Record<string, unknown>, action = r.action as Action, things = typeof action === 'string' && Object.hasOwn(THINGS, action) ? THINGS[action]! : null;
  if (!things) return null;
  // there is one cooker and one lid, so they go without saying
  const item = things.length === 1 && r.item == null ? things[0] : things.find((i) => i === r.item);
  if (things.length && !item) return null;
  const given = (typeof r.details === 'object' && r.details !== null ? r.details : {}) as Record<string, unknown>;
  const get = (name: string): Detail | null => {
    const d = Object.hasOwn(given, name) ? given[name] : null;
    if (typeof d !== 'object' || d === null) return null;
    const { value, words } = d as Partial<Detail>, w = typeof words === 'string' ? words.slice(0, 60) : '';
    if (name in MOST_COOKER) return typeof value === 'number' && value >= 0 && value <= MOST_COOKER[name]! && (name !== 'whistles' || (Number.isInteger(value) && value > 0)) ? { value, words: w } : null;
    return typeof value === 'string' && PICK[name]?.includes(value) ? { value, words: w } : null;
  };
  const details: Step['details'] = {}, need = needs(action, item);
  if (action === 'wait') { const end = ENDS.find((n) => get(n)) ?? 'whistles'; details[end] = get(end); } else if (need) details[need] = get(need);
  if (action === 'gas' && !details.state) return null;
  const vague = typeof r.vague === 'string' && r.vague.trim() ? { vague: r.vague.trim().slice(0, 60) } : {};
  return { action, ...(item && { item }), details, ...vague };
}

/** The ways to finish or change a step by tapping, each a whole step. */
export function answersCooker(s: NewStep): NewStep[] {
  const need = needs(s.action, s.item);
  const ways: [string, string | number][] = s.action === 'wait' ? [['whistles', 1], ['whistles', 3], ['whistles', 6], ['until', 'nosteam']]
    : need === 'on' ? [['on', 'stove'], ['on', 'table']] : need === 'state' ? [['state', 'on'], ['state', 'off']] : need ? [1, 2, 3].map((n) => [need, n]) : [];
  return ways.map(([k, value]) => cleanCooker({ ...s, vague: undefined, details: { [k]: { value, words: '' } } })!);
}

/** Waiting is a real loop in Python, so it is written as one. */
export function pythonCooker(s: Step): string {
  if (s.action !== 'wait' || s.details.minutes) return toPython(s);
  return `while ${s.details.until ? 'steam' : `whistles < ${s.details.whistles?.value ?? '???'}`}:\n    wait()`;
}

const has = (item: Item) => (s: Step) => s.item === item && s.action !== 'open';
const TOPICS: Topic[] = [
  { done: has('cooker'), exact: idea('cooker', 'put', 'cooker', { on: 'stove' }), loose: idea('cooker?', 'put', 'cooker', { on: null }, 'on_head') },
  { done: has('dal'), exact: idea('dal', 'add', 'dal', { cups: 1 }), loose: idea('dal?', 'add', 'dal', { cups: null }, 'no_amount') },
  { done: has('water'), exact: idea('water', 'pour', 'water', { cups: 3 }) },
  { done: has('salt'), exact: idea('salt', 'add', 'salt', { spoons: 1 }) },
  { done: has('lid'), exact: idea('lid', 'close', 'lid', {}) },
  { done: (s) => s.action === 'gas' && s.details.state?.value === 'on', exact: idea('on', 'gas', undefined, { state: 'on' }) },
  { done: (s) => s.action === 'wait' && !!s.details.whistles, exact: idea('whistles', 'wait', undefined, { whistles: 3 }), loose: idea('whistles?', 'wait', undefined, { whistles: null }, 'endless_whistles') },
  { done: (s) => s.action === 'gas' && s.details.state?.value === 'off', exact: idea('off', 'gas', undefined, { state: 'off' }) },
  { done: (s) => s.action === 'wait' && (!!s.details.until || !!s.details.minutes), exact: idea('steam', 'wait', undefined, { until: 'nosteam' }) },
  { done: (s) => s.action === 'open', exact: idea('open', 'open', 'lid', {}) },
];
export const ideasCooker = (steps: Step[]) => suggest({ topics: TOPICS, extras: [idea('haldi', 'add', 'haldi', { spoons: 1 }), idea('more', 'wait', undefined, { whistles: 6 }, 'burnt_dal')], urgentWhenStuck: ['on', 'lid', 'whistles'], run: runCooker }, steps);
