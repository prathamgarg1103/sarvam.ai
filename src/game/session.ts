// One round of the game: the recipe so far, the accidents seen, and what Nani says when she tastes it.
import { applyEdit, hasGaps, stars } from './program.ts';
import type { Edit } from './program.ts';
import type { OopsId, Step, Tasting } from './types.ts';
import { hint, run, taste } from './world.ts';
import type { LineId } from '../words/lines.ts';

export type Game = {
  steps: Step[];
  /** accidents since the kitchen was last cleaned */
  seen: OopsId[];
  tasted: Tasting | null;
  stars: 0 | 1 | 2 | 3;
  /** what went wrong at the last tasting, so that the second time brings a hint */
  failed: string | null;
  /** the game before the last change, for Undo */
  before: Game | null;
};

export const newGame = (): Game => ({ steps: [], seen: [], tasted: null, stars: 0, failed: null, before: null });
const add = (seen: OopsId[], more: (OopsId | undefined)[]) => [...new Set([...seen, ...more.filter((o) => o !== undefined)])];

/** Returns the same game when the edit changes nothing. */
export function change(g: Game, edit: Edit): Game {
  const steps = applyEdit(g.steps, edit);
  return steps === g.steps ? g : { ...g, steps, seen: add(g.seen, run(steps).oops), tasted: null, stars: 0, before: { ...g, before: null } };
}

export const undo = (g: Game): Game => g.before ?? g;
export const startOver = (g: Game): Game => (g.steps.length ? { ...newGame(), before: { ...g, before: null } } : g);

/** Nani tastes it. The rules decide how it went; `says` is what she says about it, in order. */
export function serve(g: Game): { game: Game; says: LineId[] } {
  const tasted = taste(g.steps), wrong = tasted.works ? null : (tasted.oops ?? tasted.line), seen = add(g.seen, [tasted.oops]), n = stars(g.steps, seen);
  const says = [tasted.line];
  if (wrong && wrong === g.failed) says.push(hint(g.steps));
  if (tasted.works && !tasted.oops && n < 3) says.push(hasGaps(g.steps) ? 'almost_gaps' : 'almost_break');
  return { game: { ...g, seen, tasted, stars: n, failed: wrong }, says };
}
