import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { createGame } from '../src/core/game.ts';
import { read } from '../src/core/save.ts';
import type { Life } from '../src/core/types.ts';
import { hamlet, type Hamlet } from '../src/pastimes/hamlet/rules.ts';
import { pastimes } from '../src/pastimes/index.ts';

const game = createGame([hamlet as unknown as (typeof pastimes)[number]]);
const village = (life: Life) => life.pastimes.hamlet!.s as Hamlet;
const pass = (life: Life, seconds: number) => game.step(life, { do: 'pass', to: life.now + seconds });
const news = (life: Life) => Object.keys(life.firsts).filter((k) => /^(rule|place):/.test(k)).length;

/** A hand that puts everyone where they wish to be, once a day. */
function tended(life: Life, days: number): Life {
  for (let i = 0; i < days; i++) {
    life = pass(life, 20);
    for (const p of village(life).people) life = game.step(life, { do: 'deed', p: 'hamlet', key: 'put', args: { who: `p${p.id}`, to: p.wish } });
  }
  return life;
}

test('nothing new is shown to nobody: it waits, whoever has it lives until it is seen, and only one thing waits', () => {
  const left = tended(game.begin(4), 12);
  const back = pass(left, 40_000);
  const s = village(back);
  expect(s.waits).not.toBe('');
  expect(news(back)).toBeLessThanOrEqual(news(left) + 1);
  expect(village(pass(back, 40_000)).story).toBe(s.story);
  if (s.holder) expect(s.people.some((p) => p.id === s.holder)).toBe(true);
  const seen = game.step(back, { do: 'deed', p: 'hamlet', key: 'see' });
  expect(village(seen).waits).toBe('');
  expect(Object.keys(seen.firsts).length).toBeGreaterThan(Object.keys(back.firsts).length);
});

test('two crafts standing in one place become a custom', () => {
  const life = tended(game.begin(4), 45);
  const s = village(life);
  const [a, b] = s.people.filter((p) => p.trait !== 'goat' && s.day - p.born >= 4);
  s.customs = [];
  s.waits = '';
  s.story = 50;
  s.lastFind = 0;
  for (const p of s.people) p.knows = 0;
  // Two who get on, so that no fight comes between them.
  [a!.love, b!.love, a!.hate, b!.hate] = [b!.id, a!.id, 0, 0];
  Object.assign(a!, { knows: 1, at: 'watch', till: s.day + 20, sulks: false, hurt: 0, ill: 0 });
  Object.assign(b!, { knows: 2, at: 'field', till: s.day + 20, sulks: false, hurt: 0, ill: 0 });
  expect(village(pass(life, 100)).customs).toEqual([]);
  b!.at = 'watch';
  expect(village(pass(life, 100)).customs).toEqual(['lantern']);
});

test('a village from before this version goes on from its own day', () => {
  const { life } = read(readFileSync(new URL('./saves/v2-pastime-2.json', import.meta.url), 'utf8'), createGame(pastimes).pastimes);
  expect(village(life).story).toBe(village(life).day);
  expect(village(life).people.length).toBe(10);
});
