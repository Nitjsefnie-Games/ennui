import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { createGame } from '../src/core/game.ts';
import { read } from '../src/core/save.ts';
import type { Args, Ctx, Life } from '../src/core/types.ts';
import { busyElsewhere, putByElsewhere, savesForTwo } from '../src/pastimes/gifts.ts';
import { hamlet, tellable, type Hamlet } from '../src/pastimes/hamlet/rules.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { arranged, clanOf, nightArg, skirmish, type Skirmish } from '../src/pastimes/skirmish/rules.ts';
import { arrives, AUNT, beside, COURSES, evening, foes, invited, laid, own, pleased, quarrels, seating, sits, thought, trouble, whole, type Guest, type Supper } from '../src/pastimes/skirmish/supper.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';

/** They are all asked in for once, and one of them is asked to put the candle out. */

const game = createGame(pastimes, twists, rooms);
const of = (life: Life) => life.pastimes.skirmish!.s as Skirmish;
/** From before anybody had thought of it. */
function saved(ennui = 100): Life {
  const life = structuredClone(read(readFileSync(new URL('./saves/v7-finished.json', import.meta.url), 'utf8'), game.pastimes).life);
  Object.assign(of(life), { phase: 'quiet', look: false, offer: null, relit: false, rush: [], until: life.now + 20 });
  return Object.assign(life, { ennui });
}
const does = (life: Life, key: string, args: Args = { what: 'all' }) => game.step(life, { do: 'deed', p: 'skirmish', key, args });
const watch = (life: Life, seconds: number, at = 'skirmish') => {
  for (let i = 0; i < seconds; i++) life = game.step(life, { do: 'pass', to: life.now + 1, here: true, at });
  return life;
};
const asked = (ennui?: number): Life => { const life = saved(ennui); Object.assign(of(life).supper, { open: life.now, hints: 2 }); return life; };
/** Everybody sits, each on the chair that is best just then, and the evening goes on until it is late. */
function late(life: Life): Life {
  life = does(life, 'lay');
  while (seating(of(life))) {
    const { chairs, guests, no } = of(life).supper;
    const bad = (at: number) => beside(chairs, at).filter((g) => trouble(guests, no, g) !== '').length;
    const at = chairs.flatMap((g, i) => (g === -1 ? [i] : [])).sort((a, b) => bad(a) - bad(b))[0]!;
    expect(arrives(of(life).supper).length).toBeGreaterThan(40);
    life = does(life, 'seat', { chair: `h${at}` });
    expect(sits(of(life).supper)).not.toBe('');
  }
  for (let i = 0; i < COURSES; i++) {
    expect(evening(of(life).supper)).not.toBe('');
    life = does(life, 'serve', {});
  }
  return life;
}

test('in a save from before it somebody has looked at the table twice by the time it is thought of', () => {
  expect(of(saved()).supper).toMatchObject({ friend: '', open: 0, hints: 0 });
  const only = createGame([skirmish as never]);
  let life: Life = { ...only.begin(1), pastimes: { skirmish: { ...saved().pastimes.skirmish!, next: 1 } }, deal: ['skirmish'] };
  of(life).until = 20;
  let most = 0;
  for (let i = 0; i < 1500 && !thought(of(life)); i++) {
    life = only.step(life, { do: 'pass', to: life.now + 1, here: true, at: 'skirmish' });
    most = Math.max(most, of(life).supper.hints);
  }
  expect(most).toBe(2);
  expect(thought(of(life))).toBe(true);
});

test('it takes more ennui the more there are to ask, no habit spends what is put by, and nobody else asks for as much before that is put by', () => {
  const life = asked();
  const few = structuredClone(life);
  of(few).clans = of(few).clans.slice(0, 1);
  of(few).people = of(few).people.slice(0, 1);
  expect(whole(of(few))).toBeLessThan(whole(of(life)));
  expect(whole(of(life))).toBeLessThanOrEqual(60);
  expect(busyElsewhere(game.look(life, 'ember'), 'ending')).toBe(true);
  // Whoever saves for one such thing can be asked for another, or there would be nothing to choose, and with two they are left in peace.
  const saves = structuredClone(does(life, 'invite'));
  expect(busyElsewhere(game.look(saves, 'ember'), 'ending')).toBe(false);
  expect(savesForTwo(game.look(saves, 'ember'), 'kept')).toBe(false);
  Object.assign((saves.pastimes.hamlet!.s as Hamlet).bucket, { open: 1, whose: '', put: true });
  expect(savesForTwo(game.look(saves, 'ember'), 'kept')).toBe(true);
  const put = does(life, 'invite');
  expect(putByElsewhere(game.look(put, 'ember'), 'kept')).toBe(whole(of(life)));
  expect(putByElsewhere(game.look(does(put, 'uninvite'), 'ember'), 'kept')).toBe(0);
  const poor = asked(whole(of(life)) - 1);
  expect(does(poor, 'lay')).toBe(poor);
  expect(does(life, 'lay').ennui).toBe(100 - whole(of(life)));
});

test('what each of them brings along is what happened on the last visit', () => {
  const s = of(asked());
  const guests = invited(s);
  expect(guests.some((g) => g.banner !== '')).toBe(true);
  for (const g of guests) {
    if (g.banner === '') { expect(s.people.some((p) => p.name === g.name)).toBe(true); continue; }
    expect(g.got).toBe(clanOf(s, g.banner)!.past!.result.held ? 'home' : 'in');
    if (g.key !== '' && g.key !== 'count') expect(guests[g.with]!.banner).toBe('');
  }
});

test('two who should not have been put beside each other have a bad evening, unless one of them sits beside the aunt', () => {
  const guest = (banner: Guest['banner'], got: Guest['got'], more: Partial<Guest> = {}): Guest => ({ name: '', trait: '', banner, key: '', with: -1, got, ...more });
  const x = (chairs: number[]): Supper => ({ guests: [guest('onion', 'in'), guest('boot', 'home', { key: 'shoe', with: 2 }), guest('', '', { name: 'Bram', trait: 'sings' })], chairs }) as unknown as Supper;
  const you = AUNT + 1;
  // Whoever got in and whoever did not, and a shoe.
  expect(quarrels(x([you, 0, 1, 2, -1])).map((q) => q.why)).toEqual(['boast', 'feud']);
  expect(pleased(x([you, 0, 1, 2, -1]))).toEqual([]);
  expect(quarrels(x([you, 0, 2, -1, 1]))).toEqual([]);
  expect(pleased(x([you, 0, 2, -1, 1]))).toEqual(['onion', 'boot']);
  // She feeds both her neighbours.
  expect(quarrels(x([you, 0, 1, AUNT, 2])).map((q) => q.why)).toEqual([]);
});

test('whoever sits, sits, and nobody comes for the candle or is called to it while they do', () => {
  let life = does(asked(), 'lay');
  const { raids } = of(life);
  life = does(life, 'seat', { chair: 'h1' });
  expect(of(life).supper.chairs[1]).toBe(0);
  expect(does(life, 'seat', { chair: 'h1' })).toBe(life);
  expect(of(watch(life, 200)).raids).toBe(raids);
  expect(does(life, 'call', {})).toBe(life);
  // With nobody there it goes on without them, and they are found as they were left.
  const back = game.step(life, { do: 'pass', to: life.now + 40_000 });
  expect(of(back).raids).toBeGreaterThan(raids);
  expect(of(back).supper.chairs).toEqual(of(life).supper.chairs);
});

test('there is a chair for everybody, and one over', () => {
  const life = late(asked());
  const { chairs, guests } = of(life).supper;
  expect(chairs).toHaveLength(guests.length + 2);
  expect(chairs).toContain(AUNT);
  expect([...chairs].sort((a, b) => a - b).slice(0, guests.length)).toEqual(guests.map((_, i) => i));
});

test('whoever is asked to put it out stands on this side from then on, with a card of their own, and does not come for it any more', () => {
  const life = late(asked());
  const [friend] = pleased(of(life).supper);
  expect(friend).toBeDefined();
  let after = does(life, 'snuffs', { who: friend! });
  const s = of(after);
  expect(laid(s)).toBe(false);
  expect(s.people.filter((p) => own(p.trait))).toHaveLength(2);
  expect(s.line).toHaveLength(s.people.length);
  expect(new Set(s.line.filter((p) => p.on).map((p) => `${p.x}${p.y}`)).size).toBe(s.line.filter((p) => p.on).length);
  expect(foes(s).some((c) => c.banner === friend)).toBe(false);
  const seat = s.people.length - 1;
  // They can be put somewhere, and told nothing.
  expect(does(after, 'tell', { who: `s${seat}`, what: 'do:wait' })).toBe(after);
  expect(does(after, 'place', { who: `s${seat}`, to: 'wall' })).not.toBe(after);
  for (let i = 0; i < 40; i++) {
    after = game.step(after, { do: 'pass', to: after.now + 15_000 });
    expect(of(after).banner).not.toBe(friend);
  }
});

test('a night from before they stayed is called without them, and they make room for it', () => {
  const life = does(late(asked()), 'snuffs', { who: 'aunt' });
  const s = of(life);
  const it = s.people.length - 1;
  for (const night of s.nights) {
    const line = arranged(s, night.line);
    expect(line[it]!.on).toBe(true);
    expect(new Set(line.filter((p) => p.on).map((p) => `${p.x}${p.y}`)).size).toBe(line.filter((p) => p.on).length);
    const called = does(life, 'stand', { as: nightArg(night) });
    if (called !== life) expect(of(called).line).toEqual(line);
  }
});

test('one band is enough, and when it stays there is another that has seen the light', () => {
  const only = createGame([skirmish as never]);
  let life = only.begin(3);
  const go = (n: number, at = 'skirmish') => { for (let i = 0; i < n; i++) life = only.step(life, { do: 'pass', to: life.now + 1, here: true, at }); };
  go(500);
  expect(of(life).people).toHaveLength(1);
  life = structuredClone(life);
  life.ennui = 100;
  Object.assign(of(life).supper, { open: life.now, hints: 2 });
  while (of(life).phase === 'fight') go(1);
  const deed = (key: string, args: Args) => { life = only.step(life, { do: 'deed', p: 'skirmish', key, args }); };
  deed('lay', { what: 'all' });
  expect(of(life).supper.guests).toHaveLength(4);
  // Beside the one that they are here because of there is a chair free.
  while (seating(of(life))) {
    const { chairs, guests, no } = of(life).supper;
    const at = chairs.findIndex((g, i) => g === -1 && beside(chairs, i).every((o) => trouble(guests, no, o) === ''));
    deed('seat', { chair: `h${at < 0 ? chairs.indexOf(-1) : at}` });
  }
  for (let i = 0; i < COURSES; i++) deed('serve', {});
  deed('snuffs', { who: 'onion' });
  expect(of(life).supper.friend).toBe('onion');
  go(60);
  expect(of(life).people.length).toBeGreaterThan(2);
  expect(of(life).clans.map((c) => c.banner)).toEqual(['onion', 'boot']);
});

test('with one person and nobody to touch it somebody else comes up in the end', () => {
  const only = createGame([skirmish as never]);
  let life = only.begin(3);
  for (let i = 0; i < 2400; i++) life = only.step(life, { do: 'pass', to: life.now + 1, here: true, at: 'ember' });
  expect(of(life).people.length).toBeGreaterThan(1);
  expect(of(life).clans.length).toBeGreaterThan(1);
});

test('the night before is gone through again with whoever stands there by now', () => {
  const then = of(saved());
  const now = of(does(late(asked()), 'snuffs', { who: 'aunt' }));
  const put = skirmish.settled!(then, now)!;
  expect(put.people.at(-1)!.trait).toBe('aunt');
  expect(put.raids).toBe(then.raids);
  expect(skirmish.settled!(now, now)).toBeUndefined();
});

test('no habit tells anybody about the dead with what is put by in either of the two', () => {
  const { life } = read(readFileSync(new URL('./saves/v11-pastime-2.json', import.meta.url), 'utf8'), game.pastimes);
  const s = life.pastimes.hamlet!.s as Hamlet;
  const ctx = game.look({ ...life, ennui: 50 }, 'hamlet');
  const tellings = (name: string) => {
    const by = Object.create(ctx, { habit: { value: 1 }, world: { value: (key: string, otherwise: unknown) => (key === name ? 48 : ctx.world(key, otherwise)) } }) as Ctx;
    return s.people.flatMap((p) => tellable(s).filter((d) => hamlet.deeds.tell!.can(s, { who: `p${p.id}`, of: `p${d.id}` }, by))).length;
  };
  expect(tellings('nothing')).toBeGreaterThan(0);
  expect(tellings('ebbed')).toBe(0);
  expect(tellings('served')).toBe(0);
});

test('a band that comes while somebody is on another page has gone home by the time that it is asked to stay', () => {
  let life = does(asked(), 'lay');
  for (const at of ['ember', 'skirmish'] as const) life = watch(life, at === 'ember' ? 230 : 2, at);
  expect(of(life).phase).toBe('quiet');
  while (seating(of(life))) life = does(life, 'seat', { chair: `h${of(life).supper.chairs.indexOf(-1)}` });
  for (let i = 0; i < COURSES; i++) life = does(life, 'serve', {});
  for (const friend of pleased(of(life).supper)) {
    const after = watch(does(life, 'snuffs', { who: friend }), 400);
    expect(Object.values(of(after).taken)).not.toContain(friend);
    expect(of(after).latest).not.toBe(friend);
  }
});
