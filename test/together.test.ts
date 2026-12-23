import { readdirSync, readFileSync } from 'node:fs';
import { afterEach, expect, test, vi } from 'vitest';
import { again, oddity, type Night } from '../src/core/again.ts';
import { createGame, fresh } from '../src/core/game.ts';
import { cardsHeld, mind } from '../src/core/habits.ts';
import { read, write } from '../src/core/save.ts';
import type { Habit, HabitDraft, Life } from '../src/core/types.ts';
import { titles } from '../src/core/vary.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';
import { doesElsewhere, sayCard } from '../src/ui/habits.ts';
import { Session } from '../src/ui/session.ts';
import { sayJoint, sayTogether, spared } from '../src/ui/together.ts';
import { sayChoice } from '../src/ui/words.ts';
import { introduced, lostCards, Reasons, sayIdle } from '../src/ui/why.ts';
import { playsWell } from './player.ts';

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

const game = createGame(pastimes, twists, rooms);
const evening = playsWell(game, game.begin(4), 1500);
const NIGHT = 8 * 3600;

/** A page opened on this save, and what it keeps. */
function page(text: string) {
  vi.useFakeTimers({ now: 1e12, toFake: ['Date'] });
  const kept = new Map([['ennui', text]]);
  vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => kept.set(k, v) });
  return { open: () => new Session(game), kept };
}
const morning = (life: Life = evening) => page(write({ wall: 1e12 - NIGHT * 1000, life }));
function live(life: Life, habits: readonly Habit[], also?: Reasons): Night {
  const nights = again(game, life, habits, life.now + NIGHT, also);
  for (;;) {
    const { done, value } = nights.next();
    if (done) return value;
  }
}
const add = (life: Life, ...drafts: HabitDraft[]): Life => ({ ...life, habits: [...life.habits, ...drafts.map((d, i) => fresh(d, life.nextHabit + i, life.now))], nextHabit: life.nextHabit + drafts.length });

test('several habits left out together are told from the sum of each of them', () => {
  const [harm, same, good] = [{ better: 1, by: 20 }, { better: 0, by: 0 }, { better: -1, by: -30 }];
  const all = (...of: { better: number; by: number }[]) => of.map((x, i) => ({ ...x, h: i + 1 }));
  expect(oddity(all(harm, harm), { better: -1, by: -40 })).toEqual({ find: 'amends' });
  expect(oddity(all(same, same), { better: -1, by: -40 })).toEqual({ find: 'spare' });
  expect(oddity(all(same, good), { better: 1, by: 40 })).toEqual({ find: 'gang' });
  expect(oddity(all(harm, good), { better: 0, by: 0 })).toEqual({ find: 'nothing' });
  expect(oddity(all(harm, good), { better: -1, by: -10 })).toEqual({ find: 'missed', h: 2 });
  expect(oddity(all(same, harm), { better: 1, by: 8 })).toEqual({ find: 'less', h: 2 });
  expect(oddity(all(harm, harm), { better: 1, by: 40 })).toBeUndefined();
  expect(oddity(all(harm), { better: 1, by: 20 })).toBeUndefined();
});

test('two habits that make up for each other are missed only when both are gone', () => {
  const match = evening.habits.find((h) => h.dos[0]!.key === 'light')!;
  const life = add({ ...evening, habits: evening.habits.map((h) => (h === match ? { ...h, ifs: [] } : h)) }, { ...match, name: 'Another match', ifs: [] });
  const both = life.habits.filter((h) => h.dos[0]!.key === 'light');
  expect(both.length).toBe(2);
  const [was, without] = [life.habits, life.habits.filter((h) => !both.includes(h))].map((habits) => live(life, habits)) as [Night, Night];
  const none = { of: 'ember', better: 0, by: 0, changes: [], more: 0, was, without } as const;
  const said = sayTogether(game, life, was, without, both.map((h) => h.id), new Map(both.map((h) => [h.id, none])));
  expect(said).toMatch(/worse night/);
  expect(said).toMatch(/All of them cannot/);
});

test('where habits did harm one by one and are missed together, that is said beside the count of them', () => {
  const worth = (better: -1 | 0 | 1, by: number) => ({ joint: { n: 18, worth: { better, by, ...(by !== 0 && { p: 'ember' }), changes: Math.abs(by) < 10 ? [] : [{ p: 'ember', key: 'light', by, gone: false }] } } });
  expect(sayJoint(game, worth(-1, -120))).toBe('Yet with all 18 that did harm left out it goes worse by 12 (less light in the Ember). They have been making up for each other.');
  // A number is never said without what it goes by.
  expect(sayJoint(game, worth(-1, -6))).toBe('Yet with all 18 that did harm left out it goes worse by 1, going by the light. They have been making up for each other.');
  expect(sayJoint(game, worth(0, 0))).toBe('Yet with all 18 that did harm left out it comes to the same.');
  // Where leaving them out would have been right there is nothing odd about it.
  expect(sayJoint(game, worth(1, 120))).toBe('');
  expect(sayJoint(game, {})).toBe('');
});

test('what was laid to rest together can be woken together, also after the page was closed', () => {
  const { open } = morning();
  const session = open();
  const ids = spared(session).slice(0, 3).map((h) => h.id);
  session.lay(ids);
  expect(session.life.habits.filter((h) => !h.on).map((h) => h.id)).toEqual(ids);
  session.keep();
  const later = open();
  // One that was woken by itself is not asleep any more.
  later.send({ do: 'rest', id: ids[0]!, on: true });
  expect(later.asleep().map((all) => all.map((h) => h.id))).toEqual([ids.slice(1)]);
  // Another lot is woken by itself.
  later.lay(ids.slice(0, 1));
  expect(later.asleep().map((all) => all.map((h) => h.id))).toEqual([ids.slice(0, 1), ids.slice(1)]);
  later.wake(later.asleep()[1]!);
  expect(later.asleep().map((all) => all.map((h) => h.id))).toEqual([ids.slice(0, 1)]);
  later.wake(later.asleep()[0]!);
  expect(later.life.habits.every((h) => h.on)).toBe(true);
  expect(later.asleep()).toEqual([]);
});

test('as many are woken as there is room for, and the others stay together', () => {
  const session = morning().open();
  const ids = spared(session).map((h) => h.id);
  session.lay(ids);
  session.life = { ...session.life, wonder: 0 };
  session.wake(session.asleep()[0]!);
  expect(cardsHeld(session.life)).toBeLessThanOrEqual(mind(session.life));
  const left = session.asleep().flat().map((h) => h.id);
  expect(left.length).toBeGreaterThan(0);
  expect(left.length).toBeLessThan(ids.length);
});

test('a save from before anything was laid to rest together opens, and nothing is', () => {
  const text = readFileSync(new URL('./saves/v5-second-life.json', import.meta.url), 'utf8');
  expect(read(text, game.pastimes).laid).toBeUndefined();
  expect(page(text).open().asleep()).toEqual([]);
});

test('second nature and what rests already cannot be left out', () => {
  const [a, b] = evening.habits as [Habit, Habit];
  const session = morning({ ...evening, habits: evening.habits.map((h) => (h === a ? { ...h, nature: true as const } : h === b ? { ...h, on: false } : h)) }).open();
  expect(spared(session).map((h) => h.id)).toEqual(evening.habits.filter((h) => h !== a && h !== b).map((h) => h.id));
});

test('of habits with the same name all but the first say what is different', () => {
  const one: HabitDraft = { name: 'Strike a match', when: { p: 'ember', key: 'dark' }, ifs: [], dos: [{ p: 'ember', key: 'light', args: {} }] };
  const life = { ...add({ ...evening, habits: [] }, one, { ...one, ifs: [{ p: 'ember', key: 'wax', op: 'atLeast', v: 300 }] }, { ...one, when: { p: 'ember', key: 'smoke' } }, one) };
  expect([...titles(game.pastimes, life).values()]).toEqual([
    'Strike a match', 'Strike a match, if the tallow is at least 3 tenths', 'Strike a match, when the wick smokes', 'Strike a match, once more']);
});

test('habits whose pastime has not opened yet are told apart as well', () => {
  const give = (who: string): HabitDraft => ({ name: 'Give a needle', when: { p: 'bazaar', key: 'comes' }, ifs: [], dos: [{ p: 'bazaar', key: 'swap', args: { give: 'needle', who } }] });
  const life = add({ ...evening, habits: [] }, give('@it'), give('@any'), { ...give('@any'), ifs: [{ p: 'bazaar', key: 'has', op: 'is', v: 'wool' }] });
  expect(life.pastimes.bazaar).toBeUndefined();
  const names = [...titles(game.pastimes, life).values()];
  expect(new Set(names).size).toBe(3);
});

test('a habit says why it did no good: in the words of what happened, or by what was so', () => {
  const at = (when: string, key: string): HabitDraft => ({ name: key, when: { p: 'ember', key: when }, ifs: [], dos: [{ p: 'ember', key, args: {} }] });
  const life = add({ ...evening, habits: [] }, at('smoke', 'trim'), at('smoke', 'trim'), at('smoke', 'light'), at('dark', 'feed'), at('dark', 'light'));
  const why = new Reasons(game);
  const night = live(life, life.habits, why);
  const [, twice, late] = life.habits as [Habit, Habit, Habit];
  // The second of them trims what the first has left, and puts the candle out.
  const last = night.calls.findLast((c) => c.h === twice.id && c.card === 1)!;
  expect(why.at(twice.id, last.at)).toMatch(/wick/);
  expect(why.mostly(twice.id, 1, true)).toMatch(/wick/);
  expect(why.mostly(twice.id, 1, false) ?? '').not.toMatch(/nothing came of it/);
  // A match can always be struck then, and never before.
  expect(why.mostly(late.id, 1)).toBeUndefined();
  const alone = add({ ...evening, habits: [] }, at('smoke', 'light'), at('dark', 'feed'), at('dark', 'light'));
  const other = new Reasons(game);
  live(alone, alone.habits, other);
  expect(other.mostly(alone.habits[0]!.id, 1)).toBe('It could not be done, because it was burning already.');
});

test('a card that goes on about something that is gone says so, and one that cannot work is not sold without a word', () => {
  const life = add({ ...evening, habits: [] }, { name: 'x', when: { p: 'hamlet', key: 'grown' }, ifs: [], dos: [{ p: 'hamlet', key: 'put', args: { who: '@youngest', to: 'nowhere' } }] },
    { name: 'y', when: { p: 'hamlet', key: 'grown' }, ifs: [], dos: [{ p: 'hamlet', key: 'put', args: { who: '@youngest', to: 'field' } }] });
  const [gone, fine] = life.habits as [Habit, Habit];
  expect(lostCards(game, life, gone)).toEqual([1]);
  expect(lostCards(game, life, fine)).toEqual([]);
  const { name, when, ifs, dos } = gone;
  expect(sayIdle(game, life, { name, when, ifs, dos })).toMatch(/not in the \w+ now/);
  expect(sayIdle(game, life, { name, when, dos: fine.dos, ifs: [{ p: 'ember', key: 'wax', op: 'atLeast', v: 700 }, { p: 'ember', key: 'wax', op: 'under', v: 300 }] })).toMatch(/both/);
  expect(sayIdle(game, life, { name, when, ifs, dos: fine.dos })).toBe('');
  expect(sayIdle(game, life, { name, when, ifs, dos: [...fine.dos, ...fine.dos] })).toBe('');
});

test('every word on a card has its words, in a life that has not come across it, and where its pastime has not opened', () => {
  const seen = new Map<string, Set<string>>();
  const note = (key: string, values: readonly { value: string }[]) => { for (const { value } of values) (seen.get(key) ?? seen.set(key, new Set()).get(key)!).add(value); };
  const saves = readdirSync(new URL('./saves/', import.meta.url)).map((f) => read(readFileSync(new URL(`./saves/${f}`, import.meta.url), 'utf8'), game.pastimes).life);
  const fresh = new Map(pastimes.map((p) => [p.id, game.begin(4, [p.id])]));
  for (const life of [...saves, ...fresh.values()])
    for (const [p, { s }] of Object.entries(life.pastimes)) {
      const spec = game.pastimes.get(p)!;
      for (const [key, deed] of Object.entries(spec.deeds)) if (!deed.handOnly) for (const slot of deed.slots ?? []) note(`${p} ${key} ${slot.name}`, slot.options(s, true));
      for (const [key, sense] of Object.entries(spec.senses)) {
        expect(sense.say).not.toBe('');
        for (const o of sense.options?.(s) ?? []) expect(sayCard(game, life, { when: { p, key }, ifs: [{ p, key, op: 'is', v: o.value }], dos: [] }, 1)).toBe(`if ${sense.now?.(s) ?? sense.say} is ${o.say}`);
      }
    }
  expect(seen.size).toBeGreaterThan(20);
  for (const [name, values] of seen) {
    const [p, key, slot] = name.split(' ') as [string, string, string];
    const others = Object.fromEntries(game.pastimes.get(p)!.deeds[key]!.slots!.map((x) => [x.name, [...(seen.get(`${p} ${key} ${x.name}`) ?? ['nowhere'])][0]!]));
    for (const value of [...values, '@nobody'])
      for (const life of [fresh.get(p) ?? evening, { ...evening, pastimes: {} }]) {
        const card = { p, key, args: { ...others, [slot]: value } };
        const state = life.pastimes[p]?.s;
        for (const said of [sayCard(game, life, { when: { p, key }, ifs: [], dos: [card] }, 1), sayChoice(game, card, slot, state)]) expect(said, `${name} ${value}`).toMatch(/^(?!.*(…|@|undefined|\{))./);
      }
  }
});

test('a card about whoever has gone, or about a thing nobody has met, still says what it does', () => {
  const says = (p: string, key: string, args: Record<string, string>) => sayCard(game, game.begin(4, [p]), { when: { p, key }, ifs: [], dos: [{ p, key, args }] }, 1);
  expect(says('skirmish', 'tell', { who: 's3', what: 'do:hold' })).toMatch(/^tell the fourth of yours to /);
  expect(says('skirmish', 'same', { who: 's1', as: 's2' })).toBe('tell the second of yours the same as the third of yours');
  expect(says('skirmish', 'place', { who: 's4', to: 'wall' })).toBe('put the fifth of yours by the wall');
  expect(says('bazaar', 'wave', { who: '@has-goose' })).toBe('wave whoever brings a goose on');
  expect(says('bazaar', 'stow', { what: 'goose' })).toBe('put a goose under the table');
  expect(says('bazaar', 'drop', { what: 'goose' })).toBe('leave a goose on the road');
  expect(says('bazaar', 'remind', { who: '@any' })).toBe('remind whoever has owed you longest of what they owe');
});

test('whoever is named in a line about somewhere else is introduced once', () => {
  const tale = { at: 0, p: 'hamlet', kind: 'x', d: { who: 'Dov', at: 'the Field' }, w: 5, h: 0, card: 0 };
  expect(introduced(tale, 'Dov went to the Field, and Dov stands there.')).toBe('A certain Dov went to the Field, and Dov stands there.');
  expect(introduced(tale, 'It was Dov.')).toBe('It was a certain Dov.');
});

test('what a habit does already at another time is not offered as a new one', () => {
  const life = createGame(pastimes).begin(1);
  const shield = (key: string, id: number): Habit => fresh({ name: key, when: { p: 'ember', key }, ifs: [], dos: [{ p: 'ember', key: 'shield', args: {} }] }, id, 0);
  const wanted = shield('draught', 9);
  const door = shield('door', 1);
  expect(doesElsewhere({ ...life, habits: [door] }, wanted)).toBe(door);
  // One that waits for the same is told of as itself, and one that rests does nothing.
  for (const habits of [[], [shield('draught', 2)], [{ ...door, on: false }]]) expect(doesElsewhere({ ...life, habits }, wanted)).toBeUndefined();
});
