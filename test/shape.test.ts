import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { createGame } from '../src/core/game.ts';
import { read, write } from '../src/core/save.ts';
import type { Life } from '../src/core/types.ts';
import { candle } from '../src/pastimes/ember/rules.ts';
import { newcomer, village, type Hamlet } from '../src/pastimes/hamlet/rules.ts';
import { takesBack } from '../src/pastimes/hamlet/undo.ts';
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
  const [was, s] = [old.hamlet!.s, life.pastimes.hamlet!.s] as [Hamlet, Hamlet];
  const pairs: [object, object, object][] = [[old.ember!.s as object, life.pastimes.ember!.s as object, candle()], [was, s, village()], ...s.people.map((p, i): [object, object, object] => [was.people[i]!, p, newcomer()])];
  for (const [before, now, blank] of pairs) for (const [key, x] of Object.entries(now)) if (!(key in before)) expect(key === 'went' && x === 'before' ? null : x, key).toEqual(blank[key as keyof typeof blank]);
  const away = game.step(game.step(life, { do: 'leave' }), { do: 'pass', to: life.now + 86_400 });
  alike(away);
  alike(read(write({ wall: 0, life: away }), game.pastimes).life);
});

test('what a hand has done before that can be taken back still, with all that was not written down then', () => {
  const { life } = read(readFileSync(new URL('./saves/v24-pastime-2.json', import.meta.url), 'utf8'), game.pastimes);
  const s = life.pastimes.hamlet!.s as Hamlet;
  const p = s.people.find((x) => x.trait !== 'goat' && x.at !== 'edge')!;
  const { at, since, moved } = p;
  // A note of then has nothing in it of what they had nothing of.
  s.undo = { who: p.id, day: s.day, to: 'field', was: { at, since, moved } };
  Object.assign(p, { at: 'field', since: s.day, by: 0, beside: 1, stone: 'candles' });
  takesBack(s);
  expect(p).toMatchObject({ at, since, moved, beside: null, stone: null, fresh: false });
  expect(Object.keys(p)).toEqual(body);
});

test('a new village is like a saved one', () => {
  const start = game.begin(3, ['ember', 'hamlet']);
  const both = { ...start, pastimes: { ...start.pastimes, hamlet: { ...game.begin(3, ['hamlet']).pastimes.hamlet! } } };
  alike(game.step(both, { do: 'pass', to: 40_000 }));
});
