// The game as one child plays it, without the screen: what they do goes in, what to show comes out.
import { whatToPlay } from '../game/program.ts';
import type { Edit, NewStep } from '../game/program.ts';
import { isRight, PUZZLES } from '../game/puzzles.ts';
import type { PuzzleId } from '../game/puzzles.ts';
import { change, given, newGame, serve, startOver, undo } from '../game/session.ts';
import type { Game } from '../game/session.ts';
import type { OopsId } from '../game/types.ts';
import { run } from '../game/world.ts';
import type { Lang } from '../words/index.ts';
import type { LineId } from '../words/lines.ts';
import { Director } from './director.ts';
import type { Kitchens, Voice } from './director.ts';
import { save } from './saved.ts';
import type { Album, Saved } from './saved.ts';

export type View = {
  lang: Lang;
  started: boolean;
  game: Game;
  /** what Nani said last */
  line: LineId | null;
  /** the step she is doing or, after a tasting, the one that caused the result */
  at: string | null;
  /** the card that is open for fixing */
  open: string | null;
  sheet: 'album' | 'won' | 'puzzles' | null;
  /** the broken recipe being fixed, or null in her own kitchen */
  puzzle: PuzzleId | 'friend' | null;
  solved: PuzzleId[];
  album: Album;
  best: number;
};
type Talker = Voice & { lang: Lang; prepare(lines: LineId[]): void };

/** what she says most, fetched ahead so that she answers at once on a slow phone */
const SOON: LineId[] = ['hello', 'goal', 'pan_on_stove', 'poured', 'added', 'gas_on', 'gas_off', 'boiled', 'cup_on_table', 'in_cup', 'fixed', 'oops_no_pan', 'oops_no_amount', 'oops_on_head', 'oops_cold_wait', 'say_again', 'dont_know'];

/** Stands in while the kitchen loads, and for good on a phone that cannot draw it. The words still work. */
const WORDS_ONLY: Kitchens = {
  show() {}, mood() {},
  async play(_, o) { o?.onTalk?.(); o?.onPhoto?.(''); },
  async serve(_, __, o) { o?.onTalk?.(); o?.onPhoto?.(''); },
};

export class Play {
  #view: View = { lang: 'en', started: false, game: newGame(), line: null, at: null, open: null, sheet: null, album: {}, best: 0, puzzle: null, solved: [] };
  #watching = new Set<() => void>();
  #kitchen = WORDS_ONLY;
  #ready: Promise<void>; #arrive!: () => void;
  #director; #voice; #keep;
  /** the recipe as it was handed over, to start over from */
  #broken: NewStep[] = [];
  constructor(voice: Talker, keep: (s: Partial<Saved>) => void = save) {
    this.#voice = voice; this.#keep = keep; this.#ready = new Promise((r) => { this.#arrive = r; });
    this.#director = new Director(
      { show: (k) => this.#kitchen.show(k), mood: (m, f) => this.#kitchen.mood(m, f), play: (e, o) => this.#kitchen.play(e, o), serve: (t, k, o) => this.#kitchen.serve(t, k, o) },
      voice,
      { line: (line) => this.#set({ line }), step: (at) => this.#set({ at }), photo: (o, jpeg) => this.#found([o], jpeg) },
    );
  }

  look = (): View => this.#view;
  watch = (f: () => void) => { this.#watching.add(f); return () => { this.#watching.delete(f); }; };
  #set(change: Partial<View>) { this.#view = { ...this.#view, ...change }; this.#watching.forEach((f) => f()); }

  remember({ lang, album, stars, solved }: Saved) { this.#set({ ...(lang && { lang }), album, best: stars, solved }); }
  /** The kitchen is ready, or never will be: enter() with nothing. */
  enter(kitchen: Kitchens = WORDS_ONLY) { this.#kitchen = kitchen; kitchen.show(run(this.#view.game.steps).kitchen); this.#arrive(); }

  async start(lang: Lang) {
    this.#voice.lang = lang; this.#set({ lang, started: true }); this.#keep({ lang }); this.#voice.prepare(SOON);
    await this.#ready;
    if (this.#view.puzzle) this.#hand(); else await this.#director.say('hello', 'goal');
  }
  speak(lang: Lang) {
    if (lang === this.#view.lang) return;
    this.#voice.lang = lang; this.#set({ lang }); this.#keep({ lang }); this.#voice.prepare(SOON);
    if (this.#view.line) void this.#director.say(this.#view.line);
  }

  /** She stops talking and turns to the child: listening, then thinking. */
  attend(mood: 'listen' | 'think' | 'idle') { this.#director.hush(); this.#kitchen.mood(mood); }
  say(line: LineId) { void this.#director.say(line); }
  /** Before the game starts: a friend's link was opened. */
  friend(steps: NewStep[]) { this.#broken = steps; this.#set({ puzzle: 'friend', game: given(steps) }); if (this.#view.started) this.#hand(); }
  open(id: PuzzleId) { this.#broken = PUZZLES.find((p) => p.id === id)!.steps; this.#set({ puzzle: id }); this.#hand(); }
  /** back to her own kitchen */
  leave() { this.#set({ puzzle: null }); this.startOver(); }
  /** She takes the broken recipe, quickly does what it says, and leaves the rest to the child. */
  #hand() {
    const game = given(this.#broken), { events } = whatToPlay([], game.steps);
    this.#set({ game, line: null, at: null, open: null, sheet: null });
    void this.#director.act({ reset: true, events, from: events.length }, this.#view.puzzle === 'friend' ? 'friend_broke' : 'fix_me');
  }

  touch(id: string) { this.#set({ open: this.#view.open === id ? null : id }); }
  show(sheet: View['sheet']) { this.#set({ sheet }); }

  edit(e: Edit) { this.#go(change(this.#view.game, e), e.kind === 'add' ? undefined : 'fixed'); }
  undo() { this.#go(undo(this.#view.game)); }
  startOver() { if (this.#view.puzzle) this.#hand(); else this.#go(startOver(this.#view.game), 'start_over'); }
  #go(game: Game, first?: LineId) {
    const old = this.#view.game;
    this.#set({ open: null, sheet: null });
    if (game === old) return;
    this.#set({ game, line: null });
    void this.#director.act(whatToPlay(old.steps, game.steps), first).then(() => this.#found(game.seen));
  }

  async serve() {
    const { game, says } = serve(this.#view.game), t = game.tasted!;
    this.#set({ game, open: null, sheet: null });
    const finished = await this.#director.serve(t, run(game.steps).kitchen, says);
    this.#found(game.seen);
    const { puzzle, solved } = this.#view;
    if (puzzle && puzzle !== 'friend' && !solved.includes(puzzle) && isRight(game.steps)) { this.#set({ solved: [...solved, puzzle] }); this.#keep({ solved: [...solved, puzzle] }); }
    if (!puzzle && game.stars > this.#view.best) { this.#set({ best: game.stars }); this.#keep({ stars: game.stars }); }
    if (finished && t.works) this.#set({ sheet: 'won' });
  }

  /** New accidents go into the album. The first photo of each one stays. */
  #found(which: OopsId[], jpeg = '') {
    const { album } = this.#view, fresh = which.filter((o) => !(o in album) || (jpeg && !album[o]));
    if (!fresh.length) return;
    const more = { ...album, ...Object.fromEntries(fresh.map((o) => [o, jpeg])) };
    this.#set({ album: more }); this.#keep({ album: more });
  }
}
