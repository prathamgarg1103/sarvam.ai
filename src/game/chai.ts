// Level 1: what Nani can do in it, what to listen for, and the ideas a child can tap.
import { run } from './world.ts';
import type { Action, Detail, Item, OopsId, Step } from './types.ts';
import type { NewStep } from './program.ts';

export const ITEMS: Record<Action, readonly Item[]> = {
  put: ['pan', 'cup', 'strainer'],
  pour: ['milk', 'water', 'chai'],
  add: ['tea', 'sugar', 'ginger', 'cardamom'],
  stir: [], gas: [], wait: [], strain: [],
};
/** words a detail can be, and the largest number that makes any sense */
export const CHOICES: Record<string, readonly string[]> = { on: ['stove', 'table', 'cup'], into: ['pan', 'cup'], state: ['on', 'off'], until: ['boiling'] };
export const MOST: Record<string, number> = { cups: 100, spoons: 1000, pieces: 1000, minutes: 1440, seconds: 3600 };

/** the detail Nani has to be told before she can do this exactly */
export function needs(action: Action, item?: Item): string | null {
  switch (action) {
    case 'put': return 'on';
    case 'pour': return item === 'chai' ? 'into' : 'cups';
    case 'add': return item === 'tea' || item === 'sugar' ? 'spoons' : 'pieces';
    case 'gas': return 'state';
    case 'wait': return 'until';
    case 'strain': return 'into';
    case 'stir': return null;
  }
}

function cleanDetail(name: string, raw: unknown): Detail | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const { value, words } = raw as Partial<Detail>, w = typeof words === 'string' ? words.slice(0, 60) : '';
  if (name in MOST) return typeof value === 'number' && value >= 0 && value <= MOST[name]! ? { value, words: w } : null;
  return typeof value === 'string' && CHOICES[name]?.includes(value) ? { value, words: w } : null;
}

/** Turns anything into a step Nani knows, or null. Used on the AI's answers and on saved games. */
export function cleanStep(raw: unknown): NewStep | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const r = raw as Record<string, unknown>, action = r.action as Action;
  if (typeof action !== 'string' || !Object.hasOwn(ITEMS, action)) return null;
  const given = (typeof r.details === 'object' && r.details !== null ? r.details : {}) as Record<string, unknown>;
  const get = (n: string) => (Object.hasOwn(given, n) ? cleanDetail(n, given[n]) : null);
  const allowed = ITEMS[action], item = allowed.length ? allowed.find((i) => i === r.item) : action === 'stir' ? 'pan' : action === 'strain' ? 'chai' : undefined;
  if (allowed.length && !item) return null;

  const need = needs(action, item), details: Step['details'] = {};
  if (action === 'wait') {
    const end = ['until', 'minutes', 'seconds'].find((n) => get(n)) ?? 'until';
    details[end] = get(end);
  } else if (need) details[need] = get(need);
  if (action === 'gas' && !details.state) return null;
  // the pan goes without saying; the cup does not
  if (need !== 'into' && (action === 'pour' || action === 'add') && get('into')?.value === 'cup') details.into = get('into');
  const vague = typeof r.vague === 'string' && r.vague.trim() ? { vague: r.vague.trim().slice(0, 60) } : {};
  return { action, ...(item && { item }), details, ...vague };
}

/** The ways to finish or change a step by tapping, each a whole step. */
export function answers(s: NewStep): NewStep[] {
  const need = needs(s.action, s.item);
  const ways: [string, string | number][] = s.action === 'wait' ? [['until', 'boiling'], ['minutes', 5], ['minutes', 30]]
    : need === null ? [] : need in MOST ? [1, 2, 3].map((n) => [need, n]) : need === 'into' ? [['into', 'cup']] : need === 'state' ? [['state', 'on'], ['state', 'off']]
    : s.item === 'pan' ? [['on', 'stove'], ['on', 'table']] : s.item === 'cup' ? [['on', 'table']] : [['on', 'cup'], ['on', 'table']];
  return ways.map(([k, value]) => cleanStep({ ...s, vague: undefined, details: { ...(s.action === 'wait' ? {} : s.details), [k]: { value, words: '' } } })!);
}

export type Idea = { id: string; step: NewStep; /** the accident it is likely to cause */ oops?: OopsId };

const idea = (id: string, action: Action, item: Item | undefined, details: Record<string, string | number | null>, oops?: OopsId): Idea => ({
  id, ...(oops && { oops }),
  step: { action, ...(item && { item }), details: Object.fromEntries(Object.entries(details).map(([k, v]) => [k, v === null ? null : { value: v, words: '' }])) },
});
/** For each thing to say: the exact way, and the way people say it at home. */
const TOPICS: { done: (s: Step) => boolean; exact: Idea; loose?: Idea }[] = [
  { done: (s) => s.action === 'put' && s.item === 'pan', exact: idea('pan', 'put', 'pan', { on: 'stove' }), loose: idea('pan?', 'put', 'pan', { on: null }, 'on_head') },
  { done: (s) => s.action === 'pour' && s.item !== 'chai', exact: idea('milk', 'pour', 'milk', { cups: 2 }), loose: idea('milk?', 'pour', 'milk', { cups: null }, 'no_amount') },
  { done: (s) => s.item === 'tea', exact: idea('tea', 'add', 'tea', { spoons: 2 }) },
  { done: (s) => s.item === 'sugar', exact: idea('sugar', 'add', 'sugar', { spoons: 2 }), loose: idea('sugar?', 'add', 'sugar', { spoons: null }, 'no_amount') },
  { done: (s) => s.action === 'gas' && s.details.state?.value === 'on', exact: idea('on', 'gas', undefined, { state: 'on' }) },
  { done: (s) => s.action === 'wait' && Object.values(s.details).some(Boolean), exact: idea('wait', 'wait', undefined, { until: 'boiling' }), loose: idea('wait?', 'wait', undefined, { until: null }, 'endless_wait') },
  { done: (s) => s.action === 'gas' && s.details.state?.value === 'off', exact: idea('off', 'gas', undefined, { state: 'off' }) },
  { done: (s) => s.action === 'put' && s.item === 'cup', exact: idea('cup', 'put', 'cup', { on: 'table' }) },
  { done: (s) => s.action === 'strain' || s.item === 'chai', exact: idea('strain', 'strain', 'chai', { into: 'cup' }), loose: idea('pour?', 'pour', 'chai', { into: 'cup' }, 'chewy') },
];
export const IDEAS: Idea[] = TOPICS.flatMap((t) => (t.loose ? [t.exact, t.loose] : [t.exact]));

/** Two to four things to tap: the next one said well, the same one said loosely, and something out of order. */
export function ideas(steps: Step[]): Idea[] {
  const stuck = run(steps).stoppedAt, same = (i: Idea) => steps.some((s) => s.action === i.step.action && s.item === i.step.item && JSON.stringify(Object.keys(s.details)) === JSON.stringify(Object.keys(i.step.details)) && Object.entries(s.details).every(([k, d]) => (d?.value ?? null) === (i.step.details[k]?.value ?? null)));
  const left = TOPICS.filter((t) => !steps.some(t.done)), urgent = left.filter((t) => stuck && (t.exact.id === 'on' || t.exact.id === 'wait'));
  const [next, second, , later] = [...urgent, ...left.filter((t) => !urgent.includes(t))];
  const shown = [next?.loose, next?.exact, second?.exact, stuck ? undefined : (later ?? second)?.loose ?? later?.exact].filter((i): i is Idea => !!i && !same(i));
  const some = [...new Set(shown)];
  if (some.length < 2) some.push(...[idea('stir', 'stir', 'pan', {}), idea('ginger', 'add', 'ginger', { pieces: 1 }), idea('water', 'pour', 'water', { cups: 1 })].filter((i) => !same(i)).slice(0, 2 - some.length));
  // a different order each time, but always the same one for the same steps
  return some.sort((a, b) => order(a.id, steps.length) - order(b.id, steps.length));
}
const order = (id: string, n: number) => [...id].reduce((h, c) => (Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0), 2166136261 + n * 7919) % 97;

/** Words Saaras should expect to hear, in each language. */
export const LISTEN_FOR = {
  en: ['pan', 'patila', 'stove', 'gas', 'milk', 'water', 'tea leaves', 'chai patti', 'sugar', 'ginger', 'adrak', 'cardamom', 'elaichi', 'cup', 'strainer', 'strain', 'stir', 'boil', 'spoons', 'chai', 'Nani'],
  hi: ['पतीला', 'गैस', 'चूल्हा', 'दूध', 'पानी', 'चाय पत्ती', 'पत्ती', 'चीनी', 'अदरक', 'इलायची', 'कप', 'छलनी', 'छान लो', 'चलाओ', 'उबाल', 'उबलने तक', 'चम्मच', 'चाय', 'नानी', 'बंद करो', 'चालू करो'],
};
