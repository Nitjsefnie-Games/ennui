import { readFileSync } from 'node:fs';
import { afterEach, expect, test, vi } from 'vitest';
import { withDraft } from '../src/core/again.ts';
import { canLookAhead } from '../src/core/evening.ts';
import { createGame } from '../src/core/game.ts';
import { COUNTS, counts, moreOf, OTHERS } from '../src/core/odds.ts';
import { read, write } from '../src/core/save.ts';
import type { Habit, HabitDraft, Life } from '../src/core/types.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';
import { sayBefore } from '../src/ui/ahead.ts';
import { canLookBack } from '../src/ui/habits.ts';
import { sayKept } from '../src/ui/promise.ts';
import { asTold, foresee, gainsOf, hasSlept, nightAhead, oddsBetween, tonight, tryCures, type Cure } from '../src/ui/odds.ts';
import { readyFor } from '../src/ui/ready.ts';
import { Session } from '../src/ui/session.ts';
import { playsWell } from './player.ts';

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

/** The night to come, for whoever has had none yet. */

const game = createGame(pastimes, twists, rooms);
const NIGHT = 8 * 3600;
const first = playsWell(game, game.begin(4), 1200);

function page(text = write({ wall: 1e12, life: first })): Session {
  vi.useFakeTimers({ now: (JSON.parse(text) as { wall: number }).wall, toFake: ['Date'] });
  vi.stubGlobal('localStorage', { getItem: () => text, setItem: () => {} });
  const session = new Session(game);
  session.foresee = (a, b) => foresee(game, session, a, b);
  return session;
}
function away(session: Session, seconds: number) {
  vi.advanceTimersByTime(seconds * 1000);
  session.catchUp();
}
function whole<T>(all: Generator<unknown, T>): T {
  for (;;) {
    const { done, value } = all.next();
    if (done) return value as T;
  }
}
const evening = (session: Session) => (JSON.parse(session.text()) as { evening: Record<number, { said?: { by: number; to: number; on?: string } | null }> }).evening;
const match = ({ habits }: Pick<Life, 'habits'>) => habits.find((h) => h.dos[0]!.key === 'light')!;
const draftOf = ({ id, name, when, ifs, dos }: Habit): HabitDraft & { id: number } => ({ id, name, when, ifs, dos });
/** A match that is only struck where it is already light. */
const spoilt = (life: Life): HabitDraft => ({ ...draftOf(match(life)), when: { p: 'ember', key: 'low' } });

test('on a first evening a number is said only of what stands out', () => {
  const odds = (by: number) => ({ better: Math.sign(by) as 1, by, changes: [] });
  expect([COUNTS, -COUNTS, COUNTS - 1, 0].map((by) => counts(odds(by)))).toEqual([true, true, false, false]);
  expect(counts({ ...odds(COUNTS), torn: true })).toBe(false);
  expect(asTold(first, odds(COUNTS - 1))).toEqual(odds(0));
  expect(asTold(first, odds(COUNTS))).toEqual(odds(COUNTS));
});

test('a word is held against the one that somebody had, by what most nights say of the two', () => {
  const change = (by: number, torn = false) => ({ better: Math.sign(by) as 1, by, changes: [], ...(torn && { torn: true as const }) });
  expect(sayBefore(change(20), '+3')).toBe('Most nights are better like that than as you had it (+3).');
  expect(sayBefore(change(-20), '+3')).toBe('Most nights are worse like that than as you had it (+3).');
  // A little more is no reason to change a word.
  expect(sayBefore(change(0), '+3')).toBe('All in all it is no better and no worse than as you had it (+3).');
  expect(sayBefore(change(0, true), '+3')).toBe('Some nights are better than as you had it (+3), and some worse.');
  // One that has no number in the list has none here.
  expect(sayBefore(change(120), '')).toBe('Most nights are better like that than as you had it.');
  // Two numbers that do not say the same as the nights on which one was held against the other: nobody is told to believe either.
  expect(sayBefore(change(20), '+4', -1)).toBe('All in all it is no better and no worse than as you had it (+4).');
  expect(sayBefore(change(20), '+15', 0)).toBe('All in all it is no better and no worse than as you had it (+15).');
  expect(sayBefore(change(20), '+3', 2)).toBe('Most nights are better like that than as you had it (+3).');
  // Whoever reads two numbers for the same thing is told whether one of them is the better one.
  expect(sayBefore(change(0), '+7', 2, ['+9', '+7'])).toBe('All in all it is no better and no worse than as you had it: +9, and +7 before, is no more than chance.');
  expect(sayBefore(change(20), '+3', 2, ['+5', '+3'])).toBe('Most nights are better like that than as you had it (+3).');
});

test('what happens more often on every one of the nights is said, and neither what does so on most of them nor what the player has not met', () => {
  const nights = (key: string, was: number[], now: number[]) => was.map((n, i) => [{ counts: { [key]: n } }, { counts: { [key]: now[i]! } }] as const);
  expect(moreOf(nights('a.b', [2, 3, 2, 1], [6, 7, 5, 6]), () => true)).toEqual({ key: 'a.b', was: 2, now: 6 });
  expect(moreOf(nights('a.b', [2, 3, 2, 1], [0, 0, 0, 0]), () => true)).toEqual({ key: 'a.b', was: 2, now: 0 });
  expect(moreOf(nights('a.b', [2, 3, 2, 1], [6, 7, 5, 1]), () => true)).toBeUndefined();
  expect(moreOf(nights('a.b', [40, 40, 40, 40], [42, 42, 42, 42]), () => true)).toBeUndefined();
  expect(moreOf(nights('a.b', [2, 3, 2, 1], [6, 7, 5, 6]), () => false)).toBeUndefined();
});

test('before anybody has been away a change is tried on the night to come, and the morning after knows what was promised of it', () => {
  const session = page();
  expect(canLookAhead(session)).toBe(true);
  expect(hasSlept(session.life)).toBe(false);
  expect(nightAhead(session)).toBe(NIGHT);
  const draft = spoilt(session.life);
  const [life, seconds] = [tonight(game, session), nightAhead(session)];
  const [was, now] = [{ life, habits: session.life.habits }, { life, habits: withDraft(session.life, draft) }];
  const odds = whole(oddsBetween(game, seconds, was, now));
  expect(odds.better).toBe(-1);
  expect(counts(odds)).toBe(true);
  expect(gainsOf(seconds, was, now)).toHaveLength(OTHERS);
  expect(session.send({ do: 'write', habit: draft })).toBe(true);
  expect(evening(session)[draft.id!]!.said).toMatchObject({ by: odds.by, to: 0, on: 'most' });
  away(session, NIGHT);
  expect(hasSlept(session.life)).toBe(true);
  expect(sayKept(1, session.tried![draft.id!]!.said!)).toMatch(/^Your change: worse by \d+, you had been told\./);
});

test('a break in the first evening is no night: the first one is still to be gone through again, and no change is held against the break', () => {
  const session = page();
  away(session, 240);
  away(session, 240);
  expect(session.night()).toBeDefined();
  session.send({ do: 'lookBack' });
  expect(canLookBack(session)).toBe(false);
  expect(nightAhead(session)).toBe(NIGHT);
  const { firsts: { 'rule:mind.again': _, ...firsts } } = session.life;
  expect(readyFor({ ...session.life, firsts }, session.night()!, {})).toBeUndefined();
  away(session, NIGHT);
  expect(canLookBack(session)).toBe(true);
  expect(nightAhead(session)).toBe(NIGHT);
});

test('it is something new once, also in a life that began before it could be found', () => {
  const { life } = read(readFileSync(new URL('./saves/v6-last-night.json', import.meta.url), 'utf8'), game.pastimes);
  expect('rule:mind.ahead' in life.firsts).toBe(false);
  const now = game.step(life, { do: 'lookBack', ahead: true });
  expect(now.wonder).toBe(life.wonder + 1);
  expect(game.step(now, { do: 'lookBack', ahead: true }).wonder).toBe(now.wonder);
});

test('on a first evening what is beside an offer goes by the same measure as what stands over its cards: a small number is none, and nothing is taken back for it', () => {
  const session = page();
  away(session, 300);
  expect([!!session.night(), hasSlept(session.life)]).toEqual([true, false]);
  const [life, seconds] = [tonight(game, session), nightAhead(session)];
  const drafts = session.life.habits.map((h): HabitDraft => ({ name: h.name, when: h.when, ifs: [], dos: [{ p: 'ember', key: 'trim', args: {} }] }));
  const heard: boolean[] = [];
  whole(tryCures(game, session, drafts.map((draft): Cure => ({ draft, other: () => {}, tell: (odds) => {
    const raw = whole(oddsBetween(game, seconds, { life, habits: session.life.habits }, { life, habits: withDraft(session.life, draft) }));
    expect(odds).toEqual(counts(raw) || raw.torn ? raw : { ...raw, better: 0, by: 0, changes: [] });
    heard.push(true);
  } }))));
  expect(heard).toHaveLength(drafts.length);
});
