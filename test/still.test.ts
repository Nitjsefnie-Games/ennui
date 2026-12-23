import { readFileSync } from 'node:fs';
import { afterEach, expect, test, vi } from 'vitest';
import { createGame, fresh } from '../src/core/game.ts';
import { read, write } from '../src/core/save.ts';
import type { Habit, Life, Pastime, Room } from '../src/core/types.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { muffled, open, sitting, stateOf, still, UNTOUCHED } from '../src/still/rules.ts';
import { twists } from '../src/twists/index.ts';
import { Session } from '../src/ui/session.ts';
import { playsWell } from './player.ts';

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

const rooms = [still as unknown as Room];
const game = createGame(pastimes, twists, rooms);
const NIGHT = 8 * 3600;
/** Somebody is there and touches nothing. */
const wait = (life: Life, seconds: number, at = game): Life => {
  let now = life;
  for (let i = 1; i <= seconds; i += 1) now = at.step(now, { do: 'pass', to: life.now + i, here: true, still: i });
  return now;
};
const deed = (life: Life, key: string, at = game) => at.step(life, { do: 'deed', p: 'still', key });
const sit = (life: Life, seconds: number, at = game) => wait(deed(life, 'sit', at), seconds, at);
const came = (life: Life) => stateOf(life)!.came;
const knows = (life: Life) => 'deed:mind.leave' in life.firsts;

test('whoever touches nothing for three minutes comes upon it, in the first minutes of a first life, and is told nothing of it', () => {
  const start = game.begin(1);
  expect(open(wait(start, UNTOUCHED - 1))).toBe(false);
  const found = wait(start, UNTOUCHED);
  expect(open(found)).toBe(true);
  expect(found.lately.some((t) => t.p === 'still')).toBe(false);
  // Nobody comes upon anything while they are gone.
  expect(open(game.step(start, { do: 'pass', to: NIGHT, still: NIGHT }))).toBe(false);
});

test('a page that is touched now and then never has the room, and one that is left alone while somebody is there has', () => {
  vi.useFakeTimers({ now: 1e12, toFake: ['Date'] });
  vi.stubGlobal('localStorage', { getItem: () => null, setItem() {} });
  const page = (touch: number, seconds: number) => {
    const session = new Session(game);
    for (let i = 1; i <= seconds; i++) {
      vi.advanceTimersByTime(1000);
      if (i % touch === 0) session.stir();
      session.catchUp();
    }
    return open(session.life);
  };
  expect(page(100, 1200)).toBe(false);
  expect(page(1200, UNTOUCHED + 5)).toBe(true);
});

test('to sit there gives the card, by what calls outside in vain, and with nothing going on outside nobody ever comes', () => {
  const found = wait(game.begin(1), UNTOUCHED);
  const sat = sit(found, 240);
  expect(came(sat)).toContain('card');
  expect(knows(sat)).toBe(true);
  expect(knows(wait(found, 240))).toBe(false);
  // The same clock, and nothing out there that would do or want anything.
  const dull: Pastime = { id: 'dull', no: 1, name: 'Dull', v: 1, begin: () => ({}), beat: () => 2, signals: {}, senses: {}, deeds: {}, tales: {} };
  const quiet = createGame([dull], [], rooms);
  const alone = sit(wait(quiet.begin(1), UNTOUCHED, quiet), 550, quiet);
  expect([came(alone), knows(alone)]).toEqual([[], false]);
});

test('the card comes as well where habits see to everything', () => {
  const evening = playsWell(game, game.begin(4), 420);
  const habits = [['dark', 'light'], ['low', 'feed'], ['smoke', 'trim'], ['draught', 'shield']].map(([key, d], i): Habit =>
    fresh({ name: d!, when: { p: 'ember', key: key! }, ifs: [], dos: [{ p: 'ember', key: d!, args: {} }] }, 100 + i, evening.now));
  const sat = sit(wait({ ...evening, habits: [...evening.habits, ...habits] }, UNTOUCHED), 420);
  expect(knows(sat)).toBe(true);
});

test('habits do outside what they would have done anyway, and getting up in the middle loses nothing', () => {
  const evening = wait(playsWell(game, game.begin(4), 600), UNTOUCHED);
  const outside = ({ pastimes: { still: _, ...rest }, habits }: Life) => ({ rest, habits });
  expect(outside(sit(evening, 300))).toEqual(outside(wait(evening, 300)));
  const half = deed(sit(evening, 60), 'go');
  expect(sitting(half)).toBe(false);
  const again = deed(wait(half, 30), 'sit');
  expect(came(again)).toEqual(came(half));
  expect(stateOf(again)!.n).toBe(stateOf(half)!.n);
});

test('as much of a story comes through the wall as can be guessed at', () => {
  const text = 'The draught put the candle out. It did not even slow down.';
  const heard = [1, 2, 3, 4].map((at) => muffled(text, at));
  expect(new Set(heard).size).toBeGreaterThan(1);
  for (const x of heard) {
    expect(x).toContain('…');
    for (const word of x.split(/[ …]+/).filter(Boolean)) expect(text).toContain(word);
  }
});

test('whoever is gone does not sit there, however long that is', () => {
  const sat = sit(wait(playsWell(game, game.begin(4), 600), UNTOUCHED), 20);
  const back = game.step(game.step(sat, { do: 'pass', to: sat.now + NIGHT }), { do: 'return' });
  expect(sitting(back)).toBe(false);
  expect(stateOf(back)!.all).toBe(stateOf(sat)!.all);
});

test('it ends: after some stays the room asks to be alone, and once somebody has gone there is no door any more', () => {
  let life = wait(playsWell(game, game.begin(4), 900), UNTOUCHED);
  // Somebody plays on between the stays, and has other habits by then.
  let stays = 0;
  for (; stays < 20 && open(life); stays++) life = playsWell(game, deed(sit(life, 240), 'go'), life.now + 1200);
  expect(stays).toBeGreaterThan(1);
  expect(stays).toBeLessThan(12);
  expect(stateOf(life)!.shut).toBe(true);
  expect(deed(life, 'sit')).toBe(life);
  expect(open(wait(life, UNTOUCHED * 2))).toBe(false);
});

test('it is saved with the rest of a life, a life from before it opens as it was, and the next life has to come upon it again', () => {
  const sat = sit(wait(game.begin(1), UNTOUCHED), 100);
  expect(read(write({ wall: 1, life: sat }), game.pastimes).life).toEqual(sat);
  const old = read(readFileSync(new URL('./saves/v5-second-life.json', import.meta.url), 'utf8'), game.pastimes).life;
  expect(open(old)).toBe(false);
  expect(open(wait(old, UNTOUCHED))).toBe(true);
  const done = { ...sat, deal: ['ember'], pastimes: { ...sat.pastimes, ember: { ...sat.pastimes.ember!, folded: true } } };
  const next = game.step(done, { do: 'end', keep: [] });
  expect([open(next), knows(next)]).toEqual([false, false]);
});
