import { readFileSync } from 'node:fs';
import { afterEach, expect, test, vi } from 'vitest';
import { withDraft } from '../src/core/again.ts';
import { createGame, fresh, type Game } from '../src/core/game.ts';
import { ACT, OTHERS, SURE } from '../src/core/odds.ts';
import type { Habit, HabitDraft, Life, Pastime } from '../src/core/types.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';
import type { Hamlet } from '../src/pastimes/hamlet/rules.ts';
import { ASLEEP, AT_THE_DOOR, sayOffered, sayWake, withIt } from '../src/ui/foretold.ts';
import { gainsOf, justNow, lastEve, liveUndone, nightAhead, oddsBetween, othersLike, purposeSoFar, sayUntried, tonight, twinOf, type AskedOn } from '../src/ui/odds.ts';
import { sayPurpose } from '../src/ui/purpose.ts';
import { sayKept } from '../src/ui/forget.ts';
import { otherWord } from '../src/ui/ahead.ts';
import { quietLots, sayLot, wornLots, type Lot } from '../src/ui/many.ts';
import { tryAll } from '../src/ui/promise.ts';
import { Session } from '../src/ui/session.ts';
import { saysSomething } from '../src/ui/together.ts';
import { allJudged, APART, complainedOf, harms, idleOnes, ifAwake, ifLaid, ifWithout, isAstray, isSaidBefore, isSettled, judgeAll, judgeOne, judgeWhole, knownWithout, looksInto, numberOf, sayAll, saySplit, sayTakes, sayVerdict, settled, sparedOnes, toDo, verdictOf, wordFor, type Verdict } from '../src/ui/verdict.ts';
import { hasDone, lostCards, sayIdle } from '../src/ui/why.ts';

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

/** Somebody with two dozen habits, the morning after a night. */
const old = readFileSync(new URL('./saves/v6-last-night.json', import.meta.url), 'utf8');
/** The same rules, but for what somebody minds in pastime 1. */
const minding = (dear: NonNullable<Pastime['fares']>['dear']): Game =>
  createGame(pastimes.map((p) => (p.id === 'ember' ? { ...p, fares: { ...p.fares!, dear } } as Pastime : p)), twists, rooms);
const game = createGame(pastimes, twists, rooms);

/** The few of them that look after pastime 1, and others as they are written here. */
function page(on: Game = game, ...more: HabitDraft[]): Session {
  vi.useFakeTimers({ now: (JSON.parse(old) as { wall: number }).wall, toFake: ['Date'] });
  vi.stubGlobal('localStorage', { getItem: () => old, setItem: () => {} });
  const session = new Session(on);
  const mine = session.life.habits.filter((x) => x.on && x.when.p === 'ember');
  const { life } = session;
  session.life = { ...life, habits: [...mine, ...more.map((x, i) => fresh(x, life.nextHabit + i, life.now))], nextHabit: life.nextHabit + more.length };
  return session;
}
function whole<T>(all: Generator<unknown, T>): T {
  for (;;) {
    const { done, value } = all.next();
    if (done) return value as T;
  }
}
const judge = (session: Session, on: Game = game) => whole(judgeAll(on, session, () => {}));
const does = (name: string, when: string, key: string): HabitDraft => ({ name, when: { p: 'ember', key: when }, ifs: [], dos: [{ p: 'ember', key, args: {} }] });
/** Whoever feeds it at every draught drowns it. */
const drowns = does('drowns', 'draught', 'feed');
const named = ({ life }: Session, name: string): Habit => life.habits.find((x) => x.name === name)!;
const gain = (session: Session, was: readonly Habit[], now: readonly Habit[], n = OTHERS, on: Game = game): number[] => {
  const [life, seconds] = [tonight(on, session), nightAhead(session)];
  whole(oddsBetween(on, seconds, { life, habits: was }, { life, habits: now }, n));
  return gainsOf(seconds, { life, habits: was }, { life, habits: now }, n);
};

test('a habit has one number: over its cards before it is kept, in the list after that, and as the promise of the evening where it is new', () => {
  const session = page();
  const { habits } = session.life;
  session.life = { ...session.life, ennui: 100 };
  const now = withDraft(session.life, drowns);
  const mine = now.at(-1)!;
  const worth = whole(judgeOne(game, session, now, mine));
  const before: Verdict = { ...worth, ...whole(wordFor(game, session, now, mine, worth)) };
  expect(session.send({ do: 'write', habit: drowns })).toBe(true);
  judge(session);
  const after = verdictOf(game, session, session.life.habits.at(-1)!)!;
  // What it says, and whether it has a number at all, is the same as well.
  const say = (v: Verdict) => [numberOf(game, v), sayVerdict(game, session.life, mine, v, 2)];
  expect(after.odds).toEqual(before.odds);
  expect(say(after)).toEqual(say(before));
  expect(whole(tryAll(game, session))).toMatchObject(after.odds);
  // It is what most nights come to with it and without it, and nothing else.
  const by = gain(session, habits, session.life.habits);
  expect(by.filter((x) => x < 0).length).toBe(OTHERS);
  expect(after.odds.by).toBeCloseTo(by.reduce((a, b) => a + b, 0) / OTHERS, 0);
});

test('the number stays while somebody does something else, and is asked again where a habit beside it has changed: until then it looks old', () => {
  const session = page();
  judge(session);
  const all = session.life.habits;
  const was = all.map((x) => verdictOf(game, session, x)!.odds.by);
  expect(was.some((by) => by > 0)).toBe(true);
  session.send({ do: 'deed', p: 'ember', key: 'trim' });
  session.life = { ...session.life, now: session.life.now + 600, ennui: 100 };
  judge(session);
  // Nor does it change for somebody who opens one of them.
  for (const x of all) whole(judgeOne(game, session, session.life.habits, x));
  expect(all.map((x) => [verdictOf(game, session, x)!.odds.by, verdictOf(game, session, x)!.age])).toEqual(was.map((by) => [by, undefined]));
  session.send({ do: 'write', habit: drowns });
  expect(allJudged(game, session)).toBe(false);
  const ages = () => all.map((x) => !!verdictOf(game, session, x)!.age);
  expect(ages()).toEqual(all.map(() => true));
  // Only those that somebody sees are asked again, and the others go on looking old.
  const [seen, ...others] = all as [Habit, ...Habit[]];
  whole(judgeAll(game, session, () => {}, undefined, (x) => x.id === seen.id));
  expect(ages()).toEqual([false, ...others.map(() => true)]);
  expect(others.map((x) => verdictOf(game, session, x)!.odds.by)).toEqual(was.slice(1));
  judge(session);
  expect(ages()).toEqual(all.map(() => false));
  // Beside one that drowns the candle at every draught they are worth something else, and it is known what they were.
  const { habits } = session.life;
  const now = all.map((x) => verdictOf(game, session, x)!);
  const gains = all.map((x) => gain(session, habits.filter((y) => y.id !== x.id), habits).reduce((sum, by) => sum + by, 0) / OTHERS);
  expect(now.some((v) => v.before !== undefined)).toBe(true);
  for (const [i, v] of now.entries()) if (v.before !== undefined && v.odds.better !== 0 && v.odds.nights === OTHERS) expect(v.odds.by).toBeCloseTo(gains[i]!, 0);
});

test('in one evening the same thing has the same number beside every habit, whatever is written in between, and the number of each is what these nights say', () => {
  const text = readFileSync(new URL('./saves/v10-pastime-2.json', import.meta.url), 'utf8');
  vi.useFakeTimers({ now: (JSON.parse(text) as { wall: number }).wall, toFake: ['Date'] });
  vi.stubGlobal('localStorage', { getItem: () => text, setItem: () => {} });
  const session = new Session(game);
  const puts = (key: string, who: string, to: string): HabitDraft => ({ name: `${key} ${to}`, when: { p: 'hamlet', key }, ifs: [], dos: [{ p: 'hamlet', key: 'put', args: { who, to } }] });
  const write = (...all: HabitDraft[]) => { const { life } = session; session.life = { ...life, habits: [...life.habits, ...all.map((x, i) => fresh(x, life.nextHabit + i, life.now))], nextHabit: life.nextHabit + all.length }; };
  session.life = { ...session.life, habits: session.life.habits.filter((x) => x.on && x.when.p === 'ember') };
  write(puts('grown', '@idle', '@bare'), puts('died', '@from-hill', 'field'), puts('ending', '@youngest', 'field'));
  /** With all of them, how often it is so that there is work left over: they are for that, all three. */
  const counted = () => session.life.habits.flatMap((x) => { const p = verdictOf(game, session, x)!.purpose; return p?.shows?.[0] === 'undone' ? [p.now] : []; });
  judge(session);
  const [was, mine] = [counted(), session.life.habits.map((x) => verdictOf(game, session, x)!.odds.by)];
  expect([was.length, new Set(was).size]).toEqual([3, 1]);
  write(puts('grown', '@it', 'hill'));
  judge(session);
  const now = counted();
  expect([now.length, new Set(now).size]).toEqual([4, 1]);
  expect(now[0]).not.toBe(was[0]);
  // One more in the same place makes the others another number, and what is chance does not.
  const all = session.life.habits;
  const numbers = all.map((x) => verdictOf(game, session, x)!.odds.by);
  expect(numbers.some((by, i) => i < mine.length && Math.abs(by - mine[i]!) >= APART)).toBe(true);
  expect(all.map((x) => verdictOf(game, session, x)!.age)).toEqual(all.map(() => undefined));
  // How it is without one is said only where those nights have been asked, and over its cards they always are.
  const { habits } = session.life;
  const seconds = nightAhead(session);
  for (const x of habits.filter((y) => y.when.p === 'hamlet')) {
    const without = { life: tonight(game, session), habits: habits.filter((y) => y !== x) };
    const [listed, opened] = [verdictOf(game, session, x)!.purpose!, whole(judgeOne(game, session, habits, x)).purpose!];
    whole(oddsBetween(game, seconds, without, { ...without, habits }));
    const is = purposeSoFar(game, seconds, without, { ...without, habits }, x)!;
    expect([opened.half, opened.was, opened.now]).toEqual([undefined, is.was, now[0]]);
    if (listed.half) expect(sayPurpose(game, session.life, listed)).toMatch(/^[^:]+: \d+ a night\.$/);
    else expect(listed.was).toBe(is.was);
  }
});

test('whichever does the most harm is the first that something is to be done about, in the morning and in the list', () => {
  const { habits } = page().life;
  const say = [['rest', -30], ['leave', -90], ['change', -60]] as const;
  const of = (x: Habit) => { const y = say[habits.indexOf(x)]; return y && ({ word: y[0], odds: { better: -1, by: y[1], changes: [] }, minded: [] }) as unknown as Verdict; };
  expect(toDo(habits, of)).toEqual([habits[2], habits[0]]);
});

test('at the end of a life the same is said of a habit as in the list, and nobody is told that it made no difference where the nights do not agree on it', () => {
  const session = page();
  const [x] = session.life.habits as [Habit];
  const worth = (by: number, more: object = {}) => ({ odds: { better: Math.sign(by), by, changes: by === 0 ? [] : [{ p: 'ember', key: 'light', by, gone: false }] }, minded: [], idle: false, word: 'leave', ...more }) as unknown as Verdict;
  const say = (v: Verdict) => sayKept(game, session.life, x, settled(v));
  expect(say(worth(52))).toBe('+5 Without it: less light.');
  expect(say(worth(-52))).toBe('Without it: more light.');
  expect(say(worth(0, { odds: { better: 0, by: 0, torn: true, changes: [] } }))).toBe('Some nights are better with it, and some worse.');
  expect(say(worth(0))).toBe('Most nights come to the same without it.');
  // The same is said there as in the list: what it is for counts, and one of which all is taken back is worth nothing, whatever its number seems to be.
  const hens = { of: { p: 'ember', key: 'fox' }, shows: ['hen'], was: 21, now: 9, differs: true, steady: true, never: false };
  expect(say(worth(0, { purpose: hens }))).toBe('Hens that went with the fox: 9 a night with it, and 21 without it.');
  expect(say(worth(132, { undone: { n: 25, times: 25, by: 0, most: 25 } }))).toBe('All of what it does is taken back in the same moment, 25 times a night.');
});

test('somebody who opens the page again in the same evening reads the same of every habit, and nobody does after a night', () => {
  const session = page();
  judge(session);
  const all = session.life.habits;
  const say = (of: Session) => all.map((x) => { const v = verdictOf(game, of, x); return v && [v.word, v.odds.by]; });
  const was = say(session);
  const open = (text: string, ms = 0) => {
    vi.advanceTimersByTime(ms);
    vi.stubGlobal('localStorage', { getItem: () => text, setItem: () => {} });
    return new Session(game);
  };
  // Seconds later a night begins somewhat otherwise, and might say something else.
  const later = open(session.text(), 40_000);
  expect(say(later)).toEqual(was);
  expect(say(open(later.text(), 40_000))).toEqual(was);
  expect(say(open(session.text(), 8 * 3600_000)).every((x) => x === undefined)).toBe(true);
  // So has one from when three nights of four were enough, which kept what each of them came to: its numbers may have been luck.
  const before4 = JSON.parse(session.text()) as { judged: { worth: [string, object][] } };
  before4.judged.worth = before4.judged.worth.map(([key, worth]) => [key, { ...worth, gains: [40, 40, 40, -3] }]);
  expect(say(open(JSON.stringify(before4))).every((x) => x === undefined)).toBe(true);
  // A save from before any of this was kept, or one that somebody has written over, has it found out anew.
  const { judged: _, ...before } = JSON.parse(session.text()) as Record<string, unknown>;
  for (const text of [JSON.stringify(before), JSON.stringify({ ...before, judged: { at: 'then' } })]) expect(say(open(text)).every((x) => x === undefined)).toBe(true);
});

test('whoever is told to let one rest, or to change a word, has that tried on twice as many nights, and all that rest can rest together', () => {
  const session = page(game, drowns, does('idles', 'smoke', 'light'));
  judge(session);
  const { habits } = session.life;
  const words = habits.map((x) => ({ x, v: verdictOf(game, session, x)! }));
  expect(words.every(({ v }) => v.word !== undefined)).toBe(true);
  expect(words.filter(({ v }) => v.word !== 'leave').length).toBeGreaterThan(0);
  const rest = words.filter(({ v }) => v.word === 'rest').map(({ x }) => x);
  const good = (by: readonly number[]) => by.filter((x) => x > 0).length >= SURE - 1 && by.reduce((a, b) => a + b, 0) / SURE >= ACT - 1;
  if (rest.length > 0) expect(good(gain(session, habits, habits.filter((x) => !rest.includes(x)), SURE))).toBe(true);
  for (const { x, v } of words) if (v.word === 'change') expect(good(gain(session, habits, withDraft(session.life, v.way!.draft), SURE)), x.name).toBe(true);
  expect(sayAll(game, session)).toMatch(/^(Let|Change) .*\. The others can stay as they are\.$/);
  // Nobody is told of harm where nothing is to be done about it.
  for (const { v } of words) if (v.word === 'leave') expect(numberOf(game, v)).not.toContain('−');
});

test('a habit without which there is less good of what somebody minds is left, whatever the number says, and that good is named', () => {
  const plain = page(game, drowns);
  judge(plain);
  expect(verdictOf(game, plain, named(plain, 'drowns'))!.word).not.toBe('leave');
  // Somebody who would be sorry to see the candle drown less often.
  const on = minding([{ tale: 'drowned' }]);
  const session = page(on, drowns);
  session.life = { ...session.life, firsts: { ...session.life.firsts, 'tale:ember.drowned': 1 } };
  judge(session, on);
  const x = named(session, 'drowns');
  const v = verdictOf(on, session, x)!;
  expect([v.word, v.odds.better, numberOf(game, v)]).toEqual(['leave', -1, '']);
  const { many } = on.pastimes.get('ember')!.tales.drowned!;
  expect(v.minded[0]!.good).toBe(true);
  expect(sayVerdict(on, session.life, x, v)).toMatch(new RegExp(`^Keep it\\. ${many!.replace(/^./, (y) => y.toUpperCase())}: .* a night with it, and (none|\\d+) without it\\. But all in all most nights are worse with it, by \\d+\\.$`));
});

test('while the page finds out what is to be done it says about which habit, and what is wrong with that one', () => {
  const session = page(game, drowns);
  const said = new Set<string>();
  whole(judgeAll(game, session, () => said.add(sayAll(game, session))));
  expect(said).toContain('The page tries what else to do with “drowns”, which seems to do harm: less light.');
  expect(sayAll(game, session)).not.toMatch(/tries what else/);
});

test('one that was called again and again and never did anything is something to do, wherever that is counted, and one that only has nothing to do tonight is not', () => {
  const never = { p: 'ember', key: 'wax', op: 'atLeast', v: 9000 } as const;
  const vain = (name: string): HabitDraft => ({ ...drowns, name, ifs: [never] });
  const session = page(game, vain('called'), vain('new'));
  const heard = (name: string, n: number) => { session.life = { ...session.life, habits: session.life.habits.map((x) => (x.name === name ? { ...x, heard: n } : x)) }; };
  heard('called', 300);
  judge(session);
  const { habits } = session.life;
  const [called, young] = [named(session, 'called'), named(session, 'new')];
  const verdict = (x: Habit) => verdictOf(game, session, x);
  expect(verdict(called)).toMatchObject({ word: 'redo', idle: true });
  expect(verdict(young)).toMatchObject({ word: 'leave', idle: true });
  expect(sayVerdict(game, session.life, called, verdict(called)!)).toBe('Rewrite it, or let it rest. It was called 300 times, and it has never done anything.');
  // The list, the line at the top and the morning go by the same.
  expect(toDo(habits, verdict)).toContain(called);
  expect(idleOnes(habits, verdict)).toEqual([young]);
  const n = toDo(habits, verdict).length;
  expect(sayAll(game, session)).toMatch(/rewrite one of them, or let it rest\. The others can stay as they are\.$/i);
  heard('called', 0);
  judge(session);
  expect(toDo(session.life.habits, verdict)).toHaveLength(n - 1);
  expect(sayAll(game, session)).not.toMatch(/rewrite/i);
});

test('a verdict says what to do, on which card, and what for, people before nights', () => {
  const { life } = page();
  const x = fresh({ ...drowns, ifs: [{ p: 'ember', key: 'wax', op: 'under', v: 300 }] }, 900, 0);
  const v = (more: Partial<Verdict>): Verdict => ({ odds: { better: 0, by: 0, changes: [] }, minded: [], idle: false, word: 'leave', ...more });
  const odds = (by: number) => ({ better: Math.sign(by) as 1, by, changes: [{ p: 'ember', key: 'light', by, gone: false }] });
  const births = { say: 'births, 8 a night and 1 without it', good: true, of: 'hamlet.born', often: { say: 'births', was: 1, now: 8 } };
  const fewer = { say: 'fewer people', good: false, else: 'more people' };
  const say = (more: Partial<Verdict>, most = 1) => { const y = v(more); return `${numberOf(game, y)} ${sayVerdict(game, life, x, y, most)}`.trim(); };
  // Nobody has to ask whether that is what there is with it or without it.
  expect(say({ odds: odds(52) })).toBe('+5 Keep it. Without it: less light.');
  expect(say({ odds: odds(52), minded: [births] }, 2)).toBe('+5 Keep it. Births: 8 a night with it, and 1 without it. Without it: less light.');
  expect(say({ odds: odds(-52), minded: [births] })).toBe('Keep it. Births: 8 a night with it, and 1 without it. But all in all most nights are worse with it, by 5.');
  // Where there is nothing to do about one it is only said how often it does something, and never that nights come to the same.
  const acts = { asked: 160, did: 20, nights: 4, idle: 0, calling: 4 };
  for (const more of [{ odds: odds(-12) }, { odds: { ...odds(0), torn: true as const } }, {}]) expect(say({ ...more, acts })).toBe('It does something 5 times a night, of the 40 times that it is called.');
  expect(say({ acts: { ...acts, asked: 24 } })).toBe('It does something 5 times a night.');
  expect(say({ odds: odds(-52), word: 'rest' })).toBe('−5 Let it rest. Without it: more light.');
  expect(say({ odds: odds(-52), minded: [fewer], word: 'rest' }, 2)).toBe('−5 Let it rest. Without it: more people, more light.');
  // What it was written for comes first, also where it makes no difference to that.
  const purpose = { of: { p: 'ember', key: 'draught' }, shows: ['blown'], was: 9, now: 2, differs: true, steady: true, never: false };
  expect(say({ odds: odds(52), purpose }, 0)).toBe('+5 Keep it. Times that a draught put it out: 2 a night with it, and 9 without it.');
  expect(say({ odds: odds(52), purpose: { ...purpose, now: 9, differs: false, steady: false } }, 0)).toBe('+5 Keep it. Without it: less light.');
  // No figure stands with a piece of advice that says nothing for it, whether or not two numbers are apart.
  for (const now of [9, 12, 6]) expect(say({ odds: odds(52), purpose: { ...purpose, now, differs: false, steady: false } }, 2)).toBe('+5 Keep it. Without it: less light.');
  expect(say({ purpose })).toBe('Keep it. Times that a draught put it out: 2 a night with it, and 9 without it.');
  // One that is to rest says why, also where it does what it is for: that comes second, and it is said that it speaks against the advice.
  expect(say({ odds: odds(-52), purpose, word: 'rest' }, 0)).toBe('−5 Let it rest. Without it: more light, although it helps with something. Times that a draught put it out: 2 a night with it, and 9 without it.');
  // The same where it is kept although what it is for goes worse.
  expect(say({ odds: odds(52), purpose: { ...purpose, was: 2, now: 9 } }, 0)).toBe('+5 Keep it. Without it: less light, although something is worse for it. Times that a draught put it out: 9 a night with it, and 2 without it.');
  // Of days with work left over there had better be fewer, so one with which there are fewer is worth keeping, and one with which there are more is not.
  const idle = { of: { p: 'hamlet', key: 'grown' }, shows: ['undone'], was: 18, now: 10, differs: true, steady: true, never: false };
  expect(say({ purpose: idle }, 0)).toBe('Keep it. Days on which work was left undone: 10 a night with it, and 18 without it.');
  expect(say({ purpose: { ...idle, was: 10, now: 18 } }, 0)).toBe('Days on which work was left undone: 18 a night with it, and 10 without it. All in all most nights come to the same.');
  expect([saysSomething(game, v({ purpose: idle })), saysSomething(game, v({}))]).toEqual([true, false]);
  // What may be chance is no news of it, also before it is known what is to be done.
  for (const word of ['leave', undefined] as const) expect(say({ word, acts, purpose: { ...purpose, was: 31, now: 26, differs: false, steady: false } })).toMatch(/^It does something 5 times a night/);
  const change = (at: number, draft: Partial<HabitDraft>) => say({ odds: odds(-52), word: 'change', way: { at, draft: { ...x, ...draft } } });
  expect(change(1, { ifs: [{ ...x.ifs[0]!, v: 200 }] })).toBe('−5 Change “if the tallow is under 3 tenths” to “if the tallow is under 2 tenths”. Without it: more light.');
  expect(change(1, { ifs: [] })).toBe('−5 Throw away “if the tallow is under 3 tenths”. Without it: more light.');
  expect(change(-1, { ifs: [...x.ifs, { p: 'ember', key: 'wick', op: 'atLeast', v: 500 }] })).toBe('−5 Add “if the wick is at least 5 tenths”. Without it: more light.');
  expect(say({ word: 'redo', why: 'It is the same dog.' })).toBe('Rewrite it, or let it rest. It is the same dog.');
  // One of a lot that has to stay while others of it rest is not told that it can.
  expect(say({ word: 'redo', why: 'It is the same dog.', stays: true })).toBe('Rewrite it. On other nights it may be missed. It is the same dog.');
  // While it is being tried nobody is told anything else.
  expect(say({ odds: odds(-52), word: undefined })).toBe('It seems to do harm: less light, by 5.');
  expect(say({ odds: { ...odds(-52), changes: [] }, word: undefined, tells: [{ of: 'ember.drowned', was: 0, now: 3, way: -1 }] })).toMatch(/^It seems to do harm: most nights are worse with it, by 5\. .+: 3 a night with it, and none without it\.$/);
});

test('only one that never did anything is said never to, and whoever has done something since the last evening can stay', () => {
  const { life } = page();
  const idle = (asked: boolean | undefined, since: number | undefined, done = 0, heard = 0, waits = asked === false && done > 0) => {
    const [x, v] = [{ ...fresh(drowns, 900, 0), done, heard }, { odds: { better: 0, by: 0, changes: [] }, minded: [], idle: true, word: 'leave', asked, since, ...(waits && { waits }) } as unknown as Verdict];
    return { say: sayVerdict(game, life, x, v), room: idleOnes([x], () => v).length === 1 };
  };
  expect(idle(true, 0)).toEqual({ say: 'On nights like this one it is called and never does anything, and only takes up room.', room: true });
  expect(idle(true, 0, 40)).toEqual({ say: 'On nights like this one it is called and does nothing, and only takes up room.', room: true });
  expect(idle(true, 12, 17)).toEqual({ say: 'It can stay. It has done something 12 times since last evening. On nights like this one it is called and finds nothing to do.', room: false });
  // One that is only called with somebody there is judged by that, and one that nothing has ever called says so.
  expect(idle(false, 0, 130)).toEqual({ say: expect.stringMatching(/^It can stay\. It has done something 130 times\. It waits for the next time .+\.$/) as string, room: false });
  expect(idle(false, 0)).toEqual({ say: 'Nothing calls it on nights like this one, and nothing ever has.', room: true });
  expect(idle(false, 0, 0, 9)).toEqual({ say: 'Nothing calls it on nights like this one, and it has never done anything.', room: true });
  // One that has been called, and could do nothing, has been called all the same.
  expect(idle(false, 0, 0, 1, true).say).not.toMatch(/Nothing has called it|nothing ever has/);
  const waits = (over: Partial<Habit>) => { const x = { ...fresh(drowns, 900, life.now), ...over }; return sayVerdict(game, life, x, { odds: { better: 0, by: 0, changes: [] }, minded: [], idle: true, word: 'leave', asked: false, waits: true }); };
  expect(waits({})).toMatch(/^It can stay\. Nothing has called it yet\. /);
  expect(waits({ heard: 1 })).toMatch(/^It can stay\. It has been called once, and has not done anything yet\. /);
  expect(waits({ before: 7 })).toMatch(/^It can stay\. Nothing has called it yet since you rewrote it\. /);
  // Where nobody took note of the last evening nobody says that it did nothing since.
  expect(idle(true, undefined, 40)).toEqual({ say: 'It can stay. It has done something 40 times. On nights like this one it is called and finds nothing to do.', room: false });
});

test('what a habit has done since the last evening is known after a short break as well, and in a save from before anybody counted', () => {
  const save = JSON.parse(old) as { acted?: unknown; left: Life; life: Life };
  expect(save.acted).toBeUndefined();
  const at = (text: string, ms = 0): Session => {
    vi.useFakeTimers({ now: (JSON.parse(text) as { wall: number }).wall + ms, toFake: ['Date'] });
    vi.stubGlobal('localStorage', { getItem: () => text, setItem: () => {} });
    return new Session(game);
  };
  const session = at(old);
  const was = (id: number) => save.left.habits.find((y) => y.id === id)?.done ?? 0;
  const all = session.life.habits.filter((x) => x.made < save.left.now);
  expect(all.some((x) => x.done > was(x.id))).toBe(true);
  for (const x of all) expect(session.since(x)).toBe(x.done - was(x.id));
  // What was written since has done all that it did since then.
  expect(session.since({ id: 900, made: session.life.now, done: 3 })).toBe(3);
  const later = at(session.text(), 120_000);
  expect(later.left!.now).toBeGreaterThan(save.left.now);
  for (const x of later.life.habits.filter((y) => y.made < save.left.now)) expect(later.since(x)).toBe(x.done - was(x.id));
});

test('one that had nothing to do is asked once more after somebody has given it something to do', () => {
  const village = readFileSync(new URL('./saves/v10-pastime-2.json', import.meta.url), 'utf8');
  vi.useFakeTimers({ now: (JSON.parse(village) as { wall: number }).wall, toFake: ['Date'] });
  vi.stubGlobal('localStorage', { getItem: () => village, setItem: () => {} });
  const session = new Session(game);
  const { life } = session;
  const s = life.pastimes.hamlet!.s as Hamlet;
  const tells: HabitDraft = { name: 'tells', when: { p: 'hamlet', key: 'died' }, ifs: [], dos: [{ p: 'hamlet', key: 'tell', args: { who: '@youngest', of: '@word' } }] };
  session.life = { ...life, ennui: 900, habits: withDraft({ ...life, habits: [] }, tells), nextHabit: life.nextHabit + 1 };
  const [x] = session.life.habits as [Habit];
  const worth = () => whole(judgeOne(game, session, session.life.habits, x));
  expect(worth()).toMatchObject({ idle: true });
  const oldest = [...s.people].sort((a, b) => a.till - b.till)[0]!;
  session.life = { ...session.life, now: life.now + 61, pastimes: { ...life.pastimes, hamlet: { ...life.pastimes.hamlet!, s: { ...s, asks: { ...s.asks, ever: true }, word: { ...s.word, who: oldest.id, given: true } } } } };
  expect(tonight(game, session).now).toBe(life.now);
  expect(worth()).toMatchObject({ idle: false });
  // What it is for is counted on the nights of the evening before that, on which nothing had called it: nobody is told that there was none of it, beside what the others are better or worse by.
  for (const most of [0, 2]) expect(sayVerdict(game, session.life, x, { ...worth(), odds: { better: 1, by: 40, nights: 8, changes: [] }, word: 'leave' }, most)).not.toMatch(/none/);
});

test('of one that does nothing it is said how often it is called and why nothing comes of it, whether the evening has just begun or goes on, and of one that is only offered no more than that', () => {
  const session = page();
  const full: HabitDraft = { ...drowns, name: 'full', when: { p: 'ember', key: 'dark' }, ifs: [{ p: 'ember', key: 'wax', op: 'atLeast', v: 9000 }] };
  const habits = withDraft(session.life, full);
  const x = habits.at(-1)!;
  const [says, { life }] = [[] as string[], session];
  for (const later of [0, 30]) {
    session.life = { ...life, now: life.now + later };
    expect(whole(judgeOne(game, session, habits, x))).toMatchObject({ idle: true, asked: true });
    says.push(whole(sayUntried(game, session, nightAhead(session), { life: justNow(game, session), habits }, x)));
  }
  for (const say of says) expect(say).toMatch(/^It is called \d+ times a night, and never does anything\. “If the tallow is at least .+” holds it back\.$/);
  const offered = (draft: HabitDraft) => { const it = withIt(session, draft); return sayOffered(game, session, it.x, whole(judgeWhole(game, session, it.habits, it.x)), AT_THE_DOOR); };
  expect(offered(full)).toMatch(/^Most nights come to the same without it: “if the tallow is at least .+” holds it back, each of the \d+ times a night that it is called\.$/);
  expect(offered({ ...full, when: { p: 'ember', key: 'nothing' } })).toBe('“Something”: never on nights like this one. With you away it has nothing to do.');
});

test('one that rests or is only offered has the number and the words that the list has for it once it is there', () => {
  const session = page(game, drowns);
  const x = named(session, 'drowns');
  session.send({ do: 'rest', id: x.id, on: false });
  const { x: it, habits } = withIt(session, session.life.habits.find((y) => y.id === x.id)!);
  const before = whole(judgeWhole(game, session, habits, it));
  expect(sayOffered(game, session, it, before, ASLEEP)).toMatch(/^(Let it rest on: awake, it would make most nights worse, by about \d+|−\d+ (Change|Add|Throw away))/);
  session.send({ do: 'rest', id: x.id, on: true });
  judge(session);
  const after = verdictOf(game, session, session.life.habits.find((y) => y.id === x.id)!)!;
  expect([numberOf(game, after), sayVerdict(game, session.life, x, after)]).toEqual([numberOf(game, before), sayVerdict(game, session.life, x, before)]);
});

test('a habit that takes ennui says so where it is only listed, and how much it took in the last night as long as that is remembered', () => {
  const session = page();
  const { life } = session;
  const night = session.night()!;
  const pays: Pick<Habit, 'id' | 'dos'> = { id: 7, dos: [{ p: 'ember', key: 'sit', args: {} }] };
  const on = createGame(pastimes.map((p) => (p.id === 'ember' ? { ...p, deeds: { ...p.deeds, sit: { ...p.deeds.trim!, costs: () => '34 ennui' } } } as Pastime : p)), twists, rooms);
  const spent = (...at: number[]): Life => ({ ...life, spent: at.map((x) => ({ at: x, n: 17, what: 'to sit', by: 7 })) });
  expect(sayTakes(on, spent(), pays)).toBe('Takes 34 ennui each time');
  expect(sayTakes(on, spent(night.from + 5, night.to - 5, night.to + 5), pays)).toBe('Took 34 ennui last night');
  // Only the last few times are remembered.
  expect(sayTakes(on, spent(...Array.from({ length: 8 }, (_, i) => night.from + 10 + i)), pays)).toBe('Takes 34 ennui each time');
  expect(sayTakes(on, spent(), { ...pays, dos: drowns.dos })).toBe('');
});

test('what the evening before the last night speaks against is not advised, and somebody who is told to have it as they had it before hears that it was the worse way then', () => {
  const session = page();
  const x = session.life.habits.find((y) => y.on && y.dos[0]!.key === 'light')!;
  const never: Habit = { ...x, ifs: [{ p: 'ember', key: 'wax', op: 'atLeast', v: 9000 }] };
  // It does nothing as it is written now, and did good as it was: nights of both evenings say so.
  session.life = { ...session.life, habits: session.life.habits.filter((y) => y === x || y.dos[0]!.key !== 'light').map((y) => (y === x ? never : y)) };
  const worth = whole(judgeOne(game, session, session.life.habits, never));
  const found = () => whole(wordFor(game, session, session.life.habits, never, worth));
  expect(lastEve(session)).toBe(session.left);
  expect(found()).toMatchObject({ word: 'change', way: { draft: { ifs: [] } } });
  expect(found().turned).toBeUndefined();
  session.tried = { [x.id]: { was: { name: x.name, on: true, when: x.when, ifs: [], dos: x.dos } } };
  // What was only changed this morning was not otherwise until last evening.
  expect(found().turned).toBeUndefined();
  session.left = { ...session.left!, habits: session.left!.habits.map((y) => (y.id === x.id ? never : y)) };
  const turned = found();
  expect(turned.turned!.then).toBeGreaterThan(0);
  const say = (then: number) => sayVerdict(game, session.life, never, { ...worth, ...turned, turned: { then, now: 200 } });
  expect(say(-40)).toMatch(/You had it like that until last evening, and nights were worse for it then, by 4\. They are others now\.$/);
  expect(say(40)).toMatch(/You had it like that until last evening, and it was no worse then\.$/);
  // An evening on which nothing was as it is now says the opposite, and then it is let be.
  const rest = { better: 0 as const, by: 0, changes: [] };
  expect(sayVerdict(game, session.life, x, { odds: rest, minded: [], idle: false, word: 'leave', turned: { then: 30, now: -70 } })).toBe('Nights like the last one are better with it, by 3, and nights like this one worse, by 7. That is no reason to change it yet.');
});

test('what stands in the way of a habit of which little comes is said, with how often it does', () => {
  const session = page();
  const { life } = session;
  const x: Habit = { ...life.habits[0]!, done: 0, calls: [], ifs: [{ p: 'ember', key: 'wax', op: 'under', v: 300 }] };
  const other = life.habits[1]!;
  const say = (acts: Partial<AskedOn>) => sayVerdict(game, life, x, { odds: { better: 0, by: 0, nights: 8, changes: [] }, minded: [], idle: acts.did === 0, asked: true, word: 'leave', acts: { asked: 0, did: 0, nights: 8, idle: 0, calling: 8, ...acts } });
  expect(say({ asked: 400, did: 80, held: { card: 1, n: 300 } })).toBe('It does something 10 times a night. “If the tallow is under 3 tenths” holds it back, 38 of the 50 times a night that it is called.');
  expect(say({ asked: 400, did: 80, held: { card: 2, n: 300 }, first: { h: other.id, n: 290 } })).toMatch(/^It does something 10 times a night\. “.+” is asked before it and leaves it nothing to do, 36 of the 50 times a night that it is called\.$/);
  expect(say({ asked: 1704, did: 10, held: { card: 2, n: 1694 } })).toBe('It does something once a night, of the 213 times that it is called.');
  expect(say({ asked: 24, did: 20 })).toBe('It does something 3 times a night.');
  expect(say({ asked: 400, did: 390 })).toBe('It does something 49 times a night.');
  expect(say({ asked: 400, did: 0, held: { card: 1, n: 400 } })).toBe('It is called 50 times a night, and does nothing. “If the tallow is under 3 tenths” holds it back, each of the 50 times a night that it is called.');
});

test('what lies there at rest, word for word, is woken and not written anew', () => {
  const session = page();
  const x = session.life.habits.find((y) => y.on && y.dos[0]!.key === 'light')!;
  const twin: Habit = { ...x, id: 990, name: 'the old one', on: false, ifs: [{ p: 'ember', key: 'wax', op: 'under', v: 300 }] };
  session.life = { ...session.life, habits: [...session.life.habits, twin] };
  const draft = { id: x.id, name: x.name, when: x.when, ifs: twin.ifs, dos: x.dos };
  expect(twinOf(session.life, draft)).toBe(twin);
  const v: Verdict = { odds: { better: 0, by: 0, changes: [] }, minded: [], idle: false, word: 'change', by: 40, way: { at: -1, draft } };
  expect(sayVerdict(game, session.life, x, v)).toBe('Wake “the old one” in its place: it has “if the tallow is under 3 tenths”. Most nights are better like that, by 4.');
  // One that is awake is nothing new, and nobody is told of it.
  const all = othersLike(game, session.life, { ...draft, ifs: [] });
  expect(all.some((y) => JSON.stringify(y.draft.ifs) === JSON.stringify(twin.ifs) || y.draft.ifs.length > 0)).toBe(true);
  const [one] = all.filter((y) => y.draft.ifs.length > 0) as [(typeof all)[number]];
  const awake: Habit = { ...twin, on: true, ifs: one.draft.ifs, dos: one.draft.dos, when: one.draft.when };
  expect(othersLike(game, { ...session.life, habits: [...session.life.habits, awake] }, { ...draft, ifs: [] }).some((y) => JSON.stringify(y.draft.ifs) === JSON.stringify(awake.ifs))).toBe(false);
});

test('one whose child knows better is told to let it have its way, and of any other child nothing is said', () => {
  const low = (ifs: Habit['ifs']): HabitDraft => ({ ...does('feeds', 'low', 'feed'), ifs });
  /** Somebody who feeds it only while a gale is on its way, with a child that does without one of its cards, or that has one more. */
  const says = (mine: Habit['ifs'], its: Habit['ifs']) => {
    const session = page(game, low(mine));
    const { life } = session;
    const x = named(session, 'feeds');
    const young = { parent: x.id, made: x.made, name: 'its child', ifs: its, dos: x.dos, what: 'less', born: 1, tries: 1, acts: true, differs: true, nights: 1 };
    session.life = { ...life, twists: ['children'], habits: life.habits.filter((y) => y === x || y.dos[0]!.key !== 'feed'), pastimes: { ...life.pastimes, children: { v: 2, opened: 0, folded: false, next: life.now + 60, s: { lines: {}, young: [young], names: {}, after: {}, last: '', away: false } } } };
    judge(session);
    const v = verdictOf(game, session, x)!;
    return { v, say: sayVerdict(game, session.life, x, v) };
  };
  const gale = { p: 'ember', key: 'force', op: 'atLeast', v: 3 } as const;
  const better = says([gale], []);
  expect(better.v).toMatchObject({ word: 'change', way: { child: true } });
  expect(better.v.by).toBeGreaterThanOrEqual(ACT);
  expect(better.say).toMatch(/^Let its child have its way: it does without “if the draught is at least a gale”\. Most nights are better like that, by \d+\.$/);
  const worse = says([], [gale]);
  expect([worse.v.word, worse.v.way]).toEqual(['leave', undefined]);
  expect(worse.say).not.toMatch(/child/);
});

test('a habit that has done the same too often for its own place is not said to be able to stay, until it is written anew', () => {
  const session = page(game, does('shows', 'nothing', 'feed'));
  const { life } = session;
  const at = life.now - 5;
  const x = named(session, 'shows');
  const called = (...cards: number[]): Habit => ({ ...x, made: at - 100, heard: cards.length, done: cards.length, calls: cards.map((card, i) => ({ at: at - (cards.length - 1 - i) * 10, card })) });
  const tale = (kind: string) => ({ at, p: 'ember', kind, d: {}, w: 7, h: x.id, card: 1 });
  const say = (h: Habit, kind = 'known') => {
    session.life = { ...life, lately: [...life.lately, tale(kind)], habits: life.habits.map((y) => (y.id === x.id ? h : y)) };
    judge(session);
    return [sayVerdict(game, session.life, h, verdictOf(game, session, h)!), sayAll(game, session)] as const;
  };
  const [one, all] = say(called(0, 1));
  expect(one).toMatch(/^Rewrite it, or let it rest\. The Ember has complained of it: “.+”$/);
  expect(all).toMatch(/rewrite one of them, or let it rest\. The others can stay as they are\.$/i);
  // Where it went well after that, where something else went wrong beside it, or where it was written since, there is no complaint.
  for (const [h, kind] of [[called(1, 0), 'known'], [called(0, 1), 'drowned'], [{ ...called(0, 1), made: at + 1 }, 'known']] as [Habit, string][]) expect(say(h, kind)[0]).not.toMatch(/complained/);
});

test('whoever lays several to rest because nights are no worse without them is told the same of waking them', () => {
  const session = page(game, drowns);
  const those = session.life.habits.filter((x) => x.dos[0]!.key === 'feed');
  const { odds } = whole(ifWithout(game, session, those));
  session.life = { ...session.life, habits: session.life.habits.map((x) => (those.includes(x) ? { ...x, on: false } : x)) };
  expect(whole(ifAwake(game, session, [...those].reverse()))).toMatchObject({ better: odds.better === 0 ? 0 : -odds.better, by: odds.by === 0 ? expect.closeTo(0) as number : -odds.by });
  // Whoever wants something else since is told of that.
  session.wish = { p: 'ember', part: 'light' };
  expect(whole(ifAwake(game, session, those)).wish).toMatchObject({ way: 1 });
});

test('what is said of several that rest stays said, whatever is changed beside them, and one that somebody looks into is gone through as well', () => {
  const session = page(game, drowns);
  const x = named(session, 'drowns');
  session.life = { ...session.life, habits: session.life.habits.map((y) => (y === x ? { ...y, on: false } : y)) };
  const those = session.life.habits.filter((y) => !y.on);
  const was = whole(ifAwake(game, session, those));
  expect(was.better).toBe(-1);
  session.life = { ...session.life, habits: session.life.habits.filter((y) => y.dos[0]!.key !== 'light') };
  expect(whole(ifAwake(game, session, those))).toBe(was);
  judge(session);
  const good = session.life.habits.find((y) => y.on)!;
  looksInto(game, session, good);
  expect(allJudged(game, session)).toBe(false);
  judge(session);
  looksInto(game, session, good);
  expect(allJudged(game, session)).toBe(true);
});

test('one that does good and has been complained of is kept, with what was said against it', () => {
  const { life } = page();
  const v = { odds: { better: 1, by: 52, changes: [{ p: 'ember', key: 'light', by: 52, gone: false }] }, minded: [], idle: false, word: 'leave', blamed: 'The Ember has complained of it: “It is the same dog as always.”' } as unknown as Verdict;
  expect(sayVerdict(game, life, life.habits[0]!, v)).toBe('Keep it. Without it: less light. The Ember has complained of it: “It is the same dog as always.”');
});

/** Pastime 1, but for its wick, which has seen through whoever trims it at every draught. */
const seenThrough = createGame(pastimes.map((p) => (p.id === 'ember' ? { ...p, deeds: { ...p.deeds, light: { ...p.deeds.light!, act: (s, args, ctx) => { if (ctx.habit > 0) ctx.tell('known', 7); return p.deeds.light!.act(s, args, ctx); } } } } as Pastime : p)), twists, rooms);

test('what is said of several for one reason is said of all of them at once, tried without all of them, and one press lays them to rest and another wakes them', () => {
  const strikes = ['one', 'two', 'three'].map((name, i): HabitDraft => ({ ...does(name, 'dark', 'light'), ifs: [{ p: 'ember', key: 'wax', op: 'under', v: 700 + i * 100 }] }));
  const session = page(seenThrough, ...strikes);
  const { life } = session;
  // Whoever strikes the match first leaves nothing for the others, so each has the dark to itself in turn.
  const [one, two, three] = strikes.map(({ name }) => named(session, name)) as [Habit, Habit, Habit];
  const tale = (x: Habit, at: number) => ({ at, p: 'ember', kind: 'known', d: {}, w: 7, h: x.id, card: 2 });
  const old = [one, two, three].map((x) => ({ ...x, made: life.now - 100, heard: 9, done: 9, calls: [{ at: life.now - 5, card: 2 }] }));
  session.life = { ...life, habits: [...life.habits.filter((x) => x.dos[0]!.key !== 'light' && !strikes.some((y) => y.name === x.name)), ...old], lately: [...life.lately, tale(one, life.now - 9), tale(two, life.now - 7), tale(three, life.now - 5)] };
  judge(session, seenThrough);
  const verdict = (x: Habit) => verdictOf(seenThrough, session, x);
  const mine = () => session.life.habits.filter((x) => strikes.some((y) => y.name === x.name));
  for (const x of mine()) expect(verdict(x)!.like).toBe(3);
  const lots = wornLots(seenThrough, session, verdict);
  expect(lots).toHaveLength(1);
  const [lot] = lots as [(typeof lots)[number]];
  expect([...lot.all, ...lot.good].map((x) => x.id).sort()).toEqual(mine().map((x) => x.id).sort());
  expect(lot.say).toMatch(/^3 of your habits do the same too often for the Ember: “.+”$/);
  // It is said once: under that beside each of them only that there are others, and in full wherever it stands alone.
  for (const x of lot.all) expect(sayVerdict(seenThrough, session.life, x, verdict(x)!, 0, true)).toBe('Rewrite it, or let it rest. It does the same too often for the Ember, and so do 2 others.');
  for (const x of lot.all) for (const most of [0, 2]) expect(sayVerdict(seenThrough, session.life, x, verdict(x)!, most)).toMatch(/and so do 2 others: “.+”$/);
  expect(lot.all.map((x) => isSaidBefore(seenThrough, session, x, lot.all))).toEqual(lot.all.map((_, i) => i > 0));
  // One that does good all the same is none of those that can rest, and is not counted among them.
  const [apart] = wornLots(seenThrough, session, (x) => (x === lot.all[0] ? { ...verdict(x)!, word: 'leave', blamed: 'It is the same dog.' } : verdict(x))) as [Lot];
  expect([apart.good, apart.all]).toEqual([lot.all.slice(0, 1), lot.all.slice(1)]);
  expect(apart.say).toMatch(/^2 of your habits do the same too often/);
  whole(ifLaid(seenThrough, session, lot.all));
  expect(sayLot(seenThrough, lot, knownWithout(seenThrough, session, lot.all))).toMatch(/^Without /);
  session.lay(lot.all.map((x) => x.id));
  judge(session, seenThrough);
  expect(wornLots(seenThrough, session, verdict)).toEqual([]);
  expect(session.asleep()[0]!.map((x) => x.id)).toEqual(lot.all.map((x) => x.id));
  session.wake(session.asleep()[0]!);
  expect(mine().every((x) => x.on)).toBe(true);
});

test('once a place has complained of one habit nobody has to lay it to rest to hear of the next: all of which it says the same on nights like this one are named, also after the page is opened again', () => {
  const session = page(seenThrough, { ...does('spare', 'dark', 'light'), ifs: [{ p: 'ember', key: 'wax', op: 'under', v: 500 }] });
  const { life } = session;
  const strikes = life.habits.filter((x) => x.dos[0]!.key === 'light');
  expect(strikes.length).toBeGreaterThan(1);
  const [first, second] = strikes as [Habit, Habit];
  const say = (of: Session) => of.life.habits.flatMap((x) => (verdictOf(seenThrough, of, x)?.like ? [x.id] : []));
  judge(session, seenThrough);
  // It would say so of the first match of every night, but has not said it of any habit yet.
  expect(say(session)).toEqual([]);
  session.life = { ...session.life, lately: [...life.lately, { at: life.now - 5, p: 'ember', kind: 'known', d: {}, w: 7, h: second.id, card: 2 }], habits: session.life.habits.map((x) => (x === second ? { ...x, made: life.now - 100, calls: [{ at: life.now - 5, card: 2 }] } : x)) };
  // What it has said of one is known before anything is asked, and is told by itself until all of it is known.
  const { judged: _, ...unknown } = JSON.parse(session.text()) as Record<string, unknown>;
  vi.stubGlobal('localStorage', { getItem: () => JSON.stringify(unknown), setItem: () => {} });
  const opened = new Session(seenThrough);
  expect(allJudged(seenThrough, opened)).toBe(false);
  expect([first, second].map((x) => complainedOf(seenThrough, opened, x))).toEqual(['', expect.stringMatching(/^The Ember has complained of it: “.+”$/)]);
  judge(session, seenThrough);
  expect([first, second].map((x) => complainedOf(seenThrough, session, x))).toEqual(['', '']);
  expect(say(session)).toEqual([first.id, second.id].sort((a, b) => a - b));
  const text = session.text();
  vi.stubGlobal('localStorage', { getItem: () => text, setItem: () => {} });
  expect(say(new Session(seenThrough))).toEqual(say(session));
  // The save of an evening from before that was kept opens, and has only what was said.
  const before = JSON.parse(text) as { judged: { words: [string, { tired?: unknown }][] } };
  for (const [, x] of before.judged.words) delete x.tired;
  vi.stubGlobal('localStorage', { getItem: () => JSON.stringify(before), setItem: () => {} });
  const older = new Session(seenThrough);
  expect(older.life.habits.flatMap((x) => (verdictOf(seenThrough, older, x)?.why ?? verdictOf(seenThrough, older, x)?.blamed ? [x.id] : []))).toEqual([second.id]);
});

test('a habit whose occasion is over is not told off for having nothing to do: it says when it last did something and what it waits for', () => {
  const village = readFileSync(new URL('./saves/v10-pastime-2.json', import.meta.url), 'utf8');
  vi.useFakeTimers({ now: (JSON.parse(village) as { wall: number }).wall, toFake: ['Date'] });
  vi.stubGlobal('localStorage', { getItem: () => village, setItem: () => {} });
  const session = new Session(game);
  const { life } = session;
  const s = life.pastimes.hamlet!.s as Hamlet;
  // Nothing is forgotten any more, and nobody will forget anything tonight.
  const reads: HabitDraft = { name: 'reads', when: { p: 'hamlet', key: 'lost' }, ifs: [], dos: [{ p: 'hamlet', key: 'put', args: { who: '@youngest', to: 'hill.candles' } }] };
  const with_ = (calls: Habit['calls']): Habit => {
    const x = { ...fresh(reads, life.nextHabit, life.now - 9000), heard: calls.length, done: calls.filter((c) => c.card === 0).length, calls };
    session.life = { ...life, habits: [x], pastimes: { ...life.pastimes, hamlet: { ...life.pastimes.hamlet!, s: { ...s, lost: [] } } } };
    return x;
  };
  const done = with_([{ at: life.now - 3 * 3600, card: 0 }]);
  expect(lostCards(game, session.life, done)).toEqual([1]);
  expect(isAstray(game, session, done)).toBe(false);
  // It was called for something else that is forgotten since, and could do nothing about that.
  const again = with_([{ at: life.now - 3 * 3600, card: 0 }, { at: life.now - 60, card: 1 }]);
  expect(isAstray(game, session, again)).toBe(false);
  // The same is said over its cards.
  expect(sayIdle(game, session.life, again)).toBe('What it is about is not there now. It waits for the next time something is forgotten.');
  // One that has never done anything goes on about something that is not there, and so does one that is about one habit alone, which does not come back.
  expect(isAstray(game, session, with_([{ at: life.now - 3 * 3600, card: 1 }]))).toBe(true);
  expect(sayIdle(game, session.life, session.life.habits[0]!)).toMatch(/^It needs something that is not in the Hamlet now/);
  const x = with_([{ at: life.now - 3 * 3600, card: 0 }]);
  judge(session);
  const v = verdictOf(game, session, x)!;
  expect(v.word).toBe('leave');
  // Whether anything will be forgotten tonight or not.
  const idle: Verdict = { odds: { better: 0, by: 0, changes: [] }, minded: [], word: 'leave', idle: true, asked: false };
  expect(sayVerdict(game, session.life, x, idle)).toBe('It can stay. It last did something 3 hours ago. It waits for the next time something is forgotten.');
  expect(v.idle).toBe(v.waits ?? false);
  expect(quietLots(game, session, [x], (y) => verdictOf(game, session, y)).flatMap(({ all }) => all)).toEqual([]);
});

test('where nights do not agree it is said on how many a habit does good, and what, and what it costs on the others, and never what is better on the ones and worse on the others', () => {
  const change = (key: string, by: number) => ({ p: 'ember', key, by, gone: false });
  const say = (good: ReturnType<typeof change>[], bad: ReturnType<typeof change>[], n = [4, 3]) => saySplit(game, { nights: 8, split: { better: { n: n[0]!, by: 52, changes: good }, worse: { n: n[1]!, by: -81, changes: bad } } }, 'ember');
  const [key, [more, less]] = Object.entries(game.pastimes.get('ember')!.fares!.words)[0]!;
  expect(say([change(key, 40)], [])).toBe(`4 of 8 nights are better with it: ${more}, and 3 are worse.`);
  expect(say([], [change(key, -40)], [0, 1])).toBe(`1 of 8 nights is worse with it, and none better: ${less}.`);
  expect(say([change(key, 40)], [change(key, -60)], [5, 3])).toBe('5 of 8 nights are better with it, and 3 are worse.');
  // Whatever there is more of has the first word.
  expect([say([], [], [6, 1]), say([], [], [2, 6])]).toEqual(['6 of 8 nights are better with it, and 1 is worse.', '6 of 8 nights are worse with it, and 2 are better.']);
});

test('of what only an evening can tell nothing is said about nights that come to the same, and what the evening had is said in any case', () => {
  const session = page();
  const life: Life = { ...session.life, past: [], story: { ...session.life.story, counts: { 'hamlet.lost': 6 } } };
  const x: Habit = fresh({ name: 'x', when: { p: 'hamlet', key: 'last' }, ifs: [], dos: [{ p: 'hamlet', key: 'put', args: { who: '@it', to: 'field' } }] }, 900, 0);
  const purpose = { of: { p: 'hamlet', key: 'last' }, shows: ['lost'], was: 1, now: 1, differs: false, steady: false, never: false };
  const torn = { better: 0 as const, by: 0, torn: true as const, nights: 8, changes: [], split: { better: { n: 6, by: 90, changes: [] }, worse: { n: 2, by: -40, changes: [] } } };
  const say = (odds: Verdict['odds'], most: number) => sayVerdict(game, life, x, { odds, minded: [], idle: false, word: 'leave', purpose }, most);
  const evening = 'Things nobody knows any more: 6 this evening while you were here, and 1 in a whole night without you. Only an evening can tell whether it helps with that.';
  expect(say({ better: 0, by: 0, changes: [] }, 0)).toBe(evening);
  for (const most of [0, 2]) expect(say(torn, most)).toBe(evening);
});

test('the key that wakes one says the same as the line beside it', () => {
  expect([sayWake({ word: 'rest' }), sayWake({ word: 'leave' }), sayWake({ word: 'rest' }, 'Wake them all again')]).toEqual(['Wake it all the same', 'Wake it', 'Wake them all the same']);
});

test('one that is about a certain habit, which is gone, is told to be rewritten, whatever it has done before', () => {
  const session = page();
  const life: Life = { ...session.life, twists: ['children'], pastimes: { ...session.life.pastimes, children: { v: 2, opened: 0, folded: false, next: session.life.now + 60, s: { lines: {}, young: [], names: {}, after: {}, last: '', away: false } } } };
  const x: Habit = { ...fresh({ name: 'x', when: { p: 'ember', key: 'dark' }, ifs: [], dos: [{ p: 'children', key: 'back', args: { which: 'h113' } }] }, 900, 0), heard: 2, done: 1, calls: [{ at: 1, card: 0 }, { at: 2, card: 1 }] };
  expect([hasDone(game, life, x), hasDone(game, life, { ...x, calls: [{ at: 1, card: 0 }] })]).toEqual([false, true]);
});

test('where some of a lot have to stay it is found out which of it can rest', () => {
  const session = page(game, ...['one', 'two'].map((name): HabitDraft => ({ ...does(name, 'dark', 'light'), ifs: [{ p: 'ember', key: 'wax', op: 'under', v: 0 }] })));
  judge(session);
  const spare = ['one', 'two'].map((name) => named(session, name));
  const match = session.life.habits.find((x) => x.dos[0]!.key === 'light' && !spare.includes(x))!;
  const found = whole(ifLaid(game, session, [match, ...spare]));
  expect([harms(found), found.part]).toEqual([true, spare.map((x) => x.id)]);
  expect(harms(whole(ifLaid(game, session, spare)))).toBe(false);
});

test('several that had better not rest all together are not said to be able to, and of those whose work is taken back only as many are named as can go', () => {
  const session = page();
  judge(session);
  const [a, b, c] = ['light', 'feed', 'trim'].map((key) => session.life.habits.find((x) => x.dos[0]!.key === key)!) as [Habit, Habit, Habit];
  const undone = new Map([[a, 4], [b, 9]]);
  const verdict = (x: Habit): Verdict => ({ odds: { better: 0, by: 0, changes: [] }, minded: [], idle: false, word: 'leave', ...(undone.has(x) && { undone: { n: 9, times: undone.get(x)!, by: c.id, most: 9 } }) });
  expect(sparedOnes(game, session, verdict)).toEqual([a, b]);
  // Without the match and the tallow it is dark all night.
  const without = whole(ifWithout(game, session, [a, b]));
  expect(without.odds.better).toBe(-1);
  // Those that were named before they last did something are left out as well.
  const later = page();
  expect(whole(ifWithout(game, later, [a, b].map((x) => ({ ...x, done: x.done + 1 })))).odds.better).toBe(-1);
  expect(sayLot(game, { all: [a, b] }, without)).toMatch(/^Without all of them most nights are worse, by \d+.*One of them has to stay\.$/);
  expect(sparedOnes(game, session, verdict)).toEqual([b]);
  // The same where nights do not agree and most of them are worse.
  const split = (better: number, worse: number) => ({ minded: [], lost: [], odds: { better: 0 as const, by: 0, torn: true as const, nights: 8, changes: [], split: { better: { n: better, by: 20, changes: [] }, worse: { n: worse, by: -30, changes: [] } } } });
  expect(sayLot(game, { all: [a, b] }, split(1, 6))).toBe('6 of 8 nights are worse without all of them, and 1 is better. One of them has to stay.');
  expect(sayLot(game, { all: [a, b] }, split(4, 4))).toMatch(/They can all rest\.$/);
  // What another evening speaks against is not said to be so either, or the next morning says the opposite.
  const other = { ...split(4, 4), odds: { better: 0 as const, by: 0, changes: [] } };
  expect([other, { ...other, others: 0 }, { ...other, others: 50 }, without, { ...without, part: [] }].map((x) => [isSettled(x), harms(x)])).toEqual([[false, false], [true, false], [false, true], [false, true], [true, true]]);
  expect(sayLot(game, { all: [a, b] }, { ...other, others: 50 })).toMatch(/, and others are worse, by 5\. One of them has to stay\.$/);
  expect(sayLot(game, { all: [a, b] }, { ...other, others: 0 })).toBe('Without them it comes to the same. They can all rest.');
  // One that nobody notices any more cannot be laid to rest.
  session.life = { ...session.life, habits: session.life.habits.map((x) => (x === b ? { ...x, nature: true as const } : x)) };
  expect(sparedOnes(game, session, (x) => verdict(x.id === b.id ? b : x)).map((x) => x.id)).not.toContain(b.id);
});

test('whoever tries words of which nothing can be told hears which card is worth another try, and nothing where none is', () => {
  // It is fed only while a gale is on its way, and there is more to be had from it than that.
  const session = page(game, { ...does('feeds', 'low', 'feed'), ifs: [{ p: 'ember', key: 'force', op: 'atLeast', v: 3 }] });
  session.life = { ...session.life, habits: session.life.habits.filter((y) => y.name === 'feeds' || y.dos[0]!.key !== 'feed') };
  const x = named(session, 'feeds');
  const found = whole(otherWord(game, session, session.life.habits, x, whole(judgeOne(game, session, session.life.habits, x))));
  // Which card it is on is said, and the word itself is there for a press.
  expect(found.say).toMatch(/^With(out “.+”| something else in the place of “.+”), most nights would be better, by \d+\.$/);
  expect(found.way!.draft).toMatchObject({ id: x.id });
  const good = session.life.habits.find((y) => y.dos[0]!.key === 'light')!;
  expect(whole(otherWord(game, session, session.life.habits, good, whole(judgeOne(game, session, session.life.habits, good)))).say).toMatch(/^(|With(out)? .+ most nights would be better, by \d+\.)$/);
});

/** Begins to go through all of them, and changes something once it has told of the first. */
function turns(session: Session, change: () => void) {
  const told: (Habit | undefined)[] = [];
  const search = judgeAll(game, session, (x) => { told.push(x); });
  whole(liveUndone(game, nightAhead(session), { life: tonight(game, session), habits: session.life.habits }));
  while (told.length === 0) search.next();
  change();
  whole(search);
  return told;
}
test('a search whose evening gives way to another one begins again for that one, and says once that it is over', () => {
  const session = page();
  const { life } = session;
  // Half an hour later nobody takes it for the same evening.
  const told = turns(session, () => { session.life = { ...life, now: life.now + 3600, here: life.here + 3600 }; });
  expect(told.filter((x) => !x)).toHaveLength(1);
  expect(told.at(-1)).toBeUndefined();
  expect(allJudged(game, session)).toBe(true);
  for (const x of life.habits.filter((y) => y.on)) expect(verdictOf(game, session, x)).toBeDefined();
});
test('a search goes on to a habit that wakes during it before it says that it is over', () => {
  const session = page();
  const late = session.life.habits.find((x) => x.on)!;
  session.life = { ...session.life, habits: session.life.habits.map((x) => (x === late ? { ...x, on: false } : x)) };
  const told = turns(session, () => { session.life = { ...session.life, habits: session.life.habits.map((x) => (x.id === late.id ? late : x)) }; });
  expect(told.filter((x) => !x)).toHaveLength(1);
  expect(told.at(-1)).toBeUndefined();
  expect(verdictOf(game, session, late)).toBeDefined();
  expect(allJudged(game, session)).toBe(true);
});
