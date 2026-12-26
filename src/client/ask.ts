// Sends one sentence, typed or spoken, to our server and reads the answer line by line.
import type { Step } from '../game/types.ts';
import type { LevelId } from '../levels/index.ts';
import type { TurnLine } from '../talk.ts';
import type { Lang } from '../words/index.ts';

/** Is there a Sarvam key on the server? */
export const canListen = (send: typeof fetch = fetch): Promise<boolean> => send('/api/turn').then((r) => r.status === 204, () => false);

/** What was heard, then one reply. Whatever goes wrong becomes something Nani can say. */
export async function* askNani({ level = 'chai', lang, steps, said }: { level?: LevelId; lang: Lang; steps: Step[]; said: string | Blob }, send: typeof fetch = fetch): AsyncGenerator<TurnLine> {
  const form = new FormData();
  for (const [k, v] of Object.entries({ level, lang, steps: JSON.stringify(steps) })) form.set(k, v);
  if (typeof said === 'string') form.set('text', said); else form.set('audio', said, 'clip');
  let replied = false;
  try {
    const r = await send('/api/turn', { method: 'POST', body: form, signal: AbortSignal.timeout(45_000) });
    if (!r.ok || !r.body) { yield { say: 'say_again' }; return; }
    const reader = r.body.getReader(), letters = new TextDecoder();
    let rest = '';
    for (let part = await reader.read(); !part.done; part = await reader.read()) {
      const lines = (rest + letters.decode(part.value, { stream: true })).split('\n');
      rest = lines.pop()!;
      for (const l of lines) if (l) { const line = JSON.parse(l) as TurnLine; replied ||= !('heard' in line); yield line; }
    }
  } catch { /* the line below covers it */ }
  if (!replied) yield { say: 'no_net' };
}
