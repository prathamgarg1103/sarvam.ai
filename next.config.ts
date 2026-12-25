import type { NextConfig } from 'next';

// Everything the game uses comes from our own server; the phone never calls Sarvam itself.
// 'unsafe-inline' is for Next's start-up scripts: the pages are built ahead, so there is no per-visit nonce.
const dev = process.env.NODE_ENV === 'development';
const policy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "media-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self'",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ');

const headers = [
  { key: 'Content-Security-Policy', value: policy },
  { key: 'Permissions-Policy', value: 'microphone=(self), camera=(), geolocation=()' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'same-origin' },
];

const config: NextConfig = {
  poweredByHeader: false, reactStrictMode: true, devIndicators: false, agentRules: false, experimental: { agentUpgrade: false },
  headers: async () => [{ source: '/(.*)', headers }],
};
export default config;
