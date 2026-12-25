import type { Metadata } from 'next';
import Link from 'next/link';
import './grown-ups/page.css';

export const metadata: Metadata = { title: 'Page not found | nani.py' };

export default function NotFound() {
  return (
    <main className="leaf">
      <h1>This page is not here</h1>
      <p>Nani looked in every jar. There is nothing at this address.</p>
      <p lang="hi">नानी ने हर डिब्बा देख लिया। इस पते पर कुछ नहीं है।</p>
      <Link className="back" href="/">Go to the game</Link>
    </main>
  );
}
