import type { Metadata, Viewport } from 'next';
import { Baloo_2, Geist_Mono } from 'next/font/google';
import '../src/ui/app.css';

// Baloo 2 has a sister face for every script the game speaks. Next keeps both fonts on our own server.
const baloo = Baloo_2({ subsets: ['latin', 'devanagari'], variable: '--font-baloo' });
const mono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono' });

export const metadata: Metadata = {
  title: 'nani.py: teach Nani to make chai',
  description: 'A voice game in Hindi and English. Tell Nani how to make chai, and she does exactly what you say. Every step becomes a line of Python.',
};
export const viewport: Viewport = { themeColor: '#b4d6d1', viewportFit: 'cover', interactiveWidget: 'resizes-content' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en" data-astryx-theme="nani" className={`${baloo.variable} ${mono.variable}`}><body>{children}</body></html>;
}
