// Every English text a player can meet, cards included. New dishes and lines are found by themselves.
import { LEVELS } from '../levels/index.ts';
import type { Step } from '../game/types.ts';
import { pattern } from './draft.ts';
import { WORDS } from './index.ts';

/** every kind of step, with one of something, with several, and with nothing said */
export function everyStep(): Step[] {
  const steps: Step[] = [];
  for (const level of Object.values(LEVELS)) for (const [action, spec] of Object.entries(level.vocabulary.actions)) for (const item of Object.keys(spec.items ?? { '': '' })) {
    const details = Object.entries(spec.details ?? {}).flatMap(([name, d]) => (d.type === 'number' ? [1, 3] : Object.keys(d.choices)).map((value) => ({ [name]: { value, words: '' } })));
    const into = details.filter((d) => 'into' in d);
    for (const d of [{}, ...details, ...details.flatMap((a) => into.map((b) => ({ ...a, ...b })))]) { const step = level.clean({ action, item: item || undefined, details: d }); if (step) steps.push({ id: '', ...step }); }
  }
  return steps;
}
/** The English text by its pattern, with the Hindi beside it to show what is meant. */
export function everyText(): Map<string, { english: string; hindi: string; where: string }> {
  const { en, hi } = WORDS, found = new Map<string, { english: string; hindi: string; where: string }>();
  const add = (english: string | undefined, hindi: string | undefined, where: string) => { if (english && hindi && !found.has(pattern(english))) found.set(pattern(english), { english, hindi, where }); };
  for (const part of ['lines', 'ui', 'oops', 'puzzles'] as const) for (const [k, v] of Object.entries(en[part])) add(v, (hi[part] as Record<string, string>)[k], { lines: 'Nani says it out loud', ui: 'a button or a label on the screen, very short', oops: 'the name of a funny accident', puzzles: 'the name of a broken recipe' }[part]);
  for (const dish of Object.keys(en.dishes) as (keyof typeof en.dishes)[]) for (const [k, v] of Object.entries(en.dishes[dish])) add(v, (hi.dishes[dish] as Record<string, string>)[k], 'a label on the screen');
  for (const s of everyStep()) { const a = en.card(s), b = hi.card(s); add(a.text, b.text, 'one step of a recipe, as an order to Nani'); add(a.gap, b.gap, 'Nani asks what was left out'); add(en.answer(s), hi.answer(s), 'a short answer to tap'); }
  return found;
}
