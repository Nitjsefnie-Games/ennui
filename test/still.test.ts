import { readFileSync } from 'node:fs';
import { afterEach, expect, test, vi } from 'vitest';
import { createGame, fresh } from '../src/core/game.ts';
import { read, write } from '../src/core/save.ts';
import type { Habit, Life, Pastime, Room, Tale } from '../src/core/types.ts';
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

test('whoever sits there for longer than the page believes in them is carried out, and what they had come to is not lost', () => {
  const found = wait(playsWell(game, game.begin(4), 600), UNTOUCHED);
  const sat = sit(found, 597);
  const out = game.step(sat, { do: 'pass', to: sat.now + 20 });
  expect(sitting(out)).toBe(false);
  expect(stateOf(out)!.longest).toBeGreaterThanOrEqual(590);
  expect(out.lately.some((t) => t.kind === 'asleep')).toBe(true);
  // Whoever goes away after a minute has not nodded off.
  const gone = game.step(sit(found, 60), { do: 'pass', to: found.now + 200 });
  expect(gone.lately.some((t) => t.kind === 'asleep')).toBe(false);
  // The room has asked, and it is left alone however somebody goes.
  const asked = { ...sat, pastimes: { ...sat.pastimes, still: { ...sat.pastimes.still!, s: { ...stateOf(sat)!, asked: true, comes: null } } } };
  expect(open(game.step(asked, { do: 'pass', to: sat.now + 20 }))).toBe(false);
});

test('where habits are at work, nobody sits there for long without a word', () => {
  // Everything that comes in has been there, and the room has not asked yet.
  const found = wait(playsWell(game, game.begin(2), 2400), UNTOUCHED);
  let life = deed(found, 'sit');
  let last = life.now;
  let longest = 0;
  for (let i = 1; i <= 500; i++) {
    life = game.step(life, { do: 'pass', to: life.now + 1, here: true, still: i });
    if (life.lately.some((t) => t.p === 'still' && t.at === life.now)) [longest, last] = [Math.max(longest, life.now - last), life.now];
  }
  expect(Math.max(longest, life.now - last)).toBeLessThan(150);
});

/** Everything that is told in there during some stays, between which somebody plays on. */
function telling(start: Life, stays: number): Tale[] {
  let life = start;
  const told: Tale[] = [];
  for (let n = 0; n < stays && open(life); n++) {
    life = deed(life, 'sit');
    for (let i = 1; i <= 240; i++) {
      life = game.step(life, { do: 'pass', to: life.now + 1, here: true, still: i });
      told.push(...life.lately.filter((t) => t.p === 'still' && t.at === life.now));
    }
    life = playsWell(game, deed(life, 'go'), life.now + 600);
  }
  return told;
}

test('no habit is behind what is told in there', () => {
  const told = telling(wait(playsWell(game, game.begin(4), 900), UNTOUCHED), 4);
  expect(told.length).toBeGreaterThan(5);
  expect(told.every((t) => t.h === 0)).toBe(true);
});

test('whoever comes from the life before is nobody who is at work in this one', () => {
  const evening = playsWell(game, game.begin(4), 600);
  const [one, two] = evening.habits as [Habit, Habit];
  const other: Habit = { ...two, id: 90, done: 5, dos: [{ p: 'ember', key: 'back', args: {} }] };
  const before = (...all: Habit[]) => telling(wait({ ...evening, before: all }, UNTOUCHED), 9).filter((t) => t.kind === 'before').map((t) => t.d.n);
  expect(before({ ...one, done: 900 }, other)).toEqual([5]);
  expect(before({ ...one, done: 900 })).toEqual([]);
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
