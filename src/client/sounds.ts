// Every kitchen sound, made on the spot from plain tones and noise. No files to download.
import type { Sound } from '../stage/stage.d.ts';

/** kind, start, length (seconds), from Hz, to Hz, volume, narrowness of the noise */
type Note = [OscillatorType | 'noise', number, number, number, number, number, number?];

const bubbles: Note[] = [[0, 260], [.13, 300], [.25, 220], [.4, 340], [.55, 260], [.68, 310]].map(([t, f]) => ['sine', t!, .08, f!, f! * 2.1, .13]);
const SOUNDS: Record<Sound, Note[]> = {
  pick: [['triangle', 0, .06, 420, 620, .1]],
  clank: [['square', 0, .1, 310, 290, .05], ['triangle', 0, .28, 880, 860, .1], ['noise', 0, .05, 2400, 1200, .16, 1]],
  clink: [['triangle', 0, .25, 1900, 1880, .1], ['sine', 0, .35, 2850, 2840, .05]],
  pour: [['noise', 0, .75, 900, 1700, .16, 2], ...bubbles.slice(0, 4)],
  gush: [['noise', 0, 1.3, 450, 1200, .3, 1], ...bubbles],
  splat: [['noise', 0, .18, 800, 180, .4, 1], ['sine', 0, .15, 230, 70, .3]],
  sprinkle: [['noise', 0, .5, 5200, 6500, .09, 3]],
  stir: [['noise', 0, .3, 1500, 900, .08, 2], ['triangle', .1, .07, 1200, 1150, .05]],
  whoosh: [['noise', 0, .35, 400, 1600, .12, 1.5]],
  click: [['square', 0, .03, 1800, 900, .08]],
  fwoop: [['noise', 0, .4, 200, 900, .3, 1], ['sine', 0, .25, 90, 180, .2]],
  puff: [['noise', 0, .2, 700, 200, .2, 1]],
  tick: [['square', 0, .025, 1500, 1400, .04]],
  bubble: bubbles,
  snore: [['sawtooth', 0, .9, 70, 95, .06], ['noise', 0, .9, 300, 500, .12, 1], ['noise', 1, .7, 700, 400, .07, 1]],
  hm: [['triangle', 0, .12, 300, 280, .1], ['triangle', .15, .22, 280, 380, .1]],
  no: [['square', 0, .14, 220, 200, .06], ['square', .18, .24, 180, 150, .06]],
  tada: [523, 659, 784, 1047].flatMap((f, i): Note[] => [['triangle', i * .09, .3, f, f, .12], ['sine', .36, .7, f, f, .07]]),
  crunch: [0, .14, .28].map((t): Note => ['noise', t, .08, 1900, 850, .3, 1]),
  zing: [['sawtooth', 0, .5, 400, 1800, .05], ['triangle', 0, .6, 1200, 2400, .07]],
  brr: Array.from({ length: 9 }, (_, i): Note => ['triangle', i * .07, .05, i % 2 ? 470 : 520, i % 2 ? 460 : 510, .09]),
  whistle: [['sine', 0, .5, 1750, 2150, .1], ['triangle', .02, .46, 1790, 2110, .06], ['noise', 0, .55, 3800, 6200, .2, 2]],
  sip: [['noise', 0, .4, 1200, 2700, .1, 3]],
};

let ctx: AudioContext | null = null, hiss: AudioBuffer | null = null;

/** Phones only allow sound after a tap, so the first tap calls this. */
export function audio(): AudioContext | null {
  try {
    ctx ??= new AudioContext();
    if (ctx.state !== 'running') void ctx.resume().catch(() => {});
  } catch { return null; }
  return ctx;
}

export function playSound(name: Sound) {
  const c = ctx;
  if (c?.state !== 'running') return;
  for (const [kind, start, length, from, to, volume, q = 1] of SOUNDS[name]) {
    const t = c.currentTime + start, gain = c.createGain();
    gain.gain.setValueAtTime(0.0001, t); gain.gain.exponentialRampToValueAtTime(volume, t + Math.min(.02, length / 4)); gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
    gain.connect(c.destination);
    if (kind === 'noise') {
      if (!hiss) { hiss = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
      const s = c.createBufferSource(), f = c.createBiquadFilter(); s.buffer = hiss; s.loop = true; f.type = 'bandpass'; f.Q.value = q;
      f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + length); s.connect(f).connect(gain); s.start(t); s.stop(t + length);
    } else {
      const o = c.createOscillator(); o.type = kind; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + length); o.connect(gain); o.start(t); o.stop(t + length);
    }
  }
}
