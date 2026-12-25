import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { applyEdit, fraction, hasGaps, stars, toPython } from '../src/game/program.ts';
import type { NewStep } from '../src/game/program.ts';
import { run, taste } from '../src/game/world.ts';
import { LINES } from '../src/words/lines.ts';
import { WORDS } from '../src/words/index.ts';
import { gasOff, gasOn, milk, pan, pourChai, recipe, step, strain, sugar, tea, untilBoiling } from './helpers.ts';

const bare = (s: ReturnType<typeof step>): NewStep => { const { id, ...rest } = s; void id; return rest; };

describe('python', () => {
  const cases: [ReturnType<typeof step>, string][] = [
    [pan(), 'put("pan", on="stove")'],
    [step('put', 'pan', { on: null }), 'put("pan", on=???)'],
    [milk(2), 'pour("milk", cups=2)'],
    [milk(null), 'pour("milk", cups=???)'],
    [step('pour', 'milk', { cups: 1, into: 'cup' }), 'pour("milk", cups=1, into="cup")'],
    [sugar(1.5), 'add("sugar", spoons=1.5)'],
    [step('add', 'ginger', { pieces: 1 }), 'add("ginger", pieces=1)'],
    [step('stir', 'pan'), 'stir("pan")'],
    [step('stir'), 'stir("pan")'],
    [gasOn(), 'gas("on")'],
    [gasOff(), 'gas("off")'],
    [untilBoiling(), 'wait(until="boiling")'],
    [step('wait', undefined, { minutes: 5 }), 'wait(minutes=5)'],
    [step('wait', undefined, { until: null }), 'wait(until=???)'],
    [pourChai(), 'pour("chai", into="cup")'],
    [strain(), 'strain("chai", into="cup")'],
  ];
  for (const [s, py] of cases) test(py, () => assert.equal(toPython(s), py));
});

describe('editing the steps', () => {
  test('new steps go at the end with their own ids', () => {
    const a = [pan(), milk()], b = applyEdit(a, { kind: 'add', steps: [bare(tea()), bare(gasOn())] });
    assert.deepEqual(b.map((s) => s.action), ['put', 'pour', 'add', 'gas']);
    assert.equal(new Set(b.map((s) => s.id)).size, 4);
    assert.deepEqual(b.slice(0, 2), a);
  });
  test('while she is stuck waiting, a new step goes before the wait', () => {
    const w = untilBoiling(), a = [pan(), milk(), tea(), w], b = applyEdit(a, { kind: 'add', steps: [bare(gasOn())] });
    assert.deepEqual(b.map((s) => s.action), ['put', 'pour', 'add', 'gas', 'wait']);
    assert.equal(run(b).stoppedAt, undefined);
  });
  test('saying how long finishes a wait that had no end', () => {
    const w = step('wait', undefined, { until: null }), a = [pan(), milk(), gasOn(), w];
    const b = applyEdit(a, { kind: 'add', steps: [bare(untilBoiling()), bare(gasOff())] });
    assert.deepEqual(b.map(toPython).slice(2), ['gas("on")', 'wait(until="boiling")', 'gas("off")']);
    assert.equal(b[3]!.id, w.id);
  });
  test('change keeps the id and the place', () => {
    const s = sugar(null), a = [pan(), milk(), s, tea()], b = applyEdit(a, { kind: 'change', id: s.id, step: bare(sugar(2)) });
    assert.deepEqual([b[2]!.id, toPython(b[2]!)], [s.id, 'add("sugar", spoons=2)']);
  });
  test('remove', () => {
    const m = milk(), a = [pan(), m, tea()];
    assert.deepEqual(applyEdit(a, { kind: 'remove', id: m.id }), [a[0], a[2]]);
  });
  test('move', () => {
    const m = milk(), p = pan();
    assert.deepEqual(applyEdit([m, p], { kind: 'move', id: p.id, to: 0 }), [p, m]);
    assert.deepEqual(applyEdit([m, p], { kind: 'move', id: m.id, to: 99 }), [p, m]);
  });
  test('an edit to a step that is not there changes nothing', () => {
    const a = recipe();
    assert.equal(applyEdit(a, { kind: 'remove', id: 'nope' }), a);
    assert.equal(applyEdit(a, { kind: 'change', id: 'nope', step: bare(tea()) }), a);
    assert.equal(applyEdit(a, { kind: 'move', id: 'nope', to: 0 }), a);
    assert.equal(applyEdit(a, { kind: 'add', steps: [] }), a);
  });
  test('the old list is never touched', () => {
    const a = recipe(), copy = structuredClone(a);
    applyEdit(a, { kind: 'move', id: a[3]!.id, to: 0 }); applyEdit(a, { kind: 'add', steps: [bare(tea())] }); applyEdit(a, { kind: 'remove', id: a[1]!.id });
    assert.deepEqual(a, copy);
  });
});

describe('stars', () => {
  const s = (steps: ReturnType<typeof recipe>, seen: Parameters<typeof stars>[1] = []) => stars(steps, seen);
  test('none when it does not work', () => assert.equal(s(recipe().slice(1), ['no_pan']), 0));
  test('two for a first try with nothing left out', () => assert.equal(s(recipe()), 2));
  test('three after causing an accident and fixing it', () => assert.equal(s(recipe(), ['no_pan']), 3));
  test('one while a ??? is left', () => {
    const steps = recipe(); steps[1] = milk(null);
    assert.equal(hasGaps(steps), true);
    assert.equal(s(steps, ['no_amount']), 1);
  });
  test('an accident that is still there does not count as fixed', () => {
    const steps = [...recipe().slice(0, -1), pourChai()];
    assert.equal(taste(steps).oops, 'chewy');
    assert.equal(s(steps, ['chewy']), 2);
  });
});

describe('words', () => {
  test('halves are written the way people say them', () => {
    assert.deepEqual([0.5, 1, 1.5, 2.25, 0.75, 0.3].map(fraction), ['½', '1', '1½', '2¼', '¾', '0.3']);
  });
  for (const [lang, w] of Object.entries(WORDS)) {
    test(`${lang}: every line is there, and short enough to say in one breath`, () => {
      for (const id of LINES) { assert.ok(w.lines[id]?.trim(), id); assert.ok(w.lines[id].length <= 125, `${id} is ${w.lines[id].length} letters`); }
      assert.equal(Object.keys(w.lines).length, LINES.length);
    });
    test(`${lang}: every kind of step has a card, and a gap says what is missing`, () => {
      for (const s of [...recipe(), step('put', 'pan', { on: 'table' }), step('put', 'strainer', { on: 'cup' }), sugar(1), step('add', 'ginger', { pieces: 2 }), step('add', 'cardamom', { pieces: 1 }), step('stir', 'pan'), step('wait', undefined, { minutes: 5 }), step('wait', undefined, { seconds: 10 }), step('pour', 'water', { cups: 0.5 }), step('add', 'sugar', { spoons: 1, into: 'cup' })]) {
        const c = w.card(s);
        assert.ok(c.text.length > 3, toPython(s)); assert.equal(c.gap, undefined, toPython(s)); assert.doesNotMatch(c.text, /undefined|null|NaN/);
      }
      for (const s of [step('put', 'pan', { on: null }), milk(null), sugar(null), step('add', 'ginger', { pieces: null }), step('wait', undefined, { until: null }), pourChai(null), step('strain', 'chai', { into: null })])
        assert.ok(w.card(s).gap, toPython(s));
    });
  }
});
