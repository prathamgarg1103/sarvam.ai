// How many turns a day, so that the credits last.
// Kept in memory: a host may run several copies of the server, and each counts for itself, so the real total can be higher.
import { createHash, randomUUID } from 'node:crypto';

export type Limits = { /** counts one turn, or says no */ take(visitor: string, address: string, now: number): boolean };
const VISITOR = 60;
/** one school or home network: enough for a whole class */
const ADDRESS = 1200;
const DAY = 86_400_000, INDIA = 19_800_000;

export function dailyLimits(site = 3000): Limits {
  let day = -1, total = 0, salt = '', counts = new Map<string, number>();
  return {
    take(visitor, address, now) {
      const today = Math.floor((now + INDIA) / DAY);
      if (today !== day) { day = today; total = 0; salt = randomUUID(); counts = new Map(); }
      // the address itself is never kept, only a scrambled form that means nothing tomorrow
      const v = `v ${visitor}`, a = createHash('sha256').update(salt + address).digest('hex'), used = (k: string) => counts.get(k) ?? 0;
      if (total >= site || used(v) >= VISITOR || used(a) >= ADDRESS) return false;
      total++; counts.set(v, used(v) + 1); counts.set(a, used(a) + 1);
      return true;
    },
  };
}
