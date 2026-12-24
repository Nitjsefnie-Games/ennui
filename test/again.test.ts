import { readFileSync } from 'node:fs';
import { expect, test, vi } from 'vitest';
import { again, changes, firstWrong, gain, judge, morning, onAverage, parting, withDraft, type Night } from '../src/core/again.ts';
import { always, BLANK_COST, createGame, fresh } from '../src/core/game.ts';
import { read, write } from '../src/core/save.ts';
import type { Habit, Life, Part, Pastime } from '../src/core/types.ts';
import { cipher, type Cipher } from '../src/pastimes/cipher/rules.ts';
import type { Word } from '../src/pastimes/cipher/tongue.ts';
import { bareYard, type Yard } from '../src/pastimes/cipher/yard.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';
import { sayDifference } from '../src/ui/again.ts';
import { Session } from '../src/ui/session.ts';
import { Reasons } from '../src/ui/why.ts';
import { playsWell } from './player.ts';
import { took } from './speed.ts';

const game = createGame(pastimes);
const NIGHT = 8 * 3600;

/** A first evening after which the habit that strikes a match believes something about the wick. */
function played(): Life {
  const life = playsWell(game, game.begin(4), 420);
  const { id, name, when, dos } = life.habits.find((h) => h.dos[0]!.key === 'light')!;
  return game.step(life, { do: 'write', habit: { id, name, when, ifs: [{ p: 'ember', key: 'wick', op: 'atLeast', v: 500 }], dos } });
}
const evening = (): Life => game.step(played(), { do: 'return' });
const left = evening();
const to = left.now + NIGHT;

function live(habits: readonly Habit[]): Night {
  const nights = again(game, left, habits, to);
  for (;;) {
    const { done, value } = nights.next();
    if (done) return value;
  }
}
const match = left.habits.find((h) => h.dos[0]!.key === 'light')!;
const change = (h: Habit) => left.habits.map((x) => (x.id === h.id ? h : x));
const was = live(left.habits);

test('a night lived again with the same habits is the night that was', () => {
  expect(game.step(left, { do: 'pass', to }).story.counts).toEqual(was.counts);
  expect(parting(was, live(left.habits))).toBeUndefined();
  expect(left).toEqual(evening());
});

test('a night knows which of its signals came of something sent from elsewhere, for how long something was lacking, and what each habit took and put', () => {
  const tap: Pastime<object> = {
    id: 'tap', no: 1, name: 'Tap', v: 1, begin: () => ({}), beat: (_, ctx) => (ctx.folded || ctx.crack(), ctx.send('drop', 1), 20), signals: {}, senses: {}, deeds: {}, tales: {},
  };
  const jar: Pastime<{ n: number }> = {
    id: 'jar', no: 2, name: 'Jar', v: 1, begin: () => ({ n: 0 }), beat: (_, ctx) => (ctx.signal('full'), 30),
    takes: { drop: (s, n, ctx) => { s.n += n; ctx.signal('full'); } }, signals: { full: { say: 'it is full' } }, senses: {}, tales: {},
    deeds: {
      dip: { say: 'dip', can: () => true, act: () => true, touches: () => [{ what: 'rim', say: 'took a drop', less: 'drop1' }, { what: 'lid', say: 'moved it' }] },
      chip: { say: 'chip', can: () => true, act: () => true, touches: () => [{ what: 'rim', say: 'took a chip', less: 'chip1' }] },
      pour: { say: 'pour', can: () => true, act: () => true, touches: () => [{ what: 'rim', say: 'put a drop there' }] },
    },
    fares: {
      parts: () => [], words: {}, by: '', say: () => '', lacks: ({ n }) => (n > 60 ? [{ key: 'room', say: 'There is no room.', what: 'rim', still: () => false }] : []),
      moves: { rim: { take: 'drops from the rim', put: 'drops there', is: (less) => less.startsWith('drop') } },
    },
  };
  const kitchen = createGame([tap, jar] as unknown as Pastime[]);
  const start = kitchen.step(kitchen.begin(1), { do: 'pass', to: 10 });
  const all = ['dip', 'chip', 'pour'].map((key, i) => fresh({ name: key, when: { p: 'jar', key: 'full' }, ifs: [], dos: [{ p: 'jar', key, args: {} }] }, i + 1, 0));
  const nights = again(kitchen, start, all, start.now + 2400, { closely: true });
  let next = nights.next();
  for (; !next.done; next = nights.next());
  const { signals, came, lacked, moved } = next.value;
  // Those that come by themselves in the very moment in which something is sent cannot be told apart.
  expect(came['jar.full']!['tap.drop']).toBeGreaterThanOrEqual(120);
  expect(came['jar.full']!['tap.drop']).toBeLessThan(signals['jar.full']!);
  expect(lacked['jar.room']).toMatchObject({ what: 'rim', say: 'There is no room.' });
  expect(lacked['jar.room']!.share).toBeCloseTo(0.5, 1);
  const n = signals['jar.full']!;
  expect(moved).toEqual({ 'jar.rim': { 1: [n, 0], 3: [0, n] } });
});

test('looking back says which card made the difference, when, and that it was for the better', () => {
  expect(match.ifs.length).toBe(1);
  const now = live(change({ ...match, ifs: [] }));
  expect(parting(was, now)).toMatchObject({ how: 'freed', h: match.id, card: match.ifs[0] });
  expect(parting(now, was)).toMatchObject({ how: 'held', card: match.ifs[0] });
  expect(onAverage(now.fared.ember!)).toBeGreaterThan(onAverage(was.fared.ember!) + 200);
  expect(firstWrong(was, now)!.tale.at).toBeGreaterThanOrEqual(parting(was, now)!.at);
  // A card that only holds back a second time what is held back already changes nothing.
  expect(parting(was, live(change(fresh({ ...match, ifs: [...match.ifs, ...match.ifs] }, match.id, left.now))))).toBeUndefined();
});

test('a habit nobody had is told from one that was held back', () => {
  const now = live(withDraft(left, { name: 'Another', when: match.when, ifs: [], dos: match.dos }));
  const parted = parting(was, now)!;
  expect(parted).toMatchObject({ how: 'freed', h: left.nextHabit, others: false });
  expect(parted.card).toBeUndefined();
  expect(parted.none).toBeUndefined();
  // The first of the two strikes the match while it can. They part only once it is held back.
  expect(parted.at).toBe(was.calls.find((c) => c.h === match.id && c.card === 1)!.at);
});

test('a habit that is only thought of wakes nobody: one that never does anything leaves the night as it was, on whichever side it is', () => {
  const all = createGame(pastimes, twists, rooms);
  const last = read(readFileSync(new URL('./saves/v6-last-night.json', import.meta.url), 'utf8'), all.pastimes).left!;
  const run = (life: Life, habits: readonly Habit[]) => {
    const nights = again(all, life, habits, last.now + NIGHT);
    for (;;) {
      const { done, value } = nights.next();
      if (done) return value.fared;
    }
  };
  const [first] = last.habits as [Habit];
  const never = { name: 'never', when: first.when, ifs: [{ p: 'ember', key: 'wax', op: 'under' as const, v: 0 }], dos: first.dos };
  expect(run(last, withDraft(last, never))).toEqual(run(last, last.habits));
  // Nor does it speak for how a habit was before, that it has not been like that since.
  const really = { ...last, habits: withDraft(last, { ...first, ...never }) };
  expect(run(really, really.habits.map((h) => (h.id === first.id ? { ...h, name: 'never again' } : h)))).toEqual(run(really, really.habits));
  const twice = { ...last, habits: withDraft(last, never), nextHabit: last.nextHabit + 1 };
  const anew = twice.habits.map((h) => (h.name === 'never' ? { ...h, ifs: [...h.ifs, { p: 'ember', key: 'wick', op: 'under' as const, v: 0 }] } : h));
  expect(run(twice, anew)).toEqual(run(twice, twice.habits));
});

test('a resting habit is tried as it is: at rest', () => {
  const resting = game.step(left, { do: 'rest', id: match.id, on: false });
  const draft = { ...match, ifs: [] };
  const tried = live(withDraft(resting, draft));
  expect(tried.calls.some((c) => c.h === match.id)).toBe(false);
  expect(tried.counts).toEqual(live(game.step(resting, { do: 'write', habit: draft }).habits).counts);
});

test('an absence is told apart from what came before and after it, and can be found again', () => {
  const kept = new Map<string, string>();
  vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => kept.set(k, v) });
  vi.useFakeTimers({ now: 1_000_000_000 });
  try {
    kept.set('ennui', write({ wall: Date.now() - NIGHT * 1000, life: played() }));
    const session = new Session(game);
    const night = session.night()!;
    expect(night.to - night.from).toBe(NIGHT);
    expect(night.counts).toEqual(was.counts);
    expect(session.life.story).toMatchObject({ from: night.to, counts: {} });
    vi.advanceTimersByTime(5000);
    session.catchUp();
    session.keep();
    expect(new Session(game).night()).toEqual(night);
  } finally {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  }
});

test('a habit knows the last times it was called, what stopped it, and which card never changed its mind', () => {
  const back = game.step(left, { do: 'pass', to });
  const h = back.habits.find((x) => x.id === match.id)!;
  expect(h.calls.length).toBe(5);
  expect(h.calls.at(-1)).toMatchObject({ card: 1, saw: expect.any(Number) });
  expect(back.story.unanswered['ember.dark']).toBeGreaterThan(100);
  const cut = game.step(left, { do: 'write', habit: { ...match, ifs: [{ p: 'ember', key: 'lit', op: 'is', v: 'out' }] } });
  const wear = game.step(cut, { do: 'pass', to }).habits.find((x) => x.id === match.id)!.wear;
  expect(always(wear[0]!)).toBe(true);
  expect(always({ n: 3, base: 1024, now: 1024 })).toBeUndefined();
});

test('a night lived again that still leaves something unanswered pays for one more habit, once for the same habits', () => {
  const look = (life: Life) => game.step(life, { do: 'lookBack', unanswered: was.unanswered });
  const once = look({ ...left, ennui: 0 });
  expect(once.ennui).toBe(BLANK_COST);
  expect(look({ ...once, ennui: 0 }).ennui).toBe(0);
  const other = game.step({ ...once, ennui: 0 }, { do: 'write', habit: { ...match, ifs: [] } });
  expect(look(other).ennui).toBe(BLANK_COST);
  expect(game.step({ ...left, ennui: 0 }, { do: 'lookBack', unanswered: { 'ember.dark': 2 } }).ennui).toBe(0);
  expect(game.step({ ...left, ennui: 0 }, { do: 'lookBack' }).ennui).toBe(0);
});

test('a night is judged by how it fared, and by what went wrong only when that did not move', () => {
  const night = (well: number, wrongs: number): Night => ({ ...was, fared: { ember: [500], hamlet: [well] }, wrongs: Array(wrongs).fill(was.wrongs[0]) as Night['wrongs'] });
  expect(judge(night(160, 10), night(174, 20))).toEqual({ better: 1, mixed: true, p: 'hamlet' });
  expect(judge(night(160, 20), night(174, 10))).toEqual({ better: 1, mixed: false, p: 'hamlet' });
  expect(judge(night(174, 20), night(160, 10))).toEqual({ better: -1, mixed: true, p: 'hamlet' });
  expect(judge(night(160, 10), night(164, 20))).toEqual({ better: -1, mixed: false });
  expect(judge(night(160, 10), night(160, 10))).toEqual({ better: 0, mixed: false });
});

test('a better night that ends in a worse morning is not told without saying so', () => {
  const night = (...well: number[]): Night => ({ ...was, fared: { hamlet: well } });
  expect(morning(night(300, 500), night(600, 400), 'hamlet', 1)).toBe(-1);
  expect(morning(night(600, 400), night(300, 500), 'hamlet', -1)).toBe(1);
  expect(morning(night(300, 500), night(600, 480), 'hamlet', 1)).toBe(0);
  expect(morning(night(300, 500), night(600, 700), 'hamlet', 1)).toBe(0);
});

test('a habit whose every deed was refused has not acted, and what it was asked stays unanswered', () => {
  // There is nothing to hold a hand round in the dark.
  const h = fresh({ name: 'x', when: match.when, ifs: [], dos: [{ p: 'ember', key: 'shield', args: {} }] }, 90, left.now);
  const later = game.step({ ...left, habits: [h] }, { do: 'pass', to });
  const [after] = later.habits as [Habit];
  expect(after.heard).toBeGreaterThan(0);
  expect(after.done).toBe(0);
  expect(after.calls.every((c) => c.card === 1)).toBe(true);
  expect(later.story.unanswered['ember.dark']).toBe(after.heard);
});

test('living a night twice takes well under a second on a phone', () => {
  const night = took('a night, twice', 200, () => {
    live(left.habits);
    live(change({ ...match, ifs: [] }));
  }, 3);
  // A phone is about four times slower than the machine this runs on.
  expect(night).toBeLessThan(200);
});

test('what nobody answered all night can be answered in the morning, however little ennui there was', () => {
  const none = { ...left, ennui: 0, habits: left.habits.filter((h) => h.id !== match.id) };
  const back = game.step(game.step(none, { do: 'pass', to }), { do: 'return' });
  const { name, when, dos } = match;
  const answered = game.step(back, { do: 'write', habit: { name, when, ifs: [], dos } });
  expect(answered.habits.length).toBe(back.habits.length + 1);
  // Whoever was there all along is not paid for what they saw to by hand.
  expect(game.step(game.step(none, { do: 'pass', to, here: true }), { do: 'return' }).ennui).toBe(0);
});

test('a life from before habits remembered their calls keeps what it knew of the last one', () => {
  const text = readFileSync(new URL('./saves/v3-last-called.json', import.meta.url), 'utf8');
  const old = (JSON.parse(text) as { life: { habits: { last: { at: number } }[] } }).life.habits.map((h) => h.last);
  const { life, left: before } = read(text, game.pastimes);
  expect(life.habits.map((h) => h.calls)).toEqual(old.map((last) => (last.at < 0 ? [] : [last])));
  expect(game.step(before!, { do: 'pass', to: life.now }).habits.some((h) => h.calls.length > 1)).toBe(true);
});

test('what was better and what was worse adds up to the number, and what came to nothing is not called better', () => {
  const night = (parts: Record<string, number[]>, ember: number[] = [500]): Night => {
    const sum = Object.values(parts).reduce((a, b) => a.map((x, i) => x + b[i]!));
    return { ...was, fared: { ember, hamlet: sum }, parts: { ember: { light: ember }, hamlet: parts }, wrongs: [] };
  };
  const said = (a: Night, b: Night) => changes(a, b).map(({ p, key, by, gone }) => [key ?? p, Math.round(by), ...(gone ? ['gone'] : [])]);
  const before = night({ people: [80], grain: [100], places: [80] });
  expect(said(before, night({ people: [120], grain: [30], places: [83] }, [520]))).toEqual([['grain', -70], ['people', 40], ['light', 20]]);
  expect(said(night({ people: [80, 80] }, [500, 500]), night({ people: [160, 70] }, [500, 500]))).toEqual([['people', 35, 'gone']]);
  // Another place is one thing, with all that it comes to, and is called by what weighs most in that.
  expect(changes(night({ people: [80], grain: [100] }), night({ people: [90], grain: [120] }, [600]))).toMatchObject([{ p: 'ember', key: 'light', by: 100 }, { p: 'hamlet', key: 'grain', by: 30 }]);
  // As good as it can be while something is short: more people are no better then, and nothing is said of what is short on both nights.
  const [full, more] = [night({ people: [700], grain: [200], '': [-61] }), night({ people: [760], grain: [150], '': [-71] })];
  expect(said(full, more)).toEqual([]);
  expect(changes(full, more, 'hamlet')).toEqual([{ p: 'hamlet', key: 'people', by: 50, gone: false }, { p: 'hamlet', key: 'grain', by: -50, gone: false }]);
  expect(said(night({ people: [700], grain: [200], '': [0] }), night({ people: [700], grain: [180], '': [-41] }))).toEqual([['grain', -61]]);
});

test('what is worse in a yard of which not everybody has been heard of is named beside what is better', () => {
  const at = (words: Word[]) => {
    const y = bareYard();
    for (const w of ['fire', 'tree', 'bird', 'water', 'cat', 'moon'] as const) Object.assign(y[w], { n: 1, awake: true });
    return (more: (y: Yard) => void) => { more(y); return cipher.fares!.parts({ yard: y, words, kept: [1] } as unknown as Cipher); };
  };
  const night = (all: readonly Part[]): Night => ({ ...was, fared: { cipher: [all.reduce((n, x) => n + x.n, 0)] }, parts: { cipher: Object.fromEntries(all.map(({ key = '', n }) => [key, [n]])) }, wrongs: [] });
  // The fire burns on the second, and the bird has gone.
  for (const words of [['fire', 'tree', 'bird'], ['fire', 'tree', 'bird', 'water', 'wind', 'cat', 'door', 'moon']] as Word[][]) {
    const [a, b] = [night(at(words)((y) => { y.fire.awake = false; })), night(at(words)((y) => { y.bird.awake = false; }))];
    const said = changes(a, b, 'cipher', 0);
    expect(said.map(({ key, by }) => [key, Math.sign(by)])).toEqual([['fire', 1], ['awake', -1]]);
    expect(said.reduce((n, x) => n + x.by, 0)).toBeCloseTo(gain(a, b));
    // The one is as many times the other as the yard has it.
    expect(said[0]!.by / -said[1]!.by).toBeCloseTo(30 / 4, 0);
  }
});

test('whatever a habit made of a real night adds up as well', () => {
  const { life } = read(readFileSync(new URL('./saves/v6-last-night.json', import.meta.url), 'utf8'), createGame(pastimes, twists, rooms).pastimes);
  const all = createGame(pastimes, twists, rooms);
  const lived = (habits: readonly Habit[]): Night => {
    const nights = again(all, life, habits, life.now + 4 * 3600);
    for (;;) {
      const { done, value } = nights.next();
      if (done) return value;
    }
  };
  const as = lived(life.habits);
  for (const h of life.habits.slice(0, 8)) {
    const without = lived(life.habits.filter((x) => x !== h));
    const sum = changes(as, without, 'hamlet', 0).reduce((n, x) => n + x.by, 0);
    // Each place is rounded by itself.
    expect(Math.abs(sum - gain(as, without))).toBeLessThanOrEqual(Object.keys(as.fared).length);
  }
});

test('when a changed habit came up and nothing came of it, it is said why', () => {
  const names = new Map(left.habits.map((h) => [h.id, h.name]));
  // Whatever has just been written makes itself heard, so both of them have been.
  const lit = { p: 'ember', key: 'lit', op: 'is' as const, v: 'lit' };
  const none = live(change(fresh({ ...match, ifs: [lit] }, match.id, left.now)));
  const still = live(change(fresh({ ...match, ifs: [lit, { p: 'ember', key: 'wick', op: 'atLeast', v: 900 }] }, match.id, left.now)));
  expect(sayDifference(game, left, none, still, names)).toBe('The same night, to the second. What you have changed came up, and nothing came of it. “If the candle is lit” held it back.');
  // One that did all it had done before is not said to be of no use.
  const same = live(change(fresh({ ...match, ifs: [] }, match.id, left.now)));
  const more = live(change(fresh({ ...match, ifs: [{ ...lit, v: 'out' }] }, match.id, left.now)));
  expect(sayDifference(game, left, same, more, names)).toMatch(/nothing came of it\. It did what it had done before\.$/);
  // One that was called all night for nothing and rests now had come up.
  const idle = fresh({ ...match, ifs: [lit] }, match.id, left.now);
  const rested = live(change({ ...idle, on: false }));
  expect(sayDifference(game, left, none, rested, names)).toBe('The same night, to the second. What you have changed came up, and nothing came of it.');
  // What could not be done says what was in its way, for whoever listened.
  const cup = fresh({ ...match, dos: [{ p: 'ember', key: 'shield', args: {} }] }, match.id, left.now);
  const why = new Reasons(game, new Set([match.id]));
  const going = again(game, left, change({ ...cup, ifs: [] }), to, why);
  let next = going.next();
  while (!next.done) next = going.next();
  expect(sayDifference(game, left, none, next.value, names, undefined, undefined, why)).toMatch(/nothing came of it\. It could not be done, because there was no flame to put a hand round\.$/);
  // Whoever listened to one of them has nothing to say of the others.
  expect([why.covers(new Set([match.id])), why.covers(new Set([match.id, 999])), why.covers(), new Reasons(game).covers()]).toEqual([true, false, false, true]);
});
