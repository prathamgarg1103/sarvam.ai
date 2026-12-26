# nani.py

Teach Nani to make chai. She does exactly what you say and nothing more, and every instruction turns into a line of Python. For children of 8 to 13, on a phone.

**[Play it](https://sarvamai-dun.vercel.app/)** · **[Watch the demo](https://sarvamai-dun.vercel.app/demo/nani-demo.mp4)** (90 seconds, in Hindi, on the live game; a test voice speaks the child's part) · **[The same demo in English](https://sarvamai-dun.vercel.app/demo/nani-demo-english.mp4)**, dubbed by Sarvam's Content Studio · **[A 40-minute lesson for teachers](docs/lesson.md)**

Being built for the Sarvam Year-End Hackathon, 25 to 29 December 2026, in the track "Learn a New Skill". The [design](docs/design.md) says what it is meant to become.

## What works today

- **Level 1, by tapping.** A live 3D kitchen, a card with a line of Python for each step, accidents, tasting, stars and the Oops album. It needs no key.
- **Talking or typing to Nani**, in your own words, when the server has a Sarvam key. Hold the mic button while you speak, or tap it once to start and once to stop.
- **Her voice**, in English and Hindi: every line she says is recorded with Sarvam's Bulbul.
- **Fix my Nani:** five broken recipes for each level, and a link that dares a friend to fix yours. The link holds only the steps, never what a child said.
- **Your own Nani's recipe.** Photograph the page, or let her tell it, and our Nani does exactly what it says. Where the real recipe says "a little sugar" the code says `spoons=???`, she puts in the whole jar, and the child has to go and ask how much. A page can be in 14 languages, and is shown in the one the child plays in. Tried so far on computer-made pages and a test voice, not yet on a real grandmother's handwriting.
- **Eleven languages** to read, hear and speak: English, Hindi, Bengali, Marathi, Telugu, Tamil, Gujarati, Kannada, Malayalam, Punjabi and Odia. The last nine are drafts that no native speaker has checked yet.
- **Three levels.** Chai teaches order and exact amounts. Dal in the pressure cooker teaches loops: "wait until 3 whistles" is a real `while whistles < 3:`, and the count goes up on the screen as the cooker whistles. She never opens a cooker that is full of steam. Guests teach `if` and `else`: milk for children, chai for grown-ups, one rule for all four. Say "give chai" without saying to whom, and the toddlers get it too.
- **Still being built:** more dishes, and a person to check each drafted language.

## Try typing these

- `put the pan on the stove`
- `pour in 2 cups of milk`
- `pour in the milk` (leave out the amount, and see the `???` appear)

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

## Where Sarvam is used

| Job | Sarvam product | Code |
|---|---|---|
| Hear the child | Saaras v4 | [`src/server/sarvam.ts`](src/server/sarvam.ts), used by the [mic button](src/ui/tell.tsx) and its [recorder](src/client/ears.ts) |
| Turn words into steps | Sarvam 105B, through Token Factory's chat completions (`/v2/chat/completions`) | [`src/server/understand.ts`](src/server/understand.ts), used by the [typing box](src/ui/tell.tsx) |
| Sort each sentence and double-check details | Sarvam Prism, through Token Factory's Decisions API (`/v2/systemone`) | [`src/server/understand.ts`](src/server/understand.ts), used by the [typing box](src/ui/tell.tsx) |
| Read a photographed recipe | Document AI | [`src/server/recipe.ts`](src/server/recipe.ts), used by the [family recipe screen](src/ui/family.tsx) |
| Tidy up a recipe told out loud, with its ums and changes of mind | Dictate | the same two files |
| Show a page in the child's language | Sarvam Translate | [`src/server/recipe.ts`](src/server/recipe.ts), while the game runs |
| Nani's voice | Bulbul v4 Flash | recorded ahead with [`scripts/make-voices.ts`](scripts/make-voices.ts), played by [`src/client/speech.ts`](src/client/speech.ts). Saaras listens back to find bad recordings |
| Nine more languages | Sarvam Translate and Sarvam 105B | [`scripts/make-language.ts`](scripts/make-language.ts) translates every text, and 105B checks each one against the Hindi written by hand. Bulbul speaks them through [`/api/voice`](src/server/voice.ts) |
| Dub the demo film from Hindi into English | Content Studio, through its Dubbing API (`/dubbing/jobs`) | the [English demo](https://sarvamai-dun.vercel.app/demo/nani-demo-english.mp4), made from the [Hindi one](https://sarvamai-dun.vercel.app/demo/nani-demo.mp4) |
| Write the lesson sheet for teachers | Cowork | [`docs/lesson.md`](docs/lesson.md), from a list of facts about the game |

No other company's AI runs in the game or makes its voices or translations. The AI only listens: [our own rules](src/game/world.ts) decide what happens, and Nani only says [lines written ahead](src/words/en.ts).

## Children and privacy

No login and no ads. The stars, the accident photos and the language stay on the phone. What is said or typed goes to Sarvam AI to be turned into steps, and the game saves neither the voice nor the words. A grown-up turns the microphone on, and says yes before the first photo of a recipe: Sarvam's Document AI keeps photos for up to [45 days](https://docs.sarvam.ai/doc-ai/resources/data-retention). The page for parents is at [`/grown-ups`](app/grown-ups/page.tsx).

## What existed before the hackathon

Nani herself. The low-poly character and the code that draws her come from the author's own animated Shorts. The game, its rules, the voice and everything else are made during the five days.

The code is public to read. It has no open-source licence.
