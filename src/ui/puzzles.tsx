// The five broken recipes, and daring a friend to fix yours.
import { useEffect, useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import type { Play, View } from '../client/play.ts';
import { isRight, PUZZLES } from '../game/puzzles.ts';
import { toLink } from '../game/share.ts';
import { WORDS } from '../words/index.ts';
import { Icon } from './icons.tsx';

export function Puzzles({ v, play }: { v: View; play: Play }) {
  const { ui, puzzles } = WORDS[v.lang], close = () => play.show(null);
  return (
    <Dialog isOpen={v.sheet === 'puzzles'} onOpenChange={(o) => { if (!o) close(); }} width="min(28rem, calc(100vw - 24px))" maxHeight="88dvh" padding={5}>
      <DialogHeader title={ui.puzzles} subtitle={ui.puzzlesWhy} onOpenChange={close} />
      <ol className="puzzles">
        {PUZZLES.map(({ id }, i) => {
          const solved = v.solved.includes(id);
          return <li key={id}><button type="button" className="puzzle" data-solved={solved} aria-current={v.puzzle === id} onClick={() => play.open(id)}><span className="number">{i + 1}</span><span>{puzzles[id]}</span>{solved && <Icon name="check" />}</button></li>;
        })}
      </ol>
      {v.puzzle && <div className="choices"><Button label={ui.ownKitchen} onClick={() => play.leave()} /></div>}
    </Dialog>
  );
}

/** Only for a recipe that is broken: sending a good one would be no fun. */
export function Dare({ v }: { v: View }) {
  const { ui } = WORDS[v.lang], { steps } = v.game, [copied, setCopied] = useState(false);
  useEffect(() => { if (!copied) return; const t = setTimeout(() => setCopied(false), 4000); return () => clearTimeout(t); }, [copied]);
  if (steps.length < 2 || isRight(steps)) return null;
  async function send() {
    const url = `${location.origin}/#fix=${toLink(steps)}`;
    try {
      if (navigator.share) await navigator.share({ text: ui.dareText, url });
      else { await navigator.clipboard.writeText(`${ui.dareText} ${url}`); setCopied(true); }
    } catch { /* they changed their mind */ }
  }
  return <span className="dare" role="status">{copied ? ui.copied : <Button label={ui.dare} variant="ghost" size="sm" icon={<Icon name="share" size={18} />} onClick={() => void send()} />}</span>;
}
