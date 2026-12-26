'use client';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Theme } from '@astryxdesign/core/theme';
import { Button } from '@astryxdesign/core/Button';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Play } from '../client/play.ts';
import { load } from '../client/saved.ts';
import { fromLink } from '../game/share.ts';
import { PUZZLES } from '../game/puzzles.ts';
import { audio, playSound } from '../client/sounds.ts';
import { Speech } from '../client/speech.ts';
import { LANGS, NAMES, WORDS, isLang } from '../words/index.ts';
import type { Lang } from '../words/index.ts';
import { Icon, Star } from './icons.tsx';
import { Album, Won } from './sheets.tsx';
import { Puzzles } from './puzzles.tsx';
import { Ideas, Steps } from './steps.tsx';
import { Tell } from './tell.tsx';
import { naniTheme } from './theme/nani.js';

const ACCIDENTS = Object.keys(WORDS.en.oops).length;

export function NaniGame() {
  const [speech] = useState(() => new Speech()), [play] = useState(() => new Play(speech)), kitchen = useRef<HTMLDivElement>(null);
  const v = useSyncExternalStore(play.watch, play.look, play.look), { ui, lines } = WORDS[v.lang];

  useEffect(() => {
    play.remember(load());
    // a friend's broken recipe comes after the #, which browsers never send to a server
    const open = () => { const broken = fromLink(/^#fix=([\w.~-]+)$/.exec(location.hash)?.[1] ?? ''); if (broken) play.friend(broken); };
    open(); window.addEventListener('hashchange', open);
    const canvas = document.createElement('canvas'), calm = window.matchMedia('(prefers-reduced-motion: reduce)');
    let gone = false, close = () => {};
    canvas.setAttribute('aria-hidden', 'true');
    import('../stage/stage.js').then(({ Stage }) => {
      if (gone) return;
      kitchen.current!.append(canvas);
      const stage = new Stage(canvas, { calm: calm.matches, onSound: playSound }), fit = new ResizeObserver(() => stage.resize()), still = () => { stage.calm = calm.matches; };
      stage.loudness = speech.loudness; fit.observe(canvas); calm.addEventListener('change', still);
      close = () => { fit.disconnect(); calm.removeEventListener('change', still); stage.dispose(); };
      play.enter(stage); stage.start(); canvas.dataset.ready = 'true';
    }).catch(() => { if (!gone) play.enter(); });
    return () => { gone = true; window.removeEventListener('hashchange', open); close(); canvas.remove(); };
  }, [play, speech]);
  useEffect(() => { document.documentElement.lang = v.lang; }, [v.lang]);

  const start = (lang: Lang) => { audio(); void play.start(lang); };
  const found = Object.keys(v.album).length;
  return (
    <Theme theme={naniTheme}>
      <main className="game" data-started={v.started} data-puzzle={v.started && !!v.puzzle}>
        <div className="kitchen" ref={kitchen} />
        {v.started ? <>
          <header className="top">
            <h1 className="name">nani.py</h1>
            <div className="stars" role="img" aria-label={`${v.best[v.game.level]} / 3 ${ui.stars}`}>{[1, 2, 3].map((n) => <Star key={n} on={n <= v.best[v.game.level]} />)}</div>
            <SegmentedControl label={ui.language} value={v.lang} size="sm" onChange={(l) => { if (isLang(l)) play.speak(l); }}>
              {LANGS.map((l) => <SegmentedControlItem key={l} value={l} label={NAMES[l]} />)}
            </SegmentedControl>
          </header>
          {v.count !== null && <p className="tally"><code>whistles = <b key={v.count}>{v.count}</b></code></p>}
          <p className="says" aria-live="polite" data-quiet={!v.line}>{v.line && lines[v.line]}</p>
          <div className="paper">
            <Steps v={v} play={play} />
            <Ideas v={v} play={play} />
            <Tell v={v} play={play} />
          </div>
          <nav className="bar" aria-label="nani.py">
            <Button label={ui.album} onClick={() => play.show('album')} icon={<Icon name="photos" />}><span className="count" key={found}>{found}/{ACCIDENTS}</span></Button>
            <Button label={ui.kitchens} onClick={() => play.show('puzzles')} icon={<Icon name="wrench" />}><span className="count" key={v.solved.length}>{v.solved.length}/{PUZZLES.length}</span></Button>
            <Button label={ui.serve} variant="primary" onClick={() => { audio(); void play.serve(); }} icon={<Icon name="cup" />} />
          </nav>
        </> : (
          <div className="paper hello">
            <h1 className="name">nani.py</h1>
            {LANGS.map((l) => <p key={l} lang={l}>{v.puzzle === 'friend' ? WORDS[l].dishes[v.game.level].friendBroke : WORDS[l].ui.tagline}</p>)}
            <div className="pick">{LANGS.map((l) => <Button key={l} label={NAMES[l]} variant="primary" size="lg" onClick={() => start(l)} />)}</div>
          </div>
        )}
        <Won v={v} play={play} />
        <Album v={v} play={play} />
        <Puzzles v={v} play={play} />
      </main>
    </Theme>
  );
}
