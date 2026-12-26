// Four guests, and one rule for all of them: milk for children, chai for grown-ups. This is where a child meets if and else.
import { idea, suggest } from './ideas.ts';
import type { Topic } from './ideas.ts';
import type { NewStep } from './program.ts';
import type { Detail, Drink, GameEvent, Guest, Kitchen, OopsId, Outcome, Step, Tasting } from './types.ts';
import { newKitchen } from './world.ts';
import type { LineId } from '../words/lines.ts';

export const WHO = ['child', 'grown', 'rest', 'all'] as const;
type Who = (typeof WHO)[number];
const DRINKS: readonly Drink[] = ['milk', 'chai'];
// a child and a grown-up on each side, so that "the ones on the left" is never the answer
const GUESTS: Guest[] = [{ name: 'grandpa', child: false, has: [] }, { name: 'girl', child: true, has: [] }, { name: 'boy', child: true, has: [] }, { name: 'aunt', child: false, has: [] }];
export const freshGuests = (): Kitchen => ({ ...newKitchen(), guests: GUESTS.map((g) => ({ ...g, has: [] })), rule: null });

const whom = (s: Step) => (s.details.to?.value ?? null) as Who | null;
type Result = Omit<GameEvent, 'stepId' | 'before' | 'after'> & { after?: Partial<Kitchen> };

function serve(k: Kitchen, s: Step): Result {
  const item = s.item as Drink, to = whom(s), guests = k.guests!;
  // "otherwise" only means something straight after an "if"
  if (to === 'rest' && !k.rule) return { act: 'puzzled', item, line: 'else_what' };
  const rule = to === 'child' || to === 'grown' ? to : null;
  const meant = (g: Guest) => (to === 'child' ? g.child : to === 'grown' ? !g.child : to === 'rest' ? g.child !== (k.rule === 'child') : true);
  if (guests.every((g) => !meant(g) || g.has.includes(item))) return { act: 'puzzled', item, line: 'they_have', after: { rule } };
  const wrong = guests.some((g) => meant(g) && g.child === (item === 'chai')), oops: OopsId = item === 'chai' ? 'child_chai' : 'baby_milk';
  return {
    act: 'serve_guests', item, whole: to === null, ...(wrong ? { oops, line: to === null ? 'oops_to_everyone' : `oops_${oops}` as LineId } : { line: 'guests_served' }),
    after: { rule, guests: guests.map((g) => (meant(g) && !g.has.includes(item) ? { ...g, has: [...g.has, item] } : g)) },
  };
}
export function runGuests(steps: Step[]): Outcome {
  const events: GameEvent[] = [];
  let kitchen = freshGuests();
  for (const s of steps) {
    const before = kitchen, { after, ...did } = serve(before, s);
    kitchen = { ...before, ...after };
    events.push({ stepId: s.id, ...did, before, after: kitchen });
  }
  return { events, kitchen, oops: [...new Set(events.flatMap((e) => (e.oops ? [e.oops] : [])))] };
}

export function tasteGuests(steps: Step[]): Tasting {
  if (!steps.length) return { works: false, line: 'taste_nothing' };
  const { events, kitchen } = runGuests(steps), guests = kitchen.guests!;
  const bad = (oops: OopsId, cause: string | undefined): Tasting => ({ works: false, oops, line: `taste_${oops}` as LineId, ...(cause && { causeStepId: cause }) });
  for (const oops of ['child_chai', 'baby_milk'] as const) { const e = events.find((x) => x.oops === oops); if (e) return bad(oops, e.stepId); }
  if (guests.some((g) => !g.has.length)) return bad('empty_hands', events.at(-1)!.stepId);
  return { works: true, line: 'taste_guests_good' };
}
export function hintGuests(steps: Step[]): LineId {
  const t = tasteGuests(steps);
  return !steps.length ? 'hint_guests_start' : t.oops ? (`hint_${t.oops}` as LineId) : 'hint_done';
}

/** Turns anything into a step Nani knows, or null. Used on the AI's answers, links and saved games. */
export function cleanGuests(raw: unknown): NewStep | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const r = raw as Record<string, unknown>, item = DRINKS.find((i) => i === r.item);
  if (r.action !== 'serve' || !item) return null;
  const d = (typeof r.details === 'object' && r.details !== null && Object.hasOwn(r.details, 'to') ? (r.details as Record<string, unknown>).to : null) as Partial<Detail> | null, value = WHO.find((w) => w === d?.value);
  const vague = typeof r.vague === 'string' && r.vague.trim() ? { vague: r.vague.trim().slice(0, 60) } : {};
  return { action: 'serve', item, details: { to: value ? { value, words: typeof d?.words === 'string' ? d.words.slice(0, 60) : '' } : null }, ...vague };
}
export const answersGuests = (s: NewStep): NewStep[] => WHO.map((value) => cleanGuests({ ...s, vague: undefined, details: { to: { value, words: '' } } })!);

export function pythonGuests(s: Step): string {
  const to = whom(s), give = `serve("${s.item}")`;
  return to === 'all' ? give : `${to === 'rest' ? 'else' : `if ${to === null ? '???' : to === 'child' ? 'guest.is_child' : 'not guest.is_child'}`}:\n    ${give}`;
}

const TOPICS: Topic[] = [
  { done: (s) => s.item === 'milk' && s.details.to?.value === 'child', exact: idea('kids', 'serve', 'milk', { to: 'child' }), loose: idea('milk?', 'serve', 'milk', { to: null }, 'baby_milk') },
  { done: (s) => s.item === 'chai' && ['rest', 'grown'].includes(String(s.details.to?.value)), exact: idea('rest', 'serve', 'chai', { to: 'rest' }), loose: idea('chai?', 'serve', 'chai', { to: null }, 'child_chai') },
];
export const ideasGuests = (steps: Step[]) => suggest({ topics: TOPICS, extras: [idea('grown', 'serve', 'chai', { to: 'grown' }), idea('all', 'serve', 'chai', { to: 'all' }, 'child_chai'), idea('swap', 'serve', 'milk', { to: 'grown' }, 'baby_milk')], urgentWhenStuck: [], run: runGuests }, steps);
