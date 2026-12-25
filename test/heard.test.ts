import { readdirSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { sayTale } from '../src/core/chronicle.ts';
import { createGame } from '../src/core/game.ts';
import { withChances } from '../src/core/odds.ts';
import { read } from '../src/core/save.ts';
import type { Ctx, Life, Pastime, Tale } from '../src/core/types.ts';
import { GOODS, type Quality } from '../src/pastimes/bazaar/goods.ts';
import { bazaar, kept, leads, useful, type Bazaar } from '../src/pastimes/bazaar/rules.ts';
import { cipher, type Cipher } from '../src/pastimes/cipher/rules.ts';
import { FINDINGS, PLACE_SAY, TRAIT_SAY, WISH, type Hamlet } from '../src/pastimes/hamlet/rules.ts';
import { hamletView } from '../src/pastimes/hamlet/view.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { clanOf, seatsOf, skirmish, type Skirmish } from '../src/pastimes/skirmish/rules.ts';
import { statute, type Statute } from '../src/pastimes/statute/rules.ts';
import { WANTS } from '../src/pastimes/statute/wants.ts';
import { NONE, road, tide, type Kind, type Tide } from '../src/pastimes/tide/rules.ts';
import { W } from '../src/pastimes/tide/water.ts';
import { newVoice, serial, tongue, type Telling, type Voice } from '../src/pastimes/tongue.ts';
import { rooms } from '../src/rooms.ts';
import { howNow, tell } from '../src/twists/telling.ts';
import { twists } from '../src/twists/index.ts';

/** What somebody hears of the pastimes that remember what they have said, and how often in the same words. */

const game = createGame(pastimes, twists, rooms);
const saved = (name: string) => read(readFileSync(new URL(`./saves/${name}.json`, import.meta.url), 'utf8'), game.pastimes).life;
const village = (life: Life) => life.pastimes.hamlet!.s as Hamlet;
const shore = (life: Life) => life.pastimes.tide!.s as Tide;
const table = (life: Life) => life.pastimes.bazaar!.s as Bazaar;
const board = (life: Life) => life.pastimes.statute!.s as Statute;
const yard = (life: Life) => life.pastimes.cipher!.s as Cipher;
const cloth = (life: Life) => life.pastimes.skirmish!.s as Skirmish;

/** The sentence without the names in it: whoever hears it again of somebody else has heard it. */
const sentence = (t: Tale) => `${t.kind} ${sayTale({ ...t, d: Object.fromEntries(Object.entries(t.d).map(([k, v]) => [k, typeof v === 'string' && !['ta', 'tb', 'w', 'd', 'o', 'k'].includes(k) ? `‹${k}›` : v])) }, game.pastimes)}`.replace(/\d+/g, '#');

const SENTENCES = /(?<=[.!?”]) (?=\p{Lu}|“|‹)/u;
const isLong = (x: string) => x.split(' ').length > 4;
/** Every single sentence of it, whatever it was told of: “The heron is back” is heard as often as it is said. A few words may be. */
const parts = (t: Tale) => sentence(t).slice(t.kind.length + 1).split(SENTENCES).filter(isLong);

interface Heard { company: number; at: number; tale: Tale }
/** All that the page may say aloud while somebody watches for so long, and what the sheet of a morning says. */
class Ear {
  company = 0;
  all: Heard[] = [];
  readonly p: string;
  readonly step: number;
  constructor(p = 'hamlet', step = 20) {
    [this.p, this.step] = [p, step];
  }
  /** Nothing goes on in pastime 6 over the head of somebody who has not read what is asked of them. They say yes and no in turns, and take up every dare. */
  answers(life: Life): Life {
    if (this.p !== 'statute') return life;
    if (board(life).reader === 'offer') life = game.step(life, { do: 'deed', p: this.p, key: 'send' });
    if (board(life).dares.open?.on === false) life = game.step(life, { do: 'deed', p: this.p, key: 'dare', args: { what: 'yes' } });
    if (!board(life).petition || board(life).petition!.seen) return life;
    const seen = game.step(life, { do: 'deed', p: this.p, key: 'hear' });
    return game.step(seen, { do: 'deed', p: this.p, key: board(life).day % 2 === 0 ? 'grant' : 'refuse' });
  }
  watch(life: Life, seconds: number, each: (life: Life, t: Tale, before: Life) => void = () => {}): Life {
    for (const to = life.now + seconds; life.now < to;) {
      life = this.answers(life);
      const next = game.step(life, { do: 'pass', to: life.now + this.step, here: true, at: this.p });
      this.company += this.step;
      for (const tale of next.lately.filter((t) => t.at > life.now && t.p === this.p)) {
        each(next, tale, life);
        if (howNow(game.pastimes, next, tale).say) this.all.push({ company: this.company, at: tale.at, tale });
      }
      life = next;
    }
    return life;
  }
  night(life: Life): Life {
    life = game.step(game.step(game.step(life, { do: 'leave' }), { do: 'pass', to: life.now + 8 * 3600 }), { do: 'return' });
    for (const { t, n, short } of tell(game.pastimes, life, life.past.at(-1)!).lines) if (t.p === this.p && !(short && n > 1)) this.all.push({ company: this.company, at: life.now, tale: t });
    return life;
  }
}

// The last is how much there is to say at least: it is not for want of it that nothing comes back.
test.each([
  ['hamlet', 'v5-second-life', 150], ['hamlet', 'v9-pastime-2', 150], ['hamlet', 'v10-pastime-2', 150],
  ['bazaar', 'v4-finished', 120], ['bazaar', 'v5-second-life-finished', 20], ['bazaar', 'v6-three-finished', 120],
  ['statute', 'v7-finished', 80], ['statute', 'v1-pastime-6', 60], ['cipher', 'v7-finished', 40],
  ['tide', 'v4-finished', 120], ['tide', 'v5-second-life-finished', 90], ['tide', 'v6-three-finished', 120],
  ['skirmish', 'v5-second-life-finished', 120], ['skirmish', 'v7-finished', 30],
])('nobody hears a sentence twice within an hour of being there, nor in the morning what was said in the evening (%s, %s)', (p, name, least) => {
  const ear = new Ear(p);
  let life = ear.night(ear.watch(saved(name), 4500));
  life = ear.night(ear.watch(life, 600));
  ear.watch(life, 600);
  const last = new Map<string, Heard>();
  const again: string[] = [];
  for (const x of ear.all) for (const key of [sentence(x.tale), ...parts(x.tale)]) {
    const old = last.get(key);
    if (old && old.at !== x.at && x.company - old.company < 3600) again.push(`${old.company} and ${x.company}: ${key}`);
    last.set(key, x);
  }
  expect(again).toEqual([]);
  expect(ear.all.length).toBeGreaterThan(least);
});

test('what can be read in the Chronicle of those whom a hand has put somewhere counts as heard, also where nobody has said it aloud', () => {
  let life = structuredClone(saved('v10-pastime-2'));
  let read = 0;
  for (let i = 0; i < 300; i++) {
    // All of them are where a hand has put them.
    for (const p of village(life).people) if (p.at !== '') Object.assign(p, { kept: true, held: village(life).day + 8 });
    life = structuredClone(game.step(life, { do: 'pass', to: life.now + 20, here: true, at: 'hamlet' }));
    const s = village(life);
    for (const t of s.yours) if (t.at > life.now - 20 && t.way !== undefined) {
      expect(s.company - s.told[t.kind]![t.way + 2]!, t.kind).toBeLessThanOrEqual(20);
      read += Number(life.lately.some((x) => x.at === t.at && x.kind === t.kind && x.quiet));
    }
  }
  expect(read).toBeGreaterThan(0);
});

const where = (s: Hamlet, name: unknown) => s.people.find((p) => p.name === name);
/** What must be so where a tale says this. */
const SO: readonly [says: RegExp, so: (s: Hamlet, d: Tale['d'], before: Hamlet) => boolean][] = [
  // Somebody else may have died on the same day.
  [/has laid two places for supper/, (s, d, before) => !!(where(s, d.widow) ?? where(before, d.widow))],
  [/had one thing left to say to them/, (s, d, before) => !!(where(s, d.foe) ?? where(before, d.foe))],
  [/already had the nose/, (s, d, before) => !!(where(s, d.kid) ?? where(before, d.kid))],
  [/They had not put the spades away yet/, (s) => s.just.died.length > 1],
  [/to themselves, and has died there/, (s, d) => !s.people.some((p) => PLACE_SAY[p.at as 'field'] === d.at && p.since < s.day)],
  [/died in the Field, at the end of a row/, (s) => s.day % 24 < 18],
  [/There is a \S+ on the Hill already|one of the stones on the Hill/, (s, d) => s.dead.some((x) => x.name === d.who)],
  [/Snow at/, (s) => s.day % 24 >= 18],
  [/neither of them was born when it began/, (s, d) => s.bucket.past[0]!.year * 24 < Math.min(where(s, d.a)?.born ?? 1e9, where(s, d.b)?.born ?? 1e9)],
  [/is not at /, (s, d) => PLACE_SAY[where(s, d.foe)?.at as 'field'] !== d.at],
  [/It has nothing to do with/, (s, d) => !!where(s, d.love)],
  // A habit may have moved somebody since.
  [/everything twice/, (s, d) => where(s, d.pupil)?.at === where(s, d.who)?.at || [d.pupil, d.who].some((x) => where(s, x)?.since === s.day)],
  [/nobody else is at/, (s, d) => s.people.every((p) => p.name === d.who || PLACE_SAY[p.at as 'field'] !== d.at || p.since === s.day)],
  // Of whoever died at their work there is something to say about that work.
  [/at the end of a row|the tree that was next|standing up\. It was noticed|in the middle of a word|waiting to be told what to do/, (_, d, before) => { const p = where(before, d.who); return !p || (p.ill <= before.day + 1 && p.hurt <= before.day + 1 && !p.sulks) || p.ill === before.day + 1; }],
  // Whoever still knew how may have died later on that day.
  [/The candle that was being dipped/, (s, _, before) => [s, before].some((x) => x.people.some((p) => p.knows & 1))],
  [/There are things in the Field|on the Watch, and sings about it|the first of their questions that you could answer|is going to the Shrine/, (s, d) => where(s, d.who)?.wish === WISH[d.temper as 'why'] || where(s, d.who)?.since === s.day],
  [/with the sky out/, (s) => s.dark > 0],
  [/They go home together/, (s, d) => where(s, d.a)?.love === where(s, d.b)?.id],
  [/has gone through the barn, and has found nothing/, (_, __, before) => before.grain < 200],
  [/They have each lit their own/, (s) => s.customs.includes('lantern')],
  [/From the Watch somebody calls out/, (s) => s.people.some((p) => p.at === 'watch')],
  [/They have put \S+ somewhere on the Hill/, (s) => s.open.includes('hill')],
  [/has taught their own child/, (s, d) => !!where(s, d.who)?.parents.includes(where(s, d.from)?.id ?? -1)],
  [/They have brought the goat in/, (s) => s.people.some((p) => p.trait === 'goat')],
  [/The others at .* are all for it/, (s, d) => s.people.some((p) => PLACE_SAY[p.at as 'field'] === d.from && p.name !== d.who) || s.people.some((p) => p.since === s.day)],
];

test('whatever is told in words for one occasion is told on that occasion', () => {
  const met = new Set<RegExp>();
  for (const name of ['v5-second-life', 'v7-pastime-2', 'v9-pastime-2', 'v10-pastime-2']) {
    // Of several things that are told of one day each is held against the day before.
    new Ear().watch(saved(name), 5400, (life, t, was) => {
      const [s, before, text] = [village(life), village(was), sayTale(t, game.pastimes)];
      expect(text, `${t.kind} ${JSON.stringify(t.d)}`).toMatch(/^[^@]{8,}$/);
      expect(text, t.kind).not.toMatch(/undefined|NaN/);
      // Whoever is said to be like somebody is.
      if (t.d.temper !== undefined && t.d.trait !== undefined && ['wish', 'stranger', 'grown'].includes(t.kind)) expect(TRAIT_SAY[t.d.temper as 'why']).toBe(t.d.trait);
      for (const [says, so] of SO) if (says.test(text)) {
        met.add(says);
        expect(so(s, t.d, before), `${name}, day ${s.day}: ${text}`).toBe(true);
      }
    });
  }
  expect(met.size).toBeGreaterThan(SO.length / 2);
});

test('whoever tells about several of the dead in one evening does not hear twice who was listening, and has an answer each time', () => {
  let life: Life = { ...structuredClone(saved('v10-pastime-2')), habits: [], ennui: 9999 };
  const s = village(life);
  const [foe, ...others] = s.people.filter((p) => p.trait !== 'goat' && p.name !== s.soul && s.day - p.born > 5);
  Object.assign(s.asks, { ever: true });
  const said: string[] = [];
  for (let i = 0; i < 5; i++) {
    const [v, who] = [village(life), others[i % others.length]!];
    Object.assign(foe!, { love: 0 });
    v.dead = [{ id: 9000 + i, name: 'Osk', at: 'field', trait: 'sings', days: 20, love: 0, hate: foe!.id }];
    for (const p of v.people) Object.assign(p, { hate: 0, ...(p.id === who.id && { trait: 'counts', love: 0 }) });
    const next = game.step(life, { do: 'deed', p: 'hamlet', key: 'tell', args: { who: `p${who.id}`, of: `p${9000 + i}` } });
    const now = next.lately.filter((t) => !life.lately.includes(t) && howNow(game.pastimes, next, t).say);
    expect(now.map((t) => t.kind)).toContain('told-sings');
    said.push(...now.filter((t) => t.kind === 'told-hate').map(sentence));
    life = structuredClone(next);
  }
  expect(said.length).toBeGreaterThan(1);
  expect(new Set(said).size).toBe(said.length);
});

test('a joke for one time in a life is told once', () => {
  const life = structuredClone(saved('v10-pastime-2'));
  Object.assign(village(life).bucket, { open: 1, whose: 'yours' });
  const ear = new Ear();
  let now: Life = life;
  for (let i = 0; i < 5; i++) {
    now = ear.watch(now, 4000);
    // Nobody is on speaking terms for long.
    for (const p of village(now).people) Object.assign(p, { hate: 0, love: 0 });
  }
  const said = ear.all.map((x) => sayTale(x.tale, game.pastimes)).filter((x) => /Nobody has mentioned a bucket/.test(x));
  expect(said).toHaveLength(1);
});

test('what was told of those whom a hand has put somewhere is read again in the words in which it was told', () => {
  let life: Life = { ...saved('v10-pastime-2'), habits: [] };
  const told: Tale[] = [];
  village(life).yours = [];
  for (let i = 0; i < 80; i++) {
    for (const p of village(life).people) if (p.at === '') life = game.step(life, { do: 'deed', p: 'hamlet', key: 'put', args: { who: `p${p.id}`, to: 'field' } });
    life = new Ear().watch(life, 40, (_, t) => told.push(t));
  }
  const kept = hamletView.kept!(life);
  expect(kept.some((x) => x.way !== undefined)).toBe(true);
  for (const x of kept) expect(told.filter((t) => t.at === x.at && t.kind === x.kind).map((t) => sayTale(t, game.pastimes))).toContain(sayTale({ ...x, w: 0, h: 0, card: 0 }, game.pastimes));
});

test('whoever comes back is told who has waited for them, and with what', () => {
  let nights = 0;
  // Now and then somebody else has learnt it in the night, and nobody had to wait.
  for (let i = 1; i <= 4; i++) {
    const from = withChances(saved('v10-pastime-2'), i);
    const told: Tale[] = [];
    const life = new Ear().watch(game.step(from, { do: 'pass', to: from.now + 11 * 3600 }), 40, (_, t) => told.push(t));
    const [tale] = told.filter((t) => t.kind === 'waited');
    if (!tale) continue;
    nights += 1;
    expect(Number(tale.d.days)).toBeGreaterThan(45);
    expect(where(village(life), tale.d.who)).toBeDefined();
  }
  expect(nights).toBeGreaterThanOrEqual(3);
});

test('a village from before anybody remembered what had been said goes on, and what was told in it is as true as it was', () => {
  const text = readFileSync(new URL('./saves/v10-pastime-2.json', import.meta.url), 'utf8');
  const old = JSON.parse(text).life;
  expect(old.pastimes.hamlet.v).toBe(10);
  expect(old.pastimes.hamlet.s).not.toHaveProperty('told');
  const { life } = read(text, game.pastimes);
  expect(village(life)).toMatchObject({ company: 0, told: {}, gone: {} });
  for (const t of life.lately) {
    expect(t).toEqual(old.lately.find((x: Tale) => x.at === t.at && x.kind === t.kind));
    // Nothing that is only so on some occasions is said of it afterwards.
    if (t.p === 'hamlet') expect(sayTale(t, game.pastimes)).not.toMatch(/undefined/);
  }
  // Whoever was at a stone goes on with it, and reads what is most missed.
  const later = new Ear().watch(life, 20);
  const reader = village(later).people.find((p) => p.at === 'hill' && p.stone);
  expect(reader?.stone).toBe(FINDINGS.find((f) => village(later).lost.includes(f.craft))!.craft);
});

/** Those who live on the shore, as they are spoken of. */
const ANIMALS = ['crab', 'heron', 'swan', 'eel', 'beaver', 'otter'] as const satisfies readonly Kind[];
/** What the shore tells of itself, in which whoever is named has to be there. */
const ABOUT = ['big', 'rain', 'spate', 'broke', 'moved', 'choked', 'full', 'back-again', 'dams', 'slide', 'burrow', 'hatched', 'eats-eel', 'startled', 'back-crab', 'back-heron', 'back-swan', 'back-beaver', 'back-otter'];
/** As above, for the shore. */
const ASHORE: readonly [says: RegExp, so: (s: Tide, d: Tale['d'], before: Tide) => boolean][] = [
  [/There is a door out there|looking at your door/, (s) => s.door !== NONE],
  [/a line on the sand/, (s, _, before) => s.drawn || before.drawn],
  [/has nowhere to put it|has found the way shut/, (s, _, before) => [s, before].some((x) => road(x).some((i) => i >= W && x.water[i]! <= 1))],
  [/The river had stopped already/, (s) => s.choked],
  [/the egg|That egg/, (s, _, before) => (before.folk.swan ? Math.floor(s.t / 96) - before.folk.swan.since < 6 : true)],
  [/the swan is on it again/, (s, _, before) => (s.folk.swan ?? s.past.swan)!.at === before.past.swan!.at],
  [/tied to a tree\. They have both come/, (s) => s.voice.told.rain!.at(-1)! !== undefined && s.voice.told.rain!.filter((x) => x >= 0).length > 3],
  [/^The bucket is empty/, (s, _, before) => s.bucket === '' || before.bucket === ''],
  [/counted the reeds that are left|hardly any reeds left/, (s, _, before) => Math.min(...[s, before].map((x) => x.reeds.filter((n) => n >= 3).length)) < 6],
  [/got out of the time before last/, (s) => s.beds[1] === s.spring],
  [/as far as it can on that side/, (s) => s.spring <= 3 || s.spring >= 8],
  [/the first line that you ever dug/, (s) => s.first[0]! % W === s.spring],
  [/seen from the air/, (s) => !s.folk.swan && s.met.includes('swan')],
  [/nobody stands beside it/, (s) => !s.folk.heron],
  [/turned round on the first/, (s) => !!s.folk.swan && s.folk.swan.at !== s.isle],
  [/The last one is at sea/, (_, __, before) => before.past.swan?.why === 'done'],
  [/stopped unpacking/, (s) => (s.past.swan?.n.drowned ?? 0) >= 2],
  [/more island than there was/, (s, _, before) => s.ground[(s.folk.swan ?? s.past.swan)!.at]! > before.past.swan!.high],
  [/not you, the last time, but a habit/, (_, __, before) => before.past.heron?.hand === false && ['dug', 'heaped'].includes(before.past.heron.why)],
  [/the very place that it left/, (s, _, before) => (s.folk.heron ?? s.past.heron)!.at === before.past.heron?.at],
  // It may have come and gone in the same moment.
  [/knows nothing about another one/, (s, _, before) => (!!(s.folk.heron ?? before.folk.heron) || s.away.heron !== before.away.heron) && before.past.eel?.why === 'eaten'],
  [/It has hatched after all/, (s) => (s.past.swan?.n.drowned ?? 0) > 0],
  [/One more tide, and it would have hatched/, (s, _, before) => Math.floor(s.t / 96) - (before.folk.swan?.since ?? 0) === 5],
];

test.each(['v4-finished', 'v5-second-life-finished', 'v6-three-finished'])('whoever is named on the shore is there, and what is told for one occasion is told on that occasion (%s)', (name) => {
  const met = new Set<RegExp>();
  new Ear('tide', 5).watch(saved(name), 5400, (life, t, was) => {
    const [s, before, text] = [shore(life), shore(was), sayTale(t, game.pastimes)];
    expect(text, `${t.kind} ${JSON.stringify(t.d)}`).toMatch(/^[^@]{8,}$/);
    expect(text, t.kind).not.toMatch(/undefined|NaN/);
    if (ABOUT.includes(t.kind)) for (const kind of ANIMALS) if (new RegExp(`\\b[Tt]he ${kind}\\b`).test(text)) {
      // It may have come and gone in the same moment.
      expect(!!(s.folk[kind] ?? before.folk[kind]) || s.away[kind] !== before.away[kind], `${kind}: ${text}`).toBe(true);
    }
    if (t.d.hut !== undefined) expect([s.folk.folk?.name, before.folk.folk?.name], text).toContain(t.d.hut);
    for (const [says, so] of ASHORE) if (says.test(text)) {
      met.add(says);
      expect(so(s, t.d, before), `tide ${Math.floor(s.t / 96)}: ${text}`).toBe(true);
    }
  });
  expect(met.size).toBeGreaterThan(5);
});

/** The band that has just been, as it was before that. */
const band = (s: Skirmish, before: Skirmish) => before.clans.find((c) => c.banner === s.latest);
const like = (s: Skirmish, d: Tale['d'], trait: string) => s.people.some((p) => p.name === d.who && p.trait === trait);
/** As above, for the candle that has to be kept. */
const AWAY: readonly [says: RegExp, so: (s: Skirmish, d: Tale['d'], before: Skirmish) => boolean][] = [
  [/The goat lives with them now/, (s, _, before) => before.taken.goat === s.latest],
  [/brought word about your soup/, (s, _, before) => before.taken.soup === s.latest],
  [/It was a left one/, (s, _, before) => before.taken.shoes === s.latest],
  [/where the door used to be/, (_, __, before) => !!before.taken.door],
  [/went home with nothing, the last time|had got nowhere on foot/, (s, _, before) => band(s, before)?.last === 'home'],
  [/The last time the ones with/, (s, _, before) => band(s, before)?.last === 'in'],
  [/They knew where it was/, (s) => s.clans.find((c) => c.banner === s.latest)!.wins >= 2],
  [/left shoes have gone with the same ones/, (s, _, before) => before.took.shoes === s.latest],
  [/same ones as last time have come for the soup/, (s, _, before) => before.took.soup === s.latest],
  [/same ones as last time have taken the goat/, (s, _, before) => before.took.goat === s.latest],
  [/has been pushed into the candle again/, (_, d, before) => before.sat === d.who],
  [/the time before, who has moved up/, (_, d, before) => before.sat !== '' && before.sat !== d.who],
  [/has apologised to it/, (s, d) => like(s, d, 'gentle')],
  [/says that it was one step/, (s, d) => like(s, d, 'counts')],
  [/has one shoe left to throw/, (s, d) => !!s.taken.shoes && s.people.some((p) => p.name === d.thrower)],
  [/people for one candle/, (s, d) => { const past = clanOf(s, s.latest as 'boot')!.past!; return ['four', 'five', 'six'].indexOf(String(d.crew)) + 4 === seatsOf(past.people, past.ours, past.taken).length; }],
  [/They closed the door behind them/, (_, __, before) => !before.taken.door],
  [/There is one fewer with/, (s, _, before) => clanOf(s, s.banner)!.line.length === clanOf(before, s.banner)!.line.length - 1],
];

test.each(['v4-pastime-5', 'v5-second-life-finished', 'v7-finished'])('what is told of a visit is so of that visit (%s)', (name) => {
  let met = 0;
  new Ear('skirmish', 1).watch(saved(name), 2400, (life, t, was) => {
    const [s, before, text] = [cloth(life), cloth(was), sayTale(t, game.pastimes)];
    expect(text, `${t.kind} ${JSON.stringify(t.d)}`).toMatch(/^[^@]{8,}$/);
    expect(text, t.kind).not.toMatch(/undefined|NaN/);
    for (const [says, so] of AWAY) if (says.test(text)) {
      met += 1;
      expect(so(s, t.d, before), `raid ${s.raids}: ${text}`).toBe(true);
    }
  });
  expect(met).toBeGreaterThan(3);
});

/** As above, for the table by the road. A tale is told in the middle of a beat, so what it is about can have been there before it or be there after it. */
const seat = (s: Bazaar, before: Bazaar, name: unknown) => [...before.sitters, ...s.sitters].find((x) => x.name === name);
const lay = (s: Bazaar, before: Bazaar, what: unknown) => [...before.table, ...s.table, ...s.deals.filter((d) => d.no > (before.deals.at(-1)?.no ?? 0)).flatMap((d) => [...d.gave, ...d.got].map((kind) => ({ kind })))].some((x) => x && GOODS[x.kind].say === what);
const came = (key: string) => (s: Bazaar, d: Tale['d'], before: Bazaar) => seat(s, before, d.sitter ?? d.who)?.key === key;
/** Whoever has just come may have been seen to already. */
const comes = (s: Bazaar, before: Bazaar, name: unknown) => [...s.guests, ...before.due, ...s.due].find((g) => g.name === name)?.road;
const AT_TABLE: readonly [says: RegExp, so: (s: Bazaar, d: Tale['d'], before: Bazaar) => boolean][] = [
  [/They could have had/, (s, d, before) => lay(s, before, d.had)],
  [/has stopped looking at the road|could have told you that\. They had not|and is still looking at the bend|It is your table/, (s, d, before) => !!seat(s, before, d.sitter)],
  [/begun to sharpen the pencil/, (_, d, before) => before.signs.aim !== '' && !before.signs.wet && !!d.sign],
  [/the cloth is still over it|has taken it along, whatever it was/, (_, d, before) => before.guests.some((g) => g.name === d.who && g.yours === 'cloth')],
  [/still has both of them, and says|with one thing in each hand, and could not wave/, (_, d, before) => before.guests.some((g) => g.name === d.who && !!g.other)],
  [/had an arm round it/, (s, d, before) => !!seat(s, before, String(d.sitter))],
  [/brought .*, which nobody wants any more/, (s, d, before) => [s.dud, before.dud].some((k) => k !== '' && GOODS[k].say === d.has)],
  [/The button went to/, (s, d, before) => [...before.deals, ...s.deals].some((x) => x.who === d.to && x.gave.includes('button'))],
  [/All that lay on the table was spoken for/, (s, d, before) => !!seat(s, before, d.sitter)],
  [/There was mud on the table/, (s, _, before) => [s, before].some((x) => x.table.some((t) => t?.kind === 'mud'))],
  [/next to the button/, (s, _, before) => lay(s, before, 'a button')],
  [/had been waiting for something of the kind/, (s, d, before) => !!seat(s, before, d.sitter)],
  [/who is dead, had tried to hold on/, came('ghost')],
  [/the way a king does/, came('king')],
  [/has tried how that lies in the hand/, came('duel')],
  [/has told the wall about it/, came('birth')],
  [/ticked off/, came('wedding')],
  [/this is how it always begins/, came('siege')],
  [/had as good as packed/, came('voyage')],
  [/in the play somebody/, came('play')],
  [/now there are two of you/, came('apology')],
  [/plenty of time/, came('funeral')],
  [/^It could not wait/, came('birth')],
  [/practising the face/, came('duel')],
  [/The siege has begun, without/, came('siege')],
  [/written it out of the play/, came('play')],
  [/least of all the one whom it was for/, came('funeral')],
  [/the rest of the list/, came('wedding')],
  [/still a king whom nobody can tell/, came('king')],
  [/has given up\. All/, (s, d, before) => seat(s, before, d.who)!.wants.length >= 3],
  [/They had seen .* go to/, (s, d, before) => GOODS[(seat(s, before, d.who)!.lost ?? { kind: 'mud' }).kind].say === d.went],
  [/They will think that you knew/, (s, _, before) => lay(s, before, 'flowers')],
  [/the ground is white/, (s, _, before) => !lay(s, before, 'flowers')],
  [/taken their hats off/, (s, _, before) => [s, before].some((x) => x.table.some((t) => t?.kind === 'smell'))],
  [/There is still some on your table/, (s) => s.table.some((t) => t?.kind === s.dud)],
  [/there already\. Nobody is going to believe/, (s, d, before) => lay(s, before, d.in)],
  [/which nobody would touch only a moment ago/, (s, _, before) => s.rage === before.dud],
  [/you have seen to it that everyone has it/, (s, _, before) => s.dud === before.rage],
  [/Somebody from the town/, (s) => s.roads.includes('town')],
  [/It would have come of/, (s, d, before) => lay(s, before, d.by) && s.known.some((k) => GOODS[k].say === d.by && before.guests.some((g) => g.name === d.who && g.yours && leads(k, g.yours as Quality)))],
  [/whether one has to sit down/, (s, d, before) => !!seat(s, before, d.sitter)],
  [/It is not the same one/, (_, d) => d.first === d.has],
  [/carry things from your table to your table/, (s, d) => s.guests.some((g) => g.name === d.who && g.turns! >= 6)],
  [/came down from the hills for an afternoon/, (s, d, before) => comes(s, before, d.who) === 'hills'],
  [/has come over from the village to pay/, (s, d, before) => comes(s, before, d.who) === 'village'],
  [/^The ring has gone to .* The cow did/, came('cow')],
  [/All that was of any use had gone/, (s, _, before) => [before, s].some((x) => x.table.every((t, i) => !t || !useful(x, t.kind) || !kept(x, i)))],
  [/waited until nobody was at the table/, (s) => s.sitters.length === 0 && s.nap?.over !== ''],
  [/another funeral/, (s) => s.voice.told.mourners![0]! > 1],
  [/asked to look out for|is to be king for|is to fight a duel with|has written that there is nothing/, (s, d) => !s.late.includes(String(d.last))],
  [/The last one came before anything was ready/, (_, d, before) => before.before.birth?.how === 'gone' && before.before.birth.who === d.last],
];

// What somebody is stopped in is told in the same words the first time and long after that, and what is said in the yard has a line for each.
test.each([['bazaar', bazaar, /./], ['statute', statute, /^(?!not-)/], ['cipher', cipher, /^(night|blink|absent|told|stray|dark|light|drowned|blown|burnt|eaten|withered|left|tired|worn|shelf|waited|back|misread|fell|law|order|off|knot|kept-line|grand|dulled)/]] as const)('no two things that are told have a sentence in common (%s)', (_, spec, which) => {
  const said = new Map<string, string>();
  const all = new Proxy({ nth: 9 }, { get: (d, key) => (key === 'nth' ? d.nth : `‹${String(key)}›`) });
  const again: string[] = [];
  for (const [kind, { say }] of Object.entries(spec.tales as Pastime['tales'])) if (which.test(kind)) say.forEach((x, i) => {
    for (const key of new Set(x(all).split(SENTENCES).filter(isLong))) {
      if (said.has(key)) again.push(`${said.get(key)} and ${kind} ${i}: ${key}`);
      said.set(key, `${kind} ${i}`);
    }
  });
  expect(again).toEqual([]);
});

test.each([['bazaar', bazaar], ['statute', statute], ['cipher', cipher]] as const)('what is told without a condition needs no word that a tale from an older save does not have (%s)', (_, spec) => {
  const used = (say: (d: Tale['d']) => string) => {
    const keys = new Set<string>();
    say(new Proxy({} as Tale['d'], { get: (_, key) => { keys.add(String(key)); return 'x'; } }));
    return [...keys].filter((x) => x !== 'nth');
  };
  // One of them is new.
  for (const [kind, { say }] of Object.entries(spec.tales)) if (kind !== 'been') {
    const plain = (say as readonly Telling[]).filter((x) => !x.fits);
    // What there was of it before had two tellings at the most.
    const had = plain.slice(0, 2).flatMap(used);
    for (const x of plain) expect(had, kind).toEqual(expect.arrayContaining(used(x)));
  }
  expect((bazaar.tales.pressed!.say as readonly Telling[]).filter((x) => !x.fits)).toHaveLength(2);
});

test.each(['v4-finished', 'v5-second-life-finished', 'v6-three-finished'])('what is told at the table is so at that table (%s)', (name) => {
  const met = new Set<RegExp>();
  new Ear('bazaar', 4).watch(saved(name), 5400, (life, t, was) => {
    const [s, before, text] = [table(life), table(was), sayTale(t, game.pastimes)];
    expect(text, `${t.kind} ${JSON.stringify(t.d)}`).toMatch(/^[^@]{8,}$/);
    expect(text, t.kind).not.toMatch(/undefined|NaN|[Ff]lowers has|There (is|was) flowers|[Ff]lowers[^.]* (with|taken|has|watched) it[ .]/);
    for (const [says, so] of AT_TABLE) if (says.test(text)) {
      met.add(says);
      expect(so(s, t.d, before), `beat ${s.n}: ${text}`).toBe(true);
    }
  });
  expect(met.size).toBeGreaterThan(name === 'v5-second-life-finished' ? 2 : 15);
});

/** As above, for the board. */
const wants = (s: Statute, before: Statute, name: unknown) => [...before.cast, ...before.last.cast, ...s.last.cast].filter((p) => p.name === name || cap(p.name) === name).map((p) => WANTS[p.want]!);
const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
const ON_BOARD: readonly [says: RegExp, so: (s: Statute, d: Tale['d'], before: Statute) => boolean][] = [
  [/is a child, and the board|how long one goes on being a child|It was a child again/, (s, d, before) => wants(s, before, d.who).some((w) => w.self === 'child')],
  [/has sent a child for|and pointed at .* with the other|was seen behind a tree/, (s, d, before) => wants(s, before, d.who).some((w) => !w.self)],
  [/, or would have\. The board|Nobody had anything against it: /, (s, d, before) => wants(s, before, d.who).some((w) => w.nice)],
  [/Everybody knows that|had been going to do it properly/, (s, d, before) => wants(s, before, d.who).some((w) => !w.nice)],
  [/was told no the last time/, (_, d, before) => before.asked.findLast((x) => x.by === d.who)?.how === 'refused'],
  [/^It worked the last time/, (_, d, before) => before.asked.findLast((x) => x.by === d.who)?.how === 'granted'],
  [/that one line|for a long time, and has then looked at you|and points: |before “.*”, and has asked whether you are doing|There is money on it already/, (s, d) => s.dares.open?.who === d.who],
  [/for the third time, and has bowed|That was three|would like it to be remembered/, (s) => s.customs.some((c) => c.act)],
  [/owed you one\.|because you had asked\./, (_, d, before) => before.sides.open?.help?.who === d.who],
  [/has gone from door to door/, (_, d, before) => before.sides.open?.help?.who === d.who],
  [/They have forgotten that before/, (_, d, before) => before.gone.includes(String(d.what))],
  [/^“.*” (One of y|Y)our habits?.* has said so before/, (_, d, before) => before.said.includes(String(d.what))],
  [/are both having turnips/, (s, d) => s.last.cast.some((p, i) => p.name === d.two && s.saw[i] === 'turnips')],
  [/has gone over the whole board, and this is not on it/, (s) => s.petition === null || s.petition.edit.do === 'law'],
  [/against how it goes/, (s) => s.petition === null || s.petition.edit.do === 'word'],
  [/^You have said no/, (_, __, before) => before.day % 2 === 1],
];
/** And for the yard. */
type InYard = [says: RegExp, so: (s: Cipher, d: Tale['d'], before: Cipher) => boolean];
const THERE: InYard = [/The (cat had heard it|bird knows it by heart|tree is going to think|door has creaked, quite softly|fire nods|wind has carried it out|moon has further)/, (s, d, before) => [s, before].some((x) => x.yard[d.there as 'cat'].n > 0 && (d.there !== 'moon' || x.yard.moon.up))];
const IN_YARD: readonly InYard[] = [
  [/In that time the cat has changed places/, (s, _, before) => [s, before].some((x) => x.yard.cat.n > 0)],
  THERE,
  [/There were five of them/, (s, _, before) => before.shelf.length === 4 || s.shelf.length === 4],
  [/It used to say|has come down from its nail, to make room/, (s, _, before) => before.nails.length > 0 && !s.nails.some((n) => n.id === before.nails[0]!.id)],
];
test.each([['statute', 'v7-finished', 5], ['statute', 'v1-pastime-6', 1], ['cipher', 'v7-finished', 1]] as const)('what is told of the board and of the yard is so at that moment (%s, %s)', (p, name, least) => {
  const met = new Set<RegExp>();
  new Ear(p, 1).watch({ ...saved(name) }, 2400, (life, t, was) => {
    const text = sayTale(t, game.pastimes);
    expect(text, `${t.kind} ${JSON.stringify(t.d)}`).toMatch(/^[^@]{4,}$/);
    expect(text, t.kind).not.toMatch(/undefined|NaN/);
    const check = <S>(all: readonly [RegExp, (s: S, d: Tale['d'], before: S) => boolean][], s: S, before: S) => {
      for (const [says, so] of all) if (says.test(text)) {
        met.add(says);
        expect(so(s, t.d, before), text).toBe(true);
      }
    };
    if (p === 'statute') check(ON_BOARD, board(life), board(was));
    else {
      // Whoever was sent away after it was told, in the same second, was there for it.
      const sent = life.lately.slice(life.lately.indexOf(t) + 1).some((x) => x.at === t.at && x.kind === 'done' && x.d.d === 'go' && x.d.w === t.d.there);
      check(sent ? IN_YARD.filter((x) => x !== THERE) : IN_YARD, yard(life), yard(was));
    }
  });
  expect(met.size).toBeGreaterThan(least);
});

test.each([['bazaar', bazaar], ['statute', statute], ['cipher', cipher]] as const)('there are words for everything that is told (%s)', (id, { tales }) => {
  const folder = new URL(`../src/pastimes/${id}/`, import.meta.url);
  const told = readdirSync(folder).filter((x) => x.endsWith('.ts')).flatMap((x) => [...readFileSync(new URL(x, folder), 'utf8').matchAll(/\b(?:tell|speak|say|next)\((?:s, ctx, )?'([a-z][\w-]*)'/g)].map((m) => m[1]!));
  expect(told.length).toBeGreaterThan(15);
  expect(told.filter((kind) => !(kind in tales))).toEqual([]);
});

test('whoever changes a word for the first time hears what can be done with words, and an old trick has more to it than that it is one', () => {
  const life = structuredClone(saved('v1-pastime-6'));
  Object.assign(board(life), { counts: false, petition: null });
  const [law] = board(life).laws;
  const next = game.step(life, { do: 'deed', p: 'statute', key: 'change', args: { at: `L${law!.id}:thing`, to: law!.thing === 'thing:goose' ? 'thing:duck' : 'thing:goose' } });
  expect(next.lately.map((t) => sayTale(t, game.pastimes)).join(' ')).toMatch(/It can also be said what a word means/);
  // Whoever recites a secret does it again and again.
  const told = new Set<string>();
  new Ear('statute').watch(saved('v7-finished'), 3600, (_, t) => told.add(t.kind));
  expect([...told]).toContain('way-act-recite');
});

test('whoever came for the same thing before is remembered, and what somebody sits there for is read again in the words in which it was told', () => {
  let life = structuredClone(saved('v4-finished'));
  let n = 0;
  for (let i = 0; i < 1000; i++) {
    const { before } = table(life);
    const next = game.step(life, { do: 'pass', to: life.now + 4, here: true, at: 'bazaar' });
    for (const t of next.lately) if (t.at > life.now && t.p === 'bazaar' && t.d.last !== undefined) {
      expect(before[t.kind.split('-')[1]!]).toEqual({ who: t.d.last, how: t.d.how });
      n += 1;
    }
    // Whoever has been buried since has sent somebody to sit there for them.
    for (const { said, name } of table(next).sitters) if (said) expect(bazaar.tales[said.kind]!.say[said.way]!(said.d)).toContain(name.replace(/’s eldest$/, ''));
    life = next;
  }
  expect(n).toBeGreaterThan(1);
});

test('a story in instalments is told in its order, each part once, and only to somebody who is there', () => {
  const s = { voice: newVoice() as Voice, day: 0 };
  const { told, tell } = tongue<typeof s>({ of: (x) => x.voice, day: (x) => x.day, answers: () => false });
  const { hen } = told({ hen: { many: 'hens', say: [() => 'A hen.', ...serial(() => 'One.', () => 'Two.', () => 'Three.')] } });
  const said: string[] = [];
  const at = (now: number, here: boolean) => tell(s, { now, here: here ? now : -9999, again: 0, habit: 0, tell: (_: string, __: number, d: Tale['d'], ___: unknown, how: { way: number; quiet?: true }) => {
    if (!how.quiet) said.push(hen!.say[how.way]!(d));
  } } as unknown as Ctx, 'hen', 5);
  at(0, false);
  for (let i = 1; i <= 3; i++) {
    s.voice.company += 1000;
    at(i, true);
  }
  s.voice.company += 5000;
  at(9, true);
  expect(said).toEqual(['A hen.', 'One.', 'Two.', 'Three.', 'A hen.']);
});

test('whoever was driven off by a hand has not forgotten that when it comes back, and one that a habit drove off knows better', () => {
  const words = (d: Tale['d']) => tide.tales['back-heron']!.say.map((x) => x({ ...d, nth: 2 })).filter((_, i) => (tide.tales['back-heron']!.say[i] as { fits?(d: Tale['d'], b: object): boolean }).fits?.({ ...d }, { nth: 2, since: 9, here: true })).join(' ');
  expect(words({ why: 'dug', hand: 1 })).toMatch(/your hands/);
  expect(words({ why: 'dug' })).toMatch(/a habit of yours/);
  const life = saved('v6-three-finished');
  const s = shore(life);
  s.folk.heron = { at: 6 * W + 5, since: 0, sour: 0, name: 'Somebody', id: 0 };
  s.bucket = '';
  const next = game.step(life, { do: 'deed', p: 'tide', key: 'dig', args: { at: `c${6 * W + 6}` } });
  expect(shore(next).folk.heron).toBeUndefined();
  expect(shore(next).past.heron).toMatchObject({ why: 'dug', hand: true, at: 6 * W + 5 });
  expect(next.lately.findLast((t) => t.kind === 'startled')!.quiet).toBeUndefined();
});

test.each([['bazaar', 'v4-finished', 3], ['statute', 'v7-finished', 1], ['cipher', 'v7-finished', 1], ['tide', 'v4-finished', 2], ['skirmish', 'v5-second-life-finished', 2]] as const)('a save from before pastime %s remembered what it had said goes on, and what was told in it is as true as it was (%s)', (id, name, v) => {
  const text = readFileSync(new URL(`./saves/${name}.json`, import.meta.url), 'utf8');
  const old = JSON.parse(text).life;
  expect(old.pastimes[id].v).toBeLessThanOrEqual(v);
  expect(old.pastimes[id].s).not.toHaveProperty('voice');
  const { life } = read(text, game.pastimes);
  const { voice } = life.pastimes[id]!.s as { voice: Voice };
  // What has happened there is known, and in which words it was told is not.
  expect(voice.company).toBe(0);
  for (const heard of Object.values(voice.told)) expect(heard).toEqual([expect.any(Number), -99]);
  for (const { kind, d, ...t } of [...life.lately, ...life.past.flatMap((x) => x.best)] as Tale[]) if (t.p === id) expect(sayTale({ kind, d, ...t }, game.pastimes)).not.toMatch(/undefined|^$/);
  // Whatever it was told in then, it is told now in words that are always true.
  for (const spec of [bazaar, tide, skirmish, statute, cipher]) for (const [kind, { say }] of Object.entries(spec.tales)) for (const x of say) expect(x({}), kind).toBeTruthy();
  const ear = new Ear(id);
  ear.watch(life, 1200);
  expect(ear.all.length).toBeGreaterThan(5);
});
