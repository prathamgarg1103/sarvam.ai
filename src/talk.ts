// What the phone sends when the child talks, and what comes back. Shared by the screen and the server.
//
// POST /api/turn, a form with: level, lang, steps (the recipe so far, as JSON) and either `audio` (one clip) or `text`.
// The answer is lines of JSON (application/x-ndjson): first { heard }, as soon as Saaras has it, then one Reply.
// GET /api/turn answers 204 when Nani can listen, and 503 when there is no Sarvam key.
import type { Edit } from './game/program.ts';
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

export const MOST = { seconds: 20, clipBytes: 1_200_000, textLength: 200, steps: 40 } as const;
