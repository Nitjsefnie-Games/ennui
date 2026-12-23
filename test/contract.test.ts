import { readdirSync, readFileSync } from 'node:fs';
import { expect, test, describe, vi } from 'vitest';
import { createGame } from '../src/core/game.ts';
import { read } from '../src/core/save.ts';
import type { Ctx, Input, Life } from '../src/core/types.ts';
import { mix } from '../src/core/rand.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';

/** What every pastime owes the rest of the game. A new pastime is covered by being in the registry. */

const DAY = 86_400;
const game = createGame(pastimes, twists);

// The figures of one page are drawn once, as it is loaded.
vi.stubGlobal('Path2D', class {});
const { views } = await import('../src/pastimes/views.ts');
/** Pastimes whose name does not say yet what is still open there. This list only gets shorter. */
const SILENT = ['hamlet', 'bazaar', 'tide', 'skirmish', 'statute', 'cipher'];
/** One sentence and nothing else, where what somebody has said may be quoted. */
const SENTENCE = /^\p{Lu}[^.?!]*[.?]$/u;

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

  test('whatever a habit could not do just then has a reason, in words', () => {
    let { life } = fidget(7, 60);
    for (let i = 0; i < 8; i++) {
      const s = life.pastimes[spec.id]!.s;
      for (const { subject } of [{ subject: '' }, ...life.heard]) {
        const ctx = Object.create(game.look(life, spec.id), { habit: { value: 1 }, subject: { value: subject } }) as Ctx;
        for (const [key, deed] of Object.entries(spec.deeds)) {
          if (deed.handOnly) continue;
          const ways = (deed.slots ?? []).reduce<Record<string, string>[]>((all, slot) => all.flatMap((args) => slot.options(s, true).map((o) => ({ ...args, [slot.name]: o.value }))), [{}]);
          for (const args of ways) if (!deed.can(s, args, ctx)) {
            const why = deed.because!(s, args, ctx);
            expect(why, `${key} ${JSON.stringify(args)}`).toMatch(/^.{8,}[^.]$/);
            expect(why, `${key} ${JSON.stringify(args)}`).not.toMatch(/undefined|@/);
          }
        }
      }
      life = game.step(life, { do: 'pass', to: life.now + 600 });
    }
  });

  test('whoever asks what is still open hears one sentence, finished or not, and nothing changes by it', () => {
    const left = views[spec.id]!.left;
    expect(left === undefined).toBe(SILENT.includes(spec.id));
    if (!left) return;
    const ask = (life: Life) => {
      const before = JSON.stringify(life);
      const said = left(life);
      expect(said).toMatch(SENTENCE);
      expect(said).not.toMatch(/undefined|null|NaN|@/);
      expect(left(life)).toBe(said);
      expect(JSON.stringify(life)).toBe(before);
      return said;
    };
    for (const seed of [8, 9]) for (let steps = 0; steps <= 600; steps += 60) {
      const { life } = fidget(seed, steps);
      const place = life.pastimes[spec.id]!;
      const [open, done] = [false, true].map((folded) => ask({ ...life, pastimes: { [spec.id]: { ...place, folded } } }));
      expect(done).not.toBe(open);
    }
  });

  test('what a habit does something to is named, with what is done to it, and asking changes nothing', () => {
    let { life } = fidget(8, 120);
    for (let i = 0; i < 6; i++) {
      const s = life.pastimes[spec.id]!.s;
      const before = JSON.stringify(s);
      for (const subject of ['', ...life.heard.map((x) => x.subject)]) {
        const ctx = Object.create(game.look(life, spec.id), { habit: { value: 1 }, subject: { value: subject } }) as Ctx;
        for (const [key, deed] of Object.entries(spec.deeds)) {
          if (deed.handOnly || !deed.touches) continue;
          const ways = (deed.slots ?? []).reduce<Record<string, string>[]>((all, slot) => all.flatMap((args) => slot.options(s, true).map((o) => ({ ...args, [slot.name]: o.value }))), [{}]);
          for (const args of ways) for (const { what, say } of deed.touches(s, args, ctx)) {
            expect(what, `${key} ${JSON.stringify(args)}`).toMatch(/^[^@]+$/);
            expect(say, `${key} ${JSON.stringify(args)}`).toMatch(/^[a-z].*[^.]$/);
            expect(say, `${key} ${JSON.stringify(args)}`).not.toMatch(/undefined|@/);
          }
        }
      }
      expect(JSON.stringify(s)).toBe(before);
      life = game.step(life, { do: 'pass', to: life.now + 600 });
    }
  });

  test('what a new habit begins with can be chosen', () => {
    const { s } = game.begin(1).pastimes[spec.id]!;
    for (const deed of Object.values(spec.deeds)) for (const signal of [undefined, ...Object.keys(spec.signals)])
      for (const [slot, value] of Object.entries(deed.starts?.(signal) ?? {}))
        expect(deed.slots!.find((x) => x.name === slot)!.options(s, true).map((o) => o.value), `${signal} ${slot}`).toContain(value);
  });
});

test('a habit that was called about nobody is told so, and not that somebody has gone', () => {
  const life = game.begin(4, pastimes.map((p) => p.id));
  const why = (p: string, key: string, args: Record<string, string>, subject = '') => {
    const spec = game.pastimes.get(p)!;
    const ctx = Object.create(game.look(life, p), { habit: { value: 1 }, subject: { value: subject }, folded: { value: false } }) as Ctx;
    return spec.deeds[key]!.because!(life.pastimes[p]?.s ?? spec.begin(ctx), args, ctx);
  };
  expect(why('hamlet', 'put', { who: '@it', to: '@wish' })).toBe('it was not about anybody there');
  expect(why('hamlet', 'put', { who: '@it', to: '@wish' }, 'p999')).toBe('they were not there any more');
  expect(why('bazaar', 'wave', { who: '@it' })).toBe('it was not about anybody at the table');
  expect(why('statute', 'forbid', { what: '@it', over: 'room' })).toBe('it was not about anything that anybody had done');
});

test('every deed that a habit can do says what was in the way of it', () => {
  for (const { id, deeds } of [...pastimes, ...twists, ...rooms])
    for (const [key, deed] of Object.entries(deeds)) if (!deed.handOnly) expect(deed.because, `${id}.${key}`).toBeDefined();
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
  for (const id of life.deal) if (life.pastimes[id] && views[id]!.left) expect(views[id]!.left!(life), id).toMatch(SENTENCE);
  const back = game.step(game.step(life, { do: 'return' }), { do: 'pass', to: life.now + DAY });
  expect(back.now).toBe(life.now + DAY);
  if (life.no === 1) expect(back.deal).toEqual(pastimes.filter((p) => !p.later).map((p) => p.id));
  expect(back.habits.map((h) => h.id)).toEqual(life.habits.map((h) => h.id));
});
