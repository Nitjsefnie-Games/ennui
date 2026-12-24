import { readFileSync } from 'node:fs';
import { afterEach, expect, test, vi } from 'vitest';
import { again, type Night } from '../src/core/again.ts';
import { createGame } from '../src/core/game.ts';
import { forming } from '../src/core/habits.ts';
import type { Habit, HabitDraft, Life } from '../src/core/types.ts';
import { read, write } from '../src/core/save.ts';
import { saySeen } from '../src/core/say.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';
import { sayTurn } from '../src/ui/habits.ts';
import { drawnAs, sayFared, sayNight, tallied } from '../src/ui/again.ts';
import { Session } from '../src/ui/session.ts';
import { goThrough } from '../src/ui/worth.ts';
import { playsWell } from './player.ts';

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

const game = createGame(pastimes);
const NIGHT = 8 * 3600;

/** Somebody who has played for a while, with habits enough, comes back after a night. */
function morning(): Session {
  vi.useFakeTimers({ now: 1e12, toFake: ['Date'] });
  const life = playsWell(game, game.begin(4), 1500);
  // One more that cannot do anything: what it would do is done already.
  const match = life.habits.find((h) => h.dos[0]!.key === 'light')!;
  life.habits.push({ ...structuredClone(match), id: life.nextHabit++, name: 'too late', ifs: [] });
  const kept = new Map([['ennui', write({ wall: Date.now() - NIGHT * 1000, life })]]);
  vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => kept.set(k, v) });
  return new Session(game);
}

/** Frames, one after the other, until nobody asks for another. */
function frames() {
  const waiting: (() => void)[] = [];
  vi.stubGlobal('requestAnimationFrame', (f: () => void) => waiting.push(f));
  return () => { for (let f = waiting.shift(); f; f = waiting.shift()) f(); };
}

test('what was asked of each habit in an absence is known once it has been lived again, and it is lived no second time', () => {
  const session = morning();
  const run = frames();
  let nights = 0;
  const counting = { ...game, along: (...x: Parameters<typeof game.along>) => { nights += 1; return game.along(...x); } };
  let heard = 0;
  const book = goThrough(counting, session, () => true, () => { heard += 1; })!;
  run();
  expect([nights, heard]).toEqual([1, 1]);
  for (const h of session.left!.habits) expect(book.asked.get(h.id)!.n).toBe(book.was!.calls.filter((c) => c.h === h.id).length);
  expect(goThrough(counting, session, () => true, () => {})).toBe(book);
  run();
  expect(nights).toBe(1);
});

test('a card that held a habit back is told from one that found nobody', () => {
  const session = morning();
  const run = frames();
  const book = goThrough(game, session, () => true, () => {})!;
  run();
  const asked = (name: string) => book.asked.get(book.habits.find((h) => h.name === name)!.id)!;
  const late = asked('too late');
  expect(late.n).toBeGreaterThan(late.did);
  expect(late.none).toEqual({ card: 1, n: late.n - late.did });
  expect(late.held).toBeUndefined();
});

test('habits that wait for the same thing say in which order they are asked', () => {
  const { life } = morning();
  const late = life.habits.find((h) => h.name === 'too late')!;
  const match = life.habits.find((h) => h.dos[0]!.key === 'light' && h !== late)!;
  expect(sayTurn(game, life, late)).toContain('asked after');
  expect(sayTurn(game, life, match)).toContain('asked before');
  expect(sayTurn(game, life, { name: 'x', when: match.when, ifs: [], dos: match.dos })).toContain('asked after');
  // One that leaves it be would be asked first once it is written, and says so before.
  expect(sayTurn(game, life, { name: 'x', when: match.when, ifs: [], dos: [{ p: 'mind', key: 'leave', args: {} }] })).toContain('asked before');
});

test('a habit that does nothing any more is not praised or blamed for the night: what it did before is', () => {
  const session = morning();
  const left = session.left!;
  const live = (habits: readonly Habit[]): Night => {
    const nights = again(game, left, habits, session.night()!.to);
    for (;;) {
      const { done, value } = nights.next();
      if (done) return value;
    }
  };
  const h = left.habits.find((x) => x.dos[0]!.key === 'light' && x.name !== 'too late')!;
  const never = left.habits.filter((x) => x.name !== 'too late').map((x) => (x === h ? { ...h, ifs: [{ p: 'ember', key: 'lit', op: 'is' as const, v: 'lit' }, { p: 'ember', key: 'lit', op: 'isNot' as const, v: 'lit' }] } : x));
  const was = live(left.habits.filter((x) => x.name !== 'too late'));
  expect(sayNight(game, was, live(never))).toMatch(/^Last night goes worse for it\. Worse: less light in the Ember\. Like this it never does anything\. What it did before is missed\./);
  expect(sayNight(game, live(never), was)).not.toMatch(/never does anything/);
  expect(sayNight(game, was, live(never.filter((x) => x.id !== h.id)))).not.toMatch(/never does anything/);
});

test('a night that ends as something else than it was says so', () => {
  const { fares } = game.pastimes.get('ember')!;
  expect(sayFared(fares!, [500, 500, 500])).toBe('Light, nearly all of it.');
  expect(sayFared(fares!, [900, 900, 0])).toBe('Light, nearly all of it. By the morning, dark, all of it.');
});

test('what a card saw is said in the words of the card, also between two of them', () => {
  const soil = (v: number) => saySeen(game, { p: 'hamlet', key: 'soil', op: 'atLeast', v });
  expect([soil(1000), soil(655), soil(100)]).toEqual(['black', 'thin', 'not even grey']);
  expect(saySeen(game, { p: 'ember', key: 'wax', op: 'atLeast', v: 120 })).toBe('1 tenth');
});

test('what is shown of a habit before it is paid for is what is written', () => {
  const life = playsWell(game, game.begin(4), 400);
  const spec = game.pastimes.get('ember')!;
  for (const key of ['light', 'trim', 'feed', 'shield']) {
    // With room for all of it, and with none for a superstition.
    for (const wonder of [400, 0]) {
      const ready = { ...life, wonder, ennui: 100, habits: [], tired: { [`ember.${key}`]: 9 } };
      const draft = forming(ready, spec, key);
      const made = game.step(ready, { do: 'form', p: 'ember', key }).habits.at(-1);
      expect(made && { name: made.name, when: made.when, ifs: made.ifs, dos: made.dos }, key).toEqual(draft);
    }
  }
});

test('other words are tried on an offer before it is anybody’s, and what is taken then is paid for once and is what was tried', () => {
  // A hand has just fed it.
  const life = game.step(playsWell(game, game.begin(4), 400), { do: 'deed', p: 'ember', key: 'feed' });
  const cost = 3;
  const ready = { ...life, wonder: 400, ennui: cost, habits: [], tired: { 'ember.feed': 9 } };
  const draft = forming(ready, game.pastimes.get('ember')!, 'feed')!;
  const other: HabitDraft = { ...draft, name: 'mine', when: { p: 'ember', key: 'dark' }, ifs: [{ p: 'ember', key: 'wax', op: 'atLeast', v: 300 }] };
  const now = game.step(ready, { do: 'form', p: 'ember', key: 'feed', habit: other });
  expect([now.ennui, now.tired['ember.feed'], now.habits.length]).toEqual([0, 0, 1]);
  expect(now.habits[0]).toMatchObject(other);
  // Nobody has it for less, or as something that cannot be, and then nothing has changed.
  for (const [short, habit] of [[{ ...ready, ennui: cost - 1 }, other], [ready, { ...other, when: { p: 'ember', key: 'nothing' } }], [{ ...ready, wonder: 0 }, { ...other, ifs: Array(6).fill(other.ifs[0]) }]] as [Life, HabitDraft][])
    expect(game.step(short, { do: 'form', p: 'ember', key: 'feed', habit })).toBe(short);
  // One of that number may be there already. It stays, and this is another one.
  const again = game.step({ ...now, ennui: cost, tired: { 'ember.feed': 9 }, watched: ready.watched }, { do: 'form', p: 'ember', key: 'feed', habit: { ...other, id: now.habits[0]!.id, dos: [{ p: 'ember', key: 'trim', args: {} }, ...other.dos] } });
  expect(again.habits.map((x) => x.dos[0]!.key)).toEqual(['feed', 'trim']);
});

test('whoever adds up what went wrong under two nights comes to what is said of them', () => {
  // A village that is old enough for a good many things to go wrong in it.
  const game = createGame(pastimes, twists, rooms);
  const left = read(readFileSync(new URL('./saves/v10-pastime-2.json', import.meta.url), 'utf8'), game.pastimes).life;
  const run = (habits: readonly Habit[]): Night => {
    const nights = again(game, left, habits, left.now + NIGHT);
    for (;;) { const { done, value } = nights.next(); if (done) return value; }
  };
  const { habits } = left;
  const was = run(habits);
  let more = 0;
  // Without each of them, and without any.
  for (const gone of [...habits.map((h) => [h]), habits]) {
    const nights = [was, run(habits.filter((x) => !gone.includes(x)))];
    const bad = tallied(game, nights).filter((r) => r.bad);
    if (bad.length === 0) continue;
    // Three kinds, and one row for all the others, unless there are as many of them on both nights.
    if (bad.length > 3) more += 1;
    expect(bad.every((r) => r.times.some((n) => n !== r.times[0]))).toBe(true);
    const [a, b] = nights.map((_, i) => bad.reduce((n, r) => n + r.times[i]!, 0)) as [number, number];
    expect(b - a).toBe(nights[1]!.wrongs.length - was.wrongs.length);
  }
  expect(more).toBeGreaterThan(1);
});

test('a place that has no measure of its own is drawn as one that has, and never black', () => {
  const night = { fared: { ember: [500], hamlet: [300] } };
  expect(['ember', 'understudy'].map((p) => drawnAs([night, night], p))).toEqual(['ember', 'hamlet']);
});
