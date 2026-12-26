// Makes Nani act and talk, one thing at a time. Anything new stops what she was doing at once.
import type { whatToPlay } from '../game/program.ts';
import type { GameEvent, Kitchen, OopsId, Tasting } from '../game/types.ts';
import { newKitchen } from '../game/world.ts';
import type { Face, Mood, PlayOptions } from '../stage/stage.d.ts';
import type { LineId } from '../words/lines.ts';

export type Kitchens = {
  show(k: Kitchen): void;
  play(e: GameEvent, o?: PlayOptions): Promise<void>;
  serve(t: Tasting, k: Kitchen, o?: PlayOptions): Promise<void>;
  mood(m: Mood, face?: Face | null): void;
};
export type Voice = { say(line: LineId): Promise<void>; stop(): void };
export type Tells = {
  /** she starts saying this */
  line(l: LineId): void;
  /** the step she is doing or, after a tasting, the one that caused the result */
  step(id: string | null): void;
  /** how far she has counted in a loop */
  count(n: number): void;
  photo(o: OopsId, jpeg: string): void;
};

const FACES: [RegExp, Face][] = [[/^oops|^taste_(asleep|boiled|burnt|cooker|whistle|no_whistle|child_chai)/, 'shock'], [/^taste_(good|sweet|strong|dal_good|mushy|no_salt|guests_good)|^boiled$|^lid_off$/, 'excited'], [/^taste_black|^hello|^goal/, 'happy'], [/^taste|^waited_cold|^nothing/, 'sad'], [/^refuse|^unsafe|^rude/, 'angry'], [/^hint|^ask|^which|^say_again|^didnt/, 'think'], [/^almost|^start_over|^fixed/, 'smug'], [/^danger/, 'wide']];
const faceFor = (l: LineId): Face => FACES.find(([r]) => r.test(l))?.[1] ?? 'normal';

/** Each of these resolves to true when she got to the end, and to false when something new came in first. */
export class Director {
  #turn = 0;
  /** how the kitchen will look once she has done everything she was told */
  #goal: Kitchen | null = null;
  #stage; #voice; #tell;
  constructor(stage: Kitchens, voice: Voice, tell: Tells) { this.#stage = stage; this.#voice = voice; this.#tell = tell; }

  /** Stops the old act and returns a way to ask: is this turn still the latest? */
  #begin(goal: Kitchen | null): () => boolean {
    const turn = ++this.#turn;
    this.#voice.stop();
    if (this.#goal) this.#stage.show(this.#goal);
    this.#goal = goal;
    return () => turn === this.#turn;
  }
  #end(): true { this.#goal = null; this.#stage.mood('idle'); return true; }
  #say(l: LineId): Promise<void> { this.#tell.line(l); return this.#voice.say(l); }

  /** Be quiet and stand where the recipe says. */
  hush() { this.#begin(null); this.#goal = null; this.#stage.mood('idle'); }

  async say(...lines: LineId[]): Promise<boolean> {
    const now = this.#begin(null);
    for (const l of lines) { this.#stage.mood('talk', faceFor(l)); await this.#say(l); if (!now()) return false; }
    return this.#end();
  }

  async act({ reset, events, from, fresh = newKitchen() }: ReturnType<typeof whatToPlay> & { fresh?: Kitchen }, first?: LineId): Promise<boolean> {
    const now = this.#begin(events.at(-1)?.after ?? (reset ? fresh : null));
    this.#tell.step(null);
    if (reset) this.#stage.show(fresh);
    if (first) { this.#stage.mood('talk', faceFor(first)); await this.#say(first); if (!now()) return false; }
    for (const [i, e] of events.entries()) {
      this.#tell.step(e.stepId);
      if (reset && i < from) { await this.#stage.play(e, { speed: 5 }); if (!now()) return false; continue; }
      let talk: Promise<void> | undefined;
      await this.#stage.play(e, { onTalk: () => { if (now()) talk = this.#say(e.line); }, onCount: (n) => { if (now()) this.#tell.count(n); }, onPhoto: (jpeg) => { if (e.oops) this.#tell.photo(e.oops, jpeg); } });
      if (!now()) return false;
      this.#stage.mood('talk', faceFor(e.line)); await talk;
      if (!now()) return false;
    }
    this.#tell.step(null);
    return this.#end();
  }

  async serve(t: Tasting, kitchen: Kitchen, says: LineId[]): Promise<boolean> {
    const now = this.#begin(kitchen);
    this.#tell.step(null);
    let talk: Promise<void> | undefined;
    await this.#stage.serve(t, kitchen, { onTalk: () => { if (!now()) return; if (t.causeStepId) this.#tell.step(t.causeStepId); talk = this.#say(t.line); }, onPhoto: (jpeg) => { if (t.oops) this.#tell.photo(t.oops, jpeg); } });
    if (!now()) return false;
    this.#stage.mood('talk', faceFor(t.line)); await talk;
    for (const l of says.slice(1)) { if (!now()) return false; this.#stage.mood('talk', faceFor(l)); await this.#say(l); }
    return now() && this.#end();
  }
}
