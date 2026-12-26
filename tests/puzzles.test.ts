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
import { cup, gasOff, gasOn, milk, pan, recipe, strain, sugar, tea, untilBoiling } from './helpers.ts';
import { only, pretend } from './pretend.ts';

const numbered = (steps: Omit<Step, 'id'>[]): Step[] => steps.map(({ action, item, details, vague }, i) => ({ id: `s${i + 1}`, action, ...(item && { item }), details, ...(vague && { vague }) }));

describe('the five puzzles', () => {
  test('each one starts broken', () => { for (const p of PUZZLES) assert.equal(isRight(numbered(p.steps)), false, p.id); });
  test('a whole good recipe is right, and one with a gap or leaves in the cup is not', () => {
    assert.equal(isRight(recipe()), true);
    assert.equal(isRight([...recipe().slice(0, 1), milk(null), ...recipe().slice(2)]), false);
  });
  test('each one can be put right', () => {
    const say = (s: Step) => { const { id: _, ...rest } = s; return rest; };
    const fixes: Record<string, Edit[]> = {
      foam: [{ kind: 'add', steps: [say(gasOff())] }, { kind: 'move', id: 's8', to: 5 }],
      stove: [{ kind: 'move', id: 's2', to: 0 }],
      asleep: [{ kind: 'move', id: 's5', to: 3 }],
      packet: [{ kind: 'change', id: 's2', step: say(milk(2)) }, { kind: 'change', id: 's3', step: say(tea(2)) }, { kind: 'change', id: 's4', step: say(sugar(1)) }],
      crunchy: [{ kind: 'move', id: 's8', to: 6 }, { kind: 'change', id: 's7', step: say(strain()) }],
    };
    for (const p of PUZZLES) assert.equal(isRight(fixes[p.id]!.reduce(applyEdit, numbered(p.steps))), true, p.id);
  });
});

describe('a recipe as a link', () => {
  test('it comes back the same, without the words that were said', () => {
    const steps = [pan(), milk(null), tea(1.5), gasOn(), untilBoiling(), gasOff(), cup(), strain()], back = fromLink(toLink(steps))!;
    assert.deepEqual(back.map((s) => [s.action, s.item]), steps.map((s) => [s.action, s.item]));
    assert.equal(back[1]!.details.cups, null); assert.equal(back[2]!.details.spoons!.value, 1.5);
    assert.ok(!JSON.stringify(back).includes('stove","words":"stove'));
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
    assert.deepEqual(play.look().solved, ['foam']); assert.equal(play.look().game.stars, 3); assert.equal(play.look().best, 0);
    assert.ok(kept.some((k) => k.solved?.includes('foam')));
  });
  test('a friend\'s recipe opens the same way, and leaving goes back to an empty kitchen', async () => {
    const { stage, voice, log, next } = pretend(), play = new Play(voice, () => {});
    play.enter(stage); play.friend(numbered([pan(), milk(2)])); void play.start('en'); await next(3);
    assert.deepEqual(only(log, /^"/), ['"friend_broke"']); assert.equal(play.look().puzzle, 'friend'); assert.equal(play.look().game.steps.length, 2);
    play.leave(); await next(2); assert.equal(play.look().puzzle, null); assert.equal(play.look().game.steps.length, 0);
  });
});
