/** Everything Nani can say. Each id has one text per language and one recording. */
export const LINES = [
  // talking to the child
  'hello', 'goal', 'safety', 'didnt_hear', 'say_again', 'dont_know', 'chatter', 'rude', 'unsafe', 'danger',
  'resting', 'no_net', 'ask_sure', 'which_step', 'goes_first', 'start_over', 'fixed', 'fix_me', 'friend_broke', 'family_recipe',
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
  // the pressure cooker
  'goal_dal', 'cooker_on_stove', 'cooker_on_table', 'lid_on', 'lid_off', 'lid_same', 'lid_on_what', 'whistled', 'whistles_had', 'steam_gone', 'refuse_steam',
  'oops_no_cooker', 'oops_on_lid', 'oops_no_whistle', 'oops_whistle_night', 'oops_burnt', 'oops_dry',
  'taste_dal_spill', 'taste_no_dal', 'taste_burnt', 'taste_cooker_left_on', 'taste_raw_dal', 'taste_lid_on', 'taste_no_whistle', 'taste_whistle_night', 'taste_mushy', 'taste_no_salt', 'taste_dal_good',
  'hint_cooker_start', 'hint_dal_spill', 'hint_no_whistle', 'hint_endless_whistles', 'hint_crunchy_dal', 'hint_burnt_dal', 'hint_lid_on', 'hint_no_dal',
  // the guests
  'goal_guests', 'guests_served', 'they_have', 'else_what', 'oops_to_everyone', 'oops_child_chai', 'oops_baby_milk',
  'taste_child_chai', 'taste_baby_milk', 'taste_empty_hands', 'taste_guests_good', 'hint_guests_start', 'hint_child_chai', 'hint_baby_milk', 'hint_empty_hands',
  // hints
  'hint_start', 'hint_empty', 'hint_no_pan', 'hint_cold_milk', 'hint_too_early', 'hint_endless_wait',
  'hint_gas_left_on', 'hint_boiled_over', 'hint_no_cup', 'hint_into_cup', 'hint_just_milk', 'hint_no_amount', 'hint_chewy', 'hint_on_head', 'hint_done',
] as const;

export type LineId = (typeof LINES)[number];
