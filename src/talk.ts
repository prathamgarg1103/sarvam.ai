// What the phone sends when the child talks, and what comes back. Shared by the screen and the server.
//
// POST /api/turn, a form with: level, lang, steps (the recipe so far, as JSON) and either `audio` (one clip) or `text`.
// The answer is lines of JSON (application/x-ndjson): first { heard }, as soon as Saaras has it, then one Reply.
// GET /api/turn answers 204 when Nani can listen, and 503 when there is no Sarvam key.
import type { Edit, NewStep } from './game/program.ts';
import type { LineId } from './words/lines.ts';

export type Reply =
  /** change the recipe */
  | { edit: Edit }
  /** Nani only says something */
  | { say: LineId }
  /** she asks yes or no first, and yes makes the edit */
  | { ask: { line: 'ask_sure'; edit: Edit } }
  | { do: 'serve' | 'undo' | 'start_over' }
  /** the child may be hurt or in danger: show the helplines */
  | { danger: true };

export type TurnLine = { heard: string } | Reply;

export const MOST = { seconds: 20, clipBytes: 1_200_000, textLength: 200, steps: 40, photoBytes: 3_000_000, recipeText: 1500, telling: 28 } as const;

/** POST /api/recipe answers with what was read (and what it says in the child's language), then the steps. */
export type RecipeLine = { read: string; here?: string } | { steps: NewStep[]; /** things she does not know yet */ skipped: number } | { none: true } | { trouble: true };
/** what a page can be written in: the game's languages and three more that Sarvam reads */
export const PAGES = {
  en: { name: 'English', code: 'en-IN' }, hi: { name: 'हिन्दी', code: 'hi-IN' }, bn: { name: 'বাংলা', code: 'bn-IN' }, mr: { name: 'मराठी', code: 'mr-IN' }, te: { name: 'తెలుగు', code: 'te-IN' }, ta: { name: 'தமிழ்', code: 'ta-IN' },
  gu: { name: 'ગુજરાતી', code: 'gu-IN' }, kn: { name: 'ಕನ್ನಡ', code: 'kn-IN' }, ml: { name: 'മലയാളം', code: 'ml-IN' }, pa: { name: 'ਪੰਜਾਬੀ', code: 'pa-IN' }, od: { name: 'ଓଡ଼ିଆ', code: 'od-IN' },
  ur: { name: 'اردو', code: 'ur-IN' }, as: { name: 'অসমীয়া', code: 'as-IN' }, ne: { name: 'नेपाली', code: 'ne-IN' },
} as const;
