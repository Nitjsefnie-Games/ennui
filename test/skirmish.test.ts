import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { sayTale } from '../src/core/chronicle.ts';
import { createGame } from '../src/core/game.ts';
import { nameOf } from '../src/core/habits.ts';
import { withChances } from '../src/core/odds.ts';
import { read } from '../src/core/save.ts';
import type { Args, Ctx, Life } from '../src/core/types.ts';
import { causeOf } from '../src/pastimes/skirmish/cause.ts';
import { fight, type Act, type Check, type Order, type Post, type Told } from '../src/pastimes/skirmish/fight.ts';
import { would } from '../src/pastimes/skirmish/reckon.ts';
import { ahead, against, clanOf, lastOf, recalled, seatsOf, SKETCH, skirmish, tellAgain, waiting, willful, type Skirmish } from '../src/pastimes/skirmish/rules.ts';
import { onestep } from '../src/pastimes/skirmish/study.ts';
import { flipped, turned } from '../src/pastimes/skirmish/twin.ts';
import { pastimes } from '../src/pastimes/index.ts';

const game = createGame(pastimes.filter((p) => p.id === 'skirmish'));
const of = (life: Life) => life.pastimes.skirmish!.s as Skirmish;
const pass = (life: Life, seconds: number, here = true) => game.step(life, { do: 'pass', to: life.now + seconds, ...(here && { here }) });
const deed = (life: Life, key: string, args: Args = {}) => {
  const next = game.step(life, { do: 'deed', p: 'skirmish', key, args });
  expect(next, key).not.toBe(life);
  return next;
};
/** Lets whoever is at the edge of the light come, and waits until it is over. */
const raid = (life: Life) => pass(deed(of(life).phase === 'quiet' ? deed(life, 'call') : life, 'come'), 13);

const order = (check: Check, then: Act, otherwise: Act = 'wait'): Order => ({ if: check, do: then, else: otherwise });
const post = (x: number, y: number, o: Order, bent = ''): Post => ({ x, y, order: o, bent, shoes: 2 });
const wait = order('always', 'wait');
/** Where everybody is after some beats. */
function after(beats: number, ours: Post[], theirs: Post[]) {
  const told: Told = { turns: [], frames: [] };
  fight(ours, theirs, false, told);
  return { all: told.frames[beats * 2]!, turns: told.turns };
}

test('the first fight is lost, and one other word would have won it', () => {
  const lost = raid(game.begin(1));
  expect(lastOf(of(lost))!.result).toMatchObject({ held: false });
  expect(of(lost).taken).toEqual({ shoes: 'onion' });
  const told = deed(lost, 'tell', { who: 's0', what: 'do:shove' });
  expect(against(of(told), lastOf(of(told))!)).toBe(true);
  // They come as they came the last time, and leave what they took.
  const won = raid(told);
  expect(lastOf(of(won))!.result.held).toBe(true);
  expect(of(won).taken).toEqual({});
  expect(of(won).nights.map((n) => n.name)).toEqual(['the night of the left shoes']);
});

test.each([[4, 6], [7, 7]])('whoever comes up as well is told of, also where guests are standing there already (%i)', (step, many) => {
  const begun = raid(raid(game.begin(3)));
  const life = structuredClone(begun);
  const s = of(life);
  const guests = many - 1 - s.people.length;
  for (let i = 0; i < guests; i++) {
    s.people.push({ name: `Guest ${i}`, trait: 'guest', rested: false });
    s.line.push({ ...structuredClone(s.line[0]!), on: false, x: -1, y: -1 });
  }
  Object.assign(s, { step, since: 0, news: -999, recent: [true, true] });
  const later = raid(raid(raid(life)));
  expect(of(later).people.length).toBeGreaterThanOrEqual(many);
  const { tales } = game.pastimes.get('skirmish')!;
  for (let n = 2; n <= of(later).people.length; n++) expect(tales[`join-${n}`]?.say[0]!({ who: 'Moss', trait: 'sings' })).toContain('Moss');
});

test('a fight that is gone through again ends as it ended', () => {
  for (let life = raid(game.begin(2)), i = 0; i < 12; i++) {
    life = raid(life);
    const past = lastOf(of(life))!;
    expect(tellAgain(past).result).toEqual(past.result);
  }
});

test('a second band comes within three minutes to somebody who takes their time', () => {
  // Forty seconds of thought before every raid, and the second pair is never answered.
  const slow = (life: Life) => raid(pass(of(life).phase === 'quiet' ? deed(life, 'call') : life, 25));
  let life = slow(deed(pass(raid(game.begin(12)), 30), 'tell', { who: 's0', what: 'do:shove' }));
  while (of(life).clans.length < 2 && life.now < 1000) life = slow(life);
  expect(life.now).toBeLessThanOrEqual(195);
  // And nobody has answered the pair for them.
  expect(clanOf(of(life), 'onion')!.line).toHaveLength(2);
});

test('nobody does the same thing four times running', () => {
  const { turns } = after(0, [post(0, 5, wait)], [post(4, 0, order('always', 'step'))]);
  expect(turns.filter((t) => t.who === 1).slice(0, 5).map((t) => t.act)).toEqual(['step', 'step', 'step', 'bored', 'step']);
});

test('one cannot shove two, two can, and a large one counts for two', () => {
  const shove = order('always', 'shove');
  const pushed = (ours: Post[], theirs: Post[]) => after(1, ours, theirs).turns[0]!.fate;
  const two = [post(1, 2, wait), post(1, 1, wait)];
  expect(pushed([post(1, 3, shove)], two)).toBe('many');
  expect(pushed([post(1, 3, shove), post(1, 4, wait)], two)).toBe('moved');
  expect(pushed([post(1, 3, shove)], [post(1, 2, wait, 'large')])).toBe('many');
  expect(pushed([post(1, 3, shove)], [post(1, 2, wait)])).toBe('moved');
});

test('whoever fell is stepped over, and whoever lay down is fallen over', () => {
  const step = order('always', 'step');
  const lying = after(1, [post(1, 3, order('always', 'lie'))], [post(1, 2, step)]);
  expect(lying.turns.at(1)).toMatchObject({ who: 1, fate: 'tripped' });
  // A shove at nobody ends on the floor.
  const fallen = after(1, [post(1, 3, order('always', 'shove'))], [post(1, 1, step)]);
  expect(fallen.turns[0]).toMatchObject({ who: 0, fate: 'nothing' });
  expect(fallen.turns.find((t) => t.who === 1 && t.fate === 'over')).toBeDefined();
});

test('the second half of a card is asked when the first half says no', () => {
  const both: Order = { if: 'before', do: 'hold', if2: 'first', do2: 'lie', else: 'back' };
  expect(after(1, [post(0, 3, both)], [post(4, 0, wait)]).turns.filter((t) => t.who === 0).slice(0, 2).map((t) => t.part)).toEqual(['do2', 'else']);
});

test('what sent them home once does not go on doing so', () => {
  const again = [1, 2, 3, 4, 5, 6, 7, 8].filter((seed) => {
    let life = raid(deed(raid(game.begin(seed)), 'tell', { who: 's0', what: 'do:shove' }));
    // Whoever has joined since stands by the wall, so that everybody stands as before.
    for (let i = 0; i < 4 && lastOf(of(life))!.result.held; i++) {
      life = pass(deed(life, 'call'), 1);
      if (of(life).line[1]?.on) life = deed(life, 'place', { who: 's1', to: 'wall' });
      life = raid(life);
    }
    return lastOf(of(life))!.result.held;
  });
  expect(again).toEqual([]);
});

test('a habit that sees to it is enough for them to come', () => {
  let life = game.begin(3);
  life = raid(deed(raid(life), 'tell', { who: 's0', what: 'do:shove' }));
  life = game.step({ ...life, ennui: 100, wonder: 100 }, {
    do: 'write', habit: { name: 'x', when: { p: 'skirmish', key: 'edge' }, ifs: [], dos: [{ p: 'skirmish', key: 'stand', args: { as: '@long' } }] },
  });
  const { raids } = of(life);
  expect(of(pass(life, 8 * 3600, false)).raids).toBeGreaterThan(raids + 5);
});

test('nobody new comes to an empty room, and somebody does soon after it is not', () => {
  let life = raid(deed(raid(game.begin(4)), 'tell', { who: 's0', what: 'do:shove' }));
  const won = life = raid(life);
  life = pass(life, 7 * 86_400, false);
  expect(of(life).clans.map((c) => c.banner)).toEqual(['onion']);
  // At whatever moment they come back: before a raid, at the edge of the light, or in the middle of one.
  const next = pass(won, 2 * 86_400, false);
  const due = Math.max(1, of(next).until - next.now);
  const seen = new Set<string>();
  for (let i = 0; i < 40; i += 2) {
    const back = pass(next, due + i, false);
    seen.add(of(back).phase);
    expect(of(pass(back, 12)).clans.map((c) => c.banner), of(back).phase).toEqual(['onion', 'boot']);
  }
  expect([...seen].sort()).toEqual(['edge', 'fight', 'quiet']);
  expect(clanOf(of(life), 'boot')).toBeUndefined();
});

/** The same life with something changed by hand. */
function but(life: Life, change: (s: Skirmish) => void): Life {
  const next = structuredClone(life);
  change(of(next));
  return next;
}
const someone = (x: number, y: number, o: Order) => ({ on: true, x, y, order: o });

test('a goat that was taken is theirs, and can be seen', () => {
  const life = but(game.begin(6), (s) => {
    s.people.push({ name: 'The goat', trait: 'goat', rested: false });
    s.line.push(someone(0, 3, wait));
    s.taken = { goat: 'onion' };
  });
  expect(waiting(of(life)).map((p) => p.bent)).toEqual(['', 'goat']);
  const { told, seats, band } = tellAgain(lastOf(of(raid(life)))!);
  // Everybody in the fight is either one of yours who stands there or one of those that are shown.
  expect(seats).toEqual([0]);
  expect(seatsOf(of(life).people, of(life).line, of(life).taken)).toEqual([0]);
  expect(told.frames[0]!.length).toBe(seats.length + band.length);
});

test('without a door the last of them comes in where it was, unless somebody stands there', () => {
  const life = but(game.begin(7), (s) => {
    s.clans[0]!.line.push({ x: 0, y: 0, order: order('before', 'shove', 'step'), read: false });
    s.taken = { door: 'onion' };
  });
  expect(waiting(of(life))[1]).toMatchObject({ x: 4, y: 5 });
  expect(waiting(of(but(life, (s) => { s.line[0] = someone(4, 5, wait); })))[1]).toMatchObject({ x: 0, y: 0 });
});

test('a temper bends an order, always in the same way', () => {
  const acts = (bent: string, o: Order) => after(1, [post(1, 3, o, bent)], [post(1, 2, wait)]).turns.filter((t) => t.who === 0).slice(0, 2).map((t) => t.act);
  expect(acts('afraid', order('always', 'hold'))).toEqual(['back', 'hold']);
  expect(acts('stubborn', order('always', 'back'))[0]).toBe('wait');
  expect(acts('gentle', order('always', 'shove'))[0]).toBe('swap');
  expect(acts('thrifty', order('always', 'throw'))[0]).toBe('wait');
});

test('at the other light somebody has to go over, and only a hand can look who lit it again', () => {
  const begun = but(game.begin(8), (s) => {
    const [clan] = s.clans;
    s.clans.push({ ...clan!, banner: 'light', line: [{ x: 4, y: 0, order: wait, read: true }] });
    s.banner = 'light';
  });
  const stared = raid(begun);
  expect(of(stared)).toMatchObject({ relit: false, taken: {} });
  // After the first of these nights something says that there is a way over, and says it once.
  const across = (life: Life) => life.story.counts['skirmish.across'] ?? 0;
  expect(across(stared)).toBe(1);
  expect(across(raid(raid(stared)))).toBe(1);
  const over = raid(but(stared, (s) => { s.line[0]!.order = order('always', 'step'); }));
  expect(of(over).relit).toBe(true);
  expect(over.story.counts['skirmish.dark']).toBe(1);
  // One of yours who is pushed into it is not taken for one of theirs.
  const pushed = raid(but(stared, (s) => {
    s.people = [s.people[0]!, { name: 'Oda', trait: 'looks', rested: false }];
    s.line = [someone(2, 2, order('always', 'shove')), someone(2, 1, wait)];
  }));
  expect(pushed.lately.find((t) => t.kind === 'dark-own')!.d).toEqual({ who: 'Oda' });
  // Nothing else comes while that is still to be seen.
  expect(of(pass(over, 300)).phase).toBe('quiet');
  const past = deed(over, 'look');
  expect(past.pastimes.skirmish!.folded).toBe(true);
  // After that they come when they are shown a light, or seldom.
  expect(of(pass(past, 3600)).raids).toBe(of(past).raids);
  expect(of(raid(past)).raids).toBe(of(past).raids + 1);
});

test('a habit that asks for all of them every night does not hold the story back', () => {
  let life = but(raid(deed(raid(game.begin(9)), 'tell', { who: 's0', what: 'do:shove' })), (s) => { s.asked = 0; });
  life = game.step({ ...life, ennui: 100, wonder: 100, firsts: { ...life.firsts, 'deed:skirmish.all': 0 } }, {
    do: 'write', habit: { name: 'x', when: { p: 'skirmish', key: 'edge' }, ifs: [], dos: [{ p: 'skirmish', key: 'all', args: {} }] },
  });
  expect(life.habits).toHaveLength(1);
  for (let i = 0; i < 900; i++) life = pass(life, 1);
  expect(of(life).clans.length).toBeGreaterThan(2);
});

/** A night on which they have all been asked, until the last of them has been or something else has come. */
function asksAll(life: Life): Life {
  let now = deed(but(life, (s) => { Object.assign(s, { asked: Math.max(0, s.asked), phase: 'quiet', hand: -999, until: life.now + 60 }); }), 'all');
  for (let i = 0; i < 400 && of(now).kept >= 0; i++) now = pass(now, 1);
  expect(of(now).kept).toBe(-1);
  return now;
}
test('whoever asks for all of them in one night hears each time how many were kept out, and never twice in the same words in a row', () => {
  const begun = but(raid(game.begin(9)), (s) => {
    const [clan] = s.clans;
    // Nothing of the story comes in between.
    s.step = 99;
    for (const banner of ['boot', 'ladle'] as const) s.clans.push({ ...structuredClone(clan!), banner });
  });
  let life = begun;
  const said: string[] = [];
  for (let i = 0; i < 3; i++) {
    life = asksAll(life);
    const tale = life.lately.findLast((t) => t.kind.startsWith('rush-'))!;
    // Worth enough to be said whatever else there is to say.
    expect(tale.w).toBeGreaterThanOrEqual(12);
    said.push(sayTale(tale, game.pastimes));
  }
  expect(said[0]).toMatch(/none|one|two|three/);
  expect(said[1]).not.toBe(said[0]);
  expect(said[2]).not.toBe(said[1]);
});

test('a card that always answers them the same way is seen through, and another one is not', () => {
  const start = but(minded(played(18), ['edge', 'stand', { as: '@long' }]), (s) => {
    s.clans[0]!.card = '@long';
    s.uses = { '@long': { n: 80, at: s.raids } };
    // The story keeps out of it.
    [s.step, s.since, s.news] = [1, s.raids, s.time];
  });
  const later = (life: Life) => pass(life, 86_400, false).story.counts['skirmish.wise'] ?? 0;
  expect(later(start)).toBeGreaterThan(0);
  const [habit] = start.habits;
  const other = game.step(start, { do: 'write', habit: { ...habit!, dos: [{ p: 'skirmish', key: 'stand', args: { as: '@last' } }] } });
  expect(other.habits[0]!.dos[0]!.args.as).toBe('@last');
  // It takes them a day and more to know that one as well.
  expect(later(other)).toBeLessThan(later(start));
});

test('two who always win stop lifting a finger, one after the other, until they are sent home, and then they pull themselves together', () => {
  // Nobody of ours has been told anything, or changes anything.
  let life = but(played(18), (s) => {
    s.line = [someone(0, 5, wait)];
    const two = [2, 3].map((x) => ({ x, y: 1, order: order('before', 'shove', 'step'), read: false }));
    s.clans = (['onion', 'boot'] as const).map((banner) => ({ ...s.clans[0]!, banner, line: structuredClone(two), easy: structuredClone(two), beaten: [], wins: 0, card: '', out: 0, home: 0, past: null }));
    s.until = 0;
  });
  const runs: Record<string, number[]> = { onion: [0], boot: [0] };
  const still = new Set<number>();
  for (let { raids } = of(life); of(life).raids < raids + 60;) {
    const was = of(life);
    life = pass(life, 10, false);
    for (const { banner, out, home, line } of of(life).clans) {
      const old = clanOf(was, banner)!;
      still.add(line.filter((f) => f.order.if === 'always').length);
      if (out > old.out) runs[banner]!.push(runs[banner]!.pop()! + 1);
      if (home === old.home) continue;
      runs[banner]!.push(0);
      expect(line.every((f) => f.order.if !== 'always')).toBe(true);
    }
  }
  expect([...still]).toEqual([0, 1, 2]);
  for (const all of Object.values(runs)) {
    expect(all.length).toBeGreaterThan(2);
    expect(Math.max(...all)).toBeLessThanOrEqual(8);
  }
});

test('whoever comes back is told which card has chosen each time, and what a second one could say, but not where it kept them out', () => {
  const told = (uses: Skirmish['uses'], lost: number, boot = '') => pass(but(game.begin(1), (s) => Object.assign(s, {
    clans: [...s.clans, ...(boot ? [{ ...s.clans[0]!, banner: 'boot', card: boot, past: { ...lastOf(of(raid(game.begin(1))))!, id: 99, banner: 'boot' } }] : [])], raids: 100, alone: 60, lost, uses, nights: [{ id: 4, name: 'the night a boot kept you awake', line: [], used: 0, banner: '' }] })), 2).lately.find((t) => t.kind === 'morning')!.d;
  const always = { '@long': { n: 80, at: 99 } };
  expect(told(always, 40)).toMatchObject({ card: 'as these have not seen for longest', whoever: 'stands in a new way', other: 'as when these last went home' });
  expect(told({ 'n4:x': { n: 50, at: 99 } }, 40)).toMatchObject({ card: 'as when a boot kept you awake' });
  // A night that has been forgotten since is still on the card.
  expect(told({ 'n9:as when it rained': { n: 50, at: 99 } }, 40)).toMatchObject({ card: 'as when it rained' });
  expect(told({ '@last': { n: 60, at: 99 } }, 40)).toMatchObject({ whoever: 'stands as they did the last time', other: 'put whoever had least to do where they got through' });
  expect(told(always, 40, '@long')).toHaveProperty('card');
  // Whoever has written the second one already is not told to, nor where one band was left to another card.
  for (const d of [told({ ...always, '@last': { n: 9, at: 98 } }, 40), told(always, 40, '@last'), told(always, 20), told({}, 40), told({ '@long': { n: 49, at: 99 } }, 40), told({ 'n4:x': { n: 49, at: 99 } }, 40), told({ '@long': { n: 80, at: 30 } }, 40)]) expect(d).not.toHaveProperty('card');
});

test('whoever only came to look can be given soup, and leaves a question behind', () => {
  const fed = deed(but(game.begin(10), (s) => { s.look = true; }), 'soup');
  expect(of(fed)).toMatchObject({ look: false, phase: 'quiet', raids: 0 });
  expect(of(fed).checks.length).toBe(of(game.begin(10)).checks.length + 1);
});

test('whoever comes back is told how often they came, and how often they got in', () => {
  const back = pass(pass(raid(game.begin(25)), 86_400, false), 2);
  const { d } = back.lately.find((t) => t.kind === 'morning')!;
  const n = (x: unknown) => ({ never: 0, once: 1, twice: 2 })[String(x)] ?? Number.parseInt(String(x), 10);
  expect(n(d.all)).toBeGreaterThan(5);
  expect(n(d.held) + n(d.lost)).toBe(n(d.all));
  expect(of(back).lost).toBe(0);
});

test('once it has folded they come every few hours, and nobody new among them', () => {
  const life = structuredClone(raid(game.begin(11)));
  life.pastimes.skirmish!.folded = true;
  const later = of(pass(life, 86_400, false));
  expect(later.raids - of(life).raids).toBeGreaterThanOrEqual(5);
  expect(later.raids - of(life).raids).toBeLessThanOrEqual(7);
  expect(later.clans).toHaveLength(1);
});

/** A life with these habits, written as `when: do as`. */
const minded = (life: Life, ...habits: [string, string, Args?][]) => habits.reduce((l, [key, dos, args = {}]) => game.step({ ...l, ennui: 100, wonder: 400, firsts: { ...l.firsts, 'signal:skirmish.quiet': 0, 'deed:skirmish.stand': 0 } }, {
  do: 'write', habit: { name: key, when: { p: 'skirmish', key }, ifs: [], dos: [{ p: 'skirmish', key: dos, args }] },
}), life);
/** Somebody who has won once, some time ago, and has one more night to think back to. */
const played = (seed: number) => but(raid(deed(raid(game.begin(seed)), 'tell', { who: 's0', what: 'do:shove' })), (s) => {
  s.hand = -99;
  s.nights.push({ ...structuredClone(s.nights[0]!), id: s.nextNight++, name: 'the night nobody remembers', line: [someone(0, 5, wait)] });
});

test('nobody waits longer than half a minute with nothing to press, whatever the clock thinks of them', () => {
  const start = minded(played(13), ['edge', 'stand', { as: '@long' }], ['held', 'call'], ['lost', 'call']);
  expect(start.habits).toHaveLength(3);
  for (const there of [true, false]) {
    let life = start;
    let idle = 0;
    // For ten minutes somebody stirs. Then they only watch, and the page takes them for gone.
    for (let i = 0; i < 960; i += 10) {
      life = pass(life, 10, there || i < 600);
      const can = game.offers(life).some((o) => ['call', 'come', 'end'].includes(o.key));
      idle = can || of(life).phase === 'fight' ? 0 : idle + 10;
      expect(idle, `second ${i}`).toBeLessThanOrEqual(30);
    }
    // And whoever turns out to be there after all is not left to wait for the next hour.
    const { raids } = of(life);
    expect(of(pass(pass(life, 1), 40)).raids).toBeGreaterThan(raids);
  }
});

test('a habit written while they stand there is asked at once, and one that finds nothing to change has seen to it', () => {
  let life = pass(deed(raid(played(14)), 'call'), 3);
  life = minded(life, ['edge', 'stand', { as: '@last' }]);
  expect(of(life).phase).toBe('edge');
  expect(of(pass(life, 5)).phase).toBe('fight');
});

test('no habit undoes what a hand is doing, nor loses it', () => {
  let life = minded(raid(played(15)), ['edge', 'stand', { as: '@long' }]);
  life = deed(life, 'call');
  life = deed(pass(life, 1), 'tell', { who: 's0', what: 'else:step' });
  expect(of(pass(life, 25)).line[0]!.order.else).toBe('step');
  life = pass(life, 40);
  expect(of(life).line[0]!.order.else).toBe('wait');
  expect(of(deed(life, 'stand', { as: SKETCH })).line[0]!.order.else).toBe('step');
});

test('a night called by hand is not undone by the habit that has just acted, or is about to', () => {
  const start = minded(raid(played(15)), ['edge', 'stand', { as: '@last' }]);
  const own = start.pastimes.skirmish!.s as Skirmish;
  const other = own.nights.find((n) => n.name === 'the night nobody remembers')!;
  const as = `n${other.id}:`;
  // Between two raids, and then they come.
  const before = pass(deed(deed(start, 'stand', { as }), 'call'), 10);
  // Once the habit has seen to it, and they are on their way.
  const called = pass(deed(start, 'call'), 1);
  expect(of(called).ready).toBe(true);
  const after = pass(deed(called, 'stand', { as }), 10);
  for (const life of [before, after]) {
    expect(of(life)).toMatchObject({ phase: 'edge', ready: false });
    expect(of(life).line[0]).toMatchObject({ y: 5 });
    // They do not wait for ever, and it is the habit that lets them.
    expect(of(pass(life, 15)).phase).toBe('edge');
    expect(of(pass(life, 26)).phase).toBe('fight');
  }
});

test('a hand that has changed something between two raids is given the time to think', () => {
  const life = deed(pass(raid(played(19)), 1), 'tell', { who: 's0', what: 'else:step' });
  expect(of(life).phase).toBe('quiet');
  expect(of(pass(life, 45)).phase).toBe('quiet');
  expect(of(pass(life, 55)).phase).toBe('edge');
});

test('while an old visit is open nobody comes, whatever the habits say, and for a page left like that not for ever', () => {
  const start = minded(raid(played(23)), ['edge', 'come'], ['quiet', 'call'], ['held', 'call'], ['lost', 'call']);
  expect(start.habits).toHaveLength(4);
  const { raids } = of(start);
  const runs = (life: Life) => of(life).raids > raids || of(life).phase === 'fight';
  expect(runs(pass(start, 60))).toBe(true);
  for (const from of [start, deed(pass(start, 1), 'tell', { who: 's0', what: 'else:step' })]) {
    const open = deed(from, 'plan', { of: 'onion' });
    expect(game.offers(open).some((o) => o.key === 'plan')).toBe(false);
    let life = open;
    for (let i = 0; i < 170; i++) expect(runs(life = pass(life, 1)), `second ${i}`).toBe(false);
    // Somebody is still at it, and then is not.
    life = deed(life, 'plan', { of: 'onion' });
    for (let i = 0; i < 170; i++) expect(runs(life = pass(life, 1)), `second ${i} more`).toBe(false);
    expect(runs(pass(life, 100))).toBe(true);
    // Closing it is enough.
    expect(runs(pass(deed(open, 'plan', { of: '' }), 45))).toBe(true);
    // A hand can let them come at any time.
    expect(of(deed(of(open).phase === 'edge' ? open : deed(open, 'call'), 'come')).phase).toBe('fight');
  }
});

test('no habit lets anybody come to somebody who has just moved, and the night of all of them waits for nobody', () => {
  const start = minded(raid(played(24)), ['edge', 'come'], ['quiet', 'call']);
  expect(of(pass(start, 25)).raids).toBeGreaterThan(of(start).raids);
  const before = pass(deed(deed(start, 'tell', { who: 's0', what: 'else:step' }), 'call'), 25);
  expect(of(before)).toMatchObject({ phase: 'edge' });
  expect(of(pass(before, 10)).phase).toBe('fight');
  const all = deed(deed(but(start, (s) => { s.asked = 0; }), 'tell', { who: 's0', what: 'else:step' }), 'all');
  expect(of(pass(all, 5)).phase).toBe('fight');
});

test('a habit is called once while they stand there, and once more after a hand was in its way', () => {
  const start = minded(raid(played(20)), ['edge', 'tell', { who: 's0', what: 'else:step' }]);
  const heard = (life: Life) => life.habits[0]!.heard - start.habits[0]!.heard;
  // Later than either the hand or the writing.
  const called = deed(pass(start, 3), 'call');
  expect(heard(pass(called, 40))).toBe(1);
  expect(heard(pass(deed(pass(called, 5), 'tell', { who: 's0', what: 'else:wait' }), 40))).toBe(2);
});

test('habits are named after what they tell people, and nights are told apart at their beginning', () => {
  const name = (key: string, args: Args) => nameOf(game.pastimes, { when: { p: 'skirmish', key: 'lost' }, dos: [{ p: 'skirmish', key, args }] });
  expect(name('tell', { who: '@fell', what: 'do:shove' })).toBe('Tell whoever fell first to shove');
  expect(name('tell', { who: '@fell', what: 'else:hold' })).toBe('Tell whoever fell first to hold on otherwise');
  expect(name('place', { who: '@fell', to: '@candle' })).toBe('Put whoever fell first right before the candle');
  // Somebody the player knows by name goes by it, and whoever takes that place after them by theirs.
  const there = raid(game.begin(21));
  const who = of(there).people[0]!.name;
  const says = (l?: Life) => nameOf(game.pastimes, { when: { p: 'skirmish', key: 'lost' }, dos: [{ p: 'skirmish', key: 'tell', args: { who: 's0', what: 'do:shove' } }] }, l);
  expect(says(there)).toBe(`Tell ${who} to shove`);
  expect(says(but(there, (s) => { s.people[0]!.name = 'Oda'; }))).toBe('Tell Oda to shove');
  expect(says()).toBe('Tell the first of yours to shove');
  // The same visit keeps somebody awake again and again.
  let life = but(raid(game.begin(21)), (s) => {
    s.clans.push({ ...structuredClone(s.clans[0]!), banner: 'boot', past: null });
    s.acts = ['wait', 'shove', 'step', 'hold', 'lie', 'back'];
    s.line[0]!.order = order('before', 'shove');
  });
  for (const other of ['wait', 'step', 'hold', 'lie', 'back'] as const) {
    if (of(life).line[0]!.order.else !== other) life = deed(life, 'tell', { who: 's0', what: `else:${other}` });
    if (against(of(life), lastOf(of(life))!)) life = deed(life, 'keep');
  }
  const names = of(life).nights.map((n) => n.name);
  expect(names.length).toBeGreaterThan(2);
  expect(new Set(names.map((n) => n.slice(0, 14))).size).toBe(names.length);
});

test('what a flag says is told once, the first time one turns', () => {
  const start = but(raid(game.begin(22)), (s) => {
    s.clans.push({ ...structuredClone(s.clans[0]!), banner: 'boot', past: null });
    s.draft = structuredClone(s.line);
  });
  const told = (life: Life) => life.lately.filter((t) => t.kind.startsWith('hem-')).map((t) => t.kind);
  const green = deed(start, 'tell', { who: 's0', what: 'do:shove' });
  expect(told(green)).toEqual(['hem-green']);
  expect(told(deed(green, 'tell', { who: 's0', what: 'do:wait' }))).toEqual(['hem-green']);
});

test('whoever was shoved out of the light is named for it, and it is their card that is asked', () => {
  const cause = (ours: Post[]) => {
    const told: Told = { turns: [], frames: [] };
    const { by, end } = fight(ours, [post(1, 0, order('before', 'shove', 'step'))], false, told);
    return causeOf(told.frames, told.turns, ours.map((_, i) => i + 3), () => 'Oda', by, end);
  };
  const shoved = cause([post(1, 5, wait)]);
  expect(shoved).toMatchObject({ seat: 3, part: 'do', foe: 0, say: 'It came down on the left, where Oda had been shoved out of the light.' });
  expect(shoved.gap).toBeUndefined();
  // Where nobody was, there is a place to be shown instead of a card.
  const missed = cause([post(4, 5, wait)]);
  expect(missed).toMatchObject({ foe: 0, gap: { x: 1, y: 3 }, say: 'It came down on the left, and nobody was in its way.' });
  expect(missed).not.toHaveProperty('seat');
});

test('what is said of a shoe that hit the candle changes with where everybody stands', () => {
  const why = (ours: Post[], theirs = [post(2, 0, order('first', 'throw', 'wait'))]) => {
    const told: Told = { turns: [], frames: [] };
    const { by, end } = fight(ours, theirs, false, told);
    expect(end).toBe('shot');
    return causeOf(told.frames, told.turns, ours.map((_, i) => i), (i) => ['Oda', 'Bram'][i]!, by, end);
  };
  expect(why([post(1, 4, wait)]).say).toContain('Oda was one step too far to the left');
  expect(why([post(4, 4, wait), post(0, 3, wait)]).say).toContain('Oda was two steps too far to the right');
  // Whoever lies in its way has a card that can be asked.
  expect(why([post(2, 4, order('always', 'lie'))])).toMatchObject({ seat: 0, say: 'The shoe went over Oda, who was lying down.' });
  expect(why([post(2, 4, order('always', 'left'))]).say).toContain('Oda had stood in the way');
  expect(why([post(2, 4, wait)], [post(2, 0, order('always', 'throw')), post(2, 1, order('always', 'throw'))]).say).toContain('One shoe hit Oda');
});

test('a visit whose end is known already is over sooner than one that is new', () => {
  let life = deed(raid(game.begin(1)), 'tell', { who: 's0', what: 'do:shove' });
  for (let i = 0; i < 30 && of(life).clans.length < 2; i++) life = raid(pass(life, 25));
  expect(of(life).clans).toHaveLength(2);
  const { phase } = of(life);
  life = phase === 'edge' ? life : deed(life, 'call');
  const lasts = (from: Life) => { const s = of(deed(from, 'come')); return s.until - from.now - lastOf(s)!.result.beats; };
  const again = structuredClone(life);
  const clan = clanOf(of(again), of(again).banner)!;
  // Long enough for the pace to show.
  for (const f of clan.line) f.order = wait;
  clan.past = { id: 1, banner: clan.banner, ours: [], people: [], theirs: structuredClone(clan.line), taken: { ...of(again).taken }, far: false, result: { held: true, end: 'bored', beats: 1, by: -1, close: 1 } };
  const other = structuredClone(again);
  clanOf(of(other), of(other).banner)!.past!.theirs[0]!.y += 1;
  expect(lasts(other)).toBe(2);
  expect(lasts(again)).toBeLessThan(2);
});

test('the first time that a card which names a night is seen through, a way out of it is told', () => {
  const life = structuredClone(raid(deed(raid(game.begin(1)), 'tell', { who: 's0', what: 'do:shove' })));
  const s = of(life);
  const [night, clan] = [s.nights[0]!, clanOf(s, 'onion')!];
  s.uses[`n${night.id}:x`] = { n: 1, at: s.raids };
  clan.card = `n${night.id}:x`;
  // They have thought of something since: two abreast, where one was.
  clan.line = [{ ...clan.line[0]!, x: 0 }, { ...clan.line[0]!, x: 4 }];
  s.banner = 'onion';
  s.phase = 'edge';
  s.until = life.now + 50;
  const lost = pass(deed(life, 'come'), 13);
  expect(lastOf(of(lost))!.result.held).toBe(false);
  expect(lost.story.counts['skirmish.named']).toBe(1);
  expect(lost.story.counts['skirmish.seen']).toBeUndefined();
});

test('one of theirs who stays, and is given a hat, reads their cards out', () => {
  const life = deed(but(raid(game.begin(17)), (s) => {
    s.offer = { name: 'Somebody', trait: 'stranger', rested: false };
    for (const f of s.clans[0]!.line) f.read = false;
  }), 'hat');
  expect(of(life).offer).toBeNull();
  expect(clanOf(of(life), 'onion')!.line.every((f) => f.read)).toBe(true);
  // Whatever they have thought of since is read out before they come.
  const next = deed(life, 'call');
  expect(clanOf(of(next), of(next).banner)!.line.every((f) => f.read)).toBe(true);
});

test('when they get through, it is the candle that goes out', () => {
  const both = createGame(pastimes.filter((p) => p.id === 'ember' || p.id === 'skirmish'));
  const begun = both.begin(5, ['skirmish', 'ember']);
  const { ember } = both.begin(5, ['ember']).pastimes;
  const lit: Life = { ...begun, pastimes: { ...begun.pastimes, ember: ember! } };
  const later = both.step(both.step(lit, { do: 'deed', p: 'skirmish', key: 'come' }), { do: 'pass', to: 13, here: true });
  expect(later.story.counts['ember.visited']).toBe(1);
});

/** The next thing there is: whoever is there comes, or somebody turns up. */
const goesOn = (life: Life): Life => (of(life).phase === 'quiet' ? pass(life, 5) : raid(life));
/** The evening of somebody who has been here so often, up to when those with a match first stand at the edge of the light. */
function doubled(again: number, seed = 1): Life {
  let life: Life = { ...game.begin(seed), finished: { skirmish: again } };
  life = deed(raid(life), 'tell', { who: 's0', what: 'do:shove' });
  for (let i = 0; i < 100 && !(of(life).phase === 'edge' && of(life).banner === 'match'); i++)
    life = goesOn(life);
  expect(of(life)).toMatchObject({ phase: 'edge', banner: 'match' });
  return life;
}
const cells = (all: readonly { x: number; y: number }[]) => all.map((p) => `${p.x}${p.y}`).sort();

test('nobody stands as ours do in a first life', () => {
  let life = raid(game.begin(1));
  for (let i = 0; i < 6; i++) life = raid(life);
  expect(of(life)).toMatchObject({ twin: null });
  expect(clanOf(of(life), 'match')).toBeUndefined();
});

test('in a second life they stand as was last of use, and stay so whatever ours do', () => {
  const life = doubled(1);
  const night = of(life).nights.reduce((a, b) => (b.used >= a.used ? b : a));
  expect(cells(waiting(of(life)))).toEqual(cells(turned(night.line, 1)));
  const moved = deed(life, 'flip');
  expect(cells(waiting(of(moved)))).toEqual(cells(waiting(of(life))));
});

test('in a third life they do whatever ours do, at the same time, also when it is gone through again', () => {
  const life = doubled(2);
  const front = (s: Skirmish) => cells(s.line.filter((p) => p.on).map((p) => ({ x: 4 - p.x, y: 5 - p.y })));
  expect(cells(waiting(of(life)))).toEqual(front(of(life)));
  const moved = of(life).people.length > 1 ? deed(life, 'place', { who: 's0', to: 'c03' }) : life;
  expect(cells(waiting(of(moved)))).toEqual(front(of(moved)));
  const fought = raid(moved);
  const past = clanOf(of(fought), 'match')!.past!;
  expect(tellAgain(past).result).toEqual(past.result);
  const line = flipped(past.ours);
  expect(cells(tellAgain(past, line).foes)).toEqual(front({ ...of(fought), line }));
});

test('turning everybody round twice changes nothing', () => {
  const line = [{ on: true, x: 0, y: 3, order: order('beside', 'left', 'right') }, { on: true, x: 3, y: 4, order: order('before', 'shove') }];
  expect(flipped(line)[0]).toMatchObject({ x: 4, order: { do: 'right', else: 'left' } });
  expect(flipped(flipped(line))).toEqual(line);
});

test('in the end they want to be told something, and once they have been told that it is mostly waiting they stay at home', () => {
  let life = doubled(1);
  for (let i = 0; i < 400 && !of(life).twin!.asks; i++) life = goesOn(life);
  expect(of(life).twin).toMatchObject({ asks: true, part: 3 });
  const gone = deed(life, 'retire');
  expect(clanOf(of(gone), 'match')).toBeUndefined();
  let later = gone;
  for (let i = 0; i < 60; i++) later = goesOn(later);
  expect(clanOf(of(later), 'match')).toBeUndefined();
});

test('they stay where they stood once it has begun, whoever of ours has sat down before', () => {
  let life = doubled(2);
  for (let i = 0; i < 200 && of(life).people.length < 2; i++) life = goesOn(life);
  for (let i = 0; i < 200 && !(of(life).phase === 'edge' && of(life).banner === 'match'); i++) life = goesOn(life);
  of(life).reader = true;
  life = deed(pass(life, 1), 'place', { who: 's0', to: 'wall' });
  const past = clanOf(of(raid(life)), 'match')!.past!;
  expect(cells(past.theirs)).toEqual(cells(turned(past.ours, past.now!)));
});

test('those who have only come to look are never the ones who stand as ours do', () => {
  let life = doubled(1);
  life = { ...life, pastimes: { skirmish: { ...life.pastimes.skirmish!, s: { ...of(life), phase: 'quiet', until: life.now, step: 11, since: 0, news: -999, banner: 'onion' } } } };
  const next = pass(life, 2);
  expect(of(next).look).toBe(true);
  expect(of(next).banner).not.toBe('match');
});

test('an order that changes nothing says so, and a second half that nobody has is not said to be there', () => {
  const life = raid(game.begin(1));
  const s = of(life);
  const why = (what: string) => pastimes.find((p) => p.id === 'skirmish')!.deeds.tell!.because!(s, { who: 's0', what }, Object.create(game.look(life, 'skirmish'), { habit: { value: 1 }, now: { value: life.now + 1000 } }) as Ctx);
  expect(why(`do:${s.line[0]!.order.do}`)).toBe(`${s.people[0]!.name} had been told that already`);
  expect(why('if2:none')).toBe(`${s.people[0]!.name} had been told no second half`);
});

test('what is offered to whoever has let them through does not take a line-up apart that keeps the others out', () => {
  const { deeds } = game.pastimes.get('skirmish')!;
  expect(Object.entries(deeds).filter(([, d]) => d.answers === 'lost').map(([key]) => key)).toEqual(['place']);
  expect(deeds.place!.starts!('lost')).toEqual({ who: '@idle', to: '@through' });
});

/** Five people, the goat, and two of a band who have stayed, with a habit that has said the same for hundreds of visits. */
const older = () => readFileSync(new URL('./saves/v23-pastime-5.json', import.meta.url), 'utf8');
type Card = [when: string, does: string, args: Args, known?: 'yes' | 'no'];
/** That life with these habits and no others that tell anybody anything. */
const its = (...cards: Card[]): Life => {
  const { life } = read(older(), game.pastimes);
  life.habits = life.habits.filter((h) => h.when.key !== 'edge');
  return cards.reduce((l, [key, does, args, known]) => game.step({ ...l, ennui: 1000 }, {
    do: 'write', habit: { name: `${key} ${does}`, when: { p: 'skirmish', key }, ifs: known ? [{ p: 'skirmish', key: 'known', op: 'is', v: known }] : [], dos: [{ p: 'skirmish', key: does, args }] },
  }), life);
};
const LAST: Card = ['edge', 'stand', { as: '@last' }];
const LONG: Card = ['edge', 'stand', { as: '@long' }];
const MEND: Card = ['lost', 'place', { who: '@idle', to: '@through' }];

test('a save from before anybody counted what they had seen goes on, and no card of it is worse known than any other that is known', () => {
  const was = JSON.parse(older()).life.pastimes.skirmish as { v: number; s: { uses: Skirmish['uses']; clans: { met: Record<string, number> }[] } };
  expect(was.v).toBe(5);
  expect(was.s.uses['@long']!.n).toBeGreaterThan(100);
  const { life } = read(older(), game.pastimes);
  expect(of(life).uses['@long']).toEqual({ n: 50, at: was.s.uses['@long']!.at });
  of(life).clans.forEach((c, i) => expect(c.met).toEqual(Object.fromEntries(Object.entries(was.s.clans[i]!.met).map(([id, at]) => [id, { n: 1, at }]))));
  expect(of(pass(life, 86_400, false)).raids).toBeGreaterThan(of(life).raids + 20);
});

test('one habit is better than none, two that work together are better than one, and what nobody changes gets worse', () => {
  /** Visits that came to nothing of a hundred, in the first half of four days alone and in the second. */
  const held = (...cards: Card[]) => {
    const life = its(...cards);
    const halves = [0, 0].map(() => [0, 0] as [number, number]);
    for (let k = 1; k <= 6; k++) {
      let [l, all, lost] = [game.step(withChances(life, k), { do: 'leave' }), 0, 0];
      for (const half of halves) {
        l = pass(l, 2 * 86_400, false);
        const s = of(l);
        half[0] += s.alone - all - ((s.lost ?? 0) - lost);
        half[1] += s.alone - all;
        [all, lost] = [s.alone, s.lost ?? 0];
      }
    }
    return halves.map(([n, of]) => (100 * n) / of) as [number, number];
  };
  const mean = ([a, b]: [number, number]) => (a + b) / 2;
  const [none, long, last, mend, both] = [held(), held(LONG), held(LAST), held(MEND), held([LAST[0], LAST[1], LAST[2], 'no'], MEND)];
  for (const one of [long, last, mend]) {
    expect(mean(one)).toBeGreaterThan(mean(none) + 3);
    expect(mean(both)).toBeGreaterThan(mean(one) + 5);
  }
  for (const [soon, later] of [none, long, last, mend, both]) expect(later).toBeLessThan(soon);
  // Worn, and not ruined.
  expect(Math.min(...none)).toBeGreaterThan(15);
});

test('whoever has met the same line-up often enough wins three times running before they stop trying, and anybody else twice', () => {
  const start = its(LONG);
  const next = (met: number, recent = [false, true, true, false]) => {
    const life = but(start, (s) => {
      const clan = s.clans.find((c) => c.past && c.banner !== 'light')!;
      Object.assign(clan, { wins: 2, easy: [], met: { 1: { n: met, at: clan.past!.id } }, past: { ...clan.past!, result: { ...clan.past!.result, held: false } } });
      Object.assign(s, { phase: 'quiet', until: start.now, latest: clan.banner, banner: clan.banner, clans: [clan], relit: false, recent });
    });
    // They have come, and nobody has met them yet.
    return of(pass(life, 1, false)).clans[0]!.wins;
  };
  expect(next(2)).toBe(0);
  expect(next(20)).toBe(2);
  // Where everybody gets in nobody makes an effort for that.
  expect(next(20, [false, false, true, false])).toBe(0);
});

test('with nobody there, a band that does not try any more comes only once to a night that a card has called, for as long as nearly everybody gets in', () => {
  const start = pass(its(LONG), 3600, false);
  /** Whether a band that has got in once comes again at once. */
  const again = (change: (s: Skirmish, clan: Skirmish['clans'][0]) => void = () => undefined) => of(pass(but(start, (s) => {
    const clan = s.clans.find((c) => c.past && c.banner !== 'light')!;
    Object.assign(clan, { wins: 1, easy: structuredClone(clan.line), met: {}, card: '@long', past: { ...clan.past!, result: { ...clan.past!.result, held: false } } });
    Object.assign(s, { phase: 'quiet', until: start.now, latest: clan.banner, banner: clan.banner, clans: [clan], relit: false, recent: [false, false, true, false], alone: 3 });
    change(s, clan);
  }), 1, false)).clans[0]!.wins === 1;
  expect(again()).toBe(false);
  expect(again((s) => { s.alone = 0; })).toBe(true);
  expect(again((s) => { s.recent = [false, true, true, false]; })).toBe(true);
  expect(again((_, clan) => { clan.card = ''; })).toBe(true);
  // They have thought of something, and it has worked.
  expect(again((_, clan) => { clan.easy[0]!.x += 1; })).toBe(true);
});

test('nobody prepares for a card that does not say anything any more', () => {
  const life = its();
  expect(of(life).clans.some((c) => c.card === '@long')).toBe(true);
  const later = pass(life, 2 * 86_400, false);
  expect(of(later).clans.filter((c) => c.past && c.past.id > of(life).raids).map((c) => c.card)).toEqual(of(later).clans.filter((c) => c.past && c.past.id > of(life).raids).map(() => ''));
  expect(later.story.counts['skirmish.wise'] ?? 0).toBeLessThan(pass(its(LONG), 2 * 86_400, false).story.counts['skirmish.wise']!);
});

test('those who have stayed with yours do not make one night into many, and what these have not seen for longest is another one each time', () => {
  let life = its(LONG);
  const called: Record<string, string[]> = {};
  for (let { raids } = of(life); called.boot === undefined || called.boot.length < 6;) {
    life = pass(life, 60, false);
    const s = of(life);
    if (s.raids === raids) continue;
    raids = s.raids;
    const { banner, ours } = lastOf(s)!;
    (called[banner] ??= []).push(JSON.stringify(ours.slice(0, 5)));
  }
  expect(new Set(called.boot!.slice(0, 4)).size).toBeGreaterThan(2);
  const told = recalled(of(life)).map((n) => JSON.stringify(n.line.filter((_, i) => i < 5 || i > 6)));
  expect(new Set(told.slice(-2)).size).toBe(2);
});

test('whoever has joined since a night stays as they stand when it is called, or makes room, and it is another night if that is enough', () => {
  const short = (s: Skirmish) => s.nights.filter((n) => n.line.length === 1);
  const start = but(played(18), (s) => {
    s.people.push({ name: 'Moss', trait: 'sings', rested: false }, { name: 'Oda', trait: 'sings', rested: false });
    // Nobody else comes up.
    s.step = 99;
    // One of them stands where the first of yours stood on that night.
    s.line = [someone(0, 3, wait), someone(short(s)[0]!.line[0]!.x, short(s)[0]!.line[0]!.y, order('before', 'throw')), someone(4, 4, order('near', 'hold'))];
  });
  const [night] = short(of(start));
  const [first, moss, oda] = of(deed(start, 'stand', { as: `n${night!.id}:x` })).line;
  expect(first).toEqual(night!.line[0]);
  expect(moss).toMatchObject({ on: true, order: order('before', 'throw') });
  expect([moss!.x, moss!.y]).not.toEqual([first!.x, first!.y]);
  expect(oda).toEqual(of(start).line[2]);
  // Whoever has not been moved is not said to have been.
  expect(skirmish.deeds.stand!.touches!(of(start), { as: `n${night!.id}:x` }, game.look(start, 'skirmish')).map((t) => t.what)).toEqual(['s0', 's1']);
  // By a habit it comes to the same, and those who are kept out by all three are not said to have been sent home by the one.
  let life = minded(start, ['edge', 'stand', { as: `n${night!.id}:x` }]);
  while (!of(life).clans.some((c) => c.past && c.past.id > of(start).raids && c.past.result.held)) life = pass(life, 60, false);
  const clan = of(life).clans.find((c) => c.past && c.past.id > of(start).raids && c.past.result.held)!;
  const { id, ours } = clan.past!;
  expect(ours).toEqual([first, moss, oda]);
  expect(of(life).nights.filter((n) => JSON.stringify(n.line) === JSON.stringify(ours))).toHaveLength(1);
  expect(short(of(life))).toEqual(expect.arrayContaining([expect.objectContaining({ id: night!.id, line: night!.line })]));
  // Called now they come to the same, so they have seen both, and only one of them comes to mind.
  expect(clan.met[night!.id]!.at).toBe(id);
  expect(recalled(of(life)).map((n) => n.id)).not.toContain(night!.id);
  expect(recalled(of(life)).map((n) => n.line)).toContainEqual(ours);
});

test('a band that has never been sent home gets careless as well, and does not come in the same number for ever', () => {
  const five = [0, 1, 2, 3, 4].map((x) => ({ x, y: 1, order: order('before', 'shove', 'step'), read: false }));
  const start = but(played(18), (s) => {
    s.line = [someone(0, 5, wait)];
    s.clans = (['onion', 'boot'] as const).map((banner) => ({ ...s.clans[0]!, banner, line: structuredClone(five), easy: [], beaten: [], wins: 0, card: '', out: 0, home: 0, past: null }));
    s.until = 0;
  });
  for (const c of of(pass(start, 86_400, false)).clans) expect(c.line.length, c.banner).toBeLessThan(5);
});

test('whoever gets in where a habit always mends it comes another way in the end', () => {
  // It is up to chance whether it comes to that within four nights, and mostly it does.
  const all = [1, 2, 3, 4].map((n) => pass({ ...its(MEND), seed: n * 977 }, 4 * 86_400, false)).filter((l) => l.story.counts['skirmish.dodge']);
  expect(all.length).toBeGreaterThan(1);
  for (const later of all) expect(later.firsts).toHaveProperty(['failure:skirmish.dodge']);
});

test('what a flag promises is how it goes if that band comes as it did the last time, habits and all', () => {
  const sets: Card[][] = [[], [LONG], [LAST], [[LONG[0], LONG[1], LONG[2], 'no'], ['edge', 'place', { who: '@idle', to: '@candle' }, 'yes']], [LAST, ['edge', 'come', {}], LONG]];
  let [turned, asked] = [0, 0];
  for (const cards of sets) {
    const start = its(...cards);
    for (const { banner, past } of of(start).clans.filter((c) => c.past && !c.past.far)) {
      const life = but(start, (s) => {
        const clan = clanOf(s, banner)!;
        clan.line = structuredClone(past!.theirs);
        clan.was = clan.line.map((f) => `${f.x}${f.y}`).sort().join();
        s.taken = { ...past!.taken };
        s.clans = s.clans.filter((c) => c.banner !== 'light');
        Object.assign(s, { banner, phase: 'edge', ready: false, until: start.now + 50, rang: start.now - 40, hand: start.now - 30, relit: false, look: false, step: 99, latest: banner });
      });
      const said = would(life, clanOf(of(life), banner)!.past!);
      let after = life;
      while (of(after).raids === of(life).raids) after = pass(after, 1);
      expect(clanOf(of(after), banner)!.past!.result.held, `${banner} ${JSON.stringify(cards)}`).toBe(said.holds);
      asked += 1;
      turned += Number(said.holds !== against(of(life), past!));
    }
  }
  // Nobody is told anything at the other light, whatever the cards say, and a card that asks them all is no answer to anybody.
  const life = its(LONG, ['edge', 'all', {}]);
  for (const { past } of of(life).clans.filter((c) => c.past)) if (past!.far) expect(would(life, past!)).toEqual({ holds: against(of(life), past!), by: '', sure: false });
  expect(of(life).clans.some((c) => c.past?.far)).toBe(true);
  expect(asked).toBeGreaterThan(20);
  // It would be no use if the habits never made a difference.
  expect(turned).toBeGreaterThan(3);
});

/** Nobody is there yet, and the next to come are those who got in the last time, the same way. */
const before = (life: Life, banner: Skirmish['banner']): Life => but(life, (s) => {
  const clan = clanOf(s, banner)!;
  Object.assign(clan, { line: structuredClone(clan.past!.theirs), wins: 1, last: 'in', was: clan.past!.theirs.map((f) => `${f.x}${f.y}`).sort().join() });
  clan.past!.result.held = false;
  s.taken = { ...clan.past!.taken };
  s.clans = s.clans.filter((c) => c.banner !== 'light');
  Object.assign(s, { banner, phase: 'quiet', ready: false, noticed: false, until: life.now + 20, hand: life.now - 60, relit: false, look: false, step: 99, latest: banner, rush: [] });
});
const visit = (life: Life): Life => {
  let l = life;
  while (of(l).raids === of(life).raids) l = pass(l, 1);
  return l;
};
const bands = () => of(its()).clans.filter((c) => c.past && !c.past.far && c.banner !== of(its()).supper.friend).map((c) => c.banner);

test('what a flag promises reckons with a habit that has its say while nobody comes', () => {
  let [turned, unsure] = [0, 0];
  for (const cards of [[['quiet', 'stand', { as: '@long' }]], [['quiet', 'stand', { as: '@before' }], MEND], [['quiet', 'place', { who: '@middle', to: 'wall' }], [LONG[0], LONG[1], LONG[2], 'no']]] as Card[][]) for (const banner of bands()) {
    const start = before(its(...cards), banner);
    // Whether somebody shows them a light first is not known until it has been quiet for a while.
    unsure += Number(would(start, clanOf(of(start), banner)!.past!).by === 'unsure');
    let life = start;
    while (!of(life).noticed) life = pass(life, 1);
    const { past } = clanOf(of(life), banner)!;
    const said = would(life, past!);
    const later = visit(life);
    expect(of(later).latest).toBe(banner);
    expect(lastOf(of(later))!.result.held, `${banner} ${JSON.stringify(cards)}`).toBe(said.holds);
    turned += Number(said.holds !== against(of(start), past!));
  }
  expect(turned).toBeGreaterThan(1);
  expect(unsure).toBeGreaterThan(1);
});

test('a flag promises nothing where a habit asks about something elsewhere', () => {
  const life = before(its(LAST), 'boot');
  life.habits.at(-1)!.ifs = [{ p: 'ember', key: 'lit', op: 'is', v: 'lit' }];
  expect(would(life, clanOf(of(life), 'boot')!.past!).by).toBe('unsure');
});

/** Somebody finds one more word, or one other place, that keeps this band out. Nothing where there is none. */
const workOut = (life: Life, banner: Skirmish['banner']): Life | undefined => {
  const { past } = clanOf(of(life), banner)!;
  const seats = of(life).people.map((_, i) => `s${i}`);
  const deeds = [...seats.flatMap((who) => of(life).acts.flatMap((a) => [`do:${a}`, `else:${a}`].map((what) => ['tell', { who, what }] as const))),
    ...seats.flatMap((who) => [3, 4, 5].flatMap((y) => [0, 1, 2, 3, 4].map((x) => ['place', { who, to: `c${x}${y}` }] as const)))];
  return deeds.filter(([key, args]) => args && !(key === 'place' && 'to' in args && args.to === 'c25')).map(([key, args]) => game.step(life, { do: 'deed', p: 'skirmish', key, args }))
    .find((l) => l !== life && against(of(l), past!));
};

test('what a hand has worked out stands for the visit that it was worked out for, whichever habit has its say before it, and for one only', () => {
  let undone = 0;
  for (const cards of [[LONG], [LAST, ['edge', 'come', {}]], [['quiet', 'stand', { as: '@long' }], MEND], [['edge', 'stand', { as: '@draft' }]]] as Card[][]) for (const banner of bands()) {
    const start = before(its(...cards), banner);
    const life = workOut(start, banner);
    if (!life) continue;
    expect(would(life, clanOf(of(life), banner)!.past!).holds).toBe(true);
    const mine = structuredClone(of(life).line);
    // A light that is shown brings them at once, and otherwise they come by themselves.
    for (const l of [visit(life), visit(deed(life, 'call'))]) {
      const past = lastOf(of(l))!;
      expect([past.banner, past.result.held], `${banner} ${JSON.stringify(cards)}`).toEqual([banner, true]);
      expect(past.ours).toEqual(mine);
      expect(of(l).mine).not.toHaveProperty(banner);
    }
    const without = visit(but(life, (s) => { s.mine = null; }));
    undone += Number(!lastOf(of(without))!.result.held);
  }
  // The habits would have undone it.
  expect(undone).toBeGreaterThan(2);
});

test('what a hand has worked out for those who are there stands also where they have come in a new way, and nobody hurries those who read their cards', () => {
  let stood = 0;
  const start = its(LONG);
  for (const banner of bands()) for (const other of bands()) {
    if (other === banner) continue;
    // They stand as others did the last time. Nobody has seen that of them.
    const life = but(before(start, banner), (s) => {
      clanOf(s, banner)!.line = structuredClone(clanOf(s, other)!.past!.theirs);
      s.taken = {};
      Object.assign(s, { phase: 'edge', until: start.now + 50, rang: start.now, noticed: true });
    });
    const there = { ...lastOf(of(life))!, theirs: clanOf(of(life), banner)!.line, taken: {} };
    const seats = of(life).people.map((_, i) => `s${i}`);
    const done = seats.flatMap((who) => [3, 4, 5].flatMap((y) => [0, 1, 2, 3, 4].map((x) => ({ who, to: `c${x}${y}` })))).filter(({ to }) => to !== 'c25')
      .map((args) => game.step(life, { do: 'deed', p: 'skirmish', key: 'place', args })).find((l) => l !== life && against(of(l), there) && !against(of(l), clanOf(of(l), banner)!.past!));
    if (!done) continue;
    stood += 1;
    // Half a minute later the habit is asked, and they are still there to be looked at.
    expect(of(pass(done, 40)).phase).toBe('edge');
    const after = visit(done);
    expect(lastOf(of(after))!.ours).toEqual(of(done).line);
    expect(lastOf(of(after))!.result.held).toBe(true);
  }
  expect(stood).toBeGreaterThan(1);
});

test('what a hand has worked out is not lost because somebody comes up to help', () => {
  // Two raids and three minutes later the next of them joins, on the very visit that a hand has prepared for.
  const lost = raid(raid(game.begin(1)));
  const start = but(lost, (s) => { Object.assign(s, { step: 0, recent: [true], phase: 'quiet', until: lost.now + 20, hand: -99 }); });
  const life = deed(start, 'tell', { who: 's0', what: 'do:shove' });
  const later = deed(life, 'call');
  expect(of(later).people).toHaveLength(2);
  expect(of(later).mine!.onion).toEqual(of(later).line);
});

test('of a night without anybody it is the habits that tell, and a save that knows nothing of a hand goes on', () => {
  const start = its(LONG);
  expect(of(start)).toMatchObject({ mine: null });
  const [banner] = bands().filter((b) => workOut(before(start, b), b));
  const life = workOut(before(start, banner!), banner!)!;
  const alone = pass(life, 7200, false);
  expect(of(alone)).toMatchObject({ mine: null });
  expect(of(alone).raids).toBeGreaterThan(of(life).raids);
});

test('no sentence about what somebody has worked out lacks its middle', () => {
  const { life } = read(older(), game.pastimes);
  const { touches } = game.pastimes.get('skirmish')!.deeds.stand!;
  of(life).held = structuredClone(of(life).line);
  const said = touches!(of(life), { as: '@draft' }, {} as Ctx).map((x) => x.say);
  expect(new Set(said)).toEqual(new Set(['had everybody stand as you last worked it out so that it held']));
});

test('once the story is over two bands come as one to somebody who is there to see it, and there is an answer to them', () => {
  const at = (life: Life, seconds: number) => game.step(life, { do: 'pass', to: life.now + seconds, here: true, at: 'skirmish' });
  let life = but(its(), (s) => { Object.assign(s, { step: 16, relit: false, phase: 'quiet', until: 0 }); s.recent = [true]; });
  life.pastimes.skirmish!.folded = true;
  life.at = 'skirmish';
  for (let i = 0; i < 40 && of(life).banner !== 'both'; i++) life = at(but(life, (s) => { s.recent[0] = true; s.latest = ''; }), 10);
  expect(of(life).banner).toBe('both');
  const clan = clanOf(of(life), 'both')!;
  expect(new Set(clan.line.map((f) => f.of)).size).toBe(2);
  expect(new Set(clan.line.map((f) => `${f.x}${f.y}`)).size).toBe(clan.line.length);
  while (!clanOf(of(life), 'both')?.past) life = at(life, 1);
  // Nobody asks what has its answer already.
  expect(clanOf(of(life), 'both')!.past!.result.held).toBe(false);
  // Alone they come one band at a time.
  const alone = pass(life, 2 * 86_400, false);
  expect(clanOf(of(alone), 'both')!.past!.id).toBe(clanOf(of(life), 'both')!.past!.id);
});

test('the story goes on where it has folded before its end, for whoever looks', () => {
  const life = raid(game.begin(11));
  life.pastimes.skirmish!.folded = true;
  const later = game.step({ ...life, at: 'skirmish' }, { do: 'pass', to: life.now + 1200, here: true, at: 'skirmish' });
  expect(of(later).clans.length).toBeGreaterThan(1);
  // The light over there is what it folded with.
  expect(of(later).clans.some((c) => c.banner === 'light')).toBe(false);
  expect(of(pass(life, 1200)).clans).toHaveLength(1);
});

/** Somebody is there on the page, and everybody who has been here would be kept out. */
const kept = (seed: number): Life => {
  const at = its();
  const life = { ...but(at, (s) => {
    s.clans = s.clans.filter((c) => c.past && !c.past.far && c.banner !== 'both' && c.banner !== 'match');
    for (const c of s.clans) c.last = 'home';
    // Whoever had got in stands as somebody does who is kept out.
    const held = s.clans.find((c) => against(s, c.past!))!;
    for (const c of s.clans) if (!against(s, c.past!)) c.past = { ...structuredClone(held.past!), banner: c.banner };
    for (const c of s.clans) c.past!.result.held = true;
    Object.assign(s, { step: 99, relit: false, look: false, offer: null, phase: 'quiet', until: at.now + 5, recent: [true, true], latest: '', rush: [], hand: at.now - 99, taken: {} });
  }), seed, at: 'skirmish' };
  life.pastimes.skirmish!.folded = false;
  return life;
};
const watched = (life: Life, seconds: number) => game.step(life, { do: 'pass', to: life.now + seconds, here: true, at: 'skirmish' });

test('whoever keeps everybody out is studied, by somebody who has an answer to how they stand, and to whom one change is an answer', () => {
  for (const seed of [1, 2, 3]) {
    let life = watched(kept(seed), 10);
    expect(of(life).banner).toBe('spectacles');
    // All of it can be seen before it begins, and it does not hold.
    const next = ahead(of(life))!;
    expect(next.result.held).toBe(false);
    const all = [...onestep(of(life), of(life).line, (i) => !willful(of(life).people[i]!))];
    const answer = all.find((line) => against(of(life), next, line))!;
    expect(answer).toBeDefined();
    // Whoever thinks about it is given the time.
    expect(of(watched(life, 120)).phase).toBe('edge');
    // Those who have stayed with yours leave this one to the player.
    const lost = watched(deed(life, 'come'), 14);
    expect(clanOf(of(lost), 'spectacles')!.last).toBe('in');
    expect(of(lost).line).toEqual(of(life).line);
    life = but(life, (s) => { s.line = structuredClone(answer); });
    life = watched(deed(life, 'come'), 14);
    const { past, home, last } = clanOf(of(life), 'spectacles')!;
    expect([past!.result.held, home, last]).toEqual([true, 1, 'home']);
    // What has been answered is answered: it comes back another time, and in another way.
    let later = but(life, (s) => { s.recent = [true, true]; s.raids += 4; });
    for (const c of of(later).clans) if (!against(of(later), c.past!)) c.past = structuredClone(past);
    later = watched(but(later, (s) => { Object.assign(s, { phase: 'quiet', until: later.now, latest: '' }); }), 2);
    expect(of(later).banner).toBe('spectacles');
    expect(ahead(of(later))!.result.held).toBe(false);
    expect(clanOf(of(later), 'spectacles')!.line).not.toEqual(past!.theirs);
  }
});

test('what somebody with spectacles asks stays the same until it has its answer, whatever a habit has mended, and one change of how yours stand now is an answer', () => {
  for (const seed of [1, 2, 3, 4]) {
    const life = watched(kept(seed), 10);
    const lost = watched(deed(life, 'come'), 14);
    const line = structuredClone(clanOf(of(lost), 'spectacles')!.line);
    // A habit has put somebody where they got through, as it has done for a long time, and that would be enough.
    const { past } = clanOf(of(lost), 'spectacles')!;
    const answer = [...onestep(of(lost), of(lost).line, (i) => !willful(of(lost).people[i]!))].find((l) => against(of(lost), past!, l))!;
    const mended = but(lost, (s) => { s.uses = { '+place @idle @through': { n: 168, at: s.raids } }; s.line = structuredClone(answer); s.until = lost.now; });
    const again = watched(mended, 2);
    expect(of(again).banner).toBe('spectacles');
    expect(clanOf(of(again), 'spectacles')!.line).toEqual(line);
  }
  // What a hand had worked out for its last visit is not how yours stand any more.
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    const start = kept(seed);
    const other = flipped(of(start).line).map((p) => ({ ...p, order: order('always', 'step') }));
    const life = watched(but(start, (s) => { s.mine = { spectacles: structuredClone(other) }; }), 10);
    const next = ahead(of(life))!;
    expect([...onestep(of(life), of(life).line, (i) => !willful(of(life).people[i]!))].some((line) => against(of(life), next, line))).toBe(true);
  }
});

test('however many bands there are, it can be said how many would be kept out', () => {
  const { holds } = game.pastimes.get('skirmish')!.senses;
  for (let n = 0; n <= 8; n++) expect(holds!.show!(n)).not.toContain('undefined');
});

test('nobody studies a line-up that somebody gets past, nor one that nobody is there to change', () => {
  const start = kept(1);
  const other = but(start, (s) => { s.recent = [false, true]; });
  expect(of(watched(other, 10)).banner).not.toBe('spectacles');
  // Whoever has just gone is still taken for somebody who is there for half a minute.
  const alone = { ...start, here: start.now - 60 };
  expect(of(pass(alone, 2 * 86_400, false)).clans.some((c) => c.banner === 'spectacles')).toBe(false);
});

test('how a visit ends is known beforehand only where all of their cards have been read', () => {
  const life = watched(kept(1), 10);
  expect(ahead(of(life))).toBeDefined();
  expect(ahead(of(but(life, (s) => { clanOf(s, 'spectacles')!.line[0]!.read = false; })))).toBeUndefined();
  expect(ahead(of(but(life, (s) => { s.dark = true; })))).toBeUndefined();
});

test('a habit that goes back to what a hand has worked out takes the last of it that held, and not the last that was tried', () => {
  const start = before(its(['edge', 'stand', { as: '@draft' }]), bands()[0]!);
  const life = bands().map((b) => workOut(before(start, b), b)).find(Boolean)!;
  const good = structuredClone(of(life).line);
  expect(of(life).held).toEqual(good);
  // One more is tried, and is no good.
  const { past } = lastOf(of(life))! && clanOf(of(life), of(life).latest as Skirmish['banner'])!;
  const worse = of(life).people.map((_, i) => game.step(life, { do: 'deed', p: 'skirmish', key: 'place', args: { who: `s${i}`, to: 'wall' } })).find((l) => l !== life && !against(of(l), past!))!;
  expect(of(worse).draft).not.toEqual(good);
  expect(of(worse).held).toEqual(good);
  const after = visit(but(worse, (s) => { s.mine = null; s.hand = worse.now - 60; }));
  expect(lastOf(of(after))!.ours).toEqual(good);
  // A save from before anybody made the difference goes back to what was drawn last, where that is enough.
  for (const [from, as] of [[life, good], [worse, of(worse).line]] as const) {
    const old = but(from, (s) => { s.held = null; s.mine = null; s.hand = from.now - 60; });
    expect(lastOf(of(visit(old)))!.ours).toEqual(as);
  }
});

test('what a flag says reckons with what has been taken since, and with nothing that has come back', () => {
  let turned = 0;
  for (const banner of bands()) for (const taken of [{}, { shoes: banner }, { goat: banner }, { door: banner }, { soup: banner, shoes: banner, door: banner }] as Skirmish['taken'][]) {
    const life = but(before(its(), banner), (s) => { s.taken = taken; });
    const { past } = clanOf(of(life), banner)!;
    const said = would(life, past!);
    expect(said.sure).toBe(true);
    const after = lastOf(of(visit(life)))!;
    expect(after.result.held, `${banner} ${JSON.stringify(taken)}`).toBe(said.holds);
    turned += Number(said.holds !== (tellAgain(past!, of(life).line, of(life).people).result.held));
  }
  // It would be no use to ask if it never made a difference.
  expect(turned).toBeGreaterThan(0);
});

test('only whoever has just got in is certain to come the same way, and whoever gets in with something new is said to have thought of it', () => {
  const life = before(its(), bands()[0]!);
  for (const c of of(life).clans.filter((x) => x.past)) expect(would(life, c.past!).sure, c.banner).toBe(c.banner === bands()[0]);
  const home = but(life, (s) => { clanOf(s, bands()[0]!)!.last = 'home'; });
  expect(would(home, clanOf(of(home), bands()[0]!)!.past!).sure).toBe(false);
  // Somebody has joined them since, or sits by the wall here, or they had only come to look.
  for (const change of [(c: Skirmish['clans'][0]) => { c.line.push({ ...structuredClone(c.line[0]!), x: 4, y: 0, large: true }); }, (c: Skirmish['clans'][0]) => { c.line.pop(); }, (c: Skirmish['clans'][0]) => { c.past!.result.held = true; }]) {
    const other = but(life, (s) => change(clanOf(s, bands()[0]!)!));
    expect(would(other, clanOf(of(other), bands()[0]!)!.past!).sure).toBe(false);
  }
  // They come in a way that gets in, and the time before it had been another that would not have.
  let [anew, same] = [0, 0];
  for (const banner of bands()) for (const other of bands()) {
    const l = but(before(its(), banner), (s) => {
      clanOf(s, banner)!.line = structuredClone(clanOf(s, other)!.past!.theirs);
      s.taken = {};
      s.phase = 'edge';
    });
    const kept = against(of(l), clanOf(of(l), banner)!.past!);
    const { result, anew: said } = lastOf(of(raid(l)))!;
    expect(said, `${banner} as ${other}`).toBe(!result.held && kept && banner !== other ? true : undefined);
    said ? (anew += 1) : (same += 1);
  }
  expect(anew).toBeGreaterThan(0);
  expect(same).toBeGreaterThan(0);
});
