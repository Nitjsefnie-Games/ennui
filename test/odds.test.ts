import { readFileSync } from 'node:fs';
import { afterEach, expect, test, vi } from 'vitest';
import { withDraft, type Fare } from '../src/core/again.ts';
import { createGame } from '../src/core/game.ts';
import { isHopeless, LATER, mayGo, oddsOf, OTHERS, withChances, type Odds } from '../src/core/odds.ts';
import { read } from '../src/core/save.ts';
import type { Habit, HabitDraft, Life } from '../src/core/types.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { folk, type Hamlet } from '../src/pastimes/hamlet/rules.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';
import { sayKept } from '../src/ui/promise.ts';
import { findBetter } from '../src/ui/nobody.ts';
import { eveOf, foresee, knownOdds, liveOthers, moveOn, nightAhead, notThen, oddsBetween, oddsFor, sayCure, sayOccasion, sayTurned, sayUntried, tonight, tryCures, type Cure } from '../src/ui/odds.ts';
import { Session } from '../src/ui/session.ts';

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
const draftOf = ({ id, name, when, ifs, dos }: Habit): HabitDraft => ({ id, name, when, ifs, dos });
const fare = (light: number): Fare => ({ fared: { ember: [light] }, parts: { ember: { light: [light] } }, wrongs: { length: 0 } });

test('what most of a few nights say is said, by how much and in what, and where they do not agree nobody knows', () => {
  const say = (...by: number[]) => oddsOf(by.map((x) => [fare(500), fare(500 + x)] as const));
  // It takes all of them to say by how much.
  expect(say(...Array<number>(OTHERS - 1).fill(40))).toBeUndefined();
  expect(say(...Array<number>(OTHERS).fill(40))).toEqual({ better: 1, by: 40, nights: OTHERS, changes: [{ p: 'ember', key: 'light', by: 40, gone: false }] });
  // The number is that of all of them, so that what one change comes to and then another is what both do.
  expect(say(30, 10, 40, 40)).toMatchObject({ better: 1, by: 30 });
  expect(say(-20, -10, -20, -10)).toMatchObject({ better: -1, by: -15 });
  // One that says something else is enough for nobody to know, until so many more have been asked that it is one of eight.
  expect(say(30, 0, 40, 50)).toMatchObject({ better: 0, torn: true });
  expect(say(30, 0, 40, 50, 30, 30, 40, 20)).toMatchObject({ better: 1, by: 30 });
  expect(say(30, 0, 40, 50, 30, 0, 40, 50)).toMatchObject({ better: 0, torn: true });
  // Where one night weighs more than the others together nobody knows, whatever seven of them say.
  expect(say(30, -300, 40, 50, 30, 30, 40, 20)).toMatchObject({ better: 0, torn: true });
  expect(say(240, 1, -2, 0)).toEqual({ better: 0, by: 0, nights: OTHERS, changes: [] });
  expect(say(50, -50, 50, 0)).toMatchObject({ better: 0, torn: true });
});

test('what nights are better or worse in is only named where it goes that way on each of them, and else the place is, or nothing', () => {
  const two = (light: number, grain: number, wood: number): Fare => ({ fared: { ember: [light], hamlet: [grain + wood] }, parts: { ember: { light: [light] }, hamlet: { grain: [grain], wood: [wood] } }, wrongs: { length: 0 } });
  const say = (...by: [number, number, number][]) => oddsOf(by.map(([a, b, c]) => [two(500, 300, 300), two(500 + a, 300 + b, 300 + c)] as const))!;
  // A feast takes grain. That it was darker on these four nights as well is chance.
  expect(say([-90, -19, 0], [3, -61, 0], [11, -20, 0], [-45, -14, 0])).toMatchObject({ better: -1, changes: [{ p: 'hamlet', key: 'grain' }] });
  expect(say([-90, -19, 0], [3, -61, 0], [11, -20, 0], [-45, -14, 0]).changes).toHaveLength(1);
  // It is this place each time, and never the same thing in it.
  expect(say([0, -40, 2], [0, 5, -60], [0, -50, 9], [0, 3, -30]).changes).toEqual([{ p: 'hamlet', by: expect.closeTo(-40, 0) as number, gone: false }]);
  expect(say([-60, 20, 0], [20, -60, 0], [-60, 20, 0], [20, -60, 0])).toMatchObject({ better: -1, changes: [] });
});

test('where eight nights go either way it goes by the only place in which anything is done otherwise, and what comes to little on average comes to the same', () => {
  const two = (ember: number, hamlet: number): Fare => ({ fared: { ember: [ember], hamlet: [hamlet] }, parts: {}, wrongs: { length: 0 } });
  const say = (own: string | undefined, ...by: [number, number][]) => oddsOf(by.map(([a, b]) => [two(500, 500), two(500 + a, 500 + b)] as const), own);
  // What a wick that is trimmed came to on eight nights of a player, in its own place and in the village.
  const wick: [number, number][] = [[21, 21], [23, 18], [15, 9], [7, -6], [10, 1], [19, -41], [17, 44], [22, 1]];
  expect(say('ember', ...wick)).toMatchObject({ better: 1, by: 23 });
  expect(say('hamlet', ...wick)).toMatchObject({ torn: true });
  // Four are not enough for that.
  expect(say('ember', ...wick.slice(2, 6))).toMatchObject({ torn: true });
  // One that is better in its own place, and as much worse elsewhere, is no good.
  expect(say('ember', ...Array.from({ length: 8 }, (_, i): [number, number] => [30, i % 2 ? 40 : -90]))).toMatchObject({ better: 0 });
  // Chance alone.
  expect(say('hamlet', [30, 6], [-15, 0], [40, -23], [14, 5], [-27, -22], [-31, 22], [26, 10], [-40, -19])).toEqual({ better: 0, by: 0, nights: 8, changes: [] });
});

test('nobody goes on asking once two nights have spoken against it', () => {
  const nights = (...by: number[]) => by.map((x) => [fare(500), fare(500 + x)] as const);
  expect([[30, 0], [30, 0, 30, 30, 0], [30, 0, 30, 30, 30], [0, 0]].map((x) => isHopeless(nights(...x)))).toEqual([false, true, false, true]);
});

test('nobody goes on asking once most nights cannot come to be better any more, and nobody stops before that', () => {
  const night = (by: number): readonly [Fare, Fare] => [0, by].map((y): Fare => ({ fared: { a: [500 + y] }, parts: { a: { x: [500 + y] } }, wrongs: { length: 0 } })) as [Fare, Fare];
  for (let k = 0; k < 3 ** 8; k++) {
    const all = Array.from({ length: 8 }, (_, i) => night([-30, 0, 30][Math.floor(k / 3 ** i) % 3]!));
    const better = ([1, -1] as const).filter((way) => all.every((_, i) => mayGo(all.slice(0, i + 1), way, 'a')));
    const { better: found } = oddsOf(all, 'a')!;
    if (found !== 0) expect(better).toContain(found);
  }
  expect(mayGo([night(0), night(30)], 1)).toBe(true);
  expect(mayGo([night(0), night(30), night(-30)], 1)).toBe(false);
});

test('where nights do not agree it is known which place makes them so, if one does more than all others', () => {
  const two = (ember: number, hamlet: number): Fare => ({ fared: { ember: [ember], hamlet: [hamlet] }, parts: {}, wrongs: { length: 0 } });
  const odds = (...by: [number, number][]) => oddsOf(by.map(([a, b]) => [two(500, 500), two(500 + a, 500 + b)] as const));
  expect(odds([20, 90], [25, -80], [20, 60], [22, -90])).toMatchObject({ torn: true, unsure: 'hamlet' });
  expect(odds([90, 90], [-80, -80], [60, 60], [-90, -90])!.unsure).toBeUndefined();
  expect(odds([20, 40], [25, 40], [20, 40], [22, 40])).not.toHaveProperty('unsure');
});

test('a few other nights have other chances each, and never those of the night to come', () => {
  const { life } = read(old, game.pastimes);
  const seeds = Array.from({ length: OTHERS }, (_, i) => withChances(life, i + 1).seed);
  expect(new Set([life.seed, ...seeds]).size).toBe(OTHERS + 1);
  // Whatever is lived for a sheet from this evening on is lived with others than its own.
  const session = page();
  sleep(session);
  const lived: Life[] = [];
  const [now, habits] = [tonight(game, session), session.life.habits];
  whole(oddsBetween({ ...game, along: (from, ...more) => { lived.push(from); return game.along(from, ...more); } }, NIGHT, { life: now, habits }, { life: now, habits: habits.slice(1) }));
  const ahead = lived.filter((x) => x.now >= session.life.now);
  expect(ahead.length).toBeGreaterThan(0);
  for (const x of ahead) expect(x.seed).not.toBe(session.life.seed);
});

test('each of a few other nights begins a minute after the one before, with somebody on the same page until then, and it is the same evening for whatever is tried on it', () => {
  const session = page();
  session.page = 'ember';
  const [life, habits] = [tonight(game, session), session.life.habits];
  const all = [1, 2, 3].map((i) => whole(eveOf(game, life, i)));
  expect(all.map((x) => x.now - life.now)).toEqual([0, LATER, 2 * LATER]);
  // They have left it by then, and what was told until then is no part of the night.
  for (const x of all) expect(x).toMatchObject({ at: '', here: x.now, story: { from: x.now, counts: {} } });
  // It is the page that they are on as the evening is asked about.
  session.life = { ...session.life, now: session.life.now + 1801 };
  const looked: string[] = [];
  whole(eveOf({ ...game, *along(...how) { for (const x of game.along(...how)) { looked.push(x.at); yield x; } } }, tonight(game, session), 2));
  expect(new Set(looked)).toEqual(new Set(['ember']));
  const begun: Life[] = [];
  const watched = { ...game, along: ((from, ...how) => { begun.push(from); return game.along(from, ...how); }) as typeof game.along };
  whole(oddsBetween(watched, NIGHT, { life, habits }, { life, habits: habits.slice(1) }));
  const nights = (i: number) => begun.filter((x) => x.now === all[i]!.now && x.seed === all[i]!.seed && x.story.from === x.now);
  for (const i of [0, 1, 2]) expect(nights(i).length).toBeGreaterThanOrEqual(2);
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
  // Neither time that passes nor what a hand does in it makes another evening of it, or a habit would be worth something else each time that somebody looks. A long while does.
  session.life = { ...session.life, now: session.life.now + 300 };
  expect(tonight(game, session)).toBe(life);
  expect(session.send({ do: 'deed', p: 'ember', key: 'trim' })).toBe(true);
  expect(tonight(game, session)).toBe(life);
  session.life = { ...session.life, now: session.life.now + 1800 };
  expect(tonight(game, session)).toEqual(game.step(session.life, { do: 'leave' }));
});

test('where a place has become another one since the evening that is asked about another one begins, and that is said', () => {
  const session = page();
  const { life } = read(readFileSync(new URL('./saves/v16-pastime-2.json', import.meta.url), 'utf8'), game.pastimes);
  const [place, all] = [life.pastimes.hamlet!, (life.pastimes.hamlet!.s as { people: unknown[] }).people];
  const having = (n: number, now: number) => ({ ...life, now, pastimes: { ...life.pastimes, hamlet: { ...place, s: { ...(place.s as object), people: all.slice(0, n) } } } });
  session.life = life;
  const eve = tonight(game, session);
  whole(liveOthers(game, 600, [{ life: eve, habits: [] }], 1));
  session.life = having(all.length - 1, life.now + 300);
  expect([moveOn(game, session), tonight(game, session) === eve]).toEqual([false, true]);
  session.life = having(Math.floor(all.length / 2), life.now + 600);
  expect(moveOn(game, session)).toBe(true);
  expect(tonight(game, session).now).toBe(session.life.now);
  expect(sayTurned(session)).toMatch(/^There are \d+ people in the Hamlet by now, where there were \d+\. So all numbers here are of other nights than a while ago\.$/);
  expect(moveOn(game, session)).toBe(false);
  // They go on while somebody reads that, and it says as many as the page behind it.
  session.life = having(all.length - 1, life.now + 660);
  expect(sayTurned(session)).toMatch(new RegExp(`^There are ${folk(session.life.pastimes.hamlet!.s as Hamlet)} people in the Hamlet by now, where there were \\d+\\.`));
  session.life = having(all.length, life.now + 680);
  expect(sayTurned(session)).toBe('Things have moved on. So all numbers here are of other nights than a while ago.');
  session.life = having(all.length, life.now + 800);
  expect(sayTurned(session)).toBe('');
});

test('what is offered for a complaint is tried on other nights before anybody pays for it, and one that does harm is not called a cure', () => {
  const session = page();
  const h = session.life.habits.find((x) => x.on)!;
  const heard: string[] = [];
  const { id: _, ...draft } = draftOf(h);
  whole(tryCures(game, session, [{ draft, tell: (odds, what) => heard.push(sayCure('“X”', odds, what)), other: () => {} }]));
  expect(heard).toHaveLength(1);
  // What comes of it stands before anything that there may be no room for.
  expect(sayCure('“X”', { better: 1, by: 40 })).toBe('Most nights go better by about 4 with a suggestion, “X”.');
  expect(sayCure('“X”', { better: -1, by: -40 })).toBe('No good comes of one suggestion, “X”. The page looks for another.');
  expect(sayCure('“X”', { better: 0, by: 0 })).toBe('A suggestion that changes little: “X”.');
  expect(sayCure('“X”', { better: 0, by: 0, torn: true })).toBe('A suggestion that helps on some nights, and does harm on others: “X”.');
  expect(sayCure('“X”', { better: 0, by: 0 }, 'Births: 4 a night, and not 2.')).toBe('A suggestion that changes little else: “X”. Births: 4 a night, and not 2.');
  expect(sayCure('“X”', { better: 1, by: 40 }, 'Coughs passed on: 9 a night with it, and 2 without it.', true)).toBe('Most nights go better by about 4 with a suggestion, “X”. But coughs passed on: 9 a night with it, and 2 without it.');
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
    whole(liveOthers(game, seconds, [now]));
    return whole(sayUntried(game, session, seconds, now, { ...draft, id: draft.id! }));
  };
  expect(says({ when: { p: 'ember', key: 'nothing' } })).toMatch(/^“Something”: never on nights like this one\..* It can be tried once you have been here for some minutes\.$/);
  // Whoever has been there for a while has it tried on that.
  for (let i = 0; i < 200; i++) session.send({ do: 'pass', to: session.life.now + 1, here: true, at: 'ember' });
  expect(says({ when: { p: 'ember', key: 'nothing' } })).toMatch(/It did not come up in the last 3 minutes either: ask again when it has\.$/);
  expect(says({ when: { p: 'ember', key: 'dark' }, ifs: [{ p: 'ember', key: 'lit', op: 'is', v: 'lit' }] })).toMatch(/^It is called \d+ times a night, and never does anything\. “If the candle is lit” holds it back\.$/);
  expect(says({ when: { p: 'ember', key: 'dark' }, ifs: [], dos: [{ p: 'ember', key: 'light', args: {} }] })).toBe('');
});

test('what hardly ever comes up with nobody there is said to be that, with how often it has this evening', () => {
  const { life } = page();
  const evening = (n: number): Life => ({ ...life, past: [], story: { ...life.story, unanswered: { 'hamlet.post': n } } });
  const say = (n: number, called?: readonly [number, number]) => sayOccasion(game, evening(n), { when: { p: 'hamlet', key: 'post' } }, called ? { called } : {});
  const what = '“There is something on the post at the Edge”';
  expect(say(5, [0, 4])).toBe(`${what}: 5 times this evening, and never on nights like this one. With you away it has nothing to do.`);
  expect(say(1, [1, 4])).toBe(`${what}: once this evening, and on 1 of 4 nights like this one. With you away it has little to do.`);
  // What most nights call has something to do, and of what nobody has counted nothing is said.
  expect([say(5, [2, 4]), say(5)]).toEqual(['', '']);
});

test('a save from when one night was all that anybody asked says so of what it had promised, and drops what habits were worth in it', () => {
  const raw = JSON.parse(old) as { life: Life; went?: unknown; tried?: unknown };
  raw.went = [{ to: 5, said: { ember: 'It burnt.' }, worth: { 1: 20 }, all: true, cured: ['ember.draught'] }];
  raw.tried = { [raw.life.habits[0]!.id]: { said: { by: 90, p: 'ember', key: 'light', to: 5 } } };
  const save = read(JSON.stringify(raw), game.pastimes);
  expect(save.went).toEqual([{ to: 5, said: { ember: 'It burnt.' }, cured: ['ember.draught'] }]);
  expect(sayKept(1, Object.values(save.tried!)[0]!.said!)).toMatch(/^Your change: better by 9, you had been told\./);
});
