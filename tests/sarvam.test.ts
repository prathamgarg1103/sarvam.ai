// The one file that talks to Sarvam, against a pretend network.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { connect } from '../src/server/sarvam.ts';

const KEY = 'pretend_key';
/** a network that gives these answers, one after the other */
function network(...answers: (Response | Error)[]) {
  const sent: { url: string; init: RequestInit }[] = [];
  const send = (async (url: string, init: RequestInit) => {
    sent.push({ url, init });
    const a = answers.length > 1 ? answers.shift()! : answers[0]!;
    if (a instanceof Error) throw a;
    return a.clone();
  }) as unknown as typeof fetch;
  return { sent, sarvam: connect(KEY, send) };
}
const wrong = (status: number, code: string, message = 'x') => Response.json({ error: { code, message } }, { status });

test('Saaras gets the clip, the language and at most 50 terms in one field', async () => {
  const { sent, sarvam } = network(Response.json({ transcript: 'दूध डालो' }));
  assert.equal(await sarvam.hear(new Blob(['abc'], { type: 'audio/webm;codecs=opus' }), 'hi-IN', Array.from({ length: 60 }, (_, i) => `term ${i}`)), 'दूध डालो');
  const form = sent[0]!.init.body as FormData, file = form.get('file') as File;
  assert.equal(new Headers(sent[0]!.init.headers).get('api-subscription-key'), KEY);
  assert.deepEqual([form.get('model'), form.get('mode'), form.get('language_code'), file.name, file.type], ['saaras:v4', 'transcribe', 'hi-IN', 'clip.webm', 'audio/webm']);
  assert.equal((JSON.parse(String(form.get('keyterms'))) as string[]).length, 50);
});

test('105B gives parsed JSON, or nothing when it is not JSON', async () => {
  const said = (content: string) => network(Response.json({ choices: [{ message: { content } }] })).sarvam.write('', '', 'x', {});
  assert.deepEqual(await said('{"intent":"add"}'), { intent: 'add' });
  assert.equal(await said('{"intent":'), undefined);
});

test('trouble has a plain name, and only some of it is tried once more', async () => {
  for (const [status, code, why, tries] of [[429, 'x', 'busy', 2], [503, 'x', 'busy', 2], [500, 'x', 'busy', 1], [402, 'x', 'spent', 1], [429, 'seat_budget_exhausted_error', 'spent', 1], [403, 'x', 'refused', 1], [422, 'x', 'refused', 1]] as const) {
    const { sent, sarvam } = network(wrong(status, code));
    await assert.rejects(sarvam.decide('', {}), { why });
    assert.equal(sent.length, tries);
  }
  await assert.rejects(network(new DOMException('late', 'TimeoutError')).sarvam.decide('', {}), { why: 'slow' });
  await assert.rejects(connect(undefined).decide('', {}), { why: 'no_key' });
});

test('an error never holds the key or the words', async () => {
  for (const a of [wrong(400, 'invalid_request_error', `"my secret" ${KEY}`), new TypeError(`${KEY} is an invalid header value`)]) {
    const e = await network(a).sarvam.write('', 'my secret', 'x', {}).catch((x: unknown) => x);
    assert.doesNotMatch(JSON.stringify(e, Object.getOwnPropertyNames(e)), new RegExp(`${KEY}|my secret`));
  }
});
