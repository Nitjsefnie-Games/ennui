import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { createGame } from '../src/core/game.ts';
import { read } from '../src/core/save.ts';
import type { Life } from '../src/core/types.ts';
import type { Ember } from '../src/pastimes/ember/rules.ts';
import type { Dead, Hamlet } from '../src/pastimes/hamlet/rules.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { LARGE, minutes, wantsOf } from '../src/pastimes/wants.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';
import { affordable, tooDear } from '../src/ui/ennui.ts';

/** What ennui could be for, as whoever touches the number is told. */

const game = createGame(pastimes);

test('how long something takes yet is said in whole minutes, and is never none', () => {
  expect([1, 60, 61, 420].map(minutes)).toEqual(['1 minute', '1 minute', '2 minutes', '7 minutes']);
});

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
  expect(affordable(life)).toEqual(affordable(put));
  expect(affordable(life)).toHaveLength(1);
  expect(affordable({ ...life, ennui: want!.n - 1 })).toEqual([]);
  // What is said is what it takes: a part of it is paid for, and the rest is less by as much.
  const watched = game.step(put, { do: 'deed', p: 'ember', key: 'watch', args: { what: 'end' } });
  expect(wants(watched).all[0]!.n).toBe(want!.n - (put.ennui - watched.ennui));
});

test('another moment by heart is only too dear while there is one to learn', () => {
  const all = createGame(pastimes, [], rooms);
  const begun = all.begin(1, ['ember']);
  const over = (best: Life['story']['best']): Life => all.step({ ...begun, no: 2, ennui: 39, story: { ...begun.story, best } }, { do: 'pass', to: 1, here: true });
  expect(tooDear(over([{ at: 0, p: 'ember', kind: 'blown', d: {}, w: 14, h: 0, card: 0 }]))).toEqual([40]);
  expect(tooDear(over([]))).toEqual([]);
});

test('a word to somebody who is alive says when it will be due, and is nothing that could be had yet', () => {
  const life: Life = { ...read(readFileSync(new URL('./saves/v12-purse.json', import.meta.url), 'utf8'), createGame(pastimes, twists, rooms).pastimes).life, ennui: 500 };
  const s = structuredClone(life.pastimes.hamlet!.s) as Hamlet;
  const who = s.people.find((p) => p.trait !== 'goat')!;
  Object.assign(who, { till: s.day + 3 });
  s.word = { who: who.id, given: true, till: 0 };
  const word = (x: Hamlet) => wantsOf('hamlet', x).all.find((w) => w.key === 'word')!;
  expect(word(s)).toMatchObject({ say: `your word to ${who.name}`, at: `p${who.id}`, due: expect.stringContaining('alive') });
  expect(word(s).due).toContain('3 days');
  const of = (x: Hamlet): Life => ({ ...life, pastimes: { ...life.pastimes, hamlet: { ...life.pastimes.hamlet!, s: x } } });
  expect(affordable(of(s))).not.toContain('hamlet word');
  const dead = { ...s, people: s.people.filter((p) => p !== who), dead: [{ id: who.id, name: who.name, days: 20 } as Dead, ...s.dead], word: { ...s.word, till: s.day + 9 } };
  expect(word(dead).due).toContain('9 days');
  expect(affordable(of(dead))).toContain('hamlet word');
});
