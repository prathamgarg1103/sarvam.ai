// What stays on this phone: the language, the accident photos and the best score. Never a voice or anything that was said.
import type { OopsId } from '../game/types.ts';
import { isPuzzle } from '../game/puzzles.ts';
import type { PuzzleId } from '../game/puzzles.ts';
import { isLang } from '../words/index.ts';
import type { Lang } from '../words/index.ts';

/** a small photo of each accident found, or '' when it was cut short before the photo */
export type Album = Partial<Record<OopsId, string>>;
export type Saved = { lang: Lang | null; album: Album; stars: number; mic: boolean; /** the puzzles put right */ solved: PuzzleId[] };
const KEY = 'nani';

export function load(): Saved {
  const empty: Saved = { lang: null, album: {}, stars: 0, mic: false, solved: [] };
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Record<string, unknown>;
    const album = Object.fromEntries(Object.entries((s.album ?? {}) as object).filter(([, v]) => v === '' || (typeof v === 'string' && v.startsWith('data:image/jpeg')))) as Album;
    return { lang: isLang(s.lang) ? s.lang : null, album, stars: [1, 2, 3].includes(s.stars as number) ? (s.stars as number) : 0, mic: s.mic === true, solved: Array.isArray(s.solved) ? s.solved.filter(isPuzzle) : [] };
  } catch { return empty; }
}
/** Saving can fail in a private window. The game goes on without it. */
export function save(change: Partial<Saved>) { try { localStorage.setItem(KEY, JSON.stringify({ ...load(), ...change })); } catch { /* fine */ } }
