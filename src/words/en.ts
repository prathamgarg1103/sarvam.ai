import { fraction } from '../game/program.ts';
import type { Detail, Step } from '../game/types.ts';
import type { Card, Words } from './index.ts';

const NAMES: Record<string, string> = { pan: 'pan', cup: 'cup', strainer: 'strainer', milk: 'milk', water: 'water', chai: 'chai', tea: 'tea leaves', sugar: 'sugar', ginger: 'ginger', cardamom: 'cardamom' };
const many = (d: Detail, one: string) => `${fraction(Number(d.value))} ${one}${Number(d.value) > 1 ? 's' : ''}`;

function card({ action, item = 'pan', details: d }: Step): Card {
  const thing = NAMES[item]!, amount = d.cups ?? d.spoons ?? d.pieces, unit = action === 'pour' ? 'cup' : item === 'tea' || item === 'sugar' ? 'spoon' : 'piece';
  const into = d.into?.value === 'cup' ? ' to the cup' : '';
  switch (action) {
    case 'put': return d.on ? { text: `Put the ${thing} on the ${d.on.value}` } : { text: `Put the ${thing}`, gap: 'Put it where?' };
    case 'pour':
      if (item === 'chai') return d.into ? { text: `Pour the chai into the ${d.into.value}` } : { text: 'Pour the chai', gap: 'Pour it into what?' };
      return amount ? { text: `Pour in ${many(amount, unit)} of ${thing}` } : { text: `Pour in the ${thing}`, gap: 'How many cups?' };
    case 'add': return amount ? { text: `Add ${many(amount, unit)} of ${thing}${into}` } : { text: `Add ${thing}${into}`, gap: `How many ${unit}s?` };
    case 'stir': return { text: 'Stir it' };
    case 'gas': return { text: d.state?.value === 'off' ? 'Turn off the gas' : 'Turn on the gas' };
    case 'strain': return d.into ? { text: `Strain the chai into the ${d.into.value}` } : { text: 'Strain the chai', gap: 'Strain it into what?' };
    case 'wait':
      if (d.minutes) return { text: `Wait ${many(d.minutes, 'minute')}` };
      if (d.seconds) return { text: `Wait ${many(d.seconds, 'second')}` };
      return d.until ? { text: 'Wait until it boils' } : { text: 'Wait', gap: 'Until when?' };
  }
}

export const en: Words = {
  name: 'English',
  code: 'en-IN',
  card,
  lines: {
    hello: 'Namaste, beta! Today I am a computer. I do exactly what you say, and nothing more.',
    goal: 'Make me one hot cup of chai. What do I do first?',
    safety: 'A real stove is only for when a grown-up is with you.',
    didnt_hear: "I didn't hear you, beta. Once more?",
    say_again: "I didn't get that. Say it another way?",
    dont_know: "My computer brain doesn't know that one. I can put, pour, add, stir, wait, strain, and work the gas.",
    chatter: 'Haha! Tell me later. My chai is waiting. What next?',
    rude: 'Arre! Not in my kitchen. Come, tell me the next step.',
    unsafe: 'No, beta. Somebody could get hurt. That is the one thing I will not do.',
    danger: 'Stop the game, beta. Go and tell a grown-up near you, right now.',
    resting: 'My ears are resting now. Tap one of the ideas instead.',
    no_net: 'The internet wandered off. Try once more?',
    ask_sure: 'Did I hear that right?',
    which_step: 'Change which step? Tap it for me.',
    goes_first: 'I was still waiting, so that goes before the wait. Again, from the top!',
    start_over: 'Clean kitchen! What do I do first?',
    fixed: 'Fixed. Let me do it all again, from the top.',

    pan_on_stove: 'Pan on the stove.',
    pan_on_table: 'Pan on the table. If you say so.',
    cup_on_table: 'One cup, on the table.',
    strainer_on_cup: 'Strainer on the cup. Clever.',
    put_down: 'There. I put it down.',
    where_to: "It's already there, beta. Where should it go?",
    no_cup_yet: "On which cup? I don't see one.",
    poured: 'In it goes.',
    added: 'Done. Exactly that much.',
    stirred: 'Round and round and round.',
    stir_air: "I am stirring. There is nothing in here, but I am stirring.",
    gas_on: 'Gas is on.',
    gas_off: 'Gas is off.',
    gas_same: 'It already is, beta.',
    boiled: "It's boiling! Look, it's coming up!",
    already_boiled: 'It has already boiled.',
    waited: 'I waited. Exactly that long.',
    waited_cold: 'I waited. It is still cold.',
    in_cup: 'Into the cup.',
    strained: 'Strained, into the cup.',
    nothing_to_pour: 'The pan is empty. I poured nothing, very carefully.',

    oops_on_head: "Put it where? You didn't say. So, on my head!",
    oops_no_pan: "Into what? There is no pan. So it's all over the stove!",
    oops_no_amount: "How much? You didn't say. So, all of it!",
    oops_andaaz: "A little? A computer can't guess a little. So, all of it!",
    oops_cold_wait: 'I am waiting for it to boil. Still waiting. It is still cold!',
    oops_endless: "Wait until when? You didn't say. So I'll just... wait...",
    oops_boil_over: 'You said wait, so I waited. Look at all this foam!',
    oops_no_cup: "There is no cup! So it's all on the table.",
    oops_no_into: "Into what? You didn't say. So, the table!",
    refuse_head: 'Hot chai over my own head? No, beta. I do what you say, but never that.',
    refuse_cup_stove: "A cup on the stove will crack. That I won't do.",

    taste_nothing: "Serve what? You haven't told me one step yet!",
    taste_empty: 'No milk, no water. I am drinking air.',
    taste_no_pan: 'My chai is all over the stove. Where was the pan?',
    taste_cold: 'Brrr. Cold! Nobody told me to turn on the gas.',
    taste_cold_pan: 'The gas is hot, but the pan is on the table. My chai is cold!',
    taste_too_early: 'Chhee, lukewarm! It never got to boil.',
    taste_gas_left_on: 'You told me to turn the gas on. Nobody told me to turn it off!',
    taste_boiled_over: 'It boiled for so long that it all came out. Only foam, no chai!',
    taste_no_cup: "Where is my cup? I can't drink chai off the table!",
    taste_just_milk: 'Hot, yes. But where is the chai in my chai?',
    taste_asleep: 'Zzz... hm? Is it morning? I am still waiting at this step.',
    taste_chewy: 'Mmm. Crunchy. Why am I chewing my chai?',
    taste_sweet: 'So sweet that my teeth are singing!',
    taste_strong: "So strong! Now I won't sleep till Sunday.",
    taste_black: 'Chai with no milk. Strong, like me.',
    taste_good: 'Ahh! Perfect chai. You said every step exactly. That is programming, beta!',
    almost_gaps: "It's chai! But one card still has question marks. Can you fix it?",
    almost_break: "It's chai! Now make me do something silly, and then fix it.",

    hint_start: 'Start with the pan. Where should I put it?',
    hint_empty: 'What goes in the pan first? Something you can pour.',
    hint_no_pan: 'Before you pour, what should I pour it into?',
    hint_cold_milk: 'What makes a pan hot? Say that before the waiting.',
    hint_too_early: 'Give it time. Tell me what to wait for.',
    hint_endless_wait: 'Wait until what happens? Finish that sentence for me.',
    hint_gas_left_on: 'It has boiled. Now what should I do with the gas?',
    hint_boiled_over: 'That was a very long wait. When should I stop?',
    hint_no_cup: 'What do we drink chai from? Put one on the table.',
    hint_into_cup: 'The cup is ready. Now say what to pour the chai into.',
    hint_just_milk: 'Something small and brown turns milk into chai. Which jar is it?',
    hint_no_amount: 'Say a number too. How many cups? How many spoons?',
    hint_chewy: 'Something with tiny holes keeps the leaves out of my cup.',
    hint_on_head: 'Tell me where. On the stove? On the table?',
    hint_done: "I think it's ready. Tap Serve!",
  },
  oops: {
    no_pan: 'Milk on the stove', cold_milk: 'Waiting for cold milk', too_early: 'Lukewarm chai', endless_wait: 'Asleep standing up', gas_left_on: 'Foam everywhere',
    no_cup: 'Chai on the table', just_milk: 'Chai with no chai', no_amount: 'The whole packet', chewy: 'Crunchy chai', on_head: 'A pan for a hat',
  },
};
