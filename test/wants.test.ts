import { expect, test } from 'vitest';
import { createGame } from '../src/core/game.ts';
import type { Life } from '../src/core/types.ts';
import type { Ember } from '../src/pastimes/ember/rules.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { LARGE, wantsOf } from '../src/pastimes/wants.ts';
import { affordable, tooDear } from '../src/ui/ennui.ts';

/** What ennui could be for, as whoever touches the number is told. */

const game = createGame(pastimes);

test('in every pastime something large is still to come when it opens, and nothing is said of it yet', () => {
  for (const { id } of pastimes) {
    const life = game.begin(1, id === 'understudy' ? ['ember', id] : [id]);
    const s = life.pastimes[id]?.s ?? game.pastimes.get(id)!.begin(game.look(life, 'ember'));
    expect(wantsOf(id, s), id).toEqual({ all: [], soon: true });
  }
});

test('something large is there with what it takes before anybody is told what it is, by whoever has said that they want it', () => {
  const begun = game.begin(1, ['ember']);
  const life: Life = structuredClone({ ...begun, ennui: 100 });
  (life.pastimes.ember!.s as Ember).end.open = 1;
  const wants = (l: Life) => wantsOf('ember', l.pastimes.ember!.s);
  const [want] = wants(life).all;
  expect(wants(life).soon).toBe(false);
  expect(want).not.toHaveProperty('say');
  expect(want!.n).toBeGreaterThanOrEqual(LARGE[0]);
  expect(want!.n).toBeLessThanOrEqual(LARGE[1]);
  const put = game.step(life, { do: 'deed', p: 'ember', key: 'scratch', args: { what: 'end' } });
  expect(wants(put).all).toEqual([{ key: want!.key, n: want!.n, say: expect.any(String) }]);
  // It is no news that it could be had once somebody has looked, whatever it is called since.
  expect(affordable(life, game.pastimes)).toEqual(affordable(put, game.pastimes));
  expect(affordable(life, game.pastimes)).toHaveLength(1);
  expect(affordable({ ...life, ennui: want!.n - 1 }, game.pastimes)).toEqual([]);
  // What is said is what it takes: a part of it is paid for, and the rest is less by as much.
  const watched = game.step(put, { do: 'deed', p: 'ember', key: 'watch', args: { what: 'end' } });
  expect(wants(watched).all[0]!.n).toBe(want!.n - (put.ennui - watched.ennui));
});

test('another go by heart is only too dear while there is something to go through', () => {
  const begun = game.begin(1, ['ember']);
  const over: Life = { ...begun, no: 2, now: 10, ennui: 49, story: { ...begun.story, best: [{ at: 5, p: 'ember', kind: 'end', d: {}, w: 14, h: 0, card: 0 }] } };
  expect(tooDear(over, game.pastimes)).toEqual([50]);
  expect(tooDear({ ...over, learnt: { ember: { n: 1, at: 5 } } }, game.pastimes)).toEqual([]);
});
