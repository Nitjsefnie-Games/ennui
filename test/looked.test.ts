import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { createGame } from '../src/core/game.ts';
import { mix } from '../src/core/rand.ts';
import { read, write } from '../src/core/save.ts';
import type { Life, Pastime } from '../src/core/types.ts';
import { GOODS, type Quality } from '../src/pastimes/bazaar/goods.ts';
import { isWay } from '../src/pastimes/bazaar/yours.ts';
import { leads, type Bazaar } from '../src/pastimes/bazaar/rules.ts';
import type { Cipher } from '../src/pastimes/cipher/rules.ts';
import { clause, wordsOf, signOf } from '../src/pastimes/cipher/tongue.ts';
import { pastimes } from '../src/pastimes/index.ts';
import type { Statute } from '../src/pastimes/statute/rules.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';
import { Session } from '../src/ui/session.ts';

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

/** What somebody who looks at a finished pastime changes there, and what they do not change for the others. */

const [QUICK, SLOW, HOUR] = [20, 120, 3600];
interface Mill { days: number }
const mill: Pastime<Mill> = {
  id: 'mill', no: 1, name: 'Mill', v: 1, begin: () => ({ days: 0 }), beats: { looked: QUICK, folded: SLOW },
  beat(s, ctx) {
    s.days += 1;
    if (ctx.counts(SLOW)) ctx.send('flour', 1);
    return ctx.folded && !ctx.looked ? SLOW : QUICK;
  },
  signals: {}, senses: {}, deeds: {}, tales: {},
};
const barn: Pastime<{ flour: number }> = {
  id: 'barn', no: 2, name: 'Barn', v: 1, begin: () => ({ flour: 0 }), beat: () => 7, takes: { flour: (s, n) => { s.flour += n; } },
  signals: {}, senses: {}, deeds: {}, tales: {},
};
const game = createGame([mill, barn] as unknown as Pastime[]);
const start = ((life) => game.step({ ...life, pastimes: { ...life.pastimes, mill: { ...life.pastimes.mill!, folded: true } } }, { do: 'return' }))(game.begin(1));
const days = (l: Life) => (l.pastimes.mill!.s as Mill).days;
const flour = (l: Life) => (l.pastimes.barn!.s as { flour: number }).flour;
const pass = (life: Life, seconds: number, at?: string) => game.step(life, { do: 'pass', to: life.now + seconds, here: at !== undefined, ...(at && { at }) });
/** Two pages, or a page and nobody there, turn about, each for so many seconds. */
function turning(seconds: number, ...pages: { at?: string; for: number }[]): Life {
  let life = start;
  const end = start.now + seconds;
  for (let i = 0; life.now < end; i++) {
    const page = pages[i % pages.length]!;
    life = pass(life, Math.min(page.for, end - life.now), page.at);
  }
  return life;
}

test('a finished place goes at its own pace while it is looked at, and slowly when it is not', () => {
  const [alone, elsewhere, looked] = [pass(start, HOUR), pass(start, HOUR, 'barn'), pass(start, HOUR, 'mill')];
  expect(days(alone) - days(start)).toBe(HOUR / SLOW);
  expect(days(elsewhere)).toBe(days(alone));
  expect(days(looked) - days(start)).toBeGreaterThanOrEqual(HOUR / QUICK - 1);
  expect(days(pass(looked, HOUR)) - days(looked)).toBeLessThanOrEqual(HOUR / SLOW + 1);
  // Whoever turns to it does not sit through the rest of a slow beat.
  const before = pass(start, 30);
  expect(days(pass(before, QUICK, 'mill'))).toBeGreaterThan(days(before));
});

test('what a place sends to the others is as much whether or not somebody looks at it', () => {
  for (const hours of [1, 10]) {
    const plain = flour(pass(start, hours * HOUR));
    expect(plain).toBe((hours * HOUR) / SLOW);
    const ways = [pass(start, hours * HOUR, 'mill'), ...[1, 3, 19, 21, 50, 119, 121].flatMap((n) =>
      [turning(hours * HOUR, { at: 'mill', for: n }, { at: 'barn', for: n }), turning(hours * HOUR, { at: 'mill', for: n }, { for: 3 * n })]),
      // Looks that fall between two rounds, and are over before either.
      turning(hours * HOUR, { for: 20 }, { at: 'mill', for: 15 }, { for: 10 }), turning(hours * HOUR, { at: 'barn', for: 30 }, { at: 'mill', for: 15 })];
    for (const way of ways) {
      expect(flour(way)).toBeLessThanOrEqual(plain + 1);
      expect(flour(way)).toBeGreaterThanOrEqual(plain - 2);
    }
  }
});

test('a look between two rounds brings no more of them to the others, wherever it falls', () => {
  for (const lead of [0, 5, 20, 47, 80, 110]) {
    let life = pass(start, lead, 'barn');
    while (life.now < start.now + HOUR) life = pass(pass(life, 15, 'mill'), 30, 'barn');
    expect(flour(life), `after ${lead} seconds`).toBeLessThanOrEqual(Math.floor((life.now - start.now) / SLOW) + 2);
  }
});

test('going back and forth between pages gains nothing over staying on one', () => {
  const stayed = days(pass(start, HOUR, 'mill'));
  for (const n of [1, 2, 5, 19, 20, 21, 60]) for (const m of [1, 7, 60]) expect(days(turning(HOUR, { at: 'mill', for: n }, { at: 'barn', for: m }))).toBeLessThanOrEqual(stayed);
});

test('whoever comes back to a page after an absence waits for a whole quick beat at most', () => {
  const long = { ...start, pastimes: { ...start.pastimes, mill: { ...start.pastimes.mill!, next: start.now + 4 * SLOW } } };
  expect(days(pass(long, QUICK, 'mill'))).toBe(days(start) + 1);
});

test('watching a page in small steps gives the same life as in one', () => {
  let small = start;
  while (small.now < start.now + HOUR) small = pass(small, 1, 'mill');
  expect(small).toEqual(pass(start, HOUR, 'mill'));
});

test('an old life opens with nobody looking at any page', () => {
  const all = createGame(pastimes, twists, rooms);
  const { life } = read(readFileSync(new URL('./saves/v6-three-finished.json', import.meta.url), 'utf8'), all.pastimes);
  expect(life.at).toBe('');
  expect(Object.values(life.pastimes).filter((p) => p.folded)).toHaveLength(3);
  expect(all.step(life, { do: 'pass', to: life.now + 60, here: true, at: 'hamlet' }).at).toBe('hamlet');
});

test('a page that nobody has touched for ten minutes is looked at by nobody', () => {
  vi.useFakeTimers({ now: 1e12, toFake: ['Date'] });
  const kept = new Map([['ennui', write({ wall: 1e12, life: start })]]);
  vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => kept.set(k, v) });
  const session = new Session(game);
  session.page = 'mill';
  const wait = (seconds: number) => { for (let i = 0; i < seconds; i++) { vi.advanceTimersByTime(1000); session.catchUp(); } };
  wait(599);
  expect(session.life.at).toBe('mill');
  wait(1);
  expect(session.life.at).toBe('');
  const left = session.life;
  wait(HOUR);
  expect(session.life).toEqual(pass(left, HOUR));
  session.stir();
  wait(1);
  expect(session.life.at).toBe('mill');
});

/** Seconds of a round nobody looks at, and how much of one kind a round can send. */
const FINISHED: Record<string, { round: number; most: number }> = { hamlet: { round: 120, most: 1 }, bazaar: { round: 180, most: 1 }, skirmish: { round: 14_400, most: 1 }, statute: { round: 14_400, most: 8 }, cipher: { round: 3600, most: 3 } };
describe.each(Object.entries(FINISHED))('%s, once it is finished,', (id, { round, most }) => {
  const sent: string[] = [];
  const heard: number[] = [];
  const ear: Pastime<object> = {
    id: 'ear', no: 90, name: 'Ear', v: 1, begin: () => ({}), beat: () => 60, signals: {}, senses: {}, deeds: {}, tales: {},
    takes: Object.fromEntries(['blow', 'tallow'].map((key) => [key, () => { sent.push(key); }])),
  };
  const spec = pastimes.find((p) => p.id === id)!;
  const lone = createGame([{ ...spec, later: false }, ear as unknown as Pastime]);
  let done = lone.begin(3);
  // A hand that does something it can do, chosen by lot, every few seconds.
  for (let i = 0; i < 300; i++) {
    done = lone.step(done, { do: 'pass', to: done.now + 1 + (mix(3, i) % 9), here: true, at: id });
    const offers = lone.offers(done);
    const pick = offers[mix(3, i, 1) % Math.max(1, offers.length)];
    if (pick) done = lone.step(done, { do: 'deed', ...pick });
  }
  done = lone.step({ ...done, deal: [id, 'ear'], pastimes: { ...done.pastimes, [id]: { ...done.pastimes[id]!, folded: true } } }, { do: 'leave' });
  done = lone.step(done, { do: 'pass', to: done.now + 6 * HOUR });
  done = lone.step({ ...done, pastimes: { ...done.pastimes, ear: { v: 1, opened: 0, folded: false, next: done.now + 1, s: {} } } }, { do: 'return' });
  // Where somebody has asked for something the day waits for an answer.
  for (const key of ['hear', 'refuse']) done = lone.step(done, { do: 'deed', p: id, key });
  const live = (seconds: number, at?: string) => {
    [sent.length, heard.length] = [0, 0];
    const hear = (when: number, p: string) => { if (p === id) heard.push(when - done.now); };
    return lone.step(done, { do: 'pass', to: done.now + seconds, here: at !== undefined, ...(at && { at }) }, { call: () => {}, tale: (t) => hear(t.at, t.p), signal: hear });
  };

  test('is awake for whoever looks', () => {
    live(600, id);
    expect(heard[0]).toBeLessThanOrEqual(30);
    expect(heard.length).toBeGreaterThanOrEqual(8);
  });

  test('sends the others no more for being looked at, and no less', () => {
    // A village that nobody looks after forgets how to make candles, and does so sooner the more days it lives.
    const short = id === 'hamlet' ? 600 : 48 * HOUR;
    live(short);
    const plain = sent.length;
    live(short, id);
    expect(sent.length, `against ${plain}`).toBeGreaterThanOrEqual(Math.floor(plain / 3));
    for (const at of [id, 'ear', undefined]) {
      live(48 * HOUR, at);
      for (const key of ['blow', 'tallow']) expect(sent.filter((x) => x === key).length, `${key}, looking at ${at}`).toBeLessThanOrEqual(((48 * HOUR) / round + 1) * most);
    }
    // Looking in for a moment, over and over.
    sent.length = 0;
    for (let life = done, i = 0; life.now < done.now + 24 * HOUR; i++) life = lone.step(life, { do: 'pass', to: life.now + (i % 2 === 0 ? 30 : 15), here: true, at: i % 2 === 0 ? 'ear' : id });
    for (const key of ['blow', 'tallow']) expect(sent.filter((x) => x === key).length, `${key}, looking in`).toBeLessThanOrEqual(((24 * HOUR) / round + 1) * most);
  });
});

test('in pastime 7, once it is finished, habits leave a stone to whoever looks, for a while, and to nobody else', () => {
  const lone = createGame([{ ...pastimes.find((p) => p.id === 'cipher')!, later: false }]);
  const bed = (l: Life) => (l.pastimes.cipher!.s as Cipher).bed;
  const watch = (life: Life, at?: string) => lone.step(life, { do: 'pass', to: life.now + 3, here: true, ...(at && { at }) });
  let back = lone.begin(3);
  for (let i = 0; i < 400; i++) {
    back = watch(back, 'cipher');
    if (bed(back)) back = lone.step(back, { do: 'deed', p: 'cipher', key: 'say' });
  }
  back = { ...back, pastimes: { cipher: { ...back.pastimes.cipher!, folded: true } } };
  const until = (life: Life, is: (l: Life) => boolean, at?: string) => { for (let i = 0; i < 200 && !is(life); i++) life = watch(life, at); return life; };
  const cut = until(back, (l) => !!bed(l)?.yours, 'cipher');
  expect(bed(cut)?.news).toBe(true);
  expect(until(cut, (l) => !bed(l)?.yours, 'cipher').now - cut.now).toBeLessThanOrEqual(60);
  // Turned away from, it is a stone like any other by the next slow beat.
  expect(bed(lone.step(cut, { do: 'pass', to: cut.now + 1800, here: true }))?.yours).toBeUndefined();
});

const all = createGame(pastimes, twists, rooms);
const old = (name: string) => all.step(read(readFileSync(new URL(`./saves/${name}.json`, import.meta.url), 'utf8'), all.pastimes).life, { do: 'return' });
const on = (life: Life, seconds: number, at: string) => all.step(life, { do: 'pass', to: life.now + seconds, here: true, at });

test('what a hand calls for counts in full: each morning in pastime 6 that it does not wait for', () => {
  const blown = (life: Life) => life.story.counts['statute.snuffed'] ?? 0;
  const before = on(old('v7-finished'), 60, 'statute');
  const s = before.pastimes.statute!.s as Statute;
  // One law, and everybody lies awake because of the candle.
  s.laws = s.laws.slice(0, 1);
  s.amends = [];
  for (const p of s.cast) Object.assign(p, { want: 'dark', since: s.day });
  before.habits = [];
  let hand = before;
  for (let i = 0; i < 60; i++) hand = on(all.step(hand, { do: 'deed', p: 'statute', key: 'morning' }), 10, 'statute');
  expect(blown(hand) - blown(before)).toBeGreaterThan(blown(on(before, hand.now - before.now, 'statute')) - blown(before) + 3);
});

test('what a hand says in pastime 7 is heard by the candle, and so is an order that it sets off', () => {
  const life = on(old('v7-finished'), 60, 'cipher');
  const s = life.pastimes.cipher!.s as Cipher;
  s.idle = true;
  Object.assign(s.yard.fire, { n: 1, big: 1, up: false, awake: true });
  Object.assign(s.yard.cat, { n: 1, big: 1, up: false, awake: true });
  s.gloss = { ...s.gloss, [s.tongue.signs.cat]: 'cat', [s.tongue.signs.sing]: 'sing' };
  s.nails = [{ id: 9999, row: [s.tongue.signs.cat], says: { when: clause('cat', 'sing'), all: [clause('fire', 'sleep')], stray: [] }, n: 0 }];
  life.habits = [];
  Object.assign(life.pastimes.ember!.s as object, { lit: true });
  const row = wordsOf(clause('cat', 'sing'), s.tongue).map((w) => signOf(s.tongue, w)).join(' ');
  const said = all.step(life, { do: 'deed', p: 'cipher', key: 'speak', args: { who: `=${row}`, does: 'name', whom: 'none' } });
  expect((said.pastimes.cipher!.s as Cipher).yard.fire.awake).toBe(false);
  expect((said.pastimes.ember!.s as { lit: boolean }).lit).toBe(false);
});

test('a habit written elsewhere hears of whoever sits in pastime 3 when somebody goes and looks', () => {
  const sits = (l: Life) => (l.pastimes.bazaar!.s as { sitters: unknown[] }).sitters.length > 0;
  let life = old('v6-three-finished');
  for (let i = 0; i < 400 && !sits(life); i++) life = on(life, 10, 'bazaar');
  expect(sits(life)).toBe(true);
  life = on(life, 1, 'ember');
  const draft = { name: 'x', when: { p: 'bazaar', key: 'sits' }, ifs: [], dos: [{ p: 'ember', key: 'trim', args: {} }] };
  life = all.step({ ...life, ennui: 100, wonder: 1000 }, { do: 'write', habit: draft });
  const { id } = life.habits.find((h) => h.name === 'x')!;
  const heard = (l: Life) => l.habits.find((h) => h.id === id)!.heard;
  const later = on(life, 60, 'ember');
  expect(heard(later)).toBe(0);
  expect(heard(on(later, 8, 'bazaar'))).toBeGreaterThan(0);
});

test('raiders in pastime 5 who only came because somebody was looking light the candle again, each time', () => {
  const told: string[] = [];
  let life = old('v4-finished');
  const five = pastimes.find((p) => p.id === 'skirmish')!;
  for (let i = 0; i < 300 && !life.pastimes.skirmish; i++) life = on(life, 10, 'tide');
  life.habits = life.habits.filter((h) => h.when.p !== 'skirmish');
  life.pastimes.skirmish!.folded = true;
  all.step(life, { do: 'pass', to: life.now + HOUR, here: true, at: 'skirmish' }, { call: () => {}, tale: (t) => { if (t.p === 'skirmish') told.push(t.kind); } });
  const lost = told.filter((k) => ['blown', 'knocked', 'rolled', 'shot'].includes(k)).length;
  expect(five.tales['lit-again']).toBeDefined();
  expect(lost).toBeGreaterThan(3);
  expect(told.filter((k) => k === 'lit-again').length).toBeGreaterThanOrEqual(lost - 3);
});

describe('in pastime 3, once it is finished, somebody comes now and then who deals with nobody but the player,', () => {
  const table = (l: Life) => l.pastimes.bazaar!.s as Bazaar;
  const theirs = (l: Life) => table(l).guests.find((g) => g.yours);
  let life = old('v6-three-finished');
  // The others of that kind have something under a cloth, or two things: `bazaar.test.ts` has those.
  for (let i = 0; i < 300 && (!theirs(life) || isWay(theirs(life)!.yours)); i++) life = on(life, 4, 'bazaar');
  const who = theirs(life)!;
  const lies = (l: Life) => table(l).table.flatMap((t) => (t ? [t.kind] : []));
  const told = (l: Life, kind: string) => l.story.counts[`bazaar.${kind}`] ?? 0;

  test('who has to think about what comes of what, and is left alone by habits, with what would do', () => {
    let l = life;
    while (theirs(l)?.id === who.id) {
      expect(lies(l).some((k) => leads(k, who.yours as Quality))).toBe(true);
      expect(table(l).guests.filter((g) => g.yours)).toHaveLength(1);
      l = on(l, 4, 'bazaar');
    }
    expect(l.now - life.now).toBeGreaterThanOrEqual(40);
    expect(lies(life).some((k) => GOODS[k].then && !leads(k, who.yours as Quality))).toBe(true);
  });

  test('and is back soon, with thanks if it was the right thing, and without a reproach if it was not', () => {
    for (const right of [true, false]) {
      const give = lies(life).find((k) => leads(k, who.yours as Quality) === right)!;
      const given = all.step(life, { do: 'deed', p: 'bazaar', key: 'swap', args: { give, who: `g${who.id}` } });
      expect(table(given).word).toBe(table(life).word);
      const later = on(given, 24, 'bazaar');
      expect([told(later, 'sought-yes'), told(later, 'sought-no')]).toEqual(right ? [1, 0] : [0, 1]);
      // What they leave is not given away before a hand has seen it.
      const gifts = (l: Life) => table(l).table.filter((t) => t?.gift && t.since > table(given).n).length;
      expect([gifts(later), gifts(on(later, 20, 'bazaar'))]).toEqual(right ? [1, 1] : [0, 0]);
      // Whoever looks elsewhere meanwhile has not missed them: they come once somebody is there to be shown it.
      const away = on(given, 400, 'hamlet');
      expect(told(away, 'sought-yes') + told(away, 'sought-no')).toBe(0);
      const back = on(away, 60, 'bazaar');
      expect(told(back, 'sought-yes') + told(back, 'sought-no')).toBe(1);
    }
  });

  test('and what they leave waits for a hand, also when somebody who sits there needs nothing else, and goes to them after that', () => {
    const give = lies(life).find((k) => leads(k, who.yours as Quality))!;
    let l = on(all.step(life, { do: 'deed', p: 'bazaar', key: 'swap', args: { give, who: `g${who.id}` } }), 24, 'bazaar');
    const gift = table(l).table.find((t) => t?.gift)!.kind;
    table(l).sitters = [{ id: 9999, key: 'voyage', name: 'Hew', road: 'village', since: table(l).n - 5, seen: true, wants: [gift], till: table(l).n + 4, ready: false }];
    l.habits = [];
    l = all.step({ ...l, ennui: 100, wonder: 1000 }, { do: 'write', habit: { name: 'x', when: { p: 'bazaar', key: 'ready' }, ifs: [], dos: [{ p: 'bazaar', key: 'hand', args: { who: '@any' } }] } });
    const sits = (x: Life) => table(x).sitters.some((y) => y.id === 9999);
    const soon = on(l, 28, 'bazaar');
    expect([sits(soon), table(soon).table.some((t) => t?.gift)]).toEqual([true, true]);
    const later = on(soon, 150, 'bazaar');
    expect([sits(later), told(later, 'gaveup') - told(l, 'gaveup')]).toEqual([false, 0]);
  });

  test('and is never somebody who has come to pay what they owe', () => {
    const l = structuredClone(on(life, 100, 'hamlet'));
    const s = table(l);
    s.guests = [];
    delete s.sought;
    s.table = s.table.map((t, i) => t ?? { kind: i % 2 === 0 ? 'egg' : 'wool', since: s.n });
    s.due = [{ id: 9998, name: 'Hew', road: 'village', at: s.n, because: '', owes: 'egg', found: '', pressed: true }];
    l.habits = [];
    const seen = new Map<string, Bazaar['guests'][number]>();
    let now = l;
    for (let i = 0; i < 12; i++) {
      now = on(now, 4, 'bazaar');
      for (const g of table(now).guests) seen.set(g.name, g);
    }
    expect([...seen.values()].some((g) => g.yours)).toBe(true);
    expect(seen.get('Hew')).toMatchObject({ want: 'any' });
    expect(seen.get('Hew')!.yours).toBeUndefined();
    expect(seen.get('Hew')!.has).not.toBe('');
  });

  test('and holds it when there is no room for it, until something has made way', () => {
    const give = lies(life).find((k) => leads(k, who.yours as Quality))!;
    const full = structuredClone(life);
    full.habits = [];
    const s = table(full);
    s.guests = s.guests.filter((g) => g.yours);
    s.table = s.table.map((t) => (t && GOODS[t.kind].then ? t : { kind: 'needle', since: s.n }));
    const later = on(all.step(full, { do: 'deed', p: 'bazaar', key: 'swap', args: { give, who: `g${who.id}` } }), 24, 'bazaar');
    expect([told(later, 'sought-yes'), told(later, 'sought-waits')]).toEqual([0, 1]);
    const [gift] = table(later).gifts;
    expect(gift).toMatchObject({ who: who.name });
    // It is there still after minutes, and any thing can be put on the road for it, also by somebody who has never thought of the road.
    const much = structuredClone(on(later, 300, 'bazaar'));
    delete table(much).past.drop;
    const what = lies(much)[0]!;
    const room = all.step(much, { do: 'deed', p: 'bazaar', key: 'drop', args: { what } });
    expect(table(room).gifts).toEqual([]);
    expect(table(room).table.filter((t) => t?.kind === gift!.kind && t.gift)).toHaveLength(1);
  });

  test('and whoever is there waits for somebody who looks elsewhere, and nobody else of that kind comes meanwhile', () => {
    let l = on(life, 200, 'hamlet');
    for (let i = 0; i < 100; i++) {
      expect(table(l).guests.flatMap((g) => (g.yours ? [g.id] : []))).toEqual([who.id]);
      l = on(l, 20, 'hamlet');
    }
    // And they are there still when somebody is back, for as long as anybody would be.
    expect(theirs(on(l, 40, 'bazaar'))?.id).toBe(who.id);
  });
});
