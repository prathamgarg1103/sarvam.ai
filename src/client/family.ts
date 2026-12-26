// Sends a photo or a recording of a family recipe, and reads what came of it.
import type { LevelId } from '../levels/index.ts';
import type { RecipeLine } from '../talk.ts';
import type { Lang } from '../words/index.ts';
import { readLines } from './lines.ts';

/** A phone's photo is far bigger than the words on it need. Drawing it again also drops where and when it was taken. */
export async function shrink(file: Blob, most = 1600): Promise<Blob> {
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }), k = Math.min(1, most / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas');
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height); bmp.close();
  return new Promise((done, fail) => c.toBlob((b) => (b ? done(b) : fail(new Error('no picture'))), 'image/jpeg', 0.85));
}
export async function* readRecipe(ask: { level: LevelId; lang: Lang } & ({ photo: Blob; written: string } | { audio: Blob }), send: typeof fetch = fetch): AsyncGenerator<RecipeLine> {
  const form = new FormData();
  form.set('level', ask.level); form.set('lang', ask.lang);
  if ('photo' in ask) { form.set('photo', ask.photo, 'page.jpg'); form.set('written', ask.written); } else form.set('audio', ask.audio, 'telling');
  let over = false;
  try {
    const r = await send('/api/recipe', { method: 'POST', body: form, signal: AbortSignal.timeout(60_000) });
    if (r.ok) for await (const l of readLines<RecipeLine>(r)) { over ||= !('read' in l); yield l; }
  } catch { /* the line below covers it */ }
  if (!over) yield { trouble: true };
}
