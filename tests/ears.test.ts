// The recorder, with a pretend microphone.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Ears } from '../src/client/ears.ts';

function pretend({ refuse = false, loud = 0.5 } = {}) {
  const s = { time: 0, open: 0, stopped: 0 };
  class Recorder {
    static isTypeSupported = (t: string) => t.startsWith('audio/webm');
    state = 'inactive'; mimeType = 'audio/webm;codecs=opus';
    ondataavailable: ((e: { data: Blob }) => void) | null = null; onstop: (() => void) | null = null;
    start() { this.state = 'recording'; }
    stop() { this.state = 'inactive'; this.ondataavailable?.({ data: new Blob(['sound']) }); this.onstop?.(); }
  }
  const ears = new Ears({
    open: async () => { if (refuse) throw new Error('NotAllowedError'); s.open++; return { getTracks: () => [{ stop() { s.stopped++; } }] } as unknown as MediaStream; },
    Recorder: Recorder as unknown as typeof MediaRecorder, meter: () => () => loud, now: () => s.time,
  });
  return { ears, s };
}

test('a sentence becomes a clip, and the mic is let go', async () => {
  const { ears, s } = pretend();
  assert.equal(await ears.start(), true);
  ears.loudness(); s.time = 1500;
  const clip = await ears.stop();
  assert.ok(clip instanceof Blob && clip.type.startsWith('audio/webm'));
  assert.equal(s.stopped, 1);
});
test('too short and silent clips are not sent', async () => {
  const a = pretend(); await a.ears.start(); a.ears.loudness(); a.s.time = 200;
  assert.equal(await a.ears.stop(), null);
  const b = pretend({ loud: 0.001 }); await b.ears.start(); b.ears.loudness(); b.s.time = 2000;
  assert.equal(await b.ears.stop(), null);
  assert.deepEqual([a.s.stopped, b.s.stopped], [1, 1]);
});
test('a refused mic says so', async () => { assert.equal(await pretend({ refuse: true }).ears.start(), false); });
test('cancelling before the mic arrives still lets it go', async () => {
  const { ears, s } = pretend(), started = ears.start();
  ears.cancel();
  assert.equal(await started, false);
  assert.deepEqual([s.open, s.stopped], [1, 1]);
});
