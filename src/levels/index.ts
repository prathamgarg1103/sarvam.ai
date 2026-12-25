import { chai } from './chai.ts';
import type { Level } from './level.ts';

export const LEVELS = { chai } satisfies Record<string, Level>;
export type LevelId = keyof typeof LEVELS;
export const isLevel = (x: unknown): x is LevelId => typeof x === 'string' && Object.hasOwn(LEVELS, x);
