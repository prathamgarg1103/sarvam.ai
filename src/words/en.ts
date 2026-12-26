import { fraction } from '../game/program.ts';
import type { Detail, Step } from '../game/types.ts';
import type { Card, Words } from './index.ts';

const NAMES: Record<string, string> = { pan: 'pan', cup: 'cup', strainer: 'strainer', milk: 'milk', water: 'water', chai: 'chai', tea: 'tea leaves', sugar: 'sugar', ginger: 'ginger', cardamom: 'cardamom', cooker: 'cooker', lid: 'lid', dal: 'dal', salt: 'salt', haldi: 'haldi' };
const many = (d: Detail, one: string) => `${fraction(Number(d.value))} ${one}${Number(d.value) > 1 ? 's' : ''}`;

function card({ action, item = 'pan', details: d }: Step): Card {
  const thing = NAMES[item]!, amount = d.cups ?? d.spoons ?? d.pieces, unit = 'cups' in d ? 'cup' : 'spoons' in d ? 'spoon' : 'piece';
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
    case 'serve': { const to = { child: 'the children', grown: 'the grown-ups', rest: 'everyone else', all: 'everyone' }[String(d.to?.value)]; return to ? { text: `Give ${thing} to ${to}` } : { text: `Give ${thing}`, gap: 'To whom?' }; }
    case 'close': return { text: 'Close the lid' };
    case 'open': return { text: 'Open the lid' };
    case 'wait':
      if ('whistles' in d) return d.whistles ? { text: `Wait until ${many(d.whistles, 'whistle')}` } : { text: 'Wait for the whistles', gap: 'How many?' };
      if (d.until?.value === 'nosteam') return { text: 'Wait until the steam is gone' };
      if (d.minutes) return { text: `Wait ${many(d.minutes, 'minute')}` };
      if (d.seconds) return { text: `Wait ${many(d.seconds, 'second')}` };
      return d.until ? { text: 'Wait until it boils' } : { text: 'Wait', gap: 'Until when?' };
  }
}

const answer: Words['answer'] = ({ item, details: d }) => {
  if (d.on) return `On the ${d.on.value}`;
  if (d.to) return { child: 'To the children', grown: 'To the grown-ups', rest: 'To everyone else', all: 'To everyone' }[String(d.to.value)]!;
  if (d.whistles) return many(d.whistles, 'whistle');
  if (d.cups) return many(d.cups, 'cup');
  if (d.spoons) return many(d.spoons, 'spoon');
  if (d.pieces) return many(d.pieces, item === 'ginger' ? 'piece' : 'pod');
  if (d.minutes) return many(d.minutes, 'minute');
  if (d.seconds) return many(d.seconds, 'second');
  if (d.into) return `Into the ${d.into.value}`;
  return d.until ? (d.until.value === 'nosteam' ? 'Until the steam is gone' : 'Until it boils') : d.state?.value === 'off' ? 'Off' : 'On';
};

export const en: Words = {
  name: 'English',
  code: 'en-IN',
  card,
  answer,
  ui: {
    tagline: 'Tell Nani how to make chai. She does exactly what you say, and nothing more.',
    grownUps: 'For grown-ups',
    recipe: 'Your recipe', empty: 'Nothing yet. What should Nani do first?', ideas: 'Try saying', serve: 'Serve',
    album: 'Oops album', albumEmpty: 'Every silly accident you cause gets a photo here.', notFound: 'Not found yet',
    undo: 'Undo', startOver: 'Start over', close: 'Close', language: 'Language', nextOne: 'Next: laddoos. Coming soon.',
    moveUp: 'Do it earlier', moveDown: 'Do it later', takeOut: 'Take it out', sayAgain: 'Say it again', lookHere: 'Look here', notReached: 'She never got to this one',
    starExact: 'No question marks left', starFixed: 'Caused an accident, then fixed it', stars: 'stars',
    yourProgram: 'You wrote this program', yourProgramWhy: 'Every line is something you told Nani, written in Python.', keepPlaying: 'Keep playing',
    talk: 'Hold and talk', listening: 'I am listening', letGo: 'Let go when you have said it', tapAgain: 'Tap again when you have said it', talkOrType: 'Hold and talk, or type', thinking: 'Thinking', cancel: 'Cancel',
    type: 'Type instead', typeHere: 'Type what Nani should do', send: 'Tell Nani', noMic: 'The mic is blocked here. Type instead, or open this page in Chrome or Safari.',
    puzzles: 'Fix my Nani', puzzlesWhy: 'Each of these recipes is broken. Find out why, and fix it.', nextPuzzle: 'Next broken recipe', ownKitchen: 'My own recipe',
    dare: 'Dare a friend to fix this', copied: 'Link copied. Send it to a friend.', kitchens: 'What shall we cook?',
    family: "My own Nani's recipe", familyWhy: 'Ask your grandmother how she makes it. Then see what happens when somebody does exactly what she said.',
    familyVoice: 'Record her telling it', familyStop: 'She has finished', familyPhoto: 'Photo of her recipe', writtenIn: 'Written in', reading: 'Nani is reading it', familyRead: 'This is what it says', familySkipped: 'I left out what I do not know yet.', familyCook: 'Nani, cook it!',
    familyNone: 'I found no recipe in that. Try once more?', familyTrouble: 'I cannot read right now. Try again in a little while.', familyNote: 'Photograph only the page, never a face. Sarvam AI reads the photo and keeps it for up to 45 days. This game does not save it.', familyOk: 'I am the grown-up. Go on',
    yes: 'Yes', no: 'No', youSaid: 'You said', tryAgain: 'Try again',
    micTitle: 'Is a grown-up here?', micWhy: 'The mic sends what your child says to Sarvam AI, which turns it into words. This game never saves the voice or the words.', micOk: 'I am the grown-up. Turn on the mic', micNo: 'Play without the mic',
    dangerTitle: 'Tell a grown-up now', childline: 'Childline 1098', emergency: 'Emergency 112', backToGame: 'Everything is fine. Back to the game', madeWith: 'Hearing, understanding and voice by Sarvam AI',
  },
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
    fix_me: 'Somebody gave me this recipe, and something in it is wrong. Can you find it and fix it?',
    friend_broke: 'Arre! Your friend broke my recipe. Can you find what is wrong and fix it?',
    family_recipe: 'So this is how your own Nani makes it! I will do exactly what it says. If it does not say how much, go and ask her!',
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

    goal_dal: 'Now make me dal in the pressure cooker. I like it after exactly three whistles. What do I do first?',
    cooker_on_stove: 'Cooker on the stove.',
    cooker_on_table: 'Cooker on the table. If you say so.',
    lid_on: 'Lid on, shut tight.',
    lid_off: 'Lid off. Mmm, smell that!',
    lid_same: 'It already is, beta.',
    lid_on_what: 'A lid needs a cooker under it. Where is it?',
    whistled: "That's all the whistles you asked for. I stopped counting.",
    whistles_had: 'I already counted that many, so there is nothing to wait for.',
    steam_gone: 'The steam is gone. Now it is quiet.',
    refuse_steam: "It's still full of steam! I won't open it, and neither should you. Gas off, then wait for the steam to go.",
    oops_no_cooker: "Into what? There's no cooker. So it's all over the stove!",
    oops_on_lid: "The lid is shut. So it's all on top!",
    oops_no_whistle: 'I am listening for a whistle. Nothing. Still nothing...',
    oops_whistle_night: "Stop at how many? You didn't say. So I'll keep counting... all night!",
    oops_burnt: 'You said that many whistles, so I counted that many. Do you smell something?',
    oops_dry: 'Not enough water, so no steam. Only smoke!',

    taste_dal_spill: 'My dal is all over the stove. Where was the cooker?',
    taste_no_dal: 'Where is the dal? I am eating air.',
    taste_burnt: 'This dal is black! I could write on a wall with it.',
    taste_cooker_left_on: 'You told me to turn the gas on. Nobody told me to turn it off, so the dal is black!',
    taste_raw_dal: 'Crunch, crunch. This dal needed more whistles.',
    taste_lid_on: 'How do I eat it? The lid is still on!',
    taste_no_whistle: 'Zzz... hm? Did it whistle? I am still waiting at this step.',
    taste_whistle_night: 'Four thousand and one, four thousand and two... When do I stop?',
    taste_mushy: 'Very, very soft. Good for my teeth!',
    taste_no_salt: 'It works! But somebody forgot the salt.',
    taste_dal_good: 'Wah! Perfect dal. Do it again until it is time to stop: that is a loop, beta!',

    hint_cooker_start: 'Start with the cooker. Where should I put it?',
    hint_dal_spill: 'Before the dal goes in, where is the cooker? And is it open?',
    hint_no_whistle: 'A cooker only whistles with its lid on and the gas on. What is missing?',
    hint_endless_whistles: 'I need a number, or I never stop. How many whistles do I like?',
    hint_crunchy_dal: 'Look at the number of whistles. How many did I ask for?',
    hint_burnt_dal: 'Too many whistles, no water, or the gas still on? Look at each one.',
    hint_lid_on: 'First the gas goes off, then the steam goes, and only then the lid.',
    hint_no_dal: 'The cooker is missing the most important thing. What are we making?',
    goal_guests: 'Guests are here! Milk for the children, chai for the grown-ups. Tell me one rule for all four.',
    guests_served: 'Done. Only the ones you said.',
    they_have: 'They already have that. Look!',
    else_what: 'Everyone else? Other than whom? First tell me who gets what.',
    oops_to_everyone: "To whom? You didn't say. So everybody gets one!",
    oops_child_chai: 'Chai for the little ones? As you say. Look at those faces!',
    oops_baby_milk: 'Milk in a baby glass, for Dadaji? As you say!',
    taste_child_chai: 'The children got chai! If the guest is a child, what should I give?',
    taste_baby_milk: 'Dadaji is drinking milk from a baby glass! Who was the milk for?',
    taste_empty_hands: 'Some guests are sitting empty-handed. You told me nothing about them.',
    taste_guests_good: 'Wah! One rule, and every guest is happy. If this, otherwise that. Now you think like a coder, beta!',
    hint_guests_start: 'Start with the children. What do they drink?',
    hint_child_chai: 'Look at who gets the chai. Are there children among them?',
    hint_baby_milk: 'Look at who gets the milk. Is it only the children?',
    hint_empty_hands: 'The others are waiting. What should everyone else get?',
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
  dishes: {
    chai: { name: 'Chai', works: 'The chai works', broke: "I broke Nani's chai. Can you fix it?", friendBroke: "A friend broke Nani's chai. Can you fix it?" },
    cooker: { name: 'Dal', works: 'The dal works', broke: "I broke Nani's dal. Can you fix it?", friendBroke: "A friend broke Nani's dal. Can you fix it?" },
    guests: { name: 'Guests', works: 'Every guest is happy', broke: "I mixed up Nani's guests. Can you fix it?", friendBroke: "A friend mixed up Nani's guests. Can you fix it?" },
  },
  puzzles: { toddler: 'Chai for a toddler', forgot: 'Two guests got nothing', swapped: 'Milk for Dadaji', whom: 'Chai for whom?', otherwise: 'Everyone else came first', night: 'Whistles all night', raw: 'Crunchy dal', black: 'Black dal', silent: 'Not one whistle', shut: 'The cooker won\'t open', foam: 'Foam all over the kitchen', stove: 'Milk on the stove', asleep: 'Nani fell asleep', packet: 'The whole packet', crunchy: 'Crunchy chai, no cup' },
  oops: {
    no_pan: 'Milk on the stove', cold_milk: 'Waiting for cold milk', too_early: 'Lukewarm chai', endless_wait: 'Asleep standing up', gas_left_on: 'Foam everywhere',
    no_cup: 'Chai on the table', just_milk: 'Chai with no chai', no_amount: 'The whole packet', chewy: 'Crunchy chai', on_head: 'A pan for a hat',
    dal_spill: 'Dal on the stove', no_whistle: 'No whistle', endless_whistles: 'Whistles all night', crunchy_dal: 'Crunchy dal', burnt_dal: 'Black dal',
    child_chai: 'Chai for a toddler', baby_milk: 'Milk for Dadaji', empty_hands: 'Empty hands',
  },
};
