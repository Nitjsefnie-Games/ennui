import { readFileSync } from 'node:fs';
import { afterEach, expect, test, vi } from 'vitest';
import { again, gain, withDraft, type Fare, type Night } from '../src/core/again.ts';
import { createGame, type Game } from '../src/core/game.ts';
import { inBrief, MOST, oddsOf, OTHERS, withChances, type Odds } from '../src/core/odds.ts';
import { read } from '../src/core/save.ts';
import type { Habit, HabitDraft, Life } from '../src/core/types.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';
import { sayPromised } from '../src/ui/morning.ts';
import { allOthers, findBetter, knownOdds, nightAhead, notThen, oddsBetween, oddsFor, sayCure, sayExpected, sayHolds, sayLasts, sayUntried, tonight, tryCures, type Cure } from '../src/ui/odds.ts';
import { Session } from '../src/ui/session.ts';
import { foresee, isOpen, lasting, weighAll, type Book } from '../src/ui/worth.ts';

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

const game = createGame(pastimes, twists, rooms);
const NIGHT = 8 * 3600;
/** Somebody with two dozen habits, the morning after, from before several nights were asked. */
const old = readFileSync(new URL('./saves/v6-last-night.json', import.meta.url), 'utf8');

function page(text = old) {
  const stored = new Map([['ennui', text]]);
  vi.useFakeTimers({ now: (JSON.parse(text) as { wall: number }).wall, toFake: ['Date'] });
  vi.stubGlobal('localStorage', { getItem: (k: string) => stored.get(k) ?? null, setItem: (k: string, v: string) => stored.set(k, v) });
  const session = new Session(game);
  session.foresee = (a, b) => foresee(game, session, a, b);
  return session;
}
function sleep(session: Session) {
  vi.advanceTimersByTime(NIGHT * 1000);
  session.catchUp();
}
function whole<T>(all: Generator<unknown, T>): T {
  for (;;) {
    const { done, value } = all.next();
    if (done) return value as T;
  }
}
function weighed(session: Session, on: Game = game): Book {
  const waiting: (() => void)[] = [];
  vi.stubGlobal('requestAnimationFrame', (f: () => void) => waiting.push(f));
  const book = weighAll(on, session, () => true, () => {}, { tried: true })!;
  for (let f = waiting.shift(); f; f = waiting.shift()) f();
  return book;
}
const live = (life: Life, habits: readonly Habit[]): Night => whole(again(game, life, habits, life.now + NIGHT));
const draftOf = ({ id, name, when, ifs, dos }: Habit): HabitDraft => ({ id, name, when, ifs, dos });
const fare = (light: number): Fare => ({ fared: { ember: [light] }, parts: { ember: { light: [light] } }, wrongs: { length: 0 } });

test('what most of a few nights say is said, by how much and in what, and where they do not agree nobody knows', () => {
  const say = (...by: number[]) => oddsOf(by.map((x) => [fare(500), fare(500 + x)] as const));
  // It is known as soon as nothing could change it any more.
  expect(say(...Array<number>(MOST - 1).fill(40))).toBeUndefined();
  expect(say(...Array<number>(MOST).fill(40))).toEqual({ better: 1, by: 40, changes: [{ p: 'ember', key: 'light', by: 40, gone: false }] });
  // One night that went another way is no part of the number.
  expect(say(30, -300, 40, 50)).toMatchObject({ better: 1, by: 40 });
  expect(say(-20, 0, -20, -20)).toMatchObject({ better: -1, by: -20 });
  expect(say(240, 1, -2, 0)).toEqual({ better: 0, by: 0, changes: [] });
  // Nobody goes on asking once no answer can come of it.
  expect(say(50, -50, 0)).toMatchObject({ better: 0, torn: true });
  expect(say(50, -50, 50, 0)).toMatchObject({ better: 0, torn: true });
});

test('a few other nights have other chances each, and never those of the night to come', () => {
  const { life } = read(old, game.pastimes);
  const seeds = Array.from({ length: OTHERS }, (_, i) => withChances(life, i + 1).seed);
  expect(new Set([life.seed, ...seeds]).size).toBe(OTHERS + 1);
  // Whatever is lived for a sheet from this evening on is lived with others than its own.
  const session = page();
  sleep(session);
  const lived: Life[] = [];
  weighed(session, { ...game, along: (from, ...more) => { lived.push(from); return game.along(from, ...more); } });
  const [now, habits] = [tonight(game, session), session.life.habits];
  whole(oddsBetween({ ...game, along: (from, ...more) => { lived.push(from); return game.along(from, ...more); } }, NIGHT, { life: now, habits }, { life: now, habits: habits.slice(1) }));
  const ahead = lived.filter((x) => x.now >= session.life.now);
  expect(ahead.length).toBeGreaterThan(0);
  for (const x of ahead) expect(x.seed).not.toBe(session.life.seed);
});

test('what a habit is said to be worth is what most of those nights say without it, and one of them did harm only that once', () => {
  const session = page();
  const book = weighed(session);
  const all = [...book.worth].filter(([, w]) => w.p);
  expect(all.length).toBeGreaterThan(3);
  expect(all.some(([, w]) => isOpen(w))).toBe(false);
  for (const [id, w] of all.slice(0, 3)) {
    const says = Array.from({ length: OTHERS }, (_, i) => {
      const life = withChances(session.left!, i + 1);
      return Math.round(gain(inBrief(live(life, session.left!.habits)), inBrief(live(life, session.left!.habits.filter((x) => x.id !== id)))));
    });
    const way = (n: number) => says.filter((x) => (Math.abs(x) < 5 ? 0 : Math.sign(x)) === n).length;
    if (w.odds!.torn) expect(Math.max(way(1), way(-1), way(0))).toBeLessThan(MOST);
    else expect(way(w.odds!.better)).toBeGreaterThanOrEqual(MOST);
  }
  expect(all.some(([, w]) => w.better > 0 && lasting(w) <= 0)).toBe(true);
});

test('a sheet costs five nights for each habit and no more, and what is known is not lived again', () => {
  const session = page();
  const [a, b] = session.life.habits.filter((x) => x.on) as [Habit, Habit];
  session.send({ do: 'rest', id: a.id, on: false });
  session.send({ do: 'rest', id: b.id, on: false });
  sleep(session);
  let nights = 0;
  const counting: Game = { ...game, along: (...x) => { nights += 1; return game.along(...x); } };
  const book = weighed(session, counting);
  const did = book.habits.filter((x) => x.on && book.asked.get(x.id)!.did > 0).length;
  const open = [...book.worth.values()].filter((w) => w.p).length;
  // The night that was; without each habit that did anything, all that did harm, and each change; and the others: as they are, and for each verdict.
  expect(nights).toBeLessThanOrEqual(1 + did + 1 + 3 + OTHERS * (1 + open + 1 + 3));
  // With two dozen habits, nearly all of which have a verdict. On a phone each of them takes a tenth of a second or so.
  expect(nights).toBeLessThanOrEqual(130);
  const once = nights;
  weighed(session, counting);
  expect(nights).toBe(once);
});

test('a change is tried on other nights before it is made, and that is what is promised of it', () => {
  const session = page();
  const h = session.life.habits.find((x) => x.on)!;
  const draft = { ...draftOf(h), ifs: [{ p: 'ember', key: 'wax', op: 'atLeast' as const, v: 300 }] };
  const [life, habits] = [tonight(game, session), withDraft(session.life, draft)];
  const [was, now] = [{ life, habits: session.life.habits }, { life, habits }];
  expect(knownOdds(NIGHT, was, now)).toBeUndefined();
  const night = session.night()!;
  const odds = whole(oddsBetween(game, night.to - night.from, was, now));
  expect(knownOdds(night.to - night.from, was, now)).toEqual(odds);
  session.send({ do: 'write', habit: draft });
  const { said } = (JSON.parse(session.text()) as { evening: Record<number, { said: object }> }).evening[h.id]!;
  expect(said).toMatchObject({ by: odds.by, to: night.to, on: odds.torn ? 'torn' : 'most' });
  // Time that passes does not make another evening of it, and a hand does, with what it has done in it.
  session.life = { ...session.life, now: session.life.now + 300 };
  expect(tonight(game, session)).toBe(life);
  expect(session.send({ do: 'deed', p: 'ember', key: 'trim' })).toBe(true);
  expect(tonight(game, session)).toEqual(game.step(session.life, { do: 'leave' }));
  expect(tonight(game, session).pastimes.ember).not.toEqual(life.pastimes.ember);
});

test('what is offered for a complaint is tried on other nights before anybody pays for it, and one that does harm is not called a cure', () => {
  const session = page();
  const h = session.life.habits.find((x) => x.on)!;
  const heard: string[] = [];
  const { id: _, ...draft } = draftOf(h);
  whole(tryCures(game, session, [{ draft, tell: (odds, what) => heard.push(sayCure('“X”', odds, what)), other: () => {} }]));
  expect(heard).toHaveLength(1);
  expect(sayCure('“X”', { better: 1, by: 40 })).toBe('“X”: most nights go better for it, by about 4.');
  expect(sayCure('“X”', { better: -1, by: -40 })).toMatch(/^“X” comes to mind, and does harm on most nights, by about 4\./);
  expect(sayCure('“X”', { better: 0, by: 0 })).toBe('“X”: it changes little.');
  expect(sayCure('“X”', { better: 0, by: 0, torn: true })).toBe('“X”: nights go either way for it.');
  expect(sayCure('“X”', { better: 0, by: 0 }, 'Births: 4 a night, and not 2.')).toBe('“X”: it changes little else. Births: 4 a night, and not 2.');
});

test('in the place of what does harm only what helped is offered, and otherwise nothing, and its number is the one that stands over its cards', () => {
  const session = page();
  const feed = session.life.habits.find((x) => x.on && x.dos[0]!.key === 'feed')!;
  // Whoever feeds it at every draught drowns it.
  const { id: _, ...draft } = { ...draftOf(feed), when: { p: 'ember', key: 'draught' }, ifs: [] };
  let [first, found]: [Odds | undefined, { draft: HabitDraft; odds: Odds } | undefined | null] = [undefined, null];
  const cure: Cure = { draft, tell: (odds) => { first = odds; }, other: (x) => { found = x; } };
  whole(tryCures(game, session, [cure]));
  expect(first!.better).toBe(-1);
  whole(findBetter(game, session, [cure]));
  expect(found).not.toBeNull();
  if (found) expect(found).toMatchObject({ odds: { better: 1 }, draft: { when: draft.when } });
  const [life, { habits }] = [tonight(game, session), session.life];
  expect(knownOdds(nightAhead(session), { life, habits }, { life, habits: withDraft(session.life, draft) })).toEqual(first);
  // Of what helps it is said what it is, and it goes by what it does and not by what was to be done first.
  const light = session.life.habits.find((x) => x.on && x.dos[0]!.key === 'light')!;
  session.send({ do: 'rest', id: light.id, on: false });
  const match: Cure = { ...cure, draft: { ...draft, when: { p: 'ember', key: 'dark' } }, harms: true };
  whole(findBetter(game, session, [match]));
  expect(found).toMatchObject({ odds: { better: 1 }, draft: { name: 'Strike a match', dos: [{ key: 'light' }] } });
  // What does no harm needs nothing in its place.
  const good: Cure = { ...cure, harms: false, other: () => { throw new Error('asked'); } };
  whole(findBetter(game, session, [good]));
});

test('a change is measured by nights as long as the last one, whatever short break came after it', () => {
  const session = page();
  vi.advanceTimersByTime(120_000);
  session.catchUp();
  expect(session.night()!.to - session.night()!.from).toBe(120);
  const draft = { ...draftOf(session.life.habits.find((x) => x.on && x.dos[0]!.key === 'light')!), when: { p: 'ember', key: 'low' } };
  const odds = whole(oddsFor(game, session, draft));
  expect(odds.better).toBe(-1);
  session.send({ do: 'write', habit: draft });
  expect(session.evening[draft.id!]!.said).toMatchObject({ by: odds.by, on: 'most' });
});

test('of a place that was not there yet last night, and of what nothing calls or never does anything, that is what is said', () => {
  const session = page();
  const { left, life } = session;
  const h = life.habits.find((x) => x.on && x.when.p === 'ember')!;
  expect(notThen(game, session, h)).toBe('');
  const { ember: __, ...others } = left!.pastimes;
  expect(notThen(game, { left: { ...left!, pastimes: others } as Life, night: () => session.night() }, h)).toBe('There was no Ember yet last night.');
  const seconds = nightAhead(session);
  const says = (more: Partial<HabitDraft>) => {
    const draft = { ...draftOf(h), ...more };
    const now = { life: tonight(game, session), habits: withDraft(session.life, draft) };
    whole(allOthers(game, seconds, [now]));
    return whole(sayUntried(game, session, seconds, now, { ...draft, id: draft.id! }));
  };
  expect(says({ when: { p: 'ember', key: 'nothing' } })).toMatch(/did not come up on any of these nights, with nobody there\. It can be tried once you have been here for some minutes\.$/);
  // Whoever has been there for a while has it tried on that.
  for (let i = 0; i < 200; i++) session.send({ do: 'pass', to: session.life.now + 1, here: true, at: 'ember' });
  expect(says({ when: { p: 'ember', key: 'nothing' } })).toMatch(/Nor did it in the last 3 minutes: ask again when it has\.$/);
  expect(says({ when: { p: 'ember', key: 'dark' }, ifs: [{ p: 'ember', key: 'lit', op: 'is', v: 'lit' }] })).toMatch(/^It is called \d+ times a night, and never does anything\.$/);
  expect(says({ when: { p: 'ember', key: 'dark' }, ifs: [], dos: [{ p: 'ember', key: 'light', args: {} }] })).toBe('');
});

test('what was luck is called luck, and what nobody knows is said to be that', () => {
  const now = (by: number) => ({ better: Math.sign(by) as 1, by, ...(by !== 0 && { p: 'ember' }) });
  const most = (by: number) => ({ better: Math.sign(by) as 1, by, changes: by === 0 ? [] : [{ p: 'ember', key: 'light', by, gone: false }] });
  const torn = { ...most(0), torn: true as const };
  expect(sayHolds(now(280), most(0))).toBe('That was luck. Mostly it changes nothing.');
  expect(sayHolds(now(280), most(-40))).toBe('That was luck. Mostly it does harm, by 4.');
  expect(sayHolds(now(-280), most(0))).toBe('Bad luck. Mostly it changes nothing.');
  expect(sayHolds(now(280), most(40))).toBe('On most nights it is nearer 4.');
  expect(sayHolds(now(50), most(40))).toBe('So it does on most nights.');
  expect(sayHolds(now(0), most(40))).toBe('On most nights it does good, by 4.');
  expect(sayHolds(now(0), most(0))).toBe('Most nights come to the same.');
  // A hair is not nothing, so nobody is told that it does nothing on other nights either.
  expect(sayHolds({ better: 1, by: 1, p: undefined }, most(0))).toBe('Mostly it changes nothing.');
  expect(sayHolds(now(50), torn)).toBe('On other nights it goes either way.');
  // Of a habit it is said of the night without it: that this one went better was the bad luck of the habit.
  expect(sayLasts(now(240), most(0))).toBe('Bad luck: most nights go the same.');
  expect(sayLasts(now(-240), most(0))).toBe('Luck: most nights go the same.');
  expect(sayLasts(now(240), most(230))).toBe('So do most nights.');
  expect(sayExpected(game, now(40), most(30), 'ember')).toBe('Most nights go better for it too, by about 3 (more light).');
  expect(sayExpected(game, now(40), most(-30), 'ember')).toBe('Most nights go worse for it, by about 3 (less light). The last one was luck.');
  expect(sayExpected(game, now(-40), most(0))).toBe('Most nights come to the same. The last one was bad luck.');
  expect(sayExpected(game, now(40), torn)).toBe('Other nights go either way. Nobody can say what it will do.');
});

test('a save from when one night was all that anybody asked says so of what it had promised, and drops what habits were worth in it', () => {
  const raw = JSON.parse(old) as { life: Life; went?: unknown; tried?: unknown };
  raw.went = [{ to: 5, said: { ember: 'It burnt.' }, worth: { 1: 20 }, all: true, cured: ['ember.draught'] }];
  raw.tried = { [raw.life.habits[0]!.id]: { said: { by: 90, p: 'ember', key: 'light', to: 5 } } };
  const save = read(JSON.stringify(raw), game.pastimes);
  expect(save.went).toEqual([{ to: 5, said: { ember: 'It burnt.' }, cured: ['ember.draught'] }]);
  expect(sayPromised(game, Object.values(save.tried!)[0]!.said!)).toBe(' Tried on the night before, it was better by 9 (more light).');
});
