import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { cleanStep, IDEAS, ideas, LISTEN_FOR } from '../src/game/chai.ts';
import { applyEdit, stars, toPython } from '../src/game/program.ts';
import { run, taste } from '../src/game/world.ts';
import type { OopsId, Step } from '../src/game/types.ts';
import { milk, pan, recipe, step, tea } from './helpers.ts';

const said = (value: unknown, words = 'x') => ({ value, words });
const py = (raw: unknown) => { const s = cleanStep(raw); return s && toPython({ id: 'x', ...s }); };

describe('cleaning a step that came from outside', () => {
  test('a detail Nani needs but nobody said becomes ???', () => {
    assert.equal(py({ action: 'pour', item: 'milk' }), 'pour("milk", cups=???)');
    assert.equal(py({ action: 'put', item: 'pan', details: {} }), 'put("pan", on=???)');
    assert.equal(py({ action: 'pour', item: 'chai' }), 'pour("chai", into=???)');
    assert.equal(py({ action: 'wait' }), 'wait(until=???)');
  });
  test('a detail that belongs to another action is dropped', () => {
    assert.equal(py({ action: 'add', item: 'tea', details: { spoons: said(2), cups: said(9), on: said('stove') } }), 'add("tea", spoons=2)');
  });
  test('one way to wait is enough', () => {
    assert.equal(py({ action: 'wait', details: { until: said('boiling'), minutes: said(5) } }), 'wait(until="boiling")');
    assert.equal(py({ action: 'wait', details: { until: null, minutes: said(5) } }), 'wait(minutes=5)');
    assert.equal(py({ action: 'wait', details: { seconds: said(10) } }), 'wait(seconds=10)');
  });
  test('milk into the cup is kept, milk into the pan goes without saying', () => {
    assert.equal(py({ action: 'pour', item: 'milk', details: { cups: said(1), into: said('cup') } }), 'pour("milk", cups=1, into="cup")');
    assert.equal(py({ action: 'pour', item: 'milk', details: { cups: said(1), into: said('pan') } }), 'pour("milk", cups=1)');
  });
  test('silly values count as not said', () => {
    for (const v of ['two', -1, NaN, Infinity, 1e9, true, {}, undefined]) assert.equal(py({ action: 'add', item: 'sugar', details: { spoons: said(v) } }), 'add("sugar", spoons=???)');
    assert.equal(py({ action: 'put', item: 'pan', details: { on: said('roof') } }), 'put("pan", on=???)');
  });
  test('anything that is not one of her actions is refused', () => {
    for (const raw of [null, 7, 'add', [], {}, { action: 'fly' }, { action: 'add', item: 'pan' }, { action: 'put', item: 'milk' }, { action: 'pour' }, { action: 'gas' }, { action: 'gas', details: { state: said('high') } }, { action: '__proto__' }, { action: 'add', item: 'constructor' }])
      assert.equal(cleanStep(raw), null, JSON.stringify(raw));
  });
  test('stirring and straining need no item', () => {
    assert.equal(py({ action: 'stir' }), 'stir("pan")');
    assert.equal(py({ action: 'strain', details: { into: said('cup') } }), 'strain("chai", into="cup")');
  });
  test('vague words are kept short', () => assert.equal(cleanStep({ action: 'add', item: 'sugar', vague: 'x'.repeat(500) })!.vague!.length, 60));
});

describe('ideas to tap', () => {
  test('every idea is a step she knows, exactly as written', () => { for (const i of IDEAS) assert.deepEqual(cleanStep(i.step), i.step); });
  test('there are always a few, and never one that is already done', () => {
    for (let n = 0; n < recipe().length; n++) {
      const steps = recipe().slice(0, n), shown = ideas(steps);
      assert.ok(shown.length >= 2 && shown.length <= 4, `${n} steps: ${shown.length} ideas`);
      assert.equal(new Set(shown.map((i) => i.id)).size, shown.length);
      for (const i of shown) assert.equal(steps.some((s) => toPython(s) === toPython({ id: 'x', ...i.step })), false, i.id);
    }
  });
  test('the first screen offers the joke in one tap', () => {
    const joke = ideas([]).find((i) => i.oops);
    assert.ok(joke && run([{ id: 'x', ...joke.step }]).oops.length === 1);
  });
  test('tapping only good ideas finishes the level', () => {
    let steps: Step[] = [];
    for (let i = 0; i < 20 && !taste(steps).works; i++) steps = applyEdit(steps, { kind: 'add', steps: [ideas(steps).find((x) => !x.oops)!.step] });
    assert.deepEqual([taste(steps).line, stars(steps, ['no_pan'])], ['taste_good', 3]);
  });
  test('tapping only silly ideas finds accidents, and good ones still get her out', () => {
    let steps: Step[] = []; const found = new Set<OopsId>();
    for (let i = 0; i < 20; i++) {
      const next = ideas(steps).find((x) => x.oops) ?? ideas(steps)[0]; if (!next) break;
      steps = applyEdit(steps, { kind: 'add', steps: [next.step] }); run(steps).oops.forEach((o) => found.add(o));
    }
    assert.ok(found.size >= 3, [...found].join());
  });
  test('when she is asleep, the idea is how to wake her', () => {
    const shown = ideas([pan(), milk(), tea(), step('wait', undefined, { until: null })]);
    assert.ok(shown.some((i) => toPython({ id: 'x', ...i.step }) === 'wait(until="boiling")'));
  });
});

test('the words to listen for fit what Saaras accepts', () => {
  for (const words of Object.values(LISTEN_FOR)) { assert.ok(words.length <= 50); for (const w of words) assert.ok(w.length <= 64); }
});
