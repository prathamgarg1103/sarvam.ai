// Five broken recipes. The child watches, finds the step that is wrong, and fixes it.
import { cleanStep } from './chai.ts';
import { hasGaps } from './program.ts';
import type { NewStep } from './program.ts';
import type { Step } from './types.ts';
import { run, taste } from './world.ts';

type Short = [action: string, item?: string, details?: Record<string, number | string | null>];
export function fromShort([action, item, details = {}]: Short): NewStep | null {
  return cleanStep({ action, item, details: Object.fromEntries(Object.entries(details).map(([k, v]) => [k, v === null ? null : { value: v, words: '' }])) });
}
const PAN: Short = ['put', 'pan', { on: 'stove' }], CUP: Short = ['put', 'cup', { on: 'table' }], STRAIN: Short = ['strain', 'chai', { into: 'cup' }];
const ON: Short = ['gas', undefined, { state: 'on' }], OFF: Short = ['gas', undefined, { state: 'off' }], BOIL: Short = ['wait', undefined, { until: 'boiling' }];
const milk = (cups: number | null = 2): Short => ['pour', 'milk', { cups }], tea = (spoons: number | null = 2): Short => ['add', 'tea', { spoons }];

const RECIPES = {
  /** a step is missing */
  foam: [PAN, milk(), tea(), ON, BOIL, CUP, STRAIN],
  /** two steps are the wrong way round */
  stove: [milk(), PAN, tea(), ON, BOIL, OFF, CUP, STRAIN],
  /** she waits for something that cannot happen yet */
  asleep: [PAN, milk(), tea(), BOIL, ON, OFF, CUP, STRAIN],
  /** nobody said how much */
  packet: [PAN, milk(null), tea(null), ['add', 'sugar', { spoons: null }], ON, BOIL, OFF, CUP, STRAIN],
  /** two things are wrong at once */
  crunchy: [PAN, milk(), tea(), ON, BOIL, OFF, ['pour', 'chai', { into: 'cup' }], CUP],
} satisfies Record<string, Short[]>;

export type PuzzleId = keyof typeof RECIPES;
export const PUZZLES = Object.entries(RECIPES).map(([id, list]) => ({ id: id as PuzzleId, steps: (list as Short[]).map((s) => fromShort(s)!) }));
export const isPuzzle = (x: unknown): x is PuzzleId => typeof x === 'string' && Object.hasOwn(RECIPES, x);

/** good chai, nothing left out, and no accident on the way */
export const isRight = (steps: Step[]): boolean => { const t = taste(steps); return t.works && !t.oops && !hasGaps(steps) && !run(steps).oops.length; };
