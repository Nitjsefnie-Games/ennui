import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { withDraft } from '../src/core/again.ts';
import { createGame } from '../src/core/game.ts';
import { OTHERS } from '../src/core/odds.ts';
import { read } from '../src/core/save.ts';
import type { HabitDraft, Life } from '../src/core/types.ts';
import type { Dead, Hamlet } from '../src/pastimes/hamlet/rules.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';
import { takes } from '../src/ui/odds.ts';
import { sayCosts, sayPays, sayToll, tollOf, type Toll } from '../src/ui/pays.ts';
import type { Session } from '../src/ui/session.ts';

/** What a habit that is paid for once goes on taking, as it is said before anybody has it, and in the evening. */

const game = createGame(pastimes, twists, rooms);
function whole<T>(work: Generator<void, T>): T { for (;;) { const { done, value } = work.next(); if (done) return value; } }

/** A village in which somebody asks about the dead, and there are some. */
function village(ennui: number): Life {
  const { life } = read(readFileSync(new URL('./saves/v12-purse.json', import.meta.url), 'utf8'), game.pastimes);
  const now = structuredClone({ ...life, ennui, spent: [], learnt: {}, habits: [] });
  const s = now.pastimes.hamlet!.s as Hamlet;
  s.asks.ever = true;
  s.dead = [{ id: 902, name: 'Ulf', days: 12, trait: 'sings' } as unknown as Dead, { id: 903, name: 'Oda', days: 34, trait: 'counts' } as unknown as Dead, ...s.dead];
  return now;
}
const ASKED: HabitDraft = { name: 'Tell them', when: { p: 'hamlet', key: 'asked' }, ifs: [], dos: [{ p: 'hamlet', key: 'tell', args: { who: '@it', of: '@asked' } }] };
const MOVES: HabitDraft = { name: 'Work', when: { p: 'hamlet', key: 'grown' }, ifs: [], dos: [{ p: 'hamlet', key: 'assign', args: { who: '@it', to: 'field' } }] };
const at = (life: Life) => ({ life, page: 'hamlet' }) as unknown as Session;

test('of a habit whose price hangs on somebody who is not there yet it is known from how much to how much it takes, how often in a night, and how far that goes', () => {
  const life = village(40);
  const habits = withDraft(life, ASKED);
  const { id } = habits.at(-1)!;
  const { any, n, most } = takes(game, life, ASKED.dos);
  expect([any, n > 0, most > n]).toEqual([true, true, true]);
  const toll = whole(tollOf(game, at(life), habits, 40, id));
  // With as much as anybody could want it would do it far oftener than there is ennui for.
  expect(toll.would!.times).toBeGreaterThan(toll.does!.times);
  expect(toll.does!.n).toBeLessThanOrEqual(OTHERS * 40);
  expect(whole(tollOf(game, at(life), habits, 1, id)).does).toBeUndefined();
  // All of them together are this one, and one that takes nothing adds nothing.
  expect(whole(tollOf(game, at(life), habits, 40)).would).toEqual(toll.would);
  expect(sayCosts(game, life, MOVES)).toBe('');
  expect(sayCosts(game, life, ASKED, toll.would)).toMatch(/^\d+ to \d+ ennui$/);
});

test('it is said in one breath what it takes, how often, and how far what there is goes, also with what the habit itself takes gone', () => {
  const one = { times: 4, n: 120, low: 25, high: 35 };
  const some = { times: 24, n: 720, low: 25, high: 35 };
  const say = (toll: Toll, have: number, cost = 0) => sayPays('25 to 35 ennui', toll, have, cost);
  expect(say({ would: some, does: one }, 40)).toBe('It would do that about once tonight, for 25 to 35 ennui each time, and then too little is left of your 40.');
  expect(say({ would: some, does: { ...one, times: 8 } }, 51, 4)).toBe('It would do that about twice tonight, for 25 to 35 ennui each time, and then too little is left of the other 51.');
  expect(say({ would: some, does: undefined }, 7, 10)).toBe('Each time it takes 25 to 35 ennui, and the other 7 are not enough for that.');
  expect(say({ would: one, does: one }, 90)).toBe('It would do that about once tonight, for 25 to 35 ennui each time, and take about 30 of your 90.');
  expect(say({ would: one, does: undefined, kept: true }, 90)).toContain('put by for something else');
  expect(say({ would: one, does: undefined }, 30)).toContain('not enough for that');
  expect(say({ would: undefined, does: undefined }, 80, 10)).toContain('would not come to that, and 80 would be left');
  expect(sayToll({ would: some, does: one }, 40)).toBe('On a night like this one your habits take about 30 of your 40 ennui, and would take more if there were any.');
  expect(sayToll({ would: one, does: one }, 40)).toBe('On a night like this one your habits take about 30 of your 40 ennui.');
  expect(sayToll({ would: one, does: undefined }, 7)).toContain('the 7 that you have are not enough');
});

test('what somebody has put by since the evening began is not told as what their habits will take', () => {
  const life = village(40);
  life.habits = [...withDraft(life, ASKED)];
  const session = at(life);
  const toll = () => whole(tollOf(game, session, session.life.habits, 40));
  expect(toll().does).toBeDefined();
  const s = life.pastimes.hamlet!.s as Hamlet;
  const saves: Life = { ...life, now: life.now + 5, pastimes: { ...life.pastimes, hamlet: { ...life.pastimes.hamlet!, s: { ...s, bucket: { ...s.bucket, open: 1, whose: '', put: true, sides: [{ name: 'Oda', trait: 'why' }, { name: 'Osk', trait: 'sings' }] } } } } };
  Object.assign(session, { life: saves });
  expect(toll()).toMatchObject({ does: undefined, kept: true });
});
