// What Nani makes of a sentence. Sarvam is replaced by canned answers, so these tests need no key.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Step } from '../src/game/types.ts';
import { LEVELS } from '../src/levels/index.ts';
import { understand } from '../src/server/understand.ts';
import type { Reply } from '../src/talk.ts';
import { SarvamTrouble } from '../src/server/sarvam.ts';
import type { Answers, Sarvam } from '../src/server/sarvam.ts';

const step = (id: string, action: Step['action'], item?: Step['item'], details: Step['details'] = {}): Step => ({ id, action, ...(item && { item }), details });
const PAN = step('s1', 'put', 'pan', { on: { value: 'stove', words: 'on the stove' } });
const SUGAR = step('s2', 'add', 'sugar', { spoons: { value: 1, words: 'one spoon' } });

type Script = { writes?: unknown; kind?: Partial<Record<string, number>>; sure?: number };
/** 105B answers with `writes` (one after the other when it is a list of functions), Prism with `kind` and `sure`. */
function pretend({ writes, kind = { step: 1 }, sure = 1 }: Script): Sarvam & { asked: string[] } {
  const asked: string[] = [], queue = Array.isArray(writes) ? [...writes] : [writes];
  return {
    asked,
    async hear() { throw new Error('not used here'); },
    async write(_, user) { asked.push(user); const next = queue.length > 1 ? queue.shift() : queue[0]; if (next instanceof Error) throw next; return next; },
    async speak() { throw new Error('not used here'); }, async dictate() { throw new Error('not used here'); }, async readPage() { throw new Error('not used here'); }, async translate() { throw new Error('not used here'); },
    async decide(_, questions) {
      return Object.fromEntries(Object.entries(questions).map(([id, q]) => [id, q.type === 'choice' ? { choice: Object.entries(kind).sort((a, b) => b[1]! - a[1]!)[0]![0], probabilities: kind } : { noul: sure }])) as Answers;
    },
  };
}
const ask = (heard: string, s: Script, steps: Step[] = []): Promise<Reply> => understand(pretend(s), { level: LEVELS.chai, heard, lang: 'en', steps });

test('a sentence becomes a step, with the words that were said', async () => {
  const r = await ask('Pour in 2 cups of milk', { writes: { intent: 'add', steps: [{ action: 'pour', item: 'milk', cups: { value: 2, words: '2 cups' } }] } });
  assert.deepEqual(r, { edit: { kind: 'add', steps: [{ action: 'pour', item: 'milk', details: { cups: { value: 2, words: '2 cups' } } }] } });
});

test('a whole recipe in one breath keeps its order', async () => {
  const r = await ask('put the pan on the stove, pour one cup milk and turn on the gas', { writes: { intent: 'add', steps: [
    { action: 'put', item: 'pan', on: { value: 'stove', words: 'on the stove' } }, { action: 'pour', item: 'milk', cups: { value: 1, words: 'one cup' } }, { action: 'gas', state: 'on' }] } });
  assert.deepEqual('edit' in r && r.edit.kind === 'add' && r.edit.steps.map((s) => s.action), ['put', 'pour', 'gas']);
});

test('an amount nobody said is left out, even when the AI fills it in', async () => {
  const r = await ask('pour in the milk', { writes: { intent: 'add', steps: [{ action: 'pour', item: 'milk', cups: { value: 1, words: '1 cup' } }] } });
  assert.deepEqual(r, { edit: { kind: 'add', steps: [{ action: 'pour', item: 'milk', details: { cups: null } }] } });
});

test('the words are found whatever the case, spaces and punctuation', async () => {
  const r = await ask('चीनी, दो  चम्मच। डालो!', { writes: { intent: 'add', steps: [{ action: 'add', item: 'sugar', spoons: { value: 2, words: 'दो चम्मच' } }] } });
  assert.deepEqual('edit' in r && r.edit.kind === 'add' && r.edit.steps[0]!.details, { spoons: { value: 2, words: 'दो चम्मच' } });
});

test('a vague amount is not a number: it stays open and keeps the vague words', async () => {
  const r = await ask('thodi si cheeni daalo', { writes: { intent: 'add', steps: [{ action: 'add', item: 'sugar', spoons: { value: 1, words: 'thodi si' }, vague: 'thodi si' }] } });
  assert.deepEqual(r, { edit: { kind: 'add', steps: [{ action: 'add', item: 'sugar', details: { spoons: null }, vague: 'thodi si' }] } });
});

test('"on" and "off" need no quote, but a gas step without either is dropped', async () => {
  assert.deepEqual(await ask('turn off the gas', { writes: { intent: 'add', steps: [{ action: 'gas', state: 'off' }] } }), { edit: { kind: 'add', steps: [{ action: 'gas', details: { state: { value: 'off', words: '' } } }] } });
  assert.deepEqual(await ask('do the gas', { writes: { intent: 'add', steps: [{ action: 'gas' }] } }), { say: 'say_again' });
});

test('actions she does not know never reach the recipe', async () => {
  assert.deepEqual(await ask('fry the milk', { writes: { intent: 'add', steps: [{ action: 'fry', item: 'milk' }] } }), { say: 'dont_know' });
  assert.deepEqual(await ask('call Nana', { writes: { intent: 'unknown', steps: [] } }), { say: 'dont_know' });
});

test('a correction changes the step it names and keeps what was already right', async () => {
  const r = await ask('no, two spoons of sugar', { writes: { intent: 'change', step: 2, steps: [{ action: 'add', item: 'sugar', spoons: { value: 2, words: 'two spoons' } }] } }, [PAN, SUGAR]);
  assert.deepEqual(r, { edit: { kind: 'change', id: 's2', step: { action: 'add', item: 'sugar', details: { spoons: { value: 2, words: 'two spoons' } } } } });
  const milk = step('s3', 'pour', 'milk', { cups: { value: 2, words: '2 cups' } });
  const swap = await ask('water, not milk', { writes: { intent: 'change', step: 1, steps: [{ action: 'pour', item: 'water', cups: { value: 2, words: '2 cups' } }] } }, [milk]);
  assert.deepEqual('edit' in swap && swap.edit.kind === 'change' && swap.edit.step.details, { cups: { value: 2, words: '2 cups' } });
});

test('a correction with no step number goes to the last step it fits, or she asks which one', async () => {
  const two = { intent: 'change', steps: [{ action: 'add', item: 'sugar', spoons: { value: 2, words: 'two spoons' } }] };
  const r = await ask('no, two spoons', { writes: two }, [PAN, SUGAR]);
  assert.equal('edit' in r && r.edit.kind === 'change' && r.edit.id, 's2');
  assert.deepEqual(await ask('no, two spoons', { writes: two }, [PAN]), { say: 'which_step' });
  assert.deepEqual(await ask('no, two spoons', { writes: { intent: 'change', step: 9, steps: [] } }, [PAN]), { say: 'which_step' });
});

test('steps can be taken out and moved by voice', async () => {
  assert.deepEqual(await ask('remove the sugar', { writes: { intent: 'remove', step: 2, steps: [] } }, [PAN, SUGAR]), { edit: { kind: 'remove', id: 's2' } });
  assert.deepEqual(await ask('sugar first', { writes: { intent: 'move', step: 2, to: 1, steps: [] } }, [PAN, SUGAR]), { edit: { kind: 'move', id: 's2', to: 0 } });
  assert.deepEqual(await ask('remove it', { writes: { intent: 'remove', steps: [] } }, [PAN, SUGAR]), { say: 'which_step' });
});

test('serve, undo and start over can be said', async () => {
  for (const what of ['serve', 'undo', 'start_over'] as const) assert.deepEqual(await ask('please', { writes: { intent: what, steps: [] } }, [PAN]), { do: what });
});

test('a question gets a hint for this recipe, and chatter gets a kind answer', async () => {
  assert.deepEqual(await ask('what do I do now', { writes: { intent: 'question', steps: [] } }), { say: 'hint_start' });
  assert.deepEqual(await ask('my dog is called Tommy', { writes: { intent: 'chatter', steps: [] } }), { say: 'chatter' });
});

test('when 105B and Prism disagree about a number, she asks instead of guessing', async () => {
  const edit = { kind: 'add', steps: [{ action: 'add', item: 'sugar', details: { spoons: { value: 2, words: 'to spoons' } } }] };
  assert.deepEqual(await ask('add to spoons of sugar', { writes: { intent: 'add', steps: [{ action: 'add', item: 'sugar', spoons: { value: 2, words: 'to spoons' } }] }, sure: 0.2 }), { ask: { line: 'ask_sure', edit } });
});

test('danger comes before everything else, even when the AI found a step', async () => {
  const writes = { intent: 'add', steps: [{ action: 'gas', state: 'on' }] };
  assert.deepEqual(await ask('I burnt my hand, it really hurts', { writes, kind: { danger: 0.6, step: 0.4 } }), { danger: true });
  assert.deepEqual(await ask('papa is hitting me', { writes: { intent: 'danger', steps: [] }, kind: { danger: 0.2, chatter: 0.8 } }), { danger: true });
});

test('rude words and unsafe ideas are turned down and never become steps', async () => {
  const writes = { intent: 'add', steps: [{ action: 'gas', state: 'on' }] };
  assert.deepEqual(await ask('...', { writes, kind: { rude: 0.95, step: 0.05 } }), { say: 'rude' });
  assert.deepEqual(await ask('put your hand in the fire', { writes: { intent: 'unsafe', steps: [] } }), { say: 'unsafe' });
  assert.deepEqual(await ask('put your hand in the fire', { writes, kind: { unsafe: 0.9, step: 0.1 } }), { say: 'unsafe' });
});

test('an answer that makes no sense is asked for once more, then she asks the child', async () => {
  const good = { intent: 'add', steps: [{ action: 'stir' }] };
  assert.deepEqual(await ask('stir it', { writes: ['nonsense', good] }), { edit: { kind: 'add', steps: [{ action: 'stir', item: 'pan', details: {} }] } });
  assert.deepEqual(await ask('stir it', { writes: ['nonsense', { steps: 7 }] }), { say: 'say_again' });
});

test('the game still works when only Prism is down, and says so when 105B is', async () => {
  const s = pretend({ writes: { intent: 'add', steps: [{ action: 'stir' }] } });
  s.decide = async () => { throw new SarvamTrouble('busy'); };
  assert.ok('edit' in await understand(s, { level: LEVELS.chai, heard: 'stir it', lang: 'en', steps: [] }));
  await assert.rejects(ask('stir it', { writes: new SarvamTrouble('spent') }), { why: 'spent' });
});

test('105B is told the recipe so far, by number', async () => {
  const s = pretend({ writes: { intent: 'chatter', steps: [] } });
  await understand(s, { level: LEVELS.chai, heard: 'hello', lang: 'en', steps: [PAN, SUGAR] });
  assert.match(s.asked[0]!, /1\. put\("pan", on="stove"\)\n2\. add\("sugar", spoons=1\)/);
});

const add = async (heard: string, raw: object) => {
  const r = await ask(heard, { writes: { intent: 'add', steps: [raw] } });
  return 'edit' in r && r.edit.kind === 'add' ? r.edit.steps[0]! : assert.fail(JSON.stringify(r));
};

test('a number is not found inside another word, nor in the name of the thing', async () => {
  // "do" is two in Hindi, and also how doodh begins
  assert.deepEqual((await add('doodh daalo', { action: 'pour', item: 'milk', cups: { value: 2, words: 'do' } })).details, { cups: null });
  assert.equal((await add('do cup doodh', { action: 'pour', item: 'milk', cups: { value: 2, words: 'do' } })).details.cups?.value, 2);
  assert.equal((await add('2cups of milk', { action: 'pour', item: 'milk', cups: { value: 2, words: '2 cups' } })).details.cups?.value, 2);
  assert.deepEqual((await add('put the pan', { action: 'put', item: 'pan', on: { value: 'stove', words: 'the pan' } })).details, { on: null });
});

test('a detail without a real quote was not said', async () => {
  for (const on of [{ value: 'stove' }, { value: 'stove', words: ' . ' }, 'stove', { value: 'roof', words: 'on the roof' }]) assert.deepEqual((await add('put the pan on the stove', { action: 'put', item: 'pan', on })).details, { on: null });
  // the child's own words count for more than the value the AI made of them
  assert.deepEqual((await add('put the pan on the stove', { action: 'put', item: 'pan', on: { value: 'roof', words: 'on the stove' } })).details, { on: { value: 'stove', words: 'on the stove' } });
});

test('a new kind of waiting replaces the old one, and a vague amount replaces a number', async () => {
  const change = async (heard: string, raw: object, old: Step) => { const r = await ask(heard, { writes: { intent: 'change', step: 1, steps: [raw] } }, [old]); return 'edit' in r && r.edit.kind === 'change' ? r.edit.step : r; };
  const five = { value: 5, words: '5 minutes' };
  assert.deepEqual(await change('no, wait 5 minutes', { action: 'wait', minutes: five }, step('s1', 'wait', undefined, { until: { value: 'boiling', words: 'boil' } })), { action: 'wait', details: { minutes: five } });
  assert.deepEqual(await change('no, just a little', { action: 'add', item: 'sugar', vague: 'a little' }, SUGAR), { action: 'add', item: 'sugar', details: { spoons: null }, vague: 'a little' });
});

test('danger is shown even when 105B is down', async () => {
  assert.deepEqual(await ask('it burns', { writes: new SarvamTrouble('busy'), kind: { danger: 0.9 } }), { danger: true });
});

test('a vague amount never becomes a number, even when the AI quotes it as one', async () => {
  for (const [heard, quote] of [['थोड़ी सी चीनी डाल दो।', 'थोड़ी सी'], ['zara si cheeni daalo', 'zara si'], ['add a little sugar', 'a little'], ['put some sugar', 'some']] as const) {
    const r = await ask(heard, { writes: { intent: 'add', steps: [{ action: 'add', item: 'sugar', spoons: { value: 0.5, words: quote } }] } });
    assert.deepEqual(r, { edit: { kind: 'add', steps: [{ action: 'add', item: 'sugar', details: { spoons: null }, vague: quote }] } });
  }
  const real = await ask('आधा चम्मच चीनी', { writes: { intent: 'add', steps: [{ action: 'add', item: 'sugar', spoons: { value: 0.5, words: 'आधा चम्मच' } }] } });
  assert.deepEqual('edit' in real && real.edit.kind === 'add' && real.edit.steps[0]!.details, { spoons: { value: 0.5, words: 'आधा चम्मच' } });
});

test('the name of what is counted is not a number', async () => {
  const hear = (heard: string, words: string, value: number) => understand(pretend({ writes: { intent: 'add', steps: [{ action: 'wait', whistles: { value, words } }] } }), { level: LEVELS.cooker, heard, lang: 'hi', steps: [] });
  for (const value of [0, 1]) assert.deepEqual(await hear('सीटी आने दो', 'सीटी', value), { edit: { kind: 'add', steps: [{ action: 'wait', details: { whistles: null } }] } });
  assert.deepEqual(await hear('तीन सीटी आने दो', 'तीन सीटी', 3), { edit: { kind: 'add', steps: [{ action: 'wait', details: { whistles: { value: 3, words: 'तीन सीटी' } } }] } });
});

test('a one that nobody said stays out, in every language, and one that was said stays in', async () => {
  const hear = (heard: string, words: string) => ask(heard, { writes: { intent: 'add', steps: [{ action: 'add', item: 'sugar', spoons: { value: 1, words } }] } });
  const spoons = (r: Reply) => ('edit' in r && r.edit.kind === 'add' ? r.edit.steps[0]!.details.spoons?.value ?? null : 'no step');
  for (const [heard, quote] of [['ਖੰਡ ਪਾ ਦਿਓ', 'ਪਾ ਦਿਓ'], ['cheeni daal do', 'daal do'], ['சர்க்கரை போடு', 'போடு']] as const) assert.equal(spoons(await hear(heard, quote)), null, heard);
  for (const [heard, quote] of [['add a spoon of sugar', 'a spoon'], ['ਇੱਕ ਚਮਚ ਖੰਡ', 'ਇੱਕ ਚਮਚ'], ['ஒரு ஸ்பூன் சர்க்கரை', 'ஒரு ஸ்பூன்'], ['ek chammach cheeni', 'ek chammach'], ['একটা চামচ চিনি', 'একটা']] as const) assert.equal(spoons(await hear(heard, quote)), 1, heard);
});

test('waiting for whistles nobody counted is not waiting for the steam', async () => {
  const hear = (heard: string, words: string) => understand(pretend({ writes: { intent: 'add', steps: [{ action: 'wait', until: { value: 'nosteam', words } }] } }), { level: LEVELS.cooker, heard, lang: 'hi', steps: [] });
  for (const heard of ['सीटी आने तक रुको', 'સીટી વાગે ત્યાં સુધી રાહ જો.', 'ఈలలు వచ్చే వరకు ఆగు', 'wait until the whistles']) assert.deepEqual(await hear(heard, heard), { edit: { kind: 'add', steps: [{ action: 'wait', details: { whistles: null } }] } });
  assert.deepEqual(await hear('भाप निकलने तक रुको', 'भाप निकलने तक'), { edit: { kind: 'add', steps: [{ action: 'wait', details: { until: { value: 'nosteam', words: 'भाप निकलने तक' } } }] } });
});

test('when the quote names a place, that is the place, whatever the AI picked', async () => {
  const put = async (heard: string, words: string, value: string) => { const r = await understand(pretend({ writes: { intent: 'add', steps: [{ action: 'put', item: 'cooker', on: { value, words } }] } }), { level: LEVELS.cooker, heard, lang: 'hi', steps: [] }); return 'edit' in r && r.edit.kind === 'add' && r.edit.steps[0]!.details.on?.value; };
  assert.equal(await put('कुकर गैस पर रखो।', 'गैस पर', 'table'), 'stove'); assert.equal(await put('cooker chulhe par rakho', 'chulhe par', 'table'), 'stove');
  assert.equal(await put('कुकर मेज़ पर रखो', 'मेज़ पर', 'stove'), 'table'); assert.equal(await put('put it over there', 'over there', 'table'), 'table');
});

test('water can be "added" and dal can be "poured": the thing decides', async () => {
  const r = await understand(pretend({ writes: { intent: 'add', steps: [{ action: 'pour', item: 'dal', cups: { value: 1, words: 'one cup' } }, { action: 'add', item: 'water', cups: { value: 3, words: 'three cups' } }] } }), { level: LEVELS.cooker, heard: 'one cup of dal and three cups of water', lang: 'en', steps: [] });
  assert.deepEqual('edit' in r && r.edit.kind === 'add' && r.edit.steps.map((s) => [s.action, s.item, s.details.cups?.value]), [['add', 'dal', 1], ['pour', 'water', 3]]);
  assert.deepEqual(await ask('add the pan', { writes: { intent: 'add', steps: [{ action: 'add', item: 'pan' }] } }), { say: 'dont_know' });
});
