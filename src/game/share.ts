// A recipe as a link that can almost be read: put-pan-on.stove_pour-milk-cups.2_wait-until.x (x: nobody said).
// Dal starts with cooker~. Only actions, things and numbers travel, never the words a child said.
import { isLevel } from '../levels/index.ts';
import type { LevelId } from '../levels/index.ts';
import { MOST } from '../talk.ts';
import type { NewStep } from './program.ts';
import { fromShort } from './puzzles.ts';

export const toLink = (steps: NewStep[], level: LevelId = 'chai'): string =>
  (level === 'chai' ? '' : `${level}~`) + steps.map(({ action, item, details }) => [action, ...(item ? [item] : []), ...Object.entries(details).map(([k, d]) => `${k}.${d?.value ?? 'x'}`)].join('-')).join('_');

/** Anybody can write a link, so every step has to be one Nani knows. Otherwise the whole recipe is refused. */
export function fromLink(link: string): { level: LevelId; steps: NewStep[] } | null {
  const [dish, code] = link.includes('~') ? [link.slice(0, link.indexOf('~')), link.slice(link.indexOf('~') + 1)] : ['chai', link];
  if (!isLevel(dish)) return null;
  if (!code || code.length > 3000) return null;
  const list = code.split('_');
  if (list.length > MOST.steps) return null;
  const steps = list.map((s) => {
    const [action = '', ...rest] = s.split('-'), item = rest.find((r) => !r.includes('.'));
    const details = rest.filter((r) => r.includes('.')).map((r) => { const at = r.indexOf('.'), v = r.slice(at + 1); return [r.slice(0, at), v === 'x' ? null : /^\d+(\.\d+)?$/.test(v) ? Number(v) : v] as const; });
    return fromShort(dish, [action, item, Object.fromEntries(details)]);
  });
  return steps.every((s) => s !== null) ? { level: dish, steps } : null;
}
