import { Button } from '@astryxdesign/core/Button';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import type { Play, View } from '../client/play.ts';
import { hasGaps } from '../game/program.ts';
import { isRight, PUZZLES } from '../game/puzzles.ts';
import { LEVELS } from '../levels/index.ts';
import type { OopsId } from '../game/types.ts';
import { WORDS } from '../words/index.ts';
import { Icon, Star } from './icons.tsx';
import { Python } from './steps.tsx';

const WIDTH = 'min(28rem, calc(100vw - 24px))';

/** The chai worked: the stars, what each one is for, and the whole program. */
export function Won({ v, play }: { v: View; play: Play }) {
  const { ui, lines, dishes } = WORDS[v.lang], { steps, stars, tasted } = v.game, close = () => play.show(null);
  const next = PUZZLES.find((p) => !v.solved.includes(p.id)), right = isRight(steps, v.game.level);
  const exact = !hasGaps(steps), earned: [string, boolean][] = [[dishes[v.game.level].works, !!tasted?.works], [ui.starExact, exact], [ui.starFixed, stars === 3 || (stars === 2 && !exact)]];
  return (
    <Dialog isOpen={v.sheet === 'won'} onOpenChange={(o) => { if (!o) close(); }} width={WIDTH} maxHeight="88dvh" padding={5}>
      <DialogHeader title={ui.yourProgram} subtitle={ui.yourProgramWhy} onOpenChange={close} />
      <pre className="program">{steps.map((s) => <Python key={s.id} step={s} level={LEVELS[v.game.level]} />)}</pre>
      <ul className="earned">{earned.map(([why, on]) => <li key={why} data-on={on}><Star on={on} />{why}</li>)}</ul>
      <div className="choices stacked">
        {right && next ? <Button label={ui.nextPuzzle} variant="primary" icon={<Icon name="wrench" />} onClick={() => play.open(next.id)} /> : <Button label={ui.keepPlaying} variant="primary" onClick={close} />}
        <Button label={v.puzzle ? ui.ownKitchen : ui.startOver} onClick={() => (v.puzzle ? play.leave() : play.startOver())} />
      </div>
      <p className="small">{lines.safety}</p>
    </Dialog>
  );
}

export function Album({ v, play }: { v: View; play: Play }) {
  const { ui, oops } = WORDS[v.lang], close = () => play.show(null);
  return (
    <Dialog isOpen={v.sheet === 'album'} onOpenChange={(o) => { if (!o) close(); }} width={WIDTH} maxHeight="88dvh" padding={5}>
      <DialogHeader title={ui.album} subtitle={ui.albumEmpty} onOpenChange={close} />
      <ul className="album">
        {(Object.keys(oops) as OopsId[]).map((o) => {
          const photo = v.album[o], found = photo !== undefined;
          return <li key={o} data-found={found}>{photo ? <img src={photo} alt="" width={168} height={168} /> : <span className="blank" aria-hidden="true">{found ? '' : '???'}</span>}<span>{found ? oops[o] : ui.notFound}</span></li>;
        })}
      </ul>
    </Dialog>
  );
}
