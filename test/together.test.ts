import { readdirSync, readFileSync } from 'node:fs';
import { afterEach, expect, test, vi } from 'vitest';
import { again, type Night } from '../src/core/again.ts';
import { createGame, fresh } from '../src/core/game.ts';
import { cardsHeld, mind } from '../src/core/habits.ts';
import { read, write } from '../src/core/save.ts';
import type { Odds } from '../src/core/odds.ts';
import type { Ctx, Habit, HabitDraft, Life } from '../src/core/types.ts';
import { titles } from '../src/core/vary.ts';
import type { Hamlet } from '../src/pastimes/hamlet/rules.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';
import { doesElsewhere, sayCard } from '../src/ui/habits.ts';
import { Session } from '../src/ui/session.ts';
import { sayAwake, sayTogether, sayTurned, spared } from '../src/ui/together.ts';
import { sayChoice } from '../src/ui/words.ts';
import { introduced, lostCards, Reasons, sayIdle, sayNow } from '../src/ui/why.ts';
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

test('of several left out together it is said what most nights are without them, people first, and what is odd about it', () => {
  const odds = (by: number): Odds => ({ better: Math.sign(by) as 1, by, changes: by === 0 ? [] : [{ p: 'ember', key: 'light', by, gone: false }] });
  expect(sayTogether(game, odds(-120), [], [-120])).toBe('Without it most nights are worse, by 12: less light in the Ember.');
  expect(sayTogether(game, odds(-120), [], [40, 30])).toBe('Without them most nights are worse, by 12: less light in the Ember. They make up for each other.');
  expect(sayTogether(game, odds(-120), [], [0, -5])).toContain('Any one of them could be spared. All of them cannot.');
  expect(sayTogether(game, odds(60), [], [0, -5])).toContain('It takes all of them to do harm.');
  // What is not known of one of them is not said of all.
  expect(sayTogether(game, odds(-120), [], [40, NaN])).toBe('Without them most nights are worse, by 12: less light in the Ember.');
  expect(sayTogether(game, odds(60), [{ say: 'births, 8 a night and 1 without it', good: true }], [30, 30])).toMatch(/^Births, 8 a night and 1 without them\. Without them most nights are better, by 6/);
  expect(sayTogether(game, odds(60), [{ say: 'more places in use', good: true }], [60])).toMatch(/^More places in use with it\. /);
  expect(sayTogether(game, { ...odds(0), torn: true }, [], [0, 0])).toBe('Some nights are better without them, and some worse.');
});

test('of several that rest nobody is told that they can, and then that most nights would be better with them awake', () => {
  const split = (better: number, worse: number): Odds => ({ better: 0, by: 0, torn: true, nights: 7, changes: [], split: { better: { n: better, by: 70, changes: [] }, worse: { n: worse, by: -40, changes: [] } } });
  expect(sayAwake(game, split(5, 2))).toBe('5 of 7 nights are better with them awake, and 2 are worse.');
  expect(sayAwake(game, split(2, 2))).toBe('2 of 7 nights are better with them awake, and 2 are worse.');
  expect(sayAwake(game, split(2, 5))).toBe('5 of 7 nights are worse with them awake, and 2 are better.');
  // What was said on another evening is told where it was the opposite, and nowhere else.
  expect(sayTurned({ better: 1 }, { by: -100, to: 0 })).toBe(' When that was first asked it was the other way round, worse by about 10. Those were other nights, and things have changed since.');
  expect([sayTurned({ better: 1 }, { by: 100, to: 0 }), sayTurned({ better: 0 }, { by: -100, to: 0 }), sayTurned({ better: 1 }, { by: 0, to: 0 })]).toEqual(['', '', '']);
});

test('what was said to come of waking several is known the next morning, and a save from before anybody noted that has none', () => {
  const { open, kept } = morning();
  const session = open();
  session.lay(spared(session).slice(0, 3).map((h) => h.id));
  session.keep();
  expect(JSON.parse(kept.get('ennui')!)).not.toHaveProperty('awake');
  const [lot] = session.asleep();
  expect(session.wakes(lot!, { by: -100, to: 0 })).toEqual({ by: -100, to: 0 });
  session.keep();
  const later = open();
  expect(later.wakes(later.asleep()[0]!, { by: 140, to: 9 })).toEqual({ by: -100, to: 0 });
  // Once they are awake it is forgotten, and whoever lays them to rest again hears of that evening.
  later.wake(later.asleep()[0]!);
  later.lay(lot!.map((h) => h.id));
  later.wakes(later.asleep()[0]!, { by: 5, to: 9 });
  expect(Object.values((JSON.parse(later.text()) as { awake: object }).awake)).toEqual([{ by: 5, to: 9 }]);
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

test('of habits with the same name each says what is different, the first as well', () => {
  const one: HabitDraft = { name: 'Strike a match', when: { p: 'ember', key: 'dark' }, ifs: [], dos: [{ p: 'ember', key: 'light', args: {} }] };
  const life = { ...add({ ...evening, habits: [] }, one, { ...one, ifs: [{ p: 'ember', key: 'wax', op: 'atLeast', v: 300 }] }, { ...one, when: { p: 'ember', key: 'smoke' } }, one) };
  expect([...titles(game.pastimes, life).values()]).toEqual([
    'Strike a match, every time', 'Strike a match, if the tallow is at least 3 tenths', 'Strike a match, when the wick smokes', 'Strike a match, the same again']);
  // However many are the same in every word, no name says so more than once.
  expect([...titles(game.pastimes, add({ ...evening, habits: [] }, one, one, one, one, one)).values()].slice(1)).toEqual(
    ['Strike a match, the same again', 'Strike a match, the same a third time', 'Strike a match, the same a fourth time', 'Strike a match, the same, number 5']);
});

test('where a name leaves out just what is different all of the deed stands in its place, and after a name of the player what is different', () => {
  const give = (who: string, name = 'Give an egg'): HabitDraft => ({ name, when: { p: 'bazaar', key: 'comes' }, ifs: [], dos: [{ p: 'bazaar', key: 'swap', args: { give: 'egg', who } }] });
  const { life } = read(readFileSync(new URL('./saves/v11-pastimes-3-and-6.json', import.meta.url), 'utf8'), game.pastimes);
  const names = (...all: HabitDraft[]) => [...titles(game.pastimes, add({ ...life, habits: [] }, ...all)).values()];
  expect(names(give('@it'), give('@any'))).toEqual(['Give an egg to the one it is about', 'Give an egg to whoever will take it']);
  expect(names(give('@it', 'Mine'), give('@any', 'Mine'))).toEqual(['Mine, but give an egg to the one it is about', 'Mine, but give an egg to whoever will take it']);
});

test('a name that quotes a word loses the marks around it and keeps what belongs to the word', () => {
  const put = (key: string): HabitDraft => ({ name: 'Feed it tallow', when: { p: key.split('.')[0]!, key: key.split('.')[1]! }, ifs: [], dos: [{ p: 'ember', key: 'feed', args: {} }] });
  const { hamlet } = evening.pastimes;
  const s = { ...(hamlet!.s as { calendar: object }), calendar: { ...(hamlet!.s as { calendar: object }).calendar, days: [{ who: 'Vesna' }] } };
  const life = add({ ...evening, habits: [], pastimes: { ...evening.pastimes, hamlet: { ...hamlet!, s } } }, put('ember.low'), put('hamlet.eve'));
  expect([...titles(game.pastimes, life).values()][1]).toBe('Feed it tallow, when it is the evening before Vesna’s day');
});

/** What a name can end up with that nobody understands who reads it for the first time. */
const CLUMSY = /or rather|once more|never mind|something forgotten|undefined|…|(the same [^,]+).*\1/;
test.each(readdirSync(new URL('./saves/', import.meta.url)))('every habit in %s goes by a name of its own that can be read', (save) => {
  const { life } = read(readFileSync(new URL(`./saves/${save}`, import.meta.url), 'utf8'), game.pastimes);
  const names = [...titles(game.pastimes, life).values()];
  expect(names.filter((x) => CLUMSY.test(x))).toEqual([]);
  expect(new Set(names).size).toBe(names.length);
  // What it waits for says nothing of what it does.
  const waits = new Set([...game.pastimes.values()].flatMap(({ signals }) => Object.values(signals).map((x) => x.say.toLowerCase())));
  expect(names.filter((x) => waits.has(x.toLowerCase()))).toEqual([]);
});

test('one that asks less than another of the same name is called by what it does then, and not by what it does not ask', () => {
  const one: HabitDraft = { name: 'Strike a match', when: { p: 'ember', key: 'dark' }, ifs: [{ p: 'ember', key: 'wax', op: 'atLeast', v: 300 }, { p: 'ember', key: 'force', op: 'atLeast', v: 3 }], dos: [{ p: 'ember', key: 'light', args: {} }] };
  const life = add({ ...evening, habits: [] }, one, { ...one, ifs: [] }, { ...one, ifs: one.ifs.slice(1) });
  expect([...titles(game.pastimes, life).values()]).toEqual(['Strike a match, if the tallow is at least 3 tenths', 'Strike a match, every time', 'Strike a match, also if the tallow is under 3 tenths']);
});

test('habits whose pastime has not opened yet are told apart as well', () => {
  const give = (who: string): HabitDraft => ({ name: 'Give a needle', when: { p: 'bazaar', key: 'comes' }, ifs: [], dos: [{ p: 'bazaar', key: 'swap', args: { give: 'needle', who } }] });
  const life = add({ ...evening, habits: [] }, give('@it'), give('@any'), { ...give('@any'), ifs: [{ p: 'bazaar', key: 'has', op: 'is', v: 'wool' }] });
  expect(life.pastimes.bazaar).toBeUndefined();
  const names = [...titles(game.pastimes, life).values()];
  expect(new Set(names).size).toBe(3);
});

test('where nobody knows any more what was in the way of a habit it is said what is in it now, unless that depends on whom it is called about', () => {
  const life = add({ ...evening, habits: [] });
  const candle = (lit: boolean) => ({ ...life, pastimes: { ...life.pastimes, ember: { ...life.pastimes.ember!, s: { ...(life.pastimes.ember!.s as object), lit } } } });
  const light = { p: 'ember', key: 'light', args: {} };
  expect(sayNow(game, candle(true), { id: 1 }, light)).toBe('At this moment it could not be done, because it was burning already.');
  expect(sayNow(game, candle(false), { id: 1 }, light)).toBe('At this moment it could be done.');
  expect(sayNow(game, life, { id: 1 }, { p: 'hamlet', key: 'put', args: { who: '@it', to: 'field' } })).toBe('');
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

test('what was missing when a habit could not do its work is named, with what would have done in its place', () => {
  const sends = (args: Record<string, string>): HabitDraft => ({ name: 'x', when: { p: 'hamlet', key: 'grown' }, ifs: [], dos: [{ p: 'hamlet', key: 'put', args }] });
  const life = structuredClone(add({ ...evening, habits: [] }, sends({ who: '@it', to: 'watch' }), sends({ who: 'p999', to: 'field' })));
  const s = life.pastimes.hamlet!.s as Hamlet;
  s.open = ['field', 'wood'];
  const p = Object.assign(s.people.find((x) => x.trait !== 'goat')!, { born: s.day - 9, at: 'field', wish: 'wood', hurt: 0, ill: 0, held: 0 });
  const [far, gone] = life.habits as [Habit, Habit];
  const why = new Reasons(game);
  for (const h of [far, gone]) why.stuck(h, 1, false, s, Object.create(game.look(life, 'hamlet'), { habit: { value: h.id }, subject: { value: `p${p.id}` } }) as Ctx);
  expect(why.mostly(far.id, 1)).toBe('“At the Watch” would not do just then, because there was no Watch yet. “Where they want to be” would have.');
  expect(why.mostly(gone.id, 1)).toMatch(/because they were not there any more\./);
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

test('a choice that is not to be had just now is said by itself, and not with the deed around it', () => {
  // Nobody has forgotten how to make candles, so there is no such stone on the Hill.
  const { life } = read(readFileSync(new URL('./saves/v10-pastime-2.json', import.meta.url), 'utf8'), game.pastimes);
  const s = { ...(life.pastimes.hamlet!.s as object), lost: [] };
  const card = { p: 'hamlet', key: 'put', args: { who: '@youngest', to: 'hill.candles' } };
  expect([sayChoice(game, card, 'who', s), sayChoice(game, card, 'to', s)]).toEqual(['the youngest', 'at the Hill, to read how to make candles']);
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
