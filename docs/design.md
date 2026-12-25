# nani.py: the design

Working name, easy to change. Written 25 December 2026 for the Sarvam Year-End Hackathon, track "Learn a New Skill".
Status: approved on 25 December 2026.

## The idea

A child tells Nani, out loud and in their own language, how to make chai. Nani does exactly what was said and nothing more. Forget to mention the gas and she stirs cold milk for ever. Each instruction also appears as a line of Python, so the child sees that they are already programming.

## Why build it

- The hard part of programming is saying every step exactly. A child can practise that by talking, long before they can type code.
- CBSE schools teach Computational Thinking and AI in Classes 3 to 8 from this school year ([outline](https://cbseacademic.nic.in/web_material/CurriculumMain27/CTAI_Pri_2026-27.pdf)). Clear step-by-step rules, if-then rules and troubleshooting are all part of it.
- Typing in Hindi or Tamil on a phone is slow for a child. Talking is not.

## Who it is for

- **Plays:** a child of 8 to 13, on a parent's phone.
- **Pays, from January:** the parent.
- **This week:** a judge, who should laugh within 30 seconds of opening the link.

## Goals for 29 December

1. From opening the link to Nani's first accident in under 30 seconds, with no login.
2. A child who has never seen it finishes Level 1 without help.
3. Nani never acts on a detail that was not said.
4. It works in Chrome on a normal Android phone and in Safari on an iPhone.
5. Every AI call, in the game and in making its voices and translations, goes to Sarvam.

**Not in December:** payments, accounts, school dashboards, app stores, free chat with Nani, typing real Python.

**It has failed, even if it works, when:**

- it feels like homework;
- the joke is on Nani. She is in on it: "Today I am a computer";
- a child is blamed for the machine's mistake;
- the AI praises a wrong answer;
- a judge meets a login, a dead microphone or a blank screen;
- the Sarvam key leaks, or the credits vanish overnight.

## How it plays

1. Nani sets a goal: "Make me one hot cup of chai."
2. The child holds the mic button and says one step or several, for up to 20 seconds.
3. The words appear, then one card for each step with its line of Python. A detail nobody said shows as `???`.
4. Nani does the new steps at once.
5. The child carries on, or fixes something: say "No, two spoons!", or tap a card to re-record, move or delete it. After a fix the kitchen resets and Nani quickly replays from the start.
6. The child taps **Serve**. Nani tastes it and points to the step that caused the result.

**Stars are the same on every level:** one when it works, one when no `???` is left, and one for causing an accident and then fixing it. Every accident found also goes into an "Oops album" (3 of 8, say), kept only on that phone.

**The first 30 seconds:** pick a language, Nani says hello in one line, and an example button shows the joke in one tap, even without a microphone. Every finished level is open from the start; nothing has to be unlocked.

```text
+----------------------------------+
| nani.py      * * -       Hindi v |
|                                  |
|       Nani in her kitchen        |
|           (live 3D)              |
|                                  |
|  "Still cold, beta. Nobody said  |
|   to turn on the gas!"           |
+----------------------------------+
| 1  Put the pan on the stove      |
|    put("pan", on="stove")        |
| 2  Pour in the milk              |
|    pour("milk", cups=???)        |
| 3  Stir it                       |
|    stir("pan")                   |
+----------------------------------+
|  Oops 3/8    ( HOLD )     Serve  |
+----------------------------------+
```

On a laptop the kitchen is on the left and the steps are on the right. Everything Nani says is also written on screen.

## The five levels

| Level | Goal | Teaches | Accidents | Python |
|---|---|---|---|---|
| 1. Chai | One hot cup of chai | Order | Eight, listed below | `gas("on")` |
| 2. Laddoos | 3 on the red plate, 2 on the blue | Exact numbers | No number: the tower grows until it falls. No plate: she balances them on her head. Wrong number: the guest counts and complains. | `place("laddoo", 3, on="red plate")` |
| 3. Cooker | Dal, gas off after 3 whistles | Repeat, wait until | No number: she waits until night. No waiting: crunchy dal. Too many whistles: black dal. | `while whistles < 3:` |
| 4. Guests | Milk for children, chai for grown-ups. One rule for four guests | If and otherwise | No "if": the toddler gets chai and pulls a face. No "otherwise": the grown-ups stand there empty-handed. Swapped: grandpa gets a baby glass of milk. | `if guest.is_child:` |
| 5. "Chai banao" | Chai for five guests, quickly | Teach a word once, use it often | Word not taught: "My computer brain doesn't know that one." Every step said again: the guests fall asleep. Taught but never used: an empty tray. | `def chai_banao():` |

In Level 5 the child's own Level 1 recipe can be dropped in with one tap. The guests' patience is counted in steps, not seconds, so slow speakers are not punished.

**Level 1 in full, because the others copy its pattern**

- Actions Nani knows: put, pour, add, stir, gas on, gas off, wait, strain.
- It works when milk or water and tea leaves are in a pan on the stove, it has boiled, the gas is off and the tea is in a cup. Sugar, ginger and stirring are optional.
- Six accidents mean no chai: milk poured with no pan; gas never turned on; served before it boils; "wait" with no end, so she falls asleep standing; gas never turned off, so foam fills the kitchen; no cup, so it lands on the table.
- Two are only funny: an amount left out, so the whole packet or jar goes in; no strainer, so the chai is chewy.

After the same accident twice, Nani gives a hint. Nobody is ever burnt or hurt. Nani also refuses anything unsafe, such as opening a hot cooker, and says why: it is the one time she does not do as she is told. Before Level 1 she says, "A real stove is only for when a grown-up is with you."

## How Nani understands

```text
child speaks -> our server -> Saaras v4   the words
                           -> 105B        the words become steps
                           -> Prism       was each detail really said?
             -> our own rules decide what happens
             -> Nani acts and speaks
```

- **The AI only listens.** 105B picks steps from the level's fixed list. For every detail it must quote the child's own words, and our code checks that those words were heard. No words, no detail.
- **"Not said" and "not sure" are different.** A detail that was not said becomes `???` and causes the accident. If 105B and Prism disagree, Nani asks, "Did you say two spoons?", with Yes and No buttons. A child never pays for a hearing mistake.
- **Our own rules judge.** They decide what happens, whether the level is passed and which step caused it. No AI marks the child.
- **Nani only says lines we wrote.** The AI never writes her words.
- **Prism also sorts each sentence:** a step, a fix, a question (she gives a hint), chatter (she gently comes back to the chai), rude words, or real danger.

## Where Sarvam is used

| Job | Sarvam product | When |
|---|---|---|
| Hear the child | Saaras v4 | every spoken turn |
| Turn words into steps | Sarvam 105B | every spoken or typed turn |
| Sort the sentence, double-check details, notice danger | Sarvam Prism | every spoken or typed turn |
| Nani's voice | Bulbul v4 Flash | recorded ahead; lines with numbers are made once, then reused |
| First draft of translations | Sarvam Translate | while building |

No other company's AI runs in the game or makes its voices or translations.

**Languages:** Hindi and English, checked by a person. Bengali, Marathi, Telugu and Tamil carry a "beta" label until a native speaker has checked them. Mixing Hindi and English is fine. The Python stays in English.

## Children, safety and privacy

- No login, names, ads or tracking. We never save a voice or what was said, and neither appears in the server's logs; we keep only daily totals. To count turns, each browser gets a random number that is thrown away after a day.
- Sarvam keeps what it is sent until the account owner sets a limit. "No retention" must be on **before** the first child speaks, because it does not clear older data.
- Sarvam's terms require a parent's consent for anyone under 18. So a grown-up turns the mic on, on a screen that says in two lines where the voice goes. This week only children whose parents have agreed will test it. A tap is not proof of consent, so before selling, the game needs a proper consent step checked by someone who knows India's data protection rules.
- If someone says they are really hurt or in danger, the game stops, Nani says to tell a grown-up now, and the screen shows Childline 1098 and emergency 112.
- Rude words are not shown or repeated. No jokes about gods, faith, caste, region or accent.

## The key, the cost and the limits

- The Sarvam key sits only on our server: in a private file that git ignores, and in the host's private settings. Never in the code, the web page or a chat.
- Estimate with GST: about 12 paise a spoken turn, ₹0.70 to ₹1.20 a level, and about ₹190 once to record the fixed lines in six languages. To be checked against real use on day one.
- Limits: 20 seconds a recording, 60 spoken turns a day for each visitor, and a daily total for the whole site so the credits outlast the judging. At a limit the example buttons still work, because they need no AI.
- The server accepts only a short recording or up to 200 typed letters for a known level, and line numbers for Nani's voice. Nobody can use it as a free voice tool.
- Sarvam's basic plan allows 60 calls a minute to 105B, enough for about 30 children at once if each speaks twice a minute.

## When something goes wrong

| Problem | What the player sees |
|---|---|
| Mic blocked, or the link opened inside Instagram or LinkedIn | A typing box, and "Open in Chrome or Safari" |
| Silence or noise | "I didn't hear you", and no step is added |
| The AI's answer is unusable | One quiet retry, then "Say it another way?" |
| Slow network | Nani cups her ear at once; after 8 seconds, a retry button |
| Sarvam is down, or a limit is reached | Example buttons keep working |
| An action she doesn't know ("call Nana") | "My computer brain doesn't know that word yet" |

**Speed goal:** Nani reacts the moment the button is let go, the words show within 1.5 seconds, and she acts within about 3. Not measured yet; it is the first thing to measure with the key.

## Ways of building it that were considered

- **A. Let the AI play Nani.** Quickest to build, but it fills gaps by itself, which is the one thing this game must never do, and it could say anything to a child.
- **B. The AI only listens, our rules act. Chosen.** More work, because every action and accident is written by hand, but it can be tested, costs little and behaves the same way every time.
- **C. Blocks with voice buttons and no language model.** Most predictable, but children would have to learn our phrases, and it is close to block-coding apps that already exist.

Also chosen: live 3D instead of ready-made clips, because steps can come in any order; and one short recording sent on release instead of live streaming, because it is simpler and keeps the key on the server.

## The parts, for the builder

- **Stage** draws Nani and the kitchen live. It starts from a copy of the existing low-poly Nani engine; the original is not touched. That engine only plays timed scripts today, so a live version of its director is new work, and so is a bigger stove table for close shots.
- **World** holds the rules: a list of steps goes in, and what happened, the result and its cause come out. No AI, clock or screen inside, so the same steps always give the same result.
- **Program** turns steps into cards and Python text.
- **Ears** handles the mic (hold to talk, or tap to start and stop) and the typing box.
- **Server** has two jobs. `turn` takes sound or text plus the current steps, and answers twice: the words first, then the new or changed steps. `say` takes a line number and returns sound.
- **Voice** plays the recorded lines and moves Nani's mouth with the loudness.
- **Levels** are five data files. **Words** is one file per language.

A step looks like this, and a detail that was not said is `null`. "Repeat", "if" and "teach" hold simple steps inside them, one level deep.

```json
{ "action": "add", "item": "sugar",
  "details": { "spoons": { "value": 2, "words": "do chammach" } } }
```

**Confirmed in Sarvam's documentation:** it accepts the recordings Android Chrome and iPhone Safari make (WebM and MP4), takes up to 50 expected words per request as hints, and can return answers in a fixed JSON shape.
**Still to prove with a real key:** speed, children's voices, and the fixed shape with our step list.

**Left to the builder:** the React framework, where the daily counts are kept, how things are animated, when exactly Nani asks "Did you say...?" (set it with the phrase test below), and the wording of her lines. The page around the kitchen uses Astryx, Hairline, Unslop, Hallmark and 21st.dev. Hosting is Vercel. Its free plan is only for personal or non-commercial use ([terms](https://vercel.com/legal/terms#4-hobby-plan)), so the site shows no price in December and moves to a paid plan before the first sale.

## Testing

1. **Rules:** for each level, tests for a winning recipe, every accident, and random steps that must never crash it.
2. **Phrases:** 100 ways of saying steps in Hindi and 100 in English, 30 in each beta language. To pass: 95% of steps right, and no invented details at all.
3. **Phones:** an Android phone, an iPhone and a laptop.
4. **Children:** three to five, with their parents' OK, by 27 December. Do they laugh? Where do they get stuck? Do they fix their own mistake?

## The days

| Day | Done by the end of it |
|---|---|
| 25 Dec | Design approved, public repo, first commit, key working, one spoken sentence turned into steps, first hackathon update sent |
| 26 Dec | Level 1 from voice to chai on a live link |
| 27 Dec | Levels 2 and 3, all Hindi and English lines recorded, children try it |
| 28 Dec | Levels 4 and 5, beta languages, parent page, phone polish |
| 29 Dec | Fixes only until noon; then video, README, submission and feedback form by 8 pm |

Every day ends with a commit, a working link and a short clip of one accident to post. If time runs short, cut Level 5 first, then Level 4, then the beta languages; cut levels show as "coming soon". Never cut Level 1's polish, the typing box, the limits or the video.

**Parent page:** one screen saying what the child practises and how it matches the CBSE outline, with a link to an outside form for the waiting list. The planned price, ₹499 a year from January, goes in the demo video and README, not on the site. No payment is taken in December.

## Needed from the owner

1. Done: a place on the hackathon's Luma list.
2. On Sarvam: "No retention" switched on, then a new key just for this game.
3. Done: a public GitHub repository. Commits use GitHub's no-reply address, so no personal email is published.
4. Done: the owner confirmed that the Nani character may be reused. The README says plainly that she existed before the hackathon.
5. On 26 December, Nani's voice picked by ear from about four samples.
6. Children to test with, and people who can check the beta languages.

## Calls made while writing this, all easy to change

The name, the ages, the three stars and the Oops album, the four beta languages, ₹499 a year, 60 turns a day, the order in which things get cut, and no open-source licence (anyone can read the code, but not reuse it).
