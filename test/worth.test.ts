import { readFileSync } from 'node:fs';
import { afterEach, expect, test, vi } from 'vitest';
import { again, gain, judge, withDraft, type Night } from '../src/core/again.ts';
import { createGame } from '../src/core/game.ts';
import { forming } from '../src/core/habits.ts';
import type { Habit, HabitDraft, Life } from '../src/core/types.ts';
import { read, write } from '../src/core/save.ts';
import { saySeen } from '../src/core/say.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';
import { sayTurn } from '../src/ui/habits.ts';
import { BUDGET, drawnAs, points, sayFared, sayVerdict, tallied } from '../src/ui/again.ts';
import { Session } from '../src/ui/session.ts';
import { anewOf, sayAskedShort, sayHow, sayWorth, weighAll, type Book } from '../src/ui/worth.ts';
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
  // Each frame has time for a little, however fast the machine is.
  let ms = 0;
  vi.stubGlobal('performance', { now: () => (ms += BUDGET / 2) });
  // The page is closed as soon as the first habit has been told of.
  const book = weighAll(game, session, () => open, (_: Book, h) => { heard.push(h); if (h) open = false; })!;
  run();
  expect(book.going).toBeDefined();
  open = true;
  expect(weighAll(game, session, () => open, (_: Book, h) => { heard.push(h); })).toBe(book);
  run();
  expect(book.going).toBeUndefined();
  expect(heard.filter((h) => h === undefined).length).toBe(1);
  // Of each it is said once what the night was without it, and once more what others say to that.
  for (const h of new Set(heard)) expect(heard.filter((x) => x === h).length).toBe(h && book.worth.get(h.id)!.p ? 2 : 1);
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
  expect(say({ n: 1, did: 0, none })).toBe('Asked once, and it could not be done.');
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

test('how much better or worse a night is comes to the same number wherever it is said, and what goes wrong less is not left out', () => {
  const session = morning();
  const run = frames();
  const { left } = session;
  const book = weighAll(game, session, () => true, () => {})!;
  run();
  let told = 0;
  for (const h of book.habits) {
    const w = book.worth.get(h.id)!;
    if (!w.p) continue;
    const nights = again(game, left!, left!.habits.filter((x) => x.id !== h.id), session.night()!.to);
    let without = nights.next();
    while (!without.done) without = nights.next();
    const by = `by ${points(gain(book.was!, without.value))}`;
    for (const say of [sayHow(game, h, w), sayWorth(game, h, w), sayVerdict(game, book.was!, without.value)]) expect(say).toMatch(new RegExp(`${by}\\b`));
    if (w.more !== 0) expect(sayHow(game, h, w)).toMatch(/things? goe?s? wrong$/);
    told += 1;
  }
  expect(told).toBeGreaterThan(0);
  const w = book.worth.get(book.habits[0]!.id)!;
  const less = [{ p: 'ember', key: 'light', by: -123, gone: false }];
  expect(sayHow(game, book.habits[0]!, { ...w, p: 'ember', better: -1, by: -123, changes: less, more: -2 })).toMatch(/^worse by 12.* \(less light\), though 2 fewer things go wrong$/);
  // Where nothing stands out by itself, what all of it goes by is said instead.
  expect(sayHow(game, book.habits[0]!, { ...w, p: 'ember', better: -1, by: -123, changes: [], more: -2 })).toMatch(/^worse by 12.*, going by the light, though 2 fewer things go wrong$/);
  // Whoever goes and looks in the morning is told before that it looks otherwise.
  const night = (...well: number[]) => ({ ...book.was!, fared: { ember: well }, parts: { ember: { light: well } } });
  const [was, without] = [night(300, 900), night(800, 500)];
  expect(sayHow(game, book.habits[0]!, { ...w, p: 'ember', of: 'ember', better: 1, by: 50, changes: [], more: 0, was: { ...was, wrong: {} }, without: { ...without, wrong: {} } })).toMatch(/^better by 5.*, but with a worse morning, going by the light$/);
  expect(sayVerdict(game, was, { ...without, calls: [] })).toMatch(/^Last night goes better for it, by 5, but with a worse morning\. Better: more light in the Ember\./);
  expect(sayHow(game, book.habits[0]!, { ...w, p: undefined, better: -1, by: -3, more: 1 })).toBe('worse by a hair, 1 more thing goes wrong');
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
  expect(sayVerdict(game, was, live(never))).toMatch(/^Last night goes worse for it, by \d+\. Worse: less light in the Ember\. Like this it never does anything\. What it did before is missed\./);
  expect(sayVerdict(game, live(never), was)).not.toMatch(/never does anything/);
  expect(sayVerdict(game, was, live(never.filter((x) => x.id !== h.id)))).not.toMatch(/never does anything/);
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

test('a change comes to one number: the same while it is written and in the list of habits after that, whatever else has been changed since', () => {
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
  session.life = { ...session.life, wonder: 2000, firsts: { ...session.life.firsts, 'deed:mind.leave': 1, 'sense:ember.wax': 1, 'signal:ember.smoke': 1 } };
  const by = (key: string) => session.life.habits.find((x) => x.dos[0]!.key === key && x.name !== 'too late')!;
  /** Writes it, and says what the editor said of that before. */
  const rewrite = (h: Habit, cards: Partial<Habit>) => {
    const draft = { id: h.id, name: h.name, when: h.when, ifs: h.ifs, dos: h.dos, ...cards };
    const said = gain(live(session.life.habits), live(withDraft(session.life, draft)));
    expect(session.send({ do: 'write', habit: draft })).toBe(true);
    return said;
  };
  // The only match that is struck is that of whoever was asked last then, and somebody has come after them since who would leave it dark.
  const whole = session.life;
  session.life = { ...whole, habits: [...whole.habits.map((x) => (x === by('light') ? { ...x, on: false } : x)),
    { ...structuredClone(by('light')), id: whole.nextHabit, name: 'later', ifs: [], dos: [{ p: 'mind', key: 'leave', args: { long: 'now' } }] }], nextHabit: whole.nextHabit + 1 };
  const last = session.life.habits.find((x) => x.name === 'too late')!;
  const first = rewrite(last, { when: { p: 'ember', key: 'smoke' } });
  const early = weighAll(game, session, () => true, () => {}, { since: session.life.habits })!;
  run();
  expect(anewOf(session, early, session.life.habits.find((x) => x.id === last.id)!)!.worth.by).toBe(first);
  expect(first).toBeLessThan(-100);
  session.life = whole;
  rewrite(by('feed'), { ifs: [{ p: 'ember', key: 'wax', op: 'under', v: 200 }] });
  // Another signal, and it leaves be what it is called for, so that it is asked first.
  const { id } = by('light');
  const said = rewrite(by('light'), { when: { p: 'ember', key: 'smoke' }, ifs: [], dos: [{ p: 'mind', key: 'leave', args: { long: 'now' } }] });
  expect(said).not.toBe(0);
  const { habits } = session.life;
  const book = weighAll(game, session, () => true, () => {}, { since: habits })!;
  run();
  expect(anewOf(session, book, habits.find((x) => x.id === id)!)!.worth.by).toBe(said);
  // One that nobody has touched is held against nothing but the night without it.
  expect(anewOf(session, book, by('trim'))).toBeUndefined();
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
  const again = game.step({ ...now, ennui: cost, tired: { 'ember.feed': 9 }, watched: ready.watched }, { do: 'form', p: 'ember', key: 'feed', habit: { ...other, id: now.habits[0]!.id, dos: [{ p: 'ember', key: 'trim', args: {} }] } });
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
