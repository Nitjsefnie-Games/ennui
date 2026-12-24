import { readFileSync } from 'node:fs';
import { afterEach, expect, test, vi } from 'vitest';
import { changed } from '../src/core/evening.ts';
import { createGame } from '../src/core/game.ts';
import type { Habit, HabitDraft } from '../src/core/types.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { folk, type Hamlet } from '../src/pastimes/hamlet/rules.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';
import { bestFor, sayAnswer, type Answer } from '../src/ui/answer.ts';
import { foremost } from '../src/ui/foremost.ts';
import { between, handIn, headsOf, sayBetween, sayHand, sayHeads } from '../src/ui/heads.ts';
import { Session } from '../src/ui/session.ts';
import { allJudged, doesHarm, judgeAll, verdictOf } from '../src/ui/verdict.ts';
import { goThrough, type Book } from '../src/ui/worth.ts';

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

const game = createGame(pastimes, twists, rooms);
/** Somebody with two dozen habits, the morning after. */
const old = readFileSync(new URL('./saves/v6-last-night.json', import.meta.url), 'utf8');
function page(name?: string): Session {
  const text = name ? readFileSync(new URL(`./saves/${name}.json`, import.meta.url), 'utf8') : old;
  const stored = new Map([['ennui', text]]);
  vi.useFakeTimers({ now: (JSON.parse(text) as { wall: number }).wall, toFake: ['Date'] });
  vi.stubGlobal('localStorage', { getItem: (k: string) => stored.get(k) ?? null, setItem: (k: string, v: string) => stored.set(k, v) });
  return new Session(game);
}
function sleep(session: Session) {
  vi.advanceTimersByTime(8 * 3_600_000);
  session.catchUp();
}
/** What is found out of the last absence before anything else. */
function first<T>(session: Session, work: (book: Book) => Generator<void, T>): T {
  const waiting: (() => void)[] = [];
  vi.stubGlobal('requestAnimationFrame', (f: () => void) => waiting.push(f));
  let found: T;
  goThrough(game, session, () => true, () => {}, { first: function* (book) { found = yield* work(book); } });
  for (let f = waiting.shift(); f; f = waiting.shift()) f();
  return found!;
}
const draftOf = ({ id, name, when, ifs, dos }: Habit): HabitDraft => ({ id, name, when, ifs, dos });
const village = (session: Session, at: 'left' | 'life') => session[at]!.pastimes.hamlet!.s as Hamlet;

test('the morning says how many there were at bedtime, the most or the fewest in between where that is news, and how many there are, as the page counts them', () => {
  const session = page();
  session.stayedAt = 'hamlet';
  sleep(session);
  session.stayedAt = 'hamlet';
  const heads = headsOf(game, session)!;
  expect(heads).toMatchObject({ p: 'hamlet', was: folk(village(session, 'left')), now: folk(village(session, 'life')) });
  expect(sayHeads({ many: 'people', was: 9, now: 12 })).toBe(', people: 9 when you left, 12 now.');
  expect(sayHeads({ many: 'people', was: 9, now: 0 })).toBe(', people: 9 when you left, none now.');
  // Nine, then nineteen, and in the morning twelve.
  expect(sayBetween({ was: 9, now: 12 }, [9, 14, 19, 12])).toBe('19 at the most.');
  expect(sayBetween({ was: 12, now: 11 }, [12, 4, 13, 11])).toBe('4 at the fewest.');
  expect(sayBetween({ was: 9, now: 12 }, [9, 10, 13, 12])).toBe('Between 9 and 13 all the while.');
  expect(sayBetween({ was: 9, now: 9 }, [9, 9])).toBe('It was never otherwise.');
  expect(first(session, function* (book) { return between(game, heads, book); })).toMatch(/\d/);
});

test('a goat is not counted among the people, as on the page', () => {
  const s = village(page(), 'life');
  const { parts, counted } = game.pastimes.get('hamlet')!.fares!;
  const people = (x: Hamlet) => parts(x).find((y) => y.key === 'people')!.n / counted!.people!.each;
  const all = s.people.map((x) => ({ ...x, trait: x.trait === 'goat' ? 'gentle' as const : x.trait }));
  expect(people({ ...s, people: all })).toBe(all.length);
  expect(people({ ...s, people: all.map((x, i) => (i === 0 ? { ...x, trait: 'goat' as const } : x)) })).toBe(all.length - 1);
});

test('a rule of the evening of which every night says the same is named, and where nothing was changed nobody is', () => {
  const session = page('v5-second-life-finished');
  sleep(session);
  const named = () => { const heads = headsOf(game, session); return heads && first(session, (book) => handIn(game, session, heads, book)); };
  const hand = named()!;
  expect(changed(session.left!.habits, session.tried!).map((x) => x.id)).toContain(hand.h.id);
  expect(hand.by).toBeLessThan(-0.5);
  expect([sayHand('19 at the most.', '“X”', { by: 2 }), sayHand('19 at the most.', '“X”', { by: -2 })]).toEqual(['19 at the most, and fewer without “X”.', '19 at the most, and more without “X”.']);
  sleep(session);
  expect(named()).toBeUndefined();
});

test('under the worst thing stands the best that is known to do about it, and the page of habits says the same', () => {
  // One that does no harm, of which nobody would look for a better way if the morning had not asked.
  const session = page('v7-pastime-8-new');
  session.stir();
  vi.advanceTimersByTime(5000);
  session.catchUp();
  sleep(session);
  const worst = foremost(game, session).worst.find((x) => x.h && session.life.habits.some((y) => y.id === x.h!.id && y.on && !y.nature))!;
  const h = session.life.habits.find((x) => x.id === worst.h!.id)!;
  const answer = first(session, (book) => bestFor(game, session, book, h, worst.kinds));
  for (const work = judgeAll(game, session, () => {}); !work.next().done;);
  expect(allJudged(game, session)).toBe(true);
  expect(answer.word).toBe('change');
  expect(verdictOf(game, session, h)).toMatchObject({ word: 'change', way: answer.way });
  expect(doesHarm(answer.worth)).toBe(false);
  expect(sayAnswer(game, session.life, h, answer)).toMatch(/^Better by about \d+ most nights/);
});

test('an answer says its number first, and whether the thing itself would have happened', () => {
  const { life } = page();
  const h = life.habits.find((x) => x.on)!;
  const worth = { odds: { better: 1 as const, by: 90, changes: [] }, gains: [], minded: [], idle: false };
  const say = (more: Partial<Answer>, vain = false) => sayAnswer(game, life, h, { worth, word: 'rest', by: 52, was: 28, then: 28, ...more }, vain);
  expect(say({})).toBe('Better by about 5 most nights without it.');
  expect(say({ then: 0 })).toBe('Better by about 5 most nights without it, and none of this.');
  expect(say({ then: 15 })).toBe('Better by about 5 most nights without it, and this 15 times, not 28.');
  expect(say({ then: 30 })).toBe('Better by about 5 most nights without it, but this 30 times, not 28.');
  expect(say({ word: 'change', way: { at: h.ifs.length + 1, draft: { ...draftOf(h), dos: [{ p: 'ember', key: 'trim', args: {} }] } } })).toBe('Better by about 5 most nights: “trim the wick” instead.');
  expect(say({ word: 'leave' })).toBe('Nothing that came to mind would have helped. Most nights it does good all the same, by about 9.');
  expect(say({ word: 'leave', named: 'the one it is about' }, true)).toBe('“The one it is about” would have done something, and most nights are no better for it.');
  expect(say({ word: 'leave', worth: { ...worth, idle: true } }, true)).toBe('Nothing that came to mind would have helped. It can rest, or be rewritten.');
});
