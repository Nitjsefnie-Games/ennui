import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { createGame } from '../src/core/game.ts';
import { read } from '../src/core/save.ts';
import type { Args, Habit, Life, Pastime } from '../src/core/types.ts';
import { GOODS } from '../src/pastimes/bazaar/goods.ts';
import { PLACES, sayCarved, sayFloor } from '../src/pastimes/cipher/below.ts';
import { alike, inFewWords } from '../src/pastimes/cipher/carved.ts';
import { hint } from '../src/pastimes/cipher/hint.ts';
import { cipher, reading, type Cipher } from '../src/pastimes/cipher/rules.ts';
import { clause, makeTongue, parse, wordOf, wordsOf, WORDS, type Clause, type Tongue } from '../src/pastimes/cipher/tongue.ts';
import { PLACE_SAY } from '../src/pastimes/hamlet/rules.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';
import type { Past } from '../src/twists/past.ts';

/** What there is below the floor of the yard: how somebody gets there, what they say there, and what the next life makes of it. */

const whole = createGame(pastimes, twists, rooms);
const alone = createGame([{ ...cipher, later: false } as unknown as Pastime]);
const of = (life: Life) => life.pastimes.cipher!.s as Cipher;
const altered = (life: Life, change: (s: Cipher) => void): Life => {
  const twin = structuredClone(life);
  change(of(twin));
  return twin;
};
/** A finished yard from before there was anything below it, with everybody there, on the ground and as large as they should be. */
const old = (): Life => altered(read(readFileSync(new URL('./saves/v11-pastime-7.json', import.meta.url), 'utf8'), whole.pastimes).life, (s) => {
  s.nails = [];
  s.own = null;
  for (const w of ['door', 'fire', 'tree', 'bird', 'cat', 'moon', 'water'] as const) Object.assign(s.yard[w], { n: 1, big: 1, awake: true, up: w === 'moon' });
});
const does = (life: Life, key: string, args: Args = {}) => whole.step(life, { do: 'deed', p: 'cipher', key, args });
const signs = (life: Life, c: Clause) => wordsOf(c, of(life).tongue).map((w) => of(life).tongue.signs[w]).join(' ');
const say = (life: Life, ...all: Clause[]) => all.reduce((l, c) => does(l, 'speak', { who: `=${signs(l, c)}`, does: 'name', whom: 'none' }), life);
const ask = (life: Life, c: Clause) => does(life, 'ask', { who: `=${signs(life, c)}`, does: 'name', whom: 'none' });
const told = (life: Life) => life.lately.filter((t) => t.p === 'cipher').map((t) => t.kind);
const pass = (life: Life, seconds: number, here = true) => {
  for (const to = life.now + seconds; life.now < to;) life = whole.step(life, { do: 'pass', to: Math.min(to, life.now + (here ? 3 : seconds)), here, ...(here && { at: 'cipher' }) });
  return life;
};
const FALL = clause('me', 'fall');
const [wide, light] = [[clause('moon', 'grow'), clause('moon', 'fall')], clause('fire', 'fall')];
const below = () => say(old(), ...wide, light, FALL);
const carve = (life: Life, ...ids: number[]) => ids.reduce((l, id) => does(l, 'carve', { habit: `h${id}` }), life);

test('a save from before there was anything below the floor goes on, and whoever had lain there before hears the carving again', () => {
  const life = altered(old(), (s) => { s.told['me-fall'] = true; });
  expect(life.pastimes.cipher!.v).toBe(4);
  expect(told(say(life, FALL))).toContain('ear');
});

test('whoever finds out from the page what every sign means also finds the way down, whatever the language', () => {
  for (let seed = 1; seed <= 36; seed++) {
    let life = alone.begin(seed);
    while (life.now < 5400 && of(life).below.been === 0) {
      life = alone.step(life, { do: 'pass', to: life.now + 3, here: true, at: 'cipher' });
      const heard = life.heard.find((h) => h.at === life.now);
      const move = hint.play(of(life), alone.look(life, 'cipher'), heard && { key: heard.key.slice(7), subject: heard.subject });
      if (move) life = alone.step(life, { do: 'deed', p: 'cipher', ...move });
    }
    expect(of(life).below, `seed ${seed}`).toMatchObject({ been: 1, down: true });
  }
});

/** What somebody would try next who goes by nothing but the last thing that they were told, with whatever they have in hand. */
const NEXT: Readonly<Record<string, (w: 'cat' | 'tree') => Clause[]>> = {
  ear: (w) => [clause(w, 'fall')],
  'fall-whole': (w) => [clause(w, 'fall')],
  'held-both': (w) => [clause(w, 'rise'), clause(w, 'fall')],
  'held-light': (w) => [clause(w, 'grow'), clause(w, 'rise'), clause(w, 'fall')],
  'held-low': (w) => [clause(w, 'rise'), clause(w, 'fall')],
  crack: () => [FALL],
  'fall-dark': () => [clause('fire', 'fall')],
  'asleep-down': () => [clause('fire'), clause('fire', 'fall')],
  lamp: () => [FALL],
  'fall-narrow': () => [clause('me', 'shrink'), FALL],
};
test.each(['cat', 'tree'] as const)('each wrong try says what is missing, and is enough to go on by, with a %s', (w) => {
  let life = say(altered(old(), (s) => { s.yard.fire.awake = false; }), FALL);
  const seen: string[] = [];
  for (let i = 0; i < 12 && !of(life).below.down; i++) {
    const kind = told(life).findLast((x) => x in NEXT)!;
    seen.push(kind);
    life = say(life, ...NEXT[kind]!(w));
  }
  expect(of(life).below.down, seen.join()).toBe(true);
  // A small crack is not wide enough for a grown person.
  expect(seen.includes('fall-narrow')).toBe(w === 'cat');
});

test('the steps can be taken in any order that makes sense, or in one breath', () => {
  // Nobody has listened first.
  expect(of(say(old(), ...wide, light)).below).toMatchObject({ ear: false, crack: 3, lamp: 'fire' });
  expect(of(below()).below).toMatchObject({ been: 1, down: true });
  const all = say(old(), clause('', 'grow'), clause('', 'rise'), clause('', 'fall'), FALL);
  expect(of(all).below).toMatchObject({ been: 1, down: true });
  // What gives light is gone from the yard then.
  expect(of(all).yard.fire.n + of(all).yard.moon.n).toBe(1);
});

test('nothing happens to the floor that nobody has said by hand, or before the wall is read', () => {
  const card: Habit = { id: 900, name: 'x', on: true, made: 0, when: { p: 'cipher', key: 'stone' }, ifs: [], dos: [{ p: 'cipher', key: 'speak', args: { who: 'moon', does: 'fall', whom: 'none' } }], wear: [{ n: 0, base: 0, now: 0 }], heard: 0, done: 0, calls: [] };
  const life = altered({ ...old(), habits: [card] }, (s) => { Object.assign(s.yard.moon, { big: 2 }); s.bed = null; s.still = 0; s.due = 1; });
  const after = pass(life, 60);
  expect(of(after).yard.moon.up).toBe(false);
  expect(of(after).below.crack).toBe(0);
  const unread = say(altered(old(), (s) => { s.read = false; }), ...wide, light, FALL);
  expect(of(unread).below).toMatchObject({ crack: 0, been: 0 });
  expect(told(unread)).toContain('too-soon');
});

test('whoever listens hears how many signs the next stone is going to have', () => {
  let life = altered(say(old(), FALL), (s) => { [s.bed, s.still, s.due, s.shelf] = [null, 0, 4, []]; });
  life = pass(life, 3);
  const { next } = of(life).below;
  expect(next).toBeTruthy();
  while (!of(life).bed) life = pass(life, 3);
  expect(of(life).bed).toMatchObject({ id: next!.id, row: next!.row });
});

test('six can be chosen and rubbed out again, by their names, and the seventh is always there', () => {
  let life = below();
  const ids = life.habits.slice(0, PLACES + 1).map((h) => h.id);
  life = carve(life, ...ids);
  expect(of(life).below.lines.map((x) => x.name)).toEqual(life.habits.slice(0, PLACES).map((h) => h.name));
  expect(told(life)).toContain('carved-full');
  life = carve(does(life, 'spare', { habit: `h${ids[0]}` }), ids[6]!);
  expect(of(life).below.lines.map((x) => x.id)).toEqual(ids.slice(1));
  // Nothing is chosen from up in the yard, and whoever goes away does not stay down there.
  const up = does(life, 'climb');
  expect(does(up, 'spare', { habit: `h${ids[1]}` })).toBe(up);
  expect(of(pass(life, 600, false)).below).toMatchObject({ down: false, lines: of(life).below.lines, pile: [] });
});

/** The next life, as far as its yard. */
function onward(life: Life, seed = life.seed): Life {
  let next = whole.step({ ...life, seed }, { do: 'end', keep: [] });
  while (!next.pastimes.cipher && next.deal.includes('cipher')) {
    next = whole.step(next, { do: 'pass', to: next.now + 5, here: true });
    const past = { ...next.pastimes.past!, s: { ...(next.pastimes.past!.s as Past), told: next.deal.findLast((id) => next.pastimes[id])! } };
    next = whole.step({ ...next, pastimes: { ...next.pastimes, past } }, { do: 'deed', p: 'past', key: 'go' });
  }
  return next;
}
const finished = (life: Life): Life => ({ ...life, pastimes: Object.fromEntries(Object.entries(life.pastimes).map(([id, place]) => [id, { ...place, folded: true }])) });

test('what is chosen in one life stands on the wall of the next, by its real name, and gives in line by line', () => {
  let life = below();
  // The one that has done most, the newest, and two that are the same but for one word.
  const most = life.habits.reduce((a, b) => (b.done > a.done ? b : a));
  const newest = life.habits.reduce((a, b) => (b.made >= a.made ? b : a));
  const twins = alike(life.habits)!.ids.filter((id) => id !== most.id && id !== newest.id).slice(0, 2).map((id) => life.habits.find((h) => h.id === id)!);
  const chosen = [...new Set([most, newest, ...twins])];
  life = finished(does(carve(life, ...chosen.map((h) => h.id)), 'climb'));
  // Written anew or thrown away since, it is what it was when it was cut.
  life = whole.step(life, { do: 'forget', id: twins[0]!.id });
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    let next = onward(life, seed);
    expect(next.deal, `seed ${seed}`).toContain('cipher');
    const { wall, tongue } = of(next);
    expect(wall).toHaveLength(PLACES + 1);
    expect(wall.filter((l) => l.cut).map((l) => l.name).sort()).toEqual(chosen.map((h) => h.name).sort());
    // Each says in the new language what it said when it was cut, to whoever is addressed.
    for (const h of chosen) expect(wall.filter((l) => l.name === h.name && l.cut).map((l) => parse(l.row.map((x) => wordOf(tongue, x)!), tongue)), h.name).toContainEqual(expect.objectContaining({ when: inFewWords(h).when, all: [inFewWords(h).then] }));
    expect(parse(wall.at(-1)!.row.map((x) => wordOf(tongue, x)!), tongue).all).toEqual([clause('me', 'go', '', { not: true })]);
    // Whoever knows the words by then reads their own habits there.
    next = altered(next, (s) => { for (const w of WORDS) s.gloss[s.tongue.signs[w]] = w; });
    const given = new Set<unknown>();
    for (let i = 0; i < 130; i++) {
      next = pass(next, 3);
      for (const t of next.lately) if (t.kind === 'cut-first' || t.kind === 'cut-too') given.add(t.d.name);
    }
    expect(given, `seed ${seed}`).toEqual(new Set(chosen.map((h) => h.name)));
  }
});

test('whoever chooses nothing gets the wall that there would have been anyway, and nothing goes along', () => {
  const [silent, none] = [finished(does(below(), 'climb')), finished(old())];
  // Nor does it when all of it was rubbed out again.
  const [first] = silent.habits;
  const undone = finished(does(does(carve(below(), first!.id), 'spare', { habit: `h${first!.id}` }), 'climb'));
  for (const life of [silent, undone, none]) expect(cipher.memories!.along!(of(life))).toEqual([]);
  for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
    const [a, b] = [silent, none].map((x) => onward({ ...x, now: none.now }, seed)) as [Life, Life];
    expect(a.deal).toEqual(b.deal);
    expect(a.kept).toEqual([]);
    if (a.pastimes.cipher) expect(of(a).wall).toEqual(of(b).wall);
  }
});

test('every habit there can be says on a wall what it is meant to say, whatever the language', () => {
  const tongues = (['wdo', 'wod', 'dwo', 'dow', 'owd', 'odw'] as const).flatMap((order) => (['before', 'after'] as const).map((not): Tongue => ({ ...makeTongue((salt, n) => salt % n), order, not })));
  const whens = [...whole.pastimes.values()].flatMap((p) => Object.keys(p.signals).map((key) => ({ p: p.id, key })));
  const thens = [...whole.pastimes.values()].flatMap((p) => Object.keys(p.deeds).map((key) => ({ p: p.id, key, args: {} })));
  const all = [...whens.map((when) => ({ when, dos: [thens[0]!] })), ...thens.map((d) => ({ when: whens[0]!, dos: [d] })), ...[...Object.keys(PLACE_SAY), '@wish'].map((to) => ({ when: whens[0]!, dos: [{ p: 'hamlet', key: 'put', args: { who: '@it', to } }] })), ...[...Object.keys(GOODS), '@two'].map((give) => ({ when: whens[0]!, dos: [{ p: 'bazaar', key: 'swap', args: { give, who: '@it' } }] })),
    { when: { p: 'cipher', key: 'gone' }, dos: [{ p: 'cipher', key: 'speak', args: { who: '@it', does: '!eat', whom: 'moon' } }] }];
  for (const h of all) {
    const { when, then } = inFewWords(h);
    for (const t of tongues) {
      const row = [...(then.w === 'me' ? [] : ['me' as const]), ...wordsOf(when, t), 'then' as const, ...wordsOf(then, t)];
      expect(row.length).toBeLessThanOrEqual(9);
      expect(parse(row, t), `${JSON.stringify(h)} ${t.order} ${t.not}`).toEqual({ when, ...(then.w === 'me' ? {} : { to: 'me' }), all: [then], stray: [] });
    }
  }
});

test('habits that do different things are cut differently, where they choose among places or things', () => {
  const cut = (p: string, key: string, all: readonly Args[]) => new Set(all.map((args) => sayCarved(inFewWords({ when: { p: 'hamlet', key: 'grown' }, dos: [{ p, key, args }] }))));
  expect(cut('hamlet', 'put', Object.keys(PLACE_SAY).map((to) => ({ who: '@it', to }))).size).toBe(Object.keys(PLACE_SAY).length);
  expect(cut('bazaar', 'swap', Object.keys(GOODS).map((give) => ({ give, who: '@any' }))).size).toBe(Object.keys(GOODS).length);
});

test('whoever carves cuts what is asked for down through the floor: a row as it is, and stones about somebody, or none', () => {
  const start = altered(does(below(), 'climb'), (s) => { [s.bed, s.still, s.due, s.shelf, s.news] = [null, 0, 1, [], s.time]; });
  const next = (life: Life) => { let l = altered(life, (s) => { [s.bed, s.due] = [null, 1]; }); while (!of(l).bed) l = pass(l, 3); return l; };
  const exact = next(ask(start, clause('cat', 'eat', 'moon')));
  expect(of(exact).bed).toMatchObject({ row: signs(start, clause('cat', 'eat', 'moon')).split(' '), asked: true });
  for (const [c, about] of [[clause('tree'), true], [clause('fire', 'come', '', { not: true }), false]] as const) {
    let life = ask(start, c);
    let n = 0;
    while (of(life).below.wish) {
      life = altered(next(life), (s) => { s.yard = of(start).yard; s.news = s.time; });
      const { all } = reading(of(life), of(life).bed!.mind.split(' ')).sentence!;
      expect(all[0]!.w === c.w, JSON.stringify(all)).toBe(about);
      n += 1;
    }
    expect(n).toBeGreaterThan(5);
    expect(life.heard.map((x) => x.key)).toContain('cipher.cutout');
  }
  // A habit can ask as well, and does nothing while the floor is whole.
  const card = cipher.deeds.ask!;
  const by = (life: Life) => ({ ...whole.look(life, 'cipher'), habit: 7, subject: 'cat', now: life.now });
  expect(card.can(of(start), { who: '@it', does: 'name', whom: 'none' }, by(start))).toBe(true);
  expect(card.can(of(old()), { who: '@it', does: 'name', whom: 'none' }, by(old()))).toBe(false);
});

test('asking wears out whoever carves, and the same for the third time is answered with a stone about that', () => {
  const start = does(below(), 'climb');
  const cat = clause('cat');
  const thrice = ask(ask(ask(start, cat), cat), cat);
  expect(told(thrice)).toContain('ask-thrice');
  expect(of(thrice).below.order!.row!.join(' ')).toBe(signs(start, clause('me', 'sing', '', { not: true })));
  const worn = ask(thrice, clause('tree'));
  expect(ask(worn, clause('bird'))).toBe(worn);
  expect(ask(pass(worn, 1300), clause('bird'))).not.toBe(worn);
});

test('the page says of the floor what is so', () => {
  let life = old();
  expect(sayFloor(of(life))).toBe('');
  life = say(life, FALL);
  expect(sayFloor(of(life))).toMatch(/whole/);
  life = say(life, ...wide);
  expect(sayFloor(of(life))).toMatch(/as wide as the moon.*dark/);
  life = say(life, light);
  expect(sayFloor(of(life))).toMatch(/light in it/);
  expect(sayCarved({ when: clause('bird', 'go'), then: clause('me', 'sing') })).toBe('Each time the bird goes, you sing.');
});
