// The only file that talks to Sarvam. Trouble comes out under a plain name, never with the key or the child's words in it.
export type Trouble = 'no_key' | 'spent' | 'busy' | 'slow' | 'refused';
export class SarvamTrouble extends Error {
  why: Trouble;
  constructor(why: Trouble, detail = '') { super(`${why} ${detail}`.trim()); this.name = 'SarvamTrouble'; this.why = why; }
}
export type Ask = { type: 'noul' | 'choice'; instructions: string; criteria?: Record<string, string> };
export type Answers = Record<string, { noul?: number; choice?: string; probabilities?: Record<string, number> }>;
export interface Sarvam {
  /** Saaras: a clip becomes words */
  hear(clip: Blob, code: string, terms: string[]): Promise<string>;
  /** 105B: its JSON already parsed, or undefined when it was not JSON */
  write(system: string, user: string, name: string, schema: object): Promise<unknown>;
  /** Prism: yes or no, and pick one, with probabilities */
  decide(state: unknown, questions: Record<string, Ask>): Promise<Answers>;
  /** Bulbul: one line out loud, as mp3 */
  speak(text: string, code: string, voice: { speaker: string; pace: number }): Promise<Uint8Array<ArrayBuffer>>;
}

const MS = { hear: 12_000, write: 10_000, decide: 4_000, speak: 15_000, pause: 400 };

export function connect(key: string | undefined, send: typeof fetch = fetch): Sarvam {
  const secret = key?.trim();
  async function post(path: string, ms: number, body: FormData | object): Promise<unknown> {
    if (!secret) throw new SarvamTrouble('no_key');
    const form = body instanceof FormData, signal = AbortSignal.timeout(ms); // one limit for both tries
    for (let tries = 1; ; tries++) {
      let status = 0, answer: unknown;
      try {
        const r = await send(`https://api.sarvam.ai${path}`, { method: 'POST', signal, headers: { 'api-subscription-key': secret, ...(!form && { 'content-type': 'application/json' }) }, body: form ? body : JSON.stringify(body) });
        status = r.status;
        answer = await r.json().catch((e: unknown) => { if (signal.aborted) throw e; });
        if (r.ok) return answer;
      } catch (e) {
        // the original error is left out on purpose: it can quote the key
        throw new SarvamTrouble(signal.aborted || (e as Error)?.name === 'TimeoutError' ? 'slow' : 'busy');
      }
      const said = (answer as { error?: { code?: unknown } } | undefined)?.error?.code, code = typeof said === 'string' && /^\w{1,50}$/.test(said) ? said : '', detail = `${status} ${code}`;
      if (status === 402 || code === 'seat_budget_exhausted_error') throw new SarvamTrouble('spent', detail);
      const again = [429, 502, 503].includes(status);
      if (!again || tries === 2) throw new SarvamTrouble(again || status >= 500 ? 'busy' : 'refused', detail);
      await new Promise((done) => setTimeout(done, MS.pause));
    }
  }
  return {
    async hear(clip, code, terms) {
      const type = clip.type.split(';')[0]!, form = new FormData();
      form.set('file', new Blob([clip], { type }), `clip.${type.split('/')[1] || 'webm'}`);
      for (const [k, v] of Object.entries({ model: 'saaras:v4', mode: 'transcribe', language_code: code, keyterms: JSON.stringify(terms.slice(0, 50)) })) form.set(k, v);
      const r = (await post('/speech-to-text', MS.hear, form)) as { transcript?: unknown } | undefined;
      return typeof r?.transcript === 'string' ? r.transcript : '';
    },
    async write(system, user, name, schema) {
      const r = (await post('/v2/chat/completions', MS.write, {
        model: 'sarvam-105b-conversations', temperature: 0.1, max_tokens: 1200,
        messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
        response_format: { type: 'json_schema', json_schema: { name, strict: true, schema } },
      })) as { choices?: { message?: { content?: string } }[] } | undefined;
      try { return JSON.parse(r?.choices?.[0]?.message?.content ?? ''); } catch { return undefined; }
    },
    async decide(state, questions) {
      const r = (await post('/v2/systemone', MS.decide, { model: 'sarvam-prism', state, questions })) as { answers?: Answers } | undefined;
      return r?.answers ?? {};
    },
    async speak(text, code, { speaker, pace }) {
      const r = (await post('/text-to-speech', MS.speak, { text, language_code: code, model: 'bulbul:v4-flash', speaker, pace, temperature: 0.5, output_audio_codec: 'mp3', speech_sample_rate: 24000 })) as { audios?: string[] } | undefined;
      const sound = Uint8Array.from(Buffer.from((r?.audios ?? []).join(''), 'base64'));
      if (sound.length < 1000) throw new SarvamTrouble('busy', 'empty sound');
      return sound;
    },
  };
}
