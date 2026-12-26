// Nani's voice in the drafted languages: made by Bulbul the first time a line is needed, then kept by the host.
// Only lines written ahead can be asked for, so nobody can use this to say something else.
import { mark, spoken } from '../words/spoken.ts';
import { codeOf, fetchWords, isDraft, isLang, WORDS } from '../words/index.ts';
import { LINES } from '../words/lines.ts';
import type { LineId } from '../words/lines.ts';
import { SarvamTrouble } from './sarvam.ts';
import type { Sarvam } from './sarvam.ts';

const SPEAKERS: Record<string, string> = {
  bn: 'roopa_bn_conversational', mr: 'rupali_mr_stories', te: 'kavitha_te_narration', ta: 'meenakshi_ta_narration', gu: 'pooja_gu_conversational',
  kn: 'chaitra_kn_narration', ml: 'anagha_ml_companion', pa: 'harpreet_pa_narration', od: 'soumya_or_stories',
};
const A_YEAR = 'public, max-age=31536000, s-maxage=31536000, immutable';

/** Every line has exactly one address. Any other would be a way around the host's copy, and cost credits each time. */
export async function voice(lang: string, line: string, query: string, sarvam: Sarvam): Promise<Response> {
  if (!isLang(lang) || !isDraft(lang) || !(LINES as readonly string[]).includes(line)) return new Response(null, { status: 404 });
  await fetchWords(lang);
  if (query !== `?v=${mark(WORDS[lang].lines[line as LineId])}`) return new Response(null, { status: 404 });
  try {
    const sound = await sarvam.speak(spoken(WORDS[lang].lines[line as LineId], lang), codeOf(lang), { speaker: SPEAKERS[lang]!, pace: 0.95 });
    return new Response(sound, { headers: { 'content-type': 'audio/mpeg', 'cache-control': A_YEAR } });
  } catch (e) {
    console.error('voice:', e instanceof SarvamTrouble ? e.message : (e as Error)?.name);
    return new Response(null, { status: 503, headers: { 'cache-control': 'no-store' } });
  }
}
