// One turn: checks what the phone sent, then answers line by line. The clip, the words and the address are never logged or stored.
import { randomUUID } from 'node:crypto';
import type { Step } from '../game/types.ts';
import { isLevel, LEVELS } from '../levels/index.ts';
import type { Level } from '../levels/level.ts';
import { MOST } from '../talk.ts';
import type { TurnLine } from '../talk.ts';
import { codeOf, isLang } from '../words/index.ts';
import type { Lang } from '../words/index.ts';
import type { Limits } from './limits.ts';
import { SarvamTrouble } from './sarvam.ts';
import type { Sarvam } from './sarvam.ts';
import { understand } from './understand.ts';

const COOKIE = 'nani_visitor';
/** the clip, and room for the recipe */
const BODY = MOST.clipBytes + 100_000;

/** Can Nani listen? */
export const ready = (key: string | undefined) => new Response(null, { status: key?.trim() ? 204 : 503 });

export function ourPage({ headers, url }: Request): boolean {
  const site = headers.get('sec-fetch-site'), origin = headers.get('origin');
  if (site) return site === 'same-origin';
  return !origin || (URL.canParse(origin) && new URL(origin).host === (headers.get('host') ?? new URL(url).host));
}

/** the form, unless it is too big or no form at all */
export async function readForm(request: Request, most = BODY): Promise<FormData | null> {
  const parts: Uint8Array<ArrayBuffer>[] = [];
  let size = 0;
  if (!request.body || Number(request.headers.get('content-length')) > most) return null;
  const reader = request.body.getReader();
  for (let r = await reader.read(); !r.done; r = await reader.read()) {
    size += r.value.length;
    if (size > most) { await reader.cancel(); return null; }
    parts.push(r.value);
  }
  return new Response(new Blob(parts), { headers: { 'content-type': request.headers.get('content-type') ?? '' } }).formData();
}

export async function looksLikeAudio(clip: Blob): Promise<boolean> {
  if (!clip.type.startsWith('audio/') || clip.size > MOST.clipBytes) return false;
  const b = new Uint8Array(await clip.slice(0, 12).arrayBuffer()), text = String.fromCharCode(...b);
  return text.startsWith('\x1aE\xdf\xa3') || text.slice(4, 8) === 'ftyp' || /^(RIFF|OggS|ID3)/.test(text) || (b[0] === 0xff && b[1]! >= 0xe0);
}

function readSteps(level: Level, raw: unknown): Step[] | null {
  const list: unknown = typeof raw === 'string' ? JSON.parse(raw) : null;
  if (!Array.isArray(list) || list.length > MOST.steps) return null;
  const steps = list.flatMap((s): Step[] => { const id: unknown = s?.id, step = level.clean(s); return step && typeof id === 'string' && /^s\d{1,6}$/.test(id) ? [{ id, ...step }] : []; });
  return steps.length === list.length && new Set(steps.map((s) => s.id)).size === steps.length ? steps : null;
}

type Turn = { level: Level; lang: Lang; steps: Step[]; text: string; clip: Blob | null };
async function read(request: Request): Promise<Turn | null> {
  const form = await readForm(request), id = form?.get('level'), lang = form?.get('lang'), text = form?.get('text'), clip = form?.get('audio');
  if (!form || !isLevel(id) || !isLang(lang)) return null;
  const level = LEVELS[id], steps = readSteps(level, form.get('steps'));
  if (!steps) return null;
  if (typeof text === 'string' && clip == null) return text.trim() && [...text.trim()].length <= MOST.textLength ? { level, lang, steps, text: text.trim(), clip: null } : null;
  return text == null && clip instanceof Blob && (await looksLikeAudio(clip)) ? { level, lang, steps, text: '', clip } : null;
}

async function* answer({ level, lang, steps, text, clip }: Turn, sarvam: Sarvam): AsyncGenerator<TurnLine> {
  let heard = text;
  try {
    const terms: Partial<Record<string, string[]>> = level.vocabulary.listenFor;
    if (clip) heard = (await sarvam.hear(clip, codeOf(lang), terms[lang] ?? [...(terms.en ?? []), ...(terms.hi ?? [])])).trim();
    if (!heard) { yield { say: 'didnt_hear' }; return; }
    yield { heard };
    yield await understand(sarvam, { level, heard, lang, steps });
  } catch (e) {
    const why = e instanceof SarvamTrouble ? e.why : 'busy';
    // any other error may quote the child, so only its kind is logged
    console.error('turn:', e instanceof SarvamTrouble ? e.message : (e as Error)?.name);
    yield { say: why === 'busy' || why === 'slow' ? (heard ? 'say_again' : 'didnt_hear') : 'resting' };
  }
}
async function* rest(): AsyncGenerator<TurnLine> { yield { say: 'resting' }; }

/** Who is asking, by a random number that lasts a day. */
export function visitorOf(request: Request): { visitor: string; address: string; headers: Headers } {
  const known = new RegExp(`(?:^|; *)${COOKIE}=([0-9a-f-]{36})(?:;|$)`).exec(request.headers.get('cookie') ?? '')?.[1], visitor = known ?? randomUUID();
  // the host puts the address in these headers
  const address = request.headers.get('x-real-ip') ?? request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? '', headers = new Headers();
  if (!known) headers.set('set-cookie', `${COOKIE}=${visitor}; Max-Age=86400; Path=/api; HttpOnly; Secure; SameSite=Strict`);
  return { visitor, address, headers };
}
/** One line of JSON for each thing, as soon as it is known. */
export function stream(lines: AsyncGenerator<object>, headers: Headers): Response {
  const encoder = new TextEncoder();
  headers.set('content-type', 'application/x-ndjson; charset=utf-8'); headers.set('cache-control', 'no-store, no-transform');
  return new Response(new ReadableStream<Uint8Array>({ async pull(out) { const { value, done } = await lines.next(); if (done) out.close(); else out.enqueue(encoder.encode(`${JSON.stringify(value)}\n`)); } }), { headers });
}

export async function turn(request: Request, { sarvam, limits, now }: { sarvam: Sarvam; limits: Limits; now: () => number }): Promise<Response> {
  if (!ourPage(request)) return new Response(null, { status: 403 });
  const asked = await read(request).catch(() => null);
  if (!asked) return new Response(null, { status: 400 });

  const { visitor, address, headers } = visitorOf(request);
  return stream(limits.take(visitor, address, now()) ? answer(asked, sarvam) : rest(), headers);
}

