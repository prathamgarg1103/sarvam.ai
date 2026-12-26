// Talk or type to Nani. Saaras hears the clip, 105B turns the sentence into steps and Prism checks it.
import { useEffect, useRef, useState } from 'react';
import type { FormEvent, KeyboardEvent, PointerEvent } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { askNani, canListen } from '../client/ask.ts';
import { Ears } from '../client/ears.ts';
import type { Play, View } from '../client/play.ts';
import { load, save } from '../client/saved.ts';
import { audio } from '../client/sounds.ts';
import type { Edit } from '../game/program.ts';
import { MOST } from '../talk.ts';
import { WORDS } from '../words/index.ts';
import { Icon } from './icons.tsx';

/** held: until the finger lifts. open: a tap started it and the next tap ends it. */
type Phase = 'ready' | 'held' | 'open' | 'thinking';
const TAP = 350; // milliseconds: anything shorter is a tap, not a hold

export function Tell({ v, play }: { v: View; play: Play }) {
  const { ui, lines } = WORDS[v.lang], [ready, setReady] = useState(false), [text, setText] = useState(''), [phase, setPhase] = useState<Phase>('ready');
  const [sure, setSure] = useState<Edit | null>(null), [danger, setDanger] = useState(false), [asking, setAsking] = useState(false), [blocked, setBlocked] = useState(false);
  const [ears] = useState(() => (typeof window === 'undefined' ? null : new Ears())), now = useRef<Phase>('ready'), since = useRef(0), ring = useRef<HTMLSpanElement>(null), finish = useRef(() => {});
  const go = (p: Phase) => { now.current = p; setPhase(p); };
  const recording = phase === 'held' || phase === 'open';
  useEffect(() => { void canListen().then(setReady); }, []);

  async function tell(said: string | Blob) {
    go('thinking'); setSure(null); play.attend('think');
    for await (const l of askNani({ level: v.game.level, lang: v.lang, steps: v.game.steps, said })) {
      if ('heard' in l) { if (typeof said !== 'string') setText(l.heard.slice(0, MOST.textLength)); continue; }
      play.attend('idle');
      if ('edit' in l) play.edit(l.edit);
      else if ('ask' in l) { setSure(l.ask.edit); play.say(l.ask.line); }
      else if ('say' in l) play.say(l.say);
      else if ('danger' in l) { setDanger(true); play.say('danger'); }
      else if (l.do === 'serve') void play.serve(); else if (l.do === 'undo') play.undo(); else play.startOver();
      // what was understood is on a card now; anything else stays, to be put right
      if ('edit' in l || 'do' in l || 'danger' in l || ('say' in l && l.say === 'rude')) setText('');
    }
    go('ready');
  }
  const type = (e: FormEvent) => { e.preventDefault(); if (text.trim() && phase === 'ready') void tell(text.trim()); };
  const answer = (yes: boolean) => { if (yes && sure) play.edit(sure); if (yes) setText(''); setSure(null); };

  async function listen(how: 'held' | 'open') {
    if (now.current !== 'ready' || !ears) return;
    audio();
    if (!load().mic) { setAsking(true); return; }
    since.current = performance.now(); setSure(null); setBlocked(false); go(how); play.attend('listen');
    if (!(await ears.start()) && now.current !== 'ready') { go('ready'); play.attend('idle'); setBlocked(true); }
  }
  async function stop() {
    if (now.current !== 'held' && now.current !== 'open') return;
    go('thinking');
    const clip = await ears!.stop();
    if (clip) await tell(clip); else { go('ready'); play.say('didnt_hear'); }
  }
  const drop = () => { if (now.current === 'held' || now.current === 'open') { ears!.cancel(); go('ready'); play.attend('idle'); } };
  useEffect(() => { finish.current = () => void stop(); });

  // the ring follows her voice, and a clip never runs past its limit
  useEffect(() => {
    if (!recording || !ears) return;
    const beat = setInterval(() => { const loud = ears.loudness(); if (ring.current) ring.current.style.transform = `scale(${1 + loud * 0.18})`; }, 60);
    const end = setTimeout(() => finish.current(), MOST.seconds * 1000);
    const hide = () => { if (document.hidden) drop(); };
    document.addEventListener('visibilitychange', hide);
    return () => { clearInterval(beat); clearTimeout(end); document.removeEventListener('visibilitychange', hide); };
  }, [recording, ears]);
  useEffect(() => () => ears?.cancel(), [ears]);
  if (!ready) return null;

  const down = (e: PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0) return;
    if (now.current === 'open') { void stop(); return; }
    e.currentTarget.setPointerCapture(e.pointerId); void listen('held');
  };
  const up = () => { if (now.current !== 'held') return; if (performance.now() - since.current < TAP) go('open'); else void stop(); };
  const keys = (e: KeyboardEvent) => {
    if (e.key === 'Escape') { drop(); return; }
    if ((e.key !== 'Enter' && e.key !== ' ') || e.repeat) return;
    e.preventDefault();
    if (now.current === 'open') void stop(); else void listen('open');
  };
  const allow = () => { save({ mic: true }); setAsking(false); };

  if (danger) return (
    <section className="tell danger" role="alert">
      <h2>{ui.dangerTitle}</h2><p>{lines.danger}</p>
      <div className="ways"><a href="tel:1098">{ui.childline}</a><a href="tel:112">{ui.emergency}</a><Button label={ui.backToGame} size="sm" onClick={() => setDanger(false)} /></div>
    </section>
  );
  const status = phase === 'held' ? `${ui.listening}. ${ui.letGo}` : phase === 'open' ? `${ui.listening}. ${ui.tapAgain}` : phase === 'thinking' ? ui.thinking : '';
  return (
    <>
      <form className="tell" onSubmit={type}>
        <button type="button" className="mic" data-phase={phase} aria-label={recording ? ui.tapAgain : ui.talk} aria-pressed={recording} disabled={phase === 'thinking'} onPointerDown={down} onPointerUp={up} onPointerCancel={drop} onKeyDown={keys} onContextMenu={(e) => e.preventDefault()}>
          <span className="ring" ref={ring} aria-hidden="true" /><Icon name={phase === 'open' ? 'stop' : 'mic'} size={28} />
        </button>
        {status ? <p className="status" role="status">{status}</p>
          : <input value={text} onChange={(e) => setText(e.target.value)} maxLength={MOST.textLength} placeholder={ui.talkOrType} aria-label={ui.typeHere} autoComplete="off" enterKeyHint="send" />}
        {sure ? <><Button label={ui.yes} onClick={() => answer(true)} /><Button label={ui.no} onClick={() => answer(false)} /></>
          : recording ? <Button label={ui.cancel} onClick={drop} />
          : text.trim() && phase === 'ready' ? <Button type="submit" label={ui.send} isIconOnly icon={<Icon name="send" />} /> : null}
      </form>
      {blocked && <p className="blocked" role="alert">{ui.noMic}</p>}
      <Dialog isOpen={asking} onOpenChange={setAsking} width="min(28rem, calc(100vw - 24px))" padding={5}>
        <DialogHeader title={ui.micTitle} subtitle={ui.micWhy} onOpenChange={setAsking} />
        <div className="choices stacked"><Button label={ui.micOk} variant="primary" onClick={allow} /><Button label={ui.micNo} onClick={() => setAsking(false)} /></div>
      </Dialog>
    </>
  );
}
