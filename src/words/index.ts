import type { OopsId, Step } from '../game/types.ts';
import type { LineId } from './lines.ts';
import { en } from './en.ts';
import { hi } from './hi.ts';

export type Card = { text: string; /** what was left out, as a question */ gap?: string };

/** the words on the buttons and around the kitchen */
export type Ui = Record<
  | 'tagline' | 'grownUps' | 'recipe' | 'empty' | 'ideas' | 'serve' | 'album' | 'albumEmpty' | 'notFound' | 'undo' | 'startOver' | 'close' | 'language' | 'nextOne'
  | 'moveUp' | 'moveDown' | 'takeOut' | 'sayAgain' | 'lookHere' | 'notReached'
  | 'starWorks' | 'starExact' | 'starFixed' | 'stars' | 'yourProgram' | 'yourProgramWhy' | 'keepPlaying'
  | 'talk' | 'listening' | 'letGo' | 'thinking' | 'cancel' | 'type' | 'typeHere' | 'send' | 'noMic' | 'yes' | 'no' | 'youSaid' | 'tryAgain'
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
};

export const WORDS = { en, hi } satisfies Record<string, Words>;
export type Lang = keyof typeof WORDS;
export const isLang = (x: unknown): x is Lang => typeof x === 'string' && Object.hasOwn(WORDS, x);
