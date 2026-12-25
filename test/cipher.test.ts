import { expect, test } from 'vitest';
import { createGame } from '../src/core/game.ts';
import type { Ctx, Habit, Life, Pastime } from '../src/core/types.ts';
import { hint, workOut } from '../src/pastimes/cipher/hint.ts';
import { agrees, cipher, lineRight, STEPS, WORN, type Cipher } from '../src/pastimes/cipher/rules.ts';
import { clause, makeTongue, parse, wordOf, wordsOf, WORDS, type Clause, type Tongue, type Word, signOf } from '../src/pastimes/cipher/tongue.ts';
import { took } from './speed.ts';

const alone = { ...cipher, later: false } as unknown as Pastime;
const game = createGame([alone]);
const of = (life: Life) => life.pastimes.cipher!.s as Cipher;
const BEAT = 3;

/** Somebody who has to find out from the page what every sign means plays until something is so. */
function play(seed: number, until: (s: Cipher, life: Life) => boolean, most = 5400): Life {
  let life = game.begin(seed);
  while (life.now < most && !until(of(life), life) && !life.pastimes.cipher!.folded) {
    life = game.step(life, { do: 'pass', to: life.now + BEAT, here: true });
    const heard = life.heard.find((h) => h.at === life.now);
    const move = hint.play(of(life), game.look(life, 'cipher'), heard && { key: heard.key.slice(7), subject: heard.subject });
    if (move) life = game.step(life, { do: 'deed', p: 'cipher', ...move });
  }
  return life;
}
const step = (id: string) => STEPS.findIndex((x) => x.id === id);
const reached = (seed: number, id: string) => play(seed, (s) => s.step > step(id) && !s.bed);
const say = (life: Life, ...words: Word[]) =>
  game.step(life, { do: 'deed', p: 'cipher', key: 'speak', args: { who: `=${words.map((w) => signOf(of(life).tongue, w)).join(' ')}`, does: 'name', whom: 'none' } });
const saying = (life: Life, c: Clause) => say(life, ...wordsOf(c, of(life).tongue));
const pass = (life: Life, seconds: number, here = true) => game.step(life, { do: 'pass', to: life.now + seconds, here });
/** The same life with some of it otherwise. */
const altered = (life: Life, change: (s: Cipher) => void): Life => {
  const twin = structuredClone(life);
  change(of(twin));
  return twin;
};

const tongues = (['wdo', 'wod', 'dwo', 'dow', 'owd', 'odw'] as const).flatMap((order) => (['before', 'after'] as const).flatMap((not) =>
  (['before', 'after'] as const).map((many) => ({ order, not, many }) as Tongue)));

test('whatever is said in the right order is what was meant, however the language is made', () => {
  const all = [clause('fire'), clause('', 'sleep'), clause('fire', 'sleep'), clause('cat', 'eat', 'bird'), clause('bird', 'come', '', { many: true }),
    clause('fire', 'sleep', '', { not: true }), clause('cat', 'eat', 'bird', { not: true })];
  for (const t of tongues) for (const c of all) expect(parse(wordsOf(c, t), t), JSON.stringify([t, c])).toEqual({ all: [c], stray: [] });
});

test('a row in the wrong order says something else, and that is what happens', () => {
  const t = tongues.find((x) => x.order === 'wdo')!;
  expect(parse(['sleep', 'fire'], t).all).toEqual([clause('', 'sleep'), clause('fire')]);
  const back = tongues.find((x) => x.order === 'odw')!;
  expect(parse(['cat', 'eat', 'bird'], back).all).toEqual([clause('bird', 'eat', 'cat')]);
});

test('no two lives speak alike, and no two words of one look alike', () => {
  const made = [1, 2, 3, 4].map((seed) => of(game.begin(seed)).tongue);
  expect(new Set(made.map((t) => JSON.stringify(t.signs))).size).toBe(4);
  for (const t of made) expect(new Set(WORDS.map((w) => t.signs[w])).size).toBe(WORDS.length);
});

test('every word can be worked out from what is on the screen, whatever the language', () => {
  for (let seed = 1; seed <= 36; seed++) {
    const s = of(play(seed, () => false));
    expect(s.read, `seed ${seed}`).toBe(true);
    for (const w of WORDS) expect(s.gloss[signOf(s.tongue, w)], `seed ${seed}, ${w}`).toBe(w);
    expect(s.first === 'doer', `seed ${seed}`).toBe(s.tongue.order.indexOf('w') < s.tongue.order.indexOf('o'));
    expect(s.wall.every((l) => lineRight(s, l))).toBe(true);
  }
});

test('two readings that both fit are told apart by saying one sign alone', () => {
  const life = play(3, (s) => s.step > step('water') && !s.bed && s.words.includes('water'));
  const { signs } = of(life).tongue;
  const can = workOut(of(life).book);
  expect(can.get(signs.water)).toHaveLength(2);
  expect(can.get(signs.come)).toHaveLength(2);
  const tray = altered(life, (s) => { s.step = step('water') + 2; });
  const after = workOut(of(say(tray, 'water')).book);
  expect(after.get(signs.water)).toEqual(['water']);
  expect(after.get(signs.come)).toEqual(['come']);
});

test('a changed word changes what every old stone would have said', () => {
  const life = reached(2, 'tree');
  const s = of(life);
  const about = s.book.filter((e) => e.row.includes(s.tongue.signs.fire) && agrees(s, e) !== undefined);
  expect(about.length).toBeGreaterThan(1);
  expect(about.every((e) => agrees(s, e))).toBe(true);
  const wrong = altered(life, (x) => { x.gloss[x.tongue.signs.fire] = 'water'; });
  expect(about.some((e) => agrees(of(wrong), e))).toBe(false);
});

test('taking the wrong one of two for the doer changes no other reading', () => {
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    const life = reached(seed, 'eat');
    const swapped = altered(life, (s) => { s.first = s.first === 'doer' ? 'done' : 'doer'; });
    for (const e of of(life).book) {
      const two = e.out.some((o) => o.d === 'eat' && o.w !== '' && o.o !== '');
      if (agrees(of(life), e)) expect(agrees(of(swapped), e), `seed ${seed}`).toBe(!two);
    }
  }
});

test('somebody who is told not to does not, until the order wears out', () => {
  let life = altered(reached(1, 'not'), (s) => { s.nails = []; s.yard.fire = { n: 1, big: 1, up: false, awake: true }; });
  life = saying(life, clause('fire', 'sleep', '', { not: true }));
  expect(of(life).nails).toHaveLength(1);
  expect(of(saying(life, clause('fire', 'sleep'))).yard.fire.awake).toBe(true);
  for (let i = 0; i < 40 && of(life).nails.length > 0; i++) life = saying(life, clause('fire', 'sleep'));
  expect(life.story.counts['cipher.fell']).toBeGreaterThan(0);
});

test('an order that waits for something follows it each time, and two that chase each other stop', () => {
  let life = altered(reached(1, 'then'), (s) => { s.nails = []; s.yard.fire = { n: 1, big: 1, up: false, awake: true }; });
  const words = (c: Clause) => wordsOf(c, of(life).tongue);
  life = say(life, ...words(clause('fire', 'sleep')), 'then', 'fire');
  life = saying(life, clause('fire', 'sleep'));
  expect(of(life).yard.fire.awake).toBe(true);
  life = say(life, ...words(clause('fire', 'grow')), 'then', ...words(clause('fire', 'shrink')));
  life = say(life, ...words(clause('fire', 'shrink')), 'then', ...words(clause('fire', 'grow')));
  life = saying(life, clause('fire', 'grow'));
  expect(life.story.counts['cipher.knot']).toBeGreaterThan(0);
});

test('an order that leaves the yard in the dark is named for it, also one that has lost a sign, and nothing is once there is light', () => {
  const bright = altered(reached(1, 'then'), (s) => { s.nails = []; s.yard.moon.n = 0; s.yard.fire = { n: 1, big: 1, up: false, awake: true }; });
  const { tongue } = of(bright);
  const behind = (life: Life) => { const t = life.lately.findLast((x) => x.p === 'cipher' && x.kind === 'dark'); return t && cipher.tales.dark!.whose!(t.d); };
  const waits = (life: Life) => { for (let i = 0; i < 30; i++) life = game.step(life, { do: 'pass', to: life.now + 1, here: true }); return life; };
  // Whoever says it themselves knows whose doing it was.
  const said = waits(saying(bright, clause('fire', 'sleep')));
  expect([of(said).yard.fire.awake, behind(said)]).toEqual([false, undefined]);
  const nailed = say(bright, ...wordsOf(clause('bird', 'sing'), tongue), 'then', ...wordsOf(clause('fire', 'sleep'), tongue));
  const dark = waits(saying(altered(nailed, (s) => { Object.assign(s.yard.bird, { n: 1, awake: true }); }), clause('bird', 'sing')));
  expect(of(dark).yard.fire.awake).toBe(false);
  expect(behind(dark)).toMatch(/^an order on a nail: “.+”$/);
  expect(of(saying(dark, clause('fire', 'come'))).out ?? null).toBeNull();
  // The wind is no order, and a stone says what is on it.
  const blown = waits(altered(bright, (s) => { s.yard.fire.up = false; Object.assign(s.yard.wind, { n: 1, big: 2, up: true, awake: true }); s.danger.gale = 99; }));
  expect([of(blown).out?.from, behind(blown)]).toEqual(['wind', 'the wind, which had blown out the fire']);
  const row = wordsOf(clause('fire', 'sleep'), tongue).map((w) => signOf(tongue, w));
  const aloud = altered(bright, (s) => { s.bed = { id: 9001, row, was: row.join(' '), mind: row.join(' '), hand: 'plain', hard: 0 }; });
  expect(behind(waits(game.step(aloud, { do: 'deed', p: 'cipher', key: 'say' })))).toMatch(/^a stone that was said aloud: “.+”$/);
  // It has been obeyed so often that it loses a sign the next time, whichever that is, and of these three any two say something.
  const worn = [1, 2, 3, 4, 5, 6, 7, 8].map((i) => {
    const life = altered(bright, (s) => { s.nails = [{ id: 9000, row: wordsOf(clause('', 'sleep', '', { not: true }), tongue).map((w) => signOf(tongue, w)), says: { all: [clause('', 'sleep', '', { not: true })], stray: [] }, n: 999 }]; });
    return waits(saying({ ...life, seed: life.seed + i }, clause('', 'sleep')));
  }).find((life) => !of(life).yard.fire.awake);
  expect(behind(worn!)).toMatch(/^an order that had lost a sign on its nail, and was carried out as it was then: “.+”$/);
});

const habit = (life: Life, when: string, args: Record<string, string>): Life =>
  game.step({ ...life, ennui: 100, wonder: 400 }, { do: 'write', habit: { name: 'x', when: { p: 'cipher', key: when }, ifs: [], dos: [{ p: 'cipher', key: 'speak', args }] } });

test('nobody listens to a habit that always says the same, and they do as soon as it says something else', () => {
  const dark = (life: Life) => altered(life, (s) => { s.nails = []; s.yard.moon.n = 0; Object.assign(s.yard.fire, { n: 1, awake: true, up: true }); });
  const start = habit(dark(reached(1, 'tree')), 'dark', { who: 'fire', does: 'name', whom: 'none' });
  let life = start;
  for (let i = 0; i < WORN; i++) life = saying(dark(life), clause('fire', 'sleep'));
  expect(of(life).yard.fire.awake).toBe(true);
  life = saying(dark(life), clause('fire', 'sleep'));
  expect(of(life).yard.fire.awake).toBe(false);
  expect(life.story.counts['cipher.worn']).toBe(1);
  const old = life.habits.at(-1)!;
  const edited = game.step(dark(life), { do: 'write', habit: { ...old, dos: [{ ...old.dos[0]!, args: { who: 'fire', does: 'come', whom: 'none' } }] } });
  expect(of(saying(edited, clause('fire', 'sleep'))).yard.fire.awake).toBe(true);
});

test('a card says what the player takes a word for, right or wrong', () => {
  const life = altered(reached(1, 'bird'), (s) => {
    [s.gloss[s.tongue.signs.tree], s.gloss[s.tongue.signs.bird]] = ['bird', 'tree'];
    for (const w of ['tree', 'bird'] as const) Object.assign(s.yard[w], { n: 1, big: 1, awake: true });
  });
  const said = game.step(life, { do: 'deed', p: 'cipher', key: 'speak', args: { who: 'bird', does: 'sleep', whom: 'none' } });
  expect([of(said).yard.bird.awake, of(said).yard.tree.awake]).toEqual([true, false]);
});

test('what whoever is small mixes up can be put right on the stone', () => {
  let life = play(4, (s) => s.step === step('small') && !s.bed);
  while (of(life).bed?.hand !== 'small') life = pass(life, BEAT);
  const { pair, bed } = of(life);
  expect(bed!.was).not.toBe(bed!.mind);
  const right = game.step(altered(life, (s) => Object.assign(s.yard.fire, { n: 1, awake: true })), { do: 'deed', p: 'cipher', key: 'swap', args: { this: pair[0]!, that: pair[1]! } });
  expect(of(right).bed!.row.join(' ')).toBe(bed!.mind);
});

test('a habit that says every stone lets another one refuse it first', () => {
  const card = (key: string) => ({ p: 'cipher', key, args: {} });
  const write = (life: Life, key: string) => game.step({ ...life, ennui: 100, wonder: 400 }, { do: 'write', habit: { name: key, when: { p: 'cipher', key: 'stone' }, ifs: [], dos: [card(key)] } });
  const life = write(write(altered(reached(1, 'wind'), (s) => {
    Object.assign(s.yard.fire, { n: 1, awake: true });
    // Nothing new is due for a while, and there is a slip under every sign: what cannot be read cannot be refused.
    s.news = s.time;
    for (const w of s.words) s.gloss[signOf(s.tongue, w)] = w;
  }), 'say'), 'back');
  const after = pass(life, 60);
  expect(after.story.counts['cipher.back']).toBeGreaterThan(0);
  expect(of(after).kept.slice(0, 2)).toEqual([1, 1]);
});

test('no habit takes a stone with something new on it while somebody is there, and one does as soon as nobody is', () => {
  const start = play(1, (s) => !!s.bed?.news && s.step > step('wind'));
  const id = of(start).bed!.id;
  const say1 = game.step({ ...start, ennui: 100, wonder: 400 }, { do: 'write', habit: { name: 'x', when: { p: 'cipher', key: 'stone' }, ifs: [], dos: [{ p: 'cipher', key: 'say', args: {} }] } });
  let there = say1;
  for (let i = 0; i < 60; i++) there = pass(there, BEAT);
  expect(of(there).bed?.id).toBe(id);
  expect(of(pass(say1, 60, false)).bed?.id).not.toBe(id);
});

test('somebody who plays reads a stone of the small one aloud where it is two others by now that are mixed up', () => {
  const life = altered(reached(1, 'blank'), (s) => {
    s.yard.fire = { n: 1, big: 1, up: false, awake: true };
    const { come, fire, moon } = s.tongue.signs;
    for (const w of ['come', 'fire', 'moon', 'tree', 'bird'] as const) s.gloss[s.tongue.signs[w]] = w;
    s.bed = { id: 9999, row: [come, fire], was: `${come} ${fire}`, mind: `${come} ${moon}`, hand: 'small', hard: 0, news: true };
    [s.pair, s.odd, s.book] = [['tree', 'bird'], '', []];
  });
  const call = { key: 'stone', subject: '9999' };
  expect(hint.play(of(life), game.look(life, 'cipher'), call)).toEqual({ key: 'say' });
  const still = altered(life, (s) => { s.pair = ['moon', 'fire']; });
  expect(hint.play(of(still), game.look(still, 'cipher'), call)).toEqual({ key: 'swap', args: { this: 'moon', that: 'fire' } });
});

test.each(['eat', 'revenge'])('whoever takes their time over the stone “%s” finds everybody still there', (id) => {
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    let life = play(seed, (s) => s.step === step(id) && !s.bed);
    while (!of(life).bed?.news) life = pass(life, BEAT);
    for (let i = 0; i < 20; i++) life = pass(life, BEAT);
    life = altered(life, (s) => Object.assign(s.yard.fire, { n: 1, awake: true }));
    if (id === 'revenge') life = game.step(life, { do: 'deed', p: 'cipher', key: 'turn' });
    life = game.step(life, { do: 'deed', p: 'cipher', key: 'say' });
    expect(of(life).book[0]!.out, `seed ${seed}`).toMatchObject([{ w: 'cat', d: 'eat', o: 'bird', r: 'did' }]);
  }
});

test('what came of a stone can be looked at before the next new one comes, however long it waited', () => {
  let life = play(1, (s) => s.step === step('wind') && !s.bed);
  while (!of(life).bed?.news) life = pass(life, BEAT);
  for (let i = 0; i < 80; i++) life = pass(life, BEAT);
  life = game.step(altered(life, (s) => Object.assign(s.yard.fire, { n: 1, awake: true })), { do: 'deed', p: 'cipher', key: 'say' });
  for (let i = 0; i < 3; i++) life = pass(life, BEAT);
  expect(of(life).bed).toBeNull();
});

test('a habit hears of the stone that lay there before it was written, and of one that is taken down', () => {
  const lies = altered(play(1, (s) => s.step > step('wind') && !!s.bed && !s.bed.news && !Object.values(s.bed.row).some((x) => !s.gloss[x])), (s) => { s.news = s.time; });
  const { id } = of(lies).bed!;
  const with1 = game.step({ ...lies, ennui: 100, wonder: 400 }, { do: 'write', habit: { name: 'x', when: { p: 'cipher', key: 'stone' }, ifs: [], dos: [{ p: 'cipher', key: 'say', args: {} }] } });
  expect(of(pass(with1, 3 * BEAT)).bed?.id).not.toBe(id);
  const shelved = altered(with1, (s) => { [s.shelf, s.bed] = [[s.bed!], null]; });
  const down = game.step(shelved, { do: 'deed', p: 'cipher', key: 'take', args: { which: String(id) } });
  expect(of(down).bed?.id).toBe(id);
  expect(of(pass(down, 3 * BEAT)).bed?.id).not.toBe(id);
});

test('a slip can be hung under a sign on the wall before it was on a stone, and no habit takes one away', () => {
  const life = reached(1, 'sleep');
  const s = of(life);
  const sign = s.wall.flatMap((l) => l.row).find((x) => !s.signs.includes(x))!;
  const gloss = (l: Life, word: string) => game.step(l, { do: 'deed', p: 'cipher', key: 'gloss', args: { sign, word } });
  const hung = gloss(life, 'fire');
  expect(of(hung).gloss[sign]).toBe('fire');
  const card = cipher.deeds.gloss!;
  const asHabit = { ...game.look(hung, 'cipher'), habit: 7 } as Ctx;
  expect(card.can(of(hung), { sign, word: 'water' }, asHabit)).toBe(false);
  expect(card.can(of(hung), { sign: s.tongue.signs.tree, word: 'fire' }, asHabit)).toBe(false);
});

test.each([
  ['without a habit', []],
  ['with one that says every stone', [['stone', 'say', {}]]],
  ['with one that sends every stone back', [['stone', 'back', {}]]],
  ['with one that always says the same', [['stone', 'say', {}], ['gone', 'speak', { who: 'tree', does: 'come', whom: 'none' }], ['asleep', 'speak', { who: 'fire', does: 'name', whom: 'none' }]]],
] as [string, [string, string, Record<string, string>][]][])('a night in the yard is told in the morning, %s, and outweighs what others have to tell', (_, habits) => {
  for (const seed of [1, 2, 3]) for (const id of ['then', 'become']) {
    let life: Life = { ...reached(seed, id), habits: [], ennui: 100, wonder: 400 };
    for (const [key, deed, args] of habits) life = game.step(life, { do: 'write', habit: { name: deed, when: { p: 'cipher', key }, ifs: [], dos: [{ p: 'cipher', key: deed, args }] } });
    const story = game.step(pass(game.step(life, { do: 'leave' }), 8 * 3600, false), { do: 'return' }).past.at(-1)!;
    expect(story.best.filter((t) => /night/.test(t.kind) && t.w >= 16).length, `seed ${seed}, ${id}`).toBeGreaterThan(0);
  }
});

test('of a night it is counted how many places in the yard stood empty, but for the wind, whom nobody misses', () => {
  const night = (gone: readonly ('cat' | 'wind' | 'moon')[]) => {
    const life = altered(reached(1, 'stone'), (s) => {
      for (const w of ['door', 'fire', 'tree', 'bird', 'cat', 'water', 'moon', 'wind'] as const) Object.assign(s.yard[w], { n: gone.includes(w as 'cat') ? 0 : 1, big: 1, up: w === 'moon' || w === 'bird', awake: true });
      // Nobody writes anything meanwhile.
      s.still = 9;
      s.nails = [];
    });
    return pass({ ...life, habits: [] }, 800, false).story.counts['cipher.hollow'] ?? 0;
  };
  expect(night(['wind'])).toBe(night([]));
  expect(night(['cat', 'moon'])).toBeGreaterThan(night(['cat']));
  expect(night(['cat'])).toBeGreaterThan(night([]));
});

test('whoever has said the last word stays until they go', () => {
  const life = play(2, (s) => s.door);
  expect(life.pastimes.cipher!.folded).toBe(false);
  expect(pass(life, 600).pastimes.cipher!.folded).toBe(false);
  expect(game.step(life, { do: 'deed', p: 'cipher', key: 'out' }).pastimes.cipher!.folded).toBe(true);
});

test('what is new waits for somebody to show it to', () => {
  const life = reached(1, 'bird');
  const away = pass(life, 3 * 86_400, false);
  expect(of(away).step).toBe(of(life).step);
  expect(of(pass(away, 30)).step).toBe(of(life).step + 1);
});

test('whoever leaves before the first stone has come finds it when they are back', () => {
  // It opened when nobody had been there for an hour.
  const away = pass({ ...game.begin(1), here: -3600 }, 86_400, false);
  expect(of(away).signs).toEqual([]);
  expect(of(pass(away, 60)).bed?.row).toEqual([of(away).tongue.signs.fire]);
});

test('a wall that is read says the habits of another life, by name', () => {
  const before = [{ name: 'Never dark', when: { p: 'ember', key: 'dark' }, dos: [{ p: 'ember', key: 'light', args: {} }] } as unknown as Habit];
  const s = cipher.begin({ ...game.look(game.begin(1), 'cipher'), roll: (salt: number, n: number) => (salt * 7) % n, first: () => true, tell: () => undefined, before, again: 0 } as unknown as Ctx);
  expect(s.wall.map((l) => l.name)).toContain('Never dark');
});

test('a word that was kept looks the same in the next life, on the wall as well', () => {
  const end = of(play(5, () => false));
  const kept = cipher.memories!.offer(end).find((m) => m.key === 'word-bird')!;
  const next = altered(game.begin(6), (s) => cipher.memories!.take(s, kept, { tell: () => undefined } as unknown as Ctx));
  const s = of(next);
  expect(s.tongue.signs.bird).toBe(end.tongue.signs.bird);
  expect(s.gloss[s.tongue.signs.bird]).toBe('bird');
  expect(new Set(WORDS.map((w) => signOf(s.tongue, w))).size).toBe(WORDS.length);
  expect(s.wall.every((l) => l.row.every((x) => wordOf(s.tongue, x) !== undefined))).toBe(true);
  expect(makeTongue((salt, n) => salt % n).signs.fire).toBeTruthy();
});

test('an order that was kept still says the same when words are kept as well', () => {
  const end = altered(play(5, () => false), (s) => {
    s.nails = [{ id: 9000, row: wordsOf(clause('fire', 'sleep', '', { not: true }), s.tongue).map((w) => signOf(s.tongue, w)), says: { all: [clause('fire', 'sleep', '', { not: true })], stray: [] }, n: 0 }];
  });
  const kept = cipher.memories!.offer(of(end)).filter((m) => ['nail-9000', 'word-fire', 'word-not'].includes(m.key));
  expect(kept).toHaveLength(3);
  // In whatever order the next language puts them.
  for (let seed = 6; seed < 18; seed++) {
    const s = of(altered(game.begin(seed), (x) => { for (const m of kept) cipher.memories!.take(x, m, { tell: () => undefined } as unknown as Ctx); }));
    expect(parse(s.nails[0]!.row.map((x) => wordOf(s.tongue, x)!), s.tongue).all, `seed ${seed}`).toEqual([clause('fire', 'sleep', '', { not: true })]);
  }
});

test('a habit that is written in the dark is called, whenever it is written', () => {
  for (const late of [0, 1, 2]) {
    const start = pass(reached(1, 'tree'), late);
    const dark = altered(start, (s) => {
      Object.assign(s.yard.fire, { n: 1, awake: false });
      s.yard.moon.n = 0;
    });
    dark.pastimes.cipher!.next += late;
    expect(of(pass(habit(dark, 'dark', { who: 'fire', does: 'name', whom: 'none' }), 30)).yard.fire.awake, `${late}`).toBe(true);
  }
});

test('a line of the wall gives in as soon as its last wrong word is put right', () => {
  const life = altered(play(2, (s) => s.lines.length === 1), (s) => {
    [s.lines, s.lineAt] = [[], 0];
    [s.gloss[s.tongue.signs.fire], s.gloss[s.tongue.signs.water]] = ['water', 'fire'];
  });
  const wrong = pass(life, 9);
  expect(wrong.story.counts['cipher.nonsense']).toBe(1);
  expect(of(wrong).lines).toEqual([]);
  const right = altered(wrong, (s) => { [s.gloss[s.tongue.signs.fire], s.gloss[s.tongue.signs.water]] = ['fire', 'water']; });
  expect(of(pass(right, 9)).lines).toHaveLength(1);
});

test('whatever is said to have happened has happened', () => {
  let life = altered(reached(1, 'eat'), (s) => {
    s.nails = [];
    for (const w of ['fire', 'bird', 'cat', 'tree'] as const) Object.assign(s.yard[w], { n: 1, big: 1, awake: true });
  });
  life = altered(life, (s) => { s.tongue.order = 'wdo'; });
  const eaten = say(life, 'eat', 'bird');
  expect(of(eaten).book[0]!.out).toMatchObject([{ w: '', d: 'eat', o: 'bird', r: 'did' }]);
  expect(of(eaten).yard.bird.n).toBe(0);
});

test('an order can wait for something and then forbid', () => {
  let life = altered(reached(1, 'not'), (s) => {
    s.nails = [];
    Object.assign(s.yard.fire, { n: 1, big: 1, awake: true });
  });
  const words = (c: Clause) => wordsOf(c, of(life).tongue);
  life = say(life, ...words(clause('wind', 'come')), 'then', ...words(clause('fire', 'sleep', '', { not: true })));
  expect(of(saying(life, clause('fire', 'sleep'))).yard.fire.awake).toBe(false);
  expect(of(saying(saying(life, clause('wind', 'come')), clause('fire', 'sleep'))).yard.fire.awake).toBe(true);
});

test('thirty days away are caught up with in no time', () => {
  const life = play(1, (s) => s.read);
  let after = life;
  expect(took('thirty days of 7 alone', 500, () => { after = pass(life, 30 * 86_400, false); }, 3)).toBeLessThan(500);
  expect(of(after).shelf.length).toBeLessThan(5);
});
