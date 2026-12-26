// A language that is only data: every English text and what it is here. scripts/make-language.ts writes these files.
import type { Words } from './index.ts';
import { en } from './en.ts';

export type Draft = Record<string, string>;
const NUMBER = /\d+(?:\.\d+)?[¼½¾]?|[¼½¾]/;
/** "Add 3 cups of dal" is kept once, as "Add {n} cups of dal" */
export const pattern = (text: string) => text.replace(NUMBER, '{n}');

/** The text in this language. One that is missing stays in English and breaks nothing. */
export function look(draft: Draft, text: string): string {
  const whole = draft[text];
  if (whole) return whole;
  // many of these languages say "1 cup" and "3 cups" alike, so one can stand in for the other
  const n = NUMBER.exec(text)?.[0], one = pattern(text), kept = n && (draft[one] ?? draft[one.replace(/\{n\} (\w+)/, '{n} $1s')]);
  return kept ? kept.replace('{n}', n) : text;
}

export function fromDraft(name: string, code: string, draft: Draft): Words {
  const t = (s: string) => look(draft, s), all = <K extends string>(o: Record<K, string>) => Object.fromEntries(Object.entries<string>(o).map(([k, v]) => [k, t(v)])) as Record<K, string>;
  return {
    name, code, lines: all(en.lines), ui: all(en.ui), oops: all(en.oops), puzzles: all(en.puzzles),
    dishes: { chai: all(en.dishes.chai), cooker: all(en.dishes.cooker), guests: all(en.dishes.guests) },
    card: (s) => { const { text, gap } = en.card(s); return { text: t(text), ...(gap && { gap: t(gap) }) }; },
    answer: (s) => t(en.answer(s)),
  };
}
