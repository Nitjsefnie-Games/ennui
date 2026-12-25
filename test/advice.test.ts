import { readFileSync } from 'node:fs';
import { afterEach, expect, test, vi } from 'vitest';
import { withDraft } from '../src/core/again.ts';
import { createGame, fresh } from '../src/core/game.ts';
import { ACT } from '../src/core/odds.ts';
import { read, write } from '../src/core/save.ts';
import type { Habit, HabitDraft, IfCard } from '../src/core/types.ts';
import type { Ember } from '../src/pastimes/ember/rules.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';
import { sayAtTop } from '../src/ui/answer.ts';
import { gainsOf, liveOthers, nextEve, nightAhead, tonight } from '../src/ui/odds.ts';
import { Session } from '../src/ui/session.ts';
import { judgeAll, sayVerdict, verdictOf } from '../src/ui/verdict.ts';

/** What the page tells somebody to do in the evening is still right the next morning. */

afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });
const game = createGame(pastimes, twists, rooms);
const NIGHT = 8 * 3600;
const saved = (name: string): string => readFileSync(new URL(`./saves/${name}.json`, import.meta.url), 'utf8');
function page(text: string): Session {
  vi.useFakeTimers({ now: (JSON.parse(text) as { wall: number }).wall, toFake: ['Date'] });
  vi.stubGlobal('localStorage', { getItem: () => text, setItem: () => {} });
  return new Session(game);
}
const whole = <T>(all: Generator<unknown, T>): T => { for (;;) { const { done, value } = all.next(); if (done) return value as T; } };
const candle = (when: string, key: string, ...ifs: IfCard[]): HabitDraft => ({ name: `${when} ${key}`, when: { p: 'ember', key: when }, ifs, dos: [{ p: 'ember', key, args: {} }] });
const HAND = 904;
/** A candle of beeswax that habits look after, with a strip of felt under the door that no draught gets past, and the next letter on its way, or not: that one takes the felt along. */
function felt(comes: boolean): string {
  const { life } = read(saved('v10-pastime-2'), game.pastimes);
  const { ember } = life.pastimes;
  const s = ember!.s as Ember;
  const habits = [candle('dark', 'light'), candle('smoke', 'trim'), candle('low', 'feed'), candle('half', 'light'), candle('door', 'shield', { p: 'ember', key: 'stale', op: 'under', v: 10 })].map((x, i): Habit => fresh(x, 900 + i, 0));
  const met = { ...s.met, draught: true, smoke: true, low: true, dark: true };
  const post = { ...s.post, open: 1, read: true, n: 2, has: 'felt' as const, asked: comes ? 'matches' as const : '' as const, when: life.now };
  return write({ wall: 1e12, life: { ...life, habits, nextHabit: 910, firsts: { ...life.firsts, 'rule:mind.ahead': 1 }, pastimes: { ...life.pastimes, ember: { ...ember!, s: { ...s, kind: 'bees', met, post } } } } });
}
/** What the page says of the evening is to be done, and by how much, of 1000, nights of the next morning are better for whoever has done it, each by itself. */
function advised(text: string): { x: Habit; word: string; by: number }[] {
  const session = page(text);
  whole(judgeAll(game, session, () => {}));
  return session.life.habits.flatMap((x) => {
    const v = x.on ? verdictOf(game, session, x) : undefined;
    if (v?.word !== 'rest' && v?.word !== 'change') return [];
    const then = page(text);
    if (v.word === 'rest') then.lay([x.id]);
    else then.send({ do: 'write', habit: v.way!.draft });
    vi.advanceTimersByTime(NIGHT * 1000);
    then.catchUp();
    vi.advanceTimersByTime(60_000);
    then.stir();
    then.catchUp();
    const [life, seconds, { habits }] = [tonight(game, then), nightAhead(then), then.life];
    const back = v.word === 'rest' ? habits.map((y) => (y.id === x.id ? { ...y, on: true } : y)) : withDraft(then.life, x);
    whole(liveOthers(game, seconds, [{ life, habits: back }, { life, habits }]));
    const gains = gainsOf(seconds, { life, habits: back }, { life, habits });
    return [{ x, word: v.word, by: gains.reduce((sum, by) => sum + by, 0) / gains.length }];
  });
}

test('what only holds for as long as something lies there tonight is no reason to change a habit, and that is what is said of it', () => {
  const session = page(felt(true));
  whole(judgeAll(game, session, () => {}));
  const hand = session.life.habits.find((x) => x.id === HAND)!;
  const v = verdictOf(game, session, hand)!;
  expect(v.word).toBe('leave');
  expect(sayVerdict(game, session.life, hand, v)).toMatch(/^Nights like this one are worse with it, by \d+, and those after the next morning better, by \d+\. That is no reason to change it\./);
  expect((whole(nextEve(game, session, session.life.habits)).pastimes.ember!.s as Ember).post.has).toBe('matches');
});

test('where the same is there to stay the habit is to rest', () => {
  const session = page(felt(false));
  whole(judgeAll(game, session, () => {}));
  expect(verdictOf(game, session, session.life.habits.find((x) => x.id === HAND)!)?.word).toBe('rest');
});

/** Of 40 pieces of advice in 36 saves the next morning took four back before the evening after the coming night was asked, and none since. */
test('no advice of these evenings is taken back by the next morning', () => {
  const all = [felt(true), felt(false), ...['v25-first-morning', 'v25-rewritten-since', 'v25-second-morning'].map(saved)].flatMap(advised);
  expect(all.length).toBeGreaterThan(1);
  expect(all.filter(({ by }) => by <= -ACT).map(({ x, word, by }: { x: Habit; word: string; by: number }) => `${word} ${x.name}: ${Math.round(by)}`)).toEqual([]);
});

test('what would help most is said by the names of the habits, in as many words as there is room for', () => {
  const { life } = page(felt(false));
  const x = life.habits.find((y) => y.id === HAND)!;
  const worth = { odds: { better: 0, by: 0, changes: [] }, minded: [], idle: false } as const;
  const rest = sayAtTop(game, life, x, { worth, word: 'rest', by: 60, was: 3, then: 0 });
  expect(rest[0]).toMatch(/^Better by about 6 most nights without “door shield.*”\. There is less of what went most wrong for it\.$/);
  expect(sayAtTop(game, life, x, { worth, word: 'rest', by: 60, was: 0, then: 0 })).toHaveLength(1);
  const draft = { ...x, ifs: [{ ...x.ifs[0]!, v: 2 }] };
  const change = sayAtTop(game, life, x, { worth, word: 'change', way: { at: 1, draft }, by: 60, was: 3, then: 0 });
  expect(change.at(-1)).toMatch(/^Better by about 6 most nights, with another word on “door shield.*”\.$/);
  expect(change.map((y) => y.length)).toEqual(change.map((y) => y.length).toSorted((a, b) => b - a));
});
