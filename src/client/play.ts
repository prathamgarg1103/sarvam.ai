// The game as one child plays it, without the screen: what they do goes in, what to show comes out.
import { whatToPlay } from '../game/program.ts';
import type { Edit, NewStep } from '../game/program.ts';
import { isRight, PUZZLES } from '../game/puzzles.ts';
import type { PuzzleId } from '../game/puzzles.ts';
import { change, given, newGame, serve, startOver, undo } from '../game/session.ts';
import type { Game } from '../game/session.ts';
import type { OopsId } from '../game/types.ts';
import { LEVELS } from '../levels/index.ts';
import type { LevelId } from '../levels/index.ts';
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
  sheet: 'album' | 'won' | 'puzzles' | 'family' | null;
  /** the broken recipe being fixed, or null in her own kitchen */
  puzzle: PuzzleId | 'friend' | 'family' | null;
  solved: PuzzleId[];
  album: Album;
  /** the most stars for each dish */
  best: Record<LevelId, number>;
  /** how far she has counted in a loop */
  count: number | null;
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
  #view: View = { lang: 'en', started: false, game: newGame(), line: null, at: null, open: null, sheet: null, album: {}, best: { chai: 0, cooker: 0, guests: 0 }, count: null, puzzle: null, solved: [] };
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
      { line: (line) => this.#set({ line }), step: (at) => this.#set({ at, count: null }), count: (count) => this.#set({ count }), photo: (o, jpeg) => this.#found([o], jpeg) },
    );
  }

  get #rules() { return LEVELS[this.#view.game.level]; }
  look = (): View => this.#view;
  watch = (f: () => void) => { this.#watching.add(f); return () => { this.#watching.delete(f); }; };
  #set(change: Partial<View>) { this.#view = { ...this.#view, ...change }; this.#watching.forEach((f) => f()); }

  remember({ lang, album, stars, solved }: Saved) { this.#set({ ...(lang && { lang }), album, best: stars, solved }); }
  /** The kitchen is ready, or never will be: enter() with nothing. */
  enter(kitchen: Kitchens = WORDS_ONLY) { this.#kitchen = kitchen; kitchen.show(this.#rules.run(this.#view.game.steps).kitchen); this.#arrive(); }

  async start(lang: Lang) {
    this.#voice.lang = lang; this.#set({ lang, started: true }); this.#keep({ lang }); this.#voice.prepare(SOON);
    await this.#ready;
    if (this.#view.puzzle) this.#hand(); else await this.#director.say('hello', this.#rules.goal);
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
  friend({ level, steps }: { level: LevelId; steps: NewStep[] }) { this.#broken = steps; this.#set({ puzzle: 'friend', game: given(steps, level) }); if (this.#view.started) this.#hand(); }
  open(id: PuzzleId) { const { steps, level } = PUZZLES.find((p) => p.id === id)!; this.#broken = steps; this.#set({ puzzle: id, game: newGame(level) }); this.#hand(); }
  /** an empty kitchen for this dish */
  cook(level: LevelId) {
    this.#set({ puzzle: null, game: newGame(level), at: null, open: null, sheet: null });
    void this.#director.act({ reset: true, events: [], from: 0, fresh: LEVELS[level].fresh() }, LEVELS[level].goal);
  }
  /** Somebody's own recipe. She does it live, so that every "a little" gets its accident. */
  family({ level, steps }: { level: LevelId; steps: NewStep[] }) { this.#broken = steps; this.#set({ puzzle: 'family', game: newGame(level) }); this.#hand(); }
  /** back to her own kitchen */
  leave() { this.#set({ puzzle: null }); this.startOver(); }
  /** She takes the broken recipe, quickly does what it says, and leaves the rest to the child. */
  #hand() {
    const game = given(this.#broken, this.#view.game.level), { events } = whatToPlay([], game.steps, this.#rules);
    this.#set({ game, line: null, at: null, open: null, sheet: null });
    const { puzzle } = this.#view, family = puzzle === 'family';
    void this.#director.act({ reset: true, events, from: family ? 0 : events.length, fresh: this.#rules.fresh() }, family ? 'family_recipe' : puzzle === 'friend' ? 'friend_broke' : 'fix_me').then(() => { if (family) this.#found(game.seen); });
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
    void this.#director.act({ ...whatToPlay(old.steps, game.steps, this.#rules), fresh: this.#rules.fresh() }, first).then(() => this.#found(game.seen));
  }

  async serve() {
    const { game, says } = serve(this.#view.game), t = game.tasted!;
    this.#set({ game, open: null, sheet: null });
    const finished = await this.#director.serve(t, this.#rules.run(game.steps).kitchen, says);
    this.#found(game.seen);
    const { puzzle, solved } = this.#view;
    if (puzzle && puzzle !== 'friend' && puzzle !== 'family' && !solved.includes(puzzle) && isRight(game.steps, game.level)) { this.#set({ solved: [...solved, puzzle] }); this.#keep({ solved: [...solved, puzzle] }); }
    if (!puzzle && game.stars > this.#view.best[game.level]) { const best = { ...this.#view.best, [game.level]: game.stars }; this.#set({ best }); this.#keep({ stars: best }); }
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
