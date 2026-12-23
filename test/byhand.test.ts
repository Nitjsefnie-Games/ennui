import { readFileSync } from 'node:fs';
import { afterEach, expect, test, vi } from 'vitest';
import { again, gain, type Night } from '../src/core/again.ts';
import { arrange, standing, without, type Arranged } from '../src/core/byhand.ts';
import { createGame, fresh } from '../src/core/game.ts';
import { read } from '../src/core/save.ts';
import type { Habit, Life, Pastime } from '../src/core/types.ts';
import { pastimes } from '../src/pastimes/index.ts';
import type { Skirmish, Spot } from '../src/pastimes/skirmish/rules.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';
import type { Odds } from '../src/core/odds.ts';
import { sayMostly, sayThatNight } from '../src/ui/byhand.ts';
import { Session } from '../src/ui/session.ts';
import { goThrough, type Book, type OtherNight } from '../src/ui/worth.ts';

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
  const book = goThrough(game, session, () => true, () => {}, { tried: true })!;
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

test('what came of it is said as most nights have it, and the last one has no number beside that', () => {
  const changes = [{ p: 'skirmish', key: 'held', by: 190, gone: false }];
  const one = (odds: Odds, better: -1 | 0 | 1 = -1, over = false) => ({ p: 'skirmish', worth: { better, odds } as OtherNight, over });
  const most = one({ better: 1, by: 190, changes });
  expect(sayMostly(most)).toBe('For that most nights are better by 19.');
  expect(sayMostly(most, 'Skirmish')).toBe('Skirmish: most nights are better by 19.');
  // The last night is told without a number of its own.
  expect(sayThatNight(game, most)).toBe('The candle lit more often. The last one went better for it.');
  expect(sayThatNight(game, one({ better: 1, by: 190, changes }, 1))).toContain('The last one went worse for it.');
  expect(sayMostly(one({ better: 0, by: 0, torn: true, changes: [] }))).toBe('For that some nights are better, some worse.');
  const idle = one({ better: 0, by: 0, changes: [] }, 0, true);
  expect(sayMostly(idle)).toBe('For that most nights are the same.');
  expect(sayThatNight(game, idle)).toBe('The last one went the same without it. It is not like that any more.');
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

test('what a habit does in the same moment as the hand is not the hand’s', () => {
  /** Two pegs, a red one and a blue one, and something can be hung on each. */
  const hangs = (peg: 'red' | 'blue'): Pastime<Record<'red' | 'blue', string>>['deeds'][string] => ({
    say: `hang something on the ${peg} one`, light: true, can: () => true, because: () => 'there was nothing to hang', act: (s, _, ctx) => { s[peg] = 'hat'; if (peg === 'red') ctx.signal('hung'); return true; },
  });
  const pegs: Pastime<Record<'red' | 'blue', string>> = {
    id: 'pegs', no: 1, name: 'Pegs', v: 1, begin: () => ({ red: '', blue: '' }), beat: () => 60, signals: { hung: { say: 'something is hung up' } }, senses: {}, tales: {},
    deeds: { red: hangs('red'), blue: hangs('blue') },
    stands: { by: ['red', 'blue'], read: (s) => ({ ...s }), back: (s, was) => { Object.assign(s, was); }, say: () => 'hung something up' },
  };
  const room = createGame([pegs as Pastime]);
  vi.useFakeTimers({ now: 0, toFake: ['Date'] });
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} });
  const session = new Session(room);
  session.life = { ...session.life, habits: [fresh({ name: 'Hang one more', when: { p: 'pegs', key: 'hung' }, ifs: [], dos: [{ p: 'pegs', key: 'blue', args: {} }] }, 1, 0)] };
  session.send({ do: 'deed', p: 'pegs', key: 'red' });
  expect(session.life.pastimes.pegs!.s).toEqual({ red: 'hat', blue: 'hat' });
  vi.advanceTimersByTime(8 * 3_600_000);
  session.catchUp();
  expect(session.stood).toEqual({ pegs: { red: '' } });
});
