import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { createGame, fresh } from '../src/core/game.ts';
import { read } from '../src/core/save.ts';
import type { Life } from '../src/core/types.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { costs } from '../src/pastimes/hamlet/coat.ts';
import { goesOnLying, helpsToLie, kept, lies, sayField } from '../src/pastimes/hamlet/fallow.ts';
import { plight } from '../src/pastimes/hamlet/plight.ts';
import { pleaChoices } from '../src/pastimes/hamlet/pleas.ts';
import { questions } from '../src/pastimes/hamlet/questions.ts';
import { dearer, span, THIN, YEAR, type Hamlet, type Person, type Place } from '../src/pastimes/hamlet/rules.ts';
import { nears } from '../src/pastimes/hamlet/signs.ts';
import { later, table, wayOut } from '../src/pastimes/hamlet/table.ts';
import { broke } from '../src/pastimes/hamlet/vow.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';

/** The one thing to know about the soil of pastime 2, what the page says of it, and that a number there is one number. */

const game = createGame(pastimes, twists, rooms);
const text = (name: string) => readFileSync(new URL(`./saves/${name}.json`, import.meta.url), 'utf8');
const village = (life: Life) => life.pastimes.hamlet!.s as Hamlet;
const day = (life: Life): Life => game.step(life, { do: 'pass', to: life.now + 20, here: true, at: 'hamlet' });
const lie = (life: Life, long = 'black'): Life => game.step(life, { do: 'deed', p: 'hamlet', key: 'lie', args: { long } });
const of = (place: Place, n: number): Place[] => Array.from({ length: n }, () => place);

/** Grown people in the middle of their lives who only stand where they are, on this day of the tenth year. */
function town(places: readonly Place[], on: number, over: Partial<Hamlet> = {}): Life {
  const life = structuredClone({ ...read(text('v22-pastime-2'), game.pastimes).life, habits: [], taken: [], ennui: 0 });
  const s = village(life);
  const like = s.people.find((p) => p.trait !== 'goat' && p.name !== s.soul)!;
  const today = YEAR * 9 + on;
  Object.assign(s, { day: today, grain: 600, fuel: 900, soil: 780, open: ['field', 'wood', 'hill', 'school'], lost: [], choice: '', waits: '', holder: 0, cough: 9999, holy: '', customs: ['lantern'], years: 0, laid: 1, thing: false,
    word: { who: 0, given: false, till: 9999 }, hunger: { ...s.hunger, why: '', due: '' }, short: { grain: false, winter: false, fuel: false, heads: false, soil: false }, ...over });
  s.bucket = { ...s.bucket, at: '', whose: 'nobody' };
  s.people = places.map((at, i): Person => ({ ...structuredClone(like), id: 1000 + i, name: `N${i}`, trait: 'counts', wish: 'hill', at, born: today - 9, till: today + 60, since: today - 5, parents: [], love: 0, hate: 0, knows: 32, hurt: 0, ill: 0, sulks: false, kept: true, held: 0, by: 0 }));
  s.next = 2000;
  return life;
}

test('a day on which nobody digs gives back what many take out in days, and the sooner it is had the shorter it takes', () => {
  for (const [soil, days] of [[780, 1], [650, 2], [480, 3]] as const) {
    let life = lie(town([...of('field', 8), ...of('wood', 6)], 3, { soil }));
    let n = 0;
    const undone = life.story.counts['hamlet.undone'];
    for (; lies(village(life)); n += 1) {
      const was = village(life);
      life = day(life);
      expect(village(life).soil).toBeGreaterThan(was.soil + 100);
      // Nobody has gone anywhere, and nothing has come in.
      expect(village(life).people.filter((p) => p.at === 'field').length).toBeGreaterThanOrEqual(8);
      expect(village(life).grain).toBeLessThan(was.grain);
    }
    expect(n).toBe(days);
    expect(village(life).soil).toBeGreaterThanOrEqual(900);
    expect(life.firsts).toHaveProperty(['rule:hamlet.lain']);
    // They dig again on the next day, and it is not called a day on which nobody did what there was to do.
    expect(village(day(life)).soil).toBeLessThan(village(life).soil);
    expect(life.story.counts['hamlet.undone']).toBe(undone);
  }
  // Whoever has not bread enough for all of that can have some of it now, and is told of both.
  const grey = town([...of('field', 8), ...of('wood', 6)], 3, { soil: 480 });
  expect(questions(village(grey), 'field', 700, 0).map((x) => x.args.long)).toEqual(['black', 'day']);
  expect(village(lie(grey, 'day')).fallow.long).toBe(1);
  // So it is where nobody is there of their own accord.
  expect(village(day(town(of('hill', 9), 3))).soil).toBe(980);
});

test('a habit that lets it lie keeps the soil, and more bowls are filled by the same hands than without it', () => {
  const rest = { name: 'a rest', when: { p: 'hamlet', key: 'thins' }, ifs: [], dos: [{ p: 'hamlet', key: 'lie', args: { long: 'black' } }] };
  const run = (dig: number, habit: boolean) => {
    let life = town([...of('field', dig), ...of('hill', 14 - dig)], 0, { soil: 900 });
    if (habit) life = { ...life, habits: [fresh(rest, 900, 0)] };
    let crop = 0;
    for (let i = 0; i < 2 * YEAR; i++) {
      Object.assign(village(life), { grain: 500, choice: '', waits: '' });
      life = day(life);
      Object.assign(village(life), { people: village(life).people.filter((p) => p.id < 2000) });
      crop += village(life).grain - 500;
    }
    return { crop, s: village(life) };
  };
  for (const dig of [6, 8, 12]) {
    const [without, withIt] = [run(dig, false), run(dig, true)];
    expect(withIt.crop, `${dig} dig`).toBeGreaterThan(without.crop + 500);
    expect(kept(withIt.s)).toBe(true);
    expect(sayField({ ...withIt.s, day: YEAR * 12 + 3, soil: 850 })).toMatch(/it bears that, since it has a day to itself/);
  }
  // What the bowls say of the next year counts on it as well.
  const s = village(town([...of('field', 7), ...of('hill', 8)], 3));
  expect(later({ ...s, fallow: { ...s.fallow, by: 7, till: s.day } }).full).toBeGreaterThan(later(s).full);
});

test('the same words get old: they sit for longer, and get up at once for other words or for whoever comes to say it', () => {
  const rest = { name: 'a rest', when: { p: 'hamlet', key: 'thins' }, ifs: [], dos: [{ p: 'hamlet', key: 'lie', args: { long: 'black' } }] };
  const said = fresh(rest, 900, 0);
  const begun = town([...of('field', 8), ...of('wood', 6)], 2, { soil: 830 });
  const old = village(begun);
  old.fallow = { ...old.fallow, by: 900, since: old.day - 30 * YEAR, made: said.made };
  const after = (life: Life): Hamlet => { for (let i = 0; i < 2; i++) life = day(life); return village(life); };
  expect(after({ ...begun, habits: [said] }).fallow).toMatchObject({ over: 2, long: 3 });
  expect(after({ ...begun, habits: [{ ...said, made: said.made + 1 }] }).fallow).toMatchObject({ over: 0, long: 1 });
  Object.assign(old, { soil: 780 });
  expect(village(lie({ ...begun, habits: [said] })).fallow).toMatchObject({ over: 0, long: 1, by: 900, since: old.day });
});

test('of more hands and a day with none one is said, wherever somebody looks', () => {
  const life = town([...of('field', 8), ...of('hill', 12)], 3, { most: { ...village(town(['field'], 3)).most, n: 24, day: YEAR * 9 } });
  const s = village(life);
  s.plight = { why: 'bread', day: s.day, pairs: [], next: s.next };
  expect(helpsToLie(s)).toBe(true);
  expect(table(s).full).toBeLessThan(20);
  expect(sayField(s)).toMatch(/It is not more hands that it wants, but a day with none\.$/);
  expect(plight(s)!.why).not.toMatch(/more should dig/);
  expect(plight(s)!.way!.key).toBe('lie');
  expect(questions(s, 'field', 700, 0).map((x) => x.key)).toContain('lie');
  // On black soil it is hands, and nothing is said of a rest.
  const black = { ...s, soil: 960 };
  expect(plight(black)!.why).toMatch(/more should dig/);
  expect(helpsToLie(black)).toBe(false);
  // Where they would go without over it that is not what helps.
  const poor = { ...s, grain: 90 };
  expect(helpsToLie(poor)).toBe(false);
  expect(sayField(poor)).toMatch(/that has to wait: today there is no bread for one\.$/);
  expect(sayField(poor)).not.toMatch(/not more hands/);
  expect(plight(poor)!.why).toMatch(/more should dig, and the soil will want a rest the sooner\.$/);
});

test('a day off is advised also where there is no bread for more, in an old village, and beside a habit that has missed its turn', () => {
  const s = village(town([...of('field', 8), ...of('hill', 8)], 3, { soil: 480, grain: 160 }));
  expect(helpsToLie(s)).toBe(true);
  expect(sayField(s)).toMatch(/but a day with none, and there is bread for one now\.$/);
  // What can be pressed is that, for as long as there is bread, and nobody is to be sent there beside it.
  for (const grain of [160, 330]) {
    const all = questions({ ...s, grain }, 'field', 700, 0);
    expect(all[0]).toMatchObject({ key: 'lie', args: { long: 'day' } });
    expect(all.length).toBeLessThanOrEqual(4);
    expect(all.some((x) => x.key === 'put' && x.args.to === 'field')).toBe(false);
  }
  // A forecast is of new words, however long nobody has said any.
  const worn = village(town([...of('field', 8), ...of('hill', 11)], 3));
  const late = { ...worn, day: worn.day + 90 * YEAR, people: worn.people.map((p) => ({ ...p, born: p.born + 90 * YEAR, till: p.till + 90 * YEAR })) };
  expect(wayOut(late)).toEqual(wayOut(worn));
  expect(wayOut(worn)?.to).toBe('rest');
  // Whatever a habit sees to by and by, nobody is told to send more hands where it is a day off that comes first.
  expect(wayOut({ ...worn, fallow: { ...worn.fallow, by: 7, since: worn.day } })?.to).not.toBe('field');
  expect(wayOut({ ...worn, fallow: { ...worn.fallow, till: worn.day + 3 } })).toBeUndefined();
});

test('a habit that had no bread for it is told again, also when fewer of them dig by then', () => {
  const rest = { name: 'a rest', when: { p: 'hamlet', key: 'thins' }, ifs: [{ p: 'hamlet', key: 'grain', op: 'atLeast', v: 400 }], dos: [{ p: 'hamlet', key: 'lie', args: { long: 'black' } }] } as const;
  let life: Life = { ...town([...of('field', 8), ...of('wood', 6)], 1, { soil: 810, grain: 200 }), habits: [fresh({ ...rest, ifs: [...rest.ifs], dos: [...rest.dos] }, 900, 0)] };
  life = day(day(life));
  expect(village(life)).toMatchObject({ short: { soil: true }, fallow: { till: 0 } });
  village(life).people.splice(0, 1);
  for (let i = 0; i < 6 && village(life).fallow.till === 0; i++) {
    Object.assign(village(life), { grain: 600, choice: '', waits: '' });
    life = day(life);
  }
  expect(village(life).fallow.by).toBe(900);
});

test('whoever has let it lie by hand can go on with a habit, once the soil goes again', () => {
  const life = town([...of('field', 8), ...of('hill', 6)], 3);
  const lain = { ...life, ennui: 99, wonder: 1000, firsts: { ...life.firsts, 'rule:hamlet.lain': 1, 'signal:hamlet.thins': 1, 'sense:hamlet.grain': 1, 'deed:hamlet.lie': 1 } };
  expect(goesOnLying(life)).toBeUndefined();
  const draft = goesOnLying(lain)!;
  expect(draft.when.key).toBe('thins');
  const now = game.step(lain, { do: 'write', habit: draft });
  expect(now.habits).toHaveLength(1);
  expect(goesOnLying(now)).toBeUndefined();
  expect(village(lie(town(of('field', 8), 3, { soil: THIN + 120 }))).fallow.till).toBe(0);
});

test('somebody who should have died by now has no number of days left, wherever that is said', () => {
  const s = village(town(of('hill', 5), 3, { customs: ['reckoning'] }));
  const p = s.people[0]!;
  Object.assign(p, { due: s.day - 1, till: s.day + 31 });
  s.pleas = { at: s.company, is: 'open', n: 0, two: [{ who: p.id, of: 0, kind: 'stay' }] } as unknown as Hamlet['pleas'];
  expect(nears(s, p)).toBe('should have died by now');
  expect(pleaChoices(s)[0]!.note).toContain('N0 should have died by now');
  Object.assign(p, { due: null, till: s.day + 5 });
  expect(nears(s, p)).toBe('has 5 days left');
  expect(pleaChoices(s)[0]!.note).toContain('has five days left');
});

test('a promise that is dearer for days that a hand gave says so, before and after', () => {
  const life = { ...town(of('hill', 5), 3), ennui: 99 };
  const s = village(life);
  const p = s.people[0]!;
  Object.assign(s, { word: { who: p.id, given: true, till: 0 }, pleas: { at: s.company, is: 'open', n: 0, two: [{ who: p.id, of: 0, kind: 'stay' }] } });
  const was = span(p);
  expect(pleaChoices(s)[0]!.note).toMatch(/keep your word takes twelve ennui more/);
  expect(dearer(s)).toBe('');
  const now = village(game.step(life, { do: 'deed', p: 'hamlet', key: 'plea', args: { who: `p${p.id}` } }));
  expect(span(now.people[0]!)).toBe(was + 12);
  expect(dearer(now)).toBe(', twelve of them for the days that you gave them');
  expect(costs({ ...s, coat: { n: 1 } } as Hamlet)).toBe(44);
});

test('nobody is named as the reason for a long winter with whom back in their place it would be as long', () => {
  const life = town([...of('field', 5), ...of('hill', 5)], 13, { grain: 300, soil: 480 });
  const s = village(life);
  const [p] = s.people as [Person];
  s.vow = { holds: true, all: s.people.map((x) => x.id), fed: [{ id: p.id, at: 'wood' }], dark: false, took: '', why: '' };
  expect(broke(s)).toBe('');
  Object.assign(p, { at: 'hill' });
  s.vow.fed = [{ id: p.id, at: 'field' }];
  expect(broke(s)).toBe('N0 is not at the Field any more');
  // Whoever has let it lie since then reads that it was that.
  const rests = village(lie(town([...of('field', 5), ...of('hill', 5)], 13, { grain: 300, soil: 700 })));
  expect(rests.vow.took).toBe('the Field has been left alone');
});

test('a village from before the Field could lie digs on, and can let it lie', () => {
  const old = JSON.parse(text('v25-first-morning')) as { life: Life };
  expect(old.life.pastimes.hamlet!.v).toBeLessThanOrEqual(25);
  expect(old.life.pastimes.hamlet!.s).not.toHaveProperty('fallow');
  const { life } = read(text('v25-first-morning'), game.pastimes);
  expect(village(life)).toMatchObject({ day: (old.life.pastimes.hamlet!.s as Hamlet).day, fallow: { till: 0, by: 0 } });
  Object.assign(village(life), { soil: 700, day: YEAR * 9 + 3, bucket: { ...village(life).bucket, at: '' } });
  for (const p of village(life).people.slice(0, 6)) Object.assign(p, { trait: 'counts', at: 'field', wish: 'field', born: YEAR * 9 - 9, hurt: 0, ill: 0, sulks: false });
  expect(lies(village(lie(life)))).toBe(true);
});
