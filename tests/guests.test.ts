// The guests: one rule for everybody, and what happens to each guest when it is wrong.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { stars } from '../src/game/program.ts';
import type { Step } from '../src/game/types.ts';
import { LEVELS } from '../src/levels/index.ts';
import { step } from './helpers.ts';

const L = LEVELS.guests, give = (item: 'milk' | 'chai', to: string | null) => step('serve', item, { to });
const how = (steps: Step[]) => { const t = L.taste(steps); return [t.works, t.oops ?? t.line, t.causeStepId ? steps.findIndex((s) => s.id === t.causeStepId) : -1]; };
const has = (steps: Step[]) => Object.fromEntries(L.run(steps).kitchen.guests!.map((g) => [g.name, g.has.join('+')]));

test('if a child, milk, otherwise chai: everyone is happy, and it can earn three stars', () => {
  const good = [give('milk', 'child'), give('chai', 'rest')];
  assert.deepEqual(how(good), [true, 'taste_guests_good', -1]); assert.deepEqual(L.run(good).oops, []); assert.equal(stars(good, ['child_chai'], L), 3);
  assert.deepEqual(has(good), { grandpa: 'chai', girl: 'milk', boy: 'milk', aunt: 'chai' });
});
test('the same rule can be said the other way round', () => { for (const ok of [[give('chai', 'grown'), give('milk', 'rest')], [give('milk', 'child'), give('chai', 'grown')]]) assert.equal(how(ok)[0], true); });
describe('unhappy guests', () => {
  for (const [name, steps, want] of [
    ['chai for everyone', [give('chai', 'all')], [false, 'child_chai', 0]],
    ['nobody said to whom, so everyone gets it', [give('milk', 'child'), give('chai', null)], [false, 'child_chai', 1]],
    ['the wrong way round', [give('milk', 'grown'), give('chai', 'rest')], [false, 'child_chai', 1]],
    ['milk for everyone', [give('milk', 'all')], [false, 'baby_milk', 0]],
    ['no otherwise', [give('milk', 'child')], [false, 'empty_hands', 0]],
    ['otherwise with no if before it', [give('chai', 'rest')], [false, 'empty_hands', 0]],
  ] as const) test(name, () => assert.deepEqual(how([...steps]), want));
});
test('otherwise belongs to the if just before it', () => {
  const e = L.run([give('milk', 'child'), give('chai', 'rest'), give('milk', 'rest')]).events; assert.equal(e[2]!.line, 'else_what');
});
test('it reads as real Python, and what nobody said shows', () => {
  assert.deepEqual([give('milk', 'child'), give('chai', 'rest'), give('chai', 'grown'), give('chai', 'all'), give('chai', null)].map(L.python), ['if guest.is_child:\n    serve("milk")', 'else:\n    serve("chai")', 'if not guest.is_child:\n    serve("chai")', 'serve("chai")', 'if ???:\n    serve("chai")']);
});
test('nonsense is refused, and there is always something to tap', () => {
  for (const bad of [null, {}, { action: 'serve' }, { action: 'serve', item: 'dal' }, { action: 'put', item: 'milk' }]) assert.equal(L.clean(bad), null);
  assert.equal(L.clean({ action: 'serve', item: 'milk', details: { to: { value: 'dog' } } })!.details.to, null);
  for (const s of [[], [give('milk', 'child')], [give('milk', 'child'), give('chai', 'rest')], [give('chai', null)]]) { const n = L.ideas(s).length; assert.ok(n >= 2 && n <= 4, String(n)); }
});
