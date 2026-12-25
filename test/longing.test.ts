import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { sayTale } from '../src/core/chronicle.ts';
import { createGame } from '../src/core/game.ts';
import { read } from '../src/core/save.ts';
import type { Args, Life } from '../src/core/types.ts';
import { noCoined, type Coin } from '../src/pastimes/cipher/coined.ts';
import { IDEAS } from '../src/pastimes/cipher/ideas.ts';
import { noLonging, sayEnds, sayHas, sayLonging, wants } from '../src/pastimes/cipher/longing.ts';
import { allOf, isKind, PLOTS, sayKind, type Kind } from '../src/pastimes/cipher/plots.ts';
import { cipher, signsOf, type Cipher } from '../src/pastimes/cipher/rules.ts';
import { clause, partsOf, sayIt, signOf, type Clause, type Idea } from '../src/pastimes/cipher/tongue.ts';
import { YARD } from '../src/pastimes/cipher/yard.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';

/** Somebody in the yard would like something for the word that has just been made, and what comes of all that they are given is told in those words. */

const game = createGame(pastimes, twists, rooms);
const of = (life: Life) => life.pastimes.cipher!.s as Cipher;
const altered = (life: Life, change: (s: Cipher) => void): Life => { const twin = structuredClone(life); change(of(twin)); return twin; };
/** A finished yard with everybody in it, in which any two signs can be laid on one another, and no habit has a say. */
const yard = (): Life => {
  const { life } = read(readFileSync(new URL('./saves/v18-pastime-7.json', import.meta.url), 'utf8'), game.pastimes);
  return altered({ ...life, habits: [] }, (s) => {
    for (const w of YARD) Object.assign(s.yard[w], { n: 1, big: 1, awake: true, up: w === 'moon' });
    Object.assign(s, { nails: [], own: null, bed: null, shelf: [] });
    Object.assign(s.coined, { ...noCoined(), step: 2 });
  });
};
const does = (life: Life, key: string, args: Args = {}) => game.step(life, { do: 'deed', p: 'cipher', key, args });
const lay = (life: Life, w: Coin) => does(life, 'lay', { who: `=${partsOf(w).map((x) => signOf(of(life).tongue, x)).join(' ')}` });
const say = (life: Life, c: Clause) => does(life, 'speak', { who: `=${signsOf(of(life), [c]).join(' ')}`, does: 'name', whom: 'none' });
const pass = (life: Life, seconds: number, here = true) => {
  for (const to = life.now + seconds; life.now < to;) life = game.step(life, { do: 'pass', to: Math.min(to, life.now + 3), here, ...(here && { at: 'cipher' }) });
  return life;
};
const told = (life: Life, kind: string) => life.lately.filter((t) => t.p === 'cipher' && t.kind.startsWith(kind)).map((t) => sayTale(t, game.pastimes));
/** Goes on until something is wanted of a hand. */
const until = (life: Life) => { for (let i = 0; i < 40 && !wants(of(life)); i++) life = pass(life, 3); return life; };
const next = (life: Life, but: readonly Idea[] = []) => { const { ask, got } = wants(of(life))!; return allOf(ask.kind).find((w) => !got.includes(w) && !but.includes(w))!; };

test('there are plenty of words for everything that somebody can want, and a plot for each of them to begin with', () => {
  const kinds = [...new Set(Object.values(PLOTS).flatMap(({ opens, asks }) => [...(opens ? [opens] : []), ...asks.map((x) => x.kind)]))] as Kind[];
  for (const kind of kinds) {
    expect(allOf(kind).length, kind).toBeGreaterThan(35);
    // And as many that will not do, or nobody would have to think.
    expect(allOf(kind).length, kind).toBeLessThan(Object.keys(IDEAS).length / 3);
    expect(Object.values(PLOTS).some((x) => x.opens === kind), kind).toBe(true);
    expect(sayKind(kind)).toMatch(/^some/);
  }
  // Each sentence has all of its words, and none of them twice.
  const W = (i: number) => `‹${i}›`;
  for (const [key, { asks, ends }] of Object.entries(PLOTS)) {
    asks.forEach(({ say: x }, i) => expect(x(W, W).match(/‹\d›/g)!.every((n) => Number(n[1]) <= i), key).toBe(true));
    for (const i of [0, 1, 2]) expect(ends(W, W), key).toContain(W(i));
  }
});

test('a word that somebody has made leads to a wish, that to another one, and all of them to an end in which they come up', () => {
  let life = until(lay(yard(), 'cat*water'));
  const { plot, got } = of(life).longing.on!;
  expect(got).toEqual(['cat*water']);
  expect(told(life, 'longs').join(' ')).toMatch(/fish/i);
  // What will not do is refused, and what it comes to happens all the same.
  const { ask } = wants(of(life))!;
  const wrong = (Object.keys(IDEAS) as Idea[]).find((w) => !isKind(w, ask.kind) && w !== 'cat*water')!;
  const no = lay(life, wrong);
  expect(of(no).longing.on!.got).toEqual(got);
  expect(sayLonging(of(no), 'on')!.more).toContain(sayIt(wrong));
  const given: Idea[] = [...got];
  life = no;
  for (const _ of PLOTS[plot]!.asks) {
    const w = next(life, [wrong]);
    given.push(w);
    life = lay(life, w);
    expect(sayLonging(of(life), 'on')!.more).toContain(sayIt(w));
    life = pass(life, 12);
  }
  expect(of(life).longing.on).toBeNull();
  const [end] = told(life, 'ends');
  for (const w of given) expect(end!.toLowerCase()).toContain(sayIt(w));
  expect(sayEnds(of(life))).toEqual([end]);
});

test('more than one word will do, and another one makes another end', () => {
  const start = until(lay(yard(), 'cat*water'));
  const [a, b] = [next(start), next(start, [next(start)])];
  for (const w of [a, b]) expect(of(lay(start, w)).longing.on!.got).toEqual(['cat*water', w]);
  // Also one that has been found long ago, said aloud as the sign that it is by now.
  const known = altered(start, (s) => { s.signs.push(signOf(s.tongue, a)); s.coined.tried.push(a); });
  expect(of(say(known, clause('', a))).longing.on!.got).toEqual(['cat*water', a]);
});

test('what somebody has been given was no guess at a riddle, and what they would not have was one', () => {
  const life = altered(until(lay(yard(), 'cat*water')), (s) => { s.coined.want = { w: 'fall+go', tries: [] }; });
  const w = next(life);
  expect(of(lay(life, w)).coined.want!.tries).toEqual([]);
  const wrong = (Object.keys(IDEAS) as Idea[]).find((x) => !isKind(x, wants(of(life))!.ask.kind))!;
  expect(of(lay(life, wrong)).coined.want!.tries).toEqual([wrong]);
});

/** The moon has all but what only a habit can give it. */
const sleepless = (): Life => altered(yard(), (s) => { s.longing = { ...noLonging(), on: { plot: 'sleepless', got: ['me*sleep', 'grow*cat'], at: s.time, due: true, no: '', tries: 0, own: false, n: 0, last: -99 } }; });
test('what is not to come from the player’s own mouth is a matter for a habit, or for an order on a nail', () => {
  let life = pass(sleepless(), 12);
  expect(of(life).longing.habit).toMatchObject({ plot: 'sleepless', due: false });
  // By hand it does not count, and the page says so.
  life = lay(life, 'me*sing');
  expect(of(life).longing.habit).toMatchObject({ n: 0, own: true });
  expect(sayLonging(of(life), 'habit')!.more).toMatch(/hum.*it was you/);
  const args = { who: `=${partsOf('me*sing').map((x) => signOf(of(life).tongue, x)).join(' ')}` };
  let asked = game.step({ ...life, ennui: 100, wonder: 400 }, { do: 'write', habit: { name: 'x', when: { p: 'cipher', key: 'gone' }, ifs: [], dos: [{ p: 'cipher', key: 'lay', args }] } });
  for (let i = 0; i < 3; i++) {
    asked = altered(asked, (s) => Object.assign(s.yard.bird, { n: 1, awake: true }));
    asked = altered(pass(asked, 33), (s) => { s.nails = [{ id: 900, row: signsOf(s, [clause('cat', 'go')]), says: { when: clause('cat', 'go'), all: [clause('bird', 'go')], stray: [] }, n: 0 }]; s.yard.cat.n = 1; });
    asked = say(asked, clause('cat', 'go'));
  }
  expect(of(asked).longing.habit).toMatchObject({ due: true, got: ['me*sleep', 'grow*cat', 'me*sing'] });
  expect(told(pass(asked, 12), 'ends').join(' ')).toMatch(/third “hum”/);
  // An order says it without anybody thinking of it as well.
  const nailed = altered(life, (s) => { s.nails = [{ id: 901, row: signsOf(s, [clause('bird', 'go')]), says: { when: clause('bird', 'go'), all: [clause('', 'me*sing')], stray: [] }, n: 0 }]; });
  expect(of(say(nailed, clause('bird', 'go'))).longing.habit!.n).toBe(1);
});

test('while somebody waits for a habit somebody else can want something, and whoever gets nothing gives it up', () => {
  let life = until(lay(pass(sleepless(), 60), 'cat*water'));
  expect(of(life).longing.habit).not.toBeNull();
  expect(PLOTS[of(life).longing.on!.plot]!.asks.every((x) => !x.times)).toBe(true);
  life = pass(life, 400);
  expect(of(life).longing.on).toBeNull();
  expect(of(life).longing.habit).not.toBeNull();
  expect(of(life).longing.ended).toEqual([]);
});

test('whoever has been given something is busy with it and leaves the others alone, until they have had enough and would take anything else', () => {
  const stalks = (has: Cipher['longing']['has']) => {
    let life = altered(yard(), (s) => { s.longing.has = has; });
    for (let i = 0; i < 12; i++) life = pass(altered(life, (s) => { Object.assign(s.yard.cat, { n: 1, awake: true, up: false }); Object.assign(s.yard.bird, { up: false, awake: true }); }), 3);
    return of(life);
  };
  expect(stalks({}).yard.bird.n).toBe(0);
  const s = stalks({ cat: { w: 'cat*water', left: 1 } });
  expect(s.yard.bird.n).toBe(1);
  expect(sayHas(s)).toEqual(['The cat has had enough of “fish”, and would take anything else.']);
  const enough = altered(yard(), (x) => { x.longing.has = { cat: { w: 'cat*water', left: 0 } }; });
  expect(of(lay(enough, 'cat*water')).longing.has.cat!.left).toBe(0);
  expect(of(lay(enough, 'wind*bird')).longing.has.cat).toEqual({ w: 'wind*bird', left: 3 });
});

/** An order that brings everybody back whenever anybody goes, the last time before it loses a sign, at a moment at which that is `lost`. */
const frays = (lost: 'come' | 'then'): Life => {
  for (let k = 0; k < 60; k++) {
    const life = altered({ ...yard(), now: yard().now + k }, (s) => {
      const says = { when: clause('', 'go'), all: [clause('', 'come')], stray: [] };
      s.nails = [{ id: 900, row: [...signsOf(s, [says.when]), s.tongue.signs.then, ...signsOf(s, says.all)], says, n: 15 }];
    });
    const after = say({ ...life, here: life.now }, clause('bird', 'go'));
    if (of(after).broken && !of(after).broken!.now.includes(of(after).tongue.signs[lost])) return after;
  }
  throw new Error('it never lost that');
};
test('an order that has lost a sign is seen, and one press puts it back together with all whom the rest of it has sent away', () => {
  const life = frays('come');
  expect(YARD.filter((w) => of(life).yard[w].n > 0)).toEqual([]);
  expect(of(life).nails).toEqual([]);
  expect(told(life, 'fell').join(' ')).toMatch(/let everything come.*what is left of it says: Let everything go/);
  const mended = does(life, 'mend');
  expect(YARD.filter((w) => of(mended).yard[w].n > 0)).toEqual([...YARD]);
  expect(of(mended).nails).toMatchObject([{ id: 900, n: 0 }]);
  expect(of(mended).nails[0]!.row).toHaveLength(3);
  expect(of(mended).broken).toBeNull();
  // Nobody has to: after ten minutes nobody minds any more.
  expect(of(pass(life, 610)).broken).toBeNull();
});

test('an order that is put back wakes whom it had sent to sleep, and hangs there once, also where all the nails are taken', () => {
  const law = (words: Clause, id: number) => (s: Cipher) => ({ id, row: signsOf(s, [words]), says: { all: [words], stray: [] }, n: 0 });
  const asleep = altered(yard(), (s) => {
    Object.assign(s.yard.fire, { awake: false });
    const nail = law(clause('fire', 'sleep', '', { not: true }), 900)(s);
    s.broken = { nail, now: signsOf(s, [clause('fire', 'sleep')]), at: s.time, were: { fire: { n: 1, big: 1, up: false, awake: true } } };
    s.nails = (['cat', 'bird', 'tree'] as const).map((w, i) => law(clause(w, 'go', '', { not: true }), 901 + i)(s));
  });
  const life = does(asleep, 'mend');
  expect(of(life).yard.fire.awake).toBe(true);
  expect(of(life).nails.map((x) => x.id)).toEqual([900, 902, 903]);
  // Whoever had said it again meanwhile has it once.
  const twice = does(altered(asleep, (s) => { s.nails = [{ ...s.broken!.nail, id: 904 }]; }), 'mend');
  expect(of(twice).nails.map((x) => x.id)).toEqual([900]);
});

test('somebody of whom nobody has heard yet wants nothing', () => {
  const early = altered(yard(), (s) => { s.words = s.words.filter((w) => w !== 'moon'); });
  // Nothing but the moon would like to begin with somewhere to lie.
  for (let k = 0; k < 12; k++) {
    const { on } = of(pass(lay({ ...early, seed: early.seed + k }, 'sleep*tree'), 15)).longing;
    expect(on && PLOTS[on.plot]!.who).not.toBe('moon');
  }
});

test('a habit can put it back in the moment in which it falls off', () => {
  const card = { name: 'x', when: { p: 'cipher', key: 'frayed' }, ifs: [], dos: [{ p: 'cipher', key: 'mend', args: {} }] };
  // Whoever has seen that once has words for it.
  const { now, firsts } = frays('come');
  const before = altered({ ...yard(), now, here: now, firsts }, (s) => {
    const says = { when: clause('', 'go'), all: [clause('', 'come')], stray: [] };
    s.nails = [{ id: 900, row: [...signsOf(s, [says.when]), s.tongue.signs.then, ...signsOf(s, says.all)], says, n: 15 }];
  });
  const life = say(game.step({ ...before, ennui: 100, wonder: 400 }, { do: 'write', habit: card }), clause('bird', 'go'));
  expect(of(life).nails).toMatchObject([{ id: 900, n: 0 }]);
  expect(YARD.every((w) => of(life).yard[w].n > 0)).toBe(true);
});

test('that a new word brings no more ennui is said with the first that does not, and once', () => {
  let life: Life = { ...pass(yard(), 3), ennui: 0, known: {} };
  const first = (Object.keys(IDEAS) as Idea[]).filter((w) => !(`rule:cipher.word-${w}` in life.firsts) && !['fire', 'moon'].some((x) => w.includes(x)));
  Object.assign((life.pastimes.ember!.s as { end: object }).end, { open: 1, put: true, takes: 90, told: 0 });
  Object.assign(life.pastimes.ember!.s as object, { kind: '' });
  const said: number[] = [];
  // Four minutes, in which one pays again each minute.
  for (let i = 0; i < 40; i++) {
    const was = life.lately.at(-1);
    life = lay(life, first[i]!);
    if (life.lately.slice(life.lately.lastIndexOf(was!) + 1).some((t) => /there is no ennui in new words/.test(sayTale(t, game.pastimes)))) said.push(i);
    life = pass(life, 6);
  }
  expect(said).toEqual([5]);
});

test('what somebody has said is taken note of before whatever follows on it', () => {
  // The order is about one half of the word, and says one of its own.
  const life = altered(yard(), (s) => {
    s.heard = [];
    s.nails = [{ id: 900, row: [], says: { when: clause('cat', 'go'), all: [clause('', 'me*sing')], stray: [] }, n: 0 }];
  });
  expect(of(say(altered(life, (s) => { s.signs.push(signOf(s.tongue, 'go+come')); }), clause('cat', 'go+come'))).heard.map((x) => x.w)).toEqual(['go+come']);
});

test('a save from before there was any of this goes on, with nothing wanted and no order broken', () => {
  const text = readFileSync(new URL('./saves/v20-pastimes-2-6-and-8.json', import.meta.url), 'utf8');
  expect(JSON.parse(text).life.pastimes.cipher.s).not.toHaveProperty('longing');
  const { life } = read(text, game.pastimes);
  expect(life.pastimes.cipher!.v).toBe(cipher.v);
  expect(of(life)).toMatchObject({ longing: noLonging(), broken: null, coined: { pays: -1, spent: -1 } });
  expect(sayEnds(of(pass(life, 60)))).toEqual([]);
});
