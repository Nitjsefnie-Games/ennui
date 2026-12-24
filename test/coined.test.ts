import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { createGame } from '../src/core/game.ts';
import { read } from '../src/core/save.ts';
import type { Life } from '../src/core/types.ts';
import { belowTales, sayCarved } from '../src/pastimes/cipher/below.ts';
import { cutTales } from '../src/pastimes/cipher/chisel.ts';
import { tales } from '../src/pastimes/cipher/tales.ts';
import { goodFor, type Carved } from '../src/pastimes/cipher/carved.ts';
import { ROOM_FOR, sayGuess, sayWant } from '../src/pastimes/cipher/coined.ts';
import { hint } from '../src/pastimes/cipher/hint.ts';
import { VERBS } from '../src/pastimes/cipher/made.ts';
import { cipher, reading, sayReading, type Cipher } from '../src/pastimes/cipher/rules.ts';
import { clause, isIdea, isMade, makeTongue, parse, partsOf, sayIt, sayOut, shapeOf, signOf, wordOf, wordsOf, type Clause, type Made, type Tongue, type Word } from '../src/pastimes/cipher/tongue.ts';
import { coinedTales, WANTS } from '../src/pastimes/cipher/words.ts';
import { YARD } from '../src/pastimes/cipher/yard.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';

/** The words that there were none for: how somebody comes to be asked for one, what it does, and what whoever carves is called in the end. */

const game = createGame(pastimes, twists, rooms);
const of = (life: Life) => life.pastimes.cipher!.s as Cipher;
const altered = (life: Life, change: (s: Cipher) => void): Life => {
  const twin = structuredClone(life);
  change(of(twin));
  return twin;
};
const NIGHT = 8 * 3600;
const does = (life: Life, key: string, args = {}) => game.step(life, { do: 'deed', p: 'cipher', key, args });
const row = (life: Life, ...words: Word[]) => ({ who: `=${words.map((w) => signOf(of(life).tongue, w)).join(' ')}`, does: 'name', whom: 'none' });
const say = (life: Life, c: Clause) => does(life, 'speak', row(life, ...wordsOf(c, of(life).tongue)));
const ask = (life: Life, ...words: Word[]) => does(life, 'ask', row(life, ...words));
const told = (life: Life) => life.lately.filter((t) => t.p === 'cipher').map((t) => t.kind);
/** What has been said at this moment. */
const now = (life: Life) => life.lately.filter((t) => t.p === 'cipher' && t.at === life.now).map((t) => t.kind);
const pass = (life: Life, seconds: number, at = 'cipher') => {
  for (const to = life.now + seconds; life.now < to;) life = game.step(life, { do: 'pass', to: life.now + 3, here: true, at });
  return life;
};
const away = (life: Life, seconds: number) => game.step(life, { do: 'pass', to: life.now + seconds });
/** Somebody who has been down there, has climbed back up and has asked for the cat to sing: a save from before there were any such words. No habit has a say in what follows, and everybody is there. */
const everybody = (s: Cipher) => { for (const w of YARD) Object.assign(s.yard[w], { n: 1, big: 1, awake: true, up: w === 'moon' }); };
const old = (): Life => {
  const { life } = read(readFileSync(new URL('./saves/v12-pastime-7.json', import.meta.url), 'utf8'), game.pastimes);
  return altered({ ...life, habits: life.habits.map((h) => ({ ...h, on: h.when.p !== 'cipher' && !h.dos.some((d) => d.p === 'cipher') })) }, (s) => { everybody(s); s.nails = []; });
};
/** The same on the day after. What had been wished for lies there first, and then the first of these words. */
const morning = (): Life => {
  let life = altered(away(pass(old(), 30), NIGHT), everybody);
  for (let i = 0; i < 20 && !told(life).includes('joined'); i++) {
    if (of(life).bed?.mine) life = does(life, 'say');
    life = pass(altered(life, everybody), 3);
  }
  expect(told(life)).toContain('joined');
  return altered(life, everybody);
};
const second = (): Life => does(morning(), 'say');
/** Goes on until something is asked for. */
const wanted = (life: Life): Life => {
  for (let i = 0; i < 100 && !of(life).coined.want; i++) life = pass(altered(life, everybody), 3);
  expect(of(life).coined.want).not.toBeNull();
  return life;
};
const answered = (life: Life): Life => { const w = of(life).coined.want!.w as Made; return does(life, isMade(w) ? 'ask' : 'lay', row(life, ...partsOf(w))); };

test('a save from before there were any such words goes on, and the day after has one that nobody has ever seen', () => {
  const life = old();
  expect(life.pastimes.cipher!.v).toBe(cipher.v);
  const next = second();
  expect(told(next)).toContain('word-said');
  const [made] = of(next).coined.made;
  // What they have come upon has in it what somebody had wished for.
  expect(partsOf(made!.w)).toContain('sing');
  expect(of(next).book[0]!.row.some((x) => x.includes('+'))).toBe(true);
});

test('two doings make a word in every language, each of them another, and what it says can be read off its sign', () => {
  const words = Object.keys(VERBS).filter(isMade);
  expect(words).toHaveLength(64);
  expect(new Set(words.map((w) => VERBS[w]![0])).size).toBe(64);
  for (const order of ['wdo', 'wod', 'dwo', 'dow', 'owd', 'odw'] as const) for (const not of ['before', 'after'] as const) {
    const t: Tongue = { ...makeTongue((salt, n) => salt % n), order, not };
    for (const w of words) for (const c of [clause('cat', w), clause('cat', w, '', { not: true }), clause('fire+moon', w)]) {
      const signs = wordsOf(c, t).map((x) => signOf(t, x));
      expect(parse(signs.map((x) => wordOf(t, x)!), t).all).toEqual([c]);
    }
    expect(shapeOf(signOf(t, words[0]!))).toContain(' under ');
  }
  expect(sayOut({ ...clause('cat', 'sleep+sing'), r: 'did' })).toBe('The cat snored.');
});

test('a wish waits for whoever has wished it, and for whoever it is about, and the others want to do it as well', () => {
  const start = altered(old(), (s) => { s.below.orders = []; s.bed = null; });
  const asked = ask(start, ...wordsOf(clause('cat', 'sing'), of(start).tongue));
  // Nobody looks at the page, for a night: it is not said to nobody.
  const night = away(pass(asked, 30, 'ember'), NIGHT);
  expect(of(night).below.orders).toHaveLength(1);
  // It comes before what lies there, and no habit takes it.
  const come = pass(altered(asked, everybody), 9);
  expect(of(come).bed).toMatchObject({ asked: 'word', news: true });
  const so = does(altered(come, everybody), 'say');
  expect(now(so)).toContain('true');
  expect(of(so).coined.just!.all).toEqual([clause('cat', 'sing')]);
  expect(of(so).coined.vogue!.d).toBe('sing');
  let sung = 0;
  let life = so;
  for (let i = 0, last = 0; i < 90; i++) {
    life = pass(altered(life, everybody), 3);
    const { bed } = of(life);
    if (bed && bed.id !== last && parse(bed.mind.split(' ').map((x) => wordOf(of(life).tongue, x)!), of(life).tongue).all[0]!.d === 'sing') sung += 1;
    last = bed?.id ?? last;
    if (bed) life = does(life, 'say');
  }
  expect(sung).toBeGreaterThanOrEqual(2);
  // With no cat there it is cut once more, for later.
  const none = does(altered(come, (s) => { s.yard.cat.n = 0; }), 'say');
  expect(told(none)).toContain('wish-waits');
  expect(of(pass(none, 60)).below.orders).toHaveLength(1);
  expect(of(pass(altered(none, everybody), 24)).bed).toMatchObject({ asked: 'word' });
});

test('of what is sent down for a word that is wanted it is told what it is, and beside the riddle how near it comes, and the right one is a word from then on', () => {
  const life = wanted(second());
  expect(of(life).coined.want!.w).toBe('sleep+sing');
  expect(sayWant(of(life))).toContain('“snore”');
  const says = (...w: Word[]) => { const next = ask(life, ...w); expect(now(next)).toContain('coin'); return sayGuess(of(next)); };
  expect(says('sing', 'sleep')).toBe('Not “lull”: the right two, the wrong way round.');
  expect(says('sleep', 'go')).toContain('only the first');
  expect(says('go', 'sing')).toContain('only the second');
  expect(says('sing', 'go')).toContain('in the wrong place');
  expect(says('go', 'come')).toContain('neither');
  const right = ask(life, 'sleep', 'sing');
  expect(now(right)).toContain('coin-right');
  expect(of(right).coined).toMatchObject({ want: null, found: 1 });
  // Somebody has done it, first the one and then the other.
  expect(of(right).book[0]!.out[0]).toMatchObject({ d: 'sleep+sing', r: 'did' });
  expect(sayReading(of(right), of(right).book[0]!.row)).toMatch(/snore\.$/);
  // Asking for words wears nobody out.
  expect(of(right).below.busy).toBe(of(life).below.busy);
});

test('such a word can be said by hand and by habit, hung on a nail, and asked about', () => {
  let life = ask(wanted(second()), 'sleep', 'sing');
  life = altered(life, (s) => { everybody(s); s.yard.bird.awake = false; });
  expect(of(say(life, clause('cat', 'sleep+sing'))).yard.bird.awake).toBe(true);
  const { deeds, senses } = cipher;
  const at = (h: number) => ({ ...game.look(life, 'cipher'), habit: h, now: life.now });
  const card = { who: 'cat', does: 'sleep+sing', whom: 'none' };
  expect(deeds.speak!.slots![1]!.options(of(life), true)).toContainEqual({ value: 'sleep+sing', say: 'snore' });
  expect(senses.does!.options!(of(life))).toContainEqual({ value: 'sleep+sing', say: 'snore' });
  expect(deeds.speak!.can(of(life), card, at(7))).toBe(true);
  expect(deeds.speak!.called!(card)).toBe('Say “cat snore”');
  // “The cat does not snore” is about that alone.
  const law = say(life, clause('cat', 'sleep+sing', '', { not: true }));
  expect(of(altered(say(law, clause('cat', 'sleep+sing')), () => undefined)).yard.bird.awake).toBe(false);
  expect(of(say(law, clause('cat', 'sing'))).yard.bird.awake).toBe(true);
  // And something can follow on it each time.
  const order = [...wordsOf(clause('cat', 'sleep+sing'), of(life).tongue), 'then' as const, ...wordsOf(clause('door', 'go'), of(life).tongue)];
  expect(of(say(does(life, 'speak', row(life, ...order)), clause('cat', 'sleep+sing'))).yard.door.n).toBe(0);
});

test('a habit can have a word made as well, once a hand has shown it which', () => {
  const life = ask(old(), 'rise', 'fall');
  const key = `=${['rise', 'fall'].map((w) => signOf(of(life).tongue, w as Word)).join(' ')}`;
  expect(cipher.deeds.ask!.slots![0]!.options(of(life), true).map((o) => o.value)).toContain(key);
  expect(cipher.deeds.ask!.can(of(life), { who: key, does: 'name', whom: 'none' }, { ...game.look(life, 'cipher'), habit: 7, now: life.now + 9 })).toBe(true);
});

test('there is room for a few, and what stands on a card or a nail is not forgotten', () => {
  let life = ask(old(), 'rise', 'fall');
  life = { ...life, habits: [{ ...life.habits[0]!, dos: [{ p: 'cipher', key: 'speak', args: { who: 'cat', does: 'rise+fall', whom: 'none' } }] }, ...life.habits.slice(1)] };
  for (const [a, b] of [['go', 'come'], ['sing', 'fall'], ['fall', 'sing'], ['grow', 'go'], ['come', 'go'], ['sleep', 'go']] as const) life = ask(pass(life, 3), a, b);
  const words = of(life).coined.made.map((x) => x.w);
  expect(words).toHaveLength(ROOM_FOR);
  expect(words).toContain('rise+fall');
  expect(words).not.toContain('go+come');
  expect(of(life).signs.filter((x) => x.includes('+'))).toHaveLength(ROOM_FOR);
});

test('each thing that they ask for has a word, an answer and another question', () => {
  expect(new Set(WANTS.map(([w]) => w)).size).toBe(WANTS.length);
  for (const [w, asks, right] of WANTS) {
    expect(isMade(w) || isIdea(w), w).toBe(true);
    expect(asks.toLowerCase(), w).toContain(sayIt(w));
    expect(right({ w, by: 'cat' }), w).toMatch(/^[A-Z].*\.$/);
  }
});

/** The day on which they have looked for a word for themselves. */
const third = (): Life => {
  let life = second();
  for (let i = 0; i < 4; i++) life = answered(wanted(life));
  life = wanted(away(life, NIGHT));
  expect(of(life).coined.want!.w).toBe('name');
  return life;
};

test('whoever carves gets a word for themselves, comes when they are called, sees what they have cut, and cuts something of their own', () => {
  const start = third();
  expect(now(ask(start, 'moon', 'me'))).toContain('name-you');
  let life = ask(start, 'moon', 'fire');
  expect(of(life).coined.name).toBe('moon+fire');
  expect(sayWant(of(life))).toBe('');
  life = say(altered(life, everybody), clause('moon+fire', 'come'));
  expect(told(life)).toContain('up');
  // Nobody carves while they are up here.
  const quiet = pass(altered(life, (s) => { s.bed = null; s.below.next = null; }), 60);
  expect(of(quiet).bed).toBeNull();
  for (let i = 0; i < 40; i++) life = pass(altered(life, everybody), 3);
  expect(of(life).coined.met).toHaveLength(YARD.length);
  expect(told(life)).toContain('their-line');
  const { line, made } = of(life).coined;
  expect(made.map((x) => x.w)).toContain(line!.says.when!.d);
  expect(reading(of(life), line!.row).sentence).toMatchObject({ when: line!.says.when, all: line!.says.all });
  // It is kept: whenever that happens they are there again.
  life = altered(pass(life, 30), (s) => { everybody(s); s.coined.up = 0; });
  const { visits } = of(life).coined;
  life = say(life, line!.says.when!);
  expect(of(life).coined.visits).toBe(visits + 1);
  expect(of(life).coined.up).toBeGreaterThan(life.now);
  expect(told(say(life, clause('moon+fire', 'go')))).toContain('home-again');
});

test('a line of their own about an idea can be read, and is kept whenever somebody says that', () => {
  let life = say(altered(ask(third(), 'moon', 'fire'), everybody), clause('moon+fire', 'come'));
  life = does(pass(life, 3), 'lay', row(life, 'cat', 'stone'));
  for (let i = 0; i < 60 && !of(life).coined.line; i++) life = pass(altered(life, everybody), 3);
  const { line } = of(life).coined;
  expect(line!.says.when).toEqual(clause('', 'cat*stone'));
  expect(reading(of(life), line!.row).sentence).toMatchObject({ when: line!.says.when, all: line!.says.all });
  life = altered(life, (s) => { everybody(s); s.coined.up = 0; });
  expect(of(does(life, 'lay', row(life, 'cat', 'stone'))).coined.up).toBeGreaterThan(life.now);
});

test('whoever finds out by trying gets as far as that', () => {
  let life = second();
  for (let i = 0; i < 1500 && !of(life).coined.line; i++) {
    life = pass(altered(life, everybody), 3);
    if (i === 700) life = away(life, NIGHT);
    const move = hint.play(of(life), game.look(life, 'cipher'));
    if (move && move.key !== 'out') life = game.step(life, { do: 'deed', p: 'cipher', args: {}, ...move });
  }
  expect(of(life).coined.line, JSON.stringify(of(life).coined)).not.toBeNull();
});

test('nothing of it goes on with nobody there', () => {
  const life = wanted(second());
  const later = away(life, 3 * NIGHT);
  expect(of(later).coined.want).toEqual(of(life).coined.want);
  expect(of(later).coined.asked).toEqual(of(life).coined.asked);
});

test('what somebody has had cut is kept in the next life once it has been read, and can be let be', () => {
  const cut: Carved[] = [{ id: 1, name: 'one', when: clause('cat', 'come'), then: clause('fire', 'come'), also: clause('bird', 'rise') }, { id: 2, name: 'two', when: clause('water', 'go'), then: clause('door', 'sleep') }];
  const life = altered(old(), (s) => {
    cipher.memories!.take(s, { kind: 'thing', key: 'wall', say: '', data: { lines: cut } }, { before: [] } as never);
    s.lines = [];
    s.yard.fire.n = 0;
  });
  const come = (l: Life) => of(say(l, clause('cat', 'come'))).yard;
  expect(come(life).fire.n).toBe(0);
  const i = of(life).wall.findIndex((l) => l.name === 'one');
  const given = altered(life, (s) => { s.lines = [i]; });
  expect(come(given)).toMatchObject({ fire: { n: 1 }, bird: { up: true } });
  const off = does(given, 'heed', { line: String(i) });
  expect(come(off).fire.n).toBe(0);
  expect(come(does(off, 'heed', { line: String(i) })).fire.n).toBe(1);
  // A habit can see to that as well.
  expect(cipher.deeds.heed!.slots![0]!.options(of(given), true).map((o) => o.value)).toEqual([String(i)]);
});

test('of each line it is said below what it will do there', () => {
  const good = (when: Clause, then: Clause) => goodFor({ when, then });
  expect(good(clause('fire', 'sleep'), clause('fire', 'come'))).toBe('light');
  expect(good(clause('bird', 'go'), clause('bird', 'come'))).toBe('back');
  expect(good(clause('cat', 'come'), clause('tree', 'go'))).toBe('harm');
  expect(good(clause('water', 'grow'), clause('water', 'shrink'))).toBe('tames');
  expect(good(clause('stone', 'come'), clause('bird', 'go', '', { not: true }))).toBe('stay');
  expect(good(clause('bird', 'grow'), clause('tree', 'fall'))).toBe('none');
  // A word that is made of two is worth what the two of them do.
  expect(good(clause('cat', 'come'), clause('bird', 'shrink+go'))).toBe('harm');
  expect(sayCarved({ when: clause('bird', 'grow'), then: clause('tree', 'grow'), also: clause('bird', 'shrink') })).toBe('Each time the bird grows, let the tree grow. Let the bird shrink.');
});

test('whoever has read out a stone that was an order is told in the morning that they said it, and not that they hung it up', () => {
  const s = of(old());
  s.nails = [{ id: 1, row: wordsOf(clause('fire', 'go', '', { not: true }), s.tongue).map((w) => signOf(s.tongue, w)), says: { all: [clause('fire', 'go', '', { not: true })], stray: [] }, n: 0 }];
  expect(cipher.stands!.say(s, { 'nail 1': '' })).toBe('said “Let the fire not go” aloud, and it hangs on a nail now');
});

test('no two things that are told have the same name', () => {
  const names = [tales, cutTales, belowTales, coinedTales].flatMap((x) => Object.keys(x));
  expect(names.filter((x, i) => names.indexOf(x) !== i)).toEqual([]);
});

test('what somebody had wished for before they left lies there when they come back, and nobody has said it', () => {
  // What had been asked for in a save from before that is a wish as well.
  const start = pass(old(), 24);
  expect(of(start).bed).toMatchObject({ mine: true, news: true });
  const row = of(start).bed!.mind;
  const { habits } = read(readFileSync(new URL('./saves/v12-pastime-7.json', import.meta.url), 'utf8'), game.pastimes).life;
  const night = away({ ...start, habits }, NIGHT);
  expect(of(night).book.some((e) => e.row.join(' ') === row)).toBe(false);
  expect(told(night)).not.toContain('true');
  const back = pass(altered(night, everybody), 12);
  expect(of(back).bed).toMatchObject({ mine: true, mind: row });
  expect(now(does(altered(back, everybody), 'say'))).toContain('true');
});

test('a wish that there is an order against is told as that', () => {
  const law = clause('cat', 'sing', '', { not: true });
  const barred = altered(pass(old(), 24), (s) => { everybody(s); s.nails = [{ id: 1, row: wordsOf(law, s.tongue).map((w) => signOf(s.tongue, w)), says: { all: [law], stray: [] }, n: 0 }]; });
  expect(now(does(barred, 'say'))).toContain('wish-barred');
});

test('whoever sends the first of the new words back is asked for others all the same', () => {
  expect(of(does(morning(), 'back')).coined.step).toBe(2);
});

test('no new word is among those for a slip', () => {
  let life = say(altered(ask(third(), 'moon', 'fire'), everybody), clause('moon+fire', 'come'));
  life = does(life, 'speak', row(life, ...wordsOf(clause('cat', 'sleep+sing'), of(life).tongue), 'then', ...wordsOf(clause('door', 'go'), of(life).tongue)));
  expect(of(life).seen.filter((w) => w.includes('+'))).toEqual([]);
});

test('a line of the wall that forbids something takes no nail, and forbids it from the first time it is called for', () => {
  const lines: Carved[] = [{ id: 1, name: 'one', when: clause('cat', 'come'), then: clause('bird', 'go', '', { not: true }) }];
  const life = altered(old(), (s) => {
    cipher.memories!.take(s, { kind: 'thing', key: 'wall', say: '', data: { lines } }, { before: [] } as never);
    s.lines = [s.wall.findIndex((l) => l.name === 'one')];
  });
  expect(of(say(life, clause('bird', 'go'))).yard.bird.n).toBe(0);
  const law = say(life, clause('cat', 'come'));
  expect(of(law).nails).toEqual([]);
  expect(of(say(law, clause('bird', 'go'))).yard.bird.n).toBe(1);
  expect(of(say(does(law, 'heed', { line: String(of(law).lines[0]) }), clause('bird', 'go'))).yard.bird.n).toBe(0);
});

test('whoever plays it has the wall read to its end although something calls them all the time', () => {
  const life = altered(old(), (s) => { s.door = false; });
  const moves = Array.from({ length: 60 }, (_, i) => hint.play(of(life), { ...game.look({ ...life, now: life.now + i }, 'cipher') }, { key: 'gone', subject: 'cat' })?.key);
  expect(moves).toContain('obey');
  expect(moves).toContain('speak');
});
