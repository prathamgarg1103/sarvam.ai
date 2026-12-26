import type { GameEvent, Kitchen, Tasting } from '../game/types.ts';

export type Sound = 'pick' | 'clank' | 'clink' | 'pour' | 'gush' | 'splat' | 'sprinkle' | 'stir' | 'whoosh' | 'click' | 'fwoop' | 'puff' | 'tick' | 'bubble' | 'snore' | 'hm' | 'no' | 'tada' | 'crunch' | 'zing' | 'brr' | 'sip' | 'whistle';
export type Mood = 'idle' | 'listen' | 'think' | 'talk';
export type Face = 'normal' | 'happy' | 'wide' | 'shock' | 'smug' | 'angry' | 'sad' | 'bored' | 'suspicious' | 'think' | 'proud' | 'excited';

export type PlayOptions = { speed?: number; /** the moment her line should start */ onTalk?: () => void; /** she has counted this far in a loop */ onCount?: (n: number) => void; /** a small picture of how it ended */ onPhoto?: (jpeg: string) => void };

export class Stage {
  constructor(canvas: HTMLCanvasElement, options?: { calm?: boolean; onSound?: (s: Sound) => void });
  /** how loud Nani is right now, 0 to 1; it moves her mouth */
  loudness: () => number;
  calm: boolean;
  show(kitchen: Kitchen): void;
  play(event: GameEvent, options?: PlayOptions): Promise<void>;
  serve(tasting: Tasting, kitchen: Kitchen, options?: PlayOptions): Promise<void>;
  mood(mode: Mood, face?: Face | null): void;
  start(): void;
  stop(): void;
  resize(): void;
  dispose(): void;
  still(event: GameEvent, seconds: number): void;
}
