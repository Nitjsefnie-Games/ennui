import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { again, withDraft } from '../src/core/again.ts';
import { createGame } from '../src/core/game.ts';
import { nameOf } from '../src/core/habits.ts';
import { inBrief, oddsOf, OTHERS, type Brief } from '../src/core/odds.ts';
import { read } from '../src/core/save.ts';
import type { DoCard, Habit, HabitDraft, Life } from '../src/core/types.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';
import { athome } from '../src/twists/past.ts';
import { sayAtOnce } from '../src/ui/ahead.ts';
import { eveOf, liveOthers, moreOn, nightAhead, nightsSoFar, tonight, type Eve } from '../src/ui/odds.ts';
import type { Session } from '../src/ui/session.ts';
import { worthOf } from '../src/ui/verdict.ts';

/** Nights that are held against each other are lived without the rules of a life that come to nothing in them, and a habit that does nothing in them is not asked about: nobody can tell by what is said. */
const game = createGame(pastimes, twists, rooms);
const saved = (name: string): Life => read(readFileSync(new URL(`./saves/${name}.json`, import.meta.url), 'utf8'), game.pastimes).life;
const whole = <T>(all: Generator<unknown, T>): T => { for (;;) { const { done, value } = all.next(); if (done) return value; } };
const session = (life: Life): Session => ({ life, page: '', evening: {}, since: () => undefined }) as unknown as Session;
/** The same nights as they go with all rules there are. */
const inFull = ({ life, habits }: Eve, seconds: number): Brief[] => Array.from({ length: OTHERS }, (_, i) => { const eve = whole(eveOf(game, life, i + 1)); return inBrief(whole(again(game, eve, habits, eve.now + seconds))); });
const mean = (all: readonly number[]) => Math.round(all.reduce((sum, n) => sum + n, 0) / all.length);

const born = { p: 'children', key: 'born' };
const draftOf = (...dos: DoCard[]): HabitDraft => ({ name: nameOf(game.pastimes, { when: born, dos }), when: born, ifs: [], dos });

test('whoever writes about children is told how often there is one, and of more of them', () => {
  const at = session(saved('v5-second-life'));
  const { life } = at;
  const draft = draftOf({ p: 'children', key: 'back', args: { which: '@it' } });
  const [eve, seconds] = [tonight(game, at), nightAhead(at)];
  const [was, now]: [Eve, Eve] = [{ life: eve, habits: life.habits }, { life: eve, habits: withDraft(life, draft) }];
  // Nights in which nobody has thought of any do not say that there are none.
  whole(liveOthers(game, seconds, [was]));
  expect(sayAtOnce(game, life, seconds, was, draft, 'without it')).toBe('');
  whole(liveOthers(game, seconds, [was, now]));
  const [a, b] = [was, now].map((x) => inFull(x, seconds)) as [Brief[], Brief[]];
  const often = mean(a.map((x) => x.signals['children.born'] ?? 0));
  expect(often).toBeGreaterThan(0);
  expect(sayAtOnce(game, life, seconds, was, draft, 'without it')).toContain(`: ${often} a night.`);
  const births = [a, b].map((all) => mean(all.map((x) => x.counts['children.born'] ?? 0)));
  expect(whole(moreOn(game, life, seconds, was, now))).toEqual({ say: 'births among the habits', was: births[0], now: births[1], of: ['children.born'] });
});

test('an evening that has been held against one with a card about children has had its nights, and they went as they would have', () => {
  const at = session(saved('v6-pastime-3'));
  const { life } = at;
  const [eve, seconds] = [tonight(game, at), nightAhead(at)];
  const [was, now]: [Eve, Eve] = [{ life: eve, habits: life.habits }, { life: eve, habits: withDraft(life, draftOf({ p: 'children', key: 'back', args: { which: '@it' } })) }];
  whole(liveOthers(game, seconds, [was, now]));
  expect(nightsSoFar(seconds, was, was).map(([x]) => x.parts)).toEqual(inFull(was, seconds).map((x) => x.parts));
});

test('one that was kept and has nowhere to go yet does something else meanwhile, and has its number for that', () => {
  const old = saved('v4-finished');
  const kept = ['Put the youngest at the Wood', 'Feed it tallow'].map((say) => game.keepable(old).find((x) => x.kind === 'habit' && x.say === say)!);
  let life: Life;
  for (let { seed } = old; ; seed++) {
    life = game.step({ ...old, seed }, { do: 'end', keep: kept });
    if (['past', 'children', 'foretold'].every((x) => life.twists.includes(x))) break;
  }
  life = game.step(life, { do: 'pass', to: life.now + 600 });
  const at = session(life);
  const [eve, seconds] = [tonight(game, at), nightAhead(at)];
  const homeless = life.habits.filter((x: Habit) => x.on && !athome(life, x));
  expect(homeless.length).toBeGreaterThan(0);
  for (const x of homeless) {
    const [without, has] = [life.habits.filter((y) => y !== x), life.habits].map((habits) => inFull({ life: eve, habits }, seconds)) as [Brief[], Brief[]];
    const odds = oddsOf(without.map((y, i) => [y, has[i]!] as const))!;
    expect(odds.better).toBe(1);
    expect(whole(worthOf(game, at, life.habits, x.id)).odds).toMatchObject({ better: 1, by: odds.by });
  }
});
