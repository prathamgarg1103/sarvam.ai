import { Baloo_2, Geist_Mono } from 'next/font/google';

// Baloo 2 has a sister face for every script the game speaks. Next keeps the font files on our own server.
const baloo = Baloo_2({ subsets: ['latin', 'devanagari'], variable: '--font-baloo' });
const mono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono' });

/** goes on <html> */
export const fonts = `${baloo.variable} ${mono.variable}`;
