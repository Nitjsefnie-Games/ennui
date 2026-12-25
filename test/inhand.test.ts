import { readdirSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { createGame } from '../src/core/game.ts';
import { read } from '../src/core/save.ts';
import { pastimes } from '../src/pastimes/index.ts';
import type { Hamlet } from '../src/pastimes/hamlet/rules.ts';
import { signOf } from '../src/pastimes/hamlet/signs.ts';
import { portrait } from '../src/pastimes/hamlet/view.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';

/** What is said of whoever is in hand comes from many places, and says each thing once. */

const game = createGame(pastimes, twists, rooms);
const saves = new URL('./saves/', import.meta.url);
/** What is said, by its parts, without what it stands between: “…, and nobody else knows it” says the same as a sentence of its own. */
const parts = (text: string): string[] => text.toLowerCase().split(/(?<=[.!?]”?) |, and (?=nobody|should|has)|, (?=and does not)/).map((x) => x.replace(/[.,!?”]+$/, ''));

test.each(readdirSync(saves))('nobody is told a thing twice of whoever is in hand (%s)', (name) => {
  let { life } = read(readFileSync(new URL(name, saves), 'utf8'), game.pastimes);
  const twice = new Set<string>();
  if (!life.pastimes.hamlet) return;
  for (let i = 0; i < 6; i++) {
    const s = life.pastimes.hamlet!.s as Hamlet;
    for (const p of s.people) for (const news of ['', 'last', 'ending', 'wish', 'quarrel']) {
      const [first, more] = portrait(s, p, true, signOf(s, p, news));
      const text = `${first} ${more.map((x) => x.says).join(' ')}`;
      const all = parts(text);
      for (const x of all) if (all.indexOf(x) !== all.lastIndexOf(x)) twice.add(`${x}: ${text}`);
    }
    life = game.step(life, { do: 'pass', to: life.now + 45, here: true, at: 'hamlet' });
  }
  expect([...twice]).toEqual([]);
});

test('whoever has not long left has that said of them, also where they know so much that what goes with them has been said already', () => {
  const { life } = read(readFileSync(new URL('v21-asked-for-and-tried.json', saves), 'utf8'), game.pastimes);
  const s = life.pastimes.hamlet!.s as Hamlet;
  const [, more] = portrait(s, s.people.find((p) => p.name === 'Edda')!, true, undefined);
  const text = more.map((x) => x.says).join(' ');
  expect(text).toMatch(/Knows \w+ things\. Nobody else knows .* Has not long left\. /);
});
