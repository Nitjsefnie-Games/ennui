import { readFileSync } from 'node:fs';
import { afterEach, expect, test, vi } from 'vitest';
import { again, judge } from '../src/core/again.ts';
import { sayTale } from '../src/core/chronicle.ts';
import { createGame, fresh } from '../src/core/game.ts';
import { backFor, cardsHeld, cardsIn, habitCost, mind, NATURAL, REST, roomFor } from '../src/core/habits.ts';
import { comesAgain, GOES, gone, goneThrough, isOver, learning, MEMORIES, placesIn } from '../src/core/lives.ts';
import { read, write } from '../src/core/save.ts';
import type { Habit, HabitDraft, Input, Keepsake, Life, Pastime, Tale, Twist } from '../src/core/types.ts';
import { nameVariant, takenBy, variants } from '../src/core/vary.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { rivals, telling } from '../src/ui/family.ts';
import { goThrough, keyOf } from '../src/ui/worth.ts';
import { before, childOf, type Children } from '../src/twists/children.ts';
import type { Foretold } from '../src/twists/foretold.ts';
import { bare, heartOf, nameOf, sayMoment, toLearn } from '../src/twists/heart.ts';
import { twists } from '../src/twists/index.ts';
import { nextTo, type Nudge } from '../src/twists/nudge.ts';
import { callers, crowd, sayLeaves, type Past } from '../src/twists/past.ts';
import { grievance, waiting, type Thanks } from '../src/twists/thanks.ts';
import type { Turns } from '../src/twists/turns.ts';
import { Session } from '../src/ui/session.ts';

/** What happens when a life ends, and what the next one is like. */

const game = createGame(pastimes, twists);
const text = readFileSync(new URL('./saves/v4-finished.json', import.meta.url), 'utf8');
const old = read(text, game.pastimes).life;
const habit = (life: Life, name: string): Keepsake => game.keepable(life).find((k) => k.kind === 'habit' && k.say === name)!;
const end = (life: Life, keep: readonly Keepsake[] = [], by = game) => by.step(life, { do: 'end', keep });
/** The next life with these rules, whatever the seed would have dealt. */
const under = (rules: string[], keep: readonly Keepsake[] = [], from = old): Life => {
  for (let seed = from.seed; seed < from.seed + 1000; seed++) {
    const life = end({ ...from, seed }, keep);
    if (rules.every((r) => life.twists.includes(r))) return life;
  }
  throw new Error(`No seed deals a life under ${rules.join(' and ')}.`);
};
const pass = (life: Life, seconds: number, here = true, by = game) => {
  const to = life.now + seconds;
  let now = life;
  while (now.now < to) now = by.step(now, { do: 'pass', to: Math.min(to, now.now + (here ? 5 : seconds)), here });
  return now;
};
/** Habits that were kept are second nature. These can be changed, and there is room for them. */
const awake = (life: Life): Life => ({ ...life, wonder: 100, habits: life.habits.map(({ nature: _, ...h }) => h) });
const state = <T>(life: Life, id: string) => life.pastimes[id]!.s as T;

test('a life can be ended when it is finished, and not before', () => {
  expect(end(game.begin(1))).toMatchObject({ no: 1 });
  const next = end(old);
  expect(next).toMatchObject({ no: 2, now: 0, habits: [], ennui: 0 });
  expect(next.pastimes[next.deal[0]!]!.folded).toBe(false);
  expect(end(old)).toEqual(next);
});

test('what is kept is there from the first moment and takes no room, and the rest is only remembered as it was', () => {
  const kept = habit(old, 'Strike a match');
  const next = end(old, [kept]);
  expect(next.habits.map((h) => h.name)).toEqual(['Strike a match']);
  expect(cardsHeld(next)).toBe(0);
  expect(next.before).toEqual(old.habits);
  expect(pass(next, 60).habits[0]!.done).toBeGreaterThan(0);
});

test('what is kept and has nowhere to go yet makes itself useful with whatever nobody answers, again and again', () => {
  expect(pass(end(old, [habit(old, 'Strike a match')]), 600).firsts).not.toHaveProperty(['rule:past.lent']);
  const life = pass(end(old, [habit(old, 'Put the youngest at the Wood')]), 600);
  expect(life.firsts).toHaveProperty(['rule:past.lent']);
  expect(done(pass(life, 3600, false))[0]).toBeGreaterThan(done(life)[0]! + 50);
});

test('nobody keeps more than three things', () => {
  const all = game.keepable(old);
  expect(end(old, all.slice(0, MEMORIES + 1))).toBe(old);
  expect(end(old, all.slice(0, MEMORIES))).toMatchObject({ no: 2 });
});

const whole = createGame(pastimes, twists, rooms);
/** A life in which so many different things have stayed with somebody, one kind of each place after the other. */
function moved(life: Life, n: number, ennui = 1000): Life {
  const kinds = life.deal.map((p) => Object.keys(pastimes.find((x) => x.id === p)!.tales));
  const best = Array.from({ length: n }, (_, i) => ({ at: life.now, p: life.deal[i % life.deal.length]!, kind: kinds[i % kinds.length]![Math.floor(i / kinds.length)]!, d: { who: 'Tobit' }, w: 14, h: 0, card: 0 }));
  return whole.step({ ...life, ennui, past: [], story: { ...life.story, best } }, { do: 'pass', to: life.now + 1, here: true });
}
/** Learns the next that can be learnt, so many times. */
const learn = (life: Life, times = 1): Life => Array.from({ length: times }).reduce<Life>((l) => {
  for (const m of toLearn(heartOf(l))) for (const word of sayMoment(m, whole.pastimes).split(' ').map(bare)) {
    const next = whole.step(l, { do: 'deed', p: 'heart', key: 'learn', args: { what: nameOf(m), word } });
    if (next !== l) return next;
  }
  return l;
}, life);
/** Somebody who has gone through so much of it. */
const known = (life: Life, times: number): Life => ({ ...life, learnt: { ember: { n: times, at: 0 } } });

test('for every four moments that are known by heart one thing more can be kept of a life, and each takes more than the one before', () => {
  const all = whole.keepable(old);
  const rich = moved(old, 12);
  expect(whole.step(learn(rich, GOES - 1), { do: 'end', keep: all.slice(0, 4) }).no).toBe(1);
  const four = learn(rich, GOES);
  expect([placesIn(four), four.ennui]).toEqual([4, 1000 - 40 - 50 - 60 - 70]);
  expect(end(four, all.slice(0, 4), whole).kept).toHaveLength(4);
  expect(end(four, all.slice(0, 5), whole)).toBe(four);
  const five = learn(four, GOES);
  expect([placesIn(five), five.ennui]).toEqual([5, 1000 - 600]);
  expect(end(five, all.slice(0, 5), whole).kept).toHaveLength(5);
  // After that a head is full, and nobody has to have learnt anything to go on.
  expect(learn(five)).toBe(five);
  expect(end({ ...old, ennui: 0 }, all.slice(0, MEMORIES)).no).toBe(2);
  expect(end(five, [], whole).learnt).toEqual({});
});

test('of the places that do not come in any case, the one that has been gone through most comes again, whatever is kept', () => {
  const by = createGame(many.map((p) => ({ ...p, memories: { offer: () => [{ kind: 'thing' as const, key: p.id, say: p.id }], take() {} } })), twists);
  for (let seed = 0; seed < 20; seed++) {
    const life = { ...finish(by.begin(seed)), learnt: { ember: { n: 3, at: 9 }, d: { n: 1, at: 1 }, c: { n: 1, at: 2 } } };
    const keep = ['a', 'b'].map((p) => by.keepable(life).find((k) => k.p === p)!);
    expect(end(life, [], by).deal).toContain('c');
    // Of several in one moment the last one counts.
    const both = { ...life, learnt: goneThrough({ learnt: goneThrough({ learnt: life.learnt, now: 2 }, 'c'), now: 2 }, 'd') };
    expect(end(both, keep, by).deal).toEqual(expect.arrayContaining(['a', 'd']));
    // It takes the place of the last thing that one would have come again for.
    expect(end(life, keep, by).deal).toEqual(expect.arrayContaining(['a', 'c']));
  }
});

test('whoever has too little for it keeps what they have, and early in a first life there is nothing to learn', () => {
  const poor = moved(old, 1, 39);
  expect(learn(poor)).toBe(poor);
  const young = moved(whole.begin(1), 1);
  expect(learning(young)).toBeUndefined();
  expect(learn(young)).toBe(young);
  // After half an hour there is something in it, however few places have opened.
  expect(learning({ ...young, now: 1799 })).toBeUndefined();
  expect(learning({ ...young, now: 1800 })).toBe(40);
  expect(learning(end(old))).toBe(40);
});

test('for each thing beyond the third there is one more rule in the next life, and never two that are too much for one', () => {
  const five = known(old, 2 * GOES);
  const all = game.keepable(old).filter((k) => k.kind === 'habit');
  for (let seed = 0; seed < 30; seed++) for (const n of [0, 3, 4, 5]) {
    const { twists: rules } = end({ ...five, seed }, all.slice(0, n));
    expect(rules).toHaveLength(3 + Math.max(0, n - MEMORIES));
    expect(rules.includes('nudge') && rules.includes('turns')).toBe(false);
  }
});

test('a life from before anything could be learnt by heart has learnt nothing yet, and can begin with it', () => {
  const before = readFileSync(new URL('./saves/v11-pastime-8.json', import.meta.url), 'utf8');
  expect((JSON.parse(before) as { life: object }).life).not.toHaveProperty('learnt');
  const { life } = read(before, whole.pastimes);
  expect([life.learnt, placesIn(life)]).toEqual([{}, MEMORIES]);
  // What its stories have kept is there to choose from.
  const next = learn(whole.step({ ...life, ennui: 60 }, { do: 'pass', to: life.now + 1, here: true }));
  expect([gone(next), next.ennui]).toEqual([1, 20]);
});

test('a habit that gives its work back to the hand leaves some ennui behind, less each time until the hand has rested', () => {
  const life = { ...old, ennui: 0, habits: old.habits.map((h, i) => ({ ...h, on: i !== 4, done: i === 5 ? NATURAL - 1 : NATURAL })) };
  const ids = life.habits.map((h) => h.id);
  const give = (l: Life, i: number) => game.step(l, { do: 'forget', id: ids[i]!, back: true });
  const all = [0, 1, 2].reduce<Life[]>((some, i) => [...some, give(some.at(-1)!, i)], [life]);
  expect(all.map((l) => l.ennui)).toEqual([0, 12, 18, 21]);
  expect(all.at(-1)!.habits).toHaveLength(life.habits.length - 3);
  expect(give(all.at(-1)!, 3)).toBe(all.at(-1));
  expect(backFor(game.step(pass(all.at(-1)!, REST, false), { do: 'return' }))).toBe(12);
  // One that rests, or has hardly done anything yet, has nothing to give.
  for (const i of [4, 5]) expect(give(life, i)).toBe(life);
  // Whoever only forgets one gets nothing for it.
  expect(game.step(life, { do: 'forget', id: ids[0]! }).ennui).toBe(0);
});

test('a word that is kept is known at once, and takes no room on a card', () => {
  const word = game.keepable(old).find((k) => k.kind === 'word' && k.key.startsWith('deed:hamlet'))!;
  const next = end(old, [word]);
  expect(next.firsts).toHaveProperty([word.key]);
  const written = old.habits.find((h) => h.dos.length === 1 && word.key === `deed:${h.dos[0]!.p}.${h.dos[0]!.key}`)!;
  expect(roomFor(next, written)).toBe(cardsIn(written) - 1);
  expect(roomFor(old, written)).toBe(cardsIn(written));
});

test('somebody who is kept is there again, and knows what they knew', () => {
  const who = game.keepable(old).find((k) => k.kind === 'person')!;
  const next = pass(end(old, [who]), 1);
  const opened = createGame(pastimes.slice(1, 2), twists).step({ ...old, deal: ['hamlet'], habits: [] }, { do: 'end', keep: [who] });
  const people = state<{ people: { name: string; knows: number }[] }>(opened, 'hamlet').people;
  expect(people.find((p) => p.name.endsWith(who.say))).toMatchObject({ knows: (who.data as { knows: number }).knows });
  expect(next.kept).toEqual([who]);
});

const many = ['ember', 'hamlet', 'a', 'b', 'c', 'd', 'e', 'end'].map((id, i): Pastime => ({
  id, no: 1 + i, name: id, v: 1, begin: () => ({}), beat: () => 100, signals: {}, senses: {}, deeds: {}, tales: {},
  ...(id === 'end' && { later: true, last: true as const }),
}));
/** The next life of somebody who has finished everything in this one. */
const finish = (life: Life): Life => ({ ...life, pastimes: { ...life.pastimes, ...Object.fromEntries(life.deal.map((id) => [id, { ...(life.pastimes[id] ?? { v: 1, opened: 0, next: 1, s: {} }), folded: true }])) } });

test('a later life begins with the first two, and never has the same three after them twice running, nor any of its rules', () => {
  const by = createGame(many, twists);
  for (let seed = 0; seed < 20; seed++) {
    let life = by.begin(seed);
    for (let no = 2; no < 8; no++) {
      const next = by.step(finish(life), { do: 'end', keep: [] });
      const three = (l: Life) => l.deal.slice(2, 5).sort().join();
      expect(next.deal.slice(0, 2)).toEqual(['ember', 'hamlet']);
      // What every later life ends with takes nobody's place.
      expect(next.deal.slice(5)).toEqual(['end']);
      expect(new Set(next.deal).size).toBe(6);
      expect(three(next)).not.toBe(three(life));
      expect(next.twists).toHaveLength(3);
      expect(next.twists[0]).toBe('past');
      expect(next.twists.slice(1).filter((id) => life.twists.includes(id))).toEqual([]);
      // Whoever has the one has enough to do.
      expect(next.twists.includes('nudge') && next.twists.includes('turns')).toBe(false);
      life = next;
    }
  }
});

test('of more places than can come again those come of which something was chosen first', () => {
  const by = createGame(many.map((p) => ({ ...p, memories: { offer: () => [{ kind: 'thing' as const, key: p.id, say: p.id }], take() {} } })), twists);
  for (let seed = 0; seed < 20; seed++) {
    const life = finish(by.begin(seed));
    const of = (p: string) => by.keepable(life).find((k) => k.p === p)!;
    for (const [a, b, c] of [['a', 'b', 'e'], ['e', 'c', 'a']] as const) expect(end(life, [of(a), of(b), of(c)], by).deal).toEqual(expect.arrayContaining([a, b]));
  }
  // What every later life ends with comes in any case, and is counted among none of them.
  const [last, a, b, c, d] = ['end', 'a', 'b', 'c', 'd'].map((p) => ({ kind: 'thing' as const, key: p, p, say: p }));
  const said = (kept: Keepsake[], along: Keepsake[]) => { const { sure, others, room } = comesAgain(many, { learnt: {} }, kept, along); return [sure.map((p) => p.id), others.map((p) => p.id), room]; };
  expect(said([last!, a!, b!, c!], [])).toEqual([['a', 'b'], ['c'], true]);
  expect(said([a!, b!, c!], [d!])).toEqual([['a', 'b', 'd'], ['c'], false]);
});

test('a second life with nothing else to be dealt has the same pastimes in another order, and coming back does not change that', () => {
  const then = createGame(pastimes.filter((p) => old.deal.includes(p.id)), twists);
  const next = end(old, [], then);
  expect([...next.deal].sort()).toEqual([...old.deal].sort());
  expect(next.deal).not.toEqual(old.deal);
  expect(then.step(next, { do: 'return' }).deal).toEqual(next.deal);
});

test('a rule that is kept is a rule of the next life as well, on top of its own two', () => {
  const by = createGame(many, twists);
  let second = by.step(finish(by.begin(0)), { do: 'end', keep: [] });
  for (let seed = 1; seed < 100 && !second.twists.includes('thanks'); seed++) second = by.step(finish(by.begin(seed)), { do: 'end', keep: [] });
  const rule = by.keepable(second).find((k) => k.p === 'thanks')!;
  const third = end(finish(second), [rule], by);
  expect(third.twists).toHaveLength(4);
  expect(third.twists).toContain('thanks');
});

test('whoever was sick of something in another life is soon sick of it again', () => {
  const next = end(old);
  expect(habitCost({ ...next, tired: { 'ember.trim': 1 } }, 'ember.trim')).toBe(6);
  expect(habitCost({ ...game.begin(1), tired: { 'ember.trim': 1 } }, 'ember.trim')).toBe(Infinity);
});

test('what is known by heart can be left once habits do it all, and is not left by itself', () => {
  let life = under(['echo', 'foretold'], ['Strike a match', 'Cup a hand round it'].map((n) => habit(old, n)));
  const go = (l: Life) => game.offers(l).some((o) => o.key === 'go');
  expect(go(life)).toBe(false);
  for (let i = 0; i < 100 && !go(life); i++) life = pass(life, 10);
  expect(go(life)).toBe(true);
  expect(life.pastimes.ember!.folded).toBe(false);
  life = game.step(life, { do: 'deed', p: 'past', key: 'go' });
  // It stays as open as it was, and whoever goes back to it finds it so.
  expect(life.pastimes.ember).toMatchObject({ folded: false, left: true });
  expect(Object.keys(life.pastimes)).toContain(life.deal[1]);
});

test('a thing that was kept brings its pastime near, and lets nobody wait ten minutes for it', () => {
  const bell = game.keepable(old).find((k) => k.p === 'tide' && k.kind === 'thing')!;
  let life = end(old, [bell]);
  expect(life.deal[2]).toBe('tide');
  for (let i = 0; i < 60 && !life.pastimes.tide; i++) {
    life = pass(life, 10);
    if (game.offers(life).some((o) => o.key === 'go')) life = game.step(life, { do: 'deed', p: 'past', key: 'go' });
  }
  expect(life.pastimes.tide!.opened).toBeLessThan(400);
  expect(life.firsts).toHaveProperty(['rule:past.waits']);
  expect(life.firsts).toHaveProperty(['tale:tide.kept']);
});

test('a habit that was left behind turns up again with one card changed, and is let in or not', () => {
  const next = pass(end(old), 130);
  const { door } = state<Past>(next, 'past');
  const was = old.habits.find((h) => h.id === door!.id)!;
  const cards = (h: Pick<Habit, 'when' | 'ifs' | 'dos'>) => [h.when, ...h.ifs, ...h.dos].map((c) => JSON.stringify(c));
  expect(cards(door!.draft)).not.toEqual(cards(was));
  expect(cards(was).filter((c) => !cards(door!.draft).includes(c)).length).toBeLessThanOrEqual(1);
  const inside = game.step(next, { do: 'deed', p: 'past', key: 'in' });
  expect(inside.habits.at(-1)).toMatchObject({ name: was.name, on: true });
  expect(game.step(next, { do: 'deed', p: 'past', key: 'away' }).habits).toEqual(next.habits);
  expect(cardsHeld(inside)).toBeLessThanOrEqual(mind(inside));
});

test('what goes along by itself takes none of the places there are, arrives in the next life, and brings its pastime with it', () => {
  const taken: unknown[] = [];
  const tide = pastimes.find((p) => p.id === 'tide')!;
  const memories = { ...tide.memories!, along: () => [{ kind: 'thing' as const, key: 'map', say: 'A map', data: { of: 'the shore' } }], take: (_: unknown, { data }: { data?: unknown }) => { taken.push(data); } };
  const other = createGame(pastimes.map((p) => (p === tide ? { ...tide, memories } : p)), twists);
  const all = other.keepable(old);
  expect(all.map((k) => k.key)).not.toContain('map');
  // As much is kept as can be, one of it of another pastime.
  const keep = all.filter((k) => k.p === 'ember').slice(0, MEMORIES - 1).concat(all.find((k) => k.p === 'bazaar' && k.kind === 'habit')!);
  for (let seed = 1; seed <= 20; seed++) {
    const next = end({ ...old, seed }, keep, other);
    expect(next.no, `${seed}`).toBe(2);
    expect(next.deal, `${seed}`).toContain('bazaar');
    expect(next.deal[2], `${seed}`).toBe('tide');
    expect(end({ ...old, seed }, [], other).deal, `${seed}`).toContain('tide');
  }
  // It is taken in when the pastime opens, and until then it lies about.
  let life = pass(end(old, [], other), 10, true, other);
  expect(taken).toEqual([]);
  for (let i = 0; i < 2; i++) {
    const past = { ...life.pastimes.past!, s: { ...state<Past>(life, 'past'), told: life.deal.findLast((id) => life.pastimes[id])! } };
    life = pass(other.step({ ...life, pastimes: { ...life.pastimes, past } }, { do: 'deed', p: 'past', key: 'go' }), 5, true, other);
  }
  expect(life.pastimes).toHaveProperty('tide');
  expect(taken).toEqual([{ of: 'the shore' }]);
});

test('a pastime can read the habits there are now', () => {
  const life = pass(end(old, [habit(old, 'Strike a match')]), 10);
  expect(game.look(life, 'ember').habits).toEqual(life.habits);
});

test('those who knew a pastime come when it opens again, and one of them stays as it was', () => {
  // One that the life before never had has nobody to come, and one of which something was kept is dealt first.
  let life = end(old, [game.keepable(old).find((k) => k.p === 'tide' && k.kind === 'thing')!]);
  expect(old.pastimes).toHaveProperty(life.deal[2]!);
  const newest = () => life.deal.findLast((id) => life.pastimes[id])!;
  for (let i = 0; i < 2; i++) {
    life = pass(life, 10);
    const past = { ...life.pastimes.past!, s: { ...state<Past>(life, 'past'), told: newest() } };
    life = game.step({ ...life, pastimes: { ...life.pastimes, past }, wonder: 100 }, { do: 'deed', p: 'past', key: 'go' });
  }
  for (let i = 0; i < 40 && crowd(life).length === 0; i++) life = pass({ ...life, wonder: 100 }, 10);
  const [first, second] = crowd(life) as [Habit, Habit];
  expect(first.dos[0]!.p).toBe(life.deal[2]);
  const chosen = game.step({ ...life, wonder: 100 }, { do: 'deed', p: 'past', key: 'take', args: { which: `h${second.id}` } });
  expect(chosen.habits.at(-1)).toMatchObject({ when: second.when, ifs: second.ifs, dos: second.dos, on: true });
  expect(crowd(chosen)).toEqual([]);
});

test('one at the door that asks for the place of another gets it, and the other rests', () => {
  const next = game.step(pass(end(old), 130), { do: 'deed', p: 'past', key: 'in' });
  const sits = next.habits.at(-1)!;
  const door = { id: -1, draft: { name: 'x', when: sits.when, ifs: [], dos: sits.dos }, card: -1, done: 1, instead: sits.id };
  const life = { ...next, pastimes: { ...next.pastimes, past: { ...next.pastimes.past!, s: { ...state<Past>(next, 'past'), door } } } };
  const after = game.step(life, { do: 'deed', p: 'past', key: 'swap' });
  expect(after.habits.map((h) => [h.name, h.on])).toEqual([...next.habits.slice(0, -1).map((h) => [h.name, h.on]), [sits.name, false], ['x', true]]);
});

test('whoever is at the door says for how long, and is gone soon after they have said that it will not be long', () => {
  let life = end(old);
  for (let i = 0; i < 40 && callers(life).length === 0; i++) life = pass(life, 10);
  expect(sayLeaves(life)).toMatch(/another minute/);
  const late = pass(life, 60);
  expect([callers(late).length, sayLeaves(late)]).toEqual([1, 'It will not stand there much longer.']);
  expect([callers(pass(late, 60)).length, sayLeaves(pass(late, 60))]).toEqual([0, '']);
  // Those who come together say it of all of them, and as it is by then.
  const all = (since: number) => sayLeaves({ ...life, pastimes: { ...life.pastimes, past: { ...life.pastimes.past!, s: { ...state<Past>(life, 'past'), door: null, crowd: [1, 2], since } } } });
  expect([0, 60, 110].map(all)).toEqual(['They wait for another minute or two.', 'They wait for another minute or so.', 'They will not stand there much longer.']);
});

test('a hand does again what it did, a little later, and can be held still', () => {
  const next = under(['echo']);
  const lit = game.step(next, { do: 'deed', p: 'ember', key: 'light' });
  const fed = pass(game.step(pass(lit, 20), { do: 'deed', p: 'ember', key: 'feed' }), 20);
  const wax = (l: Life) => state<{ wax: number }>(l, 'ember').wax;
  expect(game.offers(fed).map((o) => o.key)).toContain('still');
  const held = game.step(fed, { do: 'deed', p: 'echo', key: 'still' });
  expect(wax(pass(fed, 6))).not.toBe(wax(pass(held, 6)));
});

test('a hand that does things by itself leaves alone whoever was only just put somewhere on purpose', () => {
  const by = createGame(pastimes.slice(1, 2), [twists[0]!, twists.find((t) => t.id === 'echo')!]);
  let life = by.step({ ...old, deal: ['hamlet'], habits: [] }, { do: 'end', keep: [] });
  const people = (l: Life) => state<{ people: { id: number; at: string; kept: boolean }[] }>(l, 'hamlet').people;
  const put = (l: Life, id: number, to: string) => by.step(l, { do: 'deed', p: 'hamlet', key: 'put', args: { who: `p${id}`, to } });
  // Everybody has been told where to stand, so whoever is taken by the next hand was put there by this one.
  for (const p of people(life)) life = put(life, p.id, 'field');
  life = put(pass(life, 26, true, by), people(life)[1]!.id, 'wood');
  const placed = (l: Life) => people(l).filter((p) => p.kept).map((p) => [p.id, p.at]);
  expect(placed(life).length).toBeGreaterThan(3);
  expect(placed(pass(life, 26, true, by))).toEqual(placed(life));
});

test('a card with a gap in it is not sold, and what a habit says can be written again wherever it was learnt', () => {
  const life = { ...pass(under(['foretold']), 30), ennui: 100, wonder: 100 };
  const firsts = { ...life.firsts, 'sense:foretold.where': 0, 'signal:ember.dark': 0, 'deed:ember.light': 0 };
  const draft = (v: string) => ({ name: 'x', when: { p: 'ember', key: 'dark' }, ifs: [{ p: 'foretold', key: 'where', op: 'is' as const, v }], dos: [{ p: 'ember', key: 'light', args: {} }] });
  const write = (l: Life, habit: HabitDraft) => game.step(l, { do: 'write', habit });
  expect(write({ ...life, firsts }, draft('')).habits).toHaveLength(life.habits.length);
  const written = write({ ...life, firsts }, draft('ember'));
  expect(written.habits).toHaveLength(life.habits.length + 1);
  const forgetful = { ...written, firsts: {} };
  expect(write(forgetful, { ...draft('ember'), id: written.habits.at(-1)!.id, ifs: [] }).habits.at(-1)!.ifs).toEqual([]);
});

test('a habit that nobody thanks does less, until somebody does', () => {
  const next = under(['thanks'], [habit(old, 'Strike a match')]);
  const id = next.habits[0]!.id;
  const owed = (l: Life) => state<Thanks>(l, 'thanks').owed[id]!;
  let life = next;
  for (let i = 0; i < 200 && owed(life) < 10; i++) life = pass(life, 10);
  expect(owed(life)).toBeGreaterThanOrEqual(10);
  const { heard } = life.habits[0]!;
  expect(pass(life, 300).habits[0]!.heard - heard).toBeLessThan(5);
  const thanked = game.step(life, { do: 'deed', p: 'thanks', key: 'thank', args: { whom: `h${id}` } });
  expect(owed(thanked)).toBeLessThan(0);
});

/** A life in which these many habits wait to be thanked, and their numbers. */
function sulking(n: number): [Life, number[]] {
  const next = under(['thanks'], old.habits.slice(0, MEMORIES).map((h) => game.keepable(old).find((k) => k.kind === 'habit' && k.key === String(h.id))!));
  const life = structuredClone({ ...next, habits: next.habits.slice(0, n) });
  for (const h of life.habits) state<Thanks>(life, 'thanks').owed[h.id] = 12;
  return [life, life.habits.map((h) => h.id)];
}
const thank = (life: Life, whom: string) => game.step(life, { do: 'deed', p: 'thanks', key: 'thank', args: { whom } });
/** All of them have done enough again to wait for it. */
const later = (life: Life, ids = life.habits.map((h) => h.id)) => { const l = structuredClone(life); for (const id of ids) state<Thanks>(l, 'thanks').owed[id] = 12; return l; };

test('one press thanks everybody who waits for it, and only with somebody left out is it taken to heart', () => {
  const [life, [a, b, c]] = sulking(3) as [Life, [number, number, number]];
  const of = (l: Life) => state<Thanks>(l, 'thanks');
  const all = thank(life, '@all');
  expect(waiting(life)).toHaveLength(3);
  expect(waiting(all)).toEqual([]);
  expect(of(all).hand).toEqual({});
  const but = thank(life, `but-h${b}`);
  expect(waiting(but)).toEqual([]);
  expect(of(but).hand).toEqual({ [a]: 1, [c]: 1 });
  // Whoever was left out makes an effort, for a shorter time.
  expect(of(but).owed[b]).toBeGreaterThan(of(but).owed[a]!);
  // To thank one alone is to leave out the others.
  expect(Object.keys(of(thank(life, `h${a}`)).left)).toEqual([String(b), String(c)]);
  // Twice running is an offence, until anybody thanks it.
  const twice = thank(later(but), `but-h${b}`);
  expect(waiting(twice).map((h) => h.id)).toEqual([b]);
  // It is not said to be hard at work as well.
  expect(twice.lately.filter((t) => t.p === 'thanks' && t.at === twice.now).map((t) => t.kind).slice(-2)).toEqual(['but', 'offended']);
  expect(grievance(twice, { id: b })).toMatchObject({ offended: true });
  expect(grievance(thank(twice, `h${b}`), { id: b })).toMatchObject({ offended: false, left: false });
  // Three times, each with another left out.
  const turns = [a, b, c, a].reduce((l, id) => thank(later(l), `but-h${id}`), life);
  expect(waiting(later(turns)).map((h) => h.id)).toEqual([a]);
});

test('what a habit says to one is heard by nobody else', () => {
  const [start, [a, b, c]] = sulking(3) as [Life, [number, number, number]];
  const polite = fresh({ name: 'x', when: { p: 'thanks', key: 'sulks' }, ifs: [], dos: [{ p: 'thanks', key: 'thank', args: { whom: '@it' } }] }, 99, 0);
  const { owed, left, by } = state<Thanks>(pass({ ...start, habits: [...start.habits, polite] }, 60), 'thanks');
  expect(left).toEqual({});
  expect([a, b, c].filter((id) => owed[id]! < 10 && by[id]?.who === 99)).toHaveLength(1);
});

test('with one who waits a word is enough, and nobody can be left out', () => {
  const [life, [id]] = sulking(1);
  expect(game.offers(life).filter((o) => o.p === 'thanks').map((o) => o.args.whom)).toEqual([`h${id}`]);
  expect(state<Thanks>(thank(life, `h${id}`), 'thanks').hand).toEqual({ [id!]: 1 });
});

test('a habit thanks everybody but whoever was left out longest ago, and goes on being believed', () => {
  const [start, ids] = sulking(3);
  const says = (whom: string) => {
    const life = { ...start, habits: [...start.habits, fresh({ name: 'x', when: { p: 'thanks', key: 'sulks' }, ifs: [{ p: 'thanks', key: 'waiting', op: 'atLeast', v: 2 }], dos: [{ p: 'thanks', key: 'thank', args: { whom } }] }, 99, 0)] };
    const out: string[] = [];
    let l: Life = life;
    for (let i = 0; i < 9; i++) {
      l = pass(later(l, ids), 60);
      const { left } = state<Thanks>(l, 'thanks');
      out.push(Object.keys(left).sort((x, y) => left[y]!.at - left[x]!.at)[0] ?? '');
    }
    return { out, hollow: 'failure:thanks.hollow' in l.firsts };
  };
  const long = says('@but-long');
  expect(long.out.slice(0, 6)).toEqual([...ids, ...ids].map(String));
  expect(long.hollow).toBe(false);
  expect(says('@all').hollow).toBe(true);
});

test('a life from before anybody could be left out goes on, and nobody has been', () => {
  const { life } = read(readFileSync(new URL('./saves/v5-second-life.json', import.meta.url), 'utf8'), game.pastimes);
  expect(life.pastimes.thanks!.v).toBe(2);
  expect(state<Thanks>(life, 'thanks')).toMatchObject({ left: {}, given: 1, hand: { 1: 1 } });
});

const cardsOf = (h: Pick<Habit, 'when' | 'ifs' | 'dos'>) => JSON.stringify([h.when, h.ifs, h.dos]);
/** A life in which a habit has just had a child, and that habit. */
function born(): [Life, Habit] {
  let life = awake(under(['children'], [habit(old, 'Strike a match'), habit(old, 'Feed it tallow')]));
  const parent = () => life.habits.find((h) => childOf(life, h));
  for (let i = 0; i < 300 && !parent(); i++) life = pass(life, 10);
  return [life, parent()!];
}

test('what a player has written stays in force as they wrote it, however many children it has and however long they are gone', () => {
  const start = born()[0];
  const later = pass(pass(start, 3000), 3 * 86_400, false);
  expect(later.habits.map((h) => [h.id, h.on, cardsOf(h)])).toEqual(start.habits.map((h) => [h.id, true, cardsOf(h)]));
  expect(later.habits.some((h) => childOf(later, h))).toBe(true);
});

test('a child is like its parent but for one card, takes its place when it is told to, and gives it back', () => {
  const [life, parent] = born();
  const child = childOf(life, parent)!;
  const cards = (h: Pick<Habit, 'ifs' | 'dos'>) => [...h.ifs, ...h.dos].map((c) => JSON.stringify(c));
  expect(cards(child).filter((c) => !cards(parent).includes(c)).length + cards(parent).filter((c) => !cards(child).includes(c)).length).toBeLessThanOrEqual(2);
  expect(life.habits.map((h) => h.name)).not.toContain(child.name);
  const tell = (l: Life, key: string, id: number) => game.step(l, { do: 'deed', p: 'children', key, args: { which: `h${id}` } });
  const after = tell(life, 'let', parent.id);
  const now = after.habits.find((h) => h.name === child.name)!;
  expect(now).toMatchObject({ on: true, ifs: child.ifs, dos: child.dos });
  expect(before(after, now)).toMatchObject({ id: parent.id, on: false });
  const back = tell(after, 'home', now.id);
  expect(back.habits.map((h) => [h.id, h.on])).toEqual(life.habits.map((h) => [h.id, h.on]));
  expect(tell(life, 'back', parent.id).habits).toEqual(life.habits);
  // A child of its own is another matter, and a child that the player has rewritten is no longer that child.
  let grand = after;
  for (let i = 0; i < 300 && !childOf(grand, grand.habits.find((h) => h.id === now.id)!); i++) grand = pass(grand, 30);
  expect(childOf(grand, grand.habits.find((h) => h.id === now.id)!)).toBeDefined();
  expect(tell(grand, 'back', now.id).habits).toEqual(grand.habits);
  expect(tell(grand, 'home', now.id).habits.map((h) => [h.id, h.on])).toEqual(life.habits.map((h) => [h.id, h.on]));
  const { ifs: _, ...rest } = now;
  const written = game.step(after, { do: 'write', habit: { ...rest, ifs: [...parent.ifs, { p: 'ember', key: 'lit', op: 'is', v: 'out' }] } });
  expect(before(written, written.habits.find((h) => h.id === now.id)!)).toBeUndefined();
});

test('after three children that were sent to bed there are no more, and what has become second nature never has any', () => {
  const [first, parent] = born();
  let life = first;
  const sent = new Set<string>();
  for (let i = 0; i < 2000; i++) {
    for (const h of life.habits) {
      const child = childOf(life, h);
      if (!child) continue;
      if (h.id === parent.id) sent.add(child.name);
      life = game.step(life, { do: 'deed', p: 'children', key: 'back', args: { which: `h${h.id}` } });
    }
    life = pass(life, 30);
  }
  expect(sent.size).toBe(3);
  const kept = under(['children'], [habit(old, 'Strike a match')]);
  const natural = pass({ ...kept, kept: [] }, 3000);
  expect(natural.habits[0]!.done).toBeGreaterThan(10);
  expect(state<Children>(natural, 'children').young).toEqual([]);
});

test('what was kept has children as well, and waits to be had back without taking any room', () => {
  let life = under(['children'], [habit(old, 'Strike a match')]);
  for (let i = 0; i < 300 && !childOf(life, life.habits[0]!); i++) life = pass(life, 10);
  const [kept] = life.habits as [Habit];
  const after = game.step(life, { do: 'deed', p: 'children', key: 'let', args: { which: `h${kept.id}` } });
  const child = after.habits.find((h) => h.on && h.when.key === kept.when.key)!;
  expect(before(after, child)).toMatchObject({ id: kept.id, nature: true });
  expect(cardsHeld(after)).toBe(cardsHeld(life) + roomFor(after, child));
  const back = game.step(after, { do: 'deed', p: 'children', key: 'home', args: { which: `h${child.id}` } });
  expect(back.habits.find((h) => h.id === kept.id)).toMatchObject({ on: true, nature: true });
  expect(cardsHeld(back)).toBe(cardsHeld(life));
});

test('a life in which children had taken the places of their parents gives every parent its place back', () => {
  const save = readFileSync(new URL('./saves/v5-second-life.json', import.meta.url), 'utf8');
  type Raw = { life: Life & { pastimes: { children: { s: { lines: Record<string, { parent: number; born: number; made: number }> } } } } };
  const raw = JSON.parse(save) as Raw;
  const [parent, child] = raw.life.habits as [Habit, Habit];
  expect([parent.on, child.on, raw.life.pastimes.children.s.lines[child.id]!.parent]).toEqual([false, true, parent.id]);
  const { habits } = read(save, game.pastimes).life;
  expect(habits.map((h) => [h.id, h.on])).toEqual(raw.life.habits.filter((h) => h !== child).map((h) => [h.id, true]));
  // A child that had won against what was second nature makes room for it, and one that the player has rewritten since is theirs.
  const won = (made: number) => {
    const after = structuredClone(raw);
    after.life.pastimes.children.s.lines[child.id]!.parent = 0;
    after.life.habits[1]!.made += made;
    return read(JSON.stringify(after), game.pastimes).life.habits.slice(0, 2).map((h) => [h.id, h.on]);
  };
  expect(won(0)).toEqual([[parent.id, true], [child.id, false]]);
  expect(won(1)).toEqual([[parent.id, false], [child.id, true]]);
});

test('the morning tells who would have done the night another way, by the night as it would have gone, and nobody who came to the same', () => {
  vi.useFakeTimers({ now: 1e12, toFake: ['Date'] });
  const frames: (() => void)[] = [];
  vi.stubGlobal('requestAnimationFrame', (f: () => void) => frames.push(f));
  const store: Record<string, string> = {};
  vi.stubGlobal('localStorage', { getItem: (k: string) => store[k] ?? null, setItem: (k: string, v: string) => { store[k] = v; } });
  const morning = (life: Life) => {
    store.ennui = write({ wall: 1e12 - 8 * 3600 * 1000, life });
    const session = new Session(game);
    const book = goThrough(game, session, () => true, () => {}, { ways: rivals(session) })!;
    for (let f = frames.shift(); f; f = frames.shift()) f();
    return { session, book, all: rivals(session), told: telling(session, book) };
  };
  const { session, book, all, told } = morning(pass(born()[0], 600));
  expect(all.length).toBeGreaterThan(0);
  expect(told.length).toBeGreaterThan(0);
  for (const r of all) {
    const own = session.left!.habits.map((h) => (h.id === r.h.id ? { ...fresh({ ...h, ifs: r.ifs, dos: r.dos }, h.id, h.made) } : h));
    const night = [...again(game, session.left!, own, session.life.now)].at(-1)!;
    const { better } = judge(book.was!, night);
    expect(book.ways.get(keyOf(r))!.worth.better).toBe(better);
    // Whether its way is the better one is what most nights say, and one night is only how it went.
    const odds = book.ways.get(keyOf(r))!.worth.odds!;
    expect(told.some((x) => keyOf(x) === keyOf(r))).toBe((odds.better !== 0 || !!odds.torn) && night.calls.some((c) => c.h === r.h.id && c.did.length > 0));
  }
  // No two of them ask the same kind of thing, and whoever is like the last one that was answered waits for the others.
  const young = state<Children>(session.life, 'children').young.filter((y) => y.born >= 0).map((y) => `${y.dos[0]!.p} ${y.what}`);
  expect(new Set(young).size).toBe(young.length);
  const { children } = session.life.pastimes;
  const first = childOf(session.life, told[0]!.h)!;
  const { life } = session;
  session.life = { ...life, pastimes: { ...life.pastimes, children: { ...children!, s: { ...(children!.s as Children), last: `${first.dos[0]!.p} ${first.what}` } } } };
  expect(telling(session, book).map((r) => r.h.id)).toEqual([...told.slice(1), told[0]!].map((r) => r.h.id));
  session.life = life;
  // One that did worse is let have its way. The night after that its parent has something to say, and the one after that no more.
  const worse = told.find((r) => book.ways.get(keyOf(r))!.worth.odds!.better < 0)!;
  session.send({ do: 'deed', p: 'children', key: 'let', args: { which: `h${worse.h.id}` } });
  const then = morning(pass(session.life, 60));
  expect(then.told[0]!.parent?.id).toBe(worse.h.id);
  expect(morning(pass(then.session.life, 60)).all.some((r) => r.parent)).toBe(false);
});

test('a variation never has two cards that cannot both be true, and says in its name what is different', () => {
  const h: HabitDraft = { name: 'My “own” way', when: { p: 'ember', key: 'smoke' }, ifs: [{ p: 'ember', key: 'wick', op: 'atLeast', v: 700 }, { p: 'ember', key: 'wick', op: 'under', v: 800 }], dos: [{ p: 'ember', key: 'trim', args: {} }] };
  const all = variants(game.pastimes, old, h);
  const wick = all.map((v) => v.draft.ifs.filter((c) => c.key === 'wick').map((c) => `${c.op} ${c.v}`).join());
  expect(wick).toContain('atLeast 600,under 800');
  expect(wick).not.toContain('atLeast 800,under 800');
  const names = all.filter((v) => v.card !== 0).map((v) => nameVariant(game.pastimes, old, h, v));
  expect(new Set(names).size).toBe(names.length);
  for (const name of names) expect(name).toMatch(/^My own way, [^“”]+$/);
});

test('whether a variation goes by a name that is taken is the same whether or not each of them is named', () => {
  for (const h of old.habits) {
    const all = variants(game.pastimes, old, h);
    const names = all.map((v) => nameVariant(game.pastimes, old, h, v));
    for (const taken of [[], ['Somebody else', h.name], [names[0]!, names.at(-1)!], names.slice(0, 40)].map((x) => new Set(x)))
      expect(all.map(takenBy(game.pastimes, old, h, taken))).toEqual(names.map((name) => taken.has(name)));
  }
});

test('what is written before it happens does happen, unless somebody does something about it', () => {
  const life = pass(under(['foretold']), 200);
  const { right, crossed } = state<Foretold>(life, 'foretold');
  expect(right).toBeGreaterThan(0);
  expect(right).toBeGreaterThan(crossed);
});

test('what is written before it happens is known again when it does, also by whoever has gone and come back in between and hears it in other words', () => {
  let life = pass(under(['foretold'], game.keepable(old).filter((k) => k.kind === 'habit').slice(0, 3)), 60);
  let came = 0;
  for (let i = 0; i < 200; i++) {
    const { written, crossed } = state<Foretold>(life, 'foretold');
    const [due, other] = written.toSorted((a, b) => a.at - b.at);
    if (!due) {
      life = pass(life, 5);
      continue;
    }
    let happened = false;
    life = game.step(game.step(life, { do: 'leave' }), { do: 'pass', to: due.at + 1, here: true }, {
      call: () => {},
      tale: (t) => { happened ||= t.at === due.at && t.p === due.p && t.kind === due.kind; },
    });
    if (!happened || other?.at === due.at) continue;
    came += 1;
    expect(state<Foretold>(life, 'foretold').crossed, due.text).toBe(crossed);
  }
  expect(came).toBeGreaterThan(5);
});

/** What the rule itself has said of it. The rooms are there as well. */
function crossings(life: Life, input: Input | undefined, at: string): { did: string; text: string }[] {
  const all: { did: string; text: string }[] = [];
  const hears = { call: () => {}, tale: (t: Tale) => { if (t.p === 'foretold' && t.kind === 'crossed') all.push({ did: String(t.d.did), text: String(t.d.text) }); } };
  let now = input ? whole.step(life, input, hears) : life;
  for (let i = 0; i < 90; i++) now = whole.step(now, { do: 'pass', to: now.now + 1, here: true, at }, hears);
  return all;
}
/** One in which a great deal happens, from before a hand was named. */
const busy = (): Life => read(readFileSync(new URL('./saves/v7-finished.json', import.meta.url), 'utf8'), whole.pastimes).life;
test('what is written beforehand is crossed out by what a hand has done there, which is named, and by no turning of a page', () => {
  let life = busy();
  const by = new Set<string>();
  for (let i = 0; i < 12; i++) {
    life = whole.step(life, { do: 'pass', to: life.now + 23, here: true, at: 'hamlet' });
    // Nobody has done anything, whichever page they look at.
    for (const at of ['hamlet', 'ember']) expect(crossings(life, undefined, at)).toEqual([]);
    whole.offers(life, (p) => p === 'hamlet').forEach(({ key, args }, n) => { if (n % 9 === i % 9) for (const { did } of crossings(life, { do: 'deed', p: 'hamlet', key, args }, 'hamlet')) by.add(did); });
  }
  expect(by.size).toBeGreaterThan(1);
  for (const did of by) expect(did).toMatch(/^[a-z][^“”@]+$/);
});

test('it can be told to write down only what goes wrong, or nothing, and a life from before that has it as it was', () => {
  const life = busy();
  const { how, hand, written } = state<Foretold>(life, 'foretold');
  expect([how, hand, written.length]).toEqual(['all', null, 2]);
  const writes = (what: string) => {
    let now = whole.step(life, { do: 'deed', p: 'foretold', key: 'pencil', args: { how: what } });
    return Array.from({ length: 60 }, () => { now = pass(now, 10, true, whole); return state<Foretold>(now, 'foretold').written.map((w) => w.bad); }).flat();
  };
  expect(new Set(writes('bad'))).toEqual(new Set([true]));
  expect(writes('none')).toEqual([]);
  // Nor does it think of anything while nobody is there, whoever would read it.
  const none = whole.step(life, { do: 'deed', p: 'foretold', key: 'pencil', args: { how: 'none' } });
  const ill: Habit = { ...none.habits[0]!, on: true, when: { p: 'foretold', key: 'ill' } };
  const gone = whole.step({ ...none, habits: [ill] }, { do: 'pass', to: none.now + 20_000 });
  expect(gone.pastimes.foretold!.next - gone.now).toBeGreaterThan(600);
});

/** A life under these rules in which nothing but these habits has been written, with room for them and every word on them known. */
function writes(rules: string, drafts: HabitDraft[]): Life {
  let life = under(rules.split(' '));
  for (const d of drafts) {
    const firsts = { ...life.firsts, [`signal:${d.when.p}.${d.when.key}`]: 0, ...Object.fromEntries([...d.ifs.map((c) => `sense:${c.p}.${c.key}`), ...d.dos.map((c) => `deed:${c.p}.${c.key}`)].map((k) => [k, 0])) };
    life = game.step({ ...life, firsts, ennui: 100, wonder: 1000 }, { do: 'write', habit: d });
  }
  expect(life.habits).toHaveLength(drafts.length);
  return life;
}
const does = (key: string, on: string, ifs: HabitDraft['ifs'] = [], p = 'ember'): HabitDraft => ({ name: `${key} on ${on}`, when: { p, key: on }, ifs, dos: [{ p, key, args: {} }] });
const done = (life: Life) => life.habits.map((h) => h.done);
/** Until the first habit has done something, and no further. */
const begun = (life: Life): Life => {
  for (let i = 0; i < 100 && life.habits.every((h) => h.done === 0); i++) life = pass(life, 1);
  return life;
};

test('a habit that has done something nudges the one below it, which looks at its cards and nudges the next, until one does not move', () => {
  const drafts = [does('light', 'dark'), does('shield', 'draught'), does('trim', 'smoke', [{ p: 'ember', key: 'wick', op: 'atLeast', v: 700 }]), does('feed', 'low')];
  expect(done(begun(writes('nudge', drafts)))).toEqual([1, 1, 0, 0]);
  expect(done(begun(writes('nudge', [drafts[0]!, drafts[2]!, drafts[1]!])))).toEqual([1, 0, 0]);
  // One that asks what has set it off stays where it is.
  const own = does('shield', 'draught', [{ p: 'nudge', key: 'by', op: 'is', v: 'own' }]);
  expect(done(begun(writes('nudge', [drafts[0]!, own])))).toEqual([1, 0]);
  // So does the one below another that nudges nobody, which takes no more room in the mind for that.
  const still = { ...drafts[0]!, dos: [...drafts[0]!.dos, { p: 'nudge', key: 'stay', args: {} }] };
  expect(done(begun(writes('nudge', [still, drafts[1]!])))).toEqual([1, 0]);
  expect(cardsHeld(writes('nudge', [still]))).toBe(cardsHeld(writes('nudge', [drafts[0]!])));
  // And one that is told to can go on past whoever has not moved.
  const past = { name: 'past', when: { p: 'nudge', key: 'wall' }, ifs: [], dos: [{ p: 'nudge', key: 'poke', args: { whom: '@after' } }] };
  expect(done(begun(writes('nudge', [drafts[0]!, drafts[2]!, drafts[1]!, past]))).slice(0, 3)).toEqual([1, 0, 0]);
  const known = { ...writes('nudge', [drafts[0]!, drafts[2]!, drafts[1]!, past]) };
  expect(done(begun({ ...known, firsts: { ...known.firsts, 'rule:nudge.nudged': 0 } })).slice(0, 3)).toEqual([1, 0, 1]);
});

test('whom a habit nudges goes by how the habits are at that moment, and by the cards it has just then', () => {
  const { habits, ...rest } = writes('nudge', [does('light', 'dark'), does('shield', 'draught')]);
  const life = { ...rest, habits: habits.map((h) => ({ ...h })) };
  const [first, second] = life.habits as [Habit, Habit];
  expect(nextTo(life, first)).toBe(second);
  expect(nextTo(life, { ...first, dos: [...first.dos, { p: 'nudge', key: 'stay', args: {} }] })).toBeUndefined();
  expect(nextTo(life, first)).toBe(second);
  second.on = false;
  expect(nextTo(life, first)).toBeUndefined();
  const third = { ...second, id: second.id + 1, on: true };
  life.habits.push(third);
  expect(nextTo(life, first)).toBe(third);
});

test('whoever comes back to habits that nudged each other into something can have them stop it for a while', () => {
  const gone = pass(pass(writes('nudge', [does('shield', 'draught'), does('light', 'dark'), does('feed', 'low')]), 60), 8 * 3600, false);
  expect(gone.story.counts['nudge.dance']).toBeGreaterThan(0);
  const calm = (l: Life) => game.offers(l).filter((o) => o.key === 'calm');
  expect(calm(gone)).toEqual([]);
  const back = pass(gone, 700);
  const [first] = calm(back);
  expect(first).toMatchObject({ args: { where: '@ember' } });
  const still = game.step(back, { do: 'deed', ...first! });
  const nudged = (l: Life) => Object.values(state<Nudge>(l, 'nudge').often).reduce((n, x) => n + x, 0);
  expect(nudged(pass(back, 290))).toBeGreaterThan(nudged(back));
  expect(nudged(pass(still, 290))).toBe(nudged(still));
  expect(nudged(pass(still, 900))).toBeGreaterThan(nudged(still));
});

test('habits that set each other off sit down in the end', () => {
  // The dish is full enough to drown the flame, which makes it dark.
  const life = begun(writes('nudge', [does('light', 'dark'), does('feed', 'low')]));
  expect(Math.max(...done(life))).toBeLessThanOrEqual(6);
  expect(life.firsts).toHaveProperty(['failure:nudge.dance']);
});

/** It is dark again as often as this, as soon as somebody has struck a match. */
const darkens = (life: Life, n: number): Life => {
  for (let i = 0; i < n; i++) {
    const s = state<{ lit: boolean; steady: number }>(life, 'ember');
    life = pass({ ...life, pastimes: { ...life.pastimes, ember: { ...life.pastimes.ember!, s: { ...s, lit: false, steady: 18, wax: 900 } } } }, 4);
  }
  return life;
};

test('habits that wait for the same thing take turns, and a turn that came to nothing can be given to the next', () => {
  const other = does('light', 'dark', [{ p: 'ember', key: 'wax', op: 'atLeast', v: 100 }]);
  const blind = does('light', 'dark', [{ p: 'ember', key: 'wax', op: 'under', v: 100 }]);
  expect(done(darkens(writes('turns', [does('light', 'dark'), other]), 6))).toEqual([3, 3]);
  const spoilt = writes('turns', [does('light', 'dark'), blind]);
  expect(done(darkens(spoilt, 6))).toEqual([3, 0]);
  expect(darkens(spoilt, 6).story.unanswered['ember.dark']).toBe(3);
  const pass_ = { name: 'pass', when: { p: 'turns', key: 'spoilt' }, ifs: [], dos: [{ p: 'turns', key: 'pass', args: {} }] };
  const seen = writes('turns', [does('light', 'dark'), blind, pass_]);
  const wise = { ...seen, pastimes: { ...seen.pastimes, turns: { ...seen.pastimes.turns!, s: { ...state<Turns>(seen, 'turns'), n: 100 } } } };
  expect(done(darkens(wise, 6)).slice(0, 2)).toEqual([6, 0]);
  expect(darkens(wise, 6).story.unanswered).not.toHaveProperty(['ember.dark']);
  // Whoever has a turn can pass it on as well, and nobody is asked twice.
  const [first, second] = [does('light', 'dark'), does('light', 'dark', [{ p: 'ember', key: 'lit', op: 'is', v: 'lit' }])];
  const kind = writes('turns', [{ ...first, dos: [...first.dos, ...pass_.dos] }, { ...second, dos: [{ p: 'ember', key: 'trim', args: {} }] }]);
  const polite = darkens({ ...kind, pastimes: { ...kind.pastimes, turns: wise.pastimes.turns! } }, 1);
  expect(polite.habits.map((h) => [h.heard, h.done])).toEqual([[1, 1], [1, 1]]);
});

test('where habits take turns, one that has not been thanked still does one in three of what it is asked for, in whatever order the rules were dealt', () => {
  const other = (v: number) => does('light', 'dark', [{ p: 'ember', key: 'wax', op: 'atLeast', v }]);
  const life = writes('turns thanks', [does('light', 'dark'), other(100), other(200)]);
  const owed = Object.fromEntries(life.habits.map((h) => [h.id, 10]));
  for (const twists of [['past', 'turns', 'thanks'], ['past', 'thanks', 'turns']])
    expect(done(darkens({ ...life, twists, pastimes: { ...life.pastimes, thanks: { ...life.pastimes.thanks!, s: { ...state<Thanks>(life, 'thanks'), owed } } } }, 18))).toEqual([2, 2, 2]);
});

test('one that leaves something be has nobody to nudge, and has its turn like any other', () => {
  const leave = (on: string): HabitDraft => ({ name: 'leave', when: { p: 'ember', key: on }, ifs: [], dos: [{ p: 'mind', key: 'leave', args: { long: 'now' } }] });
  const drafts = [does('light', 'dark'), leave('low'), does('shield', 'draught')];
  expect(done(begun(writes('nudge', drafts)))).toEqual([1, 1, 0]);
  expect(done(begun(writes('nudge', [leave('dark'), does('light', 'low')])))).toEqual([1, 0]);
  // It was nudged and not asked about the tallow, so whoever is asked about that hears of it.
  const back = { ...leave('low'), dos: [{ p: 'mind', key: 'leave', args: { long: 'back' } }] };
  expect(begun(writes('nudge', [drafts[0]!, back])).quiet).toEqual([]);
  let life = writes('turns', [leave('dark'), does('light', 'dark')]);
  for (let i = 0; i < 200 && life.habits[1]!.done === 0; i++) life = pass(life, 1);
  expect(done(life)).toEqual([1, 1]);
});

test('a later life from before there was what every one ends with gets it as its last, and nothing else of its deal changes', () => {
  const saved = (name: string) => read(readFileSync(new URL(`./saves/${name}.json`, import.meta.url), 'utf8'), game.pastimes).life;
  const [going, over] = [saved('v5-second-life'), saved('v5-second-life-finished')];
  const last = pastimes.find((p) => p.last)!.id;
  for (const life of [going, over]) {
    expect(life.deal).not.toContain(last);
    const back = game.step(life, { do: 'return' });
    expect(back.deal).toEqual([...life.deal, last]);
    expect(game.step(back, { do: 'return' }).deal).toEqual(back.deal);
    // One that is still going meets it in its turn. One that had come to its end goes on at once.
    expect(Object.keys(back.pastimes)).toEqual([...Object.keys(life.pastimes), ...(life === over ? [last] : [])]);
  }
  expect(isOver(over)).toBe(true);
  expect(isOver(game.step(over, { do: 'return' }))).toBe(false);
  // Whoever knew the last one and went on without finishing it is through with it as well.
  const { bazaar } = over.pastimes;
  const went = { ...over, pastimes: { ...over.pastimes, bazaar: { ...bazaar!, folded: false, left: true as const } } };
  expect(Object.keys(game.step(went, { do: 'return' }).pastimes)).toContain(last);
});

test('a life that was under way before there were these rules is dealt neither, now or when somebody comes back to it', () => {
  const life = read(readFileSync(new URL('./saves/v5-second-life.json', import.meta.url), 'utf8'), game.pastimes).life;
  const back = pass(game.step(pass(life, 8 * 3600, false), { do: 'return' }), 600);
  expect(back.twists).toEqual(life.twists);
  for (const id of ['nudge', 'turns']) expect(Object.keys(back.pastimes)).not.toContain(id);
});

test.each(twists.slice(1).map((t) => [t.id] as const))('time away gives the same life as watching where %s is the rule', (id) => {
  const start = pass(awake(under([id], [habit(old, 'Strike a match'), habit(old, 'Cup a hand round it')])), 200);
  const to = start.now + 5000;
  let watched = start;
  while (watched.now < to) watched = game.step(watched, { do: 'pass', to: Math.min(to, watched.now + 7) });
  expect(game.step(start, { do: 'pass', to })).toEqual(watched);
});

test('an absence in a later life can be lived again, and is the same night with the same habits', () => {
  const left = pass(under(['children'], [habit(old, 'Strike a match')]), 300);
  const [one, two] = [1, 2].map(() => [...again(game, left, left.habits, left.now + 2 * 3600)].at(-1)!);
  expect(one).toEqual(two);
  const known = new Set(one!.habits.map((h) => h.id));
  expect(one!.calls.filter((c) => !known.has(c.h))).toEqual([]);
});

test('every rule has words for all it says, and is below the pastimes', () => {
  for (const t of twists as readonly Twist[]) {
    expect(t.no).toBeLessThan(0);
    expect(t.rule).toMatch(/\.$/);
  }
  expect(new Set(twists.map((t) => t.no)).size).toBe(twists.length);
});

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

test('the end of a life can be taken back until something has been done in the next, also after the page was closed', () => {
  vi.useFakeTimers({ now: 1e12 });
  const store: Record<string, string> = { ennui: write({ ...read(text, game.pastimes), wall: 1e12 }) };
  vi.stubGlobal('localStorage', { getItem: (k: string) => store[k] ?? null, setItem: (k: string, v: string) => { store[k] = v; } });
  const first = new Session(game);
  const before = first.life;
  first.end([]);
  expect(first.life.no).toBe(2);
  const second = new Session(game);
  vi.advanceTimersByTime(5000);
  second.catchUp();
  second.takeBack();
  expect(second.life).toEqual(before);
  second.end([]);
  second.send({ do: 'deed', p: 'ember', key: 'light' });
  second.takeBack();
  expect(second.life.no).toBe(2);
});

test('an old habit that goes away unanswered says that there was no room only where there was none', () => {
  const life = under(['past']);
  const told = (wonder: number): string => {
    const now = structuredClone(life);
    const [mine] = life.before;
    // It has let itself in once already, and does so no more.
    Object.assign(now, { wonder, firsts: { ...now.firsts, 'failure:past.itself': 0 } });
    Object.assign(state<Past>(now, 'past'), { came: 1, since: 80, door: { id: mine!.id, card: -1, done: 1, draft: { name: 'Hum', when: mine!.when, ifs: [], dos: mine!.dos } } });
    const gone = pass(now, 60).lately.find((t) => t.p === 'past' && t.kind === 'gone')!;
    // Nobody has to have looked up while it stood there: it is said in any case.
    expect(gone.w).toBeGreaterThanOrEqual(12);
    return sayTale(gone, game.pastimes);
  };
  const [room, none] = [told(200), told(-24)];
  expect(room).toBe('Nobody answered the door. “Hum”, your habit from the life before, has gone again.');
  expect(none).toBe('Nobody answered the door. “Hum”, your habit from the life before, has gone again. There was no room for it in any case.');
});
