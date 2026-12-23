import { readFileSync } from 'node:fs';
import { afterEach, expect, test, vi } from 'vitest';
import { again, gain, type Night } from '../src/core/again.ts';
import { arrange, standing, without, type Arranged } from '../src/core/byhand.ts';
import { createGame } from '../src/core/game.ts';
import { read } from '../src/core/save.ts';
import type { Habit, Life } from '../src/core/types.ts';
import { pastimes } from '../src/pastimes/index.ts';
import type { Skirmish, Spot } from '../src/pastimes/skirmish/rules.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';
import type { Odds } from '../src/core/odds.ts';
import { sayMostly, sayThatNight } from '../src/ui/byhand.ts';
import { Session } from '../src/ui/session.ts';
import { weighAll, type Book, type Worth } from '../src/ui/worth.ts';

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

const game = createGame(pastimes, twists, rooms);
const NIGHT = 8 * 3600;
/** From before anybody took note of what a hand arranges. */
const old = readFileSync(new URL('./saves/v7-finished.json', import.meta.url), 'utf8');

function page(text = old) {
  const stored = new Map([['ennui', text]]);
  vi.useFakeTimers({ now: (JSON.parse(text) as { wall: number }).wall || 1e12, toFake: ['Date'] });
  vi.stubGlobal('localStorage', { getItem: (k: string) => stored.get(k) ?? null, setItem: (k: string, v: string) => stored.set(k, v) });
  return new Session(game);
}
function sleep(session: Session, seconds = NIGHT) {
  vi.advanceTimersByTime(seconds * 1000);
  session.catchUp();
}
/** Somebody looks at a page for so long. */
function stay(session: Session, at: string, seconds: number) {
  session.page = at;
  for (let i = 0; i < seconds; i += 10) {
    vi.advanceTimersByTime(10_000);
    session.stir();
    session.catchUp();
  }
}
const cloth = (life: Life) => life.pastimes.skirmish!.s as Skirmish;
const word = (session: Session, who: number, what: string) => session.send({ do: 'deed', p: 'skirmish', key: 'tell', args: { who: `s${who}`, what } });
function live(left: Life, habits: readonly Habit[], to: number): Night {
  const nights = again(game, left, habits, to);
  for (;;) {
    const { done, value } = nights.next();
    if (done) return value;
  }
}
/** Everything there is to know of the last absence. */
function weighed(session: Session): Book {
  const waiting: (() => void)[] = [];
  vi.stubGlobal('requestAnimationFrame', (f: () => void) => waiting.push(f));
  const book = weighAll(game, session, () => true, () => {}, { tried: true })!;
  for (let f = waiting.shift(); f; f = waiting.shift()) f();
  return book;
}

test('what a hand has arranged is held against the same night without it, by the same measure as a habit', () => {
  const session = page();
  const was = structuredClone(cloth(session.life).line);
  for (let i = 0; i < was.length; i++) word(session, i, `do:${was[i]!.order.do === 'lie' ? 'wait' : 'lie'}`);
  const now = structuredClone(cloth(session.life).line);
  expect(now).not.toEqual(was);
  sleep(session);
  expect(Object.keys(session.stood)).toEqual(['skirmish']);
  const other = without(session.left!, game.pastimes, 'skirmish', session.stood.skirmish!);
  expect(cloth(other).line).toEqual(was);
  // The life that it is taken from stays as it is.
  expect(cloth(session.left!).line).toEqual(now);
  const { hands } = weighed(session);
  expect(hands!.map((x) => x.p)).toEqual(['skirmish']);
  const { habits } = session.left!;
  const to = session.night()!.to;
  expect(hands![0]!.worth.by).toBe(gain(live(session.left!, habits, to), live(other, habits, to)));
  // One night is not much to go by: others are asked, with other chances.
  expect(hands![0]!.worth.odds).toBeDefined();
});

test('what something else has changed since is not the hand’s, nor is what a hand has put back itself', () => {
  const { life } = read(old, game.pastimes);
  const does = (l: Life, all: Arranged, args: Record<string, string>): [Life, Arranged] => {
    const next = game.step(l, { do: 'deed', p: 'skirmish', key: 'tell', args });
    expect(next).not.toBe(l);
    return [next, arrange(all, game.pastimes, { p: 'skirmish', key: 'tell' }, l, next)];
  };
  const { order } = cloth(life).line[0]!;
  const other = order.do === 'lie' ? 'wait' : 'lie';
  const [one, arranged] = does(life, {}, { who: 's0', what: `do:${other}` });
  expect(standing(arranged, game.pastimes, one)).toMatchObject({ skirmish: { s0: JSON.stringify(cloth(life).line[0]) } });
  const moved = structuredClone(one);
  (cloth(moved).line[0] as Spot).order.else = order.else === 'hold' ? 'wait' : 'hold';
  expect(standing(arranged, game.pastimes, moved).skirmish).not.toHaveProperty('s0');
  const [back, again] = does(one, arranged, { who: 's0', what: `do:${order.do}` });
  expect(standing(again, game.pastimes, back).skirmish ?? {}).not.toHaveProperty('s0');
});

test('where something else has changed it between two deeds of a hand, only what the last ones did is the hand’s', () => {
  const { life } = read(old, game.pastimes);
  const { order } = cloth(life).line[0]!;
  const [one, two] = (['wait', 'shove', 'hold'] as const).filter((x) => x !== order.do) as [string, string];
  const does = (l: Life, all: Arranged, what: string): [Life, Arranged] => {
    const next = game.step(l, { do: 'deed', p: 'skirmish', key: 'tell', args: { who: 's0', what: `do:${what}` } });
    return [next, arrange(all, game.pastimes, { p: 'skirmish', key: 'tell' }, l, next)];
  };
  const [first, arranged] = does(life, {}, one);
  const moved = structuredClone(first);
  cloth(moved).line[0]!.order.else = order.else === 'hold' ? 'wait' : 'hold';
  const [last, again] = does(moved, arranged, two);
  expect(standing(again, game.pastimes, last).skirmish!.s0).toBe(JSON.stringify(cloth(moved).line[0]));
});

test('a night that only the hand’s line-up is known by is not known without it', () => {
  const { life } = read(old, game.pastimes);
  const next = game.step(life, { do: 'deed', p: 'skirmish', key: 'tell', args: { who: 's0', what: `do:${cloth(life).line[0]!.order.do === 'lie' ? 'wait' : 'lie'}` } });
  const arranged = arrange({}, game.pastimes, { p: 'skirmish', key: 'tell' }, life, next);
  const kept = structuredClone(next);
  const s = cloth(kept);
  s.nights.push({ id: 900, name: 'the night of the test', line: structuredClone(s.line), used: s.raids, banner: 'onion' });
  const stood = standing(arranged, game.pastimes, kept);
  expect(cloth(without(kept, game.pastimes, 'skirmish', stood.skirmish!)).nights.map((n) => n.id)).toEqual(cloth(life).nights.map((n) => n.id));
});

test('an evening is remembered by the save, by hand and by place, and a night ends it', () => {
  const session = page();
  // A save from before that has nothing to say of it, and loses nothing.
  sleep(session);
  expect([session.stood, session.stayedAt]).toEqual([{}, undefined]);
  expect(weighed(session).hands).toEqual([]);
  stay(session, 'hamlet', 60);
  stay(session, 'skirmish', 200);
  word(session, 0, `do:${cloth(session.life).line[0]!.order.do === 'lie' ? 'wait' : 'lie'}`);
  // A short break is still part of the evening, and so is a page that is opened anew.
  sleep(session, 300);
  expect(session.stayedAt).toBeUndefined();
  const later = page(session.text());
  sleep(later);
  expect(later.stayedAt).toBe('skirmish');
  const text = later.text();
  expect(page(text).stood).toEqual(later.stood);
  expect(page(text).stayedAt).toBe('skirmish');
  sleep(later);
  expect([later.stood, later.stayedAt]).toEqual([{}, undefined]);
});

test('what came of it is said as most nights have it, and what was luck is called so', () => {
  const changes = [{ p: 'skirmish', key: 'held', by: -190, gone: false }];
  const worth = { better: -1, by: -130, p: 'skirmish', changes: [{ ...changes[0]!, by: -130 }], more: 0, was: { fared: {}, wrong: {} }, without: { fared: {}, wrong: {} } } as unknown as Worth;
  const one = (odds: Odds, more: Partial<Worth> = {}, over = false) => ({ p: 'skirmish', worth: { ...worth, ...more, odds }, over });
  const most = one({ better: -1, by: -190, changes });
  expect(sayMostly(most)).toBe('Without that: mostly worse by about 19.');
  expect(sayMostly(most, 'Skirmish')).toBe('Skirmish without it: mostly worse by 19.');
  expect(sayThatNight(game, most)).toBe('Worse: the candle put out more often. The last one: worse by 13 (the candle put out more often). Most nights by about 19.');
  const luck = one({ better: 0, by: 0, changes: [] });
  expect(sayMostly(luck)).toBe('Luck: mostly the same without it.');
  expect(sayThatNight(game, luck)).toContain('Luck: most nights go the same.');
  expect(sayMostly(one({ better: -1, by: -190, changes }, { better: 1, by: 130 }))).toBe('Bad luck: mostly worse by 19 without it.');
  expect(sayMostly(one({ better: 0, by: 0, torn: true, changes: [] }))).toBe('Without that: it goes either way.');
  const idle = one({ better: 0, by: 0, changes: [] }, { better: 0, by: 0, p: undefined, changes: [] }, true);
  expect(sayMostly(idle)).toBe('Without that: mostly the same.');
  expect(sayThatNight(game, idle)).toContain('It is not like that any more.');
});

test('a life that ends takes its evening along, and has it back with the life', () => {
  const session = page();
  stay(session, 'skirmish', 60);
  word(session, 0, `do:${cloth(session.life).line[0]!.order.do === 'lie' ? 'wait' : 'lie'}`);
  sleep(session);
  const { stood, stayedAt } = session;
  expect(Object.keys(stood)).toEqual(['skirmish']);
  stay(session, 'hamlet', 60);
  session.life = { ...session.life, deal: ['ember', 'hamlet'] };
  session.end([]);
  expect(session.life.no).toBe(3);
  expect([session.stood, session.stayedAt]).toEqual([{}, undefined]);
  const later = page(session.text());
  later.takeBack();
  expect([later.stood, later.stayedAt]).toEqual([stood, stayedAt]);
  sleep(later);
  expect(later.stayedAt).toBe('hamlet');
});

test('what was said of a place on the morning before is known, also after the page has been opened anew', () => {
  const session = page();
  sleep(session);
  const first = session.night()!.to;
  expect(session.stands(first, 'It is quiet there.')).toBe(false);
  const later = page(session.text());
  sleep(later);
  const second = later.night()!.to;
  expect(later.stands(second, 'It is quiet there.', first)).toBe(true);
  expect(later.stands(second, 'It is loud there.', first)).toBe(false);
});
