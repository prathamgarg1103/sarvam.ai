// Nani's voice. Recorded lines come from Sarvam's Bulbul (scripts/make-voices.ts).
// A line with no recording yet gets a short mumble made from plain tones, so her mouth still moves with the words on screen.
import { isDraft, WORDS } from '../words/index.ts';
import type { Lang } from '../words/index.ts';
import { mark } from '../words/spoken.ts';
import type { LineId } from '../words/lines.ts';
import RECORDED from './recorded.json' with { type: 'json' };
import { audio } from './sounds.ts';

/** recorded ahead in English and Hindi; made by Bulbul when it is first needed in the others */
const url = (lang: Lang, line: LineId) => (isDraft(lang) ? `/api/voice/${lang}/${line}?v=${mark(WORDS[lang].lines[line])}` : `/voice/${lang}/${line}.mp3`);
const RECORDINGS: Partial<Record<Lang, string[]>> = RECORDED;
const isRecorded = (lang: Lang, line: LineId) => isDraft(lang) || !!RECORDINGS[lang]?.includes(line);

export class Speech {
  lang: Lang = 'en';
  #stop: (() => void) | null = null;
  #ear: AnalyserNode | null = null;
  #wave = new Float32Array(512);
  #files = new Map<string, Promise<AudioBuffer>>();

  /** how loud she is right now, 0 to 1 */
  loudness = (): number => {
    if (!this.#stop || !this.#ear) return 0;
    this.#ear.getFloatTimeDomainData(this.#wave);
    let sum = 0; for (const v of this.#wave) sum += v * v;
    return Math.min(1, Math.sqrt(sum / this.#wave.length) * 6);
  };
  stop() { this.#stop?.(); }

  /** Fetches lines she is likely to need next. */
  prepare(lines: LineId[]) { const c = audio(); if (c) for (const l of lines) if (isRecorded(this.lang, l)) void this.#load(c, l).catch(() => {}); }
  #load(c: AudioContext, line: LineId): Promise<AudioBuffer> {
    const key = url(this.lang, line);
    let file = this.#files.get(key);
    if (!file) {
      file = fetch(key).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.arrayBuffer(); }).then((b) => c.decodeAudioData(b));
      file.catch(() => this.#files.delete(key)); this.#files.set(key, file);
    }
    return file;
  }

  /** Resolves when she has finished, or as soon as she is stopped. */
  async say(line: LineId): Promise<void> {
    this.stop();
    const c = audio(), text = WORDS[this.lang].lines[line], reading = Math.max(1100, text.split(/\s+/).length * 290);
    let quiet = () => {}, timer = 0;
    const over = new Promise<void>((done) => {
      const end = () => { if (this.#stop !== end) return; this.#stop = null; clearTimeout(timer); quiet(); done(); };
      this.#stop = end; timer = window.setTimeout(end, reading);
      if (!c || c.state !== 'running') return;
      if (!this.#ear) { this.#ear = c.createAnalyser(); this.#ear.fftSize = 512; this.#ear.connect(c.destination); }
      if (!isRecorded(this.lang, line)) { quiet = mumble(c, this.#ear, text, reading / 1000); return; }
      clearTimeout(timer); timer = window.setTimeout(end, 12_000);
      this.#load(c, line).then((file) => {
        if (this.#stop !== end) return;
        const s = c.createBufferSource(); s.buffer = file; s.connect(this.#ear!); s.onended = end; s.start(); quiet = () => { s.onended = null; s.stop(); };
      }, () => { if (this.#stop === end) { clearTimeout(timer); timer = window.setTimeout(end, reading); quiet = mumble(c, this.#ear!, text, reading / 1000); } });
    });
    return over;
  }
}

/** One soft note for each syllable or so, rising for a question. */
function mumble(c: AudioContext, out: AudioNode, text: string, seconds: number): () => void {
  const all = text.match(/[aeiouy]+|[\u0900-\u0965][\u0900-\u094d]*/gi) ?? [], notes = Math.min(all.length, Math.floor(seconds / .13)), gap = Math.min(.15, (seconds * .85) / Math.max(1, notes)), asks = /\?\s*$/.test(text);
  const voice = c.createGain(), soft = c.createBiquadFilter(); voice.gain.value = .5; soft.type = 'lowpass'; soft.frequency.value = 1500; soft.connect(voice).connect(out);
  const playing = Array.from({ length: notes }, (_, i) => {
    const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + .03 + i * gap, code = all[i]!.charCodeAt(0), f = 215 + (code % 7) * 13 + (asks && i > notes - 4 ? (i - notes + 4) * 28 : 0);
    o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * (code % 2 ? 1.08 : .93), t + gap * .8);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.32, t + gap * .2); g.gain.linearRampToValueAtTime(0, t + gap * .85); o.connect(g).connect(soft); o.start(t); o.stop(t + gap); return o;
  });
  return () => { playing.forEach((o) => { try { o.stop(); } catch { /* already over */ } }); voice.disconnect(); };
}
