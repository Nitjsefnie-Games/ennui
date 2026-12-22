import { readFileSync } from 'node:fs';
import { afterEach, expect, test, vi } from 'vitest';
import { again } from '../src/core/again.ts';
import { createGame } from '../src/core/game.ts';
import { cardsHeld, cardsIn, habitCost, mind, roomFor } from '../src/core/habits.ts';
import { MEMORIES } from '../src/core/lives.ts';
import { read, write } from '../src/core/save.ts';
import type { Habit, HabitDraft, Keepsake, Life, Pastime, Twist } from '../src/core/types.ts';
import { pastimes } from '../src/pastimes/index.ts';
import type { Children } from '../src/twists/children.ts';
import type { Foretold } from '../src/twists/foretold.ts';
import { twists } from '../src/twists/index.ts';
import { crowd, type Past } from '../src/twists/past.ts';
import type { Thanks } from '../src/twists/thanks.ts';
import { Session } from '../src/ui/session.ts';
import { MANNERS, play } from './players.ts';
import { took } from './speed.ts';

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

test('nobody keeps more than three things', () => {
  const all = game.keepable(old);
  expect(end(old, all.slice(0, MEMORIES + 1))).toBe(old);
  expect(end(old, all.slice(0, MEMORIES))).toMatchObject({ no: 2 });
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

const many = ['ember', 'hamlet', 'a', 'b', 'c', 'd', 'e'].map((id, i): Pastime => ({
  id, no: 1 + i, name: id, v: 1, begin: () => ({}), beat: () => 100, signals: {}, senses: {}, deeds: {}, tales: {},
}));
/** The next life of somebody who has finished everything in this one. */
const finish = (life: Life): Life => ({ ...life, pastimes: { ...life.pastimes, ...Object.fromEntries(life.deal.map((id) => [id, { ...(life.pastimes[id] ?? { v: 1, opened: 0, next: 1, s: {} }), folded: true }])) } });

test('a later life begins with the first two, and never has the same three after them twice running, nor the same two rules', () => {
  const by = createGame(many, twists);
  for (let seed = 0; seed < 20; seed++) {
    let life = by.begin(seed);
    const rules: string[] = [];
    for (let no = 2; no < 8; no++) {
      const next = by.step(finish(life), { do: 'end', keep: [] });
      const three = (l: Life) => l.deal.slice(2).sort().join();
      expect(next.deal.slice(0, 2)).toEqual(['ember', 'hamlet']);
      expect(new Set(next.deal).size).toBe(5);
      expect(three(next)).not.toBe(three(life));
      expect(next.twists).toHaveLength(3);
      expect(next.twists[0]).toBe('past');
      expect(next.twists.slice(1).sort().join()).not.toBe(rules.at(-1));
      rules.push(next.twists.slice(1).sort().join());
      life = next;
    }
  }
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

test('a habit has a child that is like it but for one card, and what was kept is never lost to it', () => {
  const next = under(['children'], [habit(old, 'Strike a match')]);
  let life = next;
  for (let i = 0; i < 300 && life.habits.length < 2; i++) life = pass(life, 10);
  const [parent, child] = life.habits as [Habit, Habit];
  expect(child.name).toBe(`${parent.name} II`);
  expect([parent.on, child.on]).toEqual([false, true]);
  expect(state<Children>(life, 'children').lines[child.id]).toMatchObject({ parent: parent.id });
  const back = game.step(life, { do: 'deed', p: 'children', key: 'back', args: { which: `h${child.id}` } });
  expect(back.habits.map((h) => [h.name, h.on])).toEqual([[parent.name, true]]);
  // However long the two are compared, the one that was kept can be had back, and still takes no room.
  const later = pass(life, 86_400, false);
  const kept = later.habits.find((h) => h.id === parent.id)!;
  expect(kept.nature).toBe(true);
  const aside = { ...later, habits: later.habits.map((h) => (h === kept ? { ...h, on: false } : h)) };
  const awake = game.step(aside, { do: 'rest', id: kept.id, on: true });
  expect(awake.habits.find((h) => h.id === kept.id)!.on).toBe(true);
  expect(cardsHeld(awake)).toBe(cardsHeld(aside));
});

test('what is written before it happens does happen, unless somebody does something about it', () => {
  const life = pass(under(['foretold']), 200);
  const { right, crossed } = state<Foretold>(life, 'foretold');
  expect(right).toBeGreaterThan(0);
  expect(right).toBeGreaterThan(crossed);
});

test.each(twists.slice(1).map((t) => [t.id] as const))('time away gives the same life as watching where %s is the rule', (id) => {
  const start = pass(under([id], [habit(old, 'Strike a match'), habit(old, 'Cup a hand round it')]), 200);
  const to = start.now + 5000;
  let watched = start;
  while (watched.now < to) watched = game.step(watched, { do: 'pass', to: Math.min(to, watched.now + 7) });
  expect(game.step(start, { do: 'pass', to })).toEqual(watched);
});

test('thirty days away catch up quickly in a later life, whatever its rules are', () => {
  const kept = ['Strike a match', 'Cup a hand round it', 'Feed it tallow'].map((n) => habit(old, n));
  for (const rules of [['echo', 'thanks'], ['children', 'foretold']]) {
    let life = under(rules, kept);
    // Everything is open and nothing is left out: whoever goes on at once has the least to show for it.
    for (const next of life.deal.slice(1)) {
      life = pass(life, 30);
      const last = life.deal.findLast((id) => life.pastimes[id])!;
      life = { ...life, pastimes: { ...life.pastimes, past: { ...life.pastimes.past!, s: { ...state<Past>(life, 'past'), told: last } } } };
      life = game.step(life, { do: 'deed', p: 'past', key: 'go' });
      expect(Object.keys(life.pastimes), `${last} was not left for ${next}`).toContain(next);
    }
    const written = { name: 'x', when: { p: 'foretold', key: 'ill' }, ifs: [], dos: [{ p: 'ember', key: 'shield', args: {} }] };
    if (rules.includes('foretold')) life = game.step({ ...life, ennui: 100, wonder: 1000, firsts: { ...life.firsts, 'signal:foretold.ill': 0 } }, { do: 'write', habit: written });
    expect(life.habits.length).toBeGreaterThan(2);
    expect(took(`thirty days under ${rules.join(' and ')}`, () => game.step(life, { do: 'pass', to: life.now + 30 * 86_400 }))).toBeLessThan(500);
  }
}, 30_000);

test('an absence in a later life can be lived again, and is the same night with the same habits', () => {
  const left = pass(under(['children'], [habit(old, 'Strike a match')]), 300);
  const [one, two] = [1, 2].map(() => [...again(game, left, left.habits, left.now + 2 * 3600)].at(-1)!);
  expect(one).toEqual(two);
  const known = new Set(one!.habits.map((h) => h.id));
  expect(one!.calls.filter((c) => !known.has(c.h))).toEqual([]);
});

test.each(pastimes.slice(2).flatMap((p) => [1, 2, 3].map((times) => [p.no, times, p] as const)))('pastime %i can be played by whoever has finished it so often: %i', (_, times, spec) => {
  const by = createGame([{ ...spec, later: false }]);
  // Whoever wears the hat was kept, and reads out every card there is.
  const start = { ...by.begin(times), finished: { [spec.id]: times }, no: 1 + times };
  if (spec.id === 'skirmish') (start.pastimes.skirmish!.s as { reader: boolean }).reader = true;
  for (const manner of MANNERS.filter((m) => ['greedy', 'tinkerer'].includes(m.name))) {
    const { life } = play(by, manner, times, { from: start, now: 1500 });
    expect(life.now).toBeGreaterThanOrEqual(1500);
    expect(Object.keys(life.firsts).length).toBeGreaterThan(20);
  }
}, 30_000);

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
