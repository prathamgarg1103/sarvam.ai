'use client';
import { useEffect, useRef, useState } from 'react';
import { run, taste } from '../../src/game/world.ts';
import { cleanStep } from '../../src/game/chai.ts';
import type { GameEvent, Step } from '../../src/game/types.ts';

let n = 0;
const s = (action: string, item?: string, d: Record<string, string | number | null> = {}): Step => ({ id: `x${n++}`, ...cleanStep({ action, item, details: Object.fromEntries(Object.entries(d).map(([k, v]) => [k, v === null ? null : { value: v, words: '' }])) })! });
const pan = s('put', 'pan', { on: 'stove' }), milk = s('pour', 'milk', { cups: 2 }), tea = s('add', 'tea', { spoons: 2 }), on = s('gas', undefined, { state: 'on' }), boil = s('wait', undefined, { until: 'boiling' }), off = s('gas', undefined, { state: 'off' }), cup = s('put', 'cup', { on: 'table' }), strain = s('strain', 'chai', { into: 'cup' }), pour = s('pour', 'chai', { into: 'cup' });
const good = [pan, milk, tea, on, boil, off, cup, strain];
const last = (...steps: Step[]) => run(steps).events.at(-1)!;
const SHOTS: Record<string, [string, GameEvent | Step[], number][]> = {
  steps: [['put pan', last(pan), .6], ['pan down', last(pan), 1.15], ['milk', last(pan, milk), 1.2], ['whole milk', last(pan, s('pour', 'milk')), 1.7], ['tea', last(pan, milk, tea), 1.2], ['stir', last(pan, milk, tea, s('stir')), 1.1], ['gas on', last(pan, milk, tea, on), .55], ['boil', last(pan, milk, tea, on, boil), 1.9], ['gas off', last(...good.slice(0, 6)), .5], ['cup', last(...good.slice(0, 7)), .7], ['strain', last(...good), 1.8], ['strain end', last(...good), 2.6], ['pour', last(...good.slice(0, 7), pour), 1.5], ['strainer', last(...good.slice(0, 7), s('put', 'strainer', { on: 'cup' })), .9], ['water', last(pan, s('pour', 'water', { cups: 1 })), 1.15], ['ginger', last(pan, milk, s('add', 'ginger', { pieces: 1 })), 1.1]],
  oops: [['no pan', last(milk), 1.6], ['no pan end', last(milk), 2.4], ['tea no pan', last(tea), 1.7], ['on head', last(s('put', 'pan')), .75], ['hat', last(s('put', 'pan')), 1.6], ['cup on head', last(s('put', 'pan'), s('put', 'cup')), 1.6], ['cold wait', last(pan, milk, tea, boil), 2], ['cold asleep', last(pan, milk, tea, boil), 3.9], ['asleep', last(pan, milk, tea, on, s('wait')), 3], ['boil over', last(pan, milk, tea, on, s('wait', undefined, { minutes: 30 })), 2.3], ['foam', last(pan, milk, tea, on, s('wait', undefined, { minutes: 30 })), 3.3], ['no cup', last(...good.slice(0, 6), pour), 1.6], ['no cup end', last(...good.slice(0, 6), pour), 2.8], ['no into', last(...good.slice(0, 7), s('pour', 'chai')), 2.6], ['stir air', last(s('stir')), 1.1], ['refuse', last(s('put', 'cup', { on: 'stove' })), .8]],
  taste: [['sip', good, 1.25], ['good', good, 2.8], ['chewy', [...good.slice(0, 7), pour], 2.6], ['sweet', [pan, milk, tea, s('add', 'sugar'), on, boil, off, cup, strain], 2.8], ['strong', [pan, milk, s('add', 'tea'), on, boil, off, cup, strain], 2.6], ['cold', [pan, milk, tea, cup, strain], 2.6], ['early', [pan, milk, tea, on, off, cup, strain], 2.6], ['gas on', [pan, milk, tea, on, boil], 2.9], ['no cup', good.slice(0, 6), 2.4], ['no pan', [milk], 1.4], ['milk only', [pan, milk, on, boil, off, cup, strain], 2.6], ['nothing', [pan], 1.2], ['black', [pan, s('pour', 'water', { cups: 2 }), tea, on, boil, off, cup, strain], 2.8]],
};

export function Sheet() {
  const box = useRef<HTMLDivElement>(null), [note, setNote] = useState('drawing');
  useEffect(() => {
    let gone = false;
    void (async () => {
      const { Stage } = await import('../../src/stage/stage.js'), q = new URLSearchParams(location.search), which = q.get('s') ?? 'steps', only = q.get('only');
      if (gone || !box.current) return;
      box.current.replaceChildren(); const big = document.createElement('canvas'); big.style.cssText = `width:${q.get('w') ?? 390}px;height:${q.get('h') ?? 400}px;position:fixed;left:-2000px`; document.body.append(big);
      const stage = new Stage(big), t0 = performance.now(); let frames = 0;
      for (const [name, what, at] of SHOTS[which] ?? []) {
        if (only && only !== name) continue;
        const t = q.get('t') ? Number(q.get('t')) : at;
        try {
          if (Array.isArray(what)) { stage.show(run(what).kitchen); void stage.serve(taste(what), run(what).kitchen); const st = stage as unknown as { tick(d: number): void; draw(): void; cut: boolean }; for (let i = 0; i < t * 30; i++) { st.tick(1 / 30); st.cut = i < 2; st.draw(); } } else stage.still(what, t);
          frames += t * 30;
        } catch (e) { setNote(`${name}: ${String(e)}`); throw e; }
        const c = document.createElement('canvas'); c.width = big.width; c.height = big.height; c.getContext('2d')!.drawImage(big, 0, 0);
        const cell = document.createElement('figure'); cell.style.cssText = 'margin:0;font:12px Arial'; c.style.cssText = `width:${q.get('cell') ?? 230}px;image-rendering:pixelated;display:block`; cell.append(c, name); box.current.append(cell);
      }
      setNote(`done, ${((performance.now() - t0) / frames).toFixed(1)} ms a frame, ${(stage as unknown as { gl: { info: { render: { calls: number } } } }).gl.info.render.calls} calls`); stage.dispose();
    })();
    return () => { gone = true; };
  }, []);
  return <><p style={{ font: '12px Arial', margin: 4 }}>{note}</p><div ref={box} style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }} /></>;
}
