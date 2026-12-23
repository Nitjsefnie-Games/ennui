import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { createGame } from '../src/core/game.ts';
import { read, write } from '../src/core/save.ts';
import type { Beside, Ctx, Doing, Habit, HabitDraft, Life, Pastime, Plan, Tick } from '../src/core/types.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { twists } from '../src/twists/index.ts';
import { took } from './speed.ts';

const HOUR = 3600;

/** What it keeps: the worst it has found to do next door, how far it is with looking for a better card, and what came of it. */
interface Lookout {
  at: Tick;
  worst: Doing | null;
  tried: number;
  lived: Tick;
  best: HabitDraft | null;
  gave: string;
}

/** Somebody next door lives by the habits of the life before. It spoils an hour of that, and looks for the card that would have saved it. */
const lookout: Pastime<Lookout> = {
  id: 'lookout', no: 90, name: 'Lookout', v: 1, asks: true,
  begin: () => ({ at: 0, worst: null, tried: 0, lived: 0, best: null, gave: '' }),
  beat(s, ctx) {
    if (s.gave || ctx.now - ctx.here > 60) return 60;
    const { deal, live, offers, variants, judge, parting, say } = ctx.beside!;
    const plan: Plan = { house: { seed: 7, deal: deal.slice(0, 1) }, habits: ctx.before, seconds: HOUR };
    const spoilt = (by: Doing | null, habits = plan.habits!): Plan => ({ ...plan, habits, doings: by ? [by] : [] });
    if (s.at < HOUR / 4) {
      s.at += 60;
      for (const { say: _, ...card } of offers({ ...plan, seconds: s.at }).filter((x) => 'key' in x)) {
        const by = { ...card, after: s.at };
        if (judge(live(spoilt(s.worst))!, live(spoilt(by))!).better < 0) s.worst = by;
      }
      return 1;
    }
    const ways = ctx.before.flatMap((h) => variants(spoilt(s.worst), h).map(({ draft }) => ({ ...draft, id: h.id })));
    const mended = (draft: HabitDraft | null) => spoilt(s.worst, ctx.before.map((h) => (h.id === draft?.id ? draft : h)));
    const way = ways[s.tried];
    if (!way) {
      s.gave = say(parting(live(spoilt(s.worst))!, live(mended(s.best))!)!.card!);
      return 60;
    }
    // Half of an hour in each beat.
    const night = live(mended(way), (s.lived += HOUR / 2));
    if (!night) return 1;
    if (judge(live(mended(s.best))!, night).better > 0) s.best = way;
    [s.tried, s.lived] = [s.tried + 1, 0];
    return 1;
  },
  signals: {}, senses: {}, deeds: {}, tales: {},
  fares: { parts: () => [{ key: 'half', n: 500 }], words: { half: ['more', 'less'] }, by: 'nothing', say: () => 'Nothing to say.' },
};

const words = ['draught', 'smoke', 'low', 'dark'] as const;
const does = { draught: 'shield', smoke: 'trim', low: 'feed', dark: 'light' };
/** Four habits that look after a candle very well, for as long as it never goes out with a long wick. */
const four: HabitDraft[] = words.map((key, i) => ({
  id: i + 1, name: does[key], when: { p: 'ember', key }, dos: [{ p: 'ember', key: does[key], args: {} }],
  ifs: key === 'dark' ? [{ p: 'ember', key: 'wick', op: 'under' as const, v: 500 }] : [],
}));
const known = Object.fromEntries([...words.flatMap((w) => [`signal:ember.${w}`, `deed:ember.${does[w]}`]), 'sense:ember.wick', 'sense:ember.wax'].map((k) => [k, true as const]));
const hole = four[3]!.ifs[0]!;

const save = (name: string) => read(readFileSync(new URL(`./saves/${name}.json`, import.meta.url), 'utf8'), createGame(pastimes, twists).pastimes).life;

/** A life under way, with one more pastime opened in it. */
function joined(life: Life, spec: Pastime<never>) {
  const game = createGame([...pastimes, spec as unknown as Pastime], twists);
  const place = { v: spec.v, opened: life.now, folded: false, next: life.now + 1, s: spec.begin({} as Ctx) };
  return { game, life: { ...life, here: life.now, deal: [...life.deal, spec.id], pastimes: { ...life.pastimes, [spec.id]: place } } };
}
const start = { ...save('v5-second-life'), before: four as Habit[], known };
const { game, life } = joined(start, lookout as unknown as Pastime<never>);
const found = (l: Life) => l.pastimes.lookout!.s as Lookout;
const pass = (l: Life, seconds: number, by = game, here = true) => by.step(l, { do: 'pass', to: l.now + seconds, here });
const EVENING = 1500;
const evening = pass(life, EVENING);

test('somebody next door can be spoilt a night, and the card that gave way is found, and a better one', () => {
  const { worst, best, gave } = found(evening);
  expect(worst).toMatchObject({ p: 'ember' });
  expect(gave).toBe('if the wick is under 5 tenths');
  expect(best).toMatchObject({ id: 4 });
  expect(best!.ifs).not.toContainEqual(hole);
});

test('it comes to the same however the time was passed, and when the page was closed on the way', () => {
  let watched = life;
  while (watched.now < evening.now) watched = pass(watched, Math.min(7, evening.now - watched.now));
  expect(watched).toEqual(evening);
  const half = pass(life, 100);
  expect(found(half).best ?? found(half).worst).not.toBeNull();
  expect(found(half).gave).toBe('');
  const other = createGame([...pastimes, lookout as unknown as Pastime], twists);
  const loaded = read(write({ wall: 0, life: half }), other.pastimes).life;
  expect(found(pass(loaded, EVENING - 100, other))).toEqual(found(evening));
});

/** What is open besides, and what there is of habits: all that a night beside this life could have touched. */
const outside = ({ pastimes: { lookout: _, ...rest }, habits, story, ennui, heard }: Life) => ({ rest, habits, story, ennui, heard });
const idle = joined(start, { ...lookout, beat: () => 1, asks: undefined } as unknown as Pastime<never>);

test('nothing that is done next door or thought through here reaches the life outside', () => {
  expect(outside(evening)).toEqual(outside(pass(idle.life, EVENING, idle.game)));
  const before = structuredClone(life);
  const at = game.look(life, 'lookout').beside!;
  for (const by of at.offers({ seconds: 600 }).slice(0, 20)) at.live({ seconds: HOUR, doings: [{ ...by, after: 600 }], twists: life.twists });
  expect(life).toEqual(before);
});

test('a night is the same whatever was asked before it, in another game, and after something has changed here', () => {
  const plan: Plan = { house: { seed: 3, deal: start.deal.slice(0, 2) }, habits: save('v5-second-life').before, seconds: HOUR };
  const at = game.look(life, 'lookout').beside!;
  expect(at.live(plan, 600)).toBeUndefined();
  for (let seed = 10; seed < 13; seed++) at.live({ ...plan, house: { seed, deal: ['ember'] } });
  const other = joined({ ...start, known: { ...known } }, lookout as unknown as Pastime<never>);
  expect(at.live(plan)).toEqual(other.game.look(other.life, 'lookout').beside!.live(plan));
  // Habits act in the middle of a moment, and whoever asks once more is told how it is now.
  const now = structuredClone(life);
  const here = game.look(now, 'lookout').beside!;
  const lit = here.live({ seconds: 60, habits: [] })!;
  Object.assign(now.pastimes.ember!.s as object, { lit: false });
  expect(here.live({ seconds: 60, habits: [] })!.fared.ember).not.toEqual(lit.fared.ember);
});

test('a habit that rests can be tried, and one without a number gets one that nobody has', () => {
  const [h] = start.habits as [Habit];
  const resting = { ...life, habits: life.habits.map((x) => (x.id === h.id ? { ...x, on: false } : x)) };
  const at = game.look(resting, 'lookout').beside!;
  const { id: _, ...draft } = four[1]!;
  const night = at.live({ seconds: HOUR, habits: [{ ...h, on: true }, draft] })!;
  expect(night.habits.map((x) => x.on)).toEqual([true, true]);
  expect(start.habits.map((x) => x.id)).not.toContain(night.habits[1]!.id);
});

const alone = createGame(pastimes, twists);
test('a night here that has not been is the night that comes, with the same things done by hand', () => {
  const at = game.look(life, 'lookout').beside!;
  const calm = { ...start, here: start.now, twists: [], pastimes: Object.fromEntries(start.deal.flatMap((id) => (start.pastimes[id] ? [[id, start.pastimes[id]]] : []))) };
  const [by] = at.offers({ seconds: 600 }).filter((x) => 'key' in x).filter((x) => x.key === 'put');
  const { say, ...card } = by!;
  expect(say).toMatch(/^put .+ at .+/);
  let real = alone.step(alone.step(calm, { do: 'leave' }), { do: 'pass', to: start.now + 600 });
  real = alone.step(alone.step(real, { do: 'deed', ...card }), { do: 'pass', to: start.now + HOUR });
  const night = at.live({ seconds: HOUR, doings: [{ ...card, after: 600 }] })!;
  expect(night.counts).toEqual(real.story.counts);
  expect(night.unanswered).toEqual(real.story.unanswered);
  expect(night.counts).not.toEqual(at.live({ seconds: HOUR })!.counts);
});

test('whoever asks is in none of the lives they ask for, and the rules in these are theirs to choose', () => {
  const at = game.look(life, 'lookout').beside!;
  const places = (plan: Omit<Plan, 'seconds'>) => Object.keys(at.live({ ...plan, seconds: 60 })!.fared);
  expect(at.deal).toEqual(start.deal);
  expect(places({ house: { seed: 1, deal: ['ember', 'lookout'] } })).toEqual(['ember']);
  expect(places({})).toEqual(start.deal.filter((id) => start.pastimes[id]));
  const thanked = (rules: string[]) => at.live({ seconds: 8 * HOUR, twists: rules })!.calls.length;
  expect(thanked(['thanks'])).toBeLessThan(thanked([]));
  // A rule that this life does not have cannot be had here.
  expect(thanked(['foretold'])).toBe(thanked([]));
});

test('somebody from outside can be sent next door, and the card gives way that whoever reads the habits would name', () => {
  const at = game.look(life, 'lookout').beside!;
  const plan: Plan = { house: { seed: 7, deal: ['ember'] }, habits: four, seconds: HOUR };
  const nights = Array.from({ length: 15 }, (_, i) => (i + 1) * 60).flatMap((after) => {
    const blow = at.offers({ ...plan, seconds: after }).find((x) => 'visit' in x && x.visit === 'blow');
    return blow ? [{ ...plan, doings: [{ p: 'ember', visit: 'blow', after }] }] : [];
  });
  const [mended] = [four.map((h) => (h.id === 4 ? { ...h, ifs: [] } : h))];
  // The wick is long at some of these moments, and then nobody strikes a match.
  const dark = nights.filter((x) => at.live(x)!.calls.some((c) => c.h === 4 && c.card === 1 && c.at === x.doings[0]!.after));
  expect(dark.length).toBeGreaterThan(0);
  expect(dark.length).toBeLessThan(nights.length);
  for (const x of dark) {
    const [was, now] = [at.live(x)!, at.live({ ...x, habits: mended })!];
    expect(was.counts['ember.visited']).toBeGreaterThan(0);
    expect(at.judge(was, now).better).toBe(1);
    expect(at.parting(was, now)).toMatchObject({ how: 'freed', h: 4, card: hole });
  }
});

test('a night can be looked at closely, in a house that has been lived in for a while', () => {
  const at = game.look(life, 'lookout').beside!;
  const [whole, day] = [four.map((h) => ({ ...h, ifs: [] })), 24 * HOUR];
  const house = { seed: 7, deal: ['ember'], age: day };
  const after = [600, 610, 620, 630, 640, 650].find((x) => at.offers({ house, habits: whole, seconds: x }).some((o) => 'visit' in o && o.visit === 'gale'))!;
  const plan: Plan = { house, habits: whole, seconds: HOUR, closely: true, doings: [{ p: 'ember', visit: 'gale', after }] };
  const { seen, heard, ...night } = at.live(plan)!;
  const plain = at.live({ ...plan, closely: undefined } as Plan)!;
  expect(night).toEqual(plain);
  expect([night.from, night.to]).toEqual([day, day + HOUR]);
  expect(seen!['ember.wax']).toHaveLength(night.fared.ember!.length);
  expect(new Set(seen!['ember.hand'])).toEqual(new Set(['up', 'down']));
  expect(heard!.some((x) => x.key === 'draught' && x.at === day + after)).toBe(true);
  // With nobody to strike a match the dark is heard of all the same.
  const unlit = at.live({ ...plan, habits: whole.slice(0, 3) })!;
  expect(unlit.calls.some((c) => c.h === 4)).toBe(false);
  expect(unlit.heard!.some((x) => x.key === 'dark')).toBe(true);
  // How old it is counts as lived.
  expect(at.live(plan, day)).toBeUndefined();
  expect(at.live(plan, day + HOUR)).toBeDefined();
  // What is met there is what a player can meet, and nobody has met the hand.
  expect(at.variants(plan, whole[0]!).some((v) => v.draft.ifs.some((c) => c.key === 'hand'))).toBe(false);
});

test('a house can be handed over as the night begins, and is then the same whoever has it', () => {
  const at = game.look(life, 'lookout').beside!;
  const whole = four.map((h) => ({ ...h, ifs: [] }));
  const house = { seed: 7, deal: ['ember'], age: 2700, until: whole };
  const plan = (habits: HabitDraft[], more: Partial<Plan> = {}): Plan => ({ house, habits, seconds: 1200, closely: true, ...more });
  const was = at.live(plan(whole))!;
  // Handed over to the same habits, it is the night it was, and only the habits know that they have just come.
  const { habits: _, ...rest } = was;
  expect(at.live({ ...plan(whole), house: { seed: 7, deal: ['ember'], age: 2700 } })).toMatchObject(rest);
  for (const card of [{ key: 'wax', op: 'atLeast' as const, v: 300 }, { key: 'force', op: 'atLeast' as const, v: 3 }]) {
    const passes = (saw: Readonly<Record<string, unknown>>) => (saw[card.key] as number) >= card.v;
    const next = whole.map((h) => (h.id === 3 ? { ...h, ifs: [{ p: 'ember', ...card }] } : h));
    const night = at.live(plan(next))!;
    // What was so when it was asked is what stopped the card, and until then nothing was different.
    const first = was.heard!.find((x) => x.key === 'low' && !passes(x.saw))!;
    expect(night.calls.find((c) => c.h === 3 && c.card === 1)!.at).toBe(first.at);
    expect(night.heard!.filter((x) => x.at <= first.at)).toEqual(was.heard!.filter((x) => x.at <= first.at));
    expect(night.heard).not.toEqual(was.heard);
    // A house that was handed over to somebody else in between is still the same one.
    expect(at.live(plan(next, { closely: undefined } as object))!.calls).toEqual(night.calls);
    const other = game.look({ ...life, known: { ...known } }, 'lookout').beside!;
    expect(other.live(plan(next), 2700 + 600)).toBeUndefined();
    expect(other.live(plan(next))).toEqual(night);
  }
});

test('somebody borrows the matches, and it stays dark until they are back', () => {
  const at = game.look(life, 'lookout').beside!;
  const whole = four.map((h) => ({ ...h, ifs: [] }));
  const plan: Plan = { house: { seed: 7, deal: ['ember'], age: 300, until: whole }, habits: whole, seconds: 1200, closely: true };
  const blow = { p: 'ember', visit: 'blow', after: 400 };
  const dark = (night: { seen?: Record<string, unknown[]> }) => night.seen!['ember.lit']!.filter((x) => x === 'out').length;
  expect(dark(at.live({ ...plan, doings: [blow] })!)).toBe(0);
  const lent = at.live({ ...plan, doings: [{ p: 'ember', visit: 'matches', after: 300 }, blow] })!;
  expect(dark(lent)).toBeGreaterThan(20);
  expect(lent.seen!['ember.lit']!.at(-1)).toBe('lit');
});

test('nobody can be sent into the life outside, by hand or by habit', () => {
  for (const spec of pastimes) for (const key of Object.keys(spec.visits ?? {})) {
    expect(spec.deeds).not.toHaveProperty(key);
    expect(game.offers(evening).filter((x) => x.p === spec.id).map((x) => x.key)).not.toContain(key);
    expect(game.step(evening, { do: 'deed', p: spec.id, key })).toBe(evening);
    const habit = { name: 'x', when: { p: 'ember', key: 'dark' }, ifs: [], dos: [{ p: spec.id, key, args: {} }] };
    const rich = { ...evening, ennui: 100, wonder: 1000 };
    expect(game.step(rich, { do: 'write', habit })).toBe(rich);
  }
});

test('a pastime that does not say that it asks is given nothing', () => {
  expect(idle.game.look(idle.life, 'lookout').beside).toBeUndefined();
});

test('a night next door is short work, and thirty days away stay within their time for one that stops when nobody is there', () => {
  const eight = (deal: number, limit: number) => {
    const beside = (): Beside => game.look({ ...life, known: { ...known } }, 'lookout').beside!;
    const all = save('v5-second-life').before;
    const own = life.deal.slice(0, deal);
    return took(`a night in a house of ${deal}`, limit, () => beside().live({ house: { seed: 1, deal: own }, habits: all.filter((h) => own.includes(h.dos[0]!.p)), seconds: 8 * HOUR }), 15);
  };
  // A phone is about four times slower: a house of two is one short stutter, and a larger one is spread over beats.
  expect(eight(2, 20)).toBeLessThan(20);
  expect(eight(5, 40)).toBeLessThan(40);
  // Its own copy of what is known, or the nights would be remembered from the last time.
  expect(took('thirty days beside a house', 500, () => pass({ ...life, known: { ...known } }, 30 * 24 * HOUR, game, false), 5)).toBeLessThan(500);
});
