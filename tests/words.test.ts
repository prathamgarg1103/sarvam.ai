// The nine drafted languages: numbers find their place, nothing is missing, and nothing breaks when something is.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import type { Sarvam } from '../src/server/sarvam.ts';
import { SarvamTrouble } from '../src/server/sarvam.ts';
import { voice } from '../src/server/voice.ts';
import { fromDraft, look } from '../src/words/draft.ts';
import { DRAFTED, fetchWords, isDraft, LANGS, WORDS } from '../src/words/index.ts';
import { mark } from '../src/words/spoken.ts';
import { everyStep, everyText } from '../src/words/texts.ts';
import { milk } from './helpers.ts';

test('a number goes where the language puts it, one and many can differ, and a gap falls back to English', () => {
  const d = { 'Pour in {n} cups of milk': 'doodh {n} cup', 'Pour in {n} cup of milk': 'doodh {n} cup only' };
  assert.equal(look(d, 'Pour in 3 cups of milk'), 'doodh 3 cup'); assert.equal(look(d, 'Pour in 1½ cups of milk'), 'doodh 1½ cup'); assert.equal(look(d, 'Pour in ½ cup of milk'), 'doodh ½ cup only');
  assert.equal(look(d, 'Undo'), 'Undo'); assert.equal(fromDraft('X', 'xx-IN', d).card(milk(2)).text, 'doodh 2 cup');
});
for (const l of Object.keys(DRAFTED)) test(`${l}: nearly everything is there, and every number survives`, () => {
  const d = JSON.parse(readFileSync(`src/words/drafts/${l}.json`, 'utf8')) as Record<string, string>, all = [...everyText().keys()], missing = all.filter((k) => !d[k]);
  assert.ok(missing.length <= 6, `${missing.length} missing: ${missing.slice(0, 8).join(' | ')}`);
  for (const [k, t] of Object.entries(d)) { assert.equal(t.includes('{n}'), k.includes('{n}'), k); assert.ok(t.trim(), k); }
});
test('a language works after it is fetched, and every card has words', async () => {
  await fetchWords('ta'); await fetchWords('ta');
  assert.notEqual(WORDS.ta.lines.hello, WORDS.en.lines.hello);
  for (const s of everyStep()) assert.ok(WORDS.ta.card(s).text);
  assert.equal(LANGS.length, 11); assert.equal(isDraft('hi'), false);
});
test('her voice can only be asked for lines she has', async () => {
  const said: string[] = [], sarvam = { speak: async (t: string, code: string) => { said.push(`${code} ${t}`); return new Uint8Array(2000); } } as unknown as Sarvam;
  await fetchWords('bn'); const v = `?v=${mark(WORDS.bn.lines.hello)}`, ok = await voice('bn', 'hello', v, sarvam); assert.equal(ok.status, 200); assert.match(ok.headers.get('cache-control')!, /immutable/); assert.match(said[0]!, /^bn-IN /);
  for (const [l, x] of [['hi', 'hello'], ['bn', 'buy my shoes'], ['xx', 'hello'], ['bn', '__proto__']] as const) assert.equal((await voice(l, x, v, sarvam)).status, 404);
  for (const other of ['', '?v=1', `${v}&x=1`, `${v}2`]) assert.equal((await voice('bn', 'hello', other, sarvam)).status, 404, 'no second address for the same line');
  assert.equal(said.length, 1);
  const down = { speak: async () => { throw new SarvamTrouble('busy'); } } as unknown as Sarvam, r = await voice('bn', 'hello', v, down);
  assert.equal(r.status, 503); assert.equal(r.headers.get('cache-control'), 'no-store');
});
