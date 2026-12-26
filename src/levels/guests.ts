// Guests at the door. Teaches if and else: one rule that is right for everybody.
import { answersGuests, cleanGuests, freshGuests, hintGuests, ideasGuests, pythonGuests, runGuests, tasteGuests } from '../game/guests.ts';
import type { Level } from './level.ts';

export const guests: Level = {
  id: 'guests',
  goal: 'goal_guests',
  vocabulary: {
    actions: {
      serve: {
        means: 'give or serve a drink to guests, do, dena, pilao, दो, दे दो, पिलाओ',
        items: { milk: 'milk, doodh, दूध', chai: 'chai, tea, चाय' },
        details: { to: { type: 'choice', choices: {
          child: 'to the children, kids, little ones, if the guest is a child, bachchon ko, बच्चों को, बच्चा हो तो',
          grown: 'to the grown-ups, adults, elders, if the guest is not a child, badon ko, बड़ों को, बड़ा हो तो',
          rest: 'to everyone else, the others, the rest, otherwise, else, baaki sabko, nahin to, warna, बाक़ी सबको, नहीं तो, वरना',
          all: 'to everyone, to all the guests, sabko, सबको, सभी मेहमानों को',
        } } },
      },
    },
    sayings: [
      '"milk for the children and chai for everyone else", "if the guest is a child give milk, otherwise give chai" and "bachchon ko doodh, baaki sabko chai" are two steps: serve milk to child, then serve chai to rest.',
      '"otherwise", "else", "nahin to", "warna" and "baaki" are always rest, never grown or all.',
      '"give chai" and "chai do" with nobody named are serve chai with nothing else.',
      'The drinks are ready. "make chai" is not a step here, so the intent is unknown.',
    ],
    listenFor: {
      en: ['guests', 'guest', 'children', 'child', 'kids', 'grown-ups', 'adults', 'milk', 'chai', 'everyone', 'everyone else', 'otherwise', 'else', 'if', 'serve', 'give', 'Nani'],
      hi: ['मेहमान', 'बच्चों को', 'बच्चा', 'बड़ों को', 'बड़े', 'दूध', 'चाय', 'सबको', 'बाक़ी सबको', 'नहीं तो', 'वरना', 'अगर', 'दो', 'पिलाओ', 'नानी'],
    },
  },
  clean: cleanGuests, run: runGuests, taste: tasteGuests, hint: hintGuests, ideas: ideasGuests, answers: answersGuests, python: pythonGuests, fresh: freshGuests,
};
