import { afterEach, expect, test, vi } from 'vitest';
import { again, judge, type Night } from '../src/core/again.ts';
import { createGame } from '../src/core/game.ts';
import type { Habit } from '../src/core/types.ts';
import { write } from '../src/core/save.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { sayTurn } from '../src/ui/habits.ts';
import { Session } from '../src/ui/session.ts';
import { sayAskedShort, weighAll, type Book } from '../src/ui/worth.ts';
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

test('every habit is told what the absence would have been without it, by the same measure as a night lived again', () => {
  const session = morning();
  const run = frames();
  const left = session.left!;
  const live = (habits: readonly Habit[]): Night => {
    const nights = again(game, left, habits, session.night()!.to);
    for (;;) {
      const { done, value } = nights.next();
      if (done) return value;
    }
  };
  const book = weighAll(game, session, () => true, () => {})!;
  run();
  const was = live(left.habits);
  expect(book.worth.size).toBe(left.habits.filter((h) => h.on).length);
  for (const h of left.habits) {
    const without = live(left.habits.filter((x) => x.id !== h.id));
    const { better, p } = judge(was, without);
    expect(book.worth.get(h.id)).toMatchObject({ better, p, more: without.wrongs.length - was.wrongs.length });
    expect(book.asked.get(h.id)!.n).toBe(was.calls.filter((c) => c.h === h.id).length);
  }
  expect([...book.worth.values()].some((w) => w.better !== 0)).toBe(true);
});

test('what was worked out of an absence is kept for as long as it is the last, and goes on where it stopped', () => {
  const session = morning();
  const run = frames();
  const heard: (Habit | undefined)[] = [];
  let open = true;
  // The page is closed as soon as the first habit has been told of.
  const book = weighAll(game, session, () => open, (_: Book, h) => { heard.push(h); if (h) open = false; })!;
  run();
  expect(book.going).toBeDefined();
  open = true;
  expect(weighAll(game, session, () => open, (_: Book, h) => { heard.push(h); })).toBe(book);
  run();
  expect(book.going).toBeUndefined();
  expect(heard.filter((h) => h === undefined).length).toBe(1);
  expect(new Set(heard).size).toBe(heard.length);
});

test('a card that held a habit back is told from one that found nobody', () => {
  const session = morning();
  const run = frames();
  const book = weighAll(game, session, () => true, () => {})!;
  run();
  const asked = (name: string) => book.asked.get(book.habits.find((h) => h.name === name)!.id)!;
  const late = asked('too late');
  expect(late.n).toBeGreaterThan(late.did);
  expect(late.none).toEqual({ card: 1, n: late.n - late.did });
  expect(late.held).toBeUndefined();
});

test('a list says in a few words what was asked of a habit, and what kept it from acting', () => {
  const { life } = morning();
  const h = life.habits.find((x) => x.ifs.length > 0)!;
  const say = (asked: Parameters<typeof sayAskedShort>[3]) => sayAskedShort(game, life, h, asked);
  const [held, none] = [{ card: 1, n: 1 }, { card: h.ifs.length + 1, n: 1 }];
  expect(say({ n: 0, did: 0 })).toBe('Never asked.');
  expect(say({ n: 2, did: 2 })).toBe('Did it twice.');
  expect(say({ n: 2, did: 1, held })).toMatch(/^Did it 1 of 2 times: “if .*” held it back\.$/);
  expect(say({ n: 1, did: 0, held })).toMatch(/^“if .*” held it back once\.$/);
  expect(say({ n: 1, did: 0, none })).toBe('Asked once, and found nobody and nothing.');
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
