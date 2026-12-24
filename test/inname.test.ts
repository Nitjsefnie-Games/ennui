import { readFileSync } from 'node:fs';
import { afterEach, expect, test, vi } from 'vitest';
import { createGame, fresh } from '../src/core/game.ts';
import { read, write } from '../src/core/save.ts';
import type { DoCard, Habit, HabitDraft, Life } from '../src/core/types.ts';
import type { Hamlet } from '../src/pastimes/hamlet/rules.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { wantsOf } from '../src/pastimes/wants.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';
import { giversIn, onlyOnes, promisedBy, sayGivers, sayOnly, sayVow } from '../src/ui/inname.ts';
import { Session } from '../src/ui/session.ts';

/** What habits do in the player's name: it is said before several are woken or laid to rest, and as they promise something. */

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });
const game = createGame(pastimes, twists, rooms);
const base = read(readFileSync(new URL('./saves/v19-pastime-2.json', import.meta.url), 'utf8'), game.pastimes).life;
const card = (key: string, args: Record<string, string> = {}): DoCard => ({ p: 'hamlet', key, args });
const on = (key: string, ...dos: DoCard[]): HabitDraft => ({ name: `${key} ${dos.map((d) => d.key + Object.values(d.args).join('')).join()}`, when: { p: 'hamlet', key }, ifs: [], dos });
const put = (who: string, to: string) => card('put', { who, to });
/** A village with these habits, all of which have done something. */
const having = (...all: HabitDraft[]): Life => ({ ...structuredClone(base), habits: all.map((x, i): Habit => ({ ...fresh(x, 900 + i, 0), done: 3 })), nextHabit: 1000 });

test('every deed that a habit can pay for says what it takes', () => {
  for (const { deeds } of game.pastimes.values()) for (const d of Object.values(deeds)) if (!d.handOnly && String(d.act).includes('.spend(')) expect(d.costs).toBeDefined();
});

test('whatever is given or promised by those that are woken together is named with what it takes, promises first', () => {
  const life = having(on('grown', put('@it', 'field')), on('quarrel', card('feast')), on('word', card('promise')));
  const givers = giversIn(game, life, life.habits);
  expect(givers.map(({ x }) => x.when.key)).toEqual(['word', 'quarrel']);
  expect(sayGivers(game, life, givers)).toMatch(/^Awake, “.*” takes .* ennui.*, later; “.*” takes 20 sacks\.$/);
  expect(sayGivers(game, life, giversIn(game, life, life.habits.slice(0, 1)))).toBe('');
});

test('of several those are named whose work nobody else does on the same occasion', () => {
  const life = having(on('last', put('@it', 'school')), on('last', put('@youngest', 'school')), on('died', card('cradle', { who: '@youngest' })), on('died', put('@youngest', 'field')), on('died', put('@oldest', 'wood')));
  const [taught, , cradle, first, other] = life.habits as [Habit, Habit, Habit, Habit, Habit];
  // Somebody else is put somewhere just then, but not whoever it is about.
  expect(onlyOnes(life, [taught, cradle, first])).toEqual([[taught], [cradle]]);
  // Two that do the same are one thing, once neither of them is there.
  expect(onlyOnes(life, [first, other])).toEqual([[first, other]]);
  expect(sayOnly(game, life, onlyOnes(life, [first, other]))).toMatch(/^No other habit does this: “.*” and 1 like it, when someone dies\.$/);
  // One that rests does nothing, and one that never did anything is not missed.
  const resting = { ...life, habits: life.habits.map((x) => (x === other ? { ...x, on: false } : x)) };
  expect(onlyOnes(resting, [first])).toEqual([[first]]);
  expect(onlyOnes(life, [{ ...cradle, done: 0 }])).toEqual([]);
});

/** Somebody would like the player's word, and a habit is there to give it. */
function asked(): Life {
  const life = having(on('word', card('promise')));
  const s = life.pastimes.hamlet!.s as Hamlet;
  const p = s.people.find((x) => x.trait !== 'goat' && x.name !== s.soul && x.at !== 'edge')!;
  Object.assign(s.word, { who: p.id, given: false, till: s.day + 6 });
  s.asks.ever = true;
  // Whoever still waits for an answer is heard by a habit that has only just been written.
  life.habits[0]!.made = life.now;
  return { ...life, at: 'hamlet' };
}
function page(life: Life, wall = 1e12) {
  vi.useFakeTimers({ now: 1e12, toFake: ['Date'] });
  const kept = new Map([['ennui', write({ wall, life })]]);
  vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => kept.set(k, v) });
  return new Session(game);
}

test('a promise that a habit gives is known as it is given, with whose doing it was and what it takes', () => {
  const session = page(asked());
  expect(session.vows).toEqual([]);
  for (let i = 0; i < 200 && session.vows.length === 0; i++) session.send({ do: 'pass', to: session.life.now + 1, here: true, at: 'hamlet' });
  const [vow] = session.vows;
  expect(vow).toMatchObject({ h: 900, n: 1, told: { kind: 'word-given' } });
  const { text, of } = sayVow(game, session.life, vow!);
  expect(of!.id).toBe(900);
  expect(text).toMatch(/“.*” has promised that in your name\. It takes about \d+ ennui, later\.$/);
});

test('a word that a habit offers without having been asked is a promise like any other, and leads to the same place', () => {
  const life = having(on('grown', card('offer', { who: '@oldest' })), on('last', card('lend', { who: '@it', of: '@heir' })));
  const s = life.pastimes.hamlet!.s as Hamlet;
  s.asks.ever = true;
  expect(promisedBy(game, life, life.habits[0]!.dos)).toMatch(/^(about \d+|one) ennui.*, later$/);
  // What days take depends on whose they are, and both numbers are said.
  expect(sayGivers(game, life, giversIn(game, life, life.habits.slice(1)))).toMatch(/takes 25 to 40 ennui\.$/);
  const p = s.people.find((x) => x.trait !== 'goat' && x.name !== s.soul)!;
  s.word = { who: p.id, given: true, till: 0 };
  const { by } = wantsOf('hamlet', s).all.find((x) => x.key === 'word')!;
  for (const key of by!) expect(game.pastimes.get('hamlet')!.deeds[key]!.costs!(s, {}, game.look(life, 'hamlet'))).toMatch(/, later$/);
});

test('of a night it is known as well, once for all of it', () => {
  const session = page(asked(), 1e12 - 8 * 3600 * 1000);
  expect(session.vows).toHaveLength(1);
  expect(session.vows[0]!.n).toBeGreaterThan(0);
  expect(sayVow(game, session.life, session.vows[0]!).text).toMatch(/has promised something in your name while you were gone/);
});
