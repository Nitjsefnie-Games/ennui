import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { sayTale } from '../src/core/chronicle.ts';
import { createGame } from '../src/core/game.ts';
import { read } from '../src/core/save.ts';
import type { Life, Tale } from '../src/core/types.ts';
// Their parts need the rules that they belong to, which begin here.
import { pastimes } from '../src/pastimes/index.ts';
import { ways } from '../src/pastimes/hamlet/between.ts';
import { takenAway, lately } from '../src/pastimes/hamlet/moved.ts';
import { CRAFT_SAY, PLACE_SAY, type Hamlet, type Person } from '../src/pastimes/hamlet/rules.ts';
import { nears } from '../src/pastimes/hamlet/signs.ts';
import { hamletView, knowers, purpose } from '../src/pastimes/hamlet/view.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';

/** What is known of those who live there and of those who have died, before and after somebody has paid for it. */

const game = createGame(pastimes, twists, rooms);
const village = (l: Life) => l.pastimes.hamlet!.s as Hamlet;
const does = (life: Life, key: string, args: Record<string, string> = {}): Life => game.step(life, { do: 'deed', p: 'hamlet', key, args });
/** A village with nothing to answer, nobody who is about to die, and no habits. */
function town(so: (s: Hamlet) => void = () => {}): Life {
  const life = structuredClone(read(readFileSync(new URL('./saves/v10-pastime-2.json', import.meta.url), 'utf8'), game.pastimes).life);
  Object.assign(life, { habits: [], ennui: 200 });
  const s = village(life);
  Object.assign(s, { waits: '', choice: '', word: { who: 0, given: false, till: 99_999 }, grain: 900, fuel: 900 });
  for (const p of s.people) Object.assign(p, { love: 0, hate: 0, sulks: false, asked: 0, wish: p.at || 'field', hurt: 0, ill: 0, till: s.day + 90 });
  so(s);
  return life;
}
const plain = (s: Hamlet): Person[] => s.people.filter((p) => p.trait !== 'goat' && p.name !== s.soul && s.day - p.born > 8 && p.at !== '' && p.at !== 'edge');
const passes = (life: Life, days: number): Life => { for (let i = 0; i < days * 2; i++) life = game.step(life, { do: 'pass', to: life.now + 10, here: true, at: 'hamlet' }); return life; };
/** Tells it and gives back what was said of it. */
function tells(life: Life, who: number, of: number): { life: Life; said: Tale[] } {
  const after = does({ ...life, ennui: 200 }, 'tell', { who: `p${who}`, of: `p${of}` });
  return { life: after, said: after.lately.filter((t) => t.at === life.now && /^(told-|word-kept)/.test(t.kind) && !t.quiet) };
}

test('whoever is told about somebody whom a hand had put there hears of that hand, and whom they went home with has a name', () => {
  let [a, b] = [0, 0];
  let life = town((s) => {
    const [x, y] = plain(s) as [Person, Person];
    [a, b] = [x.id, y.id];
    Object.assign(x, { love: y.id, kept: true, knows: 1, since: s.day - 2, till: s.day + 1 });
    y.love = x.id;
  });
  const [name, other] = [village(life).people.find((p) => p.id === a)!, village(life).people.find((p) => p.id === b)!].map((p) => p.name) as [string, string];
  life = passes(life, 3);
  expect(village(life).dead.find((d) => d.id === a)?.seen).toMatchObject({ with: { id: b, name: other }, put: true, knew: 1 });
  // One after the other, with nothing else heard before.
  const heard = [0, 1, 2, 3, 4, 5, 6, 7].map((n) => {
    const now = structuredClone(life);
    const s = village(now);
    s.word = { who: a, given: true, till: s.day + 9 };
    const p = plain(s).find((x) => x.id !== b && x.trait !== s.dead.find((d) => d.id === a)!.trait)!;
    p.knows = 0;
    s.told['word-kept'] = [n, 0, ...Array.from({ length: 60 }, () => -1)];
    Object.assign(s.dead.find((d) => d.id === a)!, { knows: 1 });
    now.now += n;
    return sayTale(tells(now, p.id, a).said.find((t) => t.kind === 'word-kept')!, game.pastimes);
  });
  for (const x of heard) expect(x).toContain(name);
});

test('whoever has outlived the one they went home with is not said to have gone home alone, however long ago that was', () => {
  const life = town((s) => {
    const [x, y] = plain(s) as [Person, Person];
    Object.assign(x, { love: y.id, till: s.day + 6 });
    Object.assign(y, { love: x.id, till: s.day + 1 });
  });
  const [x, y] = plain(village(life)) as [Person, Person];
  const widowed = structuredClone(passes(life, 3));
  // That name has worn off the stones by now.
  village(widowed).dead = village(widowed).dead.filter((d) => d.id !== y.id);
  const { dead } = village(passes(widowed, 6));
  expect(dead.find((d) => d.id === x.id)!.seen!.left).toEqual({ id: y.id, name: y.name });
});

test('nobody hears a kept word told twice in the same words before all that are so of the dead one have been heard', () => {
  let life = town();
  const seen: string[] = [];
  const s = () => village(life);
  for (let n = 0; n < 8; n++) {
    life = structuredClone(life);
    const [old, young] = [plain(s()).at(-1)!, plain(s())[0]!];
    s().dead.unshift({ id: 5000 + n, name: 'Yarrow', at: 'field', trait: old.trait === 'why' ? 'sings' : 'why', days: 24, day: s().day, knows: 2, seen: { stood: 12, put: true, knew: 1, left: { id: 1, name: 'Quill' } } });
    Object.assign(young, { trait: 'gentle', knows: 0 });
    delete young.stories;
    s().word = { who: 5000 + n, given: true, till: s().day + 9 };
    const { life: after, said } = tells(life, young.id, 5000 + n);
    const kept = said.find((t) => t.kind === 'word-kept')!;
    seen.push(sayTale(kept, game.pastimes));
    life = passes(after, 1);
  }
  expect(new Set(seen).size).toBe(8);
});

test('of somebody who died before anybody wrote down what they were like it is told in words that go for everybody', () => {
  const life = town();
  const [d] = village(life).dead.filter((x) => x.trait && x.trait !== 'goat');
  expect(d!.seen).toBeUndefined();
  const p = plain(village(life)).find((x) => x.trait !== d!.trait && x.love === 0)!;
  const { said } = tells(life, p.id, d!.id);
  expect(said.length).toBeGreaterThan(0);
  for (const t of said) expect(sayTale(t, game.pastimes)).not.toMatch(/undefined|\bnull\b/);
});

test('all that can be told of a life reads as a sentence, whatever is known of it', () => {
  const { tales } = game.pastimes.get('hamlet')!;
  const d = { who: 'Reed', of: 'Pell', what: 'letters', at: 'the Field', with: 'Osk', left: 'Osk', foe: 'Ulf', kid: 'Una', kidIs: 1, gave: 'Una', had: 'Ulf', heard: 'Moss', stood: 'nine', moved: 'six', knew: 'four', waited: 30, days: 24, it: 'bucket', nth: 1 };
  for (const kind of ['word-kept', 'word-kept-plain', 'told-life']) {
    const all = tales[kind]!.say.map((say) => say(d));
    // What somebody knows is a sentence of its own, more often than not.
    for (const what of Object.values(CRAFT_SAY)) for (const say of tales[kind]!.say) expect(say({ ...d, what })).not.toMatch(/\b(has|have|had|took|did|came|got) (how|when|who|what|where) (?!the two)/);
    for (const x of all) expect(x).toMatch(/^[“A-Z][^{}]*[.”]$/);
    expect(all.join(' ')).not.toMatch(/undefined|NaN/);
    expect(new Set(all).size).toBe(all.length);
  }
});

test('whoever has few days left is said to, before anything is spent on them', () => {
  const life = town((s) => {
    const [x, y] = plain(s) as [Person, Person];
    s.customs = s.customs.filter((c) => c !== 'reckoning');
    x.till = s.day + 2;
    y.till = s.day + 60;
    s.asks = { ...s.asks, ever: true, who: x.id, of: s.dead[0]!.id, day: s.day };
    for (const p of [x, y]) p.trait = 'sings';
    x.trait = 'gentle';
    s.just = { day: -9, moved: [], died: [] };
  });
  const s = village(life);
  const [x, y] = plain(s) as [Person, Person];
  expect([nears(s, x), nears(s, y)]).toEqual(['could die on any day now', '']);
  expect(hamletView.describe!(life)).toContain(`${x.name} could die on any day now.`);
  const candle = ways(s, x, y, 700, 99).find((w) => w.key === 'candle');
  if (candle) expect(candle.cost).toContain(`${x.name} could die on any day now.`);
  // With the reckoning it is known to the day.
  s.customs.push('reckoning');
  expect(nears(s, x)).toBe('has 2 days left');
});

test('the Watch and the Edge say the same of whoever cannot sit still: they would get past, and nobody can learn it from them', () => {
  const life = town((s) => {
    for (const p of s.people) { p.knows = 0; if (p.trait === 'restless') p.trait = 'gentle'; }
    plain(s)[0]!.trait = 'restless';
    s.way = 2;
    for (const at of ['watch', 'edge'] as const) if (!s.open.includes(at)) s.open.push(at);
  });
  const s = village(life);
  const { name } = plain(s)[0]!;
  expect(purpose(life, 'watch')).toMatch(new RegExp(`Nobody knows how to stay awake any more\\. ${name} cannot sit still, and is awake for that reason\\.`));
  expect(knowers(s, 'edge', 700)).toBe(`${name} cannot sit still, and would not fall asleep on the way.`);
  // Somebody who has learnt it is told apart from them.
  plain(s)[1]!.knows = 2;
  expect(knowers(s, 'edge', 700)).toBe(`${plain(s)[1]!.name} can stay awake. ${name} cannot sit still, and would not fall asleep on the way.`);
});

test('where a habit has taken somebody from beside whoever a hand had put there it says from whom', () => {
  // Both are there, a third is about to die, and a habit waits for that.
  let life = town((s) => {
    const [x, y, z] = plain(s) as [Person, Person, Person];
    for (const p of s.people) if (p !== y && p.trait === y.trait) p.trait = y.trait === 'sings' ? 'why' : 'sings';
    for (const p of [x, y]) Object.assign(p, { at: p === x ? 'wood' : 'field', kept: false, held: 0, parents: [] });
    z.till = s.day + 1;
  });
  const [x, y] = plain(village(life)) as [Person, Person];
  life = does(life, 'put', { who: `p${x.id}`, to: `@by-p${y.id}` });
  life = game.step({ ...life, ennui: 200 }, { do: 'write', habit: { name: 'x', when: { p: 'hamlet', key: 'died' }, ifs: [], dos: [{ p: 'hamlet', key: 'put', args: { who: `@is-${y.trait}`, to: 'wood' } }] } });
  expect(life.habits).toHaveLength(1);
  for (let i = 0; i < 8 && village(life).people.find((p) => p.id === y.id)!.at === 'field'; i++) life = game.step(life, { do: 'pass', to: life.now + 10, here: true, at: 'hamlet' });
  expect(takenAway(village(life), false)).toMatchObject([{ p: { id: y.id }, from: 'field', to: 'wood', beside: x.name }]);
  expect(lately(village(life), false)).toContain(`You had put ${x.name} beside ${y.name}, and a habit has moved ${y.name} to ${PLACE_SAY.wood}.`);
});
