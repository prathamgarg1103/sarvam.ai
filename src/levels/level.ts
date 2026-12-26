// What every level gives the rest of the game. The screen, the server and the voice know nothing else about a dish.
import type { Edit, NewStep } from '../game/program.ts';
import type { Idea } from '../game/ideas.ts';
import type { Kitchen, Outcome, Step, Tasting } from '../game/types.ts';
import type { LineId } from '../words/lines.ts';

/** One thing that can be said about an action: how much, or which. */
export type DetailSpec =
  | { type: 'number'; most: number; means: string }
  | { type: 'choice'; /** value -> what it means */ choices: Record<string, string> };

export type ActionSpec = {
  /** in plain English, for Sarvam 105B */
  means: string;
  /** item -> what people call it at home */
  items?: Record<string, string>;
  details?: Record<string, DetailSpec>;
};

/** The only things 105B may choose from. Our own code checks its answer against the same list. */
export type Vocabulary = {
  actions: Record<string, ActionSpec>;
  /** how people say things at home, and what that means here */
  sayings: string[];
  /** words Saaras should expect to hear: 50 at most, 64 characters each */
  listenFor: { en: string[]; hi: string[] };
};

export type { LevelId } from './index.ts';
export type Level = {
  id: string;
  /** what Nani asks for */
  goal: LineId;
  vocabulary: Vocabulary;
  /** turns anything into a step she knows, or null: used on the AI's answers and on saved games */
  clean(raw: unknown): NewStep | null;
  run(steps: Step[]): Outcome;
  taste(steps: Step[]): Tasting;
  /** a nudge about the next thing to say, never the answer */
  hint(steps: Step[]): LineId;
  /** two to four things to tap */
  ideas(steps: Step[]): Idea[];
  /** the ways to finish or change a step by tapping, each a whole step */
  answers(step: NewStep): NewStep[];
  /** the step as Python; ??? marks what nobody said */
  python(step: Step): string;
  /** the kitchen before the first step */
  fresh(): Kitchen;
};
export type { Edit, NewStep };
