import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { createGame } from '../src/core/game.ts';
import { read, write } from '../src/core/save.ts';
import type { Life } from '../src/core/types.ts';
import { candle } from '../src/pastimes/ember/rules.ts';
import { newcomer, village, type Hamlet } from '../src/pastimes/hamlet/rules.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';

const game = createGame(pastimes, twists, rooms);
const [flame, place, body] = [candle(), village(), newcomer()].map((x) => Object.keys(x));
/** Every field there is and no other, in one order: the engine is quick with things of one shape, and a night goes through all of them thousands of times. */
function alike(life: Life) {
  const { ember, hamlet } = life.pastimes;
  expect(Object.keys(ember!.s as object)).toEqual(flame);
  expect(Object.keys(hamlet!.s as object)).toEqual(place);
  for (const p of (hamlet!.s as Hamlet).people) expect(Object.keys(p)).toEqual(body);
}

test('whoever is in a save from before everybody had every field is like those who are born today, and stays so', () => {
  const text = readFileSync(new URL('./saves/v24-pastime-2.json', import.meta.url), 'utf8');
  const old = (JSON.parse(text) as { life: Life }).life.pastimes;
  expect([old.ember!.v, old.hamlet!.v]).toEqual([9, 24]);
  const { life } = read(text, game.pastimes);
  alike(life);
  // Nothing of theirs is lost, and what they had nothing of is nothing.
  expect(life.pastimes.ember!.s).toMatchObject(old.ember!.s as object);
  expect(life.pastimes.hamlet!.s).toMatchObject(old.hamlet!.s as object);
  const was = old.hamlet!.s as Hamlet;
  (life.pastimes.hamlet!.s as Hamlet).people.forEach((p, i) => { for (const [key, x] of Object.entries(p)) if (!(key in was.people[i]!)) expect(x || null, key).toBeNull(); });
  const away = game.step(game.step(life, { do: 'leave' }), { do: 'pass', to: life.now + 86_400 });
  alike(away);
  alike(read(write({ wall: 0, life: away }), game.pastimes).life);
});

test('a new village is like a saved one', () => {
  const start = game.begin(3, ['ember', 'hamlet']);
  const both = { ...start, pastimes: { ...start.pastimes, hamlet: { ...game.begin(3, ['hamlet']).pastimes.hamlet! } } };
  alike(game.step(both, { do: 'pass', to: 40_000 }));
});
