// Every line Nani can say has a recording, and what is spoken is safe to read aloud.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { spoken } from '../src/words/spoken.ts';
import RECORDED from '../src/client/recorded.json' with { type: 'json' };
import { LINES } from '../src/words/lines.ts';

test('what is spoken can differ from what is written', () => {
  assert.equal(spoken('Namaste, beta! Come.', 'en'), 'नमस्ते, बेटा! Come.');
  assert.equal(spoken('Zzz... hm? Is it morning?', 'en'), 'Hmmm, hm? Is it morning?');
  assert.equal(spoken("So I'll just... wait...", 'en'), "So I'll just, wait,");
  assert.equal(spoken('नमस्ते, बेटा!', 'hi'), 'नमस्ते, बेटा!');
});
test('every line is recorded in both languages', () => {
  for (const lang of ['en', 'hi'] as const) {
    const has: string[] = RECORDED[lang];
    assert.deepEqual(LINES.filter((l) => !has.includes(l) || !existsSync(`public/voice/${lang}/${l}.mp3`)), []);
  }
});
