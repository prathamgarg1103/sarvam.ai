// Which dish to cook, the broken recipes for each, and daring a friend to fix yours.
import { useEffect, useState } from 'react';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Button } from '@astryxdesign/core/Button';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import type { Play, View } from '../client/play.ts';
import { isRight, PUZZLES } from '../game/puzzles.ts';
import { toLink } from '../game/share.ts';
import { isLevel, LEVELS } from '../levels/index.ts';
import type { LevelId } from '../levels/index.ts';
import { WORDS } from '../words/index.ts';
import { Icon } from './icons.tsx';

export function Puzzles({ v, play }: { v: View; play: Play }) {
  const { ui, puzzles, dishes } = WORDS[v.lang], close = () => play.show(null), [picked, setPicked] = useState<LevelId | null>(null), level = picked ?? v.game.level;
  return (
    <Dialog isOpen={v.sheet === 'puzzles'} onOpenChange={(o) => { if (!o) close(); }} width="min(28rem, calc(100vw - 24px))" maxHeight="88dvh" padding={5}>
      <DialogHeader title={ui.kitchens} onOpenChange={close} />
      <SegmentedControl label={ui.kitchens} value={level} onChange={(l) => { if (isLevel(l)) setPicked(l); }}>
        {(Object.keys(LEVELS) as LevelId[]).map((l) => <SegmentedControlItem key={l} value={l} label={dishes[l].name} />)}
      </SegmentedControl>
      <div className="choices stacked"><Button label={ui.ownKitchen} variant="primary" onClick={() => { setPicked(null); play.cook(level); }} /></div>
      <div className="choices stacked"><Button label={ui.family} icon={<Icon name="mic" />} onClick={() => { setPicked(null); play.show('family'); }} /></div>
      <h3 className="broken">{ui.puzzles}</h3><p className="small">{ui.puzzlesWhy}</p>
      <ol className="puzzles">
        {PUZZLES.filter((p) => p.level === level).map(({ id }, i) => {
          const solved = v.solved.includes(id);
          return <li key={id}><button type="button" className="puzzle" data-solved={solved} aria-current={v.puzzle === id} onClick={() => { setPicked(null); play.open(id); }}><span className="number">{i + 1}</span><span>{puzzles[id]}</span>{solved && <Icon name="check" />}</button></li>;
        })}
      </ol>
    </Dialog>
  );
}

/** Only for a recipe that is broken: sending a good one would be no fun. */
export function Dare({ v }: { v: View }) {
  const { ui, dishes } = WORDS[v.lang], { steps, level } = v.game, text = dishes[level].broke, [copied, setCopied] = useState(false);
  useEffect(() => { if (!copied) return; const t = setTimeout(() => setCopied(false), 4000); return () => clearTimeout(t); }, [copied]);
  if (steps.length < 2 || isRight(steps, level)) return null;
  async function send() {
    const url = `${location.origin}/#fix=${toLink(steps, level)}`;
    try {
      if (navigator.share) await navigator.share({ text, url });
      else { await navigator.clipboard.writeText(`${text} ${url}`); setCopied(true); }
    } catch { /* they changed their mind */ }
  }
  return <span className="dare" role="status">{copied ? ui.copied : <Button label={ui.dare} variant="ghost" size="sm" icon={<Icon name="share" size={18} />} onClick={() => void send()} />}</span>;
}
