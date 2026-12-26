// A family's own recipe: a photo of the page (Document AI) or somebody telling it (Dictate) becomes steps for Nani.
// What the page leaves out stays out. "Thodi si" is the whole point: Nani cannot guess, so the child has to go and ask.
import type { NewStep } from '../game/program.ts';
import { isLevel, LEVELS } from '../levels/index.ts';
import type { Level, LevelId } from '../levels/level.ts';
import type { RecipeLine } from '../talk.ts';
import { MOST, PAGES } from '../talk.ts';
import { codeOf, isLang } from '../words/index.ts';
import type { Lang } from '../words/index.ts';
import type { Limits } from './limits.ts';
import { SarvamTrouble } from './sarvam.ts';
import type { Sarvam } from './sarvam.ts';
import { looksLikeAudio, ourPage, readForm, stream, visitorOf } from './turn.ts';
import { wholeRecipe } from './understand.ts';

async function looksLikePhoto(f: Blob): Promise<boolean> {
  if (f.size > MOST.photoBytes) return false;
  const b = new Uint8Array(await f.slice(0, 12).arrayBuffer());
  return (b[0] === 0xff && b[1] === 0xd8) || (b[0] === 0x89 && b[1] === 0x50) || String.fromCharCode(...b.slice(8, 12)) === 'WEBP';
}
type Given = { level: LevelId; lang: Lang; written: string; photo: Blob | null; audio: Blob | null };
async function read(request: Request): Promise<Given | null> {
  const form = await readForm(request, MOST.photoBytes + 20_000), level = form?.get('level'), lang = form?.get('lang'), written = form?.get('written'), photo = form?.get('photo'), audio = form?.get('audio');
  if (!isLevel(level) || !isLang(lang)) return null;
  if (photo instanceof Blob && audio == null) return typeof written === 'string' && Object.hasOwn(PAGES, written) && (await looksLikePhoto(photo)) ? { level, lang, written, photo, audio: null } : null;
  return photo == null && audio instanceof Blob && (await looksLikeAudio(audio)) ? { level, lang, written: lang, photo: null, audio } : null;
}

async function* answer({ level, lang, written, photo, audio }: Given, sarvam: Sarvam): AsyncGenerator<RecipeLine> {
  try {
    const text = (photo ? await sarvam.readPage(photo, PAGES[written as keyof typeof PAGES].code) : await sarvam.dictate(audio!, codeOf(lang))).trim().slice(0, MOST.recipeText);
    if (!text) { yield { none: true }; return; }
    // a page in a language the child cannot read is shown in the one they play in
    const [here, found] = await Promise.all([
      photo && written !== lang ? sarvam.translate(text, PAGES[written as keyof typeof PAGES].code, codeOf(lang)).catch(() => null) : null,
      wholeRecipe(sarvam, { level: LEVELS[level] as Level, text, lang }),
    ]);
    yield { read: text, ...(here && { here }) };
    yield found.steps.length ? { steps: found.steps satisfies NewStep[], skipped: found.skipped } : { none: true };
  } catch (e) {
    // the recipe may be private, so only the kind of trouble is logged
    console.error('recipe:', e instanceof SarvamTrouble ? e.message : (e as Error)?.name);
    yield { trouble: true };
  }
}
async function* rest(): AsyncGenerator<RecipeLine> { yield { trouble: true }; }

export async function recipe(request: Request, { sarvam, limits, now }: { sarvam: Sarvam; limits: Limits; now: () => number }): Promise<Response> {
  if (!ourPage(request)) return new Response(null, { status: 403 });
  const given = await read(request).catch(() => null);
  if (!given) return new Response(null, { status: 400 });
  const { visitor, address, headers } = visitorOf(request);
  return stream(limits.take(visitor, address, now()) ? answer(given, sarvam) : rest(), headers);
}
