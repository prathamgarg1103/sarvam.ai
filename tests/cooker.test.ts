// Dal in the pressure cooker: every accident, the loop, and that no list of steps can break it.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { applyEdit, stars } from '../src/game/program.ts';
import type { Step } from '../src/game/types.ts';
import { LEVELS } from '../src/levels/index.ts';
import { step } from './helpers.ts';

const L = LEVELS.cooker;
const put = (on: string | null = 'stove') => step('put', 'cooker', { on }), dal = (n: number | null = 1) => step('add', 'dal', { cups: n }), water = (n: number | null = 3) => step('pour', 'water', { cups: n }), salt = () => step('add', 'salt', { spoons: 1 });
const lid = () => step('close', 'lid'), open = () => step('open', 'lid'), gas = (state: string) => step('gas', undefined, { state }), whistles = (n: number | null = 3) => step('wait', undefined, { whistles: n }), steam = () => step('wait', undefined, { until: 'nosteam' });
const good = (n: number | null = 3) => [put(), dal(), water(), salt(), lid(), gas('on'), whistles(n), gas('off'), steam(), open()];
const without = (i: number) => good().filter((_, at) => at !== i);
const how = (steps: Step[]) => { const t = L.taste(steps); return [t.works, t.oops ?? t.line, t.causeStepId ? steps.findIndex((s) => s.id === t.causeStepId) : -1]; };

test('three whistles, gas off, steam gone, lid open: good dal and three stars once something was fixed', () => {
  assert.deepEqual(how(good()), [true, 'taste_dal_good', -1]);
  assert.deepEqual(L.run(good()).oops, []);
  assert.equal(stars(good(), ['burnt_dal'], L), 3);
});
describe('accidents', () => {
  for (const [name, steps, want] of [
    ['no number: she counts all night', good(null), [false, 'endless_whistles', 6]],
    ['one whistle is crunchy', good(1), [false, 'crunchy_dal', 6]],
    ['no waiting is crunchy', without(6), [false, 'crunchy_dal', 6]],
    ['ten whistles are black', good(10), [false, 'burnt_dal', 6]],
    ['gas never off', good().slice(0, 7), [false, 'burnt_dal', 5]],
    ['the steam never goes while the gas is on', without(7), [false, 'endless_whistles', 7]],
    ['no water', without(2), [false, 'burnt_dal', 5]],
    ['no lid, no whistle', without(4), [false, 'no_whistle', 5]],
    ['no gas, no whistle', without(5), [false, 'no_whistle', 5]],
    ['no cooker', [dal(), water()], [false, 'dal_spill', 0]],
    ['the lid is still on', good().slice(0, 9), [false, 'taste_lid_on', 4]],
    ['five whistles are soft, and fine', good(5), [true, 'taste_mushy', -1]],
    ['no salt still works', without(3), [true, 'taste_no_salt', -1]],
    ['only water', [put(), water(), lid()], [false, 'taste_no_dal', -1]],
  ] as const) test(name, () => assert.deepEqual(how([...steps]), want));
});
test('she never opens a cooker that is full of steam, however she is asked', () => {
  for (const early of [[...good().slice(0, 7), open()], [...good().slice(0, 8), open()], [...good().slice(0, 8), step('wait', undefined, { minutes: 1 }), open()]]) {
    const e = L.run(early).events.at(-1)!; assert.equal(e.act, 'refuse'); assert.equal(e.after.pot!.lid, true);
  }
  assert.equal(L.run([...good().slice(0, 8), step('wait', undefined, { minutes: 5 }), open()]).events.at(-1)!.act, 'lid_off');
});
test('a loop counts up to its number, and does nothing when it is already there', () => {
  const steps = [...good().slice(0, 7), whistles(5), whistles(2)], e = L.run(steps).events;
  assert.deepEqual([e[6]!.whistles, e[7]!.whistles, e[8]!.line], [[0, 3], [3, 5], 'whistles_had']);
});
test('waiting is written as the loop it is', () => {
  assert.equal(L.python(whistles(3)), 'while whistles < 3:\n    wait()');
  assert.equal(L.python(whistles(null)), 'while whistles < ???:\n    wait()');
  assert.equal(L.python(steam()), 'while steam:\n    wait()');
  assert.equal(L.python(lid()), 'close("lid")'); assert.equal(L.python(dal()), 'add("dal", cups=1)');
});
test('what is said while she counts all night goes before the endless wait, or gives it its number', () => {
  const night = good(null).slice(0, 7), n = applyEdit(night, { kind: 'add', steps: [{ action: 'wait', details: { whistles: { value: 3, words: '3' } } }] }, L);
  assert.equal(n.length, 7); assert.equal(n[6]!.details.whistles!.value, 3);
});
test('only steps she knows', () => {
  assert.equal(L.clean({ action: 'pour', item: 'milk' }), null); assert.equal(L.clean({ action: 'stir' }), null); assert.equal(LEVELS.chai.clean({ action: 'close', item: 'lid' }), null);
  assert.deepEqual(L.clean({ action: 'close' }), { action: 'close', item: 'lid', details: {} });
  assert.equal(L.clean({ action: 'wait', details: { whistles: { value: 2.5, words: '' } } })!.details.whistles, null);
});
test('tapping the ideas in order can finish the dal, and every idea and answer is a step she knows', () => {
  let steps: Step[] = [];
  for (let i = 0; i < 14 && !L.taste(steps).works; i++) {
    const shown = L.ideas(steps); assert.ok(shown.length >= 2 && shown.length <= 4);
    for (const s of shown) { assert.deepEqual(L.clean(s.step), s.step); for (const a of L.answers(s.step)) assert.ok(a); }
    const next = shown.find((x) => ['cooker', 'dal', 'water', 'salt', 'lid', 'on', 'whistles', 'off', 'steam', 'open'].includes(x.id) && !x.oops)!;
    const order = ['cooker', 'dal', 'water', 'salt', 'lid', 'on', 'whistles', 'off', 'steam', 'open'], first = shown.filter((x) => order.includes(x.id)).sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id))[0] ?? next;
    steps = applyEdit(steps, { kind: 'add', steps: [first.step] }, L);
  }
  assert.equal(L.taste(steps).works, true);
});
test('no list of steps can break it', () => {
  const all = [put, () => put(null), () => put('table'), dal, () => dal(null), water, salt, lid, open, () => gas('on'), () => gas('off'), whistles, () => whistles(null), () => whistles(9), steam, () => step('wait', undefined, { minutes: 4 })];
  let seed = 7; const pick = () => all[(seed = (seed * 16807) % 2147483647) % all.length]!();
  for (let i = 0; i < 3000; i++) { const steps = Array.from({ length: 1 + (i % 12) }, pick), t = L.taste(steps); assert.ok(t.line); assert.ok(L.hint(steps)); if (t.causeStepId) assert.ok(steps.some((s) => s.id === t.causeStepId)); }
});
