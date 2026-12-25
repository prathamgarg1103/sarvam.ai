import type { Metadata, Viewport } from 'next';
import '../src/ui/app.css';
import { fonts } from './fonts.ts';

const title = 'nani.py: teach Nani to make chai';
const description = 'A voice game in Hindi and English. Tell Nani how to make chai, and she does exactly what you say. Every step becomes a line of Python.';
// The icon and the link-preview picture are app/icon.png and app/opengraph-image.png; Next adds their tags itself.
export const metadata: Metadata = {
  title,
  description,
  applicationName: 'nani.py',
  openGraph: { type: 'website', siteName: 'nani.py', title, description, locale: 'en_IN', alternateLocale: 'hi_IN' },
  twitter: { card: 'summary_large_image', title, description },
};
export const viewport: Viewport = { themeColor: '#b4d6d1', viewportFit: 'cover', interactiveWidget: 'resizes-content' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en" data-astryx-theme="nani" className={fonts}><body>{children}</body></html>;
}
