// Things to tap: what can be said next, said well, said loosely, or said too early. Every dish has its own list.
import type { NewStep } from './program.ts';
import type { Action, Item, OopsId, Outcome, Step } from './types.ts';

export type Idea = { id: string; step: NewStep; /** the accident it is likely to cause */ oops?: OopsId };
export type Topic = { done: (s: Step) => boolean; exact: Idea; loose?: Idea };

export const idea = (id: string, action: Action, item: Item | undefined, details: Record<string, string | number | null>, oops?: OopsId): Idea => ({
  id, ...(oops && { oops }),
  step: { action, ...(item && { item }), details: Object.fromEntries(Object.entries(details).map(([k, v]) => [k, v === null ? null : { value: v, words: '' }])) },
});

/** Two to four things to tap: the next one said well, the same one said loosely, and something out of order. */
export function suggest({ topics, extras, urgentWhenStuck, run }: { topics: Topic[]; extras: Idea[]; urgentWhenStuck: string[]; run: (s: Step[]) => Outcome }, steps: Step[]): Idea[] {
  const stuck = run(steps).stoppedAt, same = (i: Idea) => steps.some((s) => s.action === i.step.action && s.item === i.step.item && JSON.stringify(Object.keys(s.details)) === JSON.stringify(Object.keys(i.step.details)) && Object.entries(s.details).every(([k, d]) => (d?.value ?? null) === (i.step.details[k]?.value ?? null)));
  const left = topics.filter((t) => !steps.some(t.done)), urgent = left.filter((t) => stuck && urgentWhenStuck.includes(t.exact.id));
  const [next, second, , later] = [...urgent, ...left.filter((t) => !urgent.includes(t))];
  const shown = [next?.loose, next?.exact, second?.exact, stuck ? undefined : (later ?? second)?.loose ?? later?.exact].filter((i): i is Idea => !!i && !same(i));
  const some = [...new Set(shown)];
  if (some.length < 2) some.push(...extras.filter((i) => !same(i)).slice(0, 2 - some.length));
  // a different order each time, but always the same one for the same steps
  return some.sort((a, b) => order(a.id, steps.length) - order(b.id, steps.length));
}
const order = (id: string, n: number) => [...id].reduce((h, c) => (Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0), 2166136261 + n * 7919) % 97;
