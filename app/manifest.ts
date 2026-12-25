import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'nani.py: teach Nani to make chai',
    short_name: 'nani.py',
    description: 'Tell Nani how to make chai. She does exactly what you say, and every step becomes a line of Python.',
    start_url: '/',
    display: 'standalone',
    background_color: '#b4d6d1',
    theme_color: '#b4d6d1',
    icons: [{ src: '/icon.png', sizes: 'any', type: 'image/png' }],
  };
}
