import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { createGame } from '../src/core/game.ts';
import { read } from '../src/core/save.ts';
import type { Args, Life } from '../src/core/types.ts';
import { busyElsewhere, putByElsewhere, savesForTwo } from '../src/pastimes/gifts.ts';
import type { Hamlet } from '../src/pastimes/hamlet/rules.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { crowds, heardOf, IN, near, OUT, outward, PATIENT, speaker, speech, wants, whole, type How } from '../src/pastimes/tide/off.ts';
import { sea, seaDoes, standing, tide, TIDE, type Tide } from '../src/pastimes/tide/rules.ts';
import { W } from '../src/pastimes/tide/water.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';

/** A day off for the sea, and the ways in which it can come in after it. */

const game = createGame(pastimes, twists, rooms);
const of = (life: Life) => life.pastimes.tide!.s as Tide;
/** From before the sea was ever tired, with nothing on the sand that wants an answer. */
function saved(ennui = 100): Life {
  const life = structuredClone(read(readFileSync(new URL('./saves/v4-pastime-5.json', import.meta.url), 'utf8'), game.pastimes).life);
  Object.assign(of(life), { choice: '', waits: '', path: 0 });
  return Object.assign(life, { ennui });
}
const does = (life: Life, key: string, args: Args = { what: 'sea' }) => game.step(life, { do: 'deed', p: 'tide', key, args });
const watch = (life: Life, seconds: number, at = 'tide') => {
  for (let i = 0; i < seconds; i++) life = game.step(life, { do: 'pass', to: life.now + 1, here: true, at });
  return life;
};
const asked = (ennui?: number): Life => { const life = saved(ennui); Object.assign(of(life).off, { open: life.now, hints: 2 }); return life; };
const pull = (life: Life, to: number) => does(life, 'pull', { to: String(Math.max(OUT, Math.min(IN, Math.round(to / 5) * 5))) });
/** Somebody comes in for it with a steady hand, stops where the water is near enough, and goes out again. */
function throughout(life: Life): Life {
  life = does(life, 'fillin');
  for (let i = 0; i < 900 && !of(life).off.bare; i++) {
    const s = of(life);
    const x = speaker(s);
    if (outward(s)) life = pull(life, s.off.level - 20);
    else if (crowds(s)) life = pull(life, s.off.level - 5);
    else if (x && !near(s, x)) life = pull(life, s.off.level + 5);
    else if (x && s.water[x.at]! > x.damp[0] + 2) life = pull(life, s.off.level - 5);
    life = watch(life, 1);
  }
  return life;
}
/** The sea as it comes in from now on, over one ordinary tide, at every moment of it. */
const heights = (life: Life): number[] => Array.from({ length: TIDE }, (_, p) => sea({ ...of(life), t: TIDE * 7 * 9 + p } as Tide));

test('in a save from before it the sea gets tired twice, and then there is a chair, once nothing else that takes as much is open', () => {
  let life = saved();
  expect(of(life).off).toMatchObject({ how: '', open: 0, hints: 0 });
  // What is waited for elsewhere is none of its business here.
  const only = createGame([tide as never]);
  life = { ...only.begin(1), pastimes: { tide: { ...life.pastimes.tide!, next: 1 } }, deal: ['tide'] };
  let told: string[] = [];
  for (let i = 0; i < 1200 && !wants(of(life)); i++) {
    Object.assign(of(life), { choice: '', waits: '' });
    const next = only.step(life, { do: 'pass', to: life.now + 1, here: true, at: 'tide' });
    if (of(next).off.hints !== of(life).off.hints) told = [...told, `tired-${of(next).off.hints}`];
    life = structuredClone(next);
  }
  expect(told).toEqual(['tired-1', 'tired-2']);
  expect(wants(of(life))).toBe(true);
});

test('it takes more ennui the more of them live there, no habit spends what is put by, and nobody else asks for as much before that is put by', () => {
  const life = asked();
  const bare = structuredClone(life);
  of(bare).folk = {};
  of(life).folk.crab = { at: 13 * W + 5, since: 0, sour: 0, name: 'Somebody', id: 0 };
  expect(whole(of(bare))).toBeLessThan(whole(of(life)));
  expect(whole(of(life))).toBeLessThanOrEqual(60);
  expect(busyElsewhere(game.look(life, 'ember'), 'ending')).toBe(true);
  // Whoever saves for one such thing can be asked for another, or there would be nothing to choose, and with two they are left in peace.
  const saves = structuredClone(does(life, 'grant'));
  expect(busyElsewhere(game.look(saves, 'ember'), 'ending')).toBe(false);
  expect(savesForTwo(game.look(saves, 'ember'), 'kept')).toBe(false);
  Object.assign((saves.pastimes.hamlet!.s as Hamlet).bucket, { open: 1, whose: '', put: true });
  expect(savesForTwo(game.look(saves, 'ember'), 'kept')).toBe(true);
  const put = does(life, 'grant');
  expect(putByElsewhere(game.look(put, 'ember'), 'kept')).toBe(whole(of(life)));
  expect(putByElsewhere(game.look(does(put, 'deny'), 'ember'), 'kept')).toBe(0);
  const poor = { ...life, ennui: whole(of(life)) - 1 };
  expect(does(poor, 'fillin')).toBe(poor);
  expect(does(life, 'fillin').ennui).toBe(100 - whole(of(life)));
});

test('whoever is the sea is told what they think of whoever lives up there, as long as the water is near and nobody has wet feet', () => {
  let life = does(asked(), 'fillin');
  const { who } = of(life).off;
  expect(who.length).toBeGreaterThan(2);
  life = watch(life, 6);
  const first = () => of(life).off.who[0]!;
  // Far away nobody can be heard.
  expect(speech(first())).toEqual([]);
  while (!near(of(life), first())) life = watch(pull(life, of(life).off.level + 5), 1);
  life = watch(life, 3);
  expect(heardOf(first())).toBe(1);
  // All the way in it is too much for anybody.
  life = pull(life, IN);
  for (let i = 0; i < 30 && !first().wet; i++) life = watch(life, 1);
  expect(first().wet).toBe(true);
  expect(of(life).off.no).toBe(1);
});

test('nobody comes down to where the water stands already', () => {
  let life = watch(does(asked(), 'fillin'), 6);
  // Far over the first of them, and for as long as it is left there.
  for (let i = 0; i < 40 && !crowds(of(life)); i++) life = watch(pull(life, IN), 1);
  expect(of(life).off.no).toBe(1);
  life = watch(life, 60);
  expect(speaker(of(life))).toBeUndefined();
  expect(of(life).off.no).toBe(1);
  for (let i = 0; i < 90 && !speaker(of(life)); i++) life = watch(pull(life, of(life).off.level - 10), 1);
  expect(speaker(of(life))).toBeDefined();
  expect(of(life).off.who[1]!.wet).toBe(false);
  // Nor to where it has only just gone out in one go.
  let quick = watch(does(asked(), 'fillin'), 6);
  for (let i = 0; i < 40 && !crowds(of(quick)); i++) quick = watch(pull(quick, IN), 1);
  quick = pull(quick, of(quick).ground[of(quick).off.who[1]!.at]! - 20);
  for (let i = 0; i < 60 && !speaker(of(quick)); i++) quick = watch(quick, 1);
  expect(speaker(of(quick))).toBeDefined();
  expect(of(watch(quick, 3)).off.who[1]!.wet).toBe(false);
});

test('nothing on the shore moves and no spade is lifted meanwhile, and whoever leaves in the middle finds the rest of them there', () => {
  let life = watch(does(asked(), 'fillin'), 5);
  const { t } = of(life);
  expect(game.offers(life, (p, key) => p === 'tide' && ['dig', 'heap', 'bell', 'stone'].includes(key))).toEqual([]);
  expect(of(watch(life, 30)).t).toBe(t);
  // It waits while a page is turned, and not for ever.
  expect(of(watch(life, 30, 'ember')).off.on).toBe(true);
  life = watch(life, 100, 'ember');
  expect(of(life).off).toMatchObject({ on: false, begun: true, how: '' });
  Object.assign(of(life = structuredClone(life)), { choice: '', waits: '' });
  const again = does(life, 'fillin');
  expect(of(again).off.on).toBe(true);
  expect(again.ennui).toBe(life.ennui);
  expect(of(game.step(does(asked(), 'fillin'), { do: 'pass', to: asked().now + 90_000 })).off.on).toBe(false);
});

const settled = (how: How, life = throughout(asked())): Life => does(life, 'ask', { how });

test('it comes in as somebody has done it, with the places at which they stopped', () => {
  const life = settled('mine');
  const all = heights(life);
  expect(Math.max(...all)).toBeGreaterThan(150);
  expect(all[0]).toBeLessThan(135);
  // Nobody who stopped to listen goes straight up and straight down again.
  expect(all).not.toEqual(heights(settled('same')));
  expect(life.firsts['sense:tide.sea']).toBeDefined();
  // A habit can wait for the moment at which it stops.
  const { listens, peak } = of(life).off;
  expect(listens % 12 + peak % 12).toBe(0);
  expect(listens).not.toBe(peak);
});

test('it comes as far as the stick, wherever that is put, by a hand or by a habit', () => {
  const life = settled('stick');
  const ordinary = Math.max(...heights(life));
  const at = (ground: number) => {
    const copy = structuredClone(life);
    of(copy).ground[9 * W + 5] = ground;
    return Math.max(...heights(does(copy, 'stick', { at: `c${9 * W + 5}` })));
  };
  expect(at(170)).toBe(170);
  expect(at(300)).toBe(300);
  // As far as it can.
  expect(at(600)).toBe(IN);
  expect(ordinary).toBe(225);
});

test('it stays out until it is called, comes higher the longer it has waited, and in the end by itself', () => {
  let life = structuredClone(settled('call'));
  const s = of(life);
  Object.assign(s, { t: TIDE * 7 * 9 - 1, still: -1, tall: -1 });
  const top = (l: Life) => { let most = 0; for (let i = 0; i < TIDE - 1; i++) { l = watch(l, 1); most = Math.max(most, sea(of(l))); } return [l, most] as const; };
  life = watch(life, 1);
  const [called, usual] = top(does(life, 'letin', {}));
  expect(usual).toBeGreaterThan(220);
  let most = 0;
  [life, most] = top(life);
  expect(most).toBe(120);
  expect(seaDoes(of(life))).toBe('away');
  life = watch(life, 1);
  const [, late] = top(does(life, 'letin', {}));
  expect(late).toBeGreaterThan(usual);
  for (let i = 0; i < PATIENT; i++) life = watch(life, TIDE);
  expect(Math.max(sea(of(life)), top(life)[1])).toBeGreaterThan(220);
  expect(of(called).off.missed).toBe(0);
  // Where it has stayed outside for long there is no wet sand, and that is said.
  const dry = structuredClone(life);
  of(dry).salt = of(dry).salt.map(() => 0);
  delete of(dry).folk.heron;
  expect(standing(of(dry), 'crab', false).say).not.toMatch(/none/);
});

test('the night before is gone through again with the sea as it comes in by now', () => {
  const then = of(saved());
  const now = of(settled('call'));
  const again = tide.settled!(then, now)!;
  expect(again.off.how).toBe('call');
  expect(again.t).toBe(then.t);
  expect(tide.settled!(now, now)).toBeUndefined();
  // Where a habit has moved the stick to is part of the night, and settles nothing.
  const put = (stick: number) => ({ ...now, off: { ...now.off, how: 'stick' as const }, stick });
  expect(tide.settled!(put(-2), put(9 * W + 5))!.stick).toBe(9 * W + 5);
  expect(tide.settled!(put(8 * W + 5), put(9 * W + 5))).toBeUndefined();
});

test('where a habit has driven off the heron, a card can ask whether it stands there', () => {
  const life = saved();
  const s = of(life);
  s.folk.heron = { at: 5 * W + 5, since: 0, sour: 0, name: 'Somebody', id: 0 };
  s.stone = -1;
  s.bucket = '';
  expect(tide.senses['by-it']!.read(s, { ...game.look(life, 'tide'), subject: `c${5 * W + 6}` })).toBe('heron');
  expect(tide.senses['by-it']!.read(s, { ...game.look(life, 'tide'), subject: `c${12 * W + 6}` })).toBe('nobody');
  // The word is there only for whoever has seen it happen.
  expect(life.firsts['sense:tide.by-it']).toBeUndefined();
});
