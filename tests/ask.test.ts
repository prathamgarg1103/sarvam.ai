// The phone's side of a typed sentence: what is sent, and how the answer lines are read.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { askNani, canListen } from '../src/client/ask.ts';

const answering = (parts: string[], seen: { form?: FormData } = {}) => (async (_: unknown, init?: RequestInit) => {
  seen.form = init?.body as FormData;
  const bytes = new TextEncoder();
  return new Response(new ReadableStream({ start(c) { parts.forEach((p) => c.enqueue(bytes.encode(p))); c.close(); } }));
}) as typeof fetch;
const all = async (send: typeof fetch) => { const out = []; for await (const l of askNani({ lang: 'en', steps: [], said: 'stir it' }, send)) out.push(l); return out; };

test('lines are read as they come, also when one is cut in two', async () => {
  const seen: { form?: FormData } = {};
  assert.deepEqual(await all(answering(['{"heard":"stir', ' it"}\n{"say":', '"dont_know"}\n'], seen)), [{ heard: 'stir it' }, { say: 'dont_know' }]);
  assert.deepEqual([seen.form!.get('level'), seen.form!.get('lang'), seen.form!.get('steps'), seen.form!.get('text')], ['chai', 'en', '[]', 'stir it']);
});
test('a clip goes as sound, not as text', async () => {
  const seen: { form?: FormData } = {};
  for await (const _ of askNani({ lang: 'hi', steps: [], said: new Blob(['x'], { type: 'audio/webm' }) }, answering(['{"say":"didnt_hear"}\n'], seen)));
  assert.ok(seen.form!.get('audio') instanceof Blob);
  assert.equal(seen.form!.has('text'), false);
});
test('no connection, a refusal and an answer that stops early all end in one line for Nani', async () => {
  assert.deepEqual(await all(async () => { throw new TypeError('offline'); }), [{ say: 'no_net' }]);
  assert.deepEqual(await all(async () => new Response(null, { status: 400 })), [{ say: 'say_again' }]);
  assert.deepEqual(await all(answering(['{"heard":"stir it"}\n'])), [{ heard: 'stir it' }, { say: 'no_net' }]);
});
test('the box only shows when the server has a key', async () => {
  assert.equal(await canListen(async () => new Response(null, { status: 204 })), true);
  assert.equal(await canListen(async () => new Response(null, { status: 503 })), false);
  assert.equal(await canListen(async () => { throw new TypeError('offline'); }), false);
});
