import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { moments } from '../src/core/chronicle.ts';
import { createGame, fresh } from '../src/core/game.ts';
import { read } from '../src/core/save.ts';
import type { Ctx, Life, Pastime, TaleData } from '../src/core/types.ts';
import { comesOf, GOODS, KINDS, ORDERS, STORY, type Kind, type Want } from '../src/pastimes/bazaar/goods.ts';
import { needsOf, noParcels, PARCEL_KEYS } from '../src/pastimes/bazaar/parcel.ts';
import { bazaarView, sayAlone, sayLying } from '../src/pastimes/bazaar/view.ts';
import { clue, isSaid, isWay, takes as accepts } from '../src/pastimes/bazaar/yours.ts';
import { bazaar, easy, fits, handsOver, noMissed, served, spills, turns, wanting, type Bazaar } from '../src/pastimes/bazaar/rules.ts';
import { minutes } from '../src/pastimes/bazaar/sale.ts';
import { drying, far, newSigns, sayLine, sortOf, type Signs } from '../src/pastimes/bazaar/signs.ts';
import { goneAsWell, isLarge, lostTales } from '../src/pastimes/bazaar/lost.ts';
import { canReturn, isOpen, sayTaken, snatchTales } from '../src/pastimes/bazaar/snatch.ts';
import { oldCards } from '../src/pastimes/bazaar/over.ts';
import { tales } from '../src/pastimes/bazaar/tales.ts';
import { elsewhere, type Hamlet } from '../src/pastimes/hamlet/rules.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';

const DAY = 86_400;
const game = createGame([bazaar] as unknown as Pastime[]);
const at = (life: Life) => life.pastimes.bazaar!.s as Bazaar;
const pass = (life: Life, seconds: number) => game.step(life, { do: 'pass', to: life.now + seconds });
/** A table a while into the life, with these things on it and nobody at it. */
function table(kinds: Kind[], change: (s: Bazaar) => void = () => {}): Life {
  const life = structuredClone(pass(game.begin(1), 40));
  const s = at(life);
  s.table = [0, 1, 2, 3, 4].map((i) => (kinds[i] ? { kind: kinds[i], since: s.n } : null));
  s.swaps = 10;
  s.next = 100;
  s.guests = [];
  change(s);
  return life;
}
const stands = (has: Kind, want: Want, id = 90) => (s: Bazaar) => {
  s.guests.push({ id, name: 'Oda', road: 'village', has, more: '', want, till: s.n + 90, because: '' });
};
const lies = (life: Life) => at(life).table.flatMap((t) => (t ? [t.kind] : []));

test('what is given away comes back as what became of it', () => {
  const life = table(['egg'], stands('hen', 'food'));
  expect(game.step(life, { do: 'deed', p: 'bazaar', key: 'swap', args: { give: 'egg', who: 'g99' } })).toBe(life);
  let after = game.step(life, { do: 'deed', p: 'bazaar', key: 'swap', args: { give: 'egg', who: 'g90' } });
  expect(lies(after)).toEqual(['hen']);
  for (let i = 0; i < 12 && !at(after).guests.some((g) => g.because === 'egg'); i++) after = pass(after, 4);
  expect(at(after).guests.find((g) => g.because === 'egg')).toMatchObject({ name: 'Oda', has: 'cake', want: 'bright' });
});

test('after three days with nobody there a beat is four times as long, whoever waits does so for as many of them, and the first who looks finds the old pace', () => {
  const beats = (from: Life, seconds: number) => at(pass(from, seconds)).n - at(from).n;
  const left = pass(table(['egg', 'wool']), 2 * DAY);
  const alone = pass(left, DAY + 3600);
  // Everything goes four times slower by then as well.
  expect(beats(left, DAY / 2)).toBe(288);
  expect(beats(alone, 2 * DAY)).toBe(72);
  // Nobody goes away sooner, by the beats, than they would have the day before.
  const waited = (from: Life, long: number) => {
    const life = structuredClone(from);
    const s = at(life);
    s.guests = [{ id: 9999, name: 'Oda', road: 'village', has: 'hen', more: '', want: 'ring', till: s.n + 15, because: '' }];
    let now = life;
    while (at(now).guests.some((g) => g.id === 9999)) now = pass(now, long);
    return at(now).n - s.n;
  };
  expect(waited(alone, 2400)).toBe(waited(left, 150));
  const back = game.step(alone, { do: 'return' });
  expect(beats(back, 40)).toBeGreaterThanOrEqual(10);
});

test('giving something away is tiresome only once it is known what comes of it', () => {
  const swap = (known: Kind[]) => {
    const life = table(['egg'], (s) => { stands('hen', 'food')(s); s.known = known; });
    const after = game.step({ ...life, tired: { 'bazaar.swap': 4 } }, { do: 'deed', p: 'bazaar', key: 'swap', args: { give: 'egg', who: 'g90' } });
    return [after.ennui - life.ennui, after.tired['bazaar.swap']];
  };
  expect(swap([])).toEqual([0, 4]);
  expect(swap(['egg'])).toEqual([4, 5]);
});

test('nobody takes what they did not come for', () => {
  const life = table(['egg'], stands('hen', 'loud'));
  expect(game.step(life, { do: 'deed', p: 'bazaar', key: 'swap', args: { give: 'egg', who: 'g90' } })).toBe(life);
});

test('whoever sits down takes everything at once, and one thing does not count twice', () => {
  const sits = (s: Bazaar) => s.sitters.push({ id: 80, key: 'home', name: 'Bram', road: 'village', since: -99, seen: false, wants: ['blanket', 'holds'], till: 0, ready: false });
  const hand = { do: 'deed', p: 'bazaar', key: 'hand', args: { who: 's80' } } as const;
  const short = table(['blanket', 'egg'], sits);
  expect(game.step(short, hand)).toBe(short);
  const after = game.step(table(['egg', 'jar', 'blanket'], sits), hand);
  expect(lies(after)).toEqual(['egg']);
  expect(game.offers(after).some((o) => o.key === 'stow')).toBe(true);
});

test('a goose eats the bread beside it, and none that is under the table', () => {
  expect(lies(pass(table(['goose', 'bread']), 20))).not.toContain('bread');
  const hidden = pass(table(['goose'], (s) => { s.past.home = 0; s.under = { kind: 'bread', since: s.n }; }), 20);
  expect(at(hidden).under?.kind).toBe('bread');
});

test('a table that nobody wants anything from still ends up with a button', () => {
  const life = pass(table(['mud', 'mud', 'egg', 'mud', 'mud'], (s) => { s.dud = 'egg'; }), 40);
  expect(lies(life)).toContain('button');
});

test('what somebody sits waiting for is not spare', () => {
  const life = table(['ring'], (s) => {
    s.sitters.push({ id: 80, key: 'cow', name: 'Bram', road: 'village', since: -99, seen: false, wants: ['ring'], till: 0, ready: true });
    s.past['home-sits'] = 0;
    stands('egg', 'bright')(s);
  });
  const swap = (give: string) => game.step(life, { do: 'deed', p: 'bazaar', key: 'swap', args: { give, who: '@any' } });
  expect(swap('@spare')).toBe(life);
  expect(lies(swap('ring'))).toEqual(['egg']);
});

test('everything that can happen to a thing or a visitor has words', () => {
  for (const kind of KINDS) if (GOODS[kind].then) expect(tales, kind).toHaveProperty(`came-${kind}`);
  for (const key of [...Object.keys(STORY), ...Object.keys(ORDERS)]) for (const when of ['sits', 'gets']) expect(tales).toHaveProperty(`${when}-${key}`);
  for (const key of Object.keys(ORDERS)) expect(tales).toHaveProperty(`after-${key}`);
  for (const key of Object.keys(STORY)) expect(tales).toHaveProperty(`hint-${key}`);
});

const jars = (key: 'jar1' | 'jar3') => (s: Bazaar) => {
  s.sitters.push({ id: 80, key, name: 'The one with wet shoes', road: 'village', since: -99, seen: false, wants: [...STORY[key].wants], till: 0, ready: false });
  s.past = { ...s.past, 'town': 0, [`sits-${key}`]: -9999, 'cow-sits': 0, 'home-sits': 0, home: 0, cow: 0 };
};

test('whoever sits for the last jars gets both in the end, with the sea road closed, and leaves something to follow', () => {
  let life = table(['mud'], (s) => { jars('jar3')(s); s.roads = ['village', 'sea']; s.shut = 'sea'; });
  const seen = () => at(life).guests.some((g) => g.has === 'mud');
  for (let i = 0; i < 200 && !seen(); i++) {
    life = structuredClone(game.step(life, { do: 'pass', to: life.now + 4, here: true }));
    if (at(life).guests.length > 2 && !seen()) at(life).guests = [];
  }
  expect(at(life).guests.find((g) => g.has === 'mud')?.want).toBe('any');
  life = table(['mud', 'mud'], jars('jar3'));
  life = game.step(life, { do: 'deed', p: 'bazaar', key: 'hand', args: { who: 's80' } });
  life = game.step(life, { do: 'deed', p: 'bazaar', key: 'follow' });
  expect(life.pastimes.bazaar!.folded).toBe(true);
});

test('a visitor with a story waits until somebody is there, whatever the habits would do', () => {
  const life = table(['mud'], jars('jar1'));
  life.firsts = { ...life.firsts, 'signal:bazaar.ready': 0, 'signal:bazaar.comes': 0, 'deed:bazaar.hand': 0 };
  life.ennui = 100;
  const habit = { name: 'hand', when: { p: 'bazaar', key: 'comes' }, ifs: [], dos: [{ p: 'bazaar', key: 'hand', args: { who: '@any' } }] };
  const set = game.step(life, { do: 'write', habit });
  const sits = (l: Life) => at(l).sitters.some((x) => x.key === 'jar1');
  const away = structuredClone(set);
  away.here = -9999;
  expect(sits(pass(away, 1200))).toBe(true);
  let there = set;
  for (let i = 0; i < 30; i++) there = game.step(there, { do: 'pass', to: there.now + 4, here: true });
  expect(sits(there)).toBe(false);
});

test('the caravan comes only when nobody is there, and one thing of three may be kept', () => {
  const start = table(['egg'], (s) => { s.past.cow = 0; });
  expect(at(game.step(start, { do: 'pass', to: start.now + 4 * 3600, here: true })).caravan).toEqual([]);
  const back = pass(start, 5 * 3600);
  const left = at(back).caravan;
  expect(new Set(left).size).toBe(3);
  const room = structuredClone(back);
  at(room).table[4] = null;
  const kept = game.step(room, { do: 'deed', p: 'bazaar', key: 'pick', args: { what: left[1]! } });
  expect(lies(kept)).toContain(left[1]);
  expect(at(kept).caravan).toEqual([]);
});

test('what a card of any habit in force names is not given away as something that none names', () => {
  const life = table(['ring'], stands('egg', 'bright'));
  at(life).past.wedding = 0;
  // Only a habit says it like that: a hand points at the thing.
  const can = (of: Life) => bazaar.deeds.swap!.can(at(of), { give: '@rest', who: '@any' }, game.look(of, 'bazaar'));
  expect(can(life)).toBe(true);
  const keeper = fresh({ name: '', when: { p: 'bazaar', key: 'comes' }, ifs: [{ p: 'bazaar', key: 'n-ring', op: 'atLeast', v: 2 }], dos: [{ p: 'bazaar', key: 'wave', args: { who: '@it' } }] }, 1, 0);
  expect(can({ ...life, habits: [keeper] })).toBe(false);
  expect(can({ ...life, habits: [{ ...keeper, on: false }] })).toBe(true);
});

/** A night at a table with this on it, by these habits: how often something was given away or left on the road, and how it ended. */
function night(kinds: Kind[], change: (s: Bazaar) => void, ...habits: { when: string; key: string; args: Record<string, string> }[]) {
  const life = table(kinds, (s) => { Object.assign(s.past, { drop: 0, rumour: 0, 'voice-sits': 0 }); s.gone.at = s.n; change(s); });
  const all = habits.map(({ when, key, args }, i) => fresh({ name: '', when: { p: 'bazaar', key: when }, ifs: [], dos: [{ p: 'bazaar', key, args }] }, i + 1, life.now));
  const to = life.now + 8 * 3600;
  let [went, last] = [0, life];
  for (last of game.along({ ...life, habits: all, nextHabit: 9 }, [to], { call: (_h, _c, done) => { went += done.length; }, tale: () => {} }));
  return { went, last };
}
const gives = (give: string, when = 'comes') => ({ when, key: 'swap', args: { give, who: '@any' } });

test('of a night nobody comes for what only a hand could give them', () => {
  // The cow under the hand is warm, loud, alive and something to eat, and habits are not to touch it.
  const { went, last } = night(['cow', 'egg', 'wool', 'grain', 'milk'], (s) => { s.table[0]!.mine = true; }, gives('@fit'));
  expect(at(last).table[0]).toMatchObject({ kind: 'cow', mine: true });
  expect(went).toBeGreaterThan(150);
});

test('a habit hears that nothing goes at the table any more, and can do something about it', () => {
  const start = ['mirror', 'drum', 'lock', 'coat', 'knife'] as Kind[];
  // A card that names one thing has nothing to say to a table without it.
  const alone = night(start, () => {}, gives('egg'));
  expect(alone.went).toBeLessThan(5);
  // It stands there for nearly all of the eight hours, and each is counted once, but for the first.
  expect(alone.last.story.counts['bazaar.still']).toBeGreaterThanOrEqual(5);
  expect(alone.last.story.counts['bazaar.still']).toBeLessThanOrEqual(8);
  const helped = night(start, () => {}, gives('egg'), gives('@fit', 'still'));
  expect(helped.went).toBeGreaterThan(15);
  expect(helped.last.story.counts['bazaar.still'] ?? 0).toBe(0);
  const left = night(start, (s) => { Object.assign(s.table[1]!, { mine: true, since: s.n - 50 }); }, gives('egg'), { when: 'still', key: 'drop', args: { what: '@old' } });
  expect(left.went).toBeGreaterThanOrEqual(3);
  expect(at(left.last).table[1]).toMatchObject({ kind: 'drum', mine: true });
});

test('what has gone out of fashion is no longer taken, so its habit has had its day', () => {
  const life = table(['wool'], stands('hen', 'warm'));
  const swap = { do: 'deed', p: 'bazaar', key: 'swap', args: { give: 'wool', who: '@any' } } as const;
  expect(lies(game.step(life, swap))).toEqual(['hen']);
  at(life).dud = 'wool';
  expect(game.step(life, swap)).toBe(life);
});

test('nobody who has been buried goes on standing at the table', () => {
  const village = (dead: number): Pastime => ({
    id: 'village', no: 9, name: 'Village', v: 1, begin: () => ({}), beat: () => 1000, signals: {}, senses: {}, deeds: {}, tales: {},
    gives: { people: () => [{ name: 'Bram', trait: 'counts' }, { name: 'Wen', trait: 'why' }], deaths: () => dead },
  });
  const both = (dead: number) => createGame([village(dead), bazaar] as unknown as Pastime[]);
  const life = table(['egg'], stands('hen', 'old'));
  life.deal = ['village', 'bazaar'];
  life.pastimes = { village: { v: 1, opened: 0, folded: true, next: life.now + 1000, s: {} }, ...life.pastimes };
  const names = (l: Life) => at(l).guests.map((g) => g.name);
  const later = (dead: number) => names(both(dead).step(life, { do: 'pass', to: life.now + 4 }));
  expect(later(0)).toContain('Oda');
  expect(later(1)).toContain('Oda’s eldest');
  expect(later(1)).not.toContain('Oda');
});

test('three people who all want what is not to be had do not stand there for long', () => {
  for (const seed of [1, 2, 3, 4]) {
    let life = structuredClone(table(['egg'], (s) => { for (const id of [90, 91, 92]) stands('wool', 'sharp', id)(s); }));
    life.seed = seed;
    const some = () => at(life).guests.some((g) => served(at(life), g));
    let waited = 0;
    for (; waited < 60 && !some(); waited += 4) life = game.step(life, { do: 'pass', to: life.now + 4, here: true });
    expect(waited).toBeLessThanOrEqual(24);
  }
});

test('those who are called to bring something bring it, and name a thing on the table for it', () => {
  let life = table(['egg'], (s) => { s.past.voice = 0; s.roads = ['village', 'hills']; });
  life = game.step(life, { do: 'deed', p: 'bazaar', key: 'cry', args: { how: 'bring', what: 'loud' } });
  const came = new Map<number, Bazaar['guests'][number]>();
  for (let i = 0; i < 40; i++) {
    life = structuredClone(game.step(life, { do: 'pass', to: life.now + 4, here: true }));
    for (const g of at(life).guests) if (at(life).how === 'bring' && !came.has(g.id)) came.set(g.id, g);
    if (at(life).cries === 0) break;
    at(life).guests = [];
  }
  const loud = [...came.values()].filter((g) => g.has !== '' && GOODS[g.has].is.includes('loud'));
  expect(loud.length).toBeGreaterThanOrEqual(3);
  expect(loud.some((g) => g.want === 'egg')).toBe(true);
});

test('what is left on the road is brought back by somebody who will take anything', () => {
  let life = table(['smell', 'egg'], (s) => { s.past.drop = 0; });
  life = game.step(life, { do: 'deed', p: 'bazaar', key: 'drop', args: { what: 'smell' } });
  expect(lies(life)).toEqual(['egg']);
  const back = () => at(life).guests.find((g) => g.has === 'smell');
  for (let i = 0; i < 80 && !back(); i++) life = game.step(life, { do: 'pass', to: life.now + 4, here: true });
  expect(back()).toMatchObject({ want: 'any' });
});

test('nobody who comes for the first time wants what they have brought themselves', () => {
  let life = game.begin(7);
  for (let i = 0; i < 400; i++) {
    life = game.step(life, { do: 'pass', to: life.now + 4, here: true });
    const offer = game.offers(life).find((o) => o.key === 'swap');
    if (offer) life = game.step(life, { do: 'deed', ...offer });
    // Those who come back have a story to say why.
    for (const g of at(life).guests.filter((x) => x.because === '')) for (const own of [g.has, g.more])
      if (own !== '' && g.want !== 'any') expect(own === g.want || GOODS[own].is.includes(g.want as never), `${g.name}: ${own}, ${g.want}`).toBe(false);
  }
});

test('a card says a stored value in the words it was chosen by', () => {
  const { has, want } = bazaar.senses;
  for (const sense of [has!, want!]) for (const { value, say } of sense.options!(at(table(['egg'])))) expect(sense.show!(value)).toBe(say);
});

test('a road that is always asked for the same thing runs out of it for a while', () => {
  let life = table(['egg', 'wool'], (s) => { s.past.voice = 0; s.roads = ['village', 'hills']; });
  const cry = { do: 'deed', p: 'bazaar', key: 'cry', args: { how: 'bring', what: 'loud' } } as const;
  for (let i = 0; i < 200 && at(life).doubt === ''; i++) {
    life = structuredClone(game.step(game.step(life, cry), { do: 'pass', to: life.now + 4, here: true }));
    at(life).guests = [];
  }
  expect(at(life).doubt).toBe('loud');
  expect(game.step(life, cry)).toBe(life);
});

test('the goat is in one place at a time', () => {
  const both = createGame(pastimes);
  const { life } = read(readFileSync(new URL('./saves/v3-pastime-2.json', import.meta.url), 'utf8'), both.pastimes);
  const village = (l: Life) => l.pastimes.hamlet!.s as Hamlet;
  const s = village(life);
  s.people.push({ ...s.people[0]!, id: s.next++, name: 'The goat', trait: 'goat', at: 'field', till: s.day + 400, hurt: 0 });
  life.deal = ['ember', 'hamlet', 'bazaar'];
  life.pastimes.bazaar = structuredClone(table(['goat', 'egg'])).pastimes.bazaar!;
  life.pastimes.bazaar.next = life.now + 1;
  at(life).goat = life.now + 99_999;
  const later = both.step(life, { do: 'pass', to: life.now + 60, here: true });
  const goat = village(later).people.find((p) => p.trait === 'goat')!;
  expect(lies(later)).toContain('goat');
  expect(elsewhere(village(later), goat)).toBe(true);
  expect(both.offers(later).some((o) => o.args.who === `p${goat.id}`)).toBe(false);
});

test('no choice in the editor is too long for a phone', () => {
  const s = at(table(['egg']));
  s.met = [...KINDS];
  for (const key of ['voice', 'post', 'book', 'home', 'drop', 'town', 'sea', 'rumour', 'home-sits']) s.past[key] = 0;
  const says = [
    ...Object.values(bazaar.signals).map((x) => x.say),
    ...Object.values(bazaar.senses).flatMap((x) => [x.say, ...(x.options?.(s) ?? []).map((o) => o.say)]),
    ...Object.values(bazaar.deeds).filter((x) => !x.handOnly).flatMap((x) => (x.slots ?? []).flatMap((slot) => slot.options(s, true).map((o) => o.say))),
  ];
  expect(says.filter((x) => x.length > 35)).toEqual([]);
});

test('a rule left to itself is worked out by the road, until it is another rule', () => {
  let life = table(['egg', 'candle', 'wool', 'ring', 'cat'], (s) => { s.past = { ...s.past, town: 0, rumour: 0, cow: 0 }; });
  life.firsts = { ...life.firsts, 'signal:bazaar.comes': 0, 'deed:bazaar.swap': 0 };
  life.ennui = 100;
  const rule = (give: string, id?: number) => ({ do: 'write' as const, habit: { ...(id !== undefined && { id }), name: 'r', when: { p: 'bazaar', key: 'comes' }, ifs: [], dos: [{ p: 'bazaar', key: 'swap', args: { give, who: '@any' } }] } });
  life = game.step(life, rule('@fit'));
  life.here = life.now - 10_000;
  life = pass(life, 3 * DAY);
  expect(at(life).trick).toBe('@fit @any');
  expect(life.story.counts['bazaar.worn']).toBeGreaterThan(0);
  // Day by day they dare more, and it is told, until the card says something else.
  expect(at(life).dared).toBe(2);
  expect(life.story.counts['bazaar.worn-more']).toBe(2);
  // The morning after says so before what was traded meanwhile, and leads to the card.
  const told = moments(life.story, 'bazaar').find((t) => t.kind === 'worn-more');
  expect(told).toMatchObject({ h: life.habits[0]!.id, card: 1 });
  expect(told!.w).toBeGreaterThan(life.story.best.find((t) => t.kind === 'traded')!.w);
  // Whoever changes a card has come back for it.
  life.here = life.now - 10_000;
  const same = pass(life, DAY / 2);
  const other = pass(game.step(life, rule('@spare', life.habits[0]!.id)), DAY / 2);
  expect(at(same).trick).toBe('@fit @any');
  expect(at(other).dared).toBe(0);
  expect(at(other).word).toBeGreaterThan(at(same).word * 2);
  // Whoever has been wrong about the table says for a day nothing of the kind, and then it goes on.
  expect(at(other).trick).toBe('');
  expect(at(pass(other, 2 * DAY)).trick).toBe('@spare @any');
});

const act = (give: string, who = '@any') => ({ name: 'r', when: { p: 'bazaar', key: 'comes' }, ifs: [], dos: [{ p: 'bazaar', key: 'swap', args: { give, who } }] });
const known = (life: Life): Life => {
  life.firsts = { ...life.firsts, 'signal:bazaar.comes': 0, 'deed:bazaar.swap': 0 };
  life.ennui = 100;
  return life;
};

test('the road turns from a rule that it knows to one that makes far more deals', () => {
  const worn = (uses: Record<string, number>) => {
    let life = table(['egg', 'candle', 'wool', 'ring', 'cat'], (s) => { Object.assign(s, { trick: 'jar @it', memory: 9999, uses }); s.past.town = 0; });
    Object.assign(life, { firsts: { ...life.firsts, 'signal:bazaar.comes': 0, 'deed:bazaar.swap': 0 }, ennui: 100 });
    life = game.step(life, { do: 'write', habit: { name: 'r', when: { p: 'bazaar', key: 'comes' }, ifs: [], dos: [{ p: 'bazaar', key: 'swap', args: { give: '@fit', who: '@any' } }] } });
    life.here = life.now - 10_000;
    return at(pass(life, 6 * 3600)).trick;
  };
  expect(worn({ 'jar @it': 100, '@fit @any': 299 })).toBe('@fit @any');
  expect(worn({ 'jar @it': 9000, '@fit @any': 299 })).toBe('jar @it');
});

test('whoever knows a rule talks a table down to one that nobody has heard of, and no further', () => {
  const after = (word: number) => {
    let life = table(['egg'], (s) => { stands('jar', 'any')(s); Object.assign(s, { trick: 'egg @any', uses: { 'egg @any': 99 }, memory: 99, dared: 3, since: -9 * DAY, word }); });
    life = known(life);
    life.here = life.now - 10_000;
    life = game.step(life, { do: 'write', habit: act('egg') });
    const done = pass(life, 300);
    expect(at(done).swaps).toBeGreaterThan(10);
    return at(done).word;
  };
  expect(after(800)).toBeLessThan(790);
  expect(after(200)).toBe(200);
});

test('once the road has forgotten a rule it knows no other by what that one did before', () => {
  const life = table(['egg'], (s) => { Object.assign(s, { trick: 'jar @it', uses: { 'jar @it': 400, 'egg @any': 300 }, memory: 1 }); });
  life.here = life.now - 10_000;
  const { trick, uses } = at(pass(life, 300));
  expect([trick, uses]).toEqual(['', {}]);
});

test('a cat for a cat is the end of it: nobody goes round with it for ever, and the road stays open for others', () => {
  const swapped = (has: Kind) => {
    let life = known(table(['cat'], stands(has, 'soft')));
    life = game.step(life, { do: 'deed', p: 'bazaar', key: 'swap', args: { give: 'cat', who: 'g90' } });
    expect(at(life).swaps).toBe(11);
    return at(life).due.filter((d) => d.because === 'cat').length;
  };
  expect(swapped('jar')).toBe(1);
  expect(swapped('cat')).toBe(0);
});

test('a habit is asked again about whoever stands there when something else lies on the table', () => {
  let life = known(table(['mud'], (s) => { for (const id of [90, 91, 92]) stands('wool', 'any', id)(s); s.guests.forEach((g) => { g.because = 'wool'; }); }));
  life = game.step(life, { do: 'write', habit: act('button', '@it') });
  life = structuredClone(game.step(life, { do: 'pass', to: life.now + 4, here: true }));
  expect(at(life).swaps).toBe(10);
  at(life).table[1] = { kind: 'button', since: at(life).n };
  expect(at(game.step(life, { do: 'pass', to: life.now + 8, here: true })).swaps).toBe(11);
});

test('nobody has to wait long for somebody who can be served without robbing who sits', () => {
  // All five lie there, three want what is kept for somebody, and those on the way back want nothing that is there.
  for (const seed of [1, 2, 3, 4, 5]) {
    let life = structuredClone(table(['needle', 'cheese', 'knife', 'egg', 'grain'], (s) => {
      for (const id of [90, 91, 92]) stands('wool', 'needle', id)(s);
      s.sitters.push({ id: 80, key: 'duel', name: 'Bram', road: 'village', since: -99, seen: true, wants: ['needle', 'sharp', 'sharp'], till: s.n + 900, ready: false });
      for (let i = 0; i < 6; i++) s.due.push({ id: 200 + i, name: `Due ${i}`, road: 'village', at: s.n, because: 'hen', owes: '', found: '', pressed: false });
      s.known = ['hen'];
    }));
    life.seed = seed;
    let waited = 0;
    for (; waited < 80 && !at(life).guests.some((g) => easy(at(life), g)); waited += 4) life = game.step(life, { do: 'pass', to: life.now + 4, here: true });
    expect(waited).toBeLessThanOrEqual(16);
  }
});

test('while there is something to do for nobody, somebody new is not three minutes away', () => {
  let life = table(['egg', 'wool'], (s) => { s.past = { ...s.past, cow: 0, 'cow-sits': 0, 'sits-cow': 0, voice: 0, 'voice-sits': 0, 'sits-voice': 0 }; s.sat = s.n; });
  let quiet = 0;
  for (let i = 0; i < 600; i++) {
    life = game.step(life, { do: 'pass', to: life.now + 4, here: true });
    if (at(life).waits !== '') life = game.step(life, { do: 'deed', p: 'bazaar', key: 'look' });
    quiet = at(life).sitters.length > 0 ? 0 : quiet + 4;
    expect(quiet).toBeLessThanOrEqual(180);
  }
});

test('no two people at one table have the same name, however small the village', () => {
  const tiny: Pastime = { id: 'village', no: 9, name: 'Village', v: 1, begin: () => ({}), beat: () => 1000, signals: {}, senses: {}, deeds: {}, tales: {},
    gives: { people: () => ['Osk', 'Thane', 'Wen', 'Bram'].map((name) => ({ name, trait: 'why' })), deaths: () => 0 } };
  const both = createGame([tiny, bazaar] as unknown as Pastime[]);
  let life = table(['egg', 'wool', 'candle']);
  life.deal = ['village', 'bazaar'];
  life.pastimes = { village: { v: 1, opened: 0, folded: true, next: life.now + 1000, s: {} }, ...life.pastimes };
  for (let i = 0; i < 400; i++) {
    life = both.step(life, { do: 'pass', to: life.now + 4, here: true });
    const offer = both.offers(life).find((o) => o.key === 'swap' || o.key === 'look');
    if (offer) life = both.step(life, { do: 'deed', ...offer });
    const names = [...at(life).guests, ...at(life).sitters].map((x) => x.name);
    expect(new Set(names).size, names.join()).toBe(names.length);
  }
});

const rule = (give: string, who: string, done: number) => ({
  ...fresh({ name: 'x', when: { p: 'bazaar', key: 'comes' }, ifs: [], dos: [{ p: 'bazaar', key: 'swap', args: { give, who } }] }, done, 0), done,
});
/** The table of somebody who has finished it so often, with their old rules, once there is another across the road. */
function facing(again: number, kinds: Kind[], before = [rule('grain', '@has-wool', 50), rule('hen', '@any', 90)]): Life {
  const life = table(kinds, (s) => { s.deals = [{ no: 1, habit: false, gave: ['egg'], got: ['candle'], who: 'Oda', guest: 5, place: 0 }]; });
  const next = game.step({ ...life, before, finished: { bazaar: again } }, { do: 'pass', to: life.now + 4, here: true });
  at(next).guests = [];
  return next;
}
const takes = (life: Life, what: string) => game.step(life, { do: 'deed', p: 'bazaar', key: 'across', args: { what } });

test('nobody sits across the road in a first life', () => {
  expect(at(pass(game.begin(1), 400)).over).toBeNull();
});

test('the cards across the road are the rules of another life, the one that did most first', () => {
  expect(oldCards([rule('grain', '@has-wool', 50), rule('hen', '@any', 90)])).toEqual([{ takes: 'any', gives: 'hen', n: 90 }, { takes: 'wool', gives: 'grain', n: 50 }]);
  // Whoever left none behind finds some that might have been theirs.
  expect(oldCards([])).toHaveLength(2);
  expect(at(facing(1, ['button'])).over!.card).toMatchObject({ takes: 'any', gives: 'hen' });
});

test('what is carried across the road is swapped by the card, and only by the card', () => {
  const wool = facing(1, ['wool', 'button'], [rule('grain', '@has-wool', 50)]);
  expect(lies(takes(wool, 'wool'))).toEqual(['grain', 'button']);
  expect(lies(takes(wool, 'button'))).toEqual(['wool', 'button']);
  at(wool).over!.left = 0;
  expect(lies(takes(wool, 'wool'))).toEqual(['button']);
});

test('in a third life they do the last thing that was done here, the other way round', () => {
  const life = facing(2, ['egg']);
  expect(at(life).over!.card).toMatchObject({ takes: 'egg', gives: 'candle' });
  expect(lies(takes(life, 'egg'))).toEqual(['candle']);
});

test('whoever brings what the card asks for may go over there, and comes back with what became of it', () => {
  const life = facing(1, ['button'], [rule('grain', '@has-wool', 50)]);
  stands('wool', 'loud')(at(life));
  at(life).guests[0]!.till = at(life).n + 10;
  const later = pass(life, 4);
  expect(at(later).guests.some((g) => g.id === 90)).toBe(false);
  expect(at(later).due).toContainEqual(expect.objectContaining({ name: 'Oda', because: 'grain' }));
});

test('the other table asks in the end what to do, and a card that is pinned up stays', () => {
  let life = facing(1, ['button']);
  for (let i = 0; i < 160 && !at(life).over!.asks; i++) {
    if (at(life).deals.length === 0) at(life).deals = [{ no: 1, habit: false, gave: ['egg'], got: ['candle'], who: 'Oda', guest: 5, place: 0 }];
    life = game.step(life, { do: 'pass', to: life.now + 4, here: true });
  }
  expect(at(life).over!.asks).toBe(true);
  const pinned = game.step(life, { do: 'deed', p: 'bazaar', key: 'pin', args: { card: 'wool>grain' } });
  expect(at(pass(pinned, 900)).over).toMatchObject({ told: 'stays', card: { takes: 'wool', gives: 'grain' } });
  // Another one can go up in its place, by hand or by a habit, and the table has none yet of what that says.
  const other = game.step(pass(pinned, 60), { do: 'deed', p: 'bazaar', key: 'pin', args: { card: 'any>hen' } });
  expect(at(other).over).toMatchObject({ card: { takes: 'any', gives: 'hen' }, left: 0 });
  expect(lies(takes(other, lies(other)[0]!))).toHaveLength(lies(other).length - 1);
  expect(at(game.step(life, { do: 'deed', p: 'bazaar', key: 'fold' })).over).toMatchObject({ told: 'gone' });
});

test('the third card in a third life is always ahead of what was done here', () => {
  const life = facing(2, ['egg']);
  for (const [gave, got] of [['button', 'thread'], ['cat', 'egg'], ['egg', 'hen']] as [Kind, Kind][]) {
    at(life).over!.step = 3;
    at(life).deals = [{ no: 9, habit: false, gave: [gave], got: [got], who: 'Oda', guest: 5, place: 0 }];
    const { card } = at(pass(life, 4)).over!;
    expect(card.takes).toBe(got);
    expect([gave, got]).not.toContain(card.gives);
  }
});

test('a card that nobody has had a use for says so, and a habit can change it, but not all the time', () => {
  let life = facing(1, ['button']);
  Object.assign(at(life).over!, { told: 'stays', step: 3, card: { takes: 'wool', gives: 'grain', n: 0 }, used: at(life).n, put: at(life).n, left: 3 });
  at(life).past = { sea: 0 };
  const met = { ...life.firsts, 'signal:bazaar.idle': 0, 'deed:bazaar.pin': 0, 'signal:bazaar.card': 0 };
  const written = (when: string, card: string) => game.step({ ...life, firsts: met, ennui: 99, wonder: 99 }, { do: 'write', habit: { name: 'x', when: { p: 'bazaar', key: when }, ifs: [], dos: [{ p: 'bazaar', key: 'pin', args: { card } }] } });
  life = written('idle', '@old');
  expect(life.habits).toHaveLength(1);
  const later = pass(life, 130);
  expect(at(later).over!.card).toMatchObject({ takes: 'any', gives: 'hen' });
  expect(at(later).over!.left).toBeLessThan(3);
  // One that answers its own card does not get any further in one go.
  const busy = game.step({ ...life, habits: written('card', '@old').habits }, { do: 'deed', p: 'bazaar', key: 'pin', args: { card: 'any>hen' } });
  expect(busy.firsts).not.toHaveProperty(['failure:mind.knot']);
});

test('a swap that a habit could not make says what was wanted, or that it has gone out of fashion', () => {
  const why = (life: Life, give: string, who = '@any') => bazaar.deeds.swap!.because!(at(life), { give, who }, Object.create(game.look(life, 'bazaar'), { habit: { value: 1 } }) as Ctx);
  expect(why(table(['egg'], stands('hen', 'loud')), 'egg')).toBe('Oda wanted something loud, and not an egg');
  expect(why(table(['egg'], stands('hen', 'loud')), 'flowers')).toBe('you did not have flowers on the table');
  expect(why(table(['egg'], stands('hen', 'loud')), 'egg', '@has-wool')).toBe('nobody who stood there had brought wool');
  const old = (want: Want) => table(['button'], (s) => { stands('hen', want)(s); s.dud = 'button'; });
  expect(why(old('bright'), 'button')).toBe('nobody wanted a button any more');
  // They would not have taken it before, either.
  expect(why(old('loud'), 'button')).toBe('Oda wanted something loud, and not a button');
});

test('a habit begins with whoever stands there already', () => {
  const life = pass(table(['egg'], stands('hen', 'food')), 4);
  const minded = game.step({ ...life, ennui: 100 }, { do: 'write', habit: { name: 'x', when: { p: 'bazaar', key: 'comes' }, ifs: [], dos: [{ p: 'bazaar', key: 'swap', args: { give: 'egg', who: '@it' } }] } });
  expect(lies(minded)).toContain('egg');
  expect(lies(pass(minded, 4))).toContain('hen');
});

const go = (life: Life, long: string) => game.step(life, { do: 'deed', p: 'bazaar', key: 'stay', args: { long } });
/** Two people sitting beside the table for a clock, who get up after so many rounds. */
const stools = (a: number, b: number, ennui: number, change: (s: Bazaar) => void = () => {}): Life => {
  const life = table(['egg', 'cake'], (s) => {
    s.sale = { lot: 'clock', round: 0, paid: 0, skips: 0, at: 0, asked: false, rivals: [a, b].map((last, i) => ({ id: 70 + i, name: ['Torv', 'Mr Pym'][i]!, road: i ? 'town' : 'hills', trait: '', last, sign: 'calm', line: 0 })) };
    change(s);
  });
  life.ennui = ennui;
  return life;
};

test('it goes to whoever gets up last, each round takes more, and what has been sat through is gone either way', () => {
  let life = go(go(stools(2, 3, 30), 'round'), 'round');
  expect(at(life).sale).toMatchObject({ round: 2, paid: 3 });
  expect(at(go(life, 'up'))).toMatchObject({ sale: null, nail: null, sales: { heat: 0, held: 1 } });
  expect(go(life, 'up').ennui).toBe(27);
  life = go(life, 'round');
  expect(life.ennui).toBe(24);
  expect(at(life)).toMatchObject({ sale: null, nail: { lot: 'clock' }, sales: { heat: 1, held: 1 } });
  // Nobody who is short of it can sit on.
  const short = go(stools(2, 3, 1), 'round');
  expect(go(short, 'round')).toBe(short);
});

test('a habit sits there up to what its card says, and never spends what is put by', () => {
  const card = { p: 'bazaar', key: 'stay', args: { long: 'up10' } };
  const as = (life: Life, ennui: number) => Object.create(game.look(life, 'bazaar'), { habit: { value: 1 }, ennui: { value: ennui }, spend: { value: () => {} } }) as Ctx;
  const can = (life: Life, ennui: number) => bazaar.deeds.stay!.can(at(life), card.args, as(life, ennui));
  expect([can(stools(3, 3, 0), 9), can(stools(3, 3, 0), 10)]).toEqual([false, true]);
  const put = (s: Bazaar) => { s.nap = { id: 1, name: 'Ebb', road: 'sea', nights: 40, put: true, told: [], over: '', at: 0, soon: null, bench: '' }; };
  expect([can(stools(3, 3, 0, put), 49), can(stools(3, 3, 0, put), 50)]).toEqual([false, true]);
  for (const [last, won] of [[4, true], [5, false]] as const) {
    const life = structuredClone(stools(last, 1, 10));
    expect(bazaar.deeds.stay!.act(at(life), card.args, as(life, 10))).toBe(won);
    expect(at(life).nail?.lot).toBe(won ? 'clock' : undefined);
  }
});

test('a sale that nobody sits down to is over by itself, and the stools are not out again at once', () => {
  let life = stools(9, 9, 30, (s) => { s.seen = 600; });
  const wait = (seconds: number) => { for (let t = 0; t < seconds; t += 4) life = game.step(life, { do: 'pass', to: life.now + 4, here: true }); };
  wait(320);
  expect(at(life)).toMatchObject({ sale: null, sales: { held: 1 } });
  expect(life.ennui).toBe(30);
  wait(400);
  expect(at(life).sale).toBeNull();
  wait(120);
  expect(at(life).sale).not.toBeNull();
  // Whoever has sat down keeps the place until they get up, and loses nothing by looking elsewhere.
  life = go(stools(9, 9, 30), 'round');
  wait(900);
  expect(at(life).sale).toMatchObject({ round: 1, paid: 1 });
});

test('how long the third stool stays free is counted down from any page, and whoever turns to it then has a minute', () => {
  let life = stools(9, 9, 30);
  life.pastimes.bazaar!.folded = true;
  const goes = (seconds: number, page: string) => { for (let t = 0; t < seconds; t += 4) life = game.step(life, { do: 'pass', to: life.now + 4, here: true, at: page }); };
  const left = () => bazaar.waits!(at(life), game.look(life, 'bazaar')!).find((x) => x.want === 'stool')?.within;
  const all: (number | undefined)[] = [];
  for (let i = 0; i < 14; i++) { goes(20, 'ember'); all.push(left()); }
  // It goes down by as much as has gone by, also between two beats of a table that nobody looks at.
  for (let i = 1; i < all.length; i++) expect(all[i - 1]! - all[i]!).toBe(20);
  expect(all.at(-1)).toBeLessThan(60);
  // Nobody reads the same words for a minute and a half.
  expect([20, 60, 100].map(minutes)).toEqual(['half a minute', 'a minute', '2 minutes']);
  goes(50, 'bazaar');
  expect(at(life).sale).not.toBeNull();
  goes(20, 'bazaar');
  expect(at(life).sale).toBeNull();
});

test('what hangs over the table and what stands there are named with what they do, and can be tried without', () => {
  const life = table(['egg'], (s) => { s.nail = { lot: 'barrow', till: 99_999 }; s.signs.up = ['is-loud', 'leaves']; });
  const chosen = bazaar.chosen!(at(life));
  expect(chosen.map((x) => [x.say, x.at])).toEqual([['the wheelbarrow over your table', 'nail'], ['what stands over your table, “Everything here is loud”', 'signs'], ['what stands over your table, “Nobody leaves here with what they came with”', 'signs']]);
  for (const x of chosen) {
    const s = structuredClone(at(life));
    x.without(s);
    expect(bazaar.chosen!(s).map((y) => y.key)).toEqual(chosen.map((y) => y.key).filter((key) => key !== x.key));
  }
});

test('what hangs over the table can be taken down, by hand and by habit, and then nothing does', () => {
  const life = table(['egg'], (s) => { s.nail = { lot: 'barrow', till: 99_999 }; });
  const down = game.step(life, { do: 'deed', p: 'bazaar', key: 'unhang', args: { lot: 'barrow' } });
  expect([at(down).nail, down.ennui]).toEqual([null, life.ennui]);
  expect(game.step(life, { do: 'deed', p: 'bazaar', key: 'unhang', args: { lot: 'clock' } })).toBe(life);
  expect(game.step(down, { do: 'deed', p: 'bazaar', key: 'unhang', args: { lot: 'barrow' } })).toBe(down);
});

test('under a clock people come back with what a thing had come of, and under a ladder a step is left out', () => {
  const back = (lot: 'clock' | 'ladder') => {
    let life = table(['cake'], (s) => { stands('hen', 'food')(s); s.nail = { lot, till: 99_999 }; });
    life = game.step(life, { do: 'deed', p: 'bazaar', key: 'swap', args: { give: 'cake', who: 'g90' } });
    for (let i = 0; i < 12 && !at(life).guests.some((g) => g.because === 'cake'); i++) life = pass(life, 4);
    return at(life).guests.find((g) => g.because === 'cake')?.has;
  };
  expect([back('clock'), back('ladder')]).toEqual(['egg', 'goose']);
  for (const lot of ['clock', 'ladder']) for (const k of KINDS) {
    const then = comesOf(k, lot);
    expect(!!then).toBe(!!GOODS[k].then);
    if (then && k !== 'cat' && k !== 'goat' && then !== GOODS[k].then) expect(GOODS[then[0]].is.includes(then[1] as never)).toBe(false);
  }
});

test('no habit touches what a hand is on, until it is taken off', () => {
  const life = table(['egg'], (s) => { stands('hen', 'food')(s); s.past.hold = 0; s.past.home = 0; s.past.drop = 0; });
  const hand = (key: string) => (l: Life) => game.step(l, { do: 'deed', p: 'bazaar', key, args: { what: 'egg' } });
  const can = (l: Life) => { const ctx = Object.create(game.look(l, 'bazaar'), { habit: { value: 1 } }) as Ctx; return [['swap', { give: 'egg', who: '@any' }], ['stow', { what: 'egg' }], ['drop', { what: 'egg' }]].map(([key, args]) => bazaar.deeds[key as string]!.can(at(l), args as Record<string, string>, ctx)); };
  expect(can(life)).toEqual([true, true, true]);
  const kept = hand('hold')(life);
  expect(can(kept)).toEqual([false, false, false]);
  expect(can(hand('loose')(kept))).toEqual([true, true, true]);
  // It stays on it under the table, and a hand can still give it away.
  expect(at(hand('stow')(kept)).under).toMatchObject({ kind: 'egg', mine: true });
  expect(lies(game.step(kept, { do: 'deed', p: 'bazaar', key: 'swap', args: { give: 'egg', who: 'g90' } }))).toEqual(['hen']);
});

test('before somebody’s eyes habits make one deal at a time, and nobody goes because of that', () => {
  const start = known(table(['egg', 'egg', 'egg'], (s) => { for (const id of [90, 91, 92]) stands('boot', 'food', id)(s); for (const g of s.guests) g.till = s.n + 4; }));
  const swaps = (looked: boolean) => {
    let life = game.step(start, { do: 'write', habit: act('egg') });
    return [1, 2, 3, 4, 5].map(() => { life = game.step(life, { do: 'pass', to: life.now + 4, here: true, ...(looked && { at: 'bazaar' }) }); return at(life).swaps - 10; });
  };
  expect(swaps(false)[0]).toBe(3);
  expect(swaps(true)).toEqual([1, 1, 2, 2, 3]);
});

const looks = (life: Life, seconds: number) => game.step(life, { do: 'pass', to: life.now + seconds, here: true, at: 'bazaar' });
const does = (life: Life, key: string, args: Record<string, string>) => game.step(life, { do: 'deed', p: 'bazaar', key, args });
const sits = (wants: Want[], more = {}) => (s: Bazaar) => void s.sitters.push({ id: 80, key: 'duel', name: 'Bram', road: 'village', since: s.n, seen: true, wants, till: s.n + 200, ready: false, ...more });
/** Habits as a deed sees them. */
const habit = (life: Life) => Object.create(game.look(life, 'bazaar'), { habit: { value: 7 } }) as Ctx;

test('what a hand has got is left alone by habits for a while, and for as long as whoever sits there waits for it', () => {
  const got = (wants: Want[]) => does(table(['egg'], (s) => { stands('wool', 'food')(s); sits(wants)(s); }), 'swap', { give: 'egg', who: 'g90' });
  const wants = (life: Life, later: number) => {
    const next = structuredClone(life);
    const s = at(next);
    s.table[0]!.since -= later;
    stands('fish', 'soft', 91)(s);
    return next;
  };
  const args = { give: 'wool', who: '@any' };
  for (const [sitter, later, may] of [[['loud'], 0, false], [['loud'], 20, true], [['warm', 'loud'], 20, false]] as const) {
    const life = wants(got([...sitter]), later);
    expect(bazaar.deeds.swap!.can(at(life), args, habit(life)), `${sitter} ${later}`).toBe(may);
    // A hand does as it likes.
    expect(bazaar.deeds.swap!.can(at(life), args, game.look(life, 'bazaar'))).toBe(true);
  }
  const life = wants(got(['warm', 'loud']), 20);
  expect(bazaar.deeds.swap!.because!(at(life), args, habit(life))).toBe('that had been kept for Bram');
  // It is kept for them, and not from them.
  const whole = wants(got(['warm']), 20);
  expect(bazaar.deeds.hand!.can(at(whole), { who: '@any' }, habit(whole))).toBe(true);
});

test('no habit gives away what somebody there needs, nor while somebody is about what the line in pencil does', () => {
  const may = (change: (s: Bazaar) => void, looked = true) => {
    const life = table(['egg'], (s) => { stands('boot', 'food')(s); change(s); });
    const seen = structuredClone(looked ? looks(life, 4) : pass(life, 4));
    if (!looked) at(seen).away.at = at(seen).last! - 2 * 3600;
    // It has lain there for longer than what a hand has just got.
    at(seen).table[0] = { kind: 'egg', since: at(seen).n - 60 };
    const args = { give: 'egg', who: '@any' };
    const ctx = habit(seen);
    // What a hand does it has thought about.
    expect(bazaar.deeds.swap!.can(at(seen), args, game.look(seen, 'bazaar'))).toBe(true);
    return bazaar.deeds.swap!.can(at(seen), args, ctx) || bazaar.deeds.swap!.because!(at(seen), args, ctx);
  };
  const aim = (line: string, more: Partial<Signs> = {}) => (s: Bazaar) => { s.signs = { ...newSigns(), aim: line, ...more }; };
  const parcel = (s: Bazaar) => { s.parcels = { ...noParcels(), now: { key: 'mood', from: 'Oda', also: '', well: 0, calm: false } }; s.table[0] = { kind: 'honey', since: 0 }; };
  expect(may(() => {})).toBe(true);
  expect(may(sits(['food', 'loud']))).toBe('that had been kept for Bram');
  for (const line of ['becomes-egg-cake-ring', 'is-food', 'for-food']) expect(may(aim(line)), line).toBe('that had been kept for what stands over the table');
  // Of a night whoever sits there has it kept for them, and the painter is asleep.
  expect(may(sits(['food', 'loud']), false)).toBe('that had been kept for Bram');
  expect(may(aim('is-food'), false)).toBe(true);
  // What has been seen already, and what does not help with it, is nobody's.
  expect(may(aim('becomes-egg-cake-ring', { got: 1 }))).toBe(true);
  expect(may(aim('is-loud'))).toBe(true);
  expect(may(parcel)).toBe(true);
});

test('a row of people that a hand has added to is not ended by a habit, for as long as it takes to go on with it', () => {
  const queue = (s: Bazaar) => { stands('boot', 'food', 90)(s); stands('boot', 'soft', 91)(s); };
  const life = does(pencil(['egg', 'wool'], { aim: 'for-food', hard: 3 }, queue), 'swap', { give: 'egg', who: 'g90' });
  const args = { give: 'wool', who: '@any' };
  expect(sign(life).got).toBe(1);
  expect(bazaar.deeds.swap!.can(at(life), args, habit(life))).toBe(false);
  expect(bazaar.deeds.swap!.because!(at(life), args, habit(life))).toBe('that would have ended a row of people that you had added to');
  const later = structuredClone(life);
  sign(later).hand! -= 45;
  expect(bazaar.deeds.swap!.can(at(later), args, habit(later))).toBe(true);
});

test('habits leave whoever brings what would disturb something left there to the hand, as long as it has peace', () => {
  const may = (kinds: Kind[], looked = true) => {
    const life = table(kinds, (s) => { stands('bell', 'food')(s); s.parcels = { ...noParcels(), now: { key: 'uncle', from: 'Oda', also: '', well: 0, calm: false } }; });
    const seen = looked ? looks(life, 4) : pass(life, 4);
    return bazaar.deeds.swap!.can(at(seen), { give: 'egg', who: '@has-bell' }, habit(seen));
  };
  expect([may(['egg']), may(['egg', 'drum']), may(['egg'], false)]).toEqual([false, true, true]);
});

describe('somebody who deals with nobody but a hand', () => {
  const asks = (life: Life) => at(life).guests.find((g) => g.yours);
  const all = (hold: boolean, beats: number, looked = true) => {
    let life = table(['egg', 'wool', 'ring', 'jar'], (s) => { if (hold) s.past.hold = 0; s.known = ['egg', 'wool']; });
    const seen = new Set<string>();
    for (let i = 0; i < beats; i++) {
      life = looked ? looks(life, 4) : game.step(life, { do: 'pass', to: life.now + 4, here: true, at: '' });
      const g = asks(life);
      if (g) seen.add(isWay(g.yours) ? g.yours : 'back');
    }
    return [...seen].sort();
  };
  test('comes to a table that habits see to, in each of three ways, and to no other before it is finished', () => {
    expect(all(true, 200)).toEqual(['back', 'cloth', 'either']);
    expect(all(false, 60)).toEqual([]);
    expect(all(true, 60, false)).toEqual([]);
  });
  const brings = (more: object) => table(['egg', 'wool'], (s) => { s.guests.push({ id: 90, name: 'Oda', road: 'village', has: 'ring', more: '', want: 'food', till: s.n + 90, because: '', ...more }); });
  test('parts with the one of two things that a hand asks for, and habits get neither', () => {
    const life = brings({ yours: 'either', other: 'drum' });
    expect(bazaar.deeds.swap!.can(at(life), { give: 'egg', who: '@any' }, habit(life))).toBe(false);
    expect(lies(does(life, 'swap', { give: 'egg', who: 'g90' }))).toEqual(['ring', 'wool']);
    const other = does(life, 'swap', { give: 'egg', who: 'g90 drum' });
    expect(lies(other)).toEqual(['drum', 'wool']);
    expect(other.lately.find((t) => t.kind === 'either-one')!.d).toMatchObject({ what: 'a drum', other: 'a ring' });
    // They come back with what comes of it, like anybody.
    expect(at(other).due).toMatchObject([{ id: 90, because: 'egg', hand: true }]);
  });
  test('says what is under a cloth once it has been given away, and before that only what can be told from here', () => {
    const life = brings({ yours: 'cloth' });
    expect(bazaarView.describe(life)).toContain('something under a cloth');
    expect(bazaarView.describe(life)).not.toContain('a ring');
    const after = does(life, 'swap', { give: 'egg', who: 'g90' });
    expect(lies(after)).toEqual(['ring', 'wool']);
    expect(after.lately.find((t) => t.kind === 'cloth-off')!.d.what).toBe('a ring');
    // Two of the things that it is are told, or the only one.
    expect(clue({ id: 1, has: 'ring' })).toContain(clue({ id: 1, has: 'coin' }));
    expect(clue({ id: 1, has: 'ring' })).not.toBe(clue({ id: 1, has: 'coin' }));
    for (const has of KINDS) expect(clue({ id: 1, has })).not.toBe('');
  });
  test('is promised to bring what somebody waits for only where something would do for that', () => {
    const waits = (wants: Want[]) => wanting(at(table(['egg', 'wool'], sits(wants))));
    expect(waits(['food', 'loud'])).toMatchObject({ sitter: { name: 'Bram' } });
    expect(waits(['food', 'loud'])!.lack).toContain('bell');
    // All of it lies there, and it is only not theirs yet, or it is mud.
    expect(waits(['food', 'soft'])).toBeUndefined();
    expect(waits(['mud'])).toBeUndefined();
  });
  test('goes by what is painted over the table, and parts with both things for what is so only because it says so', () => {
    const reads = (letter: string, want: Want, kinds: Kind[]) => table(kinds, (s) => {
      s.signs.up = [letter];
      s.guests.push({ id: 90, name: 'Oda', road: 'village', has: 'ring', more: '', other: 'drum', want, letter, yours: 'letter', till: s.n + 90, because: '' });
    });
    // Everything here is warm: wool is, and a bell is only said to be.
    const warm = reads('is-warm', 'loud', ['bell', 'wool']);
    expect(bazaarView.describe(warm)).toContain('something loud, and warm');
    expect(bazaar.deeds.swap!.can(at(warm), { give: 'wool', who: 'g90' }, game.look(warm, 'bazaar') as Ctx)).toBe(false);
    const said = does(warm, 'swap', { give: 'bell', who: 'g90' });
    expect(lies(said).sort()).toEqual(['drum', 'ring', 'wool']);
    expect(said.lately.find((t) => t.kind === 'letter-said')!.d).toMatchObject({ gave: GOODS.bell.say, what: 'a ring', other: 'a drum' });
    const soft = reads('is-warm', 'soft', ['bell', 'wool']);
    const truth = does(soft, 'swap', { give: 'wool', who: 'g90 drum' });
    expect(lies(truth).sort()).toEqual(['bell', 'drum']);
    expect(truth.lately.find((t) => t.kind === 'letter-true')!.d).toMatchObject({ gave: GOODS.wool.say, what: 'a drum', other: 'a ring' });
    // An egg is a ring: whoever wants a ring takes the egg for one.
    const egg = reads('becomes-egg-cake-ring', 'ring', ['egg', 'wool']);
    expect(lies(does(egg, 'swap', { give: 'egg', who: 'g90' })).sort()).toEqual(['drum', 'ring', 'wool']);
    // No habit takes anybody at their word.
    expect(bazaar.deeds.swap!.can(at(warm), { give: 'bell', who: '@any' }, habit(warm))).toBe(false);
  });
  test('comes to read what stands there only where something does that can be read like that', () => {
    const come = (up: string[]) => {
      let life = table(['egg', 'wool', 'ring', 'bell'], (s) => { s.past.hold = 0; s.signs.up = up; });
      const seen = new Set<string>();
      for (let i = 0; i < 260; i++) {
        life = looks(life, 4);
        const g = asks(life);
        if (!g) continue;
        seen.add(String(g.yours));
        // There is something on the table that is so only by the letter, as they come.
        if (g.yours === 'letter' && !seen.has(`${g.id}`)) {
          seen.add(`${g.id}`);
          expect(at(life).table.some((x) => x && accepts(at(life), g, x.kind) && isSaid(g, x.kind))).toBe(true);
        }
      }
      return seen.has('letter');
    };
    expect([come(['is-warm']), come([]), come(['for-warm'])]).toEqual([true, false, false]);
  });
  test('comes to a table from before there was any of them', () => {
    const whole = createGame(pastimes, twists, rooms);
    let { life } = read(readFileSync(new URL('./saves/v11-pastimes-3-and-6.json', import.meta.url), 'utf8'), whole.pastimes);
    const seen = new Set<string>();
    for (let i = 0; i < 150; i++) {
      life = whole.step(life, { do: 'pass', to: life.now + 4, here: true, at: 'bazaar' });
      const g = asks(life);
      if (g) seen.add(isWay(g.yours) ? g.yours : 'back');
    }
    expect(seen.size).toBeGreaterThan(1);
  });
});

test('what a hand has called out holds until all of them have heard it, and then it is said that a habit has the voice', () => {
  const life = does(looks(known(table(['egg', 'wool'], (s) => { s.past.voice = 0; })), 4), 'cry', { how: 'bring', what: 'warm' });
  const args = { how: 'bring', what: 'old' };
  life.firsts = { ...life.firsts, 'signal:bazaar.hoarse': 0 };
  const can = (l: Life) => bazaar.deeds.cry!.can(at(l), args, habit(l));
  expect(can(life)).toBe(false);
  expect(bazaar.deeds.cry!.because!(at(life), args, habit(life))).toBe('you were calling out something yourself');
  let now = game.step(life, { do: 'write', habit: { name: 'c', when: { p: 'bazaar', key: 'hoarse' }, ifs: [], dos: [{ p: 'bazaar', key: 'cry', args }] } });
  for (let i = 0; i < 200 && at(now).cry === 'warm'; i++) now = looks(now, 4);
  expect(at(now)).toMatchObject({ cry: 'old', cries: 6 });
  expect(at(now).by).toBeGreaterThan(0);
  expect(now.lately.some((t) => t.kind === 'cried-over' && !t.quiet)).toBe(true);
});

test('a second thing that there is no room for is known before the swap', () => {
  const [full, room] = [table(['egg', 'wool', 'cat', 'jar', 'ring']), table(['egg', 'wool', 'cat', 'jar'])];
  const g = { id: 90, name: 'Oda', road: 'village', has: 'wool', more: 'bell', want: 'food', till: 99, because: '' } as const;
  expect([spills(at(full), g), spills(at(room), g), spills(at(full), { ...g, more: '' })]).toEqual(['bell', undefined, undefined]);
});

test('a table from before there were any stools goes on as it was', () => {
  const whole = createGame(pastimes, twists, rooms);
  const text = readFileSync(new URL('./saves/v11-pastimes-3-and-6.json', import.meta.url), 'utf8');
  const was = (JSON.parse(text) as { life: Life }).life.pastimes.bazaar!.s as Bazaar;
  let { life } = read(text, whole.pastimes);
  expect(at(life)).toMatchObject({ table: was.table, swaps: was.swaps, known: was.known, sale: null, nail: null, sales: { held: 0, heat: 0 } });
  for (let t = 0; t < 700; t += 4) life = whole.step(life, { do: 'pass', to: life.now + 4, here: true, at: 'bazaar' });
  expect(at(life).sale).not.toBeNull();
});

test('under a wheelbarrow everybody new brings two things, also whoever has been called', () => {
  for (const cries of [0, 40]) {
    let life = table(['egg', 'wool'], (s) => { Object.assign(s, { nail: { lot: 'barrow', till: 99_999 }, cries, cry: 'loud', how: 'bring', roads: ['village', 'hills'] }); s.past.voice = 0; });
    let n = 0;
    for (let i = 0; i < 60; i++) {
      life = structuredClone(game.step(life, { do: 'pass', to: life.now + 4, here: true }));
      for (const g of at(life).guests.filter((x) => x.because === '' && x.has !== '')) { n += 1; expect(g.more).not.toBe(''); }
      at(life).guests = [];
    }
    expect(n).toBeGreaterThan(10);
  }
});

test('what an errand lacks comes up the road by itself where somebody’s eyes hold up the habits, and nowhere else', () => {
  const came = (change: (s: Bazaar) => void, looked = true) => {
    let n = 0;
    for (const seed of [1, 2, 3]) {
      let life = table(['egg'], (s) => { s.sitters.push({ id: 80, key: 'siege', name: 'Bram', road: 'village', since: s.n, seen: true, wants: ['lock'], till: s.n + 9999, ready: false }); s.past.hold = 0; change(s); });
      life.seed = seed;
      for (let i = 0; i < 170; i++) {
        life = structuredClone(game.step(life, { do: 'pass', to: life.now + 4, here: true, ...(looked && { at: 'bazaar' }) }));
        n += at(life).guests.filter((g) => g.has === 'lock').length;
        at(life).guests = [];
      }
    }
    return n;
  };
  expect(came(() => {})).toBeGreaterThan(came(() => {}, false) + 10);
  expect(came((s) => { delete s.past.hold; })).toBe(came((s) => { delete s.past.hold; }, false));
});

/** A table with this written over it in pencil. */
const pencil = (kinds: Kind[], signs: Partial<Signs>, change: (s: Bazaar) => void = () => {}) => looks(table(kinds, (s) => { s.signs = { ...newSigns(), ...signs }; s.met = ['egg', 'wool', 'candle', 'needle', 'button', 'grain', 'bread', 'hen']; change(s); }), 4);
const sign = (life: Life) => at(life).signs;

test('whoever has begun to swap things can choose between three aims of three kinds, and nobody else is asked', () => {
  const comes = (swaps: number, looked: boolean) => {
    let life = table(['egg', 'wool'], (s) => { Object.assign(s, { swaps, seen: 40 }); s.met = ['egg', 'wool', 'candle', 'needle', 'button', 'grain', 'bread', 'hen']; });
    life = looked ? looks(life, 8) : pass(life, 8);
    return sign(life).offer;
  };
  expect(comes(2, true)).toEqual([]);
  expect(comes(9, false)).toEqual([]);
  expect(comes(9, true).map(sortOf)).toEqual(['becomes', 'is', 'leaves']);
  // What is so already is none.
  const has = (kinds: Kind[]) => { const life = table(kinds, (s) => { Object.assign(s, { swaps: 9, seen: 40, met: ['egg', 'grain', 'honey', 'cake'] }); }); return sign(looks(life, 8)).offer; };
  expect(has(['egg'])).toContain('is-food');
  expect(has(['egg', 'grain', 'honey'])).not.toContain('is-food');
  // One can be had, and another in its place.
  let life = pencil([], { offer: ['is-loud', 'leaves'] });
  life = does(life, 'aim', { line: 'is-loud' });
  expect(sign(life).aim).toBe('is-loud');
  expect(does(life, 'aim', { line: 'leaves' })).toBe(life);
  expect(sign(does(does(life, 'rub', { line: 'is-loud' }), 'aim', { line: 'leaves' })).aim).toBe('leaves');
});

test('what is written there in pencil is painted once it is so, and not before', () => {
  expect(sign(pencil(['egg', 'bread'], { aim: 'is-food' })).wet).toBe(false);
  expect(sign(pencil(['egg', 'bread', 'cake', 'boot'], { aim: 'is-food', hard: 1 })).wet).toBe(false);
  expect(sign(pencil(['egg', 'bread', 'cake', 'boot'], { aim: 'is-food' })).wet).toBe(true);
  expect(sign(pencil(['egg', 'bread', 'cake'], { aim: 'is-food' })).wet).toBe(true);
  // Three in a row are given that, and anything else in between is the end of the row.
  const queue = (s: Bazaar) => { for (const id of [90, 91, 92]) stands('boot', 'food', id)(s); };
  const three = (kinds: Kind[]) => { let life = pencil(kinds, { aim: 'for-soft' }, queue); for (const [i, give] of kinds.entries()) life = does(life, 'swap', { give, who: `g${90 + i}` }); return sign(life); };
  expect(three(['bread', 'milk', 'cake'])).toMatchObject({ got: 3, wet: true });
  expect(three(['bread', 'egg', 'cake'])).toMatchObject({ got: 1, wet: false });
  // Nobody may go without.
  const life = pencil(['egg'], { aim: 'leaves', got: 9 }, queue);
  expect(sign(does(life, 'swap', { give: 'egg', who: 'g90' })).wet).toBe(true);
  expect(sign(does(does(life, 'wave', { who: 'g90' }), 'swap', { give: 'egg', who: 'g91' }))).toMatchObject({ got: 1, wet: false });
});

test('each step from one thing to another is seen once, whoever takes it, and two of them at a time under a ladder', () => {
  const steps = (nail: Bazaar['nail']) => {
    let life = pencil(['egg'], { aim: 'becomes-egg-cake-ring' }, (s) => { stands('hen', 'food')(s); s.nail = nail; });
    life = does(life, 'swap', { give: 'egg', who: 'g90' });
    for (let i = 0; i < 12 && far(at(life)) === 0; i++) life = looks(life, 4);
    return [far(at(life)), sign(life).wet];
  };
  expect(steps(null)).toEqual([1, false]);
  expect(steps({ lot: 'ladder', till: 99_999 })).toEqual([2, true]);
});

test('habits help with it before somebody’s eyes, and with nobody there it is as if nothing had been written', () => {
  const start = known(pencil(['egg', 'egg', 'egg'], { aim: 'for-food' }, (s) => { for (const id of [90, 91]) stands('boot', 'food', id)(s); s.roads = ['village']; }));
  const life = game.step(start, { do: 'write', habit: act('egg') });
  expect(sign(looks(life, 24)).got).toBeGreaterThan(0);
  expect(sign(pass(life, 24)).got).toBe(0);
  // Nor is anything lost in a night: whoever goes then without anything has not been seen to.
  const alone = pencil(['egg'], { aim: 'leaves', got: 4 }, (s) => { stands('hen', 'sharp')(s); s.guests[0]!.till = s.n + 3; });
  expect(sign(pass(alone, 8 * 3600)).got).toBe(4);
  expect(sign(looks(alone, 40)).got).toBe(0);
});

test('to watch the paint dry takes ennui, and a fourth sign goes over one of three', () => {
  const wet = (up: string[], ennui: number) => ({ ...pencil(['egg'], { aim: 'is-loud', wet: true, up, held: up.length }, (s) => { s.seen = 90; }), ennui });
  const n = drying({ ...newSigns(), held: 0 });
  const poor = wet([], n - 1);
  expect(does(poor, 'dry', { over: 'free' })).toBe(poor);
  const dry = does(wet([], n), 'dry', { over: 'free' });
  expect([dry.ennui, sign(dry).up, sign(dry).aim]).toEqual([0, ['is-loud'], '']);
  const full = wet(['leaves', 'for-old', 'is-warm'], 99);
  expect(does(full, 'dry', { over: 'free' })).toBe(full);
  expect(sign(does(full, 'dry', { over: 'for-old' })).up).toEqual(['leaves', 'is-warm', 'is-loud']);
  // There is something new to be after some minutes later.
  let later = looks(dry, 40);
  expect(sign(later).offer).toEqual([]);
  for (let i = 0; i < 60; i++) later = looks(later, 4);
  expect(sign(later).offer.length).toBeGreaterThan(1);
});

test('what is painted over the table is so from then on', () => {
  const painted = (up: string[], kinds: Kind[], change: (s: Bazaar) => void = () => {}) => table(kinds, (s) => { s.signs = { ...newSigns(), up }; change(s); });
  const s = at(painted(['is-loud', 'becomes-egg-cake-ring'], ['egg'], (x) => { x.dud = 'egg'; }));
  expect([fits(s, 'egg', 'loud'), fits(s, 'egg', 'food'), fits(s, 'egg', 'soft')]).toEqual([true, false, false]);
  expect(turns(s, 'egg')).toEqual(['ring', 'loud']);
  // Whoever goes without anything leaves it here, if there is room, and is no less welcome to anybody for it.
  const goes = (up: string[], kinds: Kind[]) => lies(looks(painted(up, kinds, (x) => { stands('hen', 'sharp')(x); x.guests[0]!.till = x.n; }), 4));
  expect(goes(['leaves'], ['egg'])).toEqual(['egg', 'hen']);
  expect(goes([], ['egg'])).toEqual(['egg']);
  expect(goes(['leaves'], ['egg', 'egg', 'egg', 'egg', 'egg'])).toHaveLength(5);
  const olds = (up: string[]) => {
    let life = painted(up, ['egg', 'wool', 'button']);
    let n = 0;
    for (let i = 0; i < 200; i++) {
      life = structuredClone(looks(life, 4));
      n += at(life).guests.filter((g) => g.want === 'old').length;
      at(life).guests = [];
    }
    return n;
  };
  expect(olds(['for-old'])).toBeGreaterThan(olds([]) * 2);
});

test('no sentence over the table is longer than a phone has room for, and each thing in it is one that something comes of', () => {
  for (const kind of KINDS) if (GOODS[kind].then && GOODS[kind].then[0] !== kind) expect(sayLine(`becomes-${kind}-${GOODS[kind].then[0]}`)).toMatch(/^[A-Z][^.]{6,40}$/);
});

test('whoever is paid more than there is room for by somebody who has sat there loses none of it', () => {
  const life = table(['ring', 'coat', 'goose', 'cake', 'egg'], (s) => { sits(['egg'], { key: 'duel' })(s); });
  const paid = does(life, 'hand', { who: 's80' });
  expect(lies(paid)).toContain('boot');
  expect(at(paid).gifts).toEqual([{ kind: 'boot', who: 'Bram' }]);
});

test('room that is made for somebody who parts with two things is not taken by what somebody else holds out, whatever second it is', () => {
  const life = table(['ring', 'coat', 'goose', 'cake', 'egg'], (s) => {
    s.past.drop = 0;
    stands('hen', 'food')(s);
    s.guests[0]!.more = 'wool';
    s.gifts = [{ kind: 'boot', who: 'Bram' }];
  });
  const one: Kind[][] = [];
  const two: Kind[][] = [];
  // A beat has four seconds, and one goes by after each press while time stands still behind the page.
  for (const second of [0, 1, 2, 3]) {
    const then = second === 0 ? life : pass(life, second);
    const made = pass(does(then, 'swap', { give: 'egg', who: 'g90 for:ring' }), 1);
    one.push(lies(made).sort());
    expect(at(made).gifts, String(second)).toHaveLength(1);
    expect(at(made).due.map((d) => d.found)).toContain('ring');
    two.push(lies(does(pass(does(then, 'drop', { what: 'ring' }), 1), 'swap', { give: 'egg', who: 'g90' })));
  }
  expect(one).toEqual(Array(4).fill(['cake', 'coat', 'goose', 'hen', 'wool']));
  // Room that is made for nobody is for whatever is held out.
  expect(two.every((x) => x.includes('boot'))).toBe(true);
});

test('what is to go for that has to lie there, and is not what they are to have', () => {
  const life = table(['ring', 'egg', 'coat', 'goose', 'cake'], (s) => { s.past.drop = 0; stands('hen', 'food')(s); s.guests[0]!.more = 'wool'; });
  for (const gone of ['egg', 'bell']) expect(does(life, 'swap', { give: 'egg', who: `g90 for:${gone}` })).toBe(life);
});

test('a table from before anything was written over it goes on as it was', () => {
  const whole = createGame(pastimes, twists, rooms);
  const text = readFileSync(new URL('./saves/v11-pastimes-3-and-6.json', import.meta.url), 'utf8');
  const { life } = read(text, whole.pastimes);
  expect(at(life)).toMatchObject({ signs: newSigns(), gifts: [] });
  // Somebody who comes back to it finds something to be after within half a minute.
  let next = life;
  for (let t = 0; t < 28; t += 4) next = whole.step(next, { do: 'pass', to: next.now + 4, here: true, at: 'bazaar' });
  expect(sign(next).offer.length).toBeGreaterThan(1);
});

test('what comes of something that a hand gave is the hand’s for a while, also where a habit has taken it in', () => {
  let life = does(known(table(['hen', 'wool'], (s) => { stands('grain', 'alive')(s); s.roads = ['village']; })), 'swap', { give: 'hen', who: 'g90' });
  for (let i = 0; i < 12 && !at(life).guests.some((g) => g.because === 'hen'); i++) life = looks(life, 4);
  life = structuredClone(life);
  const back = at(life).guests.find((g) => g.because === 'hen')!;
  expect(back.has).toBe('egg');
  back.want = 'soft';
  at(life).table = [{ kind: 'wool', since: -99 }, null, null, null, null];
  life = game.step(life, { do: 'write', habit: act('wool') });
  for (let i = 0; i < 6 && !lies(life).includes('egg'); i++) life = looks(life, 4);
  expect(lies(life)).toContain('egg');
  life = structuredClone(life);
  stands('bell', 'food', 95)(at(life));
  expect(bazaar.deeds.swap!.can(at(life), { give: 'egg', who: '@any' }, habit(life))).toBe(false);
});

describe('where a habit gives away what a hand was after', () => {
  /** An egg that a hand has got so many beats ago. */
  const lost = (ago = 20, looked = true) => {
    const life = game.step(known(pencil(['egg', 'wool'], {}, (s) => { stands('bell', 'food')(s); s.roads = ['village']; s.table[0] = { kind: 'egg', since: s.n - ago, gift: true }; })), { do: 'write', habit: act('egg') });
    return looked ? looks(life, 4) : game.step(life, { do: 'pass', to: life.now + 4, here: true, at: '' });
  };
  test('that is said where they are looking, once for each thing that they are after', () => {
    const life = lost();
    expect(lies(life)).toEqual(['bell', 'wool']);
    expect(at(life).snatch).toMatchObject({ kind: 'egg', who: 'Oda', paid: ['bell'], why: 'hand', open: true });
    expect(isOpen(at(life))).toBe(true);
    expect(isOpen(at(looks(life, 64)))).toBe(false);
    expect(at(lost(50)).snatch).toBeNull();
    // The next of them is not said again so soon.
    const next = structuredClone(does(life, 'letgo', { what: 'egg' }));
    at(next).table[2] = { kind: 'egg', since: at(next).n - 20, gift: true };
    stands('boot', 'food', 91)(at(next));
    const later = looks(next, 12);
    expect(lies(later)).not.toContain('egg');
    expect(isOpen(at(later))).toBe(false);
  });
  test('what is said of it is so: whether it can be had back, and that there is more than one flower', () => {
    const say = (change: (s: Bazaar) => void) => { const life = structuredClone(lost()); change(at(life)); return sayTaken(at(life)).join(' '); };
    expect(say(() => {})).toBe('An egg is gone. A habit has given it to Oda, for a bell. You had only just got it. For half a minute they wait at the bend, to see whether that was all right.');
    expect(say((s) => { s.due = []; })).toContain('no having it back');
    expect(say((s) => { s.snatch!.kind = 'flowers'; })).toMatch(/^Flowers are gone\. A habit has given them to/);
    for (const { say: all } of Object.values(snatchTales)) for (const one of all) expect(one({ what: 'flowers', who: 'Oda', paid: 'flowers' })).not.toMatch(/flowers (is|has)|there is flowers/i);
  });
  test('and so is something that ends a row of people, each time, and with it back the row is there again', () => {
    const row = (got: number) => { const life = structuredClone(known(pencil(['bell', 'wool'], { aim: 'for-food' }, (s) => { stands('egg', 'loud')(s); s.roads = ['village']; }))); Object.assign(at(life).signs, { got, hard: 3 }); return looks(game.step(life, { do: 'write', habit: act('bell') }), 4); };
    const life = row(3);
    expect(at(life).snatch).toMatchObject({ kind: 'bell', why: 'row', got: 3 });
    expect(at(life).signs.got).toBe(0);
    expect(sayTaken(at(life)).join(' ')).toContain('If you have it back the painter will not have seen it.');
    const back = does(life, 'recall', { what: 'bell' });
    expect([lies(back).includes('bell'), at(back).signs.got]).toEqual([true, 3]);
    // Whoever has come meanwhile is counted with them, and a row that is long enough by that is painted.
    const more = structuredClone(life);
    at(more).signs.got = 4;
    expect(at(does(more, 'recall', { what: 'bell' })).signs).toMatchObject({ got: 7, wet: true });
    // Whoever has another sentence by then has no row of that one.
    const other = structuredClone(life);
    Object.assign(at(other).signs, { aim: 'for-loud', got: 1 });
    expect(at(does(other, 'recall', { what: 'bell' })).signs.got).toBe(1);
    expect(at(row(1)).snatch).toBeNull();
  });
  test('they wait at the bend for as long as it can be answered, and go on once it has been', () => {
    const back = (life: Life) => at(life).due.find((d) => d.id === 90)!.at - at(life).n;
    expect(back(lost())).toBe(10);
    expect(back(does(lost(), 'letgo', { what: 'egg' }))).toBeLessThanOrEqual(3);
  });
  test('it can be had back for as long as they are on the road, and what they gave for it goes with them', () => {
    const life = does(lost(), 'recall', { what: 'egg' });
    expect(lies(life)).toEqual(['egg', 'wool']);
    expect(at(life).table[0]!.mine).toBe(true);
    expect(at(life).due.some((d) => d.id === 90)).toBe(false);
    expect(life.lately.some((t) => t.kind === 'recalled')).toBe(true);
    // Whoever is back with a cake has no egg any more, and what is gone cannot be given back.
    const late = structuredClone(lost());
    at(late).due = [];
    expect(does(late, 'recall', { what: 'egg' })).toBe(late);
    const spent = structuredClone(lost());
    at(spent).table[0] = null;
    expect(does(spent, 'recall', { what: 'egg' })).toBe(spent);
  });
  test('or the next one is kept for them, and only that', () => {
    const life = structuredClone(does(lost(), 'keepnext', { what: 'egg' }));
    expect(isOpen(at(life))).toBe(false);
    stands('egg', 'warm', 92)(at(life));
    expect(at(does(life, 'letgo', { what: 'egg' })).spare).toBe('');
    const has = structuredClone(does(life, 'swap', { give: 'wool', who: 'g92' }));
    expect(at(has).table.find((t) => t?.kind === 'egg')!.mine).toBe(true);
    stands('egg', 'loud', 93)(at(has));
    expect(at(does(has, 'swap', { give: 'bell', who: 'g93' })).table.map((t) => !!t?.mine).filter(Boolean)).toHaveLength(1);
  });
});

test('a sentence that has become true is large, and is not said any more once somebody has watched it dry', () => {
  const life = pencil(['egg', 'bread', 'cake'], { aim: 'is-food' });
  const said = life.lately.find((t) => t.kind === 'sign-true')!;
  expect(said.w).toBeGreaterThanOrEqual(16);
  // One that comes true only minutes after another is no longer news of that kind.
  const again = (beats: number) => { const next = structuredClone(life); const s = at(next); s.voice.told['sign-true']![1] = s.n - beats; s.signs.wet = false; return looks(next, 4).lately.findLast((t) => t.kind === 'sign-true')!.w; };
  expect(again(100)).toBeLessThan(16);
  expect(again(500)).toBeGreaterThanOrEqual(16);
  const stays = bazaar.tales['sign-true']!.stays!;
  expect(stays(at(life))).toBe(true);
  expect(stays(at(does({ ...life, ennui: 99 }, 'dry', { over: 'free' })))).toBe(false);
});

describe('what a habit gives away of a hand’s while they look elsewhere', () => {
  const DOES = { ...act('cow'), name: 'Give a cow' };
  /** A cow and a ring that a hand has got, and somebody for each. `here` is whether they are on another page, or not there at all. */
  const gone = (here = true, more: (s: Bazaar) => void = () => {}) => {
    let life = known(pencil(['cow', 'ring', 'wool'], {}, (s) => { s.roads = ['village']; for (const t of s.table) if (t) Object.assign(t, { since: s.n - 99, gift: true }); }));
    if (!here) life.here = -9999;
    stands('drum', 'cow')(at(life));
    more(at(life));
    life = structuredClone(game.step(life, { do: 'write', habit: DOES }));
    return here ? game.step(life, { do: 'pass', to: life.now + 4, here: true, at: 'ember' }) : pass(life, 320);
  };
  const other = (life: Life, seconds: number) => { for (const to = life.now + seconds; life.now < to;) life = game.step(life, { do: 'pass', to: life.now + 4, here: true, at: 'ember' }); return life; };
  const panel = (life: Life) => sayTaken(at(life), 'Give a cow', goneAsWell(at(life))).join(' ');

  test('is told on whatever page they are, and waits for them at the bend with what was given for it', () => {
    const life = gone();
    expect(lies(life)).toEqual(['drum', 'ring', 'wool']);
    const tale = life.lately.findLast((t) => t.kind === 'gone-away')!;
    expect(tale.w).toBeGreaterThanOrEqual(12);
    expect(tale.h).toBe(life.habits[0]!.id);
    const help = (l: Life) => bazaar.tales['gone-away']!.help!(at(l), tale.d);
    expect(help(life)).toBe('');
    expect(bazaar.waits!(at(life), game.look(life, 'bazaar')).map((x) => x.say)).toContain('Somebody has a cow of yours');
    // Whoever has it comes back by themselves only once nobody can be expected to answer any more, and no habit has the drum before that.
    const later = other(life, 400);
    expect(canReturn(at(later))).toBe(true);
    expect(bazaar.deeds.swap!.can(at(((l) => { stands('egg', 'drum', 95)(at(l)); return l; })(structuredClone(later))), { give: 'drum', who: '@any' }, habit(later))).toBe(false);
    // And at the table they have as long as if it had only just happened.
    const back = looks(later, 4);
    expect(help(back)).toBeUndefined();
    const { so } = bazaar.tales['gone-away']!;
    expect([so!(at(later), tale.d), so!(at(back), tale.d)]).toEqual([true, false]);
    expect(panel(back)).toMatch(/^A cow is gone\. “Give a cow” has given it to Oda, for a drum, while you were not looking\./);
    const has = does(back, 'recall', { what: 'cow' });
    expect(lies(has)).toContain('cow');
    expect(lies(has)).not.toContain('drum');
    expect(at(has).lost).toEqual([]);
    expect(isOpen(at(looks(back, 60)))).toBe(false);
  });
  test('what has gone as well is said with it, and the best of it is what they can have back', () => {
    const life = structuredClone(gone(true, (s) => { stands('egg', 'wool', 91)(s); }));
    const both = game.step(life, { do: 'write', habit: { ...act('wool'), name: 'Give wool' } });
    const after = looks(other(both, 8), 4);
    expect(at(after).snatch!.kind).toBe('cow');
    expect(panel(after)).toContain('Gone as well: wool, to Oda.');
  });
  test('nobody gets what was given for it before they have said something about it, also once they are back', () => {
    const drum = (life: Life) => { const next = structuredClone(life); stands('egg', 'drum', 95)(at(next)); return game.step(next, { do: 'write', habit: { ...act('drum'), name: 'Give a drum' } }); };
    const back = looks(drum(gone()), 12);
    expect(lies(back)).toContain('drum');
    expect(canReturn(at(back))).toBe(true);
    expect(lies(looks(does(back, 'letgo', { what: 'cow' }), 12))).not.toContain('drum');
    // Whoever goes for the night in between holds up nothing by it, although the one who has the cow keeps what came of it for somebody to tell.
    const night = drum(gone());
    expect(at(night).known).not.toContain('cow');
    expect(lies(pass(night, 7200))).not.toContain('drum');
  });
  test('what can still be had back comes before what was better and cannot any more', () => {
    const late = structuredClone(other(gone(), 700));
    expect(canReturn(at(late))).toBe(false);
    Object.assign(at(late), { guests: [] });
    stands('egg', 'ring', 97)(at(late));
    const life = other(game.step(late, { do: 'write', habit: { ...act('ring'), name: 'Give a ring' } }), 8);
    expect(at(life).snatch).toMatchObject({ kind: 'ring', open: true });
    expect(canReturn(at(life))).toBe(true);
    expect(goneAsWell(at(life)).map((x) => x.kind)).toEqual(['cow']);
  });
  test('what was given for it is out of reach of everything on the table that eats, turns or takes a place', () => {
    for (const [paid, others] of [['flowers', ['cow', 'goose']], ['fish', ['cat', 'goat']], ['milk', ['cat', 'goat']], ['grain', ['hen', 'goat']], ['bread', ['goose', 'goat']], ['mud', ['goat', 'cow']]] as const) {
      const life = structuredClone(gone(true, (s) => { s.guests.find((g) => g.id === 90)!.has = paid; }));
      expect(at(life).snatch, paid).toMatchObject({ kind: 'cow', paid: [paid] });
      const s = at(life);
      const there = s.table.findIndex((t) => t?.kind === paid);
      s.table[there]!.since = s.n - 300;
      others.forEach((kind, i) => { s.table[(there + 1 + i) % 5] = { kind, since: s.n - 10 }; });
      life.habits = [];
      const held = other(life, 580);
      expect(at(held).table[there]?.kind, paid).toBe(paid);
      expect(canReturn(at(held)), paid).toBe(true);
    }
    // Where all places are taken the goat takes another one.
    const full = structuredClone(gone(true, (s) => { s.table = s.table.map((t) => t ?? { kind: 'boot', since: s.n }); }));
    for (let n = 0; n < 12; n++) { const life = structuredClone(full); at(life).goat = 1; at(life).past.orders = 0; life.now += n; const next = other({ ...life, habits: [] }, 8); expect(canReturn(at(next))).toBe(true); }
  });
  test('whoever waits is not forgotten on a crowded road', () => {
    const life = structuredClone(gone());
    const d = at(life).due.find((x) => x.id === 90)!;
    at(life).due = [d, ...Array.from({ length: 9 }, (_, i) => ({ ...d, id: 200 + i, name: `Oda ${i}`, at: at(life).n + 200 }))];
    stands('egg', 'wool', 91)(at(life));
    const after = other(game.step(life, { do: 'write', habit: act('wool') }), 8);
    // Somebody else has been.
    expect(at(after).due.map((x) => x.id)).not.toContain(200);
    expect(canReturn(at(after))).toBe(true);
  });
  test('of two alike that were given for it both have to be there', () => {
    const life = structuredClone(gone(true, (s) => { Object.assign(s.guests.find((g) => g.id === 90)!, { has: 'fish', more: 'fish' }); }));
    expect(at(life).snatch!.paid).toEqual(['fish', 'fish']);
    expect(canReturn(at(life))).toBe(true);
    at(life).table[at(life).table.findIndex((t) => t?.kind === 'fish')] = null;
    expect(canReturn(at(life))).toBe(false);
  });
  test('something large is said on another page also where there is no having it back, until they have looked', () => {
    const { so, help } = bazaar.tales['gone-away']!;
    const life = structuredClone(gone());
    const { d } = life.lately.findLast((x) => x.kind === 'gone-away')!;
    at(life).due = [];
    expect(canReturn(at(life))).toBe(false);
    expect([so!(at(life), d), help!(at(life), d)]).toEqual([true, '']);
    const seen = at(looks(life, 4));
    expect([so!(seen, d), help!(seen, d)]).toEqual([false, undefined]);
  });
  test('before their eyes something large is asked about however long it had lain there', () => {
    const goes = (kind: Kind) => {
      const life = known(pencil([kind, 'wool'], {}, (s) => { s.roads = ['village']; Object.assign(s.table[0]!, { since: s.n - 99, gift: true }); s.snatch = { kind: 'egg', who: 'Bram', id: 1, paid: [], why: 'hand', got: 0, at: s.n - 60, said: { hand: s.n - 60 }, open: false }; }));
      stands('drum', kind)(at(life));
      return looks(game.step(life, { do: 'write', habit: act(kind) }), 4);
    };
    expect(isOpen(at(goes('cow')))).toBe(true);
    expect(sayTaken(at(goes('cow'))).join(' ')).not.toContain('only just');
    expect(isOpen(at(goes('hen')))).toBe(false);
  });
  test('of a night it is only said, nobody waits, and the morning begins with it', () => {
    const life = gone(false);
    expect(at(life).lost.map((x) => x.kind)).toEqual(['cow']);
    expect(at(life).snatch!.till).toBeUndefined();
    const night = structuredClone({ ...life, habits: [] });
    // What comes of a cow is known, or whoever has it would keep that for somebody to tell.
    at(night).known.push('cow');
    const morning = looks(pass(night, 2400), 4);
    expect(panel(morning)).toContain('There is no having it back');
    const was = { ...life, now: 0 };
    expect(bazaarView.became!(was, life, 0)).toBe('“Give a cow” has given away a cow that was yours, to Oda, for a drum.');
    expect(bazaarView.became!(life, life, 0)).toBeUndefined();
    expect(bazaarView.kept!(life).map(({ kind, d }) => [kind, d.by])).toEqual([['gone-away', '“Give a cow”']]);
  });
  test('what no hand had got is nobody’s loss, but for a cow', () => {
    const all = (gift: boolean) => at(gone(true, (s) => { if (!gift) for (const t of s.table) if (t) delete t.gift; stands('egg', 'wool', 91)(s); })).lost.map((x) => x.kind);
    expect(all(false)).toEqual(['cow']);
    expect(KINDS.filter(isLarge).sort()).toEqual(['cow', 'goose', 'ring']);
  });
  test('there are words for it whatever it is', () => {
    for (const { say } of Object.values(lostTales)) for (const one of say) for (const d of [{ what: 'flowers', who: 'Oda' }, { what: 'a ring', who: 'Oda', paid: 'an egg', by: '“Give a ring”' }] as TaleData[]) expect(one(d)).not.toMatch(/flowers has|undefined|\bit.*flowers it\b/i);
  });
});

test('a table that one thing has taken over says so, and so does whoever could give nothing away for it', () => {
  const life = table(['ring', 'ring', 'wool', 'ring', 'ring'], stands('egg', 'alive'));
  expect(sayLying(at(life))).toBe('On the table: four rings and wool, and for all the rings no room for anything else.');
  expect(bazaar.deeds.swap!.because!(at(life), { give: 'hen', who: '@any' }, habit(life))).toBe('you did not have a hen on the table, and four of its five places were taken by rings');
  expect(sayLying(at(table(['ring', 'ring', 'wool'])))).toBe('On the table: two rings and wool.');
});

test('a table from before anybody wrote down what habits had given away has lost nothing', () => {
  const whole = createGame(pastimes, twists, rooms);
  const text = readFileSync(new URL('./saves/v21-pastimes-1-3-4-and-5.json', import.meta.url), 'utf8');
  expect((JSON.parse(text) as { life: Life }).life.pastimes.bazaar!.v).toBeLessThan(bazaar.v);
  const { life } = read(text, whole.pastimes);
  expect(at(life).lost).toEqual([]);
  expect(bazaarView.kept!(life)).toEqual([]);
  expect(bazaarView.became!(life, whole.step(life, { do: 'pass', to: life.now + 28_800 }), 0)).toBeUndefined();
});

test('a table from before habits were asked about what they take goes on as it was', () => {
  const whole = createGame(pastimes, twists, rooms);
  const text = readFileSync(new URL('./saves/v6-pastime-3.json', import.meta.url), 'utf8');
  const old = (JSON.parse(text) as { life: Life }).life.pastimes.bazaar!;
  expect(old.v).toBe(6);
  const { life } = read(text, whole.pastimes);
  expect(at(life)).toEqual({ ...(old.s as Bazaar), snatch: null, spare: '', lost: [], fame: null, parcels: noParcels(), away: { at: life.now, left: [] }, missed: noMissed(life.now) });
  expect(at(whole.step(life, { do: 'pass', to: life.now + 40, here: true, at: 'bazaar' })).signs.aim).toBe(at(life).signs.aim);
});

test('a table from before anything was left there for somebody goes on as it was', () => {
  const whole = createGame(pastimes, twists, rooms);
  const text = readFileSync(new URL('./saves/v7-pastime-3.json', import.meta.url), 'utf8');
  const old = (JSON.parse(text) as { life: Life }).life.pastimes.bazaar!;
  expect(old.v).toBe(7);
  const { life } = read(text, whole.pastimes);
  expect(at(life)).toEqual({ ...(old.s as Bazaar), lost: [], fame: null, parcels: noParcels(), away: { at: life.now, left: [] }, missed: noMissed(life.now) });
  expect(at(whole.step(life, { do: 'pass', to: life.now + 40, here: true, at: 'bazaar' })).table.filter((t) => t)).toHaveLength(5);
});

describe('whoever comes back to the table after some minutes', () => {
  const whole = createGame(pastimes, twists, rooms);
  const saved = (name: string) => read(readFileSync(new URL(`./saves/${name}.json`, import.meta.url), 'utf8'), whole.pastimes).life;
  const look = (life: Life, seconds: number, page: string) => { for (const to = life.now + seconds; life.now < to;) life = whole.step(life, { do: 'pass', to: life.now + 2, here: true, at: page }); return life; };

  test('finds others there than when they went, open or folded, and is told so', () => {
    for (const name of ['v6-pastime-3', 'v7-pastime-3']) {
      const before = look({ ...saved(name), habits: [] }, 40, 'bazaar');
      // Whoever has come for the player is another matter, and waits.
      const stood = at(before).guests.filter((g) => !g.yours).map((g) => g.id);
      expect(stood.length).toBeGreaterThan(0);
      const after = look(look(before, 420, 'ember'), 6, 'bazaar');
      expect(at(after).guests.filter((g) => stood.includes(g.id)), name).toEqual([]);
      expect(at(after).guests.length).toBeGreaterThan(0);
      expect(after.lately.filter((t) => t.kind === 'meanwhile' && t.at > before.now)).toHaveLength(1);
      // Whoever has only turned the page for a moment is told nothing.
      expect(look(look(before, 60, 'ember'), 6, 'bazaar').lately.filter((t) => t.kind === 'meanwhile' && t.at > before.now)).toEqual([]);
    }
  });
  test('finds something that was left there, once the road knows the table', () => {
    const left = (life: Life) => { const was = at(life); was.parcels.rest = 9999; return at(look(look(life, 200, 'ember'), 6, 'bazaar')).parcels.now; };
    expect(left(saved('v6-pastime-3'))).not.toBeNull();
    expect(left(saved('v7-pastime-3'))).toBeNull();
  });
});

describe('what was left here until it is fetched', () => {
  const kept = (key: string, kinds: Kind[], change: (s: Bazaar) => void = () => {}) => table(kinds, (s) => { s.parcels.now = { key, also: '', from: 'Sal', well: 0, calm: false }; change(s); });
  const looks = (life: Life, seconds: number) => { for (const to = life.now + seconds; life.now < to;) life = game.step(life, { do: 'pass', to: life.now + 4, here: true, at: 'bazaar' }); return life; };

  test('is fetched once it has had for a minute what it wants, and not before, and whoever fetches it leaves something', () => {
    expect(at(looks(kept('scarf', ['egg']), 120)).parcels).toMatchObject({ now: { well: 0 } });
    const life = looks(kept('scarf', ['wool']), 40);
    expect(at(life).parcels.now!.well).toBeGreaterThan(5);
    const after = at(looks(life, 40));
    expect(after.parcels).toMatchObject({ now: null, kept: { scarf: 1 } });
    expect(after.table.filter((t) => t?.gift)).not.toEqual([]);
  });
  test('does not see what lies under the table', () => {
    const uncle = (kinds: Kind[], under?: Kind) => at(looks(kept('uncle', kinds, (s) => { if (under) { s.past.home = 0; s.under = { kind: under, since: s.n }; } }), 80)).parcels.now;
    expect(uncle(['bell', 'egg'])).toMatchObject({ well: 0 });
    expect(uncle(['egg'], 'bell')).toBeNull();
  });
  test('keeps the one thing that it needs from a habit that spares what is needed', () => {
    // Nobody has been there for some time.
    const life = kept('scarf', ['wool'], (s) => { s.past['home-sits'] = 0; s.away.at = -7200; stands('egg', 'soft')(s); });
    const give = (l: Life, what: string) => { const next = pass({ ...l, habits: [fresh({ name: 'x', when: { p: 'bazaar', key: 'comes' }, ifs: [], dos: [{ p: 'bazaar', key: 'swap', args: { give: what, who: '@any' } }] }, 1, l.now)] }, 4); return at(next).deals.filter((d) => d.habit).flatMap((d) => d.gave); };
    expect(give(life, '@spare')).toEqual([]);
    expect(give(life, '@fit')).toContain('wool');
    const two = kept('scarf', ['wool', 'wool'], (s) => { s.past['home-sits'] = 0; stands('egg', 'soft')(s); });
    expect(give(two, '@spare')).toEqual(['wool']);
  });
  test('is another thing each time until there has been one of each, the last of them for the player, and then they want two things', () => {
    const run = (again: number, n: number) => {
      let life = table(['egg', 'wool'], (s) => { s.seen = 9999; s.past['cow-sits'] = 0; });
      life.finished = again > 0 ? { bazaar: again } : {};
      return Array.from({ length: n }, () => {
        life = structuredClone(life);
        Object.assign(at(life), { sitters: [], waits: '', nap: null });
        at(life).parcels.rest = 0;
        for (let k = 0; k < 10 && !at(life).parcels.now; k++) life = looks(life, 4);
        const { key, also } = at(life).parcels.now!;
        // It never wants something and none of the same.
        const needs = needsOf({ key, also }).map((x) => x.split('-')[1]);
        expect(new Set(needs).size).toBe(needs.length);
        life = structuredClone(life);
        at(life).parcels = { ...at(life).parcels, now: null, kept: { ...at(life).parcels.kept, [key]: (at(life).parcels.kept[key] ?? 0) + 1 } };
        return { key, also };
      });
    };
    const { first, later } = PARCEL_KEYS;
    const one = run(0, first.length + 4);
    expect(new Set(one.slice(0, first.length).map((x) => x.key))).toEqual(new Set(first));
    expect(one[first.length]!.key).toBe('yours');
    expect(one.map((x) => x.also !== '')).toEqual(one.map((_, i) => i > first.length));
    // Whoever has kept a table before gets to see what they have not seen, and that before the rest.
    const two = run(1, first.length + later.length + 1).map((x) => x.key);
    expect(new Set(two.slice(0, later.length))).toEqual(new Set(later));
    expect(two.at(-1)).toBe('yours');
  });
  test('goes by what a thing is where it cannot bear it, whatever a sign says, so that no sign keeps it there for ever', () => {
    const painted = (key: string, kinds: Kind[], line: string) => at(looks(kept(key, kinds, (s) => { s.signs.up = [line]; }), 80)).parcels.now;
    expect(painted('uncle', ['egg'], 'is-loud')).toBeNull();
    expect(painted('shadow', ['egg'], 'is-bright')).toBeNull();
  });
  test('brings nothing that takes the place of what somebody waits for, and the coat waits in its parcel until there is room', () => {
    const waits = (s: Bazaar) => { s.sitters.push({ id: 80, key: 'jar2', name: 'The one with wet shoes', road: 'sea', since: s.n, seen: true, wants: ['mud', 'jar'], till: 0, ready: false }); };
    const full = at(looks(kept('scarf', ['mud', 'wool', 'candle', 'egg', 'lock'], waits), 64));
    expect(full.table.map((t) => t?.kind)).toContain('mud');
    expect(full.gifts).toHaveLength(1);
    const coat = at(looks(kept('yours', ['wool', 'egg', 'candle', 'ring', 'lock']), 64));
    expect(coat).toMatchObject({ gifts: [{ kind: 'coat', who: 'The parcel' }], parcels: { kept: { yours: 1 } } });
  });
  test('tells a habit what is wrong with it', () => {
    const sees = (life: Life) => bazaar.senses.wrong!.read(at(life), game.look(life, 'bazaar'));
    expect(sees(kept('scarf', ['egg']))).toBe('with-warm');
    expect(sees(kept('uncle', ['bell']))).toBe('without-loud');
    expect(sees(kept('uncle', ['egg']))).toBe('nothing');
    expect(bazaar.senses.wrong!.show!('with-warm')).toBe('without something warm');
  });
});

test('a card can say from the first minutes on that somebody is to be given whatever they will take, and then few leave with what they came with', () => {
  const life = table(['egg', 'wool', 'bell'], (s) => { s.past['cow-sits'] = 0; });
  const give = bazaar.deeds.swap!.slots![0]!.options(at(life), true).map((x) => x.value);
  expect(give[0]).toBe('@fit');
  const night = (habits: Life['habits']) => pass({ ...life, habits }, 8 * 3600).story.counts['bazaar.left'] ?? 0;
  const none = night([]);
  expect(night([fresh({ name: 'x', when: { p: 'bazaar', key: 'comes' }, ifs: [], dos: [{ p: 'bazaar', key: 'swap', args: { give: '@fit', who: '@any' } }] }, 1, 0)]) * 4).toBeLessThan(none);
});

test('whoever sits is given what is in the hand, where that will do as well as something else', () => {
  const sits = (wants: Want[]) => (s: Bazaar) => { s.sitters.push({ id: 80, key: 'cow', name: 'Bram', road: 'village', since: -99, seen: true, wants, till: 0, ready: false }); };
  const hand = (kinds: Kind[], wants: Want[], who: string) => lies(game.step(table(kinds, sits(wants)), { do: 'deed', p: 'bazaar', key: 'hand', args: { who } })).filter((k) => k !== 'cow');
  expect(hand(['button', 'ring'], ['bright'], 's80')).toEqual(['ring']);
  expect(hand(['button', 'ring'], ['bright'], 's80 ring')).toEqual(['button']);
  expect(hand(['button', 'egg', 'ring'], ['food', 'bright'], 's80 ring')).toEqual(['button']);
  expect(handsOver(at(table(['button', 'egg'], sits(['food', 'loud']))), at(table([], sits(['food', 'loud']))).sitters[0]!, 'egg')).toBeUndefined();
});

test('all those are counted who went home with what they came with in a night, from its first minute on', () => {
  const whole = createGame(pastimes, twists, rooms);
  for (const name of ['v6-pastime-3', 'v7-pastime-3']) {
    const { life } = read(readFileSync(new URL(`./saves/${name}.json`, import.meta.url), 'utf8'), whole.pastimes);
    const left = whole.step(life, { do: 'leave' });
    const night = whole.step(left, { do: 'pass', to: left.now + 8 * 3600 });
    const count = (l: Life) => Object.values(at(l).missed.by).reduce((a, b) => a + b, 0);
    expect(count(night), name).toBe(night.story.counts['bazaar.left']);
    expect(count(night)).toBeGreaterThan(8);
    // An hour or less is not the last time.
    const back = whole.step(night, { do: 'pass', to: night.now + 8, here: true, at: 'bazaar' });
    expect(count(whole.step(back, { do: 'pass', to: back.now + 3000 }))).toBe(count(night));
  }
});

test('what goes on at the table with nobody there is said of the habits that were there then, and never which card would help them', () => {
  const life = table(['egg', 'wool', 'bell'], (s) => { s.past['cow-sits'] = 0; });
  const fit = fresh({ name: 'x', when: { p: 'bazaar', key: 'comes' }, ifs: [], dos: [{ p: 'bazaar', key: 'swap', args: { give: '@old', who: '@any' } }] }, 1, 0);
  const back = (l: Life) => game.step(pass(l, 8 * 3600), { do: 'return' });
  const none = back({ ...life, habits: [] });
  expect(at(none).missed).toMatchObject({ on: true, tended: false });
  expect(sayAlone(none)).toMatch(/nobody gives them anything.*The last time that was some /);
  const some = back({ ...life, habits: [fit] });
  expect(at(some).missed.tended).toBe(true);
  expect(sayAlone(some)).toMatch(/not to all of them.*went home with what they had come with.*had wanted/);
  expect(sayAlone(some)).not.toMatch(/habit that/);
  // A few minutes away are no night, and take nothing from what is known of the last one.
  const { by } = at(some).missed;
  const minute = pass(game.step(some, { do: 'pass', to: some.now + 8, here: true, at: 'bazaar' }), 300);
  expect(at(minute).missed).toMatchObject({ on: false });
  expect(at(minute).missed.by).toEqual(by);
});

test('whoever it was about and stands there no more has been served already, and it is said by whom, or has got nothing here', () => {
  const life = table(['grain'], stands('wool', 'food'));
  const why = (now: Life) => bazaar.deeds.swap!.because!(at(now), { give: 'grain', who: '@it' }, Object.create(game.look(now, 'bazaar'), { habit: { value: 7 }, subject: { value: 'g90' } }) as Ctx);
  const served = does(life, 'swap', { give: 'grain', who: 'g90' });
  expect(at(served).guests.some((g) => g.id === 90)).toBe(false);
  // Somebody else stands there by now, or it would be that nobody does.
  const other = (from: Life, change: (s: Bazaar) => void = () => {}) => { const now = structuredClone(from); at(now).guests = [{ ...at(life).guests.find((g) => g.id === 90)!, id: 91 }]; change(at(now)); return now; };
  expect(why(other(served))).toBe('you had served them already');
  expect(why(other(served, (s) => { s.deals.at(-1)!.habit = true; }))).toBe('one of your habits had served them already');
  expect(why(other(life))).toBe('they had gone, and nobody here had given them anything');
});

/** Somebody is there for so long, at the table or on another page, a beat at a time. */
const watches = (life: Life, seconds: number, page = 'bazaar') => { for (const to = life.now + seconds; life.now < to;) life = game.step(life, { do: 'pass', to: life.now + 4, here: true, at: page }); return life; };
test('whoever has come for the player waits until they have been there, and is in nobody’s way meanwhile', () => {
  const change = (s: Bazaar) => { s.past.hold = 0; s.guests.push({ id: 90, name: 'Tobit', road: 'village', has: 'ring', more: '', want: 'food', till: s.n + 5, because: '', yours: 'cloth' }); };
  const start = watches(table(['egg', 'wool', 'jar'], change), 4);
  const waits = (life: Life) => at(life).guests.find((g) => g.yours);
  for (const life of [watches(start, 200, ''), game.step(start, { do: 'pass', to: start.now + 8 * 3600 })]) {
    expect(waits(life)).toMatchObject({ name: 'Tobit', has: 'ring' });
    const back = watches(life, 8);
    // There are still three of them at most, and there is something that Tobit would take.
    expect(at(back).guests.length).toBeLessThanOrEqual(3);
    expect(at(back).table.some((t) => t && fits(at(back), t.kind, waits(back)!.want))).toBe(true);
    // From then on they have a minute, like anybody.
    expect(waits(watches(back, 70))?.name).not.toBe('Tobit');
  }
});

test('where not all can be kept with nobody at the table, what somebody sits there for is given up last', () => {
  const life = table(['egg', 'bread', 'honey', 'drum', 'bell'], (s) => {
    stands('boot', 'loud')(s);
    // Three things to eat are for the line in pencil, and the two that make a noise for somebody who sits there.
    sits(['drum', 'bell'])(s);
    s.signs = { ...newSigns(), aim: 'is-food', hard: 1 };
  });
  const seen = structuredClone(pass(life, 4));
  for (const give of ['drum', 'bell']) expect(bazaar.deeds.swap!.can(at(seen), { give, who: '@any' }, habit(seen)), give).toBe(false);
});

test('whoever makes way for somebody who has waited has nothing of a hand, and is among those who have not waited', () => {
  const life = table(['egg', 'wool'], (s) => {
    s.past.hold = 0;
    s.away.at = -300;
    for (const [id, name, more] of [[91, 'Una', { hand: true }], [92, 'Brock', {}], [93, 'Wen', {}], [90, 'Tobit', { yours: 'cloth' }]] as const) s.guests.push({ id, name, road: 'village', has: 'ring', more: '', want: 'food', till: s.n + 90, because: '', ...more });
  });
  const back = looks(life, 4);
  expect(at(back).guests.map((g) => g.name)).toEqual(['Una', 'Wen', 'Tobit']);
  expect(back.lately.find((t) => t.kind === 'meanwhile')!.d).toMatchObject({ who: 'Brock' });
});

test('whoever means to show what has come of something comes when somebody is there to see it', () => {
  const life = table(['egg'], (s) => { s.due = [{ id: 90, name: 'Tobit', road: 'village', because: 'egg', owes: '', found: '', pressed: false, at: s.n + 2, sought: 'sweet' }]; });
  const away = watches(watches(life, 4), 60, '');
  expect(at(away).due.some((d) => d.sought)).toBe(true);
  const back = watches(away, 4);
  expect(at(back).due.some((d) => d.sought)).toBe(false);
  expect(back.lately.some((t) => t.kind === 'sought-yes')).toBe(true);
});

test('of a night nobody is given what somebody sits there for, and the others are served all the same', () => {
  const whole = createGame(pastimes, twists, rooms);
  const { life } = read(readFileSync(new URL('./saves/v25-one-habit-at-3.json', import.meta.url), 'utf8'), whole.pastimes);
  const sitter = at(life).sitters[0]!;
  const after = whole.step(life, { do: 'pass', to: life.now + 8 * 3600 });
  const [then, now] = [at(life), at(after)];
  expect(now.sitters.find((x) => x.id === sitter.id)!.lost?.n ?? 0).toBe(sitter.lost?.n ?? 0);
  expect(now.deals.at(-1)!.no - then.deals.at(-1)!.no).toBeGreaterThan(400);
});

test('whoever is given all they came for by a hand says so at once, each time, and what there is for it', () => {
  const life = table(['knife', 'needle', 'flowers'], (s) => { sits(['sharp', 'sharp', 'flowers'])(s); s.told['gets-duel'] = 5; });
  const told = does(life, 'hand', { who: 's80' }).lately.find((t) => t.kind === 'gets-duel')!;
  expect(told.w).toBeGreaterThan(8);
  expect(told.quiet).toBeUndefined();
  expect(bazaar.tales['gets-duel']!.say[told.way ?? 0]!(told.d)).toContain('You have two left boots now.');
});

test('nobody is said to have paid with what has fallen off the end of the table', () => {
  const pays = (kinds: Kind[]) => does(table(kinds, (s) => {
    s.signs.up = ['is-warm'];
    s.guests.push({ id: 90, name: 'Oda', road: 'village', has: 'lock', more: '', other: 'thread', want: 'loud', letter: 'is-warm', yours: 'letter', till: s.n + 90, because: '' });
  }), 'swap', { give: 'bell', who: 'g90' }).lately.map((t) => t.kind);
  expect(pays(['bell', 'egg'])).toContain('letter-said');
  const full = pays(['bell', 'egg', 'egg', 'egg', 'egg']);
  expect(full).toContain('letter-fell');
  expect(full).not.toContain('letter-said');
  expect(full).not.toContain('dropped');
});

test('where it says that a button is a left boot it is as good as one', () => {
  const s = at(table(['button'], (x) => { x.signs = { ...newSigns(), up: ['becomes-button-thread-boot'] }; }));
  expect((['warm', 'holds', 'boot', 'loud', 'thread'] as const).map((w) => fits(s, 'button', w))).toEqual([true, true, true, false, false]);
  expect(fits(s, 'boot', 'button')).toBe(false);
});

test('whoever makes room first says what is to go for it', () => {
  const life = table(['egg', 'wool', 'wool', 'jar', 'bell'], (s) => { s.guests.push({ id: 90, name: 'Oda', road: 'village', has: 'ring', more: 'drum', want: 'food', till: s.n + 90, because: '' }); });
  // Nobody had thought of the road before that.
  expect(at(life).past.drop).toBeUndefined();
  const room = does(life, 'drop', { what: 'jar' });
  expect(lies(does(room, 'swap', { give: 'egg', who: 'g90' })).sort()).toEqual(['bell', 'drum', 'ring', 'wool', 'wool']);
});
