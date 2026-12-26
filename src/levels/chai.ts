// Level 1: one hot cup of chai. Teaches order, and saying exactly how much.
import { answers, cleanStep, ideas, LISTEN_FOR, MOST } from '../game/chai.ts';
import { toPython } from '../game/program.ts';
import { hint, newKitchen, run, taste } from '../game/world.ts';
import type { Level } from './level.ts';

const into = { type: 'choice', choices: { pan: 'into the pan', cup: 'into the cup' } } as const;
const count = (name: keyof typeof MOST, means: string) => ({ type: 'number', most: MOST[name]!, means }) as const;

export const chai: Level = {
  id: 'chai',
  goal: 'goal',
  vocabulary: {
    actions: {
      put: {
        means: 'put a thing down somewhere',
        items: { pan: 'the pan, pot, patila, bhagona, पतीला, भगोना, बर्तन', cup: 'the cup, glass, pyaala, कप, प्याला, गिलास', strainer: 'the tea strainer, sieve, chhalni, छलनी' },
        details: { on: { type: 'choice', choices: { stove: 'on the stove, on the gas, chulhe par, गैस पर, चूल्हे पर, गॅसवर', table: 'on the table or counter, mez par, मेज़ पर', cup: 'on top of the cup, कप पर' } } },
      },
      pour: {
        means: 'pour a liquid: milk or water going in, or the finished chai coming out of the pan',
        items: { milk: 'milk, doodh, दूध', water: 'water, paani, पानी', chai: 'the chai that is already in the pan, चाय' },
        details: { cups: count('cups', 'how many cups of milk or water'), into },
      },
      add: {
        means: 'add something dry',
        items: { tea: 'tea leaves, chai patti, चाय पत्ती, पत्ती', sugar: 'sugar, cheeni, shakkar, चीनी, शक्कर', ginger: 'ginger, adrak, अदरक', cardamom: 'cardamom, elaichi, इलायची' },
        details: { spoons: count('spoons', 'spoons of tea leaves or sugar only'), pieces: count('pieces', 'pieces of ginger or pods of cardamom only'), into },
      },
      stir: { means: 'stir what is in the pan, chalao, hilao, चलाओ, हिलाओ' },
      gas: { means: 'turn the gas, stove, flame or chulha on or off', details: { state: { type: 'choice', choices: { on: 'on, jalao, chalu, जलाओ, चालू', off: 'off, band karo, bujhao, बंद करो, बुझाओ' } } } },
      wait: {
        means: 'wait, ruko, रुको: until it boils, or for some time',
        details: { until: { type: 'choice', choices: { boiling: 'until it boils, ubalne tak, उबलने तक, उबाल आने तक' } }, minutes: count('minutes', 'minutes'), seconds: count('seconds', 'seconds') },
      },
      strain: { means: 'pour the chai out of the pan through the strainer, chhaan lo, छान लो', details: { into } },
    },
    sayings: [
      '"boil it", "heat it", "ubaalo", "garam karo", "उबालो" and "गरम करो" mean wait until boiling. They do not turn the gas on.',
      '"make chai", "chai banao" and "चाय बनाओ" are not one step. She does not know how to make chai, so the intent is unknown.',
      '"chai daalo" or "चाय डालो" with a cup is pour chai into the cup. "chai patti daalo" or "चाय पत्ती डालो" is add tea.',
    ],
    listenFor: LISTEN_FOR,
  },
  clean: cleanStep, run, taste, hint, ideas, answers, python: toPython, fresh: newKitchen,
};
