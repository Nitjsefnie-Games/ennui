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
import { canLookBack } from '../src/ui/habits.ts';
import { sayPromised } from '../src/ui/morning.ts';
import { allOthers, Fishing, foreseenAhead, gainsSoFar, hasSlept, nightAhead, oddsBetween, sayAhead, sayDecides, tonight, tryCures, whatDecides, type Cure } from '../src/ui/odds.ts';
import { readyFor } from '../src/ui/ready.ts';
import { Session } from '../src/ui/session.ts';
import { foresee } from '../src/ui/worth.ts';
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
  session.foresee = (a, b) => foreseenAhead(game, session, a, b) ?? foresee(game, session, a, b);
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

test('on a first evening a number is said only of what stands out, and nobody is promised less than that', () => {
  const odds = (by: number) => ({ better: Math.sign(by) as 1, by, changes: [{ p: 'ember', key: 'light', by, gone: false }] });
  expect([COUNTS, -COUNTS, COUNTS - 1, 0].map((by) => counts(odds(by)))).toEqual([true, true, false, false]);
  expect(counts({ ...odds(COUNTS), torn: true })).toBe(false);
  expect(sayAhead(game, odds(120), [100, 140, 120], 'ember')).toBe('Most of these nights go better for it, by about 12 (more light).');
  for (const gains of [[0, 0, 0, 0], [30, 30, 10, -40], [30, 30, 10, -400]]) expect(sayAhead(game, odds(30), gains)).not.toMatch(/\d/);
  // After a night there is one measure, wherever it is told: what is beside an offer stands over its cards as well.
  expect(sayAhead(game, odds(-45), [-45, -45, -45], 'ember', true)).toBe('Most of these nights go worse for it, by about 5 (less light).');
  expect(sayAhead(game, { ...odds(0), torn: true }, [30, 0, -30], 'ember', true)).toBe('These nights go either way. Nobody can say what it will do.');
  expect(sayAhead(game, odds(0), [0, 0, 0, 0], 'ember', true, 'Births: 4 a night, and not 2.')).not.toContain('no difference');
  // What a change does is not argued away by its having no number.
  expect(sayAhead(game, odds(0), [10, -10, 20, 0], 'ember', false, 'Births: 40 a night, and not 22.')).toBe('Births: 40 a night, and not 22. All in all that makes no better night and no worse, only another one.');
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
  whole(allOthers(game, seconds, [was, now]));
  expect(gainsSoFar(seconds, was, now)).toHaveLength(OTHERS);
  expect(session.send({ do: 'write', habit: draft })).toBe(true);
  expect(evening(session)[draft.id!]!.said).toMatchObject({ by: odds.by, to: 0, on: 'most' });
  away(session, NIGHT);
  expect(hasSlept(session.life)).toBe(true);
  expect(sayPromised(game, session.tried![draft.id!]!.said!)).toMatch(/^ It was to be worse by about \d+ \(less light\)\.$/);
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

test('it is said of a card once, after five different words of which none mattered, and never where one did', () => {
  const [little, much] = [{ better: 1 as const, by: COUNTS - 1, changes: [] }, { better: -1 as const, by: -COUNTS, changes: [] }];
  const fishing = new Fishing();
  // The same word over again is no other word.
  for (const word of ['a', 'b', 'a', 'c', 'd']) expect(fishing.note(1, word, little)).toBeUndefined();
  expect([fishing.isDue(1, 'd'), fishing.isDue(1, 'e'), fishing.isDue(2, 'e'), fishing.isDue(undefined, 'e')]).toEqual([false, true, false, false]);
  expect(fishing.note(1, 'e', little)).toBe(5);
  // Whoever went on before it was all known is told with the next word.
  expect(fishing.note(1, 'f', little)).toBe(6);
  fishing.settle(1);
  expect(fishing.note(1, 'g', little)).toBeUndefined();
  for (const word of ['a', 'b', 'c', 'd']) fishing.note(2, word, little);
  expect(fishing.note(2, 'e', much)).toBeUndefined();
  expect(fishing.note(2, 'f', little)).toBeUndefined();
});

test('whoever has tried enough words is told what the whole habit is worth, and which card of it decides', () => {
  const session = page();
  // It is held back by a card that lets everything through, and by nothing else.
  const h = { ...draftOf(match(session.life)), ifs: [{ p: 'ember', key: 'wax', op: 'atLeast' as const, v: 100 }] };
  session.send({ do: 'write', habit: h });
  const all = whole(whatDecides(game, session, h));
  expect(all.without.better).toBe(-1);
  expect(sayDecides(all, 1, () => 'x')).toMatch(/^(Without the whole habit most nights go worse, by about \d+|What matters is that there is such a card)/);
  const { without } = all;
  const card = { at: 1, odds: { ...without, by: -120 } };
  expect(sayDecides({ without: { ...without, by: -400 }, card }, 0, (at) => `card ${at}`)).toBe('Without the whole habit most nights go worse, by about 40. What decides in it is “card 1”.');
  expect(sayDecides({ without: { ...without, by: -400 }, card }, 1, () => '')).toBe('What matters is that there is such a card: without it most nights go worse, by about 12.');
  expect(sayDecides({ without: { better: 0, by: 0, changes: [] }, more: 'Births: 4 a night, and not 2.' }, 0, () => '')).toBe('Nor does the habit itself. Without it, births: 4 a night, and not 2.');
  // One that nothing calls is worth nothing, and none of its cards is asked.
  const idle = { ...h, ifs: [{ p: 'ember', key: 'wax', op: 'under' as const, v: 100 }], when: { p: 'ember', key: 'low' } };
  session.send({ do: 'write', habit: idle });
  expect(counts(whole(whatDecides(game, session, idle)).without)).toBe(false);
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
    expect(odds).toEqual(counts(raw) || raw.torn ? raw : { better: 0, by: 0, changes: [] });
    heard.push(true);
  } }))));
  expect(heard).toHaveLength(drafts.length);
});
