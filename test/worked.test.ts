import { readFileSync } from 'node:fs';
import { afterEach, expect, test, vi } from 'vitest';
import { createGame, fresh } from '../src/core/game.ts';
import { read, write } from '../src/core/save.ts';
import type { HabitDraft, Life, Tale } from '../src/core/types.ts';
import type { Kind } from '../src/pastimes/bazaar/goods.ts';
import type { Bazaar } from '../src/pastimes/bazaar/rules.ts';
import { grown, mayStand, scant, type Hamlet } from '../src/pastimes/hamlet/rules.ts';
import { questions } from '../src/pastimes/hamlet/questions.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';
import { Session } from '../src/ui/session.ts';
import { answersPress, mostOf, readingTime, turnOf, Unread } from '../src/ui/worked.ts';

/** What somebody has worked for is there to be read, whoever undid a hand is named, and trouble elsewhere is said in time. */

const game = createGame(pastimes, twists, rooms);
const text = readFileSync(new URL('./saves/v11-pastimes-3-and-6.json', import.meta.url), 'utf8');
const saved = (): Life => ({ ...read(text, game.pastimes).life, habits: [], taken: [], hands: { since: 0, all: [] } });
const table = (life: Life) => life.pastimes.bazaar!.s as Bazaar;
const village = (life: Life) => life.pastimes.hamlet!.s as Hamlet;
const habit = (key: string, deed: string, args: Record<string, string>): HabitDraft => ({ name: deed, when: { p: 'bazaar', key }, ifs: [], dos: [{ p: 'bazaar', key: deed, args }] });

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });
/** Somebody who has the page of this life open. */
function sits(life: Life): Session {
  const kept = new Map<string, string>();
  vi.useFakeTimers({ now: 1e12 });
  kept.set('ennui', write({ wall: 1e12, life }));
  vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => kept.set(k, v) });
  const session = new Session(game);
  session.page = 'bazaar';
  return session;
}
/** Somebody wants three things, two of them are there, and whoever stands at the table has the third. */
function wedding(...habits: HabitDraft[]): Life {
  const life = structuredClone(saved());
  const s = table(life);
  Object.assign(s, { guests: [], due: [], nail: null, sale: null, under: null, dud: '', pause: 0, asked: '', waits: '' });
  s.table = (['honey', 'goose', 'needle', null, null] as (Kind | null)[]).map((kind) => kind && { kind, since: s.n });
  s.sitters = [{ id: 9001, key: 'wedding', name: 'Mother Kelp', road: 'hills', since: s.n - 40, seen: true, wants: ['sweet', 'bright', 'goose'], till: s.n + 90, ready: false }];
  s.guests = [{ id: 9002, name: 'Sal', road: 'hills', has: 'ring', more: '', want: 'sharp', till: s.n + 90, because: '' }];
  // The needle would do for something bright as well.
  s.sitters[0]!.wants = ['sweet', 'ring', 'goose'];
  return { ...life, here: life.now, habits: habits.map((x, i) => fresh(x, life.nextHabit + i, life.now)), nextHabit: life.nextHabit + habits.length };
}
const gives = (session: Session) => session.send({ do: 'deed', p: 'bazaar', key: 'swap', args: { give: 'needle', who: 'g9002' } });
const passes = (session: Session, seconds: number, at = 'bazaar') => { for (let i = 0; i < seconds; i++) session.send({ do: 'pass', to: session.life.now + 1, here: true, at }); };
const kinds = (session: Session) => session.earned.map((t) => t.kind);

test('what came of what a hand had brought together is remembered, whoever handed it over', () => {
  const byHand = sits(wedding());
  expect(gives(byHand)).toBe(true);
  expect(byHand.send({ do: 'deed', p: 'bazaar', key: 'hand', args: { who: 's9001' } })).toBe(true);
  expect(kinds(byHand)).toContain('gets-wedding');
  const byHabit = sits(wedding(habit('ready', 'hand', { who: '@any' })));
  gives(byHabit);
  // What a hand has just got no habit touches for a minute.
  passes(byHabit, 80);
  const [tale] = byHabit.earned.filter((t) => t.kind === 'gets-wedding');
  expect(tale!.h).toBeGreaterThan(0);
  expect(byHabit.life.lately.some((t) => t.kind === 'gets-wedding' && byHabit.earnedAs(t)!.w >= 4)).toBe(true);
});

test('what habits have done among themselves is nobody’s work', () => {
  const session = sits(wedding(habit('comes', 'swap', { give: 'needle', who: '@any' }), habit('ready', 'hand', { who: '@any' })));
  table(session.life).asked = '';
  passes(session, 20);
  expect(session.life.lately.some((t) => t.kind === 'gets-wedding')).toBe(true);
  expect(kinds(session)).not.toContain('gets-wedding');
});

test('it is there still when the page is opened again, and a save from before that has nothing of the kind', () => {
  const session = sits(wedding());
  gives(session);
  session.send({ do: 'deed', p: 'bazaar', key: 'hand', args: { who: 's9001' } });
  expect(read(session.text(), game.pastimes).earned).toEqual(session.earned);
  session.keep();
  expect(new Session(game).earned).toEqual(session.earned);
  const old = read(text, game.pastimes);
  expect(old.earned).toBeUndefined();
  expect(sits(old.life).earned).toEqual([]);
});

test('whoever finds another call than their own can see which habit it was', () => {
  const start = wedding(habit('hoarse', 'cry', { how: 'bring', what: 'old' }));
  Object.assign(table(start), { cries: 0, doubt: '' });
  table(start).past.voice ??= 0;
  const session = sits(start);
  const by = () => session.worked.undone(session.life, 'bazaar', 'cry');
  expect(session.send({ do: 'deed', p: 'bazaar', key: 'cry', args: { how: 'bring', what: 'sweet' } })).toBe(true);
  expect(by()).toBeUndefined();
  for (let i = 0; i < 900 && !by(); i++) passes(session, 1);
  expect(by()).toMatchObject({ by: session.life.habits[0]!.id, say: 'called out for those who bring something old' });
  // A hand has the last word again.
  session.send({ do: 'deed', p: 'bazaar', key: 'cry', args: { how: 'bring', what: 'sweet' } });
  expect(by()).toBeUndefined();
});

test('what comes of a press a moment later is its answer on the page where it was pressed, and nowhere else', () => {
  // A day goes by before a quarrel is over, and meanwhile a child is born elsewhere.
  const over = { p: 'statute', w: 16 };
  const press = { on: 'statute', at: 'statute', ago: 4000 };
  expect(answersPress(over, press)).toBe(true);
  expect([{ ...over, p: 'hamlet' }, { ...over, w: 1 }].map((t) => answersPress(t, press))).toEqual([false, false]);
  expect([{ ...press, ago: 60_000 }, { ...press, at: 'hamlet' }, { ...press, on: 'hamlet' }].map((x) => answersPress(over, x))).toEqual([false, false, false]);
});

test('what somebody has worked for comes first and stands the longest, and trouble that can be helped is not kept waiting', () => {
  const no = { large: false, earned: false, answers: false, help: false, here: false, grave: false, silent: false };
  const order = [{ ...no, earned: true, large: true }, { ...no, large: true }, { ...no, help: true, grave: true }, { ...no, here: true }, { ...no, grave: true }, { ...no, silent: true }].map(turnOf);
  expect(order).toEqual(order.toSorted((a, b) => a - b));
  expect(new Set(order).size).toBe(6);
  expect([turnOf({ ...no, earned: true }), turnOf({ ...no, answers: true, here: true })]).toEqual([order[0], order[0]]);
  expect(turnOf(no)).toBe(Infinity);
  expect(readingTime(100, true)).toBeGreaterThan(readingTime(100, false, 12));
  expect(readingTime(100, true)).toBeGreaterThan(10_000);
  // What somebody would be sorry to miss stands for longer than talk, and what is grave for longer still.
  expect([0, 4, 5, 11, 12].map((w) => readingTime(100, false, w)).toSorted((a, b) => a - b)).toEqual([4700, 4700, 6500, 6500, 8500]);
});

test('a line can be had back for a while, and having one back does not lose the other', () => {
  const unread = new Unread<{ name: string; until: number }>();
  const [a, b] = [{ name: 'a', until: 10_000 }, { name: 'b', until: 14_000 }];
  unread.said(a);
  // Cut short by the next one, it can be had back beside that.
  expect(unread.beside(3000, true)).toBe(a);
  unread.said(b);
  unread.back(a);
  expect(unread.beside(4000, false)).toBe(b);
  // Read to its end, the next one that was worked for does not ask about it, and everything else does for a while.
  expect(unread.beside(15_000, true)).toBeUndefined();
  expect(unread.beside(15_000, false)).toBe(b);
  expect(unread.beside(60_000, false)).toBeUndefined();
  unread.back(b);
  expect(unread.beside(4000, false)).toBeUndefined();
});

test('of several lines that were cut short each can be had back, the last one first', () => {
  const unread = new Unread<{ name: string; until: number }>();
  const [a, b, c] = ['a', 'b', 'c'].map((name, i) => ({ name, until: 9000 + i })) as [{ name: string; until: number }, { name: string; until: number }, { name: string; until: number }];
  for (const x of [a, b, c]) unread.said(x);
  for (const [i, x] of [c, b, a].entries()) {
    // However long the one before took to read.
    const now = 5000 + i * 11_000;
    expect(unread.beside(now, false)).toBe(x);
    unread.back(x, now);
  }
  expect(unread.beside(28_000, false)).toBeUndefined();
});

test('whoever has looked away hears first of what they had worked for, and of that what matters most', () => {
  const tale = (kind: string, w: number): Tale => ({ at: 0, p: 'bazaar', kind, d: {}, w, h: 0, card: 0 });
  const all = [tale('picked', 5), tale('gets-cow', 15), tale('boots', 20)];
  expect(mostOf(all, (t) => t.kind !== 'boots')!.kind).toBe('gets-cow');
  expect(mostOf(all, () => false)!.kind).toBe('boots');
  expect(mostOf([], () => true)).toBeUndefined();
});

/** A village on this day of the year with so much grain, and nobody in it who does anything by habit. */
function village2(day: number, grain: number): Life {
  const life = structuredClone(saved());
  const s = village(life);
  Object.assign(s, { day: s.day - (s.day % 24) + 24 + day, grain, soil: 900, choice: '', waits: '', holy: '', word: { who: 0, given: false, till: s.day + 9999 }, short: { ...s.short, grain: false, heads: false } });
  s.told = { ...s.told };
  delete s.told.scant;
  for (const p of s.people) Object.assign(p, { born: s.day - 12, till: s.day + 20, at: 'wood', wish: 'wood', ill: 0, hurt: 0, sulks: false, moved: 0, asked: 0 });
  return { ...life, here: life.now };
}
const DAY = 20;
const HUNGRY = 300;

test('that the grain will not last the winter is said once, while the Field can still be worked, to whoever is on another page', () => {
  const told = (at: string, start = village2(9, HUNGRY)) => {
    let life = start;
    const all: { day: number; w: number }[] = [];
    for (let i = 0; i < 24; i++) life = game.step(life, { do: 'pass', to: life.now + DAY, here: true, at }, { call() {}, tale(t) { if (t.kind === 'scant') all.push({ day: village(life).day % 24, w: t.w }); } });
    return all;
  };
  const elsewhere = told('ember');
  expect(elsewhere).toHaveLength(1);
  expect(elsewhere[0]!.w).toBeGreaterThanOrEqual(12);
  expect(elsewhere[0]!.day).toBeLessThan(17);
  // Whoever looks sees it.
  expect(told('hamlet')).toHaveLength(0);
});

test('a word that is running out is told of once, also to somebody who turned away only then', () => {
  let life = village2(2, 800);
  const s = village(life);
  const d = s.dead[0]!;
  Object.assign(s.word, { who: d.id, given: true, till: s.day + 5 });
  const told: string[] = [];
  for (let i = 0; i < 4; i++) life = game.step(life, { do: 'pass', to: life.now + DAY, here: true, at: 'ember' }, { call() {}, tale(t) { if (t.kind === 'word-soon') told.push(String(t.d.of)); } });
  expect(told).toEqual([d.name]);
});

test('it leads to the Field for as long as anybody could be sent there, and nothing is said where that would not help', () => {
  const s = village(village2(12, HUNGRY));
  const { help } = game.pastimes.get('hamlet')!.tales.scant!;
  expect(help!(s, {})).toBe('field');
  // There somebody can be sent, also while nobody goes without yet.
  expect(questions(s, 'field', 700, 0)[0]).toMatchObject({ key: 'put', args: { to: 'field' } });
  expect(help!({ ...s, day: s.day + 6 }, {})).toBeUndefined();
  expect(scant({ ...s, day: s.day - 8 })).toBe(false);
  expect(scant({ ...s, people: s.people.map((p) => ({ ...p, at: 'field' as const })) })).toBe(false);
  expect(s.people.some((p) => grown(s, p) && mayStand(s, p, 'field'))).toBe(true);
});
