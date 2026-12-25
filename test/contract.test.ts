import { readdirSync, readFileSync } from 'node:fs';
import { expect, test, describe, vi } from 'vitest';
import { createGame } from '../src/core/game.ts';
import { read } from '../src/core/save.ts';
import type { Ctx, Input, Life } from '../src/core/types.ts';
import { mix } from '../src/core/rand.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';
import { alone } from './players.ts';
import { wayOf } from '../src/ui/purpose.ts';

/** What every pastime owes the rest of the game. A new pastime is covered by being in the registry. */

const DAY = 86_400;
const game = createGame(pastimes, twists);

// The figures of one page are drawn once, as it is loaded.
vi.stubGlobal('Path2D', class {});
const { views } = await import('../src/pastimes/views.ts');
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

/** Deeds that can be done although they lack what they say they need: nobody would ever be told of them. */
function hidden(game: ReturnType<typeof createGame>, life: Life): string[] {
  return Object.entries(life.pastimes).flatMap(([p, { s }]) => Object.entries(game.pastimes.get(p)!.deeds).flatMap(([key, { needs, slots = [], can }]) => {
    const ctx = game.look(life, p);
    if (!needs || needs(s, ctx)) return [];
    return [0, 1].flatMap((habit) => {
      const ways = slots.reduce<Record<string, string>[]>((all, slot) => all.flatMap((args) => slot.options(s, habit === 1).map((o) => ({ ...args, [slot.name]: o.value }))), [{}]);
      return ways.some((args) => can(s, args, Object.create(ctx, { habit: { value: habit } }) as Ctx)) ? [`${p}.${key}`] : [];
    });
  }));
}

describe.each(pastimes.map((p) => [`pastime ${p.no}`, p] as const))('%s', (_, spec) => {
  // One that only later lives are dealt is tested like any other.
  const game = createGame(alone(spec));

  /** A hand that does something it can do, chosen by lot, every few seconds. */
  function fidget(seed: number, steps: number, look?: (life: Life, step: number) => void): { life: Life; inputs: Input[] } {
    let life = game.begin(seed, [spec.id]);
    const inputs: Input[] = [];
    const send = (input: Input) => {
      inputs.push(input);
      life = game.step(life, input);
    };
    for (let i = 0; i < steps; i++) {
      // What looks into lives beside this one does so only for somebody who is there, and it is dear.
      send({ do: 'pass', to: life.now + 1 + (mix(seed, i) % 9), ...(spec.asks && i % 4 === 0 && { here: true }) });
      const offers = game.offers(life);
      const pick = offers[mix(seed, i, 1) % Math.max(1, offers.length)];
      if (pick) send({ do: 'deed', ...pick });
      look?.(life, i);
    }
    return { life, inputs };
  }

  test('its state survives being written down', () => {
    expect(plain(fidget(1, 300).life.pastimes[spec.id]!.s)).toEqual([]);
  });

  test('a deed is doable when there is some way to do it', () => {
    fidget(4, 150, (life) => {
      const offered = new Map(game.offers(life).map(({ p, key }) => [`${p}.${key}`, { p, key }]));
      expect(game.doable(life)).toEqual([...offered.values()]);
    });
  });

  test('whoever waits for an answer is named in a few words, and once', () => {
    fidget(5, 250, (life) => {
      const all = spec.waits?.(life.pastimes[spec.id]!.s, game.look(life, spec.id)) ?? [];
      for (const { say, left } of all) {
        expect(say).toMatch(/^\p{Lu}[^.?!]{3,29}$/u);
        if (left !== undefined) expect(left).toMatch(/^\w+ \w+$/);
      }
      expect(new Set(all.map((x) => x.key)).size).toBe(all.length);
    });
  });

  test('what comes of a deed is told by a tale that there is', () => {
    const { life } = fidget(7, 150);
    for (const { comes, slots = [] } of Object.values(spec.deeds)) {
      if (!comes) continue;
      const ways = slots.reduce<Record<string, string>[]>((all, slot) => all.flatMap((args) => slot.options(life.pastimes[spec.id]!.s, true).map((o) => ({ ...args, [slot.name]: o.value }))), [{}]);
      expect([...new Set(ways.flatMap((args) => comes(args)))].filter((kind) => !spec.tales[kind])).toEqual([]);
    }
  });

  test('what lacks what it needs cannot be done in any way, by a hand or by a habit', () => {
    fidget(6, 250, (life) => expect(hidden(game, life)).toEqual([]));
  });

  test('whoever asks about some deeds is told of them what is said when all are asked about', () => {
    fidget(5, 60, (life) => {
      const all = game.offers(life);
      for (const key of Object.keys(spec.deeds)) expect(game.offers(life, (p, k) => p === spec.id && k === key)).toEqual(all.filter((o) => o.p === spec.id && o.key === key));
    });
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
    expect(inputs.reduce((l, input) => game.step(l, input), game.begin(3, [spec.id]))).toEqual(life);
  });

  test('how it fares is a whole number from 0 to 1000, made of parts, and has words', () => {
    if (!spec.fares) return;
    const { fares } = spec;
    for (const seed of [5, 6]) {
      let { life } = fidget(seed, 200);
      for (let i = 0; i < 40; i++) {
        life = game.step(life, { do: 'pass', to: life.now + 900 });
        const parts = fares.parts(life.pastimes[spec.id]!.s);
        const well = parts.reduce((sum, { n }) => sum + n, 0);
        expect(parts.every(({ n }) => Number.isInteger(n)) && well >= 0 && well <= 1000, JSON.stringify(parts)).toBe(true);
        // At any moment there are the same parts, each of them once, and both sides of each can be said, but for a limit.
        expect(parts.flatMap(({ key }) => key ?? []).sort()).toEqual(Object.keys(fares.words).sort());
        for (const said of [fares.by, ...Object.values(fares.words).flat()]) expect(said).toMatch(/^[a-z].*[a-z]$/);
        expect(fares.say(well)).toBeTruthy();
        // What is as it was has not become well.
        expect(fares.mended?.(life.pastimes[spec.id]!.s, life.pastimes[spec.id]!.s) ?? []).toEqual([]);
        const lacks = fares.lacks?.(life.pastimes[spec.id]!.s) ?? [];
        expect(new Set(lacks.map(({ key }) => key)).size).toBe(lacks.length);
        for (const { say, what, still, when } of lacks) {
          expect(say).toMatch(/^[A-Z].*\.$/);
          expect(what).toMatch(/^[^@]+$/);
          expect(still('nothing that anybody ever took')).toBe(false);
          if (when !== undefined) expect(Object.keys(spec.signals)).toContain(when);
          for (const { key, args, say: does, guess, done } of fares.eases?.(life.pastimes[spec.id]!.s, what, game.look(life, spec.id)) ?? []) {
            expect(game.step(life, { do: 'deed', p: spec.id, key, args }), does).not.toBe(life);
            expect(does).toMatch(/^[a-z].*[^.]$/);
            for (const said of [guess, done]) expect(said).toMatch(/^[A-Z].*\.$/);
          }
        }
      }
    }
  });

  test('what is sent elsewhere is said as a cause, and there is less of it for something that a habit can do', () => {
    const { life } = fidget(4, 400);
    for (const [key, { what, say, less }] of Object.entries(spec.sends ?? {})) {
      expect(pastimes.some((p) => p.takes?.[key]), key).toBe(true);
      expect(say).toMatch(SENTENCE);
      expect(less.length).toBeGreaterThan(0);
      for (const { key: deed, args } of less) {
        const { handOnly, slots = [], touches } = spec.deeds[deed]!;
        expect(handOnly).toBeUndefined();
        expect(Object.keys(args).sort()).toEqual(slots.map(({ name }) => name).sort());
        expect(touches!(life.pastimes[spec.id]!.s, args, Object.create(game.look(life, spec.id), { habit: { value: 1 } }) as Ctx).map((x) => x.what)).toContain(what);
      }
    }
    for (const { take, put } of Object.values(spec.fares?.moves ?? {})) for (const said of [take, put]) expect(said).toMatch(/^[a-z][^.]*$/);
  });

  test('what somebody minds there is something that it has a word for', () => {
    for (const x of spec.fares?.dear ?? []) expect('tale' in x ? spec.tales[x.tale]?.many : spec.fares!.words[x.part]).toBeTruthy();
  });

  test('a part that is counted is one of those it fares by, and so is one that shows how it went with a signal', () => {
    const { words = {}, counted = {} } = spec.fares ?? {};
    for (const [key, { each, many }] of Object.entries(counted)) {
      expect(Object.keys(words)).toContain(key);
      expect(each).toBeGreaterThan(0);
      expect(many).toMatch(/^[a-z].*[a-z]$/);
    }
    for (const [name, { part, shows }] of Object.entries(spec.signals)) if (part !== undefined) {
      expect(Object.keys(counted), name).toContain(part);
      expect(shows, name).toBeUndefined();
    }
  });

  test('what shows how it went with a signal is something that is told there, and is counted by a name', () => {
    for (const [key, { shows }] of Object.entries(spec.signals)) if (shows) {
      expect(shows.filter((x) => !spec.tales[x]), `${key} shows tales that are not there`).toEqual([]);
      expect(spec.tales[shows[0]!]?.many, key).toBeTruthy();
      // They are counted together, so there had better be more of all of them, or less of all.
      const ways = new Set(shows.map((x) => wayOf(game, spec.id, x)));
      expect(ways.size, key).toBe(1);
      expect(ways.has(0), `nobody has said whether more or fewer of ${shows.join(', ')} is better`).toBe(false);
    }
  });

  test('somebody there says so when a habit has done the same too often', () => {
    // Next door that is what a deed says when it finds nothing any more.
    if (spec.id !== 'understudy') expect(Object.values(spec.tales).some(({ stale }) => stale)).toBe(true);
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

  test('a press that comes to nothing is answered in more ways than one', () => {
    const { nothing = [] } = views[spec.id]!;
    expect(new Set(nothing).size).toBeGreaterThan(1);
    for (const say of nothing) expect(say).toMatch(/^\p{Lu}.*\.$/u);
  });

  test('whoever asks what is still open hears one sentence, finished or not, and nothing changes by it', () => {
    const { left: says, over } = views[spec.id]!;
    const left = says!;
    let rests = false;
    const ask = (life: Life) => {
      const before = JSON.stringify(life);
      const said = left(life);
      expect(said).toMatch(SENTENCE);
      expect(said).not.toMatch(/undefined|null|NaN|@/);
      expect(left(life)).toBe(said);
      expect(JSON.stringify(life)).toBe(before);
      return said;
    };
    for (const seed of [8, 9]) fidget(seed, 600, (life, step) => {
      if (step % 60 > 0) return;
      const place = life.pastimes[spec.id]!;
      const [open, done] = [false, true].map((folded) => ask({ ...life, pastimes: { [spec.id]: { ...place, folded } } }));
      expect(done).not.toBe(open);
      // The page says for all places at once that nothing waits there, and knows it by these words.
      expect(open).not.toBe(over);
      rests ||= done === over;
    });
    expect(rests).toBe(true);
  });

  test('whoever comes back to where they spent the evening hears in a few words how it stands there, and nothing changes by it', () => {
    const { now } = views[spec.id]!;
    if (!now) return;
    for (const seed of [8, 9]) fidget(seed, 600, (life, step) => {
      if (step % 30 > 0) return;
      const before = JSON.stringify(life);
      expect(now(life)).toMatch(/^\p{Lu}.{8,118}\.$/u);
      expect(now(life)).not.toMatch(/undefined|null|NaN|@/);
      expect(JSON.stringify(life)).toBe(before);
    });
  });

  test('what a morning can begin with is said in a sentence or not at all, and nothing changes by asking', () => {
    const { became } = views[spec.id]!;
    const lasting = Object.values(spec.tales).flatMap((tale) => (tale.stays ? [tale] : []));
    for (const seed of [8, 9]) {
      let left: Life | undefined;
      fidget(seed, 600, (life, step) => {
        if (step % 60 > 0) return;
        const before = JSON.stringify(life);
        for (const tale of lasting) expect(typeof tale.stays!(life.pastimes[spec.id]!.s)).toBe('boolean');
        const all = [(left && became?.(left, life, 0)) ?? []].flat();
        for (const x of all) expect(x).toMatch(/^\p{Lu}.{8,178}\.$/u);
        const said = all.join(' ');
        expect(said.length).toBeLessThanOrEqual(180);
        expect(said).not.toMatch(/undefined|null|NaN|@/);
        expect(JSON.stringify(life)).toBe(before);
        left = life;
      });
    }
  });

  test('where something can still be done about what was told is a name on its page or nothing, and nothing changes by asking', () => {
    fidget(10, 600, (life, step) => {
      if (step % 30 > 0) return;
      const before = JSON.stringify(life);
      for (const t of life.lately) {
        const at = t.p === spec.id ? spec.tales[t.kind]?.help?.(life.pastimes[spec.id]!.s, t.d) : undefined;
        if (at !== undefined) expect(at, t.kind).toMatch(/^[\w-]*$/);
      }
      expect(JSON.stringify(life)).toBe(before);
    });
  });

  test('what a hand has arranged can be put back as it was, is said in words, and is short', () => {
    const { stands } = spec;
    if (!stands) return;
    for (const key of stands.by) expect(spec.deeds).toHaveProperty(key);
    let arranged = 0;
    // In two of them there is little to arrange in the first minutes.
    const old = ['bazaar', 'skirmish'].includes(spec.id) ? [oldLife(spec.id).life] : [];
    for (const begun of [undefined, undefined, ...old]) {
      let life = begun ? { ...begun, deal: [spec.id], pastimes: { [spec.id]: begun.pastimes[spec.id]! }, habits: [], past: [], watched: {} } : game.begin(20 + arranged, [spec.id]);
      for (let i = 0; i < 300; i++) {
        life = game.step(life, { do: 'pass', to: life.now + 1 + (mix(3, i) % 9), here: true });
        const offers = game.offers(life);
        const pick = offers[mix(3, i, 1) % Math.max(1, offers.length)];
        if (!pick) continue;
        const [before, next] = [life, game.step(life, { do: 'deed', ...pick })];
        life = next;
        const [was, is] = [before, next].map((x) => stands.read(x.pastimes[spec.id]!.s)) as [Record<string, string> | undefined, Record<string, string> | undefined];
        if (!was || !is || !stands.by.includes(pick.key)) continue;
        const changed = Object.fromEntries([...new Set([...Object.keys(was), ...Object.keys(is)])].filter((key) => was[key] !== is[key]).map((key) => [key, was[key] ?? '']));
        if (Object.keys(changed).length === 0) continue;
        arranged += 1;
        const s = structuredClone(next.pastimes[spec.id]!.s);
        expect(stands.say(s, changed), JSON.stringify(pick)).toMatch(/^[a-z].{4,}[^.]$/);
        expect(stands.say(s, changed)).not.toMatch(/undefined|@/);
        expect(JSON.stringify(s)).toBe(JSON.stringify(next.pastimes[spec.id]!.s));
        stands.back(s, changed);
        expect(stands.read(s), JSON.stringify(pick)).toEqual(was);
        expect(plain(s)).toEqual([]);
        expect(JSON.stringify(was).length).toBeLessThan(6000);
      }
    }
    expect(arranged).toBeGreaterThan(5);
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
          for (const args of ways) for (const { what, say, breaks } of deed.touches(s, args, ctx)) {
            expect(what, `${key} ${JSON.stringify(args)}`).toMatch(/^[^@]+$/);
            expect(say, `${key} ${JSON.stringify(args)}`).toMatch(/^[a-z].*[^.]$/);
            expect(say, `${key} ${JSON.stringify(args)}`).not.toMatch(/undefined|@/);
            for (const x of breaks ? [breaks.say, breaks.ever] : []) expect(x, `${key} ${JSON.stringify(args)}`).toMatch(/^(?!.*(?:undefined|@))[a-z].*[^.]$/);
          }
        }
      }
      expect(JSON.stringify(s)).toBe(before);
      life = game.step(life, { do: 'pass', to: life.now + 600 });
    }
  });

  test('what a new habit begins with can be chosen', () => {
    const { s } = game.begin(1, [spec.id]).pastimes[spec.id]!;
    for (const deed of Object.values(spec.deeds)) for (const signal of [undefined, ...Object.keys(spec.signals)])
      for (const [slot, value] of Object.entries(deed.starts?.(signal) ?? {}))
        expect(deed.slots!.find((x) => x.name === slot)!.options(s, true).map((o) => o.value), `${signal} ${slot}`).toContain(value);
  });
});

test.each(readdirSync(new URL('./saves/', import.meta.url)))('nor can it in the life that goes on from %s', (name) => {
  const game = createGame(pastimes, twists, rooms);
  let { life } = read(readFileSync(new URL(`./saves/${name}`, import.meta.url), 'utf8'), game.pastimes);
  for (let i = 0; i < 150; i++) {
    expect(hidden(game, life)).toEqual([]);
    life = game.step(life, { do: 'pass', to: life.now + 1 + (mix(6, i) % 29), here: true, at: life.deal[i % life.deal.length]! });
    const offers = game.offers(life);
    const pick = offers[mix(6, i, 1) % Math.max(1, offers.length)];
    if (pick) life = game.step(life, { do: 'deed', ...pick });
  }
});

/** A life that has gone on for a while in this pastime. */
const oldLife = (id: string) => read(readFileSync(new URL(`./saves/${id === 'skirmish' ? 'v7-finished' : 'v4-pastime-5'}.json`, import.meta.url), 'utf8'), createGame(pastimes, twists, rooms).pastimes);
/** What there is on a page to be pressed, by the name that `touches` has for it, and how it stands. */
const THINGS: Record<string, (s: never) => Record<string, unknown>> = {
  hamlet: ({ people }: { people: { id: number; at: string }[] }) => Object.fromEntries(people.map((p) => [`p${p.id}`, p.at])),
  bazaar: ({ table }: { table: ({ kind: string } | null)[] }) => table.reduce<Record<string, number>>((all, t) => (t ? { ...all, [t.kind]: (all[t.kind] ?? 0) + 1 } : all), {}),
  tide: ({ folk, bell, door, stone, march }: Record<string, unknown> & { folk: object; march: { walks: boolean } | null }) => ({ heron: 'heron' in folk, bell, door, stone, march: march?.walks }),
  cipher: ({ gloss }: { gloss: Record<string, string> }) => gloss,
  skirmish: ({ line }: { line: unknown[] }) => Object.fromEntries(line.map((spot, i) => [`s${i}`, spot])),
  statute: ({ laws }: { laws: ({ id: number; used: number })[] }) => Object.fromEntries(laws.map(({ used, ...l }) => [`L${l.id}`, l])),
};
test.each(pastimes.filter((p) => p.id in THINGS).map((p) => [`pastime ${p.no}`, p] as const))('whatever a habit changes in %s is among what it is said to have done something to', (_, spec) => {
  const things = (life: Life) => THINGS[spec.id]!(life.pastimes[spec.id]!.s as never);
  const mine = createGame([{ ...spec, later: false }]);
  // In two of them there is little to change in the first minutes, and more in a life that has gone on for a while.
  const old = ['tide', 'skirmish'].includes(spec.id);
  const from = (): Life => {
    const { life } = oldLife(spec.id);
    return { ...life, deal: [spec.id], pastimes: { [spec.id]: life.pastimes[spec.id]! }, habits: [], past: [], watched: {} };
  };
  let [life, changed] = [old ? from() : mine.begin(9), 0];
  for (let i = 0; i < 160; i++) {
    life = mine.step(life, { do: 'pass', to: life.now + (old ? 40 : 1) + (mix(9, i) % 9) });
    const offers = old ? [] : mine.offers(life);
    const pick = offers[mix(9, i, 1) % Math.max(1, offers.length)];
    if (pick) life = mine.step(life, { do: 'deed', ...pick });
    if (i % 5 > 0) continue;
    for (const [key, deed] of Object.entries(spec.deeds)) {
      if (deed.handOnly) continue;
      const s = life.pastimes[spec.id]!.s;
      const ways = (deed.slots ?? []).reduce<Record<string, string>[]>((all, slot) => all.flatMap((args) => slot.options(s, true).map((o) => ({ ...args, [slot.name]: o.value }))), [{}]);
      for (const { subject } of [{ subject: '' }, ...life.heard.slice(0, 3)]) for (const args of ways.filter((_, n) => ways.length < 20 || mix(9, i, n) % ways.length < 20)) {
        const twin = structuredClone(life);
        const at = twin.pastimes[spec.id]!.s;
        const ctx = Object.create(mine.look(twin, spec.id), { habit: { value: 1 }, subject: { value: subject } }) as Ctx;
        if (!deed.can(at, args, ctx)) continue;
        const touched = (deed.touches?.(at, args, ctx) ?? []).map((t) => t.what);
        deed.act(at, args, ctx);
        const [was, is] = [things(life), things(twin)];
        for (const what of Object.keys(is)) if (JSON.stringify(is[what]) !== JSON.stringify(was[what])) {
          expect(touched, `${key} ${JSON.stringify(args)}`).toContain(what);
          changed += 1;
        }
      }
    }
  }
  expect(changed).toBeGreaterThan(20);
});

test('a deed names whoever has to make room for it, and nobody where it comes to nothing', () => {
  const named = (p: string, key: string, args: Record<string, string>, change: (s: never) => void = () => {}) => {
    const { life } = oldLife(p);
    const { s } = life.pastimes[p]!;
    change(s as never);
    return game.pastimes.get(p)!.deeds[key]!.touches!(s, args, game.look(life, p)).map((t) => t.what);
  };
  const stood = (s: { line: { on: boolean; x: number; y: number }[] }) => { Object.assign(s.line[0]!, { on: true, x: 0, y: 3 }); Object.assign(s.line[1]!, { on: true, x: 4, y: 5 }); };
  expect(named('skirmish', 'place', { who: 's0', to: 'c45' }, stood)).toEqual(['s0', 's1']);
  expect(named('skirmish', 'place', { who: 's0', to: 'wall' }, stood)).toEqual(['s0']);
  expect(named('skirmish', 'flip', {})).toEqual(['s0', 's1', 's2']);
  // A heron where the sand would go, with some of it in the bucket and without.
  const heron = (bucket: string) => (s: { bucket: string; bell: number; folk: Record<string, object> }) => { [s.bucket, s.bell] = [bucket, 40]; s.folk.heron = { ...s.folk.swan, at: 40 }; };
  expect(named('tide', 'heap', { at: '@bell' }, heron('s'))).toEqual(['heron']);
  expect(named('tide', 'heap', { at: '@bell' }, heron(''))).toEqual([]);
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
  for (const id of life.deal) if (life.pastimes[id]) expect(views[id]!.left!(life), id).toMatch(SENTENCE);
  const back = game.step(game.step(life, { do: 'return' }), { do: 'pass', to: life.now + DAY });
  expect(back.now).toBe(life.now + DAY);
  if (life.no === 1) expect(back.deal).toEqual(pastimes.filter((p) => !p.later).map((p) => p.id));
  expect(back.habits.map((h) => h.id)).toEqual(life.habits.map((h) => h.id));
});
