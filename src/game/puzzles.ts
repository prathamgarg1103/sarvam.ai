// Broken recipes, five for each level. The child watches, finds the step that is wrong, and fixes it.
import { LEVELS } from '../levels/index.ts';
import type { LevelId } from '../levels/index.ts';
import { hasGaps } from './program.ts';
import type { NewStep } from './program.ts';
import type { Step } from './types.ts';

type Short = [action: string, item?: string, details?: Record<string, number | string | null>];
export function fromShort(level: LevelId, [action, item, details = {}]: Short): NewStep | null {
  return LEVELS[level].clean({ action, item, details: Object.fromEntries(Object.entries(details).map(([k, v]) => [k, v === null ? null : { value: v, words: '' }])) });
}
const PAN: Short = ['put', 'pan', { on: 'stove' }], CUP: Short = ['put', 'cup', { on: 'table' }], STRAIN: Short = ['strain', 'chai', { into: 'cup' }];
const ON: Short = ['gas', undefined, { state: 'on' }], OFF: Short = ['gas', undefined, { state: 'off' }], BOIL: Short = ['wait', undefined, { until: 'boiling' }];
const milk = (cups: number | null = 2): Short => ['pour', 'milk', { cups }], tea = (spoons: number | null = 2): Short => ['add', 'tea', { spoons }];

const COOKER: Short = ['put', 'cooker', { on: 'stove' }], DAL: Short = ['add', 'dal', { cups: 1 }], WATER: Short = ['pour', 'water', { cups: 3 }], SALT: Short = ['add', 'salt', { spoons: 1 }], LID: Short = ['close', 'lid'], OPEN: Short = ['open', 'lid'], NO_STEAM: Short = ['wait', undefined, { until: 'nosteam' }];
const whistles = (n: number | null): Short => ['wait', undefined, { whistles: n }];

const CHAI = {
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
const DALS = {
  /** a loop with no end */
  night: [COOKER, DAL, WATER, SALT, LID, ON, whistles(null), OFF, NO_STEAM, OPEN],
  /** a loop that stops too soon */
  raw: [COOKER, DAL, WATER, SALT, LID, ON, whistles(1), OFF, NO_STEAM, OPEN],
  /** a loop that runs too long */
  black: [COOKER, DAL, WATER, SALT, LID, ON, whistles(8), OFF, NO_STEAM, OPEN],
  /** a loop waiting for something that cannot happen */
  silent: [COOKER, DAL, WATER, SALT, ON, whistles(3), OFF, LID, NO_STEAM, OPEN],
  /** the second loop is missing */
  shut: [COOKER, DAL, WATER, SALT, LID, ON, whistles(3), OFF, OPEN],
} satisfies Record<string, Short[]>;

const give = (drink: string, to: string | null): Short => ['serve', drink, { to }];
const VISITS = {
  /** no rule at all */
  toddler: [give('chai', 'all')],
  /** an if with nothing for the others */
  forgot: [give('milk', 'child')],
  /** the rule is the wrong way round */
  swapped: [give('milk', 'grown'), give('chai', 'rest')],
  /** a rule that never says for whom */
  whom: [give('milk', 'child'), give('chai', null)],
  /** otherwise, before there is anything to be other than */
  otherwise: [give('chai', 'rest'), give('milk', 'child')],
} satisfies Record<string, Short[]>;

export type PuzzleId = keyof typeof CHAI | keyof typeof DALS | keyof typeof VISITS;
export type Puzzle = { id: PuzzleId; level: LevelId; steps: NewStep[] };
const list = (level: LevelId, all: Record<string, Short[]>): Puzzle[] => Object.entries(all).map(([id, steps]) => ({ id: id as PuzzleId, level, steps: steps.map((s) => fromShort(level, s)!) }));
export const PUZZLES: Puzzle[] = [...list('chai', CHAI), ...list('cooker', DALS), ...list('guests', VISITS)];
export const isPuzzle = (x: unknown): x is PuzzleId => PUZZLES.some((p) => p.id === x);

/** good food, nothing left out, and no accident on the way */
export function isRight(steps: Step[], level: LevelId = 'chai'): boolean { const { run, taste } = LEVELS[level], t = taste(steps); return t.works && !t.oops && !hasGaps(steps) && !run(steps).oops.length; }
