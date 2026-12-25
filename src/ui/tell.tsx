// Type a sentence to Nani. Sarvam 105B turns it into steps and Prism checks it; the button to talk comes next.
import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { askNani, canListen } from '../client/ask.ts';
import type { Play, View } from '../client/play.ts';
import type { Edit } from '../game/program.ts';
import { MOST } from '../talk.ts';
import { WORDS } from '../words/index.ts';
import { Icon } from './icons.tsx';

export function Tell({ v, play }: { v: View; play: Play }) {
  const { ui, lines } = WORDS[v.lang], [ready, setReady] = useState(false), [text, setText] = useState(''), [busy, setBusy] = useState(false);
  const [sure, setSure] = useState<Edit | null>(null), [danger, setDanger] = useState(false);
  useEffect(() => { void canListen().then(setReady); }, []);
  if (!ready) return null;

  async function tell(e: FormEvent) {
    e.preventDefault();
    const said = text.trim();
    if (!said || busy) return;
    setBusy(true); setSure(null);
    for await (const l of askNani({ lang: v.lang, steps: v.game.steps, text: said })) {
      if ('edit' in l) play.edit(l.edit);
      else if ('ask' in l) { setSure(l.ask.edit); play.say(l.ask.line); }
      else if ('say' in l) play.say(l.say);
      else if ('danger' in l) { setDanger(true); play.say('danger'); }
      else if ('do' in l) { if (l.do === 'serve') void play.serve(); else if (l.do === 'undo') play.undo(); else play.startOver(); }
      if ('edit' in l || 'do' in l) setText('');
    }
    setBusy(false);
  }
  const answer = (yes: boolean) => { if (yes && sure) play.edit(sure); if (yes) setText(''); setSure(null); };

  if (danger) return (
    <section className="tell danger" role="alert">
      <h2>{ui.dangerTitle}</h2><p>{lines.danger}</p>
      <div className="ways"><a href="tel:1098">{ui.childline}</a><a href="tel:112">{ui.emergency}</a><Button label={ui.backToGame} size="sm" onClick={() => setDanger(false)} /></div>
    </section>
  );
  return (
    <form className="tell" onSubmit={(e) => void tell(e)}>
      <input value={text} onChange={(e) => setText(e.target.value)} maxLength={MOST.textLength} placeholder={ui.typeHere} aria-label={ui.typeHere} autoComplete="off" enterKeyHint="send" />
      {sure ? <><Button label={ui.yes} onClick={() => answer(true)} /><Button label={ui.no} onClick={() => answer(false)} /></>
        : <Button type="submit" label={busy ? ui.thinking : ui.send} isDisabled={busy || !text.trim()} icon={<Icon name="send" />} />}
    </form>
  );
}
