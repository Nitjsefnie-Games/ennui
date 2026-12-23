import { readdirSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { createGame, type Game } from '../src/core/game.ts';
import { read } from '../src/core/save.ts';
import type { Input, Life } from '../src/core/types.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';

/** A life shares with the one before it whatever has not changed. Here nobody can change what has been handed to them: whoever tries to throws. */

/** What is frozen already is so to the bottom. */
function frozen<T>(x: T): T {
  if (typeof x !== 'object' || x === null || Object.isFrozen(x)) return x;
  Object.freeze(x);
  for (const v of Object.values(x)) frozen(v);
  return x;
}
const plain = createGame(pastimes, twists, rooms);
const game: Game = { ...plain, step: (life, ...rest) => frozen(plain.step(frozen(life), ...rest)), along: (life, ...rest) => plain.along(frozen(life), ...rest) };
const saved = (name: string) => read(readFileSync(new URL(`./saves/${name}`, import.meta.url), 'utf8'), game.pastimes).life;

/** Everything that is on offer is done once and becomes a habit, with somebody there. Then comes a day with nobody there, which is looked back on. */
function lived(life: Life): Life {
  const tried = new Set<string>();
  const send = (input: Input) => (life = game.step(life, input));
  send({ do: 'return' });
  send({ do: 'lookBack', unanswered: { 'mind.x': 1 } });
  for (const to = life.now + 600; life.now < to;) {
    send({ do: 'pass', to: life.now + 5, here: true, at: life.deal[(life.now >> 6) % life.deal.length]!, still: life.now % 200 });
    const offer = game.offers(life).find((x) => !tried.has(`${x.p}.${x.key}`));
    if (!offer) continue;
    tried.add(`${offer.p}.${offer.key}`);
    send({ do: 'deed', ...offer });
    life = { ...life, ennui: 900, wonder: 2000 };
    send({ do: 'form', p: offer.p, key: offer.key });
  }
  const [first, last] = [life.habits[0], life.habits.at(-1)];
  if (first && last) for (const input of [
    { do: 'rest', id: first.id, on: false }, { do: 'rest', id: first.id, on: true }, { do: 'turn', id: last.id, before: first.id }, { do: 'write', habit: last }, { do: 'nature', id: first.id, on: true }, { do: 'forget', id: last.id },
  ] satisfies Input[]) send(input);
  send({ do: 'leave' });
  const evening = life;
  send({ do: 'pass', to: life.now + 86_400 });
  for (const night of game.along(evening, [evening.now + 3600, life.now], undefined, [{ after: 60, input: { do: 'pass', to: evening.now + 120, here: true } }])) expect(night.now).toBeLessThanOrEqual(life.now);
  expect(tried.size).toBeGreaterThan(3);
  send({ do: 'return' });
  // One that is over ends as well, and the next one keeps what it can of it.
  const next = game.step(life, { do: 'end', keep: game.keepable(life).slice(0, 2) });
  if (next !== life) game.step(next, { do: 'pass', to: 600, here: true });
  return life;
}

test.each(readdirSync(new URL('./saves/', import.meta.url)))('no life that goes on from %s changes the one before it', (name) => {
  lived(saved(name));
});

test.each([['foretold', 'nudge'], ['echo', 'nudge'], ['children', 'foretold'], ['turns', 'thanks']])('nor does one under %s and %s', (...rules) => {
  const old = saved('v4-finished.json');
  const kept = game.keepable(old).filter((k) => k.kind === 'habit').slice(0, 3);
  let life = old;
  for (let seed = old.seed; !rules.every((r) => life.twists.includes(r)); seed++) life = game.step({ ...old, seed }, { do: 'end', keep: kept });
  lived(lived(life));
});
