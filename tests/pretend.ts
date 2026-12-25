import type { GameEvent, Kitchen, Tasting } from '../src/game/types.ts';
import type { Lang } from '../src/words/index.ts';
import type { PlayOptions } from '../src/stage/stage.d.ts';

/** A pretend kitchen and voice that write down what they were asked to do. Like the real kitchen, a new act cuts the old one short. */
export function pretend() {
  const log: string[] = [];
  let job: { done(): void; photo(): void } | null = null;
  const stop = () => { const j = job; job = null; j?.done(); };
  const begin = (what: string, o: PlayOptions = {}) => {
    stop(); log.push(`${(o.speed ?? 1) > 1 ? 'quick ' : ''}${what}`); o.onTalk?.();
    return new Promise<void>((done) => { job = { done, photo: () => o.onPhoto?.(`photo${log.length}`) }; });
  };
  const stage = {
    show: (k: Kitchen) => { stop(); log.push(`show ${k.pan}`); },
    play: (e: GameEvent, o?: PlayOptions) => begin(e.act, o),
    serve: (t: Tasting, _: Kitchen, o?: PlayOptions) => begin(`serve ${t.line}`, o),
    mood: (m: string) => { log.push(`mood ${m}`); },
  };
  const voice = { lang: 'en' as Lang, prepare: () => {}, say: async (l: string) => { log.push(`"${l}"`); }, stop: () => { log.push('hush'); } };
  const settle = async () => { for (let i = 0; i < 20; i++) await null; };
  /** let the current act finish, or a few of them */
  const next = async (times = 1) => { for (await settle(); times--; await settle()) { job?.photo(); stop(); } };
  return { log, stage, voice, next };
}
export const only = (log: string[], what: RegExp) => log.filter((l) => what.test(l));
