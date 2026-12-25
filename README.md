# nani.py

Teach Nani to make chai. She does exactly what you say and nothing more, and every instruction turns into a line of Python. For children of 8 to 13, on a phone.

Being built for the Sarvam Year-End Hackathon, 25 to 29 December 2026, in the track "Learn a New Skill". The [design](docs/design.md) says what it is meant to become.

## What works today

- **Level 1, by tapping.** English or Hindi, a live 3D kitchen, a card with a line of Python for each step, accidents, tasting, stars and the Oops album. It needs no key.
- **Still being built:** talking or typing to Nani, her recorded voice (for now she makes a short mumble and her words are on screen), and Levels 2 to 5.

## How to play

1. Pick a language.
2. Tap a sentence under "Try saying". Nani does it at once, exactly as written.
3. A card with `???` is missing something. Tap the card to complete it, move it or take it out.
4. Tap **Serve**. Nani tastes the chai and points at the step that caused the result.

One star when the chai works, one when no `???` is left, and one for causing an accident and then fixing it.

## Run it

You need [Node.js](https://nodejs.org) 22.18 or newer. In a fresh clone of this repository:

```sh
npm ci
cp .env.example .env.local   # then put your Sarvam key after SARVAM_API_KEY=
npm run dev                  # http://localhost:3210
```

Get a key from [Sarvam](https://indus.sarvam.ai/key-management). The tap version runs without one.

```sh
npm test            # the rules of the kitchen and the flow of play
npm run types       # type check
npm run build && npm start
```

`tests/understand.test.ts` and the type errors it causes are expected until the server part it tests is written.

## Where Sarvam is used

| Job | Sarvam product | Code |
|---|---|---|
| Hear the child | Saaras v4 | being built (`src/server/sarvam.ts`). The [words to listen for](src/game/chai.ts) are written |
| Turn words into steps | Sarvam 105B | being built (`src/server/understand.ts`). The [tests it must pass](tests/understand.test.ts) and [what goes back to the phone](src/talk.ts) are written |
| Sort each sentence and double-check details | Sarvam Prism | being built (`src/server/understand.ts`) |
| Nani's voice | Bulbul v4 Flash | recording is being built (`scripts/make-voices.ts`). The [player](src/client/speech.ts) is written |
| First draft of more languages | Sarvam Translate | being built |

No other company's AI runs in the game or makes its voices or translations. The AI only listens: [our own rules](src/game/world.ts) decide what happens, and Nani only says [lines written ahead](src/words/en.ts).

## Children and privacy

No login and no ads. The stars, the accident photos and the language stay on the phone. When the microphone arrives, the clip will go to Sarvam AI to be turned into words, and the game will not save the voice or the words. The page for parents is at [`/grown-ups`](app/grown-ups/page.tsx).

## What existed before the hackathon

Nani herself. The low-poly character and the code that draws her come from the author's own animated Shorts. The game, its rules, the voice and everything else are made during the five days.

The code is public to read. It has no open-source licence.
