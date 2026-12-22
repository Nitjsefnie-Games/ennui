import { expect, test } from 'vitest';
import { createGame } from '../src/core/game.ts';
import type { Life, Pastime } from '../src/core/types.ts';
import { GOODS, KINDS, ORDERS, STORY, type Kind, type Want } from '../src/pastimes/bazaar/goods.ts';
import { bazaar, type Bazaar } from '../src/pastimes/bazaar/rules.ts';
import { tales } from '../src/pastimes/bazaar/tales.ts';

const game = createGame([bazaar] as unknown as Pastime[]);
const at = (life: Life) => life.pastimes.bazaar!.s as Bazaar;
const pass = (life: Life, seconds: number) => game.step(life, { do: 'pass', to: life.now + seconds });
/** A table a while into the life, with these things on it and nobody at it. */
function table(kinds: Kind[], change: (s: Bazaar) => void = () => {}): Life {
  const life = structuredClone(pass(game.begin(1), 40));
  const s = at(life);
  s.table = [0, 1, 2, 3, 4].map((i) => (kinds[i] ? { kind: kinds[i], since: s.n } : null));
  s.swaps = 10;
  s.guests = [];
  change(s);
  return life;
}
const stands = (has: Kind, want: Want, id = 90) => (s: Bazaar) => {
  s.guests.push({ id, name: 'Oda', road: 'village', has, more: '', want, till: s.n + 90, because: '' });
};
const lies = (life: Life) => at(life).table.flatMap((t) => (t ? [t.kind] : []));

test('what is given away comes back as what became of it', () => {
  const life = table(['egg'], stands('hen', 'food'));
  expect(game.step(life, { do: 'deed', p: 'bazaar', key: 'swap', args: { give: 'egg', who: 'g99' } })).toBe(life);
  let after = game.step(life, { do: 'deed', p: 'bazaar', key: 'swap', args: { give: 'egg', who: 'g90' } });
  expect(lies(after)).toEqual(['hen']);
  for (let i = 0; i < 12 && !at(after).guests.some((g) => g.because === 'egg'); i++) after = pass(after, 4);
  expect(at(after).guests.find((g) => g.because === 'egg')).toMatchObject({ name: 'Oda', has: 'cake', want: 'bright' });
});

test('nobody takes what they did not come for', () => {
  const life = table(['egg'], stands('hen', 'loud'));
  expect(game.step(life, { do: 'deed', p: 'bazaar', key: 'swap', args: { give: 'egg', who: 'g90' } })).toBe(life);
});

test('whoever sits down takes everything at once, and one thing does not count twice', () => {
  const sits = (s: Bazaar) => s.sitters.push({ id: 80, key: 'home', name: 'Bram', wants: ['blanket', 'holds'], till: 0, ready: false });
  const hand = { do: 'deed', p: 'bazaar', key: 'hand', args: { who: 's80' } } as const;
  const short = table(['blanket', 'egg'], sits);
  expect(game.step(short, hand)).toBe(short);
  const after = game.step(table(['egg', 'jar', 'blanket'], sits), hand);
  expect(lies(after)).toEqual(['egg']);
  expect(game.offers(after).some((o) => o.key === 'stow')).toBe(true);
});

test('a goose eats the bread beside it, and none that is under the table', () => {
  expect(lies(pass(table(['goose', 'bread']), 20))).not.toContain('bread');
  const hidden = pass(table(['goose'], (s) => { s.past.home = 0; s.under = { kind: 'bread', since: s.n }; }), 20);
  expect(at(hidden).under?.kind).toBe('bread');
});

test('a table that nobody wants anything from still ends up with a button', () => {
  const life = pass(table(['mud', 'mud', 'egg', 'mud', 'mud'], (s) => { s.dud = 'egg'; }), 40);
  expect(lies(life)).toContain('button');
});

test('what somebody sits waiting for is not spare', () => {
  const life = table(['ring'], (s) => {
    s.sitters.push({ id: 80, key: 'cow', name: 'Bram', wants: ['ring'], till: 0, ready: true });
    s.past['home-sits'] = 0;
    stands('egg', 'bright')(s);
  });
  const swap = (give: string) => game.step(life, { do: 'deed', p: 'bazaar', key: 'swap', args: { give, who: '@any' } });
  expect(swap('@spare')).toBe(life);
  expect(lies(swap('ring'))).toEqual(['egg']);
});

test('everything that can happen to a thing or a visitor has words', () => {
  for (const kind of KINDS) if (GOODS[kind].then) expect(tales, kind).toHaveProperty(`came-${kind}`);
  for (const key of [...Object.keys(STORY), ...Object.keys(ORDERS)]) for (const when of ['sits', 'gets']) expect(tales).toHaveProperty(`${when}-${key}`);
  for (const key of Object.keys(ORDERS)) expect(tales).toHaveProperty(`after-${key}`);
  for (const key of Object.keys(STORY)) expect(tales).toHaveProperty(`hint-${key}`);
});
