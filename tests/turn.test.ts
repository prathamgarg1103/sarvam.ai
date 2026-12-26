// One turn from the phone's side: what may come in, and what goes back line by line. Sarvam is a pretend one.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Limits } from '../src/server/limits.ts';
import { SarvamTrouble } from '../src/server/sarvam.ts';
import type { Sarvam } from '../src/server/sarvam.ts';
import { ready, turn } from '../src/server/turn.ts';
import { MOST } from '../src/talk.ts';

const WEBM = new Uint8Array([0x1a, 0x45, 0xdf, 0xa3, 1, 2, 3, 4, 5, 6, 7, 8]);
const clip = (bytes = WEBM, type = 'audio/webm;codecs=opus') => new Blob([bytes], { type });
const PAN = { id: 's1', action: 'put', item: 'pan', details: { on: { value: 'stove', words: 'on the stove' } } };
const pretend = (over: Partial<Sarvam> = {}): Sarvam => ({ hear: async () => 'stir it', write: async () => ({ intent: 'add', steps: [{ action: 'stir' }] }), decide: async () => ({}), speak: async () => new Uint8Array(2000), dictate: async () => '', readPage: async () => '', translate: async () => '', ...over });
const HOME = { 'sec-fetch-site': 'same-origin' };
function post(fields: Record<string, string | Blob>, headers: Record<string, string> = HOME) {
  const form = new FormData();
  for (const [k, v] of Object.entries({ level: 'chai', lang: 'en', steps: '[]', ...fields })) form.set(k, v);
  return new Request('https://nani.test/api/turn', { method: 'POST', body: form, headers });
}
const go = (r: Request, sarvam = pretend(), limits: Limits = { take: () => true }) => turn(r, { sarvam, limits, now: () => 0 });
const lines = async (r: Response) => (await r.text()).trim().split('\n').map((l) => JSON.parse(l) as unknown);
const STIRRED = { edit: { kind: 'add', steps: [{ action: 'stir', item: 'pan', details: {} }] } };

test('the words come first, then one reply', async () => {
  const r = await go(post({ audio: clip() }));
  assert.match(r.headers.get('content-type')!, /^application\/x-ndjson/);
  assert.match(r.headers.get('cache-control')!, /no-store/);
  assert.deepEqual(await lines(r), [{ heard: 'stir it' }, STIRRED]);
  assert.deepEqual(await lines(await go(post({ text: ' stir ', steps: JSON.stringify([PAN]) }))), [{ heard: 'stir' }, STIRRED]);
  const reader = (await go(post({ text: 'stir' }), pretend({ write: () => new Promise(() => {}) }))).body!.getReader();
  assert.match(new TextDecoder().decode((await reader.read()).value), /heard/);
});

test('what is not a turn is turned away, without details', async () => {
  const many = JSON.stringify(Array.from({ length: MOST.steps + 1 }, (_, i) => ({ ...PAN, id: `s${i + 1}` })));
  for (const fields of [{}, { text: 'x', audio: clip() }, { text: ' ' }, { text: 'a'.repeat(MOST.textLength + 1) }, { text: 'x', level: 'toString' }, { text: 'x', lang: 'fr' },
    { text: 'x', steps: 'no' }, { text: 'x', steps: many }, { text: 'x', steps: '[null]' }, { text: 'x', steps: '[{"id":"s1","action":"fry"}]' }, { text: 'x', steps: JSON.stringify([{ ...PAN, id: '<b>' }]) },
    { audio: 'words' }, { audio: clip(WEBM, 'text/html') }, { audio: clip(new TextEncoder().encode('<html>hello</html>')) }, { audio: clip(new Uint8Array(MOST.clipBytes * 2)) }] as Record<string, string | Blob>[]) {
    const r = await go(post(fields));
    assert.deepEqual([r.status, await r.text()], [400, ''], JSON.stringify(fields).slice(0, 80));
  }
  const mp4 = new Uint8Array([0, 0, 0, 24, ...new TextEncoder().encode('ftypisom')]);
  assert.equal((await go(post({ audio: clip(mp4, 'audio/mp4') }))).status, 200);
});

test('only our own page may ask', async () => {
  const status = async (h: Record<string, string>) => (await go(post({ text: 'stir' }, h))).status;
  const strangers: Record<string, string>[] = [{ 'sec-fetch-site': 'cross-site' }, { 'sec-fetch-site': 'none' }, { origin: 'https://elsewhere.test' }, { origin: 'null' }];
  for (const h of strangers) assert.equal(await status(h), 403);
  assert.equal(await status({ origin: 'https://nani.test' }), 200);
});

test('silence, trouble and limits all end in something Nani can say, and the log stays clean', async (t) => {
  const log = t.mock.method(console, 'error', () => {}), fail = (e: Error) => async () => { throw e; };
  assert.deepEqual(await lines(await go(post({ audio: clip() }), pretend({ hear: async () => ' ' }))), [{ say: 'didnt_hear' }]);
  assert.deepEqual(await lines(await go(post({ audio: clip() }), pretend(), { take: () => false })), [{ say: 'resting' }]);
  for (const [why, before, after] of [['spent', 'resting', 'resting'], ['no_key', 'resting', 'resting'], ['refused', 'resting', 'resting'], ['busy', 'didnt_hear', 'say_again'], ['slow', 'didnt_hear', 'say_again']] as const) {
    assert.deepEqual(await lines(await go(post({ audio: clip() }), pretend({ hear: fail(new SarvamTrouble(why)) }))), [{ say: before }]);
    assert.deepEqual(await lines(await go(post({ text: 'my secret' }), pretend({ write: fail(new SarvamTrouble(why)) }))), [{ heard: 'my secret' }, { say: after }]);
  }
  await (await go(post({ text: 'my secret' }, { ...HOME, 'x-real-ip': '203.0.113.9' }), pretend({ write: fail(new Error('about "my secret"')) }))).text();
  assert.doesNotMatch(JSON.stringify(log.mock.calls.map((c) => c.arguments.map(String))), /my secret|203\.0/);
});

test('a visitor keeps a random number for a day', async () => {
  const seen: string[] = [], limits: Limits = { take: (v) => { seen.push(v); return true; } };
  const cookie = (await go(post({ text: 'x' }), undefined, limits)).headers.get('set-cookie')!;
  for (const part of ['HttpOnly', 'Secure', 'SameSite=Strict', 'Max-Age=86400']) assert.ok(cookie.includes(part), part);
  assert.equal((await go(post({ text: 'x' }, { ...HOME, cookie: cookie.split(';')[0]! }), undefined, limits)).headers.get('set-cookie'), null);
  assert.equal(seen[0], seen[1]);
});

test('the phone can ask whether Nani can listen', () => assert.deepEqual([ready('key').status, ready(' ').status], [204, 503]));
