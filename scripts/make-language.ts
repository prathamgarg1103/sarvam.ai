// Drafts a language: Sarvam Translate writes every text, then Sarvam 105B checks each one against the Hindi written by hand.
// node --env-file=.env.local scripts/make-language.ts bn ta …   Only texts that are new are sent.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { DRAFTED } from '../src/words/index.ts';
import type { Draft } from '../src/words/draft.ts';
import { everyText } from '../src/words/texts.ts';

const SCRIPT: Record<string, RegExp> = { bn: /[\u0980-\u09ff]/, mr: /[\u0900-\u097f]/, te: /[\u0c00-\u0c7f]/, ta: /[\u0b80-\u0bff]/, gu: /[\u0a80-\u0aff]/, kn: /[\u0c80-\u0cff]/, ml: /[\u0d00-\u0d7f]/, pa: /[\u0a00-\u0a7f]/, od: /[\u0b00-\u0b7f]/ };
const ENGLISH: Record<string, string> = { bn: 'Bengali', mr: 'Marathi', te: 'Telugu', ta: 'Tamil', gu: 'Gujarati', kn: 'Kannada', ml: 'Malayalam', pa: 'Punjabi', od: 'Odia' };
const KEEP = ['nani.py', 'Python', 'Sarvam AI', '1098', '112', 'Chrome', 'Safari'];
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function ask(path: string, body: object): Promise<any> {
  for (let tries = 1; ; tries++) {
    const r = await fetch(`https://api.sarvam.ai${path}`, { method: 'POST', signal: AbortSignal.timeout(60_000), headers: { 'api-subscription-key': process.env.SARVAM_API_KEY ?? '', 'content-type': 'application/json' }, body: JSON.stringify(body) });
    if (r.ok) return r.json();
    if (tries < 6 && [429, 500, 502, 503].includes(r.status)) { await sleep(2500 * tries); continue; }
    throw new Error(`${r.status} ${(await r.text()).slice(0, 160)}`);
  }
}
const zeros = [0x966, 0x9e6, 0xa66, 0xae6, 0xb66, 0xbe6, 0xc66, 0xce6, 0xd66];
const plainDigits = (s: string) => s.replace(/\p{Nd}/gu, (c) => { const z = zeros.find((b) => c.codePointAt(0)! >= b && c.codePointAt(0)! < b + 10); return z ? String(c.codePointAt(0)! - z) : c; });
const digits = (s: string) => (s.match(/\d+/g) ?? []).sort().join();
function good(lang: string, english: string, text: unknown): string | null {
  if (typeof text !== 'string') return null;
  const t = plainDigits(text).replace(/\s+/g, ' ').trim();
  if (!t || !SCRIPT[lang]!.test(t) || t.length > english.length * 2 + 24) return null;
  if (KEEP.some((k) => english.includes(k) && !t.includes(k))) return null;
  // a name that was never there: the model has put nani.py at the end of a card
  if (KEEP.some((k) => !english.includes(k) && t.includes(k))) return null;
  // English that was left in the middle, apart from the names that stay
  if (/[a-z]{3,}/i.test(KEEP.reduce((s, k) => s.replaceAll(k, ''), t))) return null;
  return digits(t) === digits(english) ? t : null;
}
const chunks = <T,>(list: T[], n: number) => Array.from({ length: Math.ceil(list.length / n) }, (_, i) => list.slice(i * n, i * n + n));

async function make(lang: string) {
  const file = `src/words/drafts/${lang}.json`, name = ENGLISH[lang]!, code = DRAFTED[lang as keyof typeof DRAFTED].code, draft: Draft = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {}, bad: string[] = [];
  const texts = [...everyText()], fresh = texts.filter(([k]) => !draft[k]);
  console.log(`${name}: ${fresh.length} new texts, about ₹${(fresh.reduce((n, [, t]) => n + t.english.length, 0) / 500 + 1).toFixed(0)}`);
  for (const group of chunks(fresh, 16)) {
    const items = group.map(([, t]) => t);
    const first = await ask('/translate', { input: items.map((t) => t.english).join('\n'), source_language_code: 'en-IN', target_language_code: code, model: 'sarvam-translate:v1', speaker_gender: 'Female' }).then((r) => String(r.translated_text).split('\n'), () => []);
    const drafts = first.length === items.length ? first : items.map(() => '');
    const check = async (some: number[]): Promise<Map<number, string>> => {
      const r = await ask('/v2/chat/completions', {
        model: 'sarvam-105b-conversations', temperature: 0.2, max_tokens: 6000,
        messages: [{ role: 'system', content: `You are a native ${name} speaker who writes for a children's cooking game. Nani, a warm and funny grandmother, talks to one child in everyday spoken ${name}, with the informal "you" a grandmother uses. A child gives Nani orders in the same informal way. Write every text in ${name} and only in ${name} letters: English words that people use, such as pan, cooker or link, are spelled in ${name} letters. Keep these exactly as they are: ${KEEP.join(', ')}. Keep every number as a digit, 0 to 9. The English and the Hindi were written by hand and are right; "where" says where the text is used. The draft was made by a machine and may be stiff or wrong. Keep the joke, and stay as short as the English. Return one text for each item, in the same order.` }, { role: 'user', content: JSON.stringify(some.map((i) => ({ english: items[i]!.english, hindi: items[i]!.hindi, where: items[i]!.where, draft: drafts[i] }))) }],
        response_format: { type: 'json_schema', json_schema: { name: 'texts', strict: true, schema: { type: 'object', properties: { texts: { type: 'array', items: { type: 'string' } } }, required: ['texts'], additionalProperties: false } } },
      }).catch(() => null);
      let out: unknown[] = []; try { out = JSON.parse(r.choices[0].message.content).texts; } catch { /* the draft is used, or it is asked again */ }
      const ok = new Map<number, string>();
      if (out.length === some.length) some.forEach((i, at) => { const t = good(lang, items[i]!.english, out[at]); if (t) ok.set(i, t); });
      return ok;
    };
    const all = items.map((_, i) => i), done = await check(all), left = all.filter((i) => !done.has(i));
    for (const part of chunks(left, 3)) for (const [i, t] of await check(part)) done.set(i, t);
    group.forEach(([key, t], i) => {
      const text = done.get(i) ?? good(lang, t.english, drafts[i]);
      if (!text) { bad.push(t.english); return; }
      const n = /\d+/.exec(t.english)?.[0]; draft[key] = key.includes('{n}') && n ? text.replace(n, '{n}') : text;
    });
  }
  // the same order as the English, so that a change is easy to read
  writeFileSync(file, `${JSON.stringify(Object.fromEntries(texts.flatMap(([k]) => (draft[k] ? [[k, draft[k]]] : []))), null, 1)}\n`);
  console.log(`${name}: done${bad.length ? `, ${bad.length} stay in English:\n  ${bad.join('\n  ')}` : ''}`);
}
const asked = process.argv.slice(2), langs = asked.length ? asked : Object.keys(DRAFTED), queue = [...langs];
await Promise.all([1, 2, 3].map(async () => { for (let l = queue.shift(); l; l = queue.shift()) await make(l).catch((e) => console.log(l, 'FAILED', e.message)); }));

