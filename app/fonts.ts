import { Baloo_2, Baloo_Bhai_2, Baloo_Bhaina_2, Baloo_Chettan_2, Baloo_Da_2, Baloo_Paaji_2, Baloo_Tamma_2, Baloo_Tammudu_2, Baloo_Thambi_2, Geist_Mono } from 'next/font/google';

// Baloo 2 has a sister face for every script the game speaks. Next keeps the font files on our own server.
const baloo = Baloo_2({ subsets: ['latin', 'devanagari'], variable: '--font-baloo' });
const mono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono' });
// The browser downloads one of these only when its letters are on the page.
const bengali = Baloo_Da_2({ subsets: ['bengali'], variable: '--font-bn', preload: false });
const telugu = Baloo_Tammudu_2({ subsets: ['telugu'], variable: '--font-te', preload: false });
const tamil = Baloo_Thambi_2({ subsets: ['tamil'], variable: '--font-ta', preload: false });
const gujarati = Baloo_Bhai_2({ subsets: ['gujarati'], variable: '--font-gu', preload: false });
const kannada = Baloo_Tamma_2({ subsets: ['kannada'], variable: '--font-kn', preload: false });
const malayalam = Baloo_Chettan_2({ subsets: ['malayalam'], variable: '--font-ml', preload: false });
const punjabi = Baloo_Paaji_2({ subsets: ['gurmukhi'], variable: '--font-pa', preload: false });
const odia = Baloo_Bhaina_2({ subsets: ['oriya'], variable: '--font-od', preload: false });

/** goes on <html> */
export const fonts = [baloo, mono, bengali, telugu, tamil, gujarati, kannada, malayalam, punjabi, odia].map((f) => f.variable).join(' ');
