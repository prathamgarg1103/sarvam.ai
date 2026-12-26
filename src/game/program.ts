// The child's program: how it is edited, how it reads as Python, and how many stars it earns.
import { run, taste } from './world.ts';
import type { GameEvent, OopsId, Outcome, Step, Tasting } from './types.ts';

/** the rules of a dish; chai's unless something else is cooking */
type Rules = { run(s: Step[]): Outcome; taste(s: Step[]): Tasting };
const CHAI: Rules = { run, taste };

export type NewStep = Omit<Step, 'id'>;
export type Edit =
  | { kind: 'add'; steps: NewStep[] }
  | { kind: 'change'; id: string; step: NewStep }
  | { kind: 'remove'; id: string }
  | { kind: 'move'; id: string; to: number };

/** put("pan", on="stove"). What nobody said shows as ???. */
export function toPython(s: Step): string {
  const show = (v: number | string | null | undefined) => (v == null ? '???' : typeof v === 'number' ? String(v) : `"${v}"`);
  if (s.action === 'gas') return `gas(${show(s.details.state?.value)})`;
  const item = s.item ?? (s.action === 'stir' ? 'pan' : undefined);
  return `${s.action}(${[...(item ? [show(item)] : []), ...Object.entries(s.details).map(([k, d]) => `${k}=${show(d?.value)}`)].join(', ')})`;
}

const withIds = (old: Step[], fresh: NewStep[]): Step[] => {
  const top = Math.max(0, ...old.map((s) => Number(/\d+$/.exec(s.id)?.[0] ?? 0)));
  return fresh.map((s, i) => ({ id: `s${top + i + 1}`, ...s }));
};
const endsSomewhere = (s: NewStep) => s.action === 'wait' && Object.values(s.details).some((d) => d !== null);

/** Returns the same list when there is nothing to do, and never changes the old one. */
export function applyEdit(steps: Step[], edit: Edit, rules = CHAI): Step[] {
  if (edit.kind === 'add') {
    if (!edit.steps.length) return steps;
    // She is still standing at a wait that never ends, so whatever is said now happens before it.
    const stuck = steps.findIndex((s) => s.id === rules.run(steps).stoppedAt), [first, ...rest] = edit.steps;
    if (stuck < 0) return [...steps, ...withIds(steps, edit.steps)];
    const wait = steps[stuck]!;
    if (endsSomewhere(first!) && !endsSomewhere(wait)) return [...steps.slice(0, stuck), { ...first!, id: wait.id }, ...withIds(steps, rest), ...steps.slice(stuck + 1)];
    return [...steps.slice(0, stuck), ...withIds(steps, edit.steps), ...steps.slice(stuck)];
  }
  const at = steps.findIndex((s) => s.id === edit.id), old = steps[at];
  if (!old) return steps;
  if (edit.kind === 'change') return steps.map((s) => (s === old ? { ...edit.step, id: old.id } : s));
  const without = steps.filter((s) => s !== old);
  if (edit.kind === 'remove') return without;
  const to = Math.min(Math.max(0, edit.to), without.length);
  return [...without.slice(0, to), old, ...without.slice(to)];
}

/** What to act out after a change: only the new steps, or everything again, quickly up to the change at `from`. */
export function whatToPlay(old: Step[], now: Step[], rules = CHAI): { reset: boolean; events: GameEvent[]; from: number } {
  const differs = now.findIndex((s, i) => JSON.stringify(s) !== JSON.stringify(old[i])), same = differs < 0 ? now.length : differs, { events } = rules.run(now);
  return same === old.length ? { reset: false, events: events.slice(same), from: 0 } : { reset: true, events, from: Math.min(same, events.length) };
}

export const hasGaps = (steps: Step[]): boolean => steps.some((s) => Object.values(s.details).includes(null));

/** One when it works, one when nothing is left out, one for an accident caused and then fixed. */
export function stars(steps: Step[], seen: OopsId[], rules = CHAI): 0 | 1 | 2 | 3 {
  const t = rules.taste(steps);
  if (!t.works) return 0;
  const now = [...rules.run(steps).oops, t.oops], fixed = seen.some((o) => !now.includes(o));
  return (1 + Number(!hasGaps(steps)) + Number(fixed)) as 1 | 2 | 3;
}

/** 1.5 is written 1½ */
export function fraction(n: number): string {
  const whole = Math.floor(n), part = { 0.25: '¼', 0.5: '½', 0.75: '¾' }[n - whole];
  return part ? `${whole || ''}${part}` : String(n);
}
