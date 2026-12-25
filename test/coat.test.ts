import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { sayTale } from '../src/core/chronicle.ts';
import { createGame } from '../src/core/game.ts';
import { read } from '../src/core/save.ts';
import type { Life, Tale } from '../src/core/types.ts';
// Their parts need the rules that they belong to, which begin here.
import { pastimes } from '../src/pastimes/index.ts';
import type { Ember } from '../src/pastimes/ember/rules.ts';
import { overheard } from '../src/pastimes/hamlet/among.ts';
import { amid, costs, HOURS, sayings, type Coat, type Saying } from '../src/pastimes/hamlet/coat.ts';
import type { Hamlet, Person } from '../src/pastimes/hamlet/rules.ts';
import { wantsOf } from '../src/pastimes/wants.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';
import { plenty, tooDear } from '../src/ui/ennui.ts';

/** Something to want in the first evening, after which one can say what a hand cannot do, and that is there again later. */

const game = createGame(pastimes, twists, rooms);
const village = (l: Life) => l.pastimes.hamlet!.s as Hamlet;
const saved = (name: string): Life => structuredClone(read(readFileSync(new URL(`./saves/${name}.json`, import.meta.url), 'utf8'), game.pastimes).life);
const does = (life: Life, key: string, args: Record<string, string> = {}): Life => game.step(life, { do: 'deed', p: 'hamlet', key, args });
const NEW: Coat = { at: 0, is: 'hangs', n: 0, beside: [], when: 0, peace: [] };
/** A village from before there was any of this, with nothing else to answer, and with whatever is `so` in it. */
function town(so: (s: Hamlet) => void = () => {}, coat: Partial<Coat> | false = {}): Life {
  const life = saved('v10-pastime-2');
  Object.assign(life, { habits: [], ennui: 100 });
  const s = village(life);
  Object.assign(s, { waits: '', choice: '', word: { who: 0, given: false, till: 99_999 }, grain: 900, fuel: 900 });
  if (coat) s.coat = structuredClone({ ...NEW, at: s.company, ...coat });
  for (const p of s.people) Object.assign(p, { hate: 0, sulks: false, asked: 0, wish: p.at || 'field', hurt: 0, ill: 0, till: s.day + 90 });
  so(s);
  return life;
}
const told: Tale[] = [];
const watch = (life: Life, seconds: number, done: (s: Hamlet) => boolean = () => false): Life => {
  for (let i = 0; i < seconds && !done(village(life)); i += 10) life = game.step(life, { do: 'pass', to: life.now + 10, here: true, at: 'hamlet' }, { call() {}, tale: (t) => void told.push(t) });
  return life;
};
const plain = (s: Hamlet) => amid(s).filter((p) => p.trait !== 'goat' && p.name !== s.soul && s.day - p.born > 5 && p.at !== '');
const worn = (life: Life, who: readonly number[]): Life => who.reduce((l, id) => does(l, 'beside', { who: `p${id}` }), does(life, 'coat', { what: 'coat' }));
const says = (life: Life, kind: Saying): Life => does(life, 'murmur', { what: sayings(village(life)).find((x) => x.what.startsWith(kind))!.what });

test('a save from before there was any of it is read, and has it within some minutes of somebody being there, and not of an absence', () => {
  const life = town(undefined, false);
  expect(village(life).coat).toBeNull();
  expect(wantsOf('hamlet', village(life)).soon!.n).toBeLessThanOrEqual(40);
  const away = game.step(game.step(structuredClone(life), { do: 'leave' }), { do: 'pass', to: life.now + 20_000 });
  expect(village(away).coat).toBeNull();
  let there = life;
  // Whatever else waits for an answer has one.
  for (let i = 0; i < 90 && !village(there).coat; i++) Object.assign(village((there = structuredClone(watch(there, 10)))), { waits: '', choice: '' });
  expect(village(there).coat).toMatchObject({ is: 'hangs', n: 0 });
  expect(wantsOf('hamlet', village(there)).all.find((x) => x.key === 'coat')).toMatchObject({ n: costs(village(there)), say: expect.any(String) });
});

test('whoever has paid is one of them for a day, stands beside so many of them and says one thing, and no time goes by meanwhile', () => {
  let life = town();
  const [price, all] = [costs(village(life)), plain(village(life)).map((p) => p.id)];
  expect(does({ ...life, ennui: price - 1 }, 'coat', { what: 'coat' }).ennui).toBe(price - 1);
  expect(does(life, 'beside', { who: `p${all[0]}` })).toBe(life);
  life = does(life, 'coat', { what: 'coat' });
  expect([life.ennui, village(life).coat!.is]).toEqual([100 - price, 'on']);
  const { day } = village(life);
  for (const id of all.slice(0, HOURS)) {
    expect(sayings(village(life))).toEqual([]);
    life = watch(does(life, 'beside', { who: `p${id}` }), 30);
    expect(does(life, 'beside', { who: `p${id}` })).toBe(life);
  }
  expect(village(life).day).toBe(day);
  expect(does(life, 'beside', { who: `p${all[HOURS]}` })).toBe(life);
  expect(sayings(village(life)).at(-1)!.what).toBe('hand');
  life = says(life, 'hand');
  expect(village(life).coat).toMatchObject({ is: 'gone', n: 1, says: 'hand', beside: [] });
  expect(does(life, 'murmur', { what: 'hand' })).toBe(life);
  // It costs more the next time, and never more than what is large here.
  expect(costs(village(life))).toBeGreaterThan(price);
  village(life).coat!.n = 40;
  expect(costs(village(life))).toBeLessThanOrEqual(60);
});

test('it is there again later, and sooner for whoever has enough for it', () => {
  const after = (ennui: number): number => {
    const life = town((s) => { s.memory.due = 0; s.odd = ['elder', 'bees', 'flood', 'stone', 'theatre', 'twins', 'choir', 'beloved', 'statue']; }, { is: 'gone', n: 1 });
    life.ennui = ennui;
    const from = village(life).company;
    // What comes of days on which nobody does anything is no part of this, nor is what else is new.
    let l = life;
    while (village(l).coat!.is === 'gone' && village(l).company - from < 4000) { l = watch(l, 20); Object.assign(village((l = structuredClone(l))), { waits: '', choice: '', word: { who: 0, given: false, till: 99_999 } }); l.ennui = ennui; }
    return village(l).company - from;
  };
  const [rich, poor] = [after(80), after(3)];
  expect(rich).toBeLessThan(900);
  expect(poor).toBeGreaterThan(rich);
  expect(poor).toBeLessThan(2400);
});

test('a grudge that somebody in the coat has ended does not come back, and after that others end as well', () => {
  let life = town((s) => { const [a, b, c] = plain(s) as [Hamlet['people'][0], Hamlet['people'][0], Hamlet['people'][0]]; Object.assign(a, { hate: b.id, love: 0, at: 'field' }); Object.assign(b, { hate: a.id, love: 0, at: 'field' }); Object.assign(c, { love: 0 }); });
  const [a, b, c] = plain(village(life)).map((p) => p.id) as [number, number, number];
  life = says(worn(life, [a, b, c]), 'mend');
  const grudge = (l: Life) => village(l).people.find((p) => p.id === a)?.hate;
  expect(grudge(life)).toBe(0);
  for (let i = 0; i < 30; i++) { life = watch(life, 20); expect(grudge(life)).not.toBe(b); }
  told.length = 0;
  for (let i = 0; i < 60 && !told.some((t) => t.kind === 'said-mend'); i++) {
    life = structuredClone(life);
    const [x, y] = plain(village(life)).slice(-2);
    Object.assign(x!, { hate: y!.id, love: 0, at: 'wood', hurt: 0 });
    Object.assign(y!, { hate: x!.id, love: 0, at: 'wood', hurt: 0 });
    life = watch(life, 20);
  }
  expect(told.some((t) => t.kind === 'said-mend')).toBe(true);
});

test('whoever stands beside somebody who is asked how it is done knows it from then on, and only what there is to pick up is offered', () => {
  const life = town((s) => { for (const p of s.people) p.knows = 0; plain(s)[1]!.knows = 1; });
  const [a, b, c, d] = plain(village(life)).map((p) => p.id) as [number, number, number, number];
  expect(sayings(village(worn(life, [a, c, d]))).some((x) => x.what.startsWith('teach'))).toBe(false);
  const after = says(worn(life, [a, b, c]), 'teach');
  expect(village(after).people.filter((p) => p.knows === 1 && [a, b, c].includes(p.id))).toHaveLength(2);
});

test('whoever is told that nobody does it as they do wants to stay, and nobody asks for another place who has been in one for long', () => {
  const life = town((s) => { for (const p of plain(s)) Object.assign(p, { at: 'field', wish: 'wood', since: s.day - 20, held: 0 }); });
  const ids = plain(village(life)).slice(0, 3).map((p) => p.id);
  const after = says(worn(life, ids), 'stay');
  expect(village(after).people.filter((p) => ids.includes(p.id) && p.wish === 'field')).toHaveLength(1);
  told.length = 0;
  watch(after, 400);
  expect(told.map((t) => t.kind)).toContain('said-stay');
  expect(told.map((t) => t.kind)).not.toContain('strike');
});

test.each(['nobody', 'first'] as const)('nobody who has been in one place for long asks for another or goes there by themselves, also once the bucket is settled (%s)', (whose) => {
  const life = town((s) => {
    Object.assign(s.bucket, { open: 1, since: 0, whose, sides: [{ name: 'Oda', trait: 'why' }, { name: 'Osk', trait: 'sings' }] });
    for (const p of plain(s)) Object.assign(p, { trait: 'sings', love: 0, at: 'field', wish: 'wood', since: s.day - 20, held: 0 });
  }, { is: 'gone', n: 1, says: 'stay' });
  const old = new Set(plain(village(life)).map((p) => p.name));
  told.length = 0;
  watch(life, 600);
  expect(told.map((t) => t.kind)).toContain('said-stay');
  expect(told.filter((t) => ['cross', 'by-themselves'].includes(t.kind) && old.has(String(t.d.who ?? t.d.a)))).toEqual([]);
});

test('what somebody in the coat can say is said in other words the next time, and from the second day on two who would take to each other can be told so', () => {
  const alone = (s: Hamlet) => plain(s).forEach((p, i) => Object.assign(p, { trait: i === 0 ? 'why' : 'thrifty', love: 0, hate: 0, at: 'field', parents: [] }));
  const life = town(alone);
  const ids = plain(village(life)).slice(0, 3).map((p) => p.id);
  const first = sayings(village(worn(life, ids)));
  expect(first.some((x) => x.what.startsWith('look'))).toBe(false);
  let later = structuredClone(says(worn(life, ids), 'hand'));
  Object.assign(village(later).coat!, { is: 'hangs' });
  later.ennui = 100;
  alone(village(later));
  later = worn(later, ids);
  const again = sayings(village(later));
  expect(again.find((x) => x.what === 'hand')!.say).not.toBe(first.find((x) => x.what === 'hand')!.say);
  const look = again.find((x) => x.what.startsWith('look'))!;
  const after = village(says(later, 'look'));
  expect(after.people.find((p) => p.id === look.a!.id)!.love).toBe(look.b!.id);
  expect(after.coat!.says).toBe('look');
});

test('where they have a Shrine that ends grudges, others end as well over what one says', () => {
  let life = town((s) => { s.found.faith = 1; if (!s.open.includes('shrine')) s.open.push('shrine'); }, { is: 'gone', n: 1, says: 'mend' });
  told.length = 0;
  for (let i = 0; i < 120 && !told.some((t) => t.kind === 'said-mend'); i++) {
    life = structuredClone(life);
    const [x, y, z] = plain(village(life)).slice(-3);
    Object.assign(x!, { hate: y!.id, love: 0, at: 'wood', hurt: 0 });
    Object.assign(y!, { hate: x!.id, love: 0, at: 'wood', hurt: 0 });
    Object.assign(z!, { at: 'shrine', hurt: 0 });
    life = watch(life, 20);
  }
  expect(told.map((t) => t.kind)).toContain('said-mend');
  expect(told.map((t) => t.kind)).toContain('mended');
});

test('whoever has sat down gets up, and nobody sits down again', () => {
  const life = town((s) => { for (const p of plain(s)) Object.assign(p, { at: 'field', wish: 'wood', since: s.day - 20, held: 0, sulks: true, asked: 3 }); });
  const after = says(worn(life, plain(village(life)).slice(0, 3).map((p) => p.id)), 'hand');
  expect(village(after).people.some((p) => p.sulks)).toBe(false);
  for (const p of village(after).people) p.asked = 2;
  told.length = 0;
  expect(village(watch(after, 600)).people.some((p) => p.sulks)).toBe(false);
  expect(told.map((t) => t.kind)).toContain('said-hand');
});

test('each of them has something to say, whoever they are and however often somebody has been there, and three of a day never say the same', () => {
  const life = town((s) => { const [a, b, c, d] = plain(s); Object.assign(a!, { hate: b!.id }); Object.assign(b!, { hate: a!.id }); c!.sulks = true; d!.wish = d!.at === 'field' ? 'wood' : 'field'; });
  const ids = amid(village(life)).map((p) => p.id);
  for (let n = 0; n < 8; n++) for (let i = 0; i < ids.length; i++) {
    const of = structuredClone(life);
    village(of).coat!.n = n;
    const s = village(worn(of, [0, 1, 2].map((x) => ids[(i + x) % ids.length]!)));
    const all = [0, 1, 2].flatMap((x) => overheard(s, x, () => 'a rule'));
    for (const x of all) expect(x).not.toMatch(/undefined|NaN/);
    expect(new Set(all).size).toBe(all.length);
  }
});

test('what takes something comes one after the other: the box waits while something else is new, and so does the bench', () => {
  /** With the candle before them, so many seconds after the coat was hung there. */
  const looks = (since: number): Life => {
    let life = town((s) => { s.bench = { made: 0, at: '' }; s.story = 80; s.turn = { what: 'coat', at: s.company - since, due: {}, days: true, word: true }; });
    const candle = life.pastimes.ember!.s as Ember;
    Object.assign(candle.box, { open: -1 });
    Object.assign(candle.said, { company: 2000 });
    Object.assign(candle, { lit: true, wax: 900 });
    candle.met.people = true;
    for (let i = 0; i < 40; i += 10) life = game.step(life, { do: 'pass', to: life.now + 10, here: true, at: 'ember' });
    return life;
  };
  const [now, later] = [looks(0), looks(900)].map((l) => [village(l).bench.made > 0, (l.pastimes.ember!.s as Ember).box.open >= 0]);
  expect(now).toEqual([false, false]);
  expect(later![1]).toBe(true);
});

test('whoever has twenty and nothing before them that takes more hears what is still to come, with another page open', () => {
  const life: Life = structuredClone({ ...game.begin(3, ['ember', 'hamlet']), ennui: 20 });
  life.pastimes.hamlet = { ...life.pastimes.ember!, s: game.pastimes.get('hamlet')!.begin(game.look(life, 'ember')) };
  expect(tooDear(life)).toEqual([]);
  const it = plenty(game, { life, said: { ennui: 1 } })!;
  expect(it.keys[0]).toMatch(/^soon hamlet/);
  expect(plenty(game, { life, said: { ennui: 1, [it.keys[0]!]: 1 } })).toBeUndefined();
  expect(plenty(game, { life: { ...life, ennui: 19 }, said: { ennui: 1 } })).toBeUndefined();
  expect(plenty(game, { life: { ...game.begin(3, ['ember', 'hamlet']), ennui: 30 }, said: { ennui: 1 } })).toBeUndefined();
  // Whoever has something before them already is not told of another.
  village(life).coat = { ...NEW };
  expect(plenty(game, { life, said: { ennui: 1 } })).toBeUndefined();
});

test('all that is told of it reads as a sentence', () => {
  const d = { a: 'Oda', b: 'Osk', who: 'Nell', from: 'Zeb', at: 'the Field', what: 'letters' };
  for (const [kind, { say }] of Object.entries(game.pastimes.get('hamlet')!.tales)) if (/^(coat|said-)/.test(kind)) for (let way = 0; way < say.length; way++)
    for (const n of [1, 2, 3, 4, 5]) expect(sayTale({ at: 0, p: 'hamlet', kind, d: { ...d, n, nth: 9, sat: 1 }, w: 1, h: 0, card: 0, way }, game.pastimes), kind).toMatch(/^[^@&]{20,}$/);
});

test('nobody says to whoever wears the coat what anybody has said there on that day or on the last one, whoever they are', () => {
  /** What was said, with the names taken out: a joke is the same one from somebody else. */
  const bare = (s: Hamlet, line: string) => s.people.reduce((x, p) => x.replaceAll(p.name, '·'), line);
  const kinds: ((s: Hamlet) => void)[] = [
    (s) => { for (const p of plain(s)) p.knows = 1; },
    (s) => { for (const p of plain(s)) p.wish = p.at === 'field' ? 'wood' : 'field'; },
    (s) => { for (const p of plain(s)) p.sulks = true; },
    (s) => { const all = plain(s); for (const [i, p] of all.entries()) p.hate = all[(i + 1) % all.length]!.id; },
    (s) => { for (const p of plain(s)) p.knows = 0; },
    (s) => { for (const p of plain(s)) Object.assign(p, { by: 1, kept: true, knows: 0, trait: 'counts' }); },
  ];
  for (const so of kinds) for (const from of [undefined, 2]) {
    // The second of each is a coat that has been worn, from before anybody took note of what was said.
    let life = town(so, { n: from ?? 0 });
    const days: string[][] = [];
    for (let day = 0; day < 6; day++) {
      const s = village((life = structuredClone(life)));
      Object.assign(s.coat!, { is: 'hangs', beside: [] });
      so(s);
      life = worn({ ...life, ennui: 100 }, plain(s).slice(day % 2, (day % 2) + HOURS).map((p) => p.id));
      const now = village(life);
      days.push([0, 1, 2].flatMap((i) => overheard(now, i, () => 'a rule')).map((x) => bare(now, x)));
      now.coat!.n += 1;
    }
    days.forEach((all, i) => {
      expect(all.length).toBeGreaterThanOrEqual(HOURS);
      const near = [...all, ...(days[i + 1] ?? [])];
      expect(near.filter((x, k) => near.indexOf(x) !== k)).toEqual([]);
    });
  }
});

test('a day in the coat from before it was written down what is said can be gone on with', () => {
  const life = town();
  const s = village(life);
  Object.assign(s.coat!, { is: 'on', beside: plain(s).slice(0, 1).map((p) => ({ who: p.id, told: 'temper' })) });
  expect(overheard(s, 0, () => undefined).every((x) => x.length > 20)).toBe(true);
  const next = village(does(life, 'beside', { who: `p${plain(s)[1]!.id}` }));
  expect(overheard(next, 1, () => undefined).every((x) => x.length > 20)).toBe(true);
});

test('what is said to come of the good word is so: asking in vain has nobody sit down, and being sent home from the doors does', () => {
  const life = town((s) => { for (const p of plain(s)) Object.assign(p, { at: 'field', wish: 'wood', since: s.day - 20, held: 0 }); });
  const dressed = worn(life, plain(village(life)).slice(0, 3).map((p) => p.id));
  const then = (n: number) => { const x = structuredClone(dressed); village(x).pleas = { at: 0, is: 'gone', two: [], n }; return sayings(village(x)).find((w) => w.what === 'hand')!.then; };
  expect([then(0), then(1)].map((x) => /sent home from the doors still does/.test(x))).toEqual([false, true]);
  const after = structuredClone(says(dressed, 'hand'));
  const s = village(after);
  const [a, b] = plain(s) as [Person, Person];
  Object.assign(a, { knows: 0 });
  Object.assign(b, { till: s.day + 9 });
  s.pleas = { at: s.company, is: 'open', two: [{ kind: 'stay', who: a.id, of: 0 }, { kind: 'stay', who: b.id, of: 0 }], n: 1 };
  const sent = village(does({ ...after, ennui: 99 }, 'plea', { who: `p${a.id}` }));
  expect(sent.people.filter((p) => p.sulks).map((p) => p.id)).toEqual([b.id]);
});
