import type { PuzzleId } from '../game/puzzles.ts';
import type { LevelId } from '../levels/index.ts';
import type { OopsId, Step } from '../game/types.ts';
import type { LineId } from './lines.ts';
import { fromDraft } from './draft.ts';
import type { Draft } from './draft.ts';
import { en } from './en.ts';
import { hi } from './hi.ts';

export type Card = { text: string; /** what was left out, as a question */ gap?: string };

/** the words on the buttons and around the kitchen */
export type Ui = Record<
  | 'tagline' | 'grownUps' | 'recipe' | 'empty' | 'ideas' | 'serve' | 'album' | 'albumEmpty' | 'notFound' | 'undo' | 'startOver' | 'close' | 'language' | 'nextOne'
  | 'moveUp' | 'moveDown' | 'takeOut' | 'sayAgain' | 'lookHere' | 'notReached'
  | 'starExact' | 'starFixed' | 'stars' | 'yourProgram' | 'yourProgramWhy' | 'keepPlaying'
  | 'talk' | 'listening' | 'letGo' | 'tapAgain' | 'talkOrType' | 'puzzles' | 'puzzlesWhy' | 'nextPuzzle' | 'ownKitchen' | 'dare' | 'copied' | 'kitchens' | 'family' | 'familyWhy' | 'familyVoice' | 'familyStop' | 'familyPhoto' | 'writtenIn' | 'reading' | 'familyRead' | 'familySkipped' | 'familyCook' | 'familyNone' | 'familyTrouble' | 'familyNote' | 'familyOk' | 'thinking' | 'cancel' | 'type' | 'typeHere' | 'send' | 'noMic' | 'yes' | 'no' | 'youSaid' | 'tryAgain'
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

/** Drafted by Sarvam Translate and Sarvam 105B, and not yet checked by a person who speaks them. */
export const DRAFTED = {
  bn: { name: 'বাংলা', code: 'bn-IN' }, mr: { name: 'मराठी', code: 'mr-IN' }, te: { name: 'తెలుగు', code: 'te-IN' }, ta: { name: 'தமிழ்', code: 'ta-IN' }, gu: { name: 'ગુજરાતી', code: 'gu-IN' },
  kn: { name: 'ಕನ್ನಡ', code: 'kn-IN' }, ml: { name: 'മലയാളം', code: 'ml-IN' }, pa: { name: 'ਪੰਜਾਬੀ', code: 'pa-IN' }, od: { name: 'ଓଡ଼ିଆ', code: 'od-IN' },
} as const;
type Drafted = keyof typeof DRAFTED;
/** in the order of the picker */
export const LANGS = ['en', 'hi', ...(Object.keys(DRAFTED) as Drafted[])] as const;
export type Lang = (typeof LANGS)[number];
export const isLang = (x: unknown): x is Lang => (LANGS as readonly unknown[]).includes(x);
export const isDraft = (l: Lang): l is Drafted => l !== 'en' && l !== 'hi';
/** each language's own name, for the picker */
export const NAMES = Object.fromEntries(LANGS.map((l) => [l, isDraft(l) ? DRAFTED[l].name : { en, hi }[l].name])) as Record<Lang, string>;
/** what Sarvam calls it */
export const codeOf = (l: Lang): string => (isDraft(l) ? DRAFTED[l].code : { en, hi }[l].code);

/** A drafted language answers in English until fetchWords has brought its texts. */
export const WORDS = Object.fromEntries(LANGS.map((l) => [l, l === 'hi' ? hi : en])) as Record<Lang, Words>;
const FILES: Record<Drafted, () => Promise<{ default: Draft }>> = {
  bn: () => import('./drafts/bn.json', { with: { type: 'json' } }), mr: () => import('./drafts/mr.json', { with: { type: 'json' } }), te: () => import('./drafts/te.json', { with: { type: 'json' } }),
  ta: () => import('./drafts/ta.json', { with: { type: 'json' } }), gu: () => import('./drafts/gu.json', { with: { type: 'json' } }), kn: () => import('./drafts/kn.json', { with: { type: 'json' } }),
  ml: () => import('./drafts/ml.json', { with: { type: 'json' } }), pa: () => import('./drafts/pa.json', { with: { type: 'json' } }), od: () => import('./drafts/od.json', { with: { type: 'json' } }),
};
export async function fetchWords(l: Lang): Promise<void> {
  if (isDraft(l) && WORDS[l] === en) WORDS[l] = fromDraft(DRAFTED[l].name, DRAFTED[l].code, (await FILES[l]()).default);
}
