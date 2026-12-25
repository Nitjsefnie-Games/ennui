import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { createGame, fray, fresh } from '../src/core/game.ts';
import { ALOUD, closeStory, moments, newStory, quoted, record, sayTale, type Stood } from '../src/core/chronicle.ts';
import { but, cardsHeld, cardsIn, felt, guess, habitCost, mind, nameOf, NATURAL, natural, natureCost, tedium, THOUGHT, titleOf } from '../src/core/habits.ts';
import { below } from '../src/core/rand.ts';
import { read, write } from '../src/core/save.ts';
import type { Args, Ctx, HabitDraft, Life, Pastime, Room } from '../src/core/types.ts';
import { titles } from '../src/core/vary.ts';
import type { Hamlet } from '../src/pastimes/hamlet/rules.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';
import { cameOf, newWords, oddly } from '../src/ui/habits.ts';
import { hurdle, inVain, sayHurdle, sayInVain } from '../src/ui/invain.ts';
import { playsWell } from './player.ts';
import { took } from './speed.ts';

const game = createGame(pastimes);
const DAY = 86_400;

test('the first pastime can be finished in three to six minutes', () => {
  const times = [1, 2, 3, 4, 5, 6, 7, 8].map((seed) => {
    const life = playsWell(game, game.begin(seed), 900, (l) => l.pastimes.ember!.folded);
    expect(life.pastimes.ember!.folded, `seed ${seed}`).toBe(true);
    return life.now;
  });
  console.log(times);
  for (const t of times) expect(t).toBeGreaterThan(120);
  expect(times.sort((a, b) => a - b)[4]).toBeLessThan(360);
});

test('time away gives the same life as watching', () => {
  const start = playsWell(game, game.begin(7), 200);
  let watched = start;
  for (let t = start.now; t < start.now + 5000; t += 7)
    watched = game.step(watched, { do: 'pass', to: Math.min(t + 7, start.now + 5000) });
  const away = game.step(start, { do: 'pass', to: start.now + 5000 });
  expect(away).toEqual(watched);
});

test('deeds that share what they need are asked it once for all, and count as met in their order as soon as they can be done', () => {
  const asked = { needs: 0, can: 0 };
  const needs = (s: { n: number }, ctx: Ctx) => (asked.needs += 1, s.n >= 5 && ctx.now >= 5);
  const deed = (from: number) => ({ say: 'do it', needs, can: (s: { n: number }) => (asked.can += 1, s.n >= from), act: () => true });
  const spec: Pastime<{ n: number }> = {
    id: 'shy', no: 1, name: 'Shy', v: 1, begin: () => ({ n: 0 }), beat: (s, ctx) => (s.n += 1, ctx.signal('tick'), 1),
    signals: { tick: { say: 'it ticks' } }, senses: {}, tales: {},
    deeds: { late: deed(7), first: deed(5), second: deed(5), free: { say: 'do it', can: () => true, act: () => true } },
  };
  const shy = createGame([spec] as unknown as Pastime[]);
  let life = shy.step(shy.begin(1), { do: 'pass', to: 4 });
  // Once as it opened, and once after each of four beats, in which `can` had nothing to say.
  expect(asked).toEqual({ needs: 5, can: 0 });
  life = shy.step(life, { do: 'pass', to: 8 });
  expect(Object.keys(life.firsts).filter((k) => k.startsWith('deed:'))).toEqual(['deed:shy.free', 'deed:shy.first', 'deed:shy.second', 'deed:shy.late']);
  expect(life.firsts).toMatchObject({ 'deed:shy.first': 5, 'deed:shy.second': 5, 'deed:shy.late': 7 });
});

test('what a pastime gives can be read from the moment in which it opens, also by whoever has asked for it before', () => {
  const plain = { v: 1, signals: {}, senses: {}, deeds: {}, tales: {} };
  const asks: Pastime<{ saw: string[] }> = {
    ...plain, id: 'asks', no: 1, name: 'Asks', begin: () => ({ saw: [] }),
    beat: (s, ctx) => (s.saw.push(ctx.world('lamp', 'dark')), s.saw.length === 3 && ctx.crack(), 1),
  };
  const lamp: Pastime<null> = { ...plain, id: 'lamp', no: 2, name: 'Lamp', begin: () => null, beat: () => 100, gives: { lamp: () => 'lit' } };
  const both = createGame([asks, lamp] as unknown as Pastime[]);
  const life = both.step(both.begin(1), { do: 'pass', to: 5 });
  expect((life.pastimes.asks!.s as { saw: string[] }).saw).toEqual(['dark', 'dark', 'dark', 'lit', 'lit']);
});

test('what one pastime reads of another within a moment does not depend on where a step begins', () => {
  const jar: Pastime<{ inside: { n: number } }> = {
    id: 'jar', no: 1, name: 'Jar', v: 1, begin: () => ({ inside: { n: 0 } }), beat: (_, ctx) => (ctx.folded || ctx.crack(), 10_000),
    gives: { inside: (s) => s.inside }, takes: { drop: (s, n) => { s.inside.n += n; } },
    signals: {}, senses: {}, deeds: {}, tales: {},
  };
  const spoon: Pastime<{ saw: number[] }> = {
    id: 'spoon', no: 2, name: 'Spoon', v: 1, begin: () => ({ saw: [] }),
    beat(s, ctx) {
      const inside = () => ctx.world('inside', { n: 0 }).n;
      s.saw.push(inside());
      ctx.send('drop', 1);
      s.saw.push(inside());
      return 10;
    },
    signals: {}, senses: {}, deeds: {}, tales: {},
  };
  const kitchen = createGame([jar, spoon] as unknown as Pastime[]);
  const start = kitchen.step(kitchen.begin(1), { do: 'pass', to: 5 });
  const whole = kitchen.step(start, { do: 'pass', to: 60 });
  const cut = [20, 25, 60].reduce((life, to) => kitchen.step(life, { do: 'pass', to }), start);
  expect((whole.pastimes.spoon!.s as { saw: number[] }).saw).toEqual([0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6]);
  expect(cut).toEqual(whole);
});

test('a habit that is rewritten while time passes does from then on what its new cards say', () => {
  const does = (key: string) => ({ say: key, can: () => true, act: (s: Record<string, number>) => (s[key]! += 1, true) });
  const spec: Pastime<Record<string, number>> = {
    id: 'bell', no: 1, name: 'Bell', v: 1, begin: () => ({ ring: 0, muffle: 0 }), beat: (_, ctx) => (ctx.signal('hour'), 10),
    signals: { hour: { say: 'an hour has gone' } }, senses: {}, tales: {}, deeds: { ring: does('ring'), muffle: does('muffle') },
  };
  const bells = createGame([spec] as unknown as Pastime[]);
  const habit = (key: string) => ({ name: 'x', when: { p: 'bell', key: 'hour' }, ifs: [], dos: [{ p: 'bell', key, args: {} }] });
  const start = bells.step({ ...bells.step(bells.begin(1), { do: 'pass', to: 5 }), ennui: 100, wonder: 1000 }, { do: 'write', habit: habit('ring') });
  const { id } = start.habits[0]!;
  const [life] = [...bells.along(start, [start.now + 60], undefined, [{ after: 30, input: { do: 'write', habit: { ...habit('muffle'), id } } }])];
  expect(life!.habits.map((h) => h.id)).toEqual([id]);
  expect(life!.pastimes.bell!.s).toEqual({ ring: 3, muffle: 3 });
});

test('a pastime can tell whether somebody is there', () => {
  let life = game.step(game.begin(1), { do: 'pass', to: 50 });
  const here = () => game.look(life, 'ember').here;
  expect(here()).toBe(0);
  life = game.step(life, { do: 'pass', to: 60, here: true });
  expect(here()).toBe(60);
  life = game.step(game.step(life, { do: 'pass', to: 70 }), { do: 'deed', p: 'ember', key: 'light' });
  expect(here()).toBe(70);
});

test('a pastime can tell when a habit was last written', () => {
  let life: Life = { ...game.begin(1), now: 50, ennui: 100, firsts: { 'signal:ember.smoke': 0, 'deed:ember.trim': 0 } };
  const written = () => game.look(life, 'ember').written;
  expect(written()).toBe(-1);
  const habit = { name: 'x', when: { p: 'ember', key: 'smoke' }, ifs: [], dos: [{ p: 'ember', key: 'trim', args: {} }] };
  life = game.step(life, { do: 'write', habit });
  expect(written()).toBe(50);
  // The same cards once more are the same habit.
  life = game.step({ ...life, now: 60 }, { do: 'write', habit: { ...habit, id: life.habits[0]!.id } });
  expect(written()).toBe(50);
  life = game.step({ ...life, now: 70 }, { do: 'write', habit: { ...habit, id: life.habits[0]!.id, dos: [...habit.dos, ...habit.dos] } });
  expect(written()).toBe(70);
});

test('a habit that is kept as it was has done all that it had done, and a new name is a new name and nothing else', () => {
  const whole = createGame(pastimes, twists, rooms);
  const seen = { done: 0, owed: 0, paid: 0 };
  for (const name of ['v10-pastime-1', 'v21-asked-for-and-tried', 'v25-rewritten-since', 'v27-pastime-2']) {
    const left = read(readFileSync(new URL(`./saves/${name}.json`, import.meta.url), 'utf8'), whole.pastimes).life;
    // Each has been rewritten before.
    const life: Life = { ...left, habits: left.habits.map((x) => ({ ...x, before: 4 })) };
    for (const h of life.habits) {
      const habit = structuredClone({ id: h.id, name: 'Old faithful', when: h.when, ifs: h.ifs, dos: h.dos });
      const kept = whole.step(life, { do: 'write', habit, offer: habit });
      // One that is second nature cannot be written at all.
      if (kept === life) continue;
      expect(kept, `${name}: ${h.name}`).toEqual({ ...life, habits: life.habits.map((x) => (x === h ? { ...x, name: habit.name } : x)) });
      for (const key of ['done', 'owed', 'paid'] as const) seen[key] += h[key] ? 1 : 0;
      const other = whole.step({ ...life, wonder: 1e6, ennui: 1000 }, { do: 'write', habit: { ...habit, dos: [...h.dos, ...h.dos] } }).habits.find((x) => x.id === h.id)!;
      if (h.dos.length === 1) expect([other.done, other.heard, other.made, other.before], `${name}: ${h.name}`).toEqual([0, 0, life.now, 4 + h.done]);
    }
  }
  expect(Object.values(seen).every((n) => n > 0), JSON.stringify(seen)).toBe(true);
});

test('what a deed costs is taken from a hand and from a habit alike, and it earns nothing', () => {
  const dear: Pastime<object> = {
    id: 'dear', no: 1, name: 'Dear', v: 1, begin: () => ({}), beat: (_, ctx) => { ctx.signal('due'); return 10; },
    signals: { due: { say: 'it is due' } }, senses: {}, tales: {},
    deeds: { buy: { say: 'buy it', answers: 'due', can: (_, __, ctx) => ctx.ennui >= 7, act: (_, __, ctx) => { ctx.spend(7, 'for it'); return true; } } },
  };
  const one = createGame([dear as Pastime]);
  let life: Life = { ...one.begin(1), ennui: 30 };
  for (const left of [23, 16, 9]) {
    life = one.step(life, { do: 'deed', p: 'dear', key: 'buy' });
    expect(life.ennui).toBe(left);
  }
  life = one.step(life, { do: 'form', p: 'dear', key: 'buy' });
  expect(life.habits).toHaveLength(1);
  const night = one.step({ ...life, ennui: 20 }, { do: 'pass', to: 200 });
  expect(night).toMatchObject({ ennui: 6, habits: [{ done: 2 }] });
  // Afterwards it can be read who has spent it, and on what.
  expect(night.spent.map(({ n, what, by }) => [n, what, by])).toEqual([0, 0, 0, life.habits[0]!.id, life.habits[0]!.id].map((by) => [7, 'for it', by]));
});

test('what has something new in it bores nobody and does not count towards its habit', () => {
  const book: Pastime<{ read: string[] }> = {
    id: 'book', no: 1, name: 'Book', v: 1, begin: () => ({ read: [] }), beat: (_, ctx) => { ctx.signal('due'); return 10; },
    signals: { due: { say: 'it is due' } }, senses: {}, tales: {},
    deeds: { turn: { say: 'read {what}', answers: 'due', slots: [{ name: 'what', options: () => ['a', 'b', 'c'].map((value) => ({ value, say: value })) }],
      can: () => true, dull: (s, { what }) => s.read.includes(what!), act: (s, { what }) => { s.read.push(what!); return true; } } },
  };
  const one = createGame([book as Pastime]);
  let life = one.step(one.begin(1), { do: 'pass', to: 10, here: true });
  const gains = ['a', 'b', 'c', 'a', 'b', 'c', 'c'].map((what) => {
    const { ennui } = life;
    life = one.step(life, { do: 'deed', p: 'book', key: 'turn', args: { what } });
    return life.ennui - ennui;
  });
  expect(gains).toEqual([0, 0, 0, 0, 1, 2, 3]);
  expect(life.tired['book.turn']).toBe(4);
  expect(life.watched['book.turn']!.map((x) => x.args.what)).toEqual(['b', 'c', 'a', 'b', 'c', 'c']);
});

test('what is told again is told in other words, and once all of them have been heard twice it is only counted', () => {
  const says = ['One.', 'Two.', 'Three.'];
  const dull: Pastime<object> = {
    id: 'dull', no: 1, name: 'Dull', v: 1, begin: () => ({}), beat: (_, ctx) => { ctx.tell('same', 9); return 10; },
    signals: {}, senses: {}, deeds: {}, tales: { same: { many: 'things', say: says.map((x) => () => x) } },
  };
  const one = createGame([dull as Pastime]);
  const life = one.step(one.begin(5), { do: 'pass', to: 200 });
  const heard = life.lately.filter((t) => t.w >= ALOUD).map((t) => sayTale(t, one.pastimes));
  expect(heard).toHaveLength(6);
  expect(new Set(heard.slice(0, 3)).size).toBe(3);
  for (const x of says) expect(heard.filter((y) => y === x)).toHaveLength(2);
  expect(life.story.counts['dull.same']).toBe(20);
  // How the story of it is told does not hang on who had heard it already.
  expect(life.story.best[0]!.w).toBe(0);
  const heardOf = (w: number, tale: Pastime['tales'][string]) => {
    const other = createGame([{ ...dull, beat: (_: object, ctx: Ctx) => { ctx.tell('same', w); return 10; }, tales: { same: tale } } as Pastime]);
    return other.step(other.begin(5), { do: 'pass', to: 200 }).lately.filter((t) => t.w >= ALOUD).length;
  };
  const say = says.slice(0, 2).map((x) => () => x);
  expect(heardOf(9, { many: 'things', say })).toBe(4);
  // What there are no other words for may have something new in it each time, what cannot be counted would be lost, and what is grave is said.
  expect(heardOf(9, { many: 'things', say: say.slice(0, 1) })).toBe(8);
  expect(heardOf(9, { say })).toBe(8);
  expect(heardOf(12, { many: 'things', say })).toBe(11);
});

test('doing one thing over and over is worth less and less after a while, until a habit is made of it', () => {
  const each = Array.from({ length: 20 }, (_, i) => tedium(i + 1));
  expect(each.slice(0, 7)).toEqual([0, 1, 2, 3, 4, 5, 6]);
  expect(each.slice(7)).toEqual([5, 4, 3, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1]);
});

/** The life after so many seconds with nobody there. */
const away = (life: Life, seconds: number) => game.step(game.step(game.step(life, { do: 'leave' }), { do: 'pass', to: life.now + seconds }), { do: 'return' });

test('an hour away rests a hand for what it had gone numb with, and for nothing else', () => {
  const life: Life = { ...game.begin(1), now: 10_000, here: 10_000, tired: { 'ember.light': 200, 'ember.trim': 5 } };
  const feels = (l: Life) => ['ember.light', 'ember.trim'].map((id) => felt(l, id));
  expect(feels(away(life, 3000))).toEqual([200, 5]);
  expect(feels(away(life, 3600))).toEqual([3, 5]);
  // It can go numb again, and be rested again.
  const again = { ...away(life, 3600), tired: { 'ember.light': 210 } };
  expect(feels(again)[0]).toBe(13);
  expect(feels(away(again, 3600))[0]).toBe(3);
});

test('a rested hand has the habit still on offer, for what it cost before', () => {
  const life: Life = { ...game.begin(1), now: 10_000, here: 10_000, tired: { 'ember.light': 200, 'ember.trim': 8 } };
  for (const [id, tires] of [['ember.light', 12], ['ember.trim', 3]] as const) {
    expect(habitCost(life, id, tires)).toBe(3);
    expect(habitCost(away(life, 3600), id, tires)).toBe(3);
  }
});

test('a save from before a hand could rest is read, and its hand rests like any other', () => {
  const all = createGame(pastimes, twists, rooms);
  const text = readFileSync(new URL('./saves/v7-finished.json', import.meta.url), 'utf8');
  expect(JSON.parse(text).life).not.toHaveProperty('rested');
  const { life } = read(text, all.pastimes);
  expect(life.rested).toEqual({});
  // Nor did it say what ennui had been used up for.
  expect(life.spent).toEqual([]);
  expect(felt(life, 'statute.morning')).toBe(20);
  const back = all.step(all.step(all.step(life, { do: 'leave' }), { do: 'pass', to: life.now + 3600 }), { do: 'return' });
  expect(felt(back, 'statute.morning')).toBe(3);
  expect(back.tired).toEqual(life.tired);
});

test('whoever comes home to an old save with a full head and tired of everything can pay for something within a few minutes', () => {
  const all = createGame(pastimes, twists, rooms);
  const { life } = read(readFileSync(new URL('./saves/v6-three-finished.json', import.meta.url), 'utf8'), all.pastimes);
  const worn: Life = { ...life, ennui: 0, wonder: 0, tired: Object.fromEntries(pastimes.flatMap((p) => Object.keys(p.deeds).map((key) => [`${p.id}.${key}`, 300]))) };
  let now = all.step(all.step(all.step(worn, { do: 'leave' }), { do: 'pass', to: worn.now + 8 * 3600 }), { do: 'return' });
  now = { ...now, ennui: 0 };
  expect(cardsHeld(now)).toBeGreaterThanOrEqual(mind(now));
  // One thing done by hand every ten seconds, whatever comes first of what is on offer in the village, and never the same twice running.
  let last = '';
  for (let i = 0; i < 18; i++) {
    now = all.step(now, { do: 'pass', to: now.now + 10, here: true, at: 'hamlet' });
    const offer = all.offers(now).find((o) => o.p === 'hamlet' && o.key === 'put' && JSON.stringify(o.args) !== last);
    if (!offer) continue;
    last = JSON.stringify(offer.args);
    now = all.step(now, { do: 'deed', ...offer });
  }
  expect(now.ennui).toBeGreaterThanOrEqual(20);
});

test('a habit begins with the dark that is there already', () => {
  let life = game.step(game.begin(1), { do: 'pass', to: 13 });
  while (life.pastimes.ember && (life.pastimes.ember.s as { lit: boolean }).lit) life = game.step(life, { do: 'pass', to: life.now + 1 });
  life = game.step({ ...life, ennui: 100 }, { do: 'pass', to: life.now + 3 });
  life = game.step(life, { do: 'write', habit: { name: 'x', when: { p: 'ember', key: 'dark' }, ifs: [], dos: [{ p: 'ember', key: 'light', args: {} }] } });
  expect(game.step(life, { do: 'pass', to: life.now + 2 }).habits[0]!.done).toBe(1);
});

// A life holds five of them, and what every later one ends with. What only later lives are dealt is measured in one that has as much of it as can be.
const later = pastimes.filter((p) => p.later);
const dealt = [pastimes.filter((p) => !p.later), ...(later.length > 0 ? [[...pastimes.slice(0, 2), ...later.filter((p) => !p.last), ...pastimes.slice(2)].slice(0, 5).concat(later.filter((p) => p.last))] : [])];
test.each(dealt.map((all) => [all.map((p) => p.no).join(', '), all] as const))('thirty days away catch up quickly, with pastimes %s open', (_, all) => {
  const game = createGame(all.map((p) => ({ ...p, later: false })));
  let start = playsWell(game, game.begin(3), 1500);
  // Nobody plays that long for a test: each finished pastime opens the next, and is then taken for unfinished again.
  for (const p of all.slice(Object.keys(start.pastimes).length)) {
    const deal = all.map((x) => x.id).slice(0, all.indexOf(p));
    const last = deal.at(-1)!;
    const done = { ...start, deal, pastimes: { ...start.pastimes, [last]: { ...start.pastimes[last]!, folded: true } } };
    start = playsWell(game, game.step(done, { do: 'return' }), start.now + 300);
    start.pastimes[last]!.folded = false;
  }
  expect(Object.keys(start.pastimes)).toEqual(all.map((p) => p.id));
  // A phone is about four times slower than the machine this runs on, and has two seconds.
  expect(took(`thirty days of ${all.map((p) => p.no).join(', ')}`, 500, () => game.step(start, { do: 'pass', to: start.now + 30 * DAY }))).toBeLessThan(500);
});

test('after three days with nobody there everything goes slower, until somebody comes back', () => {
  const start = playsWell(game, game.begin(3), 600);
  const days = (l: Life) => (l.pastimes.hamlet!.s as Hamlet).day;
  const later = (l: Life, to: number) => game.step(l, { do: 'pass', to });
  const one = later(start, start.now + 3 * DAY);
  const two = later(one, one.now + 3 * DAY);
  const gone = days(two) - days(one);
  expect(gone).toBeGreaterThan(0);
  expect(gone).toBeLessThan((days(one) - days(start)) / 3);
  const back = game.step(two, { do: 'return' });
  for (const p of Object.values(back.pastimes)) expect(p.next).toBeLessThanOrEqual(back.now + 1);
});

test('a hand is felt at once in a village that has been left alone', () => {
  const life = game.step(playsWell(game, game.begin(3), 600), { do: 'pass', to: 9000 });
  const days = (l: Life) => (l.pastimes.hamlet!.s as Hamlet).day;
  const later = (l: Life) => days(game.step(l, { do: 'pass', to: l.now + 600 })) - days(l);
  const touch = game.offers(life).find((o) => o.key === 'put')!;
  expect(later(life)).toBe(5);
  expect(later(game.step(life, { do: 'deed', ...touch }))).toBe(30);
});

test('a first life never opens what is kept for later ones, and one that has it open keeps it', () => {
  const [first, second, third] = pastimes as readonly [Pastime, Pastime, Pastime];
  const now = createGame([first, second, { ...third, later: true }]);
  const finish = (life: Life, id: string) => ({ ...life, pastimes: { ...life.pastimes, [id]: { ...life.pastimes[id]!, folded: true } } });
  const back = (at: typeof now, life: Life) => at.step(life, { do: 'return' });
  const done = finish(back(now, finish(now.begin(1), first.id)), second.id);
  expect(back(now, done).deal).toEqual([first.id, second.id]);
  expect(Object.keys(back(now, done).pastimes)).toEqual([first.id, second.id]);
  const open = back(createGame([first, second, third]), done);
  expect(Object.keys(open.pastimes)).toContain(third.id);
  expect(back(now, open).deal).toEqual([first.id, second.id, third.id]);
});

test('a new life opens with something said aloud', () => {
  expect(game.begin(1).lately.some((t) => t.w >= ALOUD)).toBe(true);
});

test('a life is unchanged by saving and loading it', () => {
  const life = playsWell(game, game.begin(5), 240);
  const save = { wall: 1, life, read: 100 };
  expect(read(write(save), game.pastimes)).toEqual(save);
});

test('a rule that has laid habits aside can take them up again as an old life is loaded', () => {
  const rule = (v: number): Pastime => ({
    id: 'rule', no: 9, name: 'Rule', v, begin: () => ({ aside: 1 }), beat: () => 60, signals: {}, senses: {}, deeds: {}, tales: {},
    migrations: { 1: (s, life) => { for (const h of life.habits) if (h.id === (s as { aside: number }).aside) h.on = true; return {}; } },
  });
  const [was, is] = [1, 2].map((v) => createGame([rule(v)])) as [typeof game, typeof game];
  const habit = { id: 1, name: 'x', on: false, made: 0, when: { p: 'rule', key: 'x' }, ifs: [], dos: [], wear: [], heard: 0, done: 0, calls: [] };
  const { life } = read(write({ wall: 0, life: { ...was.begin(1), habits: [habit, { ...habit, id: 2 }] } }), is.pastimes);
  expect(life.habits.map((h) => h.on)).toEqual([true, false]);
  expect(life.pastimes.rule).toMatchObject({ v: 2, s: {} });
});

test('words met since the player last looked are new, and to who never looked, or not since this was kept, none are', () => {
  const life = playsWell(game, game.begin(2), 400);
  const words = (since?: number) => newWords(game, { life, read: since }, 'ember');
  expect(words(-1).length).toBeGreaterThan(3);
  expect(words(life.now)).toEqual([]);
  const old = read(readFileSync(new URL('./saves/v3-pastime-2.json', import.meta.url), 'utf8'), game.pastimes);
  expect(newWords(game, { life: old.life, read: old.read }, 'ember')).toEqual([]);
});

test('a habit does by itself what the hand did, and never holds more than fits in mind', () => {
  const life = playsWell(game, game.begin(2), 400);
  expect(life.habits.length).toBeGreaterThan(1);
  expect(cardsHeld(life)).toBeLessThanOrEqual(mind(life));
  const later = game.step(life, { do: 'pass', to: life.now + 600 });
  expect(later.habits.some((h, i) => h.done > life.habits[i]!.done)).toBe(true);
});

test('the cards of a habit are its own: whoever goes on trying words on the sheet they were written on changes nothing in it', () => {
  const life = { ...playsWell(game, game.begin(2), 300), ennui: 100 };
  const { when, dos } = life.habits[0]!;
  const draft: HabitDraft = { name: 'mine', when: { ...when }, ifs: [], dos: structuredClone(dos) as HabitDraft['dos'] };
  const written = game.step(life, { do: 'write', habit: draft });
  expect(written.habits).toHaveLength(life.habits.length + 1);
  draft.ifs.push({ p: 'ember', key: 'wax', op: 'atLeast', v: 300 });
  draft.when.key = 'brim';
  expect(written.habits.at(-1)).toMatchObject({ when, ifs: [], dos });
});

test('a habit is named after its deed, unless the deed says how or chooses among things', () => {
  const name = (key: string, args = {}) => nameOf(game.pastimes, { when: { p: 'ember', key: 'smoke' }, dos: [{ p: key === 'put' ? 'hamlet' : 'ember', key, args }] });
  expect(name('trim')).toBe('Trim the wick');
  expect(name('put', { who: '@youngest', to: 'wood' })).toBe('Put the youngest at the Wood');
  const ember = game.pastimes.get('ember')!;
  const plain = { ...ember, deeds: { ...ember.deeds, trim: { ...ember.deeds.trim!, slots: [] } } };
  expect(nameOf(new Map([['ember', plain]]), { when: { p: 'ember', key: 'smoke' }, dos: [{ p: 'ember', key: 'trim', args: {} }] })).toBe('The wick smokes');
  const named = { ...ember, deeds: { ...ember.deeds, trim: { ...ember.deeds.trim!, called: () => 'trim it again' } } };
  expect(nameOf(new Map([['ember', named]]), { when: { p: 'ember', key: 'smoke' }, dos: [{ p: 'ember', key: 'trim', args: {} }] })).toBe('Trim it again');
});

test('a name that nobody chose goes by whoever is there, and is kept without them', () => {
  const ember = pastimes.find((p) => p.id === 'ember')!;
  const said = { ...ember, deeds: { ...ember.deeds, trim: { ...ember.deeds.trim!, called: (_: Args, s?: unknown) => `trim it for ${s ? 'Bram' : 'the first of yours'}` } } };
  const other = createGame([said]);
  const card: HabitDraft = { name: 'A new habit', when: { p: 'ember', key: 'smoke' }, ifs: [], dos: [{ p: 'ember', key: 'trim', args: {} }] };
  const life = other.begin(1);
  const kept = nameOf(other.pastimes, card);
  expect(kept).toBe('Trim it for the first of yours');
  const shown = (name: string, l?: Life) => titleOf(other.pastimes, { ...card, name }, l);
  expect(shown(kept, life)).toBe('Trim it for Bram');
  expect(shown(`${kept}, if it is late`, life)).toBe('Trim it for Bram, if it is late');
  expect(shown('Mine', life)).toBe('Mine');
  // Where nobody is yet, it says what will be so whoever comes.
  expect(shown(kept, { ...life, pastimes: {} })).toBe(kept);
  expect(shown(kept)).toBe(kept);
  const lived = { ...life, habits: [fresh({ ...card, name: kept }, 1, 0)] };
  expect([...titles(other.pastimes, lived).values()]).toEqual(['Trim it for Bram']);
  expect(other.keepable(lived).find((k) => k.kind === 'habit')!.say).toBe('Trim it for Bram');
});

test('a long story tells one thing that a habit got wrong, however often it did', () => {
  const life = game.begin(1);
  life.story = newStory(0);
  const tale = (kind: string, w: number, at: number, h = 0) => ({ at, p: 'ember', kind, d: {}, w, h, card: 1 });
  for (let at = 1; at < 200; at++) record(life, tale('blown', 10, at, 7), true);
  for (const kind of ['winter', 'thaw', 'shadow', 'night']) record(life, tale(kind, 9, 300));
  expect(moments(life.story)).toHaveLength(3);
  expect(moments(life.story).map((t) => t.kind)).toContain('blown');
});

test('a deed that stays fun for longer cannot become a habit as soon as another', () => {
  const life = { ...game.begin(1), tired: { 'ember.trim': 3 } };
  expect(habitCost(life, 'ember.trim')).toBe(8);
  expect(habitCost(life, 'ember.trim', 12)).toBe(Infinity);
  expect(habitCost({ ...life, tired: { 'ember.trim': 12 } }, 'ember.trim', 12)).toBe(3);
  // Whoever has one already knows what they are sick of.
  const made = playsWell(game, game.begin(1), 400, (l) => l.habits.some((h) => h.dos.some((d) => d.key === 'trim')));
  expect(habitCost({ ...made, tired: { 'ember.trim': 3 } }, 'ember.trim', 12)).toBe(8);
});

test('a habit made of what a hand did unasked still chooses by what a thing is, not by which one it was', () => {
  const sample = { at: 1, when: '', subject: '', args: { who: 'p1', to: 'field' }, sees: {}, fits: ['who=@youngest', 'to=field'] };
  const life = { ...game.begin(1), watched: { 'hamlet.put': [sample, sample, sample] } };
  expect(guess(life, game.pastimes.get('hamlet')!, 'put')!.dos[0]!.args).toEqual({ who: '@youngest', to: 'field' });
});

test('a story tells something of the pastime the player cares about, however little it was next to the rest', () => {
  const life = game.begin(1);
  life.story = newStory(0);
  const tale = (p: string, kind: string, w: number) => ({ at: w, p, kind, d: {}, w, h: 0, card: 0 });
  for (const t of [tale('ember', 'blown', 10), tale('ember', 'starved', 11), tale('ember', 'winter', 12), tale('hamlet', 'love', 3)]) record(life, t);
  expect(moments(life.story).map((t) => t.p)).not.toContain('hamlet');
  expect(moments(life.story, 'hamlet').map((t) => t.p)).toContain('hamlet');
});

test('of what matters the same, a story tells the later: everybody remembers how it began', () => {
  const life = game.begin(1);
  life.story = newStory(0);
  for (const [at, kind] of [[1, 'winter'], [2, 'thaw'], [3, 'shadow'], [900, 'night'], [901, 'moved'], [902, 'wall1']] as const)
    record(life, { at, p: 'ember', kind, d: {}, w: 12, h: 0, card: 0 });
  expect(moments(life.story).map((t) => t.at)).toEqual([900, 901, 902]);
});

test('a story is the same whether or not it is known where the like of a tale stood in it', () => {
  // More kinds than there is room for, so that they drive each other out, and a new story halfway.
  const kinds = Array.from({ length: 12 }, (_, i) => ({ kind: `kind${i}`, stood: { story: undefined, at: -1 } as Stood }));
  const lived = (known: boolean) => {
    const life = game.begin(1);
    for (let at = 1; at <= 900; at++) {
      if (at === 450) closeStory(life);
      const { kind, stood } = kinds[below(12, 7, at)]!;
      record(life, { at, p: 'ember', kind, d: {}, w: 1 + below(16, 8, at), h: 0, card: 0 }, false, undefined, false, 1, undefined, known ? stood : undefined);
    }
    return [...life.past, life.story];
  };
  expect(lived(true)).toEqual(lived(false));
});

test('a deed done many times in one go tires once, and is remembered as one', () => {
  const ember = game.pastimes.get('ember')!;
  const once = (goes: boolean) => {
    const drawn = createGame([{ ...ember, deeds: { ...ember.deeds, back: { say: 'draw', goes, can: () => true, act: () => true } } }]);
    const draw = (life: Life, n: number): Life => (n === 0 ? life : draw(drawn.step(life, { do: 'deed', p: 'ember', key: 'back' }), n - 1));
    const life = draw(drawn.step(draw(drawn.begin(1), 9), { do: 'pass', to: 5 }), 9);
    return [life.tired['ember.back'], life.watched['ember.back']!.length];
  };
  expect(once(true)).toEqual([2, 2]);
  expect(once(false)).toEqual([18, 6]);
});

test('a card is worn when it says something else than it used to, a deed only when it comes to less', () => {
  const at = (base: number, now: number) => ({ n: 12, base, now });
  const habit = { ifs: [{ p: 'ember', key: 'wick', op: 'under' as const, v: 1 }], wear: [at(1000, 600), at(1000, 400)] };
  expect([fray(habit, 0), fray(habit, 1)]).toEqual([1, 2]);
  const better = { ...habit, wear: [at(400, 1000), at(400, 1000)] };
  expect([fray(better, 0), fray(better, 1)]).toEqual([2, 0]);
});

test('what is second nature takes no room, cannot be changed, and rests when it is broken and there is no room', () => {
  const life = playsWell(game, game.begin(3), 600);
  const h = life.habits[0]!;
  const nature = (l: Life, on: boolean) => game.step(l, { do: 'nature', id: h.id, on });
  h.done = NATURAL - 1;
  life.ennui = 50;
  expect(nature(life, true)).toBe(life);
  h.done = NATURAL;
  const second = nature(life, true);
  expect(second.ennui).toBe(0);
  expect(cardsHeld(second)).toBe(cardsHeld(life) - cardsIn(h));
  expect(natureCost(second)).toBe(100);
  expect(game.step(second, { do: 'rest', id: h.id, on: false })).toBe(second);
  expect(game.step(second, { do: 'write', habit: { ...h, ifs: [] } })).toBe(second);
  expect(nature(second, false).habits[0]!.on).toBe(true);
  second.wonder = 0;
  expect(nature(second, false).habits[0]!.on).toBe(false);
});

test('what is quoted inside something quoted has other marks', () => {
  expect(quoted('“Say “fire come” II” does it better than “Dig”.')).toBe('“Say ‘fire come’ II” does it better than “Dig”.');
});

test('a place that is dealt to nobody opens for whoever comes upon it, hears of what habits do, and is no part of the deal', () => {
  const place: Room<{ n: number }> = {
    id: 'place', no: -9, name: 'Place', v: 1, rule: '', found: (still) => still >= 60, begin: () => ({ n: 0 }), beat: () => 60,
    did(s, { h }) { if (h) s.n += 1; }, signals: {}, senses: {}, deeds: {}, tales: {},
  };
  const game = createGame(pastimes, [], [place as unknown as Room]);
  const start = playsWell(game, game.begin(4), 400);
  const pass = (life: Life, still: number, here = true, seconds = 10) => game.step(life, { do: 'pass', to: life.now + seconds, here, still });
  expect(pass(start, 59).pastimes.place).toBeUndefined();
  expect(pass(start, 60, false).pastimes.place).toBeUndefined();
  const found = pass(start, 60);
  expect(found.deal).toEqual(start.deal);
  const did = (l: Life) => l.habits.reduce((n, h) => n + h.done, 0);
  const later = pass(found, 0, true, 300);
  expect(did(later)).toBeGreaterThan(did(found));
  expect((later.pastimes.place!.s as { n: number }).n).toBe(did(later) - did(found));
});

test('a habit that is called again and again and never does anything knows which card is in its way, and what that saw', () => {
  const odd: Pastime<object> = {
    id: 'odd', no: 1, name: 'Odd', v: 1, begin: () => ({}), beat: (_, ctx) => { ctx.signal('due'); return 10; },
    signals: { due: { say: 'it is due' } }, senses: { sheep: { say: 'the number of sheep', read: () => 3, steps: [1, 5] } }, tales: {},
    deeds: { count: { say: 'count them', can: () => true, act: () => true } },
  };
  const one = createGame([odd as Pastime]);
  const met = { 'signal:odd.due': 0, 'sense:odd.sheep': 0, 'deed:odd.count': 0 };
  const habit = { name: 'x', when: { p: 'odd', key: 'due' }, ifs: [{ p: 'odd', key: 'sheep', op: 'atLeast' as const, v: 5 }], dos: [{ p: 'odd', key: 'count', args: {} }] };
  const start = one.step({ ...one.begin(1), ennui: 100, firsts: met }, { do: 'write', habit });
  expect(inVain(start, start.habits[0]!)).toBe(false);
  const life = one.step(start, { do: 'pass', to: 300 });
  const [x] = life.habits;
  expect(inVain(life, x!)).toBe(true);
  expect(hurdle(x!)).toBe(1);
  expect(sayHurdle(one, { life, why: { at: () => undefined } as never }, x!)).toBe('It only does it if the number of sheep is at least 5. The last time it was 3.');
  // One that is only ever stopped by what it is to do says so as well.
  const deeds = { count: { ...odd.deeds.count!, can: () => false } };
  const two = createGame([{ ...odd, deeds } as Pastime]);
  const stuck = two.step(two.step({ ...two.begin(1), ennui: 100, firsts: met }, { do: 'write', habit: { ...habit, ifs: [] } }), { do: 'pass', to: 300 });
  expect(inVain(stuck, stuck.habits[0]!)).toBe(true);
  expect(sayHurdle(two, { life: stuck, why: { at: () => undefined } as never }, stuck.habits[0]!)).toBe('The last time it could not count them.');
});

test('a habit that nobody could ever pay for says so after three calls, and one that is seldom called after some minutes', () => {
  const life = game.begin(1);
  const short = 'It could not be done, because it takes 32 ennui to tell all of Dov, and there was less than that.';
  const calls = [100, 200, 300].map((at) => ({ at, card: 1 }));
  const x = { ...fresh({ name: 'x', when: { p: 'ember', key: 'dark' }, ifs: [], dos: [{ p: 'ember', key: 'light', args: {} }] }, 1, 0), heard: 3, calls };
  const session = (...said: (string | undefined)[]) => ({ life: { ...life, now: 400, habits: [x] }, left: undefined, why: { at: (_: number, at: number) => said[at / 100 - 1] } }) as unknown as Parameters<typeof sayInVain>[0];
  const poor = session(short, short, short);
  expect(inVain(poor.life, x, poor)).toBe(true);
  expect(sayInVain(poor, x)).toBe('called 3 times, and each time there was less than the 32 ennui it takes');
  expect(sayInVain(poor, { ...x, heard: 9 })).toBe('called 9 times, and lately each time there was less than the 32 ennui it takes');
  // Two times are bad luck, another reason is another matter, and what has been paid for once was worth waiting for.
  for (const other of [session(short, short, 'Nobody was there.'), session(undefined, short, short)]) expect(inVain(other.life, x, other)).toBe(false);
  expect(inVain(poor.life, { ...x, heard: 2, calls: calls.slice(1) }, poor)).toBe(false);
  expect(inVain(poor.life, { ...x, done: 1 }, poor)).toBe(false);
  // Without any of that it takes as long as it takes to know.
  const seldom = (now: number, heard: number) => inVain({ ...life, now }, { ...x, heard });
  expect([seldom(700, 8), seldom(500, 8), seldom(700, 7), seldom(100, 24)]).toEqual([true, false, false, true]);
});

test('a habit is worth asking why for a while after nothing came of it, or something went wrong, and not when a card of its own held it back', () => {
  const life = game.begin(1);
  const h = { ...fresh({ name: 'x', when: { p: 'ember', key: 'dark' }, ifs: [{ p: 'ember', key: 'wax', op: 'atLeast', v: 100 }], dos: [{ p: 'ember', key: 'light', args: {} }] }, 1, 0) };
  const wonders = (card: number, ago: number, lately: Life['lately'] = []) => oddly(game, { ...life, now: 500, lately }, { ...h, calls: [{ at: 500 - ago, card }] });
  expect(wonders(2, 10)).toBeDefined();
  expect(wonders(2, 200)).toBeUndefined();
  expect(wonders(1, 10)).toBeUndefined();
  expect(wonders(0, 10)).toBeUndefined();
  expect(wonders(0, 10, [{ at: 490, p: 'ember', kind: 'drowned', d: {}, w: 5, h: 1, card: 2 }])).toBeDefined();
});

test('a hand that was right with what takes a thought has as much of that each time, and none of what it has done before', () => {
  const quiz: Pastime<object> = {
    id: 'quiz', no: 1, name: 'Quiz', v: 1, begin: () => ({}), beat: (_, ctx) => { ctx.signal('due'); return 10; },
    signals: { due: { say: 'it is due' } }, senses: {}, tales: {},
    deeds: { say: { say: 'say {what}', answers: 'due', thought: true, slots: [{ name: 'what', options: () => ['no', 'yes'].map((value) => ({ value, say: value })) }], can: () => true, act: (_, { what }) => what === 'yes' } },
  };
  const one = createGame([quiz as Pastime]);
  let life = one.step(one.begin(1), { do: 'pass', to: 10, here: true });
  const gains = ['yes', 'yes', 'no', 'no', 'yes'].map((what) => {
    const { ennui } = life;
    life = one.step(life, { do: 'deed', p: 'quiz', key: 'say', args: { what } });
    return life.ennui - ennui;
  });
  expect(gains).toEqual([THOUGHT, THOUGHT, 0, 0, THOUGHT]);
  // A habit has none of it.
  const habit = fresh({ name: '', when: { p: 'quiz', key: 'due' }, ifs: [], dos: [{ p: 'quiz', key: 'say', args: { what: 'yes' } }] }, 1, 0);
  expect(one.step({ ...life, habits: [habit] }, { do: 'pass', to: 100 }).ennui).toBe(life.ennui);
});

test('a card can ask about the habit that it is on, also when it says no', () => {
  const seen: number[] = [];
  const mirror: Pastime<object> = {
    id: 'mirror', no: 1, name: 'Mirror', v: 1, begin: () => ({}), beat: (_, ctx) => { ctx.signal('look'); return 10; },
    signals: { look: { say: 'somebody looks' } }, tales: {}, senses: { who: { say: 'who it is', read: (_, ctx) => (seen.push(ctx.habit), ctx.habit), steps: [2] } },
    deeds: { nod: { say: 'nod', can: (_, __, ctx) => (seen.push(-ctx.habit), true), act: () => true } },
  };
  const one = createGame([mirror as Pastime]);
  const habits = [1, 2].map((id) => fresh({ name: '', when: { p: 'mirror', key: 'look' }, ifs: [{ p: 'mirror', key: 'who', op: 'atLeast', v: 2 }], dos: [{ p: 'mirror', key: 'nod', args: {} }] }, id, 0));
  const begun = one.begin(1);
  // As it opens it is asked what a hand could do.
  seen.length = 0;
  const life = one.step({ ...begun, habits }, { do: 'pass', to: 1 });
  expect(seen).toEqual([1, 2, -2]);
  expect(life.habits.map((h) => h.done)).toEqual([0, 1]);
  expect(one.look(life, 'mirror').habit).toBe(0);
});

test('what can become second nature is the habit that has acted most, of those that act and are not it already', () => {
  const life = game.begin(1);
  const h = (id: number, done: number, more: object = {}) => ({ ...fresh({ name: `h${id}`, when: { p: 'ember', key: 'dark' }, ifs: [], dos: [{ p: 'ember', key: 'light', args: {} }] }, id, 0), done, ...more });
  const habits = [h(1, NATURAL), h(2, NATURAL + 5), h(3, 200, { on: false }), h(4, 200, { nature: true as const })];
  expect(natural({ ...life, habits })?.id).toBe(2);
  expect(natural({ ...life, habits: [h(1, NATURAL - 1)] })).toBeUndefined();
});

test('a habit that did as it was told says what went wrong after it, until it was called again', () => {
  const life: Life = { ...game.begin(1), now: 500, lately: [{ at: 140, p: 'ember', kind: 'drowned', d: {}, way: 0, w: 5, h: 1, card: 1 }] };
  const calls = [{ at: 100, card: 0 }, { at: 130, card: 0 }, { at: 200, card: 0 }];
  expect(calls.map((c) => cameOf(game, life, { id: 1, calls }, c))).toEqual([undefined, 'Too much tallow. The flame drowned in its supper.', undefined]);
  expect(cameOf(game, life, { id: 2, calls }, calls[1]!)).toBeUndefined();
});

test('what a place has before it can be had but for one thing, goes along with the life, and leaves the first as it was', () => {
  const life = playsWell(game, game.begin(1), 100);
  const ctx = game.look(life, 'ember');
  const other = but(but(ctx, { habit: 7 }), { subject: 'x', habit: 8 });
  expect([other.habit, other.subject, other.now, other.here, other.ennui]).toEqual([8, 'x', life.now, ctx.here, life.ennui]);
  expect([ctx.habit, ctx.subject]).toEqual([0, '']);
  // An object that stands behind another makes all that read any of its kind slow from then on.
  expect(Object.getPrototypeOf(other)).toBe(Object.getPrototypeOf(ctx));
});

/** A well at which something happens every ten seconds, by turns, with somebody who may draw, and a place that belongs to no page. */
const water: Pastime<{ drew: number[]; who: string[] }> = {
  id: 'well', no: 1, name: 'Well', v: 1, begin: () => ({ drew: [], who: [] }), beat: (_, ctx) => (ctx.signal(ctx.now % 20 < 10 ? 'look' : 'drip', `b${ctx.now}`), ctx.signal('calm'), 10),
  signals: { look: { say: 'somebody looks' }, drip: { say: 'it drips' }, splash: { say: 'it splashes' }, calm: { say: 'all is well', quiet: true } }, tales: {},
  senses: { deep: { say: 'the water', read: () => 3, steps: [1, 2, 3] } },
  deeds: { draw: { say: 'draw', can: () => true, act: (s, _, ctx) => (s.drew.push(ctx.now), s.who.push(ctx.subject), ctx.signal('splash'), true) } },
};
const hatch: Room<{ n: number }> = {
  id: 'hatch', no: -1, name: 'Hatch', v: 1, rule: '', always: true, found: () => true, begin: () => ({ n: 0 }), beat: () => 1000, senses: {}, deeds: {}, tales: {},
  signals: { rest: { say: 'nobody else sees to it', quiet: true, otherwise: true } },
};
const yardWith = (...all: string[]): Life => {
  // Such a place opens as soon as somebody is there.
  const life = wells.step(wells.begin(1), { do: 'pass', to: 1, here: true });
  return { ...life, story: newStory(1), habits: all.map((when, i) => fresh({ name: when, when: { p: when === 'rest' ? 'hatch' : 'well', key: when }, ifs: [], dos: [{ p: 'well', key: 'draw', args: {} }] }, 50 + i, 0)) };
};
const wells = createGame([water as unknown as Pastime], [], [hatch as unknown as Room]);
const wellOf = (life: Life) => life.pastimes.well!.s as { drew: number[]; who: string[] };

test('whoever waits for what nobody else sees to is asked about just that, and only then', () => {
  const alone = wells.step(yardWith('rest'), { do: 'pass', to: 60 });
  // What is quiet is no trouble, and nobody is asked about it.
  expect(wellOf(alone).drew).toHaveLength(5);
  // It is about the same as what had come.
  expect(wellOf(alone).who).toEqual(wellOf(alone).drew.map((t) => `b${t}`));
  // What came of that at once is not brought to them again, or they would be after themselves all night.
  expect(alone.story.unanswered).toEqual({ 'well.splash': 5 });
  const life = yardWith('look', 'rest');
  const both = wells.step(life, { do: 'pass', to: 60 });
  // Of what the other one does it is asked, as of all else.
  expect(both.habits.map((x) => x.done)).toEqual([2, 5]);
  expect(both.story.unanswered).toEqual({ 'well.splash': 5 });
  // One that lets it pass has not seen to it.
  const held = wells.step({ ...life, habits: life.habits.map((x, i) => (i === 1 ? { ...x, ifs: [{ p: 'well', key: 'deep', op: 'under' as const, v: 0 }], wear: [...x.wear, ...x.wear] } : x)) }, { do: 'pass', to: 60 });
  expect(held.story.unanswered).toEqual({ 'well.drip': 3, 'well.splash': 2 });
});
