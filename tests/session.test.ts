import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { answers, cleanStep, IDEAS } from '../src/game/chai.ts';
import { hasGaps, toPython, whatToPlay } from '../src/game/program.ts';
import { change, newGame, serve, startOver, undo } from '../src/game/session.ts';
import type { Game } from '../src/game/session.ts';
import type { NewStep } from '../src/game/program.ts';

const step = (id: string): NewStep => IDEAS.find((i) => i.id === id)!.step;
const say = (g: Game, ...ids: string[]) => ids.reduce((now, id) => change(now, { kind: 'add', steps: [step(id)] }), g);
const RECIPE = ['pan', 'milk', 'tea', 'on', 'wait', 'off', 'cup', 'strain'];
const python = (g: Game) => g.steps.map(toPython);

describe('answering a card by tapping', () => {
  test('a card with a question can be answered', () => {
    assert.deepEqual(answers(step('milk?')).map(toPythonOf), ['pour("milk", cups=1)', 'pour("milk", cups=2)', 'pour("milk", cups=3)']);
    assert.deepEqual(answers(step('pan?')).map(toPythonOf), ['put("pan", on="stove")', 'put("pan", on="table")']);
    assert.ok(answers(step('wait?')).map(toPythonOf).includes('wait(until="boiling")'));
  });
  test('every answer is a step Nani knows, with nothing left out', () => {
    for (const { step: s } of IDEAS) for (const a of answers(s)) {
      assert.deepEqual(a, cleanStep(a));
      assert.equal(hasGaps([{ id: 'x', ...a }]), false, toPythonOf(a));
      assert.equal(a.action, s.action);
      assert.equal(a.item, s.item);
    }
  });
  test('stirring has nothing to answer', () => assert.deepEqual(answers(cleanStep({ action: 'stir' })!), []));
  test('a tapped amount is no longer vague', () => assert.ok(answers({ ...step('milk?'), vague: 'thoda' }).every((a) => !a.vague)));
});
const toPythonOf = (s: NewStep) => toPython({ id: 'x', ...s });

describe('what Nani acts out after a change', () => {
  const g = say(newGame(), 'pan', 'milk');
  test('a new step at the end: only that step', () => {
    const p = whatToPlay(g.steps, say(g, 'tea').steps);
    assert.equal(p.reset, false);
    assert.deepEqual([p.events.map((e) => e.act), p.from], [['add'], 0]);
  });
  test('a fix in the middle: from the top, quickly up to the fix', () => {
    const p = whatToPlay(g.steps, change(g, { kind: 'change', id: g.steps[1]!.id, step: answers(step('milk'))[2]! }).steps);
    assert.equal(p.reset, true);
    assert.deepEqual([p.events.map((e) => e.act), p.from], [['put', 'pour'], 1]);
  });
  test('taking away the last step: from the top, all of it quickly', () => {
    const p = whatToPlay(g.steps, change(g, { kind: 'remove', id: g.steps[1]!.id }).steps);
    assert.deepEqual([p.reset, p.events.length, p.from], [true, 1, 1]);
  });
  test('nothing changed: nothing to do', () => assert.deepEqual(whatToPlay(g.steps, g.steps), { reset: false, events: [], from: 0 }));
  test('said while she is stuck: from the top, and the wait is acted again', () => {
    const stuck = say(g, 'wait'), p = whatToPlay(stuck.steps, say(stuck, 'on').steps);
    assert.equal(p.reset, true);
    assert.deepEqual([p.events.map((e) => e.act), p.from], [['put', 'pour', 'gas_on', 'boil'], 2]);
  });
});

describe('a game', () => {
  test('accidents are remembered, once each', () => {
    const g = say(newGame(), 'milk', 'milk');
    assert.deepEqual(g.seen, ['no_pan']);
  });
  test('the whole recipe earns two stars, and Nani asks for an accident', () => {
    const { game, says } = serve(say(newGame(), ...RECIPE));
    assert.equal(game.stars, 2);
    assert.deepEqual(says, ['taste_good', 'almost_break']);
  });
  test('three stars after an accident is caused and fixed', () => {
    let g = say(newGame(), 'milk');
    g = change(g, { kind: 'remove', id: g.steps[0]!.id });
    const { game, says } = serve(say(g, ...RECIPE));
    assert.equal(game.stars, 3);
    assert.deepEqual(says, ['taste_good']);
  });
  test('question marks left: she says so', () => {
    const { game, says } = serve(say(newGame(), 'pan', 'milk?', 'tea', 'on', 'wait', 'off', 'cup', 'strain'));
    assert.equal(game.stars, 1);
    assert.deepEqual(says, ['taste_good', 'almost_gaps']);
  });
  test('chewy chai is its own hint', () => assert.deepEqual(serve(say(newGame(), ...RECIPE.slice(0, 7), 'pour?')).says, ['taste_chewy']));
  test('it did not work: no stars, and the step to look at', () => {
    const g = say(newGame(), 'pan', 'milk', 'tea', 'on', 'wait'), { game, says } = serve(g);
    assert.equal(game.stars, 0);
    assert.deepEqual(says, ['taste_gas_left_on']);
    assert.equal(game.tasted?.causeStepId, g.steps[3]!.id);
    assert.ok(game.seen.includes('gas_left_on'));
  });
  test('the same accident twice brings a hint; a different one does not', () => {
    const first = serve(say(newGame(), 'pan', 'milk', 'tea', 'on', 'wait')).game;
    assert.deepEqual(serve(say(first, 'cup')).says, ['taste_gas_left_on', 'hint_gas_left_on']);
    assert.deepEqual(serve(say(first, 'off')).says, ['taste_no_cup']);
  });
  test('serving nothing is not an accident', () => {
    const { game, says } = serve(newGame());
    assert.deepEqual([says, game.seen, game.stars], [['taste_nothing'], [], 0]);
    assert.deepEqual(serve(game).says, ['taste_nothing', 'hint_start']);
  });
  test('a change puts the tasting away', () => assert.equal(say(serve(say(newGame(), 'pan')).game, 'milk').tasted, null));
  test('undo brings the last change back, once', () => {
    const g = say(newGame(), 'pan', 'milk'), gone = change(g, { kind: 'remove', id: g.steps[0]!.id });
    assert.deepEqual(python(undo(gone)), python(g));
    assert.equal(undo(undo(gone)).before, null);
  });
  test('start over empties the recipe but can be undone, and forgets this round\'s accidents', () => {
    const g = say(newGame(), 'milk'), clean = startOver(g);
    assert.deepEqual([clean.steps, clean.seen, clean.stars], [[], [], 0]);
    assert.deepEqual(python(undo(clean)), python(g));
    assert.deepEqual(undo(clean).seen, ['no_pan']);
  });
  test('an edit that does nothing changes nothing', () => {
    const g = say(newGame(), 'pan');
    assert.equal(change(g, { kind: 'remove', id: 'nobody' }), g);
  });
});
