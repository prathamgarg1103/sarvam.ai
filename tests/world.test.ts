import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { hint, run, taste } from '../src/game/world.ts';
import type { Action, Item, Step } from '../src/game/types.ts';
import { cup, gasOff, gasOn, milk, pan, pourChai, recipe, step, strain, sugar, tea, untilBoiling } from './helpers.ts';

const lineOf = (steps: Step[], s: Step) => run(steps).events.find((e) => e.stepId === s.id)?.line;
const oopsOf = (steps: Step[], s: Step) => run(steps).events.find((e) => e.stepId === s.id)?.oops;

describe('good chai', () => {
  test('the shortest recipe works with no accidents', () => {
    const steps = recipe();
    assert.deepEqual(run(steps).oops, []);
    assert.equal(run(steps).events.length, steps.length);
    assert.deepEqual(taste(steps), { works: true, line: 'taste_good' });
  });
  test('water works instead of milk', () => {
    const [p, , ...rest] = recipe();
    const t = taste([p!, step('pour', 'water', { cups: 2 }), ...rest]);
    assert.equal(t.works, true);
    assert.equal(t.line, 'taste_black');
  });
  test('sugar, ginger, cardamom and stirring are welcome but not needed', () => {
    const [p, m, t, ...rest] = recipe();
    const steps = [p!, m!, t!, sugar(), step('add', 'ginger', { pieces: 1 }), step('add', 'cardamom', { pieces: 2 }), step('stir', 'pan'), ...rest];
    assert.deepEqual(run(steps).oops, []);
    assert.equal(taste(steps).works, true);
  });
  test('waiting a few minutes boils it too', () => {
    const steps = recipe();
    steps[4] = step('wait', undefined, { minutes: 5 });
    assert.equal(taste(steps).works, true);
  });
  test('tea leaves may go in after it boils', () => {
    const steps = [pan(), milk(), gasOn(), untilBoiling(), tea(), gasOff(), cup(), strain()];
    assert.equal(taste(steps).works, true);
  });
  test('sugar may go straight into the cup', () => {
    const steps = [...recipe(), step('add', 'sugar', { spoons: 1, into: 'cup' })];
    assert.equal(run(steps).kitchen.inCup?.sugar, 1);
    assert.equal(taste(steps).works, true);
  });
});

describe('accidents that mean no chai', () => {
  test('no pan: milk lands on the stove', () => {
    const m = milk(), steps = [m];
    assert.equal(oopsOf(steps, m), 'no_pan');
    assert.deepEqual(run(steps).kitchen.onStove, ['milk']);
    assert.deepEqual(taste(steps), { works: false, oops: 'no_pan', causeStepId: m.id, line: 'taste_no_pan' });
  });
  test('the right steps in the wrong order still spill', () => {
    const m = milk();
    assert.equal(oopsOf([m, pan()], m), 'no_pan');
  });
  test('gas never on: she waits for a boil that cannot come', () => {
    const w = untilBoiling(), after = cup(), steps = [pan(), milk(), tea(), w, after];
    const o = run(steps);
    assert.equal(oopsOf(steps, w), 'cold_milk');
    assert.equal(o.stoppedAt, w.id);
    assert.equal(o.events.some((e) => e.stepId === after.id), false);
    assert.equal(taste(steps).oops, 'cold_milk');
  });
  test('gas never on and nobody waited: cold milk in a cup', () => {
    const steps = [pan(), milk(), tea(), cup(), strain()];
    assert.deepEqual([taste(steps).works, taste(steps).oops, taste(steps).line], [false, 'cold_milk', 'taste_cold']);
  });
  test('gas on under a pan that is on the table heats nothing', () => {
    const steps = [step('put', 'pan', { on: 'table' }), milk(), tea(), gasOn(), untilBoiling()];
    assert.equal(run(steps).oops.at(-1), 'cold_milk');
    assert.equal(taste(steps).line, 'taste_cold_pan');
  });
  test('served before it boils', () => {
    const steps = [pan(), milk(), tea(), gasOn(), gasOff(), cup(), strain()];
    assert.deepEqual([taste(steps).works, taste(steps).oops], [false, 'too_early']);
  });
  test('one minute is too short, and the wait is to blame', () => {
    const w = step('wait', undefined, { minutes: 1 }), steps = [pan(), milk(), tea(), gasOn(), w, gasOff(), cup(), strain()];
    assert.deepEqual([taste(steps).oops, taste(steps).causeStepId], ['too_early', w.id]);
  });
  test('ten seconds is much too short', () => {
    const steps = [pan(), milk(), tea(), gasOn(), step('wait', undefined, { seconds: 10 }), gasOff(), cup(), strain()];
    assert.equal(taste(steps).oops, 'too_early');
  });
  test('wait with no end: she falls asleep and never reaches the next step', () => {
    const w = step('wait', undefined, { until: null }), steps = [pan(), milk(), tea(), gasOn(), w, gasOff()];
    const o = run(steps);
    assert.deepEqual([oopsOf(steps, w), o.stoppedAt, o.kitchen.asleep, o.events.length], ['endless_wait', w.id, true, 5]);
    assert.deepEqual(taste(steps), { works: false, oops: 'endless_wait', causeStepId: w.id, line: 'taste_asleep' });
  });
  test('gas never turned off: foam, and the step that lit it is to blame', () => {
    const on = gasOn(), steps = [pan(), milk(), tea(), on, untilBoiling(), cup(), strain()];
    assert.deepEqual(taste(steps), { works: false, oops: 'gas_left_on', causeStepId: on.id, line: 'taste_gas_left_on' });
  });
  test('half an hour on the gas boils over while you watch', () => {
    const w = step('wait', undefined, { minutes: 30 }), steps = [pan(), milk(), tea(), gasOn(), w, gasOff(), cup(), strain()];
    assert.equal(oopsOf(steps, w), 'gas_left_on');
    assert.deepEqual([taste(steps).works, taste(steps).causeStepId, taste(steps).line], [false, w.id, 'taste_boiled_over']);
    assert.equal(hint(steps), 'hint_boiled_over');
  });
  test('no cup: it lands on the table', () => {
    const p = pourChai(), steps = [pan(), milk(), tea(), gasOn(), untilBoiling(), gasOff(), p];
    assert.equal(oopsOf(steps, p), 'no_cup');
    assert.equal(run(steps).kitchen.onTable, true);
    assert.deepEqual([taste(steps).oops, taste(steps).causeStepId], ['no_cup', p.id]);
  });
  test('"pour the chai" without saying into what misses the cup beside it', () => {
    const p = pourChai(null), steps = [pan(), milk(), tea(), gasOn(), untilBoiling(), gasOff(), cup(), p];
    assert.equal(oopsOf(steps, p), 'no_cup');
    assert.equal(lineOf(steps, p), 'oops_no_into');
  });
  test('served straight from the pan', () => {
    const steps = [pan(), milk(), tea(), gasOn(), untilBoiling(), gasOff()];
    assert.deepEqual([taste(steps).works, taste(steps).oops], [false, 'no_cup']);
  });
  test('no tea leaves: it is just hot milk', () => {
    const steps = [pan(), milk(), gasOn(), untilBoiling(), gasOff(), cup(), strain()];
    assert.deepEqual([taste(steps).works, taste(steps).oops], [false, 'just_milk']);
  });
  test('a spill can be put right by later steps', () => {
    const steps = [milk(), ...recipe()];
    assert.equal(taste(steps).works, true);
  });
});

describe('accidents that are only funny', () => {
  test('no amount: the whole packet goes in, and it is still chai', () => {
    const m = milk(null), [p, , ...rest] = recipe(), steps = [p!, m, ...rest];
    const e = run(steps).events[1]!;
    assert.deepEqual([e.oops, e.whole, e.line], ['no_amount', true, 'oops_no_amount']);
    assert.equal(taste(steps).works, true);
  });
  test('"a little" is not an amount', () => {
    const s = step('add', 'sugar', { spoons: null }, 'thodi si'), steps = [pan(), milk(), s];
    assert.deepEqual([oopsOf(steps, s), lineOf(steps, s)], ['no_amount', 'oops_andaaz']);
  });
  test('a whole jar of sugar is noticed', () => {
    const [p, m, t, ...rest] = recipe();
    assert.equal(taste([p!, m!, t!, sugar(null), ...rest]).line, 'taste_sweet');
  });
  test('a whole jar of tea is noticed', () => {
    const [p, m, , ...rest] = recipe();
    assert.equal(taste([p!, m!, tea(null), ...rest]).line, 'taste_strong');
  });
  test('no strainer: chewy chai', () => {
    const p = pourChai(), steps = [...recipe().slice(0, -1), p];
    assert.deepEqual(taste(steps), { works: true, oops: 'chewy', causeStepId: p.id, line: 'taste_chewy' });
  });
  test('a strainer put on the cup first keeps the leaves out', () => {
    const steps = [...recipe().slice(0, -1), step('put', 'strainer', { on: 'cup' }), pourChai()];
    assert.deepEqual(taste(steps), { works: true, line: 'taste_good' });
  });
  test('a pan with no place goes on her head, and then the milk has nowhere to go', () => {
    const p = step('put', 'pan', { on: null }), m = milk(), steps = [p, m];
    assert.deepEqual([oopsOf(steps, p), run(steps).kitchen.pan, oopsOf(steps, m)], ['on_head', 'head', 'no_pan']);
  });
});

describe('what Nani refuses', () => {
  test('hot chai into a cup on her head', () => {
    const p = pourChai(), steps = [...recipe().slice(0, 6), step('put', 'cup', { on: null }), p];
    const e = run(steps).events.at(-1)!;
    assert.deepEqual([e.act, e.line, e.oops], ['refuse', 'refuse_head', undefined]);
    assert.equal(run(steps).kitchen.inCup, null);
  });
  test('a full pan does not go on her head', () => {
    const steps = [pan(), milk(), step('put', 'pan', { on: null })];
    assert.equal(run(steps).kitchen.pan, 'stove');
    assert.equal(run(steps).oops.length, 0);
  });
  test('a cup on the stove', () => {
    const steps = [step('put', 'cup', { on: 'stove' })];
    assert.equal(run(steps).events[0]!.act, 'refuse');
    assert.equal(run(steps).kitchen.cup, 'shelf');
  });
});

describe('small honest answers', () => {
  test('serving nothing', () => assert.deepEqual(taste([]), { works: false, line: 'taste_nothing' }));
  test('serving an empty pan', () => assert.equal(taste([pan(), gasOn()]).line, 'taste_empty'));
  test('stirring nothing', () => assert.equal(run([step('stir', 'pan')]).events[0]!.act, 'stir_air'));
  test('pouring from an empty pan', () => assert.equal(run([pan(), cup(), pourChai()]).events[2]!.line, 'nothing_to_pour'));
  test('gas on twice', () => assert.equal(run([gasOn(), gasOn()]).events[1]!.line, 'gas_same'));
  test('waiting with the gas off changes nothing', () => {
    const steps = [pan(), milk(), step('wait', undefined, { minutes: 5 })];
    assert.deepEqual([run(steps).kitchen.boiled, run(steps).events[2]!.line], [false, 'waited_cold']);
  });
  test('waiting for a boil that already happened does not stop her', () => {
    const steps = [pan(), milk(), gasOn(), untilBoiling(), gasOff(), untilBoiling()];
    assert.equal(run(steps).stoppedAt, undefined);
  });
});

describe('hints', () => {
  test('a pan on her head needs a place, not milk', () => assert.equal(hint([step('put', 'pan', { on: null })]), 'hint_on_head'));
  test('with a cup already there, the missing word is "into the cup"', () => {
    assert.equal(hint([...recipe().slice(0, -1), pourChai(null)]), 'hint_into_cup');
  });
  test('they follow the first thing that is wrong', () => {
    assert.equal(hint([]), 'hint_start');
    assert.equal(hint([pan()]), 'hint_empty');
    assert.equal(hint([milk()]), 'hint_no_pan');
    assert.equal(hint([pan(), milk(), tea()]), 'hint_cold_milk');
    assert.equal(hint([pan(), milk(), tea(), gasOn()]), 'hint_too_early');
    assert.equal(hint([pan(), milk(), tea(), gasOn(), untilBoiling()]), 'hint_gas_left_on');
    assert.equal(hint([pan(), milk(), tea(), gasOn(), untilBoiling(), gasOff()]), 'hint_no_cup');
    assert.equal(hint([...recipe().slice(0, -1), pourChai()]), 'hint_chewy');
    assert.equal(hint([pan(), milk(null), ...recipe().slice(2)]), 'hint_no_amount');
    assert.equal(hint(recipe()), 'hint_done');
  });
});

test('any list of steps gives an answer, the same one twice, and leaves the steps alone', () => {
  let seed = 7;
  const r = (k: number) => ((seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) >>> 8) % k;
  const pick = <T,>(a: readonly T[]) => a[r(a.length)]!;
  const items: Item[] = ['pan', 'cup', 'strainer', 'milk', 'water', 'chai', 'tea', 'sugar', 'ginger', 'cardamom'];
  const actions: Action[] = ['put', 'pour', 'add', 'stir', 'gas', 'wait', 'strain'];
  const nums = [null, 0, 0.5, 1, 2, 5, 50, 1000];
  for (let i = 0; i < 2000; i++) {
    const steps = Array.from({ length: r(14) }, () => step(pick(actions), pick(items), {
      on: pick(['stove', 'table', 'cup', null]), into: pick(['pan', 'cup', null]), state: pick(['on', 'off']),
      cups: pick(nums), spoons: pick(nums), pieces: pick(nums), minutes: pick(nums), until: pick(['boiling', null]),
    }));
    const copy = structuredClone(steps), a = run(steps), t = taste(steps);
    assert.deepEqual(steps, copy);
    assert.deepEqual(run(steps), a);
    assert.equal(typeof t.line, 'string');
    assert.equal(typeof hint(steps), 'string');
    if (a.stoppedAt) assert.equal(a.events.at(-1)?.stepId, a.stoppedAt);
    else assert.equal(a.events.length, steps.length);
    for (const e of a.events) if (e.oops) assert.ok(a.oops.includes(e.oops));
  }
});
