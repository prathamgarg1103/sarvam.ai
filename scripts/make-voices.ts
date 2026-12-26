// Records everything Nani can say with Sarvam's Bulbul, and lets Saaras listen back to find bad recordings.
// node --env-file=.env.local scripts/make-voices.ts samples | record | check   (optional: en hi)
// A line is recorded again only when its text, voice or speed has changed.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { WORDS } from '../src/words/index.ts';
import type { Lang } from '../src/words/index.ts';
import { spoken } from '../src/words/spoken.ts';

type Voice = { speaker: string; pace: number };
const VOICES = JSON.parse(readFileSync('scripts/voices.json', 'utf8')) as Record<string, Voice>;
const TRY: Record<string, string[]> = {
  en: ['chandrika_en_stories', 'aditi_en_stories', 'aparna_en_edtech', 'shabana_en_edtech'],
  hi: ['roopa_hi_companion', 'roopa_hi_narration', 'suman_hi_companion', 'shalini_hi_companion'],
};
const [what = '', ...asked] = process.argv.slice(2), langs = (asked.length ? asked : Object.keys(VOICES)) as Lang[], key = process.env.SARVAM_API_KEY ?? '';
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function ask(path: string, body: object | (() => FormData)): Promise<Record<string, unknown>> {
  for (let tries = 1; ; tries++) {
    const form = typeof body === 'function';
    const r = await fetch(`https://api.sarvam.ai${path}`, { method: 'POST', signal: AbortSignal.timeout(40_000), headers: { 'api-subscription-key': key, ...(!form && { 'content-type': 'application/json' }) }, body: form ? body() : JSON.stringify(body) });
    if (r.ok) return r.json() as Promise<Record<string, unknown>>;
    if (tries < 5 && [429, 500, 502, 503].includes(r.status)) { await sleep(2000 * tries); continue; }
    throw new Error(`${r.status} ${(await r.text()).slice(0, 160)}`);
  }
}
async function say(text: string, lang: Lang, { speaker, pace }: Voice): Promise<Buffer> {
  const r = await ask('/text-to-speech', { text, language_code: WORDS[lang].code, model: 'bulbul:v4-flash', speaker, pace, temperature: 0.5, output_audio_codec: 'mp3', speech_sample_rate: 24000 });
  const sound = Buffer.from(((r.audios as string[] | undefined) ?? []).join(''), 'base64');
  if (sound.length < 1500) throw new Error('empty recording');
  return sound;
}
/** at most four at a time; one that fails does not stop the rest */
async function each<T>(list: T[], name: (t: T) => string, job: (t: T) => Promise<void>) {
  const queue = [...list], failed: string[] = [];
  await Promise.all([1, 2, 3, 4].map(async () => { for (let t = queue.shift(); t !== undefined; t = queue.shift()) try { await job(t); } catch (e) { failed.push(`${name(t)}: ${(e as Error).message}`); } }));
  if (failed.length) { console.log(`FAILED ${failed.length}\n${failed.join('\n')}`); process.exitCode = 1; }
}
const lines = (lang: Lang) => Object.entries(WORDS[lang].lines).map(([id, text]) => ({ lang, id, text: spoken(text, lang), file: `public/voice/${lang}/${id}.mp3` }));
const cost = (texts: string[]) => { const n = texts.join('').length; console.log(`${texts.length} texts, ${n} letters, about ₹${(n / 500).toFixed(1)}`); };

if (what === 'samples') {
  mkdirSync('voice-samples', { recursive: true });
  const all = langs.flatMap((lang) => TRY[lang]!.map((speaker, i) => ({ lang, speaker, i, text: (['hello', 'oops_no_pan', 'hint_start'] as const).map((l) => spoken(WORDS[lang].lines[l], lang)).join(' ') })));
  cost(all.map((s) => s.text));
  await each(all, (s) => s.speaker, async (s) => writeFileSync(`voice-samples/${s.lang}-${s.i + 1}-${s.speaker}.mp3`, await say(s.text, s.lang, { ...VOICES[s.lang]!, speaker: s.speaker })));
} else if (what === 'record') {
  const recorded: Record<string, string[]> = JSON.parse(readFileSync('src/client/recorded.json', 'utf8'));
  for (const lang of langs) {
    const list = `scripts/recorded-from/${lang}.json`, voice = VOICES[lang]!, from = (existsSync(list) ? JSON.parse(readFileSync(list, 'utf8')) : {}) as Record<string, string>;
    const mark = (text: string) => createHash('sha1').update(JSON.stringify([text, voice])).digest('hex').slice(0, 12);
    const fresh = lines(lang).filter((l) => from[l.id] !== mark(l.text) || !existsSync(l.file));
    mkdirSync(`public/voice/${lang}`, { recursive: true }); mkdirSync('scripts/recorded-from', { recursive: true });
    console.log(lang); cost(fresh.map((l) => l.text));
    await each(fresh, (l) => `${lang}/${l.id}`, async (l) => { writeFileSync(l.file, await say(l.text, lang, voice)); from[l.id] = mark(l.text); });
    writeFileSync(list, `${JSON.stringify(from, null, 1)}\n`);
    recorded[lang] = lines(lang).filter((l) => existsSync(l.file)).map((l) => l.id);
  }
  writeFileSync('src/client/recorded.json', `${JSON.stringify(recorded)}\n`);
} else if (what === 'check') {
  const plain = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{M}\p{N} ]/gu, ' ').split(/\s+/).filter(Boolean);
  await each(langs.flatMap(lines), (l) => `${l.lang}/${l.id}`, async (l) => {
    const r = await ask('/speech-to-text', () => { const f = new FormData(); f.set('file', new Blob([readFileSync(l.file)], { type: 'audio/mpeg' }), 'line.mp3'); f.set('model', 'saaras:v4'); f.set('mode', 'transcribe'); f.set('language_code', WORDS[l.lang].code); return f; });
    const want = plain(l.text), got = new Set(plain(String(r.transcript ?? ''))), kept = want.filter((w) => got.has(w)).length / Math.max(1, want.length);
    if (kept < 0.6) console.log(`${l.lang}/${l.id} ${Math.round(kept * 100)}%\n  said:  ${l.text}\n  heard: ${r.transcript}`);
  });
  console.log('listened to everything');
} else console.log('say what to do: samples, record or check');
