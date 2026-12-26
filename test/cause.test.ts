import { readFileSync } from 'node:fs';
import { afterEach, expect, test, vi } from 'vitest';
import { createGame, fresh } from '../src/core/game.ts';
import { nameOf } from '../src/core/habits.ts';
import type { Brief } from '../src/core/odds.ts';
import { read, write } from '../src/core/save.ts';
import type { Habit, HabitDraft } from '../src/core/types.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';
import { causeOf, liveClosely, movedAt, sayCause, sayMoved, sayShort, sayStep, shortagesIn, type Close } from '../src/ui/cause.ts';
import { answerTo } from '../src/ui/habits.ts';
import { shortLots, tellLot } from '../src/ui/many.ts';
import { findHelp, leadFrom, sayAsked, sayFound, sayHelp, weakSpots, type Weak } from '../src/ui/nobody.ts';
import { Session } from '../src/ui/session.ts';
import type { Did } from '../src/ui/why.ts';
import type { Book } from '../src/ui/worth.ts';

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

/** Where something that goes wrong comes from, and what all habits come to together: whoever writes a rule against it has to know that, and the rule itself is theirs to find. */

const game = createGame(pastimes, twists, rooms);
const brim = { p: 'ember', key: 'brim' };
function whole<T>(all: Generator<unknown, T>): T {
  for (;;) {
    const { done, value } = all.next();
    if (done) return value as T;
  }
}
/** An evening of this save without any habit that waits for the dish to brim, and ennui for another one. */
function evening(name: string): Session {
  const { life } = read(readFileSync(new URL(`./saves/${name}.json`, import.meta.url), 'utf8'), game.pastimes);
  vi.useFakeTimers({ now: 1e12, toFake: ['Date'] });
  const text = write({ wall: 1e12, life: { ...life, ennui: 100, habits: life.habits.filter((x) => x.when.key !== 'brim') } });
  vi.stubGlobal('localStorage', { getItem: () => text, setItem: () => {} });
  return new Session(game);
}
const night = (of: Partial<Brief>): Brief => ({ fared: {}, parts: {}, wrongs: { length: 0 }, counts: {}, signals: {}, unanswered: {}, came: {}, calls: {}, ...of });
const close = (of: Partial<Close>): Close => ({ lacked: {}, moved: {}, ...of });

test('something comes from another place where most of it came of what that one had sent, and where it says what that is', () => {
  const of = (sent: number, by = 'hamlet.tallow') => causeOf(game, [night({ signals: { 'ember.brim': 10 }, came: { 'ember.brim': { [by]: sent } } }), night({ signals: { 'ember.brim': 10 } })], brim);
  expect(of(10)).toBeUndefined();
  const all = (sent: number) => causeOf(game, [night({ signals: { 'ember.brim': 10 }, came: { 'ember.brim': { 'hamlet.tallow': sent } } })], brim)!;
  expect(sayCause(game, all(10))).toBe('It comes from the Hamlet.');
  expect(sayCause(game, all(7))).toBe('Most of it comes from the Hamlet.');
  expect(causeOf(game, [night({ signals: { 'ember.brim': 10 }, came: { 'ember.brim': { 'cipher.tallow': 10 } } })], brim)).toBeUndefined();
});

test('how a habit of one place does harm in another is told by what the night has seen of it, and where it has seen nothing that is said', () => {
  const put = { id: 7, when: { p: 'hamlet', key: 'elsewhere' }, dos: [{ p: 'hamlet', key: 'put', args: {} }] };
  const say = (came: Record<string, number>, did?: Partial<Did>, here?: Partial<Did>, h = put, tale = 'drowned', name = '“X”') =>
    sayStep(game, { was: { came: { 'ember.brim': came } }, why: { mostAt: () => here, did: (p: string, what: string) => (p === 'hamlet' && what === 'chandlery' && did ? new Map([[7, did]]) : undefined) } } as unknown as Book, { p: 'ember', kinds: [`ember.${tale}`] }, ['brim'], h, name);
  const made = 'It is made at the Chandlery, by whoever stands there: “X”';
  expect(say({ 'hamlet.tallow': 11 }, { n: 9, say: 'put Mirre there' })).toEqual(['What was too much came from the Hamlet 11 times. ', 'It came from the Hamlet. ', ''].map((first) => `${first}${made} put people there 9 times.`));
  expect(say({ 'hamlet.tallow': 11 }, { n: 1, say: 'put Mirre there' }).at(-1)).toBe(`${made} put Mirre there.`);
  // One that has put somebody there and taken somebody away is not said to have made it too much by the second.
  expect(say({ 'hamlet.tallow': 11 }, { n: 2, say: 'took Mirre from the Chandlery to the Field', took: { n: 1, say: '', less: '' } }).at(-1)).toBe(`${made} put people there once.`);
  // With a long name there is still room for the place that it comes from: the line has four lines of a phone.
  expect(say({ 'hamlet.tallow': 67 }, { n: 94, say: 'put Mirre there' }, undefined, put, 'drowned', '“Put the one it is about where they want to be”')[1]!.length).toBeLessThanOrEqual(160);
  // Whoever has only taken people away from there has made no more of it.
  for (const did of [undefined, { n: 4, say: 'took Mirre from the Chandlery to the Field', took: { n: 4, say: '', less: '' } }]) expect(say({ 'hamlet.tallow': 1 }, did)).toEqual(['It came from the Hamlet once, and what “X” has to do with that the night does not show.']);
  expect(say({ 'cipher.tallow': 5 }, { n: 9, say: 'put Mirre there' })).toEqual(['How “X” comes to do that in the Ember the night does not show.']);
  // Where there was none of it left it is whoever took people away from there, and what has nothing to do with it is not taken for the cause.
  const took: Partial<Did> = { n: 111, say: '', took: { n: 111, say: 'took Marl from the Chandlery to the Watch', less: '' } };
  expect(say({}, took, undefined, put, 'starved')).toEqual([`${made} took people out of the Chandlery 111 times.`]);
  for (const [did, tale] of [[took, 'blown'], [took, 'drowned'], [{ n: 9, say: 'put Mirre there' }, 'starved'], [undefined, 'starved']] as const) expect(say({}, did, undefined, put, tale)).toEqual(['How “X” comes to do that in the Ember the night does not show.']);
  // Of one that was at something here itself there is no step between, nor of one of this place.
  expect(say({ 'hamlet.tallow': 11 }, undefined, { n: 1, say: 'trimmed it' })).toEqual([]);
  expect(say({ 'hamlet.tallow': 11 }, undefined, undefined, { ...put, dos: [{ p: 'ember', key: 'feed', args: {} }], when: brim })).toEqual([]);
});

test('it is said how many habits take away from a thing and how many add to it, by what each comes to in a night', () => {
  const habit = (id: number): Habit => fresh({ name: `h${id}`, when: brim, ifs: [], dos: [{ p: 'ember', key: 'light', args: {} }] }, id, 0);
  const habits = [1, 2, 3, 4].map(habit);
  const moved = (all: Record<number, [number, number]>) => movedAt({ habits }, [close({ moved: { 'hamlet.field': all } }), close({})], 'hamlet', 'field');
  const say = (all: Record<number, [number, number]>, first?: 'put') => sayMoved(game, 'hamlet', 'field', moved(all), first);
  expect(say({ 1: [20, 0], 2: [30, 0] })).toBe('Two of your habits take people out of the Field, 25 times a night, and none puts people there.');
  // One that does both is among either, and one that hardly ever does it is not.
  expect(say({ 1: [20, 0], 3: [40, 38], 4: [0, 1] })).toBe('Two of your habits take people out of the Field, 30 times a night, and one puts people there, 19 times a night.');
  expect(say({ 1: [20, 0], 3: [0, 2] }, 'put')).toBe('One of your habits puts people there, once a night, and one takes people out of the Field, 10 times a night.');
  expect(say({})).toBe('');
  // One that rests has nothing to do with it.
  expect(movedAt({ habits: [{ ...habit(1), on: false }] }, [close({ moved: { 'hamlet.field': { 1: [9, 0] } } })], 'hamlet', 'field').takes).toEqual([]);
});

test('what is lacking for a good part of the night is said with what several habits do there, and nothing else is', () => {
  const lack = { say: 'There is no grain.', what: 'field', when: 'hungry' };
  const { life } = evening('v15-pastime-2');
  const [a, b] = life.habits.filter((x) => x.on) as [Habit, Habit];
  const of = (share: number, all: Record<number, [number, number]>) => shortagesIn(game, life, [close({ lacked: { 'hamlet.grain': { share, ...lack } }, moved: { 'hamlet.field': all } })]);
  expect(of(0.5, { [a.id]: [5, 0], [b.id]: [3, 0] }).map((x) => sayShort(game, x))).toEqual(['“There is no grain.” That is so for about half of a night like this one. Two of your habits take people out of the Field, 8 times a night, and none puts people there.']);
  expect(of(0.1, { [a.id]: [5, 0], [b.id]: [3, 0] })).toEqual([]);
  expect(of(0.5, { [a.id]: [5, 0] })).toEqual([]);
});

test('a dish that brims has something done about it where the tallow comes from, and it is said where, and never what', () => {
  const session = evening('v15-pastime-2');
  const plain = answerTo(game, session.life, brim, true)!;
  const found = whole(findHelp(game, session, plain))!;
  expect(found.there).toMatchObject({ when: brim, dos: [{ p: 'hamlet' }] });
  expect(found.draft).toEqual(plain);
  expect(found.purpose!.now).toBeLessThan(found.purpose!.was);
  let all: readonly Weak[] = [];
  whole(weakSpots(game, session, (x) => { all = x; }));
  const it = all.find((x) => x.when.key === 'brim')!;
  expect(sayHelp(game, session.life, it)).toMatch(/^It comes from the Hamlet\. .*Something can be done about it: (none|\d+), and not \d+\.$/);
  // A candle that nobody lights cannot be put out, and that is no fault of whoever lights it.
  expect(it.whose?.h?.dos[0]!.key).not.toBe('light');
  // Whoever asks is told how it is made there, and still not what to do.
  const asked = sayAsked(game, session.life, it, it.helps!);
  expect(asked).toMatch(/^It is made at the Chandlery, by whoever stands there\. (None|\d+), and not \d+, with something that can be done there\./);
  // The morning says the same by itself, and so it names the place.
  expect(sayFound(game, session.life, found)).toContain('with something that can be done in the Hamlet');
  for (const said of [sayHelp(game, session.life, it), asked, sayFound(game, session.life, found)]) expect(said.toLowerCase()).not.toContain(nameOf(game.pastimes, found.there!).toLowerCase());
  // Where nothing helps either, both have been tried.
  expect(sayHelp(game, session.life, { when: brim, plain, cause: it.cause, helps: null })).toBe('It comes from the Hamlet. Nothing that the page tried did any good, neither here nor there. Write one yourself.');
  expect(sayHelp(game, session.life, { when: brim, plain, helps: null })).toBe('Nothing that the page tried did any good. Write one yourself.');
});

test('whoever has had a few drafts turned down, and has ennui, hears what is the matter: first of what they are writing about, or else of what is lacking for longest', () => {
  const session = evening('v16-pastime-2');
  const draft = (key: string, deed: string): HabitDraft => ({ name: '', when: { p: 'ember', key }, ifs: [], dos: [{ p: 'ember', key: deed, args: {} }] });
  const says = (x: HabitDraft) => whole(leadFrom(game, session, x));
  expect([says(draft('smoke', 'trim')), says(draft('smoke', 'light')), says(draft('smoke', 'light'))]).toEqual([undefined, undefined, undefined]);
  const short = says(draft('smoke', 'feed'))!;
  expect(short.say).toMatch(/^“There is no grain\.” That is so for .* of a night like this one\. \w+ of your habits take people out of the Field, /);
  // It begins with when that is so, and says nothing of what to do about it.
  expect(short.write).toMatchObject({ when: { p: 'hamlet', key: 'hungry' }, ifs: [], dos: [] });
  const young = evening('v7-pastime-2');
  const [bare] = shortLots(game, (whole(liveClosely(game, young)), young));
  expect(bare!.write).toMatchObject({ when: { p: 'hamlet', key: 'hungry' }, dos: [] });
  const mine = says(draft('brim', 'feed'))!;
  expect(mine.say).toContain('“The dish is brimming.” It comes from the Hamlet. It is made at the Chandlery, by whoever stands there. ');
  expect(mine.write).toBeUndefined();
  session.life = { ...session.life, ennui: 0 };
  expect(says(draft('smoke', 'shield'))).toBeUndefined();
});

test('the habits that take from where something is lacking stand together on the page, with those that add to it, and after a few days in one line', () => {
  const session = evening('v16-pastime-2');
  whole(liveClosely(game, session));
  const [lot] = shortLots(game, session);
  expect(lot!.loud).toBe(true);
  expect(lot!.all).toHaveLength(2);
  expect(lot!.also!.every((x) => !lot!.all.includes(x) && /^puts \d+ there$/.test(lot!.does!.get(x.id)!))).toBe(true);
  // “Without all of them” would be said of whoever was spoken of last.
  expect(tellLot(game, session.life, lot!, undefined).does).toMatch(/^That is so for .+ of a night like this one\.$/);
  expect(tellLot(game, session.life, lot!, undefined).more).toMatch(/ The page goes through a few nights without those that take from there\.$/);
  const without = (better: -1 | 0, torn = false) => ({ minded: [], lost: [], odds: { better, by: better * 60, changes: [], ...(torn && { torn: true as const }) } });
  expect(tellLot(game, session.life, lot!, without(-1)).more).toMatch(/ Without those that take from there, most nights are worse, by 6\. (One|Some) of them ha(s|ve) to stay\.$/);
  expect(tellLot(game, session.life, lot!, without(0, true)).more).toMatch(/ Without those that take from there, some nights are better, and some worse\. They can all rest\.$/);
  expect(lot!.all.every((x) => /^takes \d+ a night(, puts \d+ there)?$/.test(lot!.does!.get(x.id)!))).toBe(true);
  // One that cannot be laid to rest is named among them, and one alone is not said to be spared.
  const [id] = lot!.all.map((x) => x.id);
  session.life = { ...session.life, habits: session.life.habits.map((x) => (x.id === id ? { ...x, nature: true as const } : x)) };
  whole(liveClosely(game, session));
  const [other] = shortLots(game, session);
  expect([other!.all.length, other!.also!.some((x) => x.id === id)]).toEqual([0, true]);
  const later = evening('v16-pastime-2');
  later.said = { short: later.life.now - 5 * 86_400 };
  whole(liveClosely(game, later));
  expect(shortLots(game, later)[0]!.loud).toBe(false);
});
