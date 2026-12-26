// What stays on this phone: the language, the accident photos and the best score. Never a voice or anything that was said.
import type { OopsId } from '../game/types.ts';
import type { LevelId } from '../levels/index.ts';
import { isPuzzle } from '../game/puzzles.ts';
import type { PuzzleId } from '../game/puzzles.ts';
import { isLang } from '../words/index.ts';
import type { Lang } from '../words/index.ts';

/** a small photo of each accident found, or '' when it was cut short before the photo */
export type Album = Partial<Record<OopsId, string>>;
export type Saved = { lang: Lang | null; album: Album; stars: Record<LevelId, number>; mic: boolean; /** a grown-up said yes to photos of a recipe */ photo: boolean; /** the puzzles put right */ solved: PuzzleId[] };
const KEY = 'nani';

/** The first version kept one number, for chai. */
function count(stars: unknown, level: LevelId): number {
  const n = typeof stars === 'object' && stars !== null ? (stars as Record<string, unknown>)[level] : level === 'chai' ? stars : 0;
  return n === 1 || n === 2 || n === 3 ? n : 0;
}
export function load(): Saved {
  const empty: Saved = { lang: null, album: {}, stars: { chai: 0, cooker: 0, guests: 0 }, mic: false, photo: false, solved: [] };
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Record<string, unknown>;
    const album = Object.fromEntries(Object.entries((s.album ?? {}) as object).filter(([, v]) => v === '' || (typeof v === 'string' && v.startsWith('data:image/jpeg')))) as Album;
    return { lang: isLang(s.lang) ? s.lang : null, album, stars: { chai: count(s.stars, 'chai'), cooker: count(s.stars, 'cooker'), guests: count(s.stars, 'guests') }, mic: s.mic === true, photo: s.photo === true, solved: Array.isArray(s.solved) ? s.solved.filter(isPuzzle) : [] };
  } catch { return empty; }
}
/** Saving can fail in a private window. The game goes on without it. */
export function save(change: Partial<Saved>) { try { localStorage.setItem(KEY, JSON.stringify({ ...load(), ...change })); } catch { /* fine */ } }
