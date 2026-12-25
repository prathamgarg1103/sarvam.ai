import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dailyLimits } from '../src/server/limits.ts';

const allowed = (n: number, take: (i: number) => boolean) => Array.from({ length: n }, (_, i) => take(i)).filter(Boolean).length;

test('a visitor, a network and the whole site each have a daily limit', () => {
  const l = dailyLimits();
  assert.equal(allowed(70, () => l.take('a', 'home', 0)), 60);
  assert.equal(l.take('a', 'home', 86_400_000), true);
  assert.equal(allowed(1300, (i) => l.take(`child ${i % 40}`, 'school', 0)), 1200);
  assert.equal(allowed(9, (i) => dailyLimits(0).take(`v${i}`, 'n', 0)), 0);
  const small = dailyLimits(5);
  assert.equal(allowed(9, (i) => small.take(`v${i}`, `n${i}`, 0)), 5);
});
