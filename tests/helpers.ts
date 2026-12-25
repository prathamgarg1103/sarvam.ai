import type { Action, Detail, Item, Step } from '../src/game/types.ts';

let n = 0;
/** step('pour', 'milk', { cups: 2 }) . A detail given as null was not said. */
export function step(action: Action, item?: Item, details: Record<string, number | string | null> = {}, vague?: string): Step {
  const d: Record<string, Detail | null> = {};
  for (const [k, v] of Object.entries(details)) d[k] = v === null ? null : { value: v, words: String(v) };
  return { id: `t${++n}`, action, ...(item && { item }), details: d, ...(vague && { vague }) };
}

export const pan = () => step('put', 'pan', { on: 'stove' });
export const milk = (cups: number | null = 2) => step('pour', 'milk', { cups });
export const tea = (spoons: number | null = 2) => step('add', 'tea', { spoons });
export const sugar = (spoons: number | null = 2) => step('add', 'sugar', { spoons });
export const gasOn = () => step('gas', undefined, { state: 'on' });
export const gasOff = () => step('gas', undefined, { state: 'off' });
export const untilBoiling = () => step('wait', undefined, { until: 'boiling' });
export const cup = () => step('put', 'cup', { on: 'table' });
export const strain = () => step('strain', 'chai', { into: 'cup' });
export const pourChai = (into: string | null = 'cup') => step('pour', 'chai', { into });

/** the shortest recipe that gives good chai */
export const recipe = () => [pan(), milk(), tea(), gasOn(), untilBoiling(), gasOff(), cup(), strain()];
