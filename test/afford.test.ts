import { readFileSync } from 'node:fs';
import { expect, test, vi } from 'vitest';
import { createGame } from '../src/core/game.ts';
import { sayTale } from '../src/core/chronicle.ts';
import { read } from '../src/core/save.ts';
import type { Args, Life, Tale } from '../src/core/types.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { listeners } from '../src/pastimes/skirmish/bore.ts';
import type { Cipher } from '../src/pastimes/cipher/rules.ts';
import type { Skirmish } from '../src/pastimes/skirmish/rules.ts';
import type { Ember } from '../src/pastimes/ember/rules.ts';
import { believed, themes } from '../src/pastimes/bazaar/story.ts';
import { fits, type Bazaar } from '../src/pastimes/bazaar/rules.ts';
import { shy } from '../src/pastimes/tide/friend.ts';
import type { Tide } from '../src/pastimes/tide/rules.ts';
import { wantsOf } from '../src/pastimes/wants.ts';
import { rooms } from '../src/rooms.ts';
import { EAGER, rightOf, ROW, SOON } from '../src/twists/right.ts';
import { twists } from '../src/twists/index.ts';

/** Things to decide for a little ennui in pastimes 1, 3, 4 and 5: what each would do is said before it is paid for, and what comes of it is told later. */

// Pages draw, and nobody looks at them here.
vi.stubGlobal('Path2D', class {});
const { views } = await import('../src/pastimes/views.ts');
const game = createGame(pastimes, twists, rooms);
// It is from before there were any of these, so whoever comes back to it finds them as well.
const { life: saved } = read(readFileSync(new URL('./saves/v21-pastimes-1-3-4-and-5.json', import.meta.url), 'utf8'), game.pastimes);
const at = <S>(life: Life, p: string) => life.pastimes[p]!.s as S;
/** Nobody but the hand does anything, but for whoever minds the candle. */
const start = (p: string): Life => pass({ ...structuredClone(saved), habits: structuredClone(saved.habits.filter((x) => x.dos.every((c) => c.p === 'ember'))), ennui: 200, learnt: {}, twists: [] }, p, p === 'ember' ? 900 : 300);
type Told = Tale;
function pass(life: Life, p: string, seconds: number, told: Told[] = []): Life {
  const to = life.now + seconds;
  while (life.now < to) life = game.step(life, { do: 'pass', to: life.now + 2, here: true, at: p, still: 0 }, { call() {}, stuck() {}, touched() {}, tale: (t) => { if (t.p === p) told.push(t); } });
  return life;
}
const deed = (life: Life, p: string, key: string, args: Args = {}): Life => game.step(life, { do: 'deed', p, key, args });

test('each of them is on offer with a price that it then takes, and can be found from the sheet about ennui', () => {
  for (const p of ['ember', 'bazaar', 'tide', 'skirmish']) {
    let life = start(p);
    for (let i = 0; i < 60 && !views[p]!.decides!(life).length; i++) life = pass(life, p, 10);
    const [it] = views[p]!.decides!(life);
    const want = wantsOf(p, life.pastimes[p]!.s).all.find((x) => x.key === it!.want);
    expect(want?.say, p).toBeTruthy();
    for (const { args, note } of it!.choices) {
      const next = deed(life, p, it!.deed, args);
      expect([life.ennui - next.ennui, note.length > 20], `${p} ${JSON.stringify(args)}`).toEqual([want!.n, true]);
      expect(deed({ ...life, ennui: want!.n - 1 }, p, it!.deed, args).ennui).toBe(want!.n - 1);
    }
  }
});

test('without the map every second one of those who come up to the candle does not find it', () => {
  const life = deed(start('ember'), 'ember', 'burn', { what: 'map' });
  const { tallow } = game.pastimes.get('ember')!.takes!;
  const s = { ...at<Ember>(life, 'ember'), lit: true, wax: 100 };
  const wax = [1, 2, 3, 4].map(() => { tallow!(s, 50, game.look(life, 'ember')); return s.wax; });
  expect(wax).toEqual([100, 150, 150, 200]);
  // The next has to wait until somebody is used to it, and takes more.
  expect(wantsOf('ember', at(life, 'ember')).all.some((x) => x.key === 'box')).toBe(false);
});

test('a letter that nobody has opened comes back a word at a time', () => {
  const told: Told[] = [];
  pass(deed(start('ember'), 'ember', 'burn', { what: 'letter' }), 'ember', 900, told);
  const words = told.filter((t) => t.kind.startsWith('word-'));
  expect(words).toHaveLength(7);
  // Each is worth being said in any case, and all of them are in what is said in the end, in that order.
  expect(words.every((t) => t.w >= 12)).toBe(true);
  const said = words.map((t) => /“(\w+)”/.exec(sayTale(t, game.pastimes))![1]);
  expect(told.find((t) => t.kind === 'letter-read')!.d.all).toBe(`${said.join(' ')}.`);
});

test('what happens is told as it does, also where it had been written beforehand: only the page knows whether anybody has read it there', () => {
  // Everything is written a minute before.
  const life = deed({ ...start('ember'), twists: ['foretold'] }, 'ember', 'burn', { what: 'letter' });
  const { told } = twists.find((t) => t.id === 'foretold')!;
  const tale = { at: life.now, p: 'ember', kind: 'word-1', d: {}, w: 12, h: 0, card: 0 } as Tale;
  const text = sayTale(tale, game.pastimes);
  const says = (w: number) => told!({ written: [{ at: life.now, p: 'ember', kind: 'word-1', text, bad: false, warned: false }], right: 0 }, { ...tale, w }, () => text, { mind: { pastimes: game.pastimes } } as never);
  expect([says(12), says(8)]).toEqual([true, true]);
});

test('without the almanac the season stays as it is for a day and a night, and then goes on', () => {
  const life = deed(start('ember'), 'ember', 'burn', { what: 'almanac' });
  const cold = at<Ember>(life, 'ember').cold;
  expect(at<Ember>(pass(life, 'ember', 600), 'ember').cold).toBe(cold);
  const later = game.step(life, { do: 'pass', to: life.now + 2 * 86_400 });
  expect(at<Ember>(later, 'ember').box.still).toBe(0);
  expect(at<Ember>(later, 'ember').cold).not.toBe(cold);
});

test('what a story says of a thing is so at the table, comes to be said of another thing, and brings people who want exactly the first', () => {
  const life = start('bazaar');
  const [{ kind, as }] = themes(at<Bazaar>(life, 'bazaar')) as [{ kind: 'egg'; as: 'loud' }];
  expect(fits(at<Bazaar>(life, 'bazaar'), kind, as)).toBe(false);
  const told: Told[] = [];
  const now = deed(life, 'bazaar', 'talk', { what: kind, as });
  expect(fits(at<Bazaar>(now, 'bazaar'), kind, as)).toBe(true);
  const later = pass(now, 'bazaar', 900, told);
  expect(told.map((t) => t.kind).filter((k) => k.startsWith('story-'))).toEqual(['story-round', 'story-comes']);
  const { fame } = at<Bazaar>(later, 'bazaar');
  expect(fame!.also !== '' && believed({ fame }, fame!.also, as)).toBe(true);
});

test('whoever is sat beside stays when somebody digs there, and goes when somebody else is sat beside', () => {
  let life = start('tide');
  const heron = at<Tide>(life, 'tide').folk.heron!;
  const dig = (l: Life) => at<Tide>(deed(l, 'tide', 'dig', { at: `c${heron.at}` }), 'tide').folk.heron;
  expect(dig(life)).toBeUndefined();
  life = deed(life, 'tide', 'beside', { whom: 'heron' });
  expect(dig(life)).toBeDefined();
  const other = shy(at<Tide>(life, 'tide'))[0]!;
  const next = deed(life, 'tide', 'beside', { whom: other });
  expect(at<Tide>(next, 'tide').folk.heron).toBeUndefined();
  expect(at<Tide>(next, 'tide').friend?.kind).toBe(other);
});

test('whoever is flooded out of the hut comes back to it, and is the same one', () => {
  const life = structuredClone(start('tide'));
  const s = at<Tide>(life, 'tide');
  const [one] = at<{ people: { id: number; name: string }[] }>(life, 'hamlet').people.slice(-3) as [{ id: number; name: string }];
  Object.assign(s.folk.folk!, { id: one.id, name: one.name });
  const now = structuredClone(deed(life, 'tide', 'beside', { whom: 'folk' }));
  const t = at<Tide>(now, 'tide');
  t.water[t.folk.folk!.at] = 200;
  let then = pass(now, 'tide', 8);
  expect(at<Tide>(then, 'tide').folk.folk).toBeUndefined();
  for (let i = 0; i < 40 && !at<Tide>(then, 'tide').folk.folk; i++) then = pass(then, 'tide', 30);
  const back = at<Tide>(then, 'tide');
  // They are only not the same one where the first has died meanwhile.
  expect(back.folk.folk).toBeDefined();
  expect(back.folk.folk!.id === one.id).toBe(back.friend?.kind === 'folk');
});

test('one of a band that hears about the player’s life is missing on five visits, and comes back with somebody', () => {
  let life = start('skirmish');
  for (let i = 0; i < 60 && listeners(at<Skirmish>(life, 'skirmish')).length === 0; i++) life = pass(life, 'skirmish', 5);
  const [of] = listeners(at<Skirmish>(life, 'skirmish'));
  const clan = (l: Life) => at<Skirmish>(l, 'skirmish').clans.find((c) => c.banner === of)!;
  const next = deed(life, 'skirmish', 'bore', { of: of! });
  expect(clan(next).line).toHaveLength(clan(life).line.length - 1);
  // One sits there at a time.
  expect(listeners(at<Skirmish>(next, 'skirmish'))).toEqual([]);
  const told: Told[] = [];
  let then = next;
  let most = 0;
  for (let i = 0; i < 200 && at<Skirmish>(then, 'skirmish').listens; i++) {
    most = Math.max(most, clan(then).line.length);
    then = pass(then, 'skirmish', 30, told);
  }
  expect(told.filter((t) => t.kind === 'bored-back')).toHaveLength(1);
  // Nobody takes that place meanwhile, whatever they try.
  expect(most).toBe(clan(next).line.length);
  expect(clan(then).line.length).toBeGreaterThanOrEqual(clan(next).line.length);
});

test('what is new bores whoever has put something by and has not enough for it, and nobody else', () => {
  const life = start('ember');
  const s = at<Ember>(life, 'ember');
  Object.assign(s, { kind: '', end: { ...s.end, open: 1, put: true, takes: 60, told: 0 } });
  // The hand has never met this in any life.
  const firsts = Object.fromEntries(Object.entries(life.firsts).filter(([id]) => id !== 'sense:tide.bucket'));
  const dig = (ennui: number, put = true) => { const l = structuredClone({ ...life, ennui, firsts, known: {} }); at<Ember>(l, 'ember').end.put = put; return deed(l, 'tide', 'dig', { at: 'c70' }).ennui - ennui; };
  const dull = dig(20, false);
  // To do it for the first time is new as well.
  const l = structuredClone({ ...life, ennui: 20, known: {}, firsts: Object.fromEntries(Object.entries(life.firsts).filter(([id]) => id !== 'deed:tide.dig')) });
  expect(deed(l, 'tide', 'dig', { at: 'c70' }).ennui - 20 - dull).toBe(EAGER);
  // It is never more than what is missing.
  expect([dig(20), dig(80), dig(60 - dull - 1)].map((n) => n - dull)).toEqual([EAGER, 0, 1]);
});

test('that is so three times in a row and then once in a minute, however many new things there are on a page', () => {
  const { life: old } = read(readFileSync(new URL('./saves/v12-pastime-7.json', import.meta.url), 'utf8'), game.pastimes);
  const life = structuredClone(pass({ ...old, habits: [], ennui: 0, known: {} }, 'cipher', 2));
  const [s, end] = [at<Cipher>(life, 'cipher'), at<Ember>(life, 'ember')];
  s.below.been = 1;
  Object.assign(end, { kind: '', end: { ...end.end, open: 1, put: true, takes: 60, told: 0 } });
  const signs = s.signs.filter((x) => /^s\d+$/.test(x));
  const pairs = signs.flatMap((a) => signs.map((b) => `=${a} ${b}`)).filter((who) => game.step(life, { do: 'deed', p: 'cipher', key: 'lay', args: { who } }).ennui > life.ennui);
  expect(pairs.length).toBeGreaterThan(20);
  // A save from before that has here when it was last so.
  rightOf(life)!.eager = life.now;
  let now = life;
  for (const who of pairs.slice(0, 20)) now = pass(deed(now, 'cipher', 'lay', { who }), 'cipher', 6);
  expect(now.ennui).toBe(EAGER * (ROW + Math.floor((19 * 6) / SOON)));
});
