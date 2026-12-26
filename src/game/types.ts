import type { LineId } from '../words/lines.ts';

/** Something the child said exactly, with the words they used for it. */
export type Detail = { value: number | string; words: string };

export type Action = 'put' | 'pour' | 'add' | 'stir' | 'gas' | 'wait' | 'strain' | 'close' | 'open' | 'serve';
export type Item = 'pan' | 'cup' | 'strainer' | 'milk' | 'water' | 'chai' | 'tea' | 'sugar' | 'ginger' | 'cardamom' | 'cooker' | 'lid' | 'dal' | 'salt' | 'haldi';

export type Step = {
  id: string;
  action: Action;
  item?: Item;
  /** `null` means nobody said it. It shows as ??? and Nani takes it literally. */
  details: Record<string, Detail | null>;
  /** what was said instead of a number, such as "thodi si" */
  vague?: string;
};

export type OopsId =
  // no chai
  | 'no_pan' | 'cold_milk' | 'too_early' | 'endless_wait' | 'gas_left_on' | 'no_cup' | 'just_milk'
  // still chai, but funny
  | 'no_amount' | 'chewy' | 'on_head'
  // no dal
  | 'dal_spill' | 'no_whistle' | 'endless_whistles' | 'crunchy_dal' | 'burnt_dal'
  // unhappy guests
  | 'child_chai' | 'baby_milk' | 'empty_hands';

export type Contents = { milk: number; water: number; tea: number; sugar: number; ginger: number; cardamom: number };
export type Place = 'shelf' | 'stove' | 'table' | 'cup' | 'head';

/** the pressure cooker */
export type Pot = { at: Place; lid: boolean; /** still under pressure */ steam: boolean; whistles: number; burnt: boolean; dal: number; water: number; salt: number; haldi: number };

export type Drink = 'milk' | 'chai';
export type Guest = { name: 'grandpa' | 'girl' | 'boy' | 'aunt'; child: boolean; has: Drink[] };

export type Kitchen = {
  pan: Place;
  cup: Place;
  strainer: Place;
  gas: boolean;
  /** minutes the pan has spent over a flame */
  heat: number;
  boiled: boolean;
  foam: boolean;
  asleep: boolean;
  inPan: Contents;
  inCup: (Contents & { hot: boolean; leaves: boolean }) | null;
  /** what landed on the stove because there was no pan */
  onStove: Item[];
  /** chai landed on the table */
  onTable: boolean;
  /** only when there is dal to make */
  pot?: Pot;
  /** only when somebody is visiting */
  guests?: Guest[];
  /** whom the last "if" was about, so that "otherwise" has a meaning */
  rule?: 'child' | 'grown' | null;
};

export type Act =
  | 'put' | 'put_on_head' | 'pour' | 'spill' | 'add' | 'stir' | 'stir_air' | 'gas_on' | 'gas_off'
  | 'boil' | 'boil_over' | 'wait' | 'wait_cold' | 'sleep' | 'fill_cup' | 'fill_table' | 'puzzled' | 'refuse'
  | 'lid_on' | 'lid_off' | 'whistle' | 'whistle_night' | 'smoke' | 'serve_guests';

export type GameEvent = {
  stepId: string;
  act: Act;
  item?: Item;
  to?: Place | 'pan';
  /** nobody said how much, so everything goes in */
  whole?: boolean;
  /** poured through the strainer */
  strained?: boolean;
  /** the count before and after a loop */
  whistles?: [from: number, to: number];
  oops?: OopsId;
  line: LineId;
  before: Kitchen;
  after: Kitchen;
};

export type Outcome = {
  events: GameEvent[];
  kitchen: Kitchen;
  oops: OopsId[];
  /** Nani never gets past this step */
  stoppedAt?: string;
};

export type Tasting = {
  works: boolean;
  oops?: OopsId;
  /** the step to point at */
  causeStepId?: string;
  line: LineId;
};
