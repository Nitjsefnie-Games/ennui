import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { again } from '../src/core/again.ts';
import { createGame, fresh, type Witness } from '../src/core/game.ts';
import { read } from '../src/core/save.ts';
import type { HabitDraft, Life, Tale } from '../src/core/types.ts';
import { BREAD, ebbs, ending, hamlet, isAble, leaving, mayStand, rooted, THIN, WORN, type Hamlet, type Person, type Place } from '../src/pastimes/hamlet/rules.ts';
import { shortAt } from '../src/pastimes/hamlet/short.ts';
import { signOf } from '../src/pastimes/hamlet/signs.ts';
import { hamletView } from '../src/pastimes/hamlet/view.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';
import { guilty, harmsIn } from '../src/ui/harm.ts';
import { Minutes } from '../src/ui/minutes.ts';

/** What comes to an end slowly in pastime 2 is said while something can still be done about it. */

const game = createGame(pastimes, twists, rooms);
const text = (name: string) => readFileSync(new URL(`./saves/${name}.json`, import.meta.url), 'utf8');
const saved = (name: string): Life => read(text(name), game.pastimes).life;
const village = (life: Life) => life.pastimes.hamlet!.s as Hamlet;
const DAY = 20;
const day = (life: Life, witness?: Witness): Life => game.step(life, { do: 'pass', to: life.now + DAY, here: true, at: 'hamlet' }, witness);
const toldOn = (was: Life, now: Life): Tale[] => now.lately.filter((t) => t.at > was.now && t.p === 'hamlet');
const put = (key: string, whom: readonly string[], to: string): HabitDraft => ({ name: key, when: { p: 'hamlet', key }, ifs: [], dos: whom.map((who) => ({ p: 'hamlet', key: 'put', args: { who, to } })) });
const having = (life: Life, ...drafts: readonly HabitDraft[]): Life => ({ ...life, habits: [...life.habits, ...drafts.map((x, i) => fresh(x, life.nextHabit + i, life.now))], nextHabit: life.nextHabit + drafts.length });
const folk = (s: Hamlet) => s.people.filter((p) => p.trait !== 'goat');

/** Six grown people in the middle of spring, of whom three have a week left, two are a couple, and nobody has had a child for long. */
function six(grain: number, soil = 1000): Life {
  const life = structuredClone({ ...saved('v12-pastime-2'), habits: [], taken: [] });
  const s = village(life);
  s.people = folk(s).filter((p) => p.name !== s.soul).slice(0, 6);
  expect(s.people).toHaveLength(6);
  Object.assign(s, { day: 24 * 9 + 6, grain, fuel: 800, soil, tired: false, short: { grain: false, winter: false, fuel: false, heads: false, soil: false }, choice: '', waits: '', cough: 9999, lost: [], bucket: { ...s.bucket, at: '', whose: '' }, without: { who: '', days: 0, hand: false }, holy: '', word: { who: 0, given: false, till: 9999 } });
  s.people.forEach((p, i) => Object.assign(p, { born: s.day - (i < 3 ? 25 : 10), till: s.day + (i < 3 ? 8 : 25), trait: 'counts', wish: 'field', at: 'wood', since: s.day - 5, knows: 0, lesson: 0, love: 0, hate: 0, ill: 0, hurt: 0, sulks: false, kept: false, held: 0, moved: 0, had: 0, asked: 0, parents: [], by: 0, dugTill: -1, leftBy: 0, warned: false }));
  const [, , , a, b] = s.people as [Person, Person, Person, Person, Person];
  [a.love, b.love] = [b.id, a.id];
  return life;
}

test('that nobody has a child any more is so while there is not bread enough for one, or nobody to have one, and some are about to go', () => {
  const s = village(six(6 * BREAD));
  expect(leaving(s)).toBe(3);
  expect(ebbs(s)).toBe('bread');
  const lacks = (x: Hamlet) => hamlet.fares!.lacks!(x).map((l) => l.key);
  expect(lacks(s)).toContain('children');
  // The Field, where that leads, says the same.
  expect(shortAt(s, 'field', 700, 0)!.join(' ')).toMatch(/Nobody has a child/);
  const rich = { ...s, grain: 800 };
  expect(ebbs(rich)).toBeUndefined();
  expect(ebbs({ ...rich, people: s.people.map((p) => ({ ...p, love: 0 })) })).toBe('apart');
  expect(lacks(rich)).not.toContain('children');
  expect(ebbs({ ...s, people: s.people.map((p) => ({ ...p, till: s.day + 20 })) })).toBeUndefined();
  expect(ebbs({ ...s, people: [...s.people, { ...s.people[0]!, id: 9999, born: s.day - 1, till: s.day + 28, parents: [1, 2] }] })).toBeUndefined();
  // It is news on a morning when that is over.
  expect(hamlet.fares!.mended!(s, { ...rich, people: [...s.people, { ...s.people[0]!, id: 9999, born: s.day, parents: [1, 2] }] })).toContain('They have children again.');
});

test('it is said at once and aloud while all of them are there still, and then once a week, and a habit hears of it', () => {
  let life = having(six(100), put('ebb', ['@youngest'], 'field'));
  const id = life.habits[0]!.id;
  const said: { day: number; w: number; quiet: boolean; heads: number }[] = [];
  for (let i = 0; i < 8; i++) {
    const next = day(life);
    for (const t of toldOn(life, next)) if (t.kind === 'ebb') said.push({ day: i, w: t.w, quiet: !!t.quiet, heads: folk(village(next)).length });
    life = next;
  }
  expect(said[0]).toMatchObject({ quiet: false, heads: 6 });
  expect(said[0]!.w).toBeGreaterThanOrEqual(12);
  expect(said[0]!.day).toBeLessThan(3);
  expect(said.length).toBeLessThan(4);
  const h = life.habits.find((x) => x.id === id)!;
  expect(h.heard).toBe(said.length);
  expect(h.done).toBeGreaterThan(0);
  for (const key of ['signal:hamlet.ebb', 'sense:hamlet.cradle']) expect(life.firsts).toHaveProperty([key]);
});

/** Everybody who can, up to six in every ten, goes to where there is something to eat. */
function toWork(life: Life): Life {
  const s = village(life);
  const to: Place = s.day % 24 >= 18 ? 'wood' : 'field';
  let n = Math.ceil(s.people.length * 0.6) - s.people.filter((p) => p.at === to && isAble(s, p)).length;
  for (const p of s.people.filter((x) => isAble(s, x) && !rooted(x) && x.name !== s.soul && mayStand(s, x, to)).sort((a, b) => b.till - a.till))
    if (n-- > 0) life = game.step(life, { do: 'deed', p: 'hamlet', key: 'put', args: { who: `p${p.id}`, to } });
  return life;
}
test('whoever hears it can turn it round by hand, and so can a habit: there are more children in the year after it', () => {
  const year = (life: Life, hand = false): number => {
    let n = 0;
    if (hand) life = toWork(life);
    for (let i = 0; i < 24; i++) {
      const next = day(life);
      n += toldOn(life, next).filter((t) => t.kind === 'born').length;
      life = hand && village(next).day % 24 === 0 ? toWork(next) : next;
    }
    return n;
  };
  const all = { nothing: 0, hand: 0, habit: 0, times: 0 };
  for (const name of ['v12-pastime-2', 'v8-pastime-2', 'v5-pastime-2']) {
    let life = saved(name);
    for (let i = 0; i < 100; i++) {
      const next = day(life);
      if (toldOn(life, next).some((t) => t.kind === 'ebb' && t.w >= 12)) {
        all.times += 1;
        all.nothing += year(next);
        all.hand += year(next, true);
        all.habit += year(having(next, put('ebb', ['hill', 'watch', 'chandlery', 'school', 'shrine'].map((x) => `@from-${x}`), 'field')));
      }
      life = next;
    }
  }
  expect(all.times).toBeGreaterThan(5);
  expect(all.hand).toBeGreaterThan(all.nothing * 1.4);
  expect(all.habit).toBeGreaterThan(all.nothing * 1.2);
});

test('where there is bread enough no habit is blamed for it', () => {
  const life = six(900);
  for (const p of village(life).people) Object.assign(p, { love: 0, hate: 9999, leftBy: 7, dugTill: village(life).day - 4 });
  const next = day(life);
  expect(toldOn(life, next).filter((t) => t.kind.startsWith('ebb')).map((t) => [t.kind, t.h])).toEqual([['ebb-apart', 0]]);
});

test('whoever asks why nobody has a child hears about what the line speaks of: who has taken the bread, or else the soup', () => {
  const life = having(six(0), put('wish', ['@it'], '@wish'), { name: 'soup', when: { p: 'hamlet', key: 'scant' }, ifs: [], dos: [{ p: 'hamlet', key: 'thin', args: {} }] });
  const [sent, soup] = life.habits as [Life['habits'][number], Life['habits'][number]];
  const asked = (taken: boolean, without: Partial<Hamlet['without']>) => {
    const x = structuredClone(life);
    const s = village(x);
    if (taken) for (const p of s.people) Object.assign(p, { leftBy: sent.id, dugTill: s.day - 6 });
    Object.assign(s.without, { who: 'all', ...without });
    const { h, d } = toldOn(x, day(x)).find((t) => t.kind === 'ebb')!;
    return [h, d.all];
  };
  const [byHabit, byHand] = [{ hand: false, by: soup.id, made: soup.made }, { hand: true, by: 0 }];
  expect([asked(true, byHabit), asked(true, byHand)]).toEqual([[sent.id, undefined], [sent.id, undefined]]);
  expect([asked(false, byHabit), asked(false, byHand)]).toEqual([[soup.id, 1], [0, 1]]);
});

test('a night counts it, so that a habit can be tried on it', () => {
  const life = saved('v12-pastime-2');
  let night;
  for (night of again(game, life, life.habits, life.now + 8 * 3600));
  expect(night!.counts['hamlet.ebb']).toBeGreaterThan(0);
  expect(hamlet.tales.ebb!.many).toBeTruthy();
});

/** Lives so many days with these habits, and says which of them had a hand in what is lacking by then. */
function whose(life: Life, days: number, key: string, writes?: HabitDraft): string[] {
  const minutes = new Minutes();
  for (let i = 0; i < days; i++) {
    for (const input of [...(writes && i === 0 ? [{ do: 'write', habit: writes } as const] : []), { do: 'pass', to: life.now + DAY, here: true, at: 'hamlet' } as const]) {
      const next = game.step(life, input);
      expect(next).not.toBe(life);
      minutes.note(life, input, next);
      life = next;
    }
  }
  const harm = harmsIn(game, life, 'hamlet').find((x) => x.key === key)!;
  expect(harm).toBeDefined();
  const asking = guilty(game, minutes.upTo(life)!, life.habits, harm);
  let next = asking.next();
  while (!next.done) next = asking.next();
  return next.value.map((x) => x.h.name);
}
test('a habit has a hand in it only where it would have gone otherwise without it', () => {
  /** Six in the Field, on the day before the snow. */
  const autumn = (grain: number): Life => {
    const life = six(grain);
    Object.assign(village(life), { day: 24 * 9 + 17, fuel: 900 });
    for (const p of village(life).people) Object.assign(p, { at: 'field', born: village(life).day - 8, till: village(life).day + 28 });
    return life;
  };
  const snow = put('snow', ['@from-field', '@from-field'], 'wood');
  // The Field is shut, so nobody is missed there for as long as the snow lies.
  let life = having(autumn(120), snow);
  for (let i = 0; i < 5; i++) life = day(life);
  expect(life.habits[0]!.done).toBeGreaterThan(0);
  expect(hamlet.fares!.lacks!(village(life)).map((x) => x.key)).toContain('grain');
  expect(harmsIn(game, life, 'hamlet')).toEqual([]);
  // Whoever sends all of them away on the first day of spring has emptied it.
  const thaw = put('thaw', Array(6).fill('@from-field'), 'hill');
  life = autumn(200);
  Object.assign(village(life), { day: 24 * 10 - 1, open: ['field', 'wood', 'hill'] });
  expect(whose(having(life, thaw), 7, 'grain')).toEqual(['thaw']);
});

test('one that was written only just now is asked about like the others, and nobody else is named in its place', () => {
  const life = having({ ...six(200), ennui: 100 }, put('thaw', ['@from-field'], 'hill'));
  Object.assign(village(life), { day: 24 * 10 - 1, open: ['field', 'wood', 'hill'] });
  for (const p of village(life).people) Object.assign(p, { at: 'field', born: village(life).day - 8, till: village(life).day + 28 });
  // The first one sends one of them away, and the new one all the others.
  expect(whose(life, 8, 'grain', { ...put('thaw', Array(6).fill('@from-field'), 'wood'), name: 'new' })).toEqual(['new']);
});

test('several who only together brought it about are named together', () => {
  // On a soil like that three who would rather be elsewhere are too few to feed six.
  const life = six(62, WORN);
  Object.assign(village(life), { day: 24 * 10 - 1, open: ['field', 'wood', 'hill', 'school'] });
  village(life).people.forEach((p, i) => Object.assign(p, { at: 'field', wish: 'wood', since: i, born: village(life).day - 8, till: village(life).day + 28 }));
  const three = ['@from-field', '@from-field', '@from-field'];
  const drafts = [put('thaw', three, 'hill'), { ...put('thaw', three, 'school'), name: 'other' }];
  expect(whose(having(life, ...drafts), 6, 'grain').sort()).toEqual(['other', 'thaw']);
  // To leave out one of the two would not have been enough.
  for (const one of drafts) expect(whose(having(life, one), 6, 'grain')).toEqual([one.name]);
});

test('whoever is the last to know something is told of while they are alive', () => {
  let [lost, unsaid] = [0, 0];
  // In one life alone it is one in eight or two in five, by chance.
  for (let n = 0; n < 4; n++) {
    let life = saved('v12-pastime-2');
    life = { ...life, seed: life.seed + n };
    const warned = new Set<string>();
    for (let i = 0; i < 150; i++) {
      const next = day(life);
      for (const t of toldOn(life, next)) {
        if (t.kind === 'last') warned.add(String(t.d.who));
        if (!t.kind.startsWith('lost') || t.d.away) continue;
        lost += 1;
        if (!warned.has(String(t.d.who))) unsaid += 1;
      }
      life = next;
    }
  }
  expect(lost).toBeGreaterThan(20);
  // Hunger and a cough can take somebody sooner than anybody could know.
  expect(unsaid / lost).toBeLessThan(0.33);
});

test('the page says who is the last to know something only while that would be missed, something can be done about it and nothing is lacking', () => {
  const life = six(800);
  const s = village(life);
  Object.assign(s, { open: ['field', 'wood', 'chandlery', 'hill'], gone: {} });
  const [a, b] = s.people as [Person, Person];
  const says = () => { const x = ending(s); return typeof x?.of === 'object' ? x.of.name : x?.of; };
  Object.assign(a, { knows: 1, till: s.day + 14 });
  expect(says()).toBe(a.name);
  expect(hamletView.describe(life)).toContain(ending(s)!.say);
  // One thing at a time.
  expect(ending({ ...s, grain: 0 })).toBeUndefined();
  // The sign beside their head stays all the same, and says what it is.
  expect(signOf({ ...s, grain: 0 }, a)).toMatchObject({ mark: '…', says: expect.stringMatching(/nobody else knows how to make candles\. \S+ stands beside them, and has not begun with it/) });
  // Whoever stands there by themselves has nobody to tell it to.
  const was = a.at;
  a.at = 'hill';
  expect(signOf(s, a)?.says).toMatch(/Nobody is learning it/);
  a.at = was;
  // Somebody is learning it.
  b.lesson = 1;
  expect(says()).toBeUndefined();
  expect(signOf(s, a)).toBeUndefined();
  b.lesson = 0;
  // Nobody else could be there.
  expect(ending({ ...s, people: s.people.map((p) => (p === a ? p : { ...p, hurt: s.day + 3 })) })).toBeUndefined();
  // It has been there for long enough.
  a.till = s.day + 9;
  expect(says()).toBeUndefined();
  expect(signOf(s, a)).toBeUndefined();
  expect(signOf(s, a, 'last')?.mark).toBe('…');
  // When winter comes can be read on the Hill by whoever wants to know. Without a Hill it is gone for good, unless somebody has found it twice.
  Object.assign(a, { knows: 4, till: s.day + 14 });
  expect(says()).toBeUndefined();
  s.open = ['field', 'wood', 'chandlery'];
  expect(says()).toBe(a.name);
  s.gone = { calendar: 1 };
  expect(says()).toBeUndefined();
});

test('nobody stands on the page as the last to know something for longer than a few days, nor most of the time', () => {
  let life = saved('v10-pastime-2');
  let [looks, run, was] = [0, 0, ''];
  for (let i = 0; i < 150; i++) {
    life = day(life);
    const now = ending(village(life));
    const say = typeof now?.of === 'object' ? now.say : '';
    if (say) looks += 1;
    run = say && say === was ? run + 1 : 1;
    was = say;
    if (say) expect(run).toBeLessThanOrEqual(5);
  }
  expect(looks).toBeGreaterThan(0);
  expect(looks).toBeLessThan(50);
});

test('that the soil gives less is said long before it is worn out, once, and which habit has sent too many, if one has', () => {
  const dig = (by: number): Life => {
    const life = six(900, 830);
    village(life).day = 24 * 9 + 1;
    for (const p of village(life).people) Object.assign(p, { at: 'field', by, till: village(life).day + 28 });
    return life;
  };
  for (const [by, blamed] of [[0, 0], [7, 7]] as const) {
    let life = dig(by);
    const said: { t: Tale; soil: number }[] = [];
    for (let i = 0; i < 14; i++) {
      const next = day(life);
      for (const t of toldOn(life, next)) if (t.kind === 'thins') said.push({ t, soil: village(next).soil });
      life = next;
    }
    expect(said).toHaveLength(1);
    expect(said[0]!.soil).toBeLessThan(THIN);
    expect(said[0]!.soil).toBeGreaterThan(WORN + 200);
    expect(said[0]!.t.h).toBe(blamed);
    expect(ending(village(life))?.of).toBe('field');
    expect(life.firsts).toHaveProperty(['signal:hamlet.thins']);
  }
});

test('a village from before anybody said that it was getting quiet goes on, and is told of it', () => {
  const old = JSON.parse(text('v12-pastime-2')).life.pastimes.hamlet;
  expect(old.v).toBe(12);
  expect(old.s.short).toEqual({ grain: true, fuel: false });
  let life = saved('v12-pastime-2');
  expect(village(life).short).toEqual({ grain: true, winter: false, fuel: false, heads: false, soil: old.s.soil < THIN });
  expect(village(life).people.map((p) => p.dugTill)).toEqual(old.s.people.map(() => -1));
  let told = 0;
  for (let i = 0; i < 60; i++) {
    const next = day(life);
    told += toldOn(life, next).filter((t) => t.kind === 'ebb').length;
    life = next;
  }
  expect(told).toBeGreaterThan(0);
});
