import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { Director } from '../src/client/director.ts';
import { whatToPlay } from '../src/game/program.ts';
import { run, taste } from '../src/game/world.ts';
import { gasOn, milk, pan, recipe, step, tea } from './helpers.ts';
import { only, pretend } from './pretend.ts';

function props() {
  const { stage, voice, log, next } = pretend(), seen: string[] = [];
  const director = new Director(stage, voice, { line: (l) => seen.push(l), step: (s) => seen.push(`at ${s ?? '-'}`), count: (n) => seen.push(`count ${n}`), photo: (o) => seen.push(`photo ${o}`) });
  return { log, seen, director, next };
}

describe('the director', () => {
  test('acts in order, each with its own line', async () => {
    const { log, seen, director, next } = props(), steps = [pan(), milk()];
    const all = director.act(whatToPlay([], steps)); await next(2);
    assert.deepEqual(only(log, /^put|^pour|^"/), ['put', '"pan_on_stove"', 'pour', '"poured"']);
    assert.deepEqual(seen, ['at -', `at ${steps[0]!.id}`, 'pan_on_stove', `at ${steps[1]!.id}`, 'poured', 'at -']);
    assert.equal(await all, true, 'she got to the end');
  });
  test('after a fix: clean kitchen, quick and quiet up to the fix, then as usual', async () => {
    const { log, director, next } = props(), old = [pan(), milk(null), tea()], now = [old[0]!, milk(2), old[2]!];
    void director.act(whatToPlay(old, now), 'fixed'); await next(4);
    assert.deepEqual(only(log, /^show|^quick|^put|^pour|^add|^"/), ['show shelf', '"fixed"', 'quick put', 'pour', '"poured"', 'add', '"added"']);
  });
  test('interrupted: she goes quiet at once and jumps to where the recipe is', async () => {
    const { log, director, next } = props(), steps = [pan(), milk(), tea(), gasOn()];
    const all = director.act(whatToPlay([], steps)); await next();
    log.length = 0; director.hush(); await next(2);
    assert.deepEqual(log, ['hush', 'show stove', 'mood idle']);
    assert.equal(await all, false, 'she did not get to the end');
  });
  test('a new step while she is busy: the old acts stop, the new one starts', async () => {
    const { log, director, next } = props(), a = [pan(), milk()], b = [...a, tea()];
    void director.act(whatToPlay([], a)); log.length = 0;
    void director.act(whatToPlay(a, b)); await next(2);
    assert.deepEqual(only(log, /^pour|^add|^show/), ['show stove', 'add']);
  });
  test('an accident gets a photo, a quick replay does not', async () => {
    const { seen, director, next } = props(), old = [milk()], now = [old[0]!, step('stir')];
    void director.act(whatToPlay([], old)); await next();
    void director.act({ ...whatToPlay(old, now), reset: true, events: run(now).events, from: 1 }); await next(2);
    assert.deepEqual(only(seen, /photo/), ['photo no_pan']);
  });
  test('tasting: her verdict, then what comes after it', async () => {
    const { log, director, next } = props(), steps = recipe();
    void director.serve(taste(steps), run(steps).kitchen, ['taste_good', 'almost_break']); await next(2);
    assert.deepEqual(only(log, /^serve|^"/), ['serve taste_good', '"taste_good"', '"almost_break"']);
  });
  test('tasting: she points at the step that caused it, and keeps pointing', async () => {
    const { seen, director, next } = props(), steps = [milk()], t = taste(steps);
    void director.serve(t, run(steps).kitchen, [t.line]); await next(2);
    assert.deepEqual(only(seen, /^at/), ['at -', `at ${steps[0]!.id}`]);
  });
});
