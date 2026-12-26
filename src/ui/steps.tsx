import { useEffect, useRef } from 'react';
import { Button } from '@astryxdesign/core/Button';
import type { Play, View } from '../client/play.ts';
import { LEVELS } from '../levels/index.ts';
import type { Level } from '../levels/level.ts';
import type { Step } from '../game/types.ts';
import { WORDS } from '../words/index.ts';
import { Icon } from './icons.tsx';
import { Dare } from './puzzles.tsx';

/** One line of Python, with what nobody said marked. */
export const Python = ({ step, level }: { step: Step; level: Level }) => <code className="python">{level.python(step).split('???').flatMap((part, i) => (i ? [<mark key={i}>???</mark>, part] : [part]))}</code>;

export function Steps({ v, play }: { v: View; play: Play }) {
  const { ui, card, answer } = WORDS[v.lang], { steps, tasted, before } = v.game, list = useRef<HTMLOListElement>(null), level = LEVELS[v.game.level];
  const stuck = steps.findIndex((s) => s.id === level.run(steps).stoppedAt), at = v.open ?? v.at ?? (v.puzzle && !before ? steps[0] : steps.at(-1))?.id;
  useEffect(() => { list.current?.querySelector(`[data-id="${at}"]`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, [at, steps.length]);
  return (
    <section className="recipe" aria-labelledby="recipe">
      <div className="heading">
        <h2 id="recipe">{ui.recipe}</h2>
        {before && <Button label={ui.undo} variant="ghost" size="sm" icon={<Icon name="undo" size={18} />} onClick={() => play.undo()} />}
        {steps.length > 0 && <Button label={ui.startOver} variant="ghost" size="sm" icon={<Icon name="again" size={18} />} onClick={() => play.startOver()} />}
      </div>
      {steps.length === 0 && <p className="empty">{ui.empty}</p>}
      <ol className="steps" ref={list}>
        {steps.map((s, i) => {
          const { text, gap } = card(s), here = v.at === s.id, cause = here && !!tasted, lost = stuck >= 0 && i > stuck, open = v.open === s.id;
          return (
            <li key={s.id} className="step" data-id={s.id} data-look={cause ? 'cause' : here ? 'doing' : lost ? 'lost' : undefined}>
              <button type="button" className="line" aria-expanded={open} onClick={() => play.touch(s.id)}>
                <span className="number" aria-hidden="true">{i + 1}</span>
                <span className="text">{text}{gap && <> <strong>{gap}</strong></>}</span>
                <Python step={s} level={level} />
                {(cause || lost) && <span className="note">{cause ? ui.lookHere : ui.notReached}</span>}
              </button>
              {open && (
                <div className="fix">
                  <div className="ways">{level.answers(s).map((a) => <Button key={level.python({ id: '', ...a })} label={answer(a)} size="sm" onClick={() => play.edit({ kind: 'change', id: s.id, step: a })} />)}</div>
                  <div className="moves">
                    <Button label={ui.moveUp} isIconOnly size="sm" isDisabled={i === 0} icon={<Icon name="up" size={20} />} onClick={() => play.edit({ kind: 'move', id: s.id, to: i - 1 })} />
                    <Button label={ui.moveDown} isIconOnly size="sm" isDisabled={i === steps.length - 1} icon={<Icon name="down" size={20} />} onClick={() => play.edit({ kind: 'move', id: s.id, to: i + 1 })} />
                    <Button label={ui.takeOut} isIconOnly size="sm" icon={<Icon name="out" size={20} />} onClick={() => play.edit({ kind: 'remove', id: s.id })} />
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

export function Ideas({ v, play }: { v: View; play: Play }) {
  const { ui, card } = WORDS[v.lang];
  return (
    <section className="ideas" aria-labelledby="ideas">
      <div className="ideas-top"><h2 id="ideas">{ui.ideas}</h2><Dare v={v} /></div>
      <ul>{LEVELS[v.game.level].ideas(v.game.steps).map((i) => <li key={i.id}><button type="button" className="idea" onClick={() => play.edit({ kind: 'add', steps: [i.step] })}>{card({ id: '', ...i.step }).text}</button></li>)}</ul>
    </section>
  );
}
