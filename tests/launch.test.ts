// What strangers meet around the game: the security headers, the robots and manifest files, the parent page and the README.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import manifest from '../app/manifest.ts';
import robots from '../app/robots.ts';

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

async function headers(mode: 'production' | 'development') {
  Object.assign(process.env, { NODE_ENV: mode });
  const { default: config } = (await import(`../next.config.ts?${mode}`)) as typeof import('../next.config.ts');
  const [all] = await config.headers!();
  assert.equal(all!.source, '/(.*)');
  const found = Object.fromEntries(all!.headers.map((h) => [h.key, h.value]));
  const policy = Object.fromEntries(found['Content-Security-Policy']!.split('; ').map((part) => { const [name, ...rest] = part.split(' '); return [name!, rest.join(' ')]; }));
  return { found, policy };
}

test('only our own site may be loaded, framed or given the mic', async () => {
  const { found, policy } = await headers('production');
  assert.equal(policy['default-src'], "'self'");
  assert.equal(policy['connect-src'], "'self'");
  assert.equal(policy['frame-ancestors'], "'none'");
  assert.equal(policy['object-src'], "'none'");
  assert.doesNotMatch(found['Content-Security-Policy']!, /unsafe-eval|https?:|\*/);
  assert.match(found['Permissions-Policy']!, /microphone=\(self\)/);
  assert.equal(found['X-Frame-Options'], 'DENY');
  assert.equal(found['X-Content-Type-Options'], 'nosniff');
  assert.equal(found['Referrer-Policy'], 'same-origin');
});

test('the policy leaves room for what the game really uses', async () => {
  const { policy } = await headers('production');
  assert.match(policy['img-src']!, /data:/); // the paper grain and the accident photos
  assert.match(policy['media-src']!, /blob:/); // recorded and freshly made voice
  assert.match(policy['script-src']!, /'unsafe-inline'/); // Next's own start-up scripts on a prebuilt page
  assert.match((await headers('development')).policy['script-src']!, /'unsafe-eval'/); // React's development build
});

test('search engines may read the game, and not the checking page or the server', () => {
  assert.deepEqual(robots().rules, { userAgent: '*', allow: '/', disallow: ['/api/', '/stage-check'] });
});

test('the game can be put on a phone home screen', () => {
  const m = manifest();
  assert.equal(m.start_url, '/');
  assert.equal(m.display, 'standalone');
  assert.equal(m.icons?.[0]?.src, '/icon.png');
});

test('parents are told where the voice goes, and whom to call', () => {
  const page = read('app/grown-ups/page.tsx');
  for (const must of ['Sarvam AI', 'does not save the voice or the words', 'grown-up', 'tel:1098', 'tel:112']) assert.ok(page.includes(must), must);
  // the only promise about time is the one Sarvam publishes for pages: docs.sarvam.ai/doc-ai/resources/data-retention
  assert.deepEqual(page.match(/[^.]*(?:delet|retention|\bdays?\b)[^.]*\./gi)?.map((s) => s.trim()), ['It keeps photos for up to 45 days, and we cannot remove them sooner.']);
});

test('every file the README links to is there', () => {
  const links = [...read('README.md').matchAll(/\]\((?!https?:)([^)#]+)/g)].map((m) => m[1]!);
  assert.ok(links.length > 3);
  for (const link of links) assert.ok(existsSync(new URL(`../${link}`, import.meta.url)), link);
});
