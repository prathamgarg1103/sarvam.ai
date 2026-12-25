# Level 1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** a child can talk Nani through making chai on a live link, and see the steps as Python.

**Architecture:** the browser records a short clip and sends it to one server route, which asks Sarvam for the words, then for steps from a fixed list. A pure rules engine turns the list of steps into events; a live 3D stage plays the events. The AI never decides what happens.

**Tech Stack:** Next.js 16 (App Router, TypeScript), React 19, three 0.188, Node's own test runner, plain `fetch` to `https://api.sarvam.ai`. Vercel for hosting.

**Spec:** [design.md](design.md). Levels 2 to 5, the beta languages and the parent page get their own plan once Level 1 works.

## Global Constraints

- Every AI call goes to Sarvam: `saaras:v4`, `sarvam-105b-conversations`, `sarvam-prism`, `bulbul:v4-flash`. No other company's AI.
- The key is read only from `process.env.SARVAM_API_KEY`, only on the server. Never logged, never sent to the browser.
- A detail that was not said is `null` and shows as `???`. A filled detail always carries the child's own words, and those words must be in what was heard.
- What was said is never stored or logged.
- 20 seconds a recording, 200 letters typed, 60 turns a day for each visitor, plus a daily total for the site.
- Nani speaks only lines from `src/words/`. Everything she says is also written on screen.
- Nobody is ever burnt or hurt. Hot things never touch a person.
- Low-poly engine files are copies. The originals in `low-poly-nani/` are not touched.
- Chrome on Android, Safari on iPhone, and a laptop.

## Review Focus

1. The whole recipe in one breath: every step is added, in the order spoken.
2. A vague amount ("thodi si", "swaad anusaar", "a little"): counts as not said, and Nani explains that computers can't do *andaaz*.
3. "No, two spoons!" when no step takes spoons: nothing changes and she asks what it is for.
4. A tap instead of a hold, or silence: no step is added and nothing is sent.
5. Talking while Nani is still acting or speaking: she goes quiet at once and the new recording starts clean.

## Files

| File | Job |
|---|---|
| `src/game/types.ts` | `Step`, `Detail`, `Kitchen`, `GameEvent`, `Outcome`, `Tasting` |
| `src/game/world.ts` | the rules: `run`, `taste` |
| `src/game/chai.ts` | Level 1: allowed actions, accidents, hints, words to listen for, example buttons |
| `src/game/program.ts` | `toPython`, `applyEdit`, `hasGaps`, `stars` |
| `src/words/en.ts`, `src/words/hi.ts` | every line and card in one language |
| `src/server/sarvam.ts` | the four Sarvam calls, with timeouts and one retry |
| `src/server/understand.ts` | prompt, JSON shape, and the checks on the answer |
| `src/server/limits.ts` | turns per visitor and per day |
| `app/api/turn/route.ts` | sound or text in; the words, then the steps out |
| `src/client/ears.ts` | microphone |
| `src/client/voice.ts` | plays lines, reports loudness for the mouth |
| `src/stage/engine/` | copies of `core.js`, `nani.js`, cloth from `desi.js` |
| `src/stage/kitchen.ts`, `src/stage/stage.ts` | the set, and the live director |
| `src/ui/` | the screen |
| `scripts/try-sarvam.ts`, `scripts/make-voices.ts` | prove the key works; record the lines |

## Task 1: The rules of the kitchen

**Files:** create `package.json`, `tsconfig.json`, `next.config.ts`, `src/game/types.ts`, `src/game/world.ts`, `src/game/chai.ts`; test `tests/world.test.ts`

**Produces:**

```ts
type Detail = { value: number | string; words: string };
type Action = 'put' | 'pour' | 'add' | 'stir' | 'gas' | 'wait' | 'strain';
type Step = { id: string; action: Action; item?: Item; details: Record<string, Detail | null> };
type OopsId = 'no_pan' | 'cold_milk' | 'too_early' | 'endless_wait' | 'gas_left_on' | 'no_cup' | 'just_milk'   // no chai
            | 'no_amount' | 'chewy' | 'pan_on_head';                                                          // only funny
type GameEvent = { stepId: string; act: string; oops?: OopsId; line: LineId; before: Kitchen; after: Kitchen };
type Outcome = { events: GameEvent[]; kitchen: Kitchen; oops: OopsId[]; stoppedAt?: string };
type Tasting = { works: boolean; oops?: OopsId; causeStepId?: string; line: LineId };
function run(steps: Step[]): Outcome;
function taste(steps: Step[]): Tasting;
```

- [ ] Write tests: the winning recipe works with no accidents; one test per accident, each asserting its `OopsId` and the step blamed; `endless_wait` stops the program at that step; ginger, cardamom and sugar are optional; 2,000 random programs never throw and give the same outcome twice.
- [ ] Run `npm test`, see them fail. Write the rules. Run `npm test`, see them pass. Commit.

Ten accidents instead of the design's eight: "just milk" (no tea leaves) turned out to be needed, and a pan with no place to go ends up on Nani's head.

## Task 2: Steps as cards and Python

**Files:** create `src/game/program.ts`, `src/words/en.ts`, `src/words/hi.ts`; test `tests/program.test.ts`

**Produces:** `toPython(step): string`, `applyEdit(steps, edit): Step[]` with `type Edit = { kind: 'add'; steps } | { kind: 'change'; at; step } | { kind: 'remove'; at } | { kind: 'move'; from; to }`, `hasGaps(steps): boolean`, `stars({ works, steps, seenOops }): 0 | 1 | 2 | 3`, `card(step, lang): { text; gap? }`, `line(id, lang): string`

- [ ] Tests: `put("pan", on="stove")`, `pour("milk", cups=???)`, `wait(until="boiling")` exactly; every edit keeps step ids stable and never changes its input; an edit pointing past the end changes nothing; every line and card exists in both languages.
- [ ] Fail, implement, pass, commit.

## Task 3: Nani's kitchen, live

**Files:** create `src/stage/engine/*`, `src/stage/kitchen.ts`, `src/stage/stage.ts`

**Produces:** `class Stage { constructor(canvas); play(event, { speed }): Promise<void>; show(kitchen): void; mood({ pose, face, talk }): void; reset(): void; resize(): void; dispose(): void }`

- [ ] Hands follow the props: each act moves a prop along a path and the hand reaches for it. After every act the picture is set from `event.after`, so it can never drift from the rules.
- [ ] Check by eye: each of the seven actions and ten accidents, one still each. Check 30 frames a second on a phone-sized window. Commit.

## Task 4: The game without AI

**Files:** create `app/layout.tsx`, `app/page.tsx`, `src/ui/*`

- [ ] First screen (language, one line from Nani), the kitchen, step cards with Python, example buttons, Serve, stars, Oops album (kept in `localStorage`). Example buttons add stored steps, so this works with no key.
- [ ] Check by eye at 390 x 844 and 1280 x 800, with reduced motion, and with the keyboard only. Commit.

## Task 5: Understanding, on Sarvam

**Files:** create `src/server/*`, `app/api/turn/route.ts`; test `tests/understand.test.ts`, `tests/turn.test.ts`

**Produces:** `POST /api/turn`, form fields `level`, `lang`, `steps` (JSON) and either `audio` or `text`. Answers in lines of JSON: `{ heard }`, then `{ edit }` or `{ say: LineId }` or `{ ask: { line, edit } }`.

- [ ] Tests, with Sarvam replaced by canned answers: a value whose words were not heard becomes `null`; a vague amount becomes `null` and says `andaaz`; unknown actions are dropped; broken JSON is retried once, then `say_again`; 105B and Prism disagreeing gives `ask`; danger gives `tell_a_grown_up`; over the limit gives `resting`; no key gives `no_key`; nothing the child said appears in any log.
- [ ] Fail, implement, pass, commit.

## Task 6: Ears

**Files:** create `src/client/ears.ts`, `src/client/turn.ts`, `src/ui/GrownUp.tsx`; test `tests/ears.test.ts`

- [ ] Hold to talk, or tap to start and stop. Under 0.4 seconds or near-silent clips are not sent. Stops itself at 20 seconds. Blocked mic shows the typing box and "Open in Chrome or Safari". A grown-up turns the mic on once.
- [ ] Commit.

## Task 7: Nani's voice

**Files:** create `scripts/make-voices.ts`, `src/client/voice.ts`

- [ ] The script records every line in `src/words/` that has no file yet into `public/voice/<lang>/<line>.mp3`. The player falls back to text only when a file is missing.
- [ ] Commit.

## Task 8: Prove it with the real key

- [ ] `scripts/try-sarvam.ts`: Bulbul says a child's sentence, Saaras hears it, 105B and Prism read it. Print the time and cost of each. Then a phrase list in Hindi and English: 95% of steps right, no invented details.
- [ ] Fix what it finds. Commit.

## Task 9: Live link

- [ ] Deploy, set the key in the host's private settings (the owner does this), open the link, play Level 1 through, update the README. Commit and push.
