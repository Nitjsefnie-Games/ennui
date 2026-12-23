import { readdirSync, readFileSync } from 'node:fs';
import { expect, test, describe } from 'vitest';
import { createGame } from '../src/core/game.ts';
import { read } from '../src/core/save.ts';
import type { Input, Life } from '../src/core/types.ts';
import { mix } from '../src/core/rand.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';

/** What every pastime owes the rest of the game. A new pastime is covered by being in the registry. */

const DAY = 86_400;

/** Whole numbers, strings, booleans and plain containers only: anything else is lost or rounded by a save. */
function plain(value: unknown, path = 's'): string[] {
  if (typeof value === 'number') return Number.isSafeInteger(value) ? [] : [`${path} = ${value}`];
  if (typeof value === 'string' || typeof value === 'boolean' || value === null) return [];
  if (typeof value !== 'object' || ![Object.prototype, Array.prototype].includes(Object.getPrototypeOf(value)))
    return [`${path} is not plain`];
  return Object.entries(value).flatMap(([k, v]) => plain(v, `${path}.${k}`));
}

describe.each(pastimes.map((p) => [`pastime ${p.no}`, p] as const))('%s', (_, spec) => {
  // One that only later lives are dealt is tested like any other.
  const game = createGame([{ ...spec, later: false }]);

  /** A hand that does something it can do, chosen by lot, every few seconds. */
  function fidget(seed: number, steps: number): { life: Life; inputs: Input[] } {
    let life = game.begin(seed);
    const inputs: Input[] = [];
    const send = (input: Input) => {
      inputs.push(input);
      life = game.step(life, input);
    };
    for (let i = 0; i < steps; i++) {
      send({ do: 'pass', to: life.now + 1 + (mix(seed, i) % 9) });
      const offers = game.offers(life);
      const pick = offers[mix(seed, i, 1) % Math.max(1, offers.length)];
      if (pick) send({ do: 'deed', ...pick });
    }
    return { life, inputs };
  }

  test('its state survives being written down', () => {
    expect(plain(fidget(1, 300).life.pastimes[spec.id]!.s)).toEqual([]);
  });

  test('watching and being away come to the same', () => {
    const { life } = fidget(2, 120);
    const to = life.now + 2500;
    let watched = life;
    while (watched.now < to) watched = game.step(watched, { do: 'pass', to: Math.min(to, watched.now + 1 + (watched.now % 11)) });
    expect(game.step(life, { do: 'pass', to })).toEqual(watched);
  });

  test('the same life lived twice is the same life', () => {
    const { life, inputs } = fidget(3, 200);
    expect(inputs.reduce((l, input) => game.step(l, input), game.begin(3))).toEqual(life);
  });

  test('how it fares is a whole number from 0 to 1000, and has words', () => {
    if (!spec.fares) return;
    for (const seed of [5, 6]) {
      let { life } = fidget(seed, 200);
      for (let i = 0; i < 40; i++) {
        life = game.step(life, { do: 'pass', to: life.now + 900 });
        const well = spec.fares.read(life.pastimes[spec.id]!.s);
        expect(Number.isInteger(well) && well >= 0 && well <= 1000, String(well)).toBe(true);
        expect(spec.fares.say(well)).toBeTruthy();
        expect(spec.fares.by).toMatch(/^[a-z].*[a-z]$/);
      }
    }
  });

  test('everything that happens has words', () => {
    const { life } = fidget(4, 600);
    const later = game.step(life, { do: 'pass', to: life.now + DAY });
    for (const key of Object.keys(later.firsts)) {
      const [kind, name] = key.split(/:(?:\w+\.)?/) as [string, string];
      if (kind === 'tale') expect(spec.tales, key).toHaveProperty(name);
      if (kind === 'signal') expect(spec.signals, key).toHaveProperty(name);
      if (kind === 'sense') expect(spec.senses, key).toHaveProperty(name);
    }
    // The Chronicle counts what it does not tell, and has nobody to name while it counts.
    for (const [kind, tale] of Object.entries(spec.tales))
      if (tale.say[0]!.length > 0 && (later.story.counts[`${spec.id}.${kind}`] ?? 0) > 20) expect(tale.many, kind).toBeTruthy();
    for (const deed of Object.values(spec.deeds)) if (deed.answers) expect(spec.signals).toHaveProperty(deed.answers);
  });

  test('what a new habit begins with can be chosen', () => {
    const { s } = game.begin(1).pastimes[spec.id]!;
    for (const deed of Object.values(spec.deeds)) for (const signal of [undefined, ...Object.keys(spec.signals)])
      for (const [slot, value] of Object.entries(deed.starts?.(signal) ?? {}))
        expect(deed.slots!.find((x) => x.name === slot)!.options(s, true).map((o) => o.value), `${signal} ${slot}`).toContain(value);
  });
});

test('the rules read no clock and throw no dice of their own', () => {
  const files = readdirSync(new URL('../src/', import.meta.url), { recursive: true, encoding: 'utf8' })
    .filter((f) => /^core.*\.ts$|rules\.ts$/.test(f));
  expect(files.length).toBeGreaterThan(pastimes.length);
  for (const f of files)
    expect(readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8'), f).not.toMatch(/\bDate\b|Math\.random/);
});

test.each(readdirSync(new URL('./saves/', import.meta.url)))('the old save %s still plays', (name) => {
  const game = createGame(pastimes, twists, rooms);
  const { life } = read(readFileSync(new URL(`./saves/${name}`, import.meta.url), 'utf8'), game.pastimes);
  const back = game.step(game.step(life, { do: 'return' }), { do: 'pass', to: life.now + DAY });
  expect(back.now).toBe(life.now + DAY);
  if (life.no === 1) expect(back.deal).toEqual(pastimes.filter((p) => !p.later).map((p) => p.id));
  expect(back.habits.map((h) => h.id)).toEqual(life.habits.map((h) => h.id));
});
