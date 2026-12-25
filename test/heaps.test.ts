import { readFileSync } from 'node:fs';
import { afterEach, expect, test, vi } from 'vitest';
import { createGame, fresh } from '../src/core/game.ts';
import { ACT } from '../src/core/odds.ts';
import type { Habit, HabitDraft, Life } from '../src/core/types.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';
import { findRests, heapsOf, restsIn, sayRests, sayRestsShort, type Heap } from '../src/ui/heaps.ts';
import { Session } from '../src/ui/session.ts';
import { advises, judgeAll, verdictOf } from '../src/ui/verdict.ts';

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

const game = createGame(pastimes, twists, rooms);
const old = readFileSync(new URL('./saves/v6-last-night.json', import.meta.url), 'utf8');
function page(...more: HabitDraft[]): Session {
  vi.useFakeTimers({ now: (JSON.parse(old) as { wall: number }).wall, toFake: ['Date'] });
  vi.stubGlobal('localStorage', { getItem: () => old, setItem: () => {} });
  const session = new Session(game);
  const { life } = session;
  const mine = life.habits.filter((x) => x.on && x.when.p === 'ember');
  session.life = { ...life, habits: [...mine, ...more.map((x, i) => fresh(x, life.nextHabit + i, life.now))], nextHabit: life.nextHabit + more.length };
  return session;
}
function whole<T>(all: Generator<unknown, T>): T {
  for (;;) {
    const { done, value } = all.next();
    if (done) return value as T;
  }
}
const does = (p: string, key: string, args: Record<string, string>, when = 'dies', name = key): HabitDraft => ({ name, when: { p, key: when }, ifs: [], dos: [{ p, key, args }] });
const put = (who: string, to: string, when?: string) => does('hamlet', 'put', { who, to }, when);
const WHO = ['@it', '@youngest', '@oldest', '@knows', '@idle'];
/** Habits of nobody, as many as it takes for heaps: each of these waits for something nobody has met. */
const others = Array.from({ length: 20 }, (_, i) => does('ember', i % 2 === 0 ? 'light' : 'trim', {}, `never${i}`));
const inLife = (all: readonly HabitDraft[]): Life => page(...all).life;
const heaps = (all: readonly HabitDraft[]) => { const life = inLife(all); return heapsOf(game, life, life.habits.filter((x) => x.dos[0]!.p === 'hamlet')); };

test('habits that do the same thing in the same place are one heap, whoever they do it to, whatever they wait for and whatever they are called', () => {
  const field = WHO.map((who, i) => ({ ...put(who, 'field', ['dies', 'hungry', 'grown', 'dies', 'cough'][i]), name: `my rule ${i}` }));
  const { heaps: found, alone } = heaps([...others, ...field, put('@it', 'wood'), put('@it', '@wish')]);
  expect(found.map(({ say, all }) => [say, all.length])).toEqual([['Put … at the Field', 5]]);
  expect(found[0]!.all.map((x) => x.name)).toEqual(field.map((x) => x.name));
  expect(alone.map((x) => x.dos[0]!.args.to)).toEqual(['wood', '@wish']);
});

test('what is left over of the same deed is a heap of its own once there are enough of those, and stands last', () => {
  const places = ['wood', 'watch', 'hill', 'school', '@wish', '@missed'];
  const { heaps: found, alone } = heaps([...others, ...places.map((to) => put('@it', to)), ...WHO.map((who) => put(who, 'field'))]);
  expect(found.map(({ say, all }) => [say, all.length])).toEqual([['Put … at the Field', 5], ['Others that put …', 6]]);
  expect(alone).toEqual([]);
  expect(heaps([...others, ...places.map((to) => put('@it', to))]).heaps.map((x) => x.say)).toEqual(['Put …']);
});

test('nobody with few habits has any heaps, and nobody is in two of them', () => {
  const field = WHO.map((who) => put(who, 'field'));
  expect(heaps(field).heaps).toEqual([]);
  const { heaps: found, alone } = heaps([...others, ...field, ...field, put('@it', 'wood')]);
  const ids = [...found.flatMap((x) => x.all), ...alone].map((x) => x.id);
  expect(new Set(ids).size).toBe(ids.length);
  expect(ids.length).toBe(11);
});

test('of several that do the same work each could go and not all of them, and one of them stays', () => {
  // One lights the candle; so do these, at the same moment.
  const session = page();
  const lights = session.life.habits.find((x) => x.dos[0]!.key === 'light')!;
  const same = Array.from({ length: 4 }, (_, i) => fresh({ name: `again ${i}`, when: lights.when, ifs: [], dos: lights.dos }, session.life.nextHabit + i, session.life.now));
  session.life = { ...session.life, habits: [...session.life.habits, ...same], nextHabit: session.life.nextHabit + 4 };
  const heap: Heap = { key: 'light', say: 'Light it', all: [lights, ...same] };
  const verdict = (x: Habit) => verdictOf(game, session, x);
  // Nothing is said of any before it is known what each of them does.
  expect(restsIn(game, session, heap, verdict)).toEqual({ alone: [], all: [], by: 0, over: true });
  whole(judgeAll(game, session, () => {}));
  const guess = restsIn(game, session, heap, verdict);
  expect(guess).toMatchObject({ all: [], over: false });
  expect(guess.alone.length).toBeGreaterThan(1);
  const said: string[] = [];
  whole(findRests(game, session, heap, verdict, () => said.push(sayRestsShort(restsIn(game, session, heap, verdict)))));
  const found = restsIn(game, session, heap, verdict);
  expect(found.over).toBe(true);
  expect(found.by).toBeGreaterThan(-ACT);
  expect(found.all.length).toBeGreaterThan(0);
  expect(found.all.length).toBeLessThan(heap.all.length);
  // It is a guess until other nights have been asked, and says so.
  expect(said[0]).toMatch(/^perhaps \d could rest: see which$/);
  expect(said.at(-1)).toBe(`${found.all.length} could rest: see which`);
  // Asked again it is known.
  expect(whole(findRests(game, session, heap, verdict, () => { throw new Error('it is known already'); }))).toBeUndefined();
});

test('whoever has been told to change a habit is not told that it could rest', () => {
  const session = page();
  const lights = session.life.habits.find((x) => x.dos[0]!.key === 'light')!;
  const same = Array.from({ length: 4 }, (_, i) => fresh({ name: `again ${i}`, when: lights.when, ifs: [], dos: lights.dos }, session.life.nextHabit + i, session.life.now));
  session.life = { ...session.life, habits: [...session.life.habits, ...same], nextHabit: session.life.nextHabit + 4 };
  const heap: Heap = { key: 'light', say: 'Light it', all: same };
  const now = () => restsIn(game, session, heap, (x) => verdictOf(game, session, x));
  whole(judgeAll(game, session, () => {}));
  whole(findRests(game, session, heap, (x) => verdictOf(game, session, x), () => {}));
  const [one] = now().all;
  expect(one).toBeDefined();
  advises(game, session, one!, { word: 'change', by: 50, way: { at: 0, draft: { ...one!, when: { p: 'ember', key: 'smoke' } } } });
  expect([now().alone, now().all].map((all) => all.some((x) => x.id === one!.id))).toEqual([false, false]);
});

test('what is said of a heap never says more than is known', () => {
  const all = (n: number) => Array.from({ length: n }, () => ({}) as Habit);
  expect(sayRestsShort({ alone: all(8), all: [], by: 0, over: false })).toBe('');
  expect(sayRests({ alone: all(8), all: [], by: 0, over: false })).toBe('The page tries nights without all of them at once.');
  expect(sayRests({ alone: all(8), all: all(5), by: 0, over: false })).toBe('A few nights are no worse without these 5. The page asks others.');
  expect(sayRests({ alone: all(8), all: all(5), by: -4, over: true })).toBe('Nights are no worse without these 5:');
  expect(sayRests({ alone: all(8), all: all(1), by: 40, over: true })).toBe('Nights are better without this one, by 4:');
  expect([sayRestsShort, sayRests].map((say) => say({ alone: all(8), all: [], by: 0, over: true }))).toEqual(['', '']);
});
