import { chai } from './chai.ts';
import { cooker } from './cooker.ts';
import { guests } from './guests.ts';
import type { Level } from './level.ts';

export const LEVELS = { chai, cooker, guests } satisfies Record<string, Level>;
export type LevelId = keyof typeof LEVELS;
export const isLevel = (x: unknown): x is LevelId => typeof x === 'string' && Object.hasOwn(LEVELS, x);
