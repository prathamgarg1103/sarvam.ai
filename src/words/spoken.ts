// What Bulbul is given to say. It can differ from what is written on the screen.
import type { Lang } from './index.ts';

/** Goes in the address of a recording, so that a changed text gets a new one. */
export const mark = (text: string): string => [...text].reduce((h, c) => Math.imul(h ^ c.codePointAt(0)!, 16777619) >>> 0, 2166136261).toString(36);

/** Hindi words inside English lines are spelled in Devanagari, or "beta" comes out as the Greek letter. */
const HOME: [RegExp, string][] = [[/\bbeta\b/gi, 'बेटा'], [/\bNamaste\b/g, 'नमस्ते'], [/\bArre\b/g, 'अरे'], [/\bChhee\b/g, 'छी'], [/\bNana\b/g, 'नाना']];

export function spoken(text: string, lang: Lang): string {
  let s = text.replace(/nani\.py/gi, 'nani dot pie').replace(/\bZz+\b/gi, 'Hmmm').replace(/\?{2,}/g, '?').replace(/\.{3}|…/g, ', ').replace(/\s*,(\s*,)+/g, ',').replace(/ +([,.!?])/g, '$1').replace(/,\s*([.!?])/g, '$1');
  if (lang === 'en') for (const [word, home] of HOME) s = s.replace(word, home);
  return s.replace(/\s+/g, ' ').trim();
}
