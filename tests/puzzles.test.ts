// Broken recipes: the five in the game, and the ones children send each other as a link.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { Play } from '../src/client/play.ts';
import type { Saved } from '../src/client/saved.ts';
import { PUZZLES } from '../src/game/puzzles.ts';
import { isRight } from '../src/game/puzzles.ts';
import { applyEdit } from '../src/game/program.ts';
import type { Edit } from '../src/game/program.ts';
import { fromLink, toLink } from '../src/game/share.ts';
import type { Step } from '../src/game/types.ts';
import { LEVELS } from '../src/levels/index.ts';
import { cup, gasOff, gasOn, milk, pan, recipe, strain, sugar, tea, untilBoiling } from './helpers.ts';
import { only, pretend } from './pretend.ts';

const numbered = (steps: Omit<Step, 'id'>[]): Step[] => steps.map(({ action, item, details, vague }, i) => ({ id: `s${i + 1}`, action, ...(item && { item }), details, ...(vague && { vague }) }));

describe('the puzzles', () => {
  test('each one starts broken', () => { for (const p of PUZZLES) assert.equal(isRight(numbered(p.steps), p.level), false, p.id); });
  test('a whole good recipe is right, and one with a gap or leaves in the cup is not', () => {
    assert.equal(isRight(recipe()), true);
    assert.equal(isRight([...recipe().slice(0, 1), milk(null), ...recipe().slice(2)]), false);
  });
  test('each one can be put right', () => {
    const say = (s: Step) => { const { id: _, ...rest } = s; return rest; };
    const count = (value: number) => ({ action: 'wait' as const, details: { whistles: { value, words: '' } } });
    const give = (item: 'milk' | 'chai', value: string) => ({ action: 'serve' as const, item, details: { to: { value, words: '' } } });
    const fixes: Record<string, Edit[]> = {
      foam: [{ kind: 'add', steps: [say(gasOff())] }, { kind: 'move', id: 's8', to: 5 }],
      stove: [{ kind: 'move', id: 's2', to: 0 }],
      asleep: [{ kind: 'move', id: 's5', to: 3 }],
      packet: [{ kind: 'change', id: 's2', step: say(milk(2)) }, { kind: 'change', id: 's3', step: say(tea(2)) }, { kind: 'change', id: 's4', step: say(sugar(1)) }],
      night: [{ kind: 'change', id: 's7', step: count(3) }], raw: [{ kind: 'change', id: 's7', step: count(3) }], black: [{ kind: 'change', id: 's7', step: count(3) }],
      silent: [{ kind: 'move', id: 's8', to: 4 }],
      shut: [{ kind: 'add', steps: [{ action: 'wait', details: { until: { value: 'nosteam', words: '' } } }] }, { kind: 'move', id: 's10', to: 8 }],
      toddler: [{ kind: 'change', id: 's1', step: give('milk', 'child') }, { kind: 'add', steps: [give('chai', 'rest')] }], forgot: [{ kind: 'add', steps: [give('chai', 'grown')] }], swapped: [{ kind: 'change', id: 's1', step: give('milk', 'child') }], whom: [{ kind: 'change', id: 's2', step: give('chai', 'rest') }], otherwise: [{ kind: 'move', id: 's2', to: 0 }],
      crunchy: [{ kind: 'move', id: 's8', to: 6 }, { kind: 'change', id: 's7', step: say(strain()) }],
    };
    for (const p of PUZZLES) assert.equal(isRight(fixes[p.id]!.reduce((s, e) => applyEdit(s, e, LEVELS[p.level]), numbered(p.steps)), p.level), true, p.id);
  });
});

describe('a recipe as a link', () => {
  test('it comes back the same, without the words that were said', () => {
    const steps = [pan(), milk(null), tea(1.5), gasOn(), untilBoiling(), gasOff(), cup(), strain()], back = fromLink(toLink(steps))!.steps;
    assert.deepEqual(back.map((s) => [s.action, s.item]), steps.map((s) => [s.action, s.item]));
    assert.equal(back[1]!.details.cups, null); assert.equal(back[2]!.details.spoons!.value, 1.5);
    assert.ok(!JSON.stringify(back).includes('stove","words":"stove'));
  });
  test('every broken recipe survives the trip, and dal stays dal', () => {
    for (const p of PUZZLES) assert.deepEqual(fromLink(toLink(p.steps, p.level)), { level: p.level, steps: p.steps }, p.id);
    assert.equal(fromLink('chai~put-pan-on.stove')!.level, 'chai'); assert.equal(fromLink('pizza~put-pan-on.stove'), null); assert.equal(fromLink('cooker~pour-milk-cups.2'), null);
  });
  test('what a child said never travels', () => {
    const s: Step = { id: 's1', action: 'add', item: 'sugar', details: { spoons: null }, vague: 'my name is Asha' };
    assert.equal(toLink([s]), 'add-sugar-spoons.x');
  });
  test('nonsense and tricks give nothing', () => {
    for (const bad of ['', '%%%', 'abc', 'fry-milk', 'put-pan-on.stove_fry-milk', 'gas', 'pour-<script>-cups.2', '__proto__', Array(41).fill('stir').join('_'), 'a'.repeat(9000)]) assert.equal(fromLink(bad), null, bad.slice(0, 20));
  });
});

describe('playing one', () => {
  async function opened() {
    const { stage, voice, log, next } = pretend(), kept: Partial<Saved>[] = [], play = new Play(voice, (s) => kept.push(s));
    play.enter(stage); void play.start('en'); await next(2); log.length = 0;
    play.open('foam'); await next(10);
    return { play, log, next, kept };
  }
  test('Nani says it is broken, stands where the recipe leaves her, and its own accident counts as caused', async () => {
    const { play, log } = await opened(), v = play.look();
    assert.deepEqual(only(log, /^"/), ['"fix_me"']);
    assert.equal(v.puzzle, 'foam'); assert.equal(v.game.steps.length, PUZZLES[0]!.steps.length); assert.deepEqual(v.game.seen, ['gas_left_on']);
  });
  test('starting over brings the broken recipe back', async () => {
    const { play, next } = await opened();
    play.edit({ kind: 'remove', id: 's1' }); await next(9); play.startOver(); await next(10);
    assert.equal(play.look().game.steps.length, PUZZLES[0]!.steps.length); assert.equal(play.look().puzzle, 'foam');
  });
  test('fixing it is remembered, and is not the best score of the free kitchen', async () => {
    const { play, next, kept } = await opened();
    play.edit({ kind: 'add', steps: [{ action: 'gas', details: { state: { value: 'off', words: '' } } }] }); await next(10);
    play.edit({ kind: 'move', id: 's8', to: 5 }); await next(12);
    void play.serve(); await next(3);
    assert.deepEqual(play.look().solved, ['foam']); assert.equal(play.look().game.stars, 3); assert.equal(play.look().best.chai, 0);
    assert.ok(kept.some((k) => k.solved?.includes('foam')));
  });
  test('a friend\'s recipe opens the same way, and leaving goes back to an empty kitchen', async () => {
    const { stage, voice, log, next } = pretend(), play = new Play(voice, () => {});
    play.enter(stage); play.friend({ level: 'chai', steps: numbered([pan(), milk(2)]) }); void play.start('en'); await next(3);
    assert.deepEqual(only(log, /^"/), ['"friend_broke"']); assert.equal(play.look().puzzle, 'friend'); assert.equal(play.look().game.steps.length, 2);
    play.leave(); await next(2); assert.equal(play.look().puzzle, null); assert.equal(play.look().game.steps.length, 0);
  });
});

describe('the second dish', () => {
  test('dal has its own goal, rules and stars, and chai is still there afterwards', async () => {
    const { stage, voice, log, next } = pretend(), kept: Partial<Saved>[] = [], play = new Play(voice, (s) => kept.push(s));
    play.enter(stage); void play.start('en'); await next(2); log.length = 0;
    play.cook('cooker'); await next(2);
    assert.deepEqual(only(log, /^"/), ['"goal_dal"']);
    for (const s of PUZZLES.find((p) => p.id === 'raw')!.steps) { play.edit({ kind: 'add', steps: [s] }); await next(2); }
    void play.serve(); await next(3); assert.equal(play.look().game.tasted!.oops, 'crunchy_dal');
    play.edit({ kind: 'change', id: 's7', step: { action: 'wait', details: { whistles: { value: 3, words: '' } } } }); await next(14);
    void play.serve(); await next(3);
    assert.deepEqual(play.look().best, { chai: 0, cooker: 3, guests: 0 }); assert.deepEqual(kept.findLast((k) => k.stars)!.stars, { chai: 0, cooker: 3, guests: 0 });
    play.cook('chai'); await next(2); assert.equal(play.look().game.level, 'chai'); assert.equal(play.look().game.steps.length, 0);
  });
});
