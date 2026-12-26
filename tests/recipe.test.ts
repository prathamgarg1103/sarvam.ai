// A family's own recipe, from a page or told out loud. Sarvam is replaced by canned answers.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { recipe } from '../src/server/recipe.ts';
import { SarvamTrouble } from '../src/server/sarvam.ts';
import type { Sarvam } from '../src/server/sarvam.ts';
import { MOST } from '../src/talk.ts';

const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]), WEBM = new Uint8Array([0x1a, 0x45, 0xdf, 0xa3, 0, 0, 0, 0, 0, 0, 0, 0]);
const photo = (b = JPEG) => new Blob([b], { type: 'image/jpeg' }), audio = () => new Blob([WEBM], { type: 'audio/webm' });
const STEPS = [{ action: 'put', item: 'pan', on: { value: 'stove', words: 'on the stove' } }, { action: 'pour', item: 'milk', cups: { value: 2, words: '2 cups' } }, { action: 'add', item: 'sugar', spoons: { value: 1, words: 'some' } }, { action: 'other' }];
function pretend(over: Partial<Sarvam> = {}) {
  const calls: string[] = [], no = async () => { throw new Error('not used'); };
  const s: Sarvam = { hear: no, speak: no, decide: no, readPage: async (_, c) => { calls.push(`page ${c}`); return 'pan on the stove, 2 cups milk, some sugar, coriander'; }, dictate: async (_, c) => { calls.push(`dictate ${c}`); return 'pan on the stove, 2 cups milk, some sugar'; }, translate: async (_, a, b) => { calls.push(`${a}>${b}`); return 'here'; }, write: async () => ({ intent: 'add', steps: STEPS }), ...over };
  return { s, calls };
}
async function send(fields: Record<string, string | Blob>, s: Sarvam, headers: Record<string, string> = { 'sec-fetch-site': 'same-origin' }, room = true) {
  const form = new FormData(); for (const [k, v] of Object.entries({ level: 'chai', lang: 'en', ...fields })) form.set(k, v);
  const r = await recipe(new Request('https://nani.test/api/recipe', { method: 'POST', body: form, headers }), { sarvam: s, limits: { take: () => room }, now: () => 0 });
  return { status: r.status, lines: (await r.text()).split('\n').filter(Boolean).map((l) => JSON.parse(l) as Record<string, unknown>) };
}

test('a page becomes steps: "some" stays open, and what she does not know is counted, not swapped', async () => {
  const { s, calls } = pretend(), { lines } = await send({ photo: photo(), written: 'en' }, s), [read, out] = lines as [Record<string, unknown>, { steps: { item: string; details: Record<string, unknown>; vague?: string }[]; skipped: number }];
  assert.match(String(read.read), /pan on the stove/); assert.equal('here' in read, false);
  assert.deepEqual(out.steps.map((x) => x.item), ['pan', 'milk', 'sugar']); assert.deepEqual(out.steps[2]!.details, { spoons: null }); assert.equal(out.steps[2]!.vague, 'some'); assert.equal(out.skipped, 1);
  assert.deepEqual(calls, ['page en-IN']);
});
test('a page in another language is also shown in the child\'s own', async () => {
  const { s, calls } = pretend(), { lines } = await send({ photo: photo(), written: 'ur', lang: 'hi' }, s);
  assert.equal(lines[0]!.here, 'here'); assert.deepEqual(calls, ['page ur-IN', 'ur-IN>hi-IN']);
});
test('telling it goes through Dictate', async () => { const { s, calls } = pretend(), { lines } = await send({ audio: audio(), lang: 'hi' }, s); assert.deepEqual(calls, ['dictate hi-IN']); assert.ok(lines[1]!.steps); });
test('an empty page, a page with no recipe and trouble at Sarvam all end kindly', async () => {
  assert.deepEqual((await send({ photo: photo(), written: 'en' }, pretend({ readPage: async () => ' ' }).s)).lines, [{ none: true }]);
  assert.deepEqual((await send({ photo: photo(), written: 'en' }, pretend({ write: async () => ({ intent: 'add', steps: [{ action: 'other' }] }) }).s)).lines[1], { none: true });
  assert.deepEqual((await send({ photo: photo(), written: 'en' }, pretend({ readPage: async () => { throw new SarvamTrouble('spent'); } }).s)).lines, [{ trouble: true }]);
  assert.deepEqual((await send({ photo: photo(), written: 'en' }, pretend().s, undefined, false)).lines, [{ trouble: true }]);
});
test('only a small photo or clip, from our own page', async () => {
  const { s } = pretend();
  for (const bad of [{}, { photo: photo(new TextEncoder().encode('<svg onload=x>')), written: 'en' }, { photo: photo(), written: 'xx' }, { photo: photo() }, { photo: photo(), written: 'en', audio: audio() }, { photo: photo(), written: 'en', level: 'pizza' }, { photo: new Blob([JPEG, new Uint8Array(MOST.photoBytes)]), written: 'en' }] as Record<string, string | Blob>[]) assert.equal((await send(bad, s)).status, 400);
  assert.equal((await send({ photo: photo(), written: 'en' }, s, { 'sec-fetch-site': 'cross-site' })).status, 403);
});

test('when the AI stops halfway, it is asked about the rest', async () => {
  const asked: string[] = [], page = 'Pan on the stove\n2 cups milk\nsome sugar\nA nice drink!';
  const { s } = pretend({ readPage: async () => page, write: async (_, user) => { asked.push(user); return { intent: 'add', steps: asked.length === 1 ? [{ ...STEPS[0], line: 1 }, { ...STEPS[1], line: 2 }] : asked.length === 2 ? [{ ...STEPS[2], line: 3 }] : [] }; } });
  const { lines } = await send({ photo: photo(), written: 'en' }, s), out = lines[1] as { steps: { item: string }[] };
  assert.deepEqual(out.steps.map((x) => x.item), ['pan', 'milk', 'sugar']); assert.equal(asked.length, 3); assert.match(asked[1]!, /.*3\. "some sugar"/s);
});
