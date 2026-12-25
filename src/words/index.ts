import type { OopsId, Step } from '../game/types.ts';
import type { LineId } from './lines.ts';
import { en } from './en.ts';
import { hi } from './hi.ts';

export type Card = { text: string; /** what was left out, as a question */ gap?: string };

export type Words = {
  /** the language's own name, for the picker */
  name: string;
  /** what Saaras and Bulbul call it */
  code: string;
  lines: Record<LineId, string>;
  card: (s: Step) => Card;
  oops: Record<OopsId, string>;
};

export const WORDS = { en, hi } satisfies Record<string, Words>;
export type Lang = keyof typeof WORDS;
export const isLang = (x: unknown): x is Lang => typeof x === 'string' && Object.hasOwn(WORDS, x);
