import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { Play } from '../src/client/play.ts';
import type { Saved } from '../src/client/saved.ts';
import { cup, gasOff, gasOn, milk, pan, step, strain, tea, untilBoiling } from './helpers.ts';
import { only, pretend } from './pretend.ts';
import type { NewStep } from '../src/game/program.ts';

const plain = ({ id: _, ...s }: NewStep & { id?: string }): NewStep => s;
const add = (...steps: NewStep[]) => ({ kind: 'add' as const, steps: steps.map(plain) });

async function started() {
  const { stage, voice, log, next } = pretend(), kept: Partial<Saved>[] = [], play = new Play(voice, (s) => kept.push(s));
  play.enter(stage); void play.start('en'); await next(2); log.length = 0;
  return { play, log, next, kept, voice };
}

describe('playing', () => {
  test('start: hello and the goal, in the language they chose, which is remembered', async () => {
    const { stage, voice, log, next } = pretend(), kept: Partial<Saved>[] = [], play = new Play(voice, (s) => kept.push(s));
    void play.start('hi'); await next();
    assert.deepEqual(only(log, /^"/), [], 'she waits until the kitchen is there');
    play.enter(stage); await next();
    assert.deepEqual(only(log, /^"/), ['"hello"', '"goal"']);
    assert.equal(voice.lang, 'hi'); assert.equal(play.look().started, true); assert.deepEqual(kept, [{ lang: 'hi' }]);
  });
  test('a new step is added, and she does it at once', async () => {
    const { play, log, next } = await started();
    play.edit(add(pan())); await next();
    assert.equal(play.look().game.steps.length, 1);
    assert.deepEqual(only(log, /^put|^"/), ['put', '"pan_on_stove"']);
  });
  test('a fixed card: she says so and does it all again', async () => {
    const { play, log, next } = await started();
    play.edit(add(pan(), milk(null))); await next(2); log.length = 0;
    play.touch(play.look().game.steps[1]!.id);
    play.edit({ kind: 'change', id: play.look().game.steps[1]!.id, step: plain(milk(2)) }); await next(3);
    assert.deepEqual(only(log, /^quick|^pour|^"/), ['"fixed"', 'quick put', 'pour', '"poured"']);
    assert.equal(play.look().open, null, 'the card is closed again');
  });
  test('tapping a card opens it, tapping again closes it', async () => {
    const { play } = await started(); play.edit(add(pan())); const { id } = play.look().game.steps[0]!;
    play.touch(id); assert.equal(play.look().open, id); play.touch(id); assert.equal(play.look().open, null);
  });
  test('undo goes back without a word', async () => {
    const { play, log, next } = await started();
    play.edit(add(pan())); play.edit(add(milk())); await next(); log.length = 0;
    play.undo(); await next(2);
    assert.equal(play.look().game.steps.length, 1); assert.deepEqual(only(log, /^"/), []); assert.equal(play.look().line, null);
  });
  test('start over: a clean kitchen, and undo brings the recipe back', async () => {
    const { play, log, next } = await started();
    play.edit(add(pan(), milk())); await next(2); log.length = 0;
    play.startOver(); await next(); assert.deepEqual(only(log, /^show|^"/), ['show shelf', '"start_over"']);
    play.undo(); assert.equal(play.look().game.steps.length, 2);
  });
  test('good chai: stars, kept as the best, and the winning page once she has finished', async () => {
    const { play, next, kept } = await started();
    play.edit(add(pan(), milk(), tea(), gasOn(), untilBoiling(), gasOff(), cup(), strain())); await next(8); kept.length = 0;
    void play.serve(); assert.equal(play.look().sheet, null); await next(2);
    assert.equal(play.look().game.stars, 2); assert.equal(play.look().best.chai, 2); assert.equal(play.look().sheet, 'won'); assert.deepEqual(kept, [{ stars: { chai: 2, cooker: 0, guests: 0 } }]);
  });
  test('failed chai: she points at a card, and no page opens', async () => {
    const { play, next } = await started();
    play.edit(add(pan(), milk(), tea(), cup(), strain())); await next(5);
    void play.serve(); await next(2);
    assert.equal(play.look().sheet, null); assert.ok(play.look().at); assert.equal(play.look().best.chai, 0);
  });
  test('interrupted while tasting: no page opens over the new step', async () => {
    const { play, next } = await started();
    play.edit(add(pan(), milk(), tea(), gasOn(), untilBoiling(), gasOff(), cup(), strain())); await next(8);
    void play.serve(); await next(0); play.edit(add(step('stir'))); await next(3);
    assert.equal(play.look().sheet, null);
  });
  test('the best score never goes down', async () => {
    const { play, next } = await started(); play.remember({ lang: 'en', album: {}, stars: { chai: 3, cooker: 0, guests: 0 }, mic: false, photo: false, solved: [] });
    play.edit(add(pan(), milk(), tea(), gasOn(), untilBoiling(), gasOff(), cup(), strain())); await next(8);
    void play.serve(); await next(2); assert.equal(play.look().best.chai, 3);
  });
  test('a new accident goes into the album with its photo, and keeps its first photo', async () => {
    const { play, next, kept } = await started(); kept.length = 0;
    play.edit(add(milk())); await next(); const first = play.look().album.no_pan;
    assert.match(first ?? '', /^photo/); assert.deepEqual(kept, [{ album: { no_pan: first } }]);
    play.undo(); await next(); play.edit(add(milk())); await next(); assert.equal(play.look().album.no_pan, first);
  });
  test('an accident cut short still counts, and gets its photo another time', async () => {
    const { play, next } = await started();
    play.edit(add(milk())); play.undo(); await next(); assert.equal(play.look().album.no_pan, '');
    play.edit(add(milk())); await next(); assert.match(play.look().album.no_pan!, /^photo/);
  });
  test('another language: she says her last line again in it', async () => {
    const { play, log, next, voice, kept } = await started(); kept.length = 0;
    play.speak('hi'); await next(); assert.equal(voice.lang, 'hi'); assert.deepEqual(only(log, /^"/), ['"goal"']); assert.deepEqual(kept, [{ lang: 'hi' }]);
  });
});
