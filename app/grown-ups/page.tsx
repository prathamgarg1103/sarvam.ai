import type { Metadata } from 'next';
import Link from 'next/link';
import './page.css';

export const metadata: Metadata = {
  title: 'For grown-ups | nani.py',
  description: 'What a child practises with nani.py, what the microphone does, and whom to call for help.',
};

/** One short page for parents. */
export default function GrownUps() {
  return (
    <main className="leaf">
      <h1>For grown-ups</h1>
      <p>In nani.py a child tells Nani how to make chai. Nani does exactly what was said and nothing more, and every step appears as a line of Python.</p>

      <h2>What your child practises</h2>
      <ul>
        <li>Giving steps in the right order.</li>
        <li>Saying each step exactly: how much, where, and until when.</li>
        <li>Finding the step that caused a mistake, and fixing it.</li>
      </ul>

      <h2>What the microphone does</h2>
      <p>The microphone is for talking to Nani, and a grown-up turns it on. The clip goes to Sarvam AI, which turns it into words. This game does not save the voice or the words.</p>
      <p>Your child can also play by tapping, without the microphone.</p>

      <h2>Your own family&rsquo;s recipe</h2>
      <p>Together you can photograph a recipe, or record a grandparent telling it. Sarvam AI reads the photo or the voice. It keeps photos for up to 45 days, and we cannot remove them sooner. This game saves neither. Please photograph only the page, never a person.</p>

      <h2>For teachers</h2>
      <p>There is a <a href="https://github.com/prathamgarg1103/sarvam.ai/blob/main/docs/lesson.md">40-minute lesson</a> to use with a class, and a <a href="/demo/nani-demo-english.mp4">90-second film in English</a> that shows how the game works.</p>

      <h2>A real stove needs a grown-up</h2>
      <p>Nani&rsquo;s kitchen is pretend. Cook at a real stove only when a grown-up is with your child.</p>

      <h2>If a child needs help</h2>
      <ul className="help">
        <li><a href="tel:1098">Call Childline 1098</a></li>
        <li><a href="tel:112">Call Emergency 112</a></li>
      </ul>

      <Link className="back" href="/">Back to the game</Link>
    </main>
  );
}
