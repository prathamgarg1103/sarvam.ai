// cloth.js - Nani's saree. Copied from the author's Low Poly Nani engine.
import { Pix, shade, clamp, lerp } from './core.js';

export const SKINS = ['#c68d67', '#a9714b', '#d9a47e', '#8f5f40'];
const GOLD = '#ffcf4a';

/** saree skirt: pleats, small gold motifs, gold border at the hem */
export function pleats(c, b = GOLD) {
  const p = new Pix(64, 64, 'pleats'); p.fill(c);
  for (let x = 0; x < 64; x += 5) p.rect(x, 0, 1, 64, shade(c, -.3)).rect(x + 1, 0, 1, 64, shade(c, .14));
  for (let y = 5; y < 44; y += 10) for (let x = (y / 10 | 0) % 2 * 6 + 3; x < 64; x += 12) p.rect(x, y, 2, 2, b);
  p.rect(0, 48, 64, 12, b).rect(0, 50, 64, 1, shade(b, -.4)).rect(0, 57, 64, 1, shade(b, -.4)); for (let x = 0; x < 64; x += 5) p.rect(x + 1, 52, 3, 3, c);
  return p.tex();
}
/** blouse with the saree crossing from her right hip to her left shoulder */
export function drape(c, b = GOLD, bl = '#1f7a66', sk = SKINS[2]) {
  const p = new Pix(64, 64, 'drape'); p.fill(bl).speck(150, [shade(bl, -.12), shade(bl, .1)]);
  for (let y = 0; y < 9; y++) p.rect(32 - (10 - y), y, (10 - y) * 2, 1, sk);
  for (let y = 0; y < 64; y++) { const e = Math.round(lerp(40, -5, clamp(y / 44))), x0 = Math.max(0, e); p.rect(x0, y, 64 - x0, 1, c); for (let i = 9; i < 70; i += 9) if (e + i >= 0 && e + i < 64) p.px(e + i, y, shade(c, -.3)).px(e + i + 1, y, shade(c, .13)); if (e > -4) p.rect(x0, y, e + 4 - x0, 1, b); }
  return p.tex();
}
