// "My own Nani's recipe": a photo of the page, or somebody telling it. Our Nani then does exactly what it says.
import { useEffect, useRef, useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { canListen } from '../client/ask.ts';
import { Ears } from '../client/ears.ts';
import { readRecipe, shrink } from '../client/family.ts';
import type { Play, View } from '../client/play.ts';
import { load, save } from '../client/saved.ts';
import { audio } from '../client/sounds.ts';
import type { NewStep } from '../game/program.ts';
import { isLevel, LEVELS } from '../levels/index.ts';
import type { LevelId } from '../levels/index.ts';
import { MOST, PAGES } from '../talk.ts';
import type { RecipeLine } from '../talk.ts';
import { WORDS } from '../words/index.ts';
import { Icon } from './icons.tsx';

type Found = { text: string; steps?: NewStep[]; skipped?: number };

// guests only need drinks handed out, so there is no recipe to read
const DISHES: LevelId[] = (Object.keys(LEVELS) as LevelId[]).filter((l) => l !== 'guests');
const dishOf = (l: LevelId): LevelId => (DISHES.includes(l) ? l : 'chai');

export function Family({ v, play }: { v: View; play: Play }) {
  const { ui, dishes } = WORDS[v.lang], [level, setLevel] = useState<LevelId>(dishOf(v.game.level)), [written, setWritten] = useState<string>(v.lang);
  const [able, setAble] = useState(false), [state, setState] = useState<'ready' | 'telling' | 'reading'>('ready'), [found, setFound] = useState<Found | null>(null), [note, setNote] = useState<string | null>(null), [asking, setAsking] = useState<'mic' | 'photo' | null>(null);
  const [ears] = useState(() => (typeof window === 'undefined' ? null : new Ears())), pick = useRef<HTMLInputElement>(null), finish = useRef(() => {});
  const open = v.sheet === 'family';
  useEffect(() => { void canListen().then(setAble); }, []);
  useEffect(() => { if (open) { setWritten(v.lang); setLevel(dishOf(v.game.level)); setFound(null); setNote(null); setAsking(null); } else ears?.cancel(); }, [open, ears, v.lang, v.game.level]);

  async function take(lines: AsyncGenerator<RecipeLine>) {
    setState('reading'); setFound(null); setNote(null);
    for await (const l of lines) {
      if ('read' in l) setFound({ text: l.here ?? l.read });
      else if ('steps' in l) setFound((f) => ({ text: f?.text ?? '', steps: l.steps, skipped: l.skipped }));
      else setNote('none' in l ? ui.familyNone : ui.familyTrouble);
    }
    setState('ready');
  }
  const photo = async (file: File | undefined) => { if (!file) return; setState('reading'); const small = await shrink(file).catch(() => null); if (small) await take(readRecipe({ level, lang: v.lang, photo: small, written })); else { setState('ready'); setNote(ui.familyNone); } };
  async function tell() {
    audio();
    if (!load().mic) { setAsking('mic'); return; }
    play.attend('listen'); setState('telling'); setFound(null); setNote(null);
    if (!(await ears!.start())) { setState('ready'); setNote(ui.noMic); }
  }
  async function done() { const clip = await ears!.stop(); if (clip) await take(readRecipe({ level, lang: v.lang, audio: clip })); else { setState('ready'); setNote(ui.familyNone); } }
  useEffect(() => { finish.current = () => void done(); });
  useEffect(() => { if (state !== 'telling') return; const beat = setInterval(() => ears!.loudness(), 100), end = setTimeout(() => finish.current(), MOST.telling * 1000); return () => { clearInterval(beat); clearTimeout(end); }; }, [state, ears]);
  if (!able) return null;

  const busy = state !== 'ready', close = () => { if (state === 'telling') { ears!.cancel(); setState('ready'); } play.show(null); };
  return (
    <Dialog isOpen={open} onOpenChange={(o) => { if (!o) close(); }} width="min(28rem, calc(100vw - 24px))" maxHeight="88dvh" padding={5}>
      <DialogHeader title={ui.family} subtitle={ui.familyWhy} onOpenChange={close} />
      <div className="family">
        <SegmentedControl label={ui.kitchens} value={level} onChange={(l) => { if (isLevel(l) && !busy) { setLevel(l); setFound(null); } }}>
          {DISHES.map((l) => <SegmentedControlItem key={l} value={l} label={dishes[l].name} />)}
        </SegmentedControl>
        {asking === 'mic' ? <><p>{ui.micWhy}</p><Button label={ui.micOk} variant="primary" onClick={() => { save({ mic: true }); setAsking(null); void tell(); }} /></>
          : asking === 'photo' ? <><p>{ui.familyNote}</p><Button label={ui.familyOk} variant="primary" onClick={() => { save({ photo: true }); setAsking(null); pick.current?.click(); }} /></>
          : state === 'telling' ? <><p className="status" role="status">{ui.listening}</p><Button label={ui.familyStop} variant="primary" icon={<Icon name="stop" />} onClick={() => void done()} /></>
          : <Button label={ui.familyVoice} variant={found ? 'secondary' : 'primary'} icon={<Icon name="mic" />} isDisabled={busy} onClick={() => void tell()} />}
        <div className="page">
          {asking !== 'photo' && <Button label={ui.familyPhoto} icon={<Icon name="photos" />} isDisabled={busy} onClick={() => { if (load().photo) pick.current?.click(); else setAsking('photo'); }} />}
          <label>{ui.writtenIn}<select className="language" value={written} disabled={busy} onChange={(e) => setWritten(e.target.value)}>{Object.entries(PAGES).map(([id, p]) => <option key={id} value={id} lang={id}>{p.name}</option>)}</select></label>
          <input ref={pick} type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; void photo(f); }} />
        </div>
        {state === 'reading' && <p className="status" role="status">{ui.reading}</p>}
        {note && <p className="blocked" role="alert">{note}</p>}
        {found && <section className="found"><h3>{ui.familyRead}</h3><p>{found.text}</p>{!!found.skipped && <p className="small">{ui.familySkipped}</p>}</section>}
        {found?.steps && <Button label={ui.familyCook} variant="primary" icon={<Icon name="cup" />} onClick={() => play.family({ level, steps: found.steps! })} />}
        {asking !== 'photo' && <p className="small">{ui.familyNote}</p>}
      </div>
    </Dialog>
  );
}
