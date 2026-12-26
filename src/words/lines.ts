/** Everything Nani can say. Each id has one text per language and one recording. */
export const LINES = [
  // talking to the child
  'hello', 'goal', 'safety', 'didnt_hear', 'say_again', 'dont_know', 'chatter', 'rude', 'unsafe', 'danger',
  'resting', 'no_net', 'ask_sure', 'which_step', 'goes_first', 'start_over', 'fixed', 'fix_me', 'friend_broke',
  // doing a step
  'pan_on_stove', 'pan_on_table', 'cup_on_table', 'strainer_on_cup', 'put_down', 'where_to', 'no_cup_yet',
  'poured', 'added', 'stirred', 'stir_air', 'gas_on', 'gas_off', 'gas_same', 'boiled', 'already_boiled',
  'waited', 'waited_cold', 'in_cup', 'strained', 'nothing_to_pour',
  // accidents, as they happen
  'oops_on_head', 'oops_no_pan', 'oops_no_amount', 'oops_andaaz', 'oops_cold_wait', 'oops_endless',
  'oops_boil_over', 'oops_no_cup', 'oops_no_into', 'refuse_head', 'refuse_cup_stove',
  // tasting
  'taste_nothing', 'taste_empty', 'taste_no_pan', 'taste_cold', 'taste_cold_pan', 'taste_too_early', 'taste_gas_left_on', 'taste_boiled_over',
  'taste_no_cup', 'taste_just_milk', 'taste_asleep', 'taste_chewy', 'taste_sweet', 'taste_strong',
  'taste_black', 'taste_good', 'almost_gaps', 'almost_break',
  // hints
  'hint_start', 'hint_empty', 'hint_no_pan', 'hint_cold_milk', 'hint_too_early', 'hint_endless_wait',
  'hint_gas_left_on', 'hint_boiled_over', 'hint_no_cup', 'hint_into_cup', 'hint_just_milk', 'hint_no_amount', 'hint_chewy', 'hint_on_head', 'hint_done',
] as const;

export type LineId = (typeof LINES)[number];
