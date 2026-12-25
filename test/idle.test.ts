import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { again } from '../src/core/again.ts';
import { createGame } from '../src/core/game.ts';
import { inBrief, oddsOf, OTHERS, type Brief } from '../src/core/odds.ts';
import { read } from '../src/core/save.ts';
import type { Habit, Life } from '../src/core/types.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';
import { athome } from '../src/twists/past.ts';
import { eveOf, nightAhead, tonight, type Eve } from '../src/ui/odds.ts';
import type { Session } from '../src/ui/session.ts';
import { worthOf } from '../src/ui/verdict.ts';

/** A habit that does nothing on any of the first nights is not asked about further: nobody can tell by what is said. */
const game = createGame(pastimes, twists, rooms);
const saved = (name: string): Life => read(readFileSync(new URL(`./saves/${name}.json`, import.meta.url), 'utf8'), game.pastimes).life;
const whole = <T>(all: Generator<unknown, T>): T => { for (;;) { const { done, value } = all.next(); if (done) return value; } };
const session = (life: Life): Session => ({ life, page: '', evening: {}, since: () => undefined }) as unknown as Session;
/** The same nights as they go with all rules there are. */
const inFull = ({ life, habits }: Eve, seconds: number): Brief[] => Array.from({ length: OTHERS }, (_, i) => { const eve = whole(eveOf(game, life, i + 1)); return inBrief(whole(again(game, eve, habits, eve.now + seconds))); });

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
