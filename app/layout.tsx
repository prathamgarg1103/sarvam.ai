import type { Metadata, Viewport } from 'next';
import '../src/ui/app.css';
import { fonts } from './fonts.ts';

export const metadata: Metadata = {
  title: 'nani.py: teach Nani to make chai',
  description: 'A voice game in Hindi and English. Tell Nani how to make chai, and she does exactly what you say. Every step becomes a line of Python.',
};
export const viewport: Viewport = { themeColor: '#b4d6d1', viewportFit: 'cover', interactiveWidget: 'resizes-content' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en" data-astryx-theme="nani" className={fonts}><body>{children}</body></html>;
}
