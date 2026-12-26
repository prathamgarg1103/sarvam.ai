import type { PuzzleId } from '../game/puzzles.ts';
import type { LevelId } from '../levels/index.ts';
import type { OopsId, Step } from '../game/types.ts';
import type { LineId } from './lines.ts';
import { en } from './en.ts';
import { hi } from './hi.ts';

export type Card = { text: string; /** what was left out, as a question */ gap?: string };

/** the words on the buttons and around the kitchen */
export type Ui = Record<
  | 'tagline' | 'grownUps' | 'recipe' | 'empty' | 'ideas' | 'serve' | 'album' | 'albumEmpty' | 'notFound' | 'undo' | 'startOver' | 'close' | 'language' | 'nextOne'
  | 'moveUp' | 'moveDown' | 'takeOut' | 'sayAgain' | 'lookHere' | 'notReached'
  | 'starExact' | 'starFixed' | 'stars' | 'yourProgram' | 'yourProgramWhy' | 'keepPlaying'
  | 'talk' | 'listening' | 'letGo' | 'tapAgain' | 'talkOrType' | 'puzzles' | 'puzzlesWhy' | 'nextPuzzle' | 'ownKitchen' | 'dare' | 'copied' | 'kitchens' | 'thinking' | 'cancel' | 'type' | 'typeHere' | 'send' | 'noMic' | 'yes' | 'no' | 'youSaid' | 'tryAgain'
  | 'micTitle' | 'micWhy' | 'micOk' | 'micNo' | 'dangerTitle' | 'childline' | 'emergency' | 'backToGame' | 'madeWith',
  string
>;

export type Words = {
  /** the language's own name, for the picker */
  name: string;
  /** what Saaras and Bulbul call it */
  code: string;
  lines: Record<LineId, string>;
  card: (s: Step) => Card;
  /** just the part that finishes a card: "2 cups", "On the stove" */
  answer: (s: Pick<Step, 'item' | 'details'>) => string;
  ui: Ui;
  oops: Record<OopsId, string>;
  /** the same few things for each dish */
  dishes: Record<LevelId, Record<'name' | 'works' | 'broke' | 'friendBroke', string>>;
  /** what is seen when it goes wrong, never why */
  puzzles: Record<PuzzleId, string>;
};

/** in the order of the picker */
export const LANGS = ['en', 'hi'] as const;
export type Lang = (typeof LANGS)[number];
export const isLang = (x: unknown): x is Lang => (LANGS as readonly unknown[]).includes(x);
/** each language's own name, for the picker */
export const NAMES: Record<Lang, string> = { en: 'English', hi: 'हिन्दी' };
/** drafted by Sarvam Translate, and not yet checked by a person who speaks it */
export const isDraft = (_: Lang): boolean => false;
/** WORDS[lang] can be used once this resolves. English and Hindi always can. */
export const fetchWords = async (_: Lang): Promise<void> => {};
export const WORDS: Record<Lang, Words> = { en, hi };
