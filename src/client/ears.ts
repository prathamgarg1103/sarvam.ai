// Records one sentence. The mic is let go after every clip, so its light goes out and nothing is heard in between.
import { audio } from './sounds.ts';

type Env = { open(): Promise<MediaStream>; Recorder: typeof MediaRecorder; meter(s: MediaStream): () => number; now(): number };
const SHORT = 400, QUIET = 0.02; // milliseconds, and loudness from 0 to 1
const KINDS = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/webm'];

/** how loud the room is, from 0 to 1 */
function meter(stream: MediaStream): () => number {
  const c = audio();
  if (!c) return () => 1;
  const ear = c.createAnalyser(), wave = new Float32Array(1024);
  ear.fftSize = 1024; c.createMediaStreamSource(stream).connect(ear);
  return () => { ear.getFloatTimeDomainData(wave); let sum = 0; for (const v of wave) sum += v * v; return Math.min(1, Math.sqrt(sum / wave.length) * 6); };
}
const phone = (): Env => ({
  open: () => navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, channelCount: 1 } }),
  Recorder: globalThis.MediaRecorder, meter, now: () => performance.now(),
});

export class Ears {
  #env; #turn = 0; #stream: MediaStream | null = null; #recorder: MediaRecorder | null = null;
  #parts: Blob[] = []; #level = () => 0; #loudest = 0; #since = 0;
  constructor(env: Env = phone()) { this.#env = env; }

  /** False when there is no mic to use, or it was cancelled before it arrived. */
  async start(): Promise<boolean> {
    const turn = ++this.#turn;
    try {
      const stream = await this.#env.open();
      if (turn !== this.#turn) { stream.getTracks().forEach((t) => t.stop()); return false; }
      this.#stream = stream; this.#parts = []; this.#loudest = 0; this.#level = this.#env.meter(stream);
      const mimeType = KINDS.find((k) => this.#env.Recorder.isTypeSupported(k)), r = new this.#env.Recorder(stream, { ...(mimeType && { mimeType }), audioBitsPerSecond: 32_000 });
      r.ondataavailable = (e) => { if (e.data.size) this.#parts.push(e.data); };
      r.start(); this.#recorder = r; this.#since = this.#env.now();
      return true;
    } catch { if (turn === this.#turn) this.#close(); return false; }
  }
  /** Ask often while recording: it moves the ring, and it is how silence is noticed. */
  loudness = (): number => { const now = this.#recorder ? this.#level() : 0; this.#loudest = Math.max(this.#loudest, now); return now; };

  /** The clip, or nothing when it was too short or silent. */
  async stop(): Promise<Blob | null> {
    const r = this.#recorder, long = this.#env.now() - this.#since >= SHORT;
    if (!r) { this.cancel(); return null; }
    if (r.state !== 'inactive') await new Promise<void>((done) => { r.onstop = () => done(); r.stop(); });
    const clip = new Blob(this.#parts, { type: r.mimeType || 'audio/webm' }), heard = this.#loudest >= QUIET;
    this.#close();
    return long && heard && clip.size ? clip : null;
  }
  cancel() { this.#turn++; if (this.#recorder?.state === 'recording') this.#recorder.stop(); this.#close(); }
  #close() { this.#stream?.getTracks().forEach((t) => t.stop()); this.#stream = null; this.#recorder = null; this.#parts = []; }
}
