import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { createGame } from '../src/core/game.ts';
import { read } from '../src/core/save.ts';
import type { Args, Input, Life, Pastime } from '../src/core/types.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { done, loses } from '../src/pastimes/statute/head.ts';
import { hint } from '../src/pastimes/statute/hint.ts';
import { countsAs, edited, meanings, outcome, waysOf, type Board, type Day, type Law, type Person } from '../src/pastimes/statute/law.ts';
import { against, free, retold, statute, undecided, wouldBe, type Statute } from '../src/pastimes/statute/rules.ts';
import { between, goal, happens, minds, settling, STEPS, wishOf, type Which } from '../src/pastimes/statute/sides.ts';
import { QUARRELS } from '../src/pastimes/statute/stories.ts';
import { fits, STAYS, streetOf, thinkable } from '../src/pastimes/statute/street.ts';
import { WANTS } from '../src/pastimes/statute/wants.ts';
import { ACTS, kindOf, THINGS, WHEN, WHO, WHY } from '../src/pastimes/statute/words.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';

const game = createGame([{ ...statute, later: false } as unknown as Pastime]);
const of = (life: Life) => life.pastimes.statute!.s as Statute;
const pass = (life: Life, seconds: number, here = true) => game.step(life, { do: 'pass', to: life.now + seconds, ...(here && { here }) });
const deed = (life: Life, key: string, args: Args = {}) => {
  const next = game.step(life, { do: 'deed', p: 'statute', key, args });
  expect(next, key).not.toBe(life);
  return next;
};
const SIDES = ['a', 'b'] as const;
const stories = Object.entries(QUARRELS).flatMap(([key, q]) => SIDES.map((x) => ({ key, x, ...q[x] })));
const words = [...Object.keys(WHO).map((k) => `who:${k}`), ...Object.keys(ACTS).map((k) => `act:${k}`), ...Object.keys(THINGS).map((k) => `thing:${k}`), ...Object.keys(WHEN).map((k) => `when:${k}`), ...Object.keys(WHY).map((k) => `why:${k}`)];
const day: Day = { n: 1, cast: [], dark: false, shy: false, keen: false, still: false };
const someone = (want: string, wit = 9): Person => ({ name: 'Bram', trait: 'none', want, wit, since: 0, of: 'Oda' });
const law = (act: string, thing: string, more: Partial<Law> = {}): Law => ({ id: 1, must: false, who: 'who:grown', act: `act:${act}`, thing: `thing:${thing}`, when: '', why: '', by: 'you', made: 0, used: 0, ...more });
const does = (board: Partial<Board>, who: Person) => outcome({ laws: [], amends: [], ...board }, { ...day, cast: [who] }, who, words);

/** Somebody good at it, until something is so. */
function lived(seed: number, until: (s: Statute) => boolean, ennui = 300): Life {
  let life = game.begin(seed);
  while (!until(of(life))) {
    expect(life.now).toBeLessThan(5400);
    life = { ...pass(life, 5), ennui };
    const move = hint.play(of(life), game.look(life, 'statute'));
    if (move) life = game.step(life, { do: 'deed', p: 'statute', ...move });
  }
  return life;
}
const begun = lived(1, (s) => !!s.sides.open);
/** Two who are so far, with a hand on nobody's side unless it is said. */
function far(a: number, b: number, mine: '' | Which = '', more: (s: Statute) => void = () => {}): Life {
  const life = structuredClone(begun);
  const s = of(life);
  Object.assign(s.sides.open!, { a: { ...s.sides.open!.a, step: a }, b: { ...s.sides.open!.b, step: b }, mine });
  Object.assign(s, { petition: null, reader: '', unread: false, due: 9999, told: 0, hand: -99 });
  more(s);
  minds(s);
  return life;
}
/** A board on which nothing but what somebody waits for is left to whoever would do it. */
function open(s: Statute, x: Which) {
  const way = goal(s, x)!;
  const p = s.cast.find((q) => q.for === x)!;
  p.wit = way.cost;
  s.amends = [];
  const wish = wishOf(s.sides.open!, x);
  s.laws = waysOf(p.want, p.trait).filter((w) => w.cost <= way.cost && !fits(wish, w)).map((w, i) => ({ ...law('take', 'goose', { id: 50 + i, used: 9999 }), who: w.who, act: w.act, thing: w.thing, when: w.when }));
  s.last.cast = s.cast.map((q) => ({ ...q }));
}

test('each waits for one thing out of the ordinary and then for two at once, and all of it can be done whatever has stayed in the street', () => {
  const street = streetOf(Object.keys(STAYS));
  for (const { key, x, theme, waits } of stories) {
    expect(waits).toHaveLength(2 * STEPS);
    for (const [i, [wish]] of waits.entries()) {
      expect(wish, `${key} ${x} ${i}`).toHaveLength(i % STEPS === 0 ? 1 : 2);
      for (const atom of wish) expect(WANTS[theme]![kindOf(atom)][atom.split(':')[1]!], `${key} ${x} ${i}: ${atom}`).toBeGreaterThan(0);
      expect(waysOf(theme, '').some((w) => fits(wish, w) && thinkable(street, w)), `${key} ${x} ${i}`).toBe(true);
    }
  }
});

test('no line that counts one thing a day as another ever gets anybody what they wait for after the first', () => {
  for (const { key, x, theme, waits } of stories) {
    const [plain] = waysOf(theme, 'none');
    let board: Board = { laws: [{ ...law('take', 'goose'), act: plain!.act, thing: plain!.thing }], amends: [] };
    const who = someone(theme);
    for (let n = 0; n < 80; n++) {
      const o = does(board, who);
      for (const [i, [wish]] of waits.entries()) if (i % STEPS > 0) expect(happens(o, wish), `${key} ${x} ${i}`).toBe(false);
      const [k] = o.misses;
      if (o.end === 'wrong' && k) board = edited(board, { do: 'count', atom: o.way[k], word: board.laws[0]![k], on: k !== 'why' }, 0, n);
      else who.wit += 10;
    }
  }
});

test('it counts when somebody does it, and not when they have to', () => {
  const life = far(0, 0);
  const s = of(life);
  const way = goal(s, 'a')!;
  expect(happens({ end: 'wrong', way, misses: [] }, wishOf(s.sides.open!, 'a'))).toBe(true);
  expect(happens({ end: 'wrong', way, misses: [], made: true }, wishOf(s.sides.open!, 'a'))).toBe(false);
  expect(happens({ end: 'without', way, misses: [] }, wishOf(s.sides.open!, 'a'))).toBe(false);
});

test('a day on which it is done brings them nearer, and the last of it settles what stays in the street', () => {
  let life = far(1, 0, 'a', (s) => open(s, 'a'));
  life = pass(deed(life, 'morning'), 8);
  expect(of(life).sides.open!.a.step).toBe(2);
  life = structuredClone(life);
  open(of(life), 'a');
  Object.assign(of(life), { petition: null, unread: false });
  const { key, a } = of(life).sides.open!;
  life = pass(deed(life, 'morning'), 8);
  expect(of(life).sides).toMatchObject({ open: null, ends: { [key]: { how: 'a', a: a.who } } });
  expect(of(life).street).toEqual([`${key}.a`]);
  expect(of(life).cast.some((p) => p.for)).toBe(false);
});

test('what somebody waits for is no matter for the law once you are on their side', () => {
  const s = of(far(1, 1, '', (x) => open(x, 'a')));
  const i = s.last.cast.findIndex((p) => p.for === 'a');
  expect(retold(s)[i]).toMatchObject({ end: 'wrong' });
  s.sides.open!.mine = 'a';
  minds(s);
  expect(retold(s)[i]).toMatchObject({ end: 'fine' });
  expect(between(s, 'a')!.why).toBe('done');
});

test('on the evening on which somebody has got what they waited for nobody is the worse for it, and no habit forbids it', () => {
  let life = far(0, 0, 'a', (s) => open(s, 'a'));
  const wish = wishOf(of(life).sides.open!, 'a');
  life = game.step({ ...life, ennui: 900, wonder: 2000 }, { do: 'write', habit: { name: 'x', when: { p: 'statute', key: 'round' }, ifs: [], dos: [{ p: 'statute', key: 'count', args: { what: '@it', as: '@word' } }] } });
  life = pass(deed(life, 'morning'), 25);
  expect(of(life).sides.open!.a.step).toBe(1);
  const did = retold(of(life)).find((o) => fits(wish, o.way));
  expect(did).toMatchObject({ end: 'fine' });
  // Once it is over they wait for the next thing, and for nothing else.
  expect(of(pass(deed(life, 'morning'), 8)).wish).toHaveLength(1);
});

test('nobody is after what nobody is after any more, but for whoever somebody waits for', () => {
  const life = structuredClone(begun);
  const s = of(life);
  Object.assign(s, { petition: null, unread: false, reader: '', told: 0, hand: -99, due: 9999 });
  s.sides = { open: null, ends: { table: { how: 'both', a: 'Oda', b: 'Bram', n: 1 } }, over: { table: 0 }, next: 9999, done: null };
  minds(s);
  const after = of(pass(deed(life, 'morning'), 8));
  expect(after.cast.map((p) => p.want).filter((w) => ['bird', 'pie', 'fence', 'seat'].includes(w))).toEqual([]);
});

test('with nobody there neither of them gets the last of it', () => {
  const life = far(2, 1, 'a', (s) => open(s, 'a'));
  // However long nobody is there, nobody lets it rest either.
  for (const hours of [12, 40]) {
    const away = pass(life, hours * 3600, false);
    expect(of(away).day).toBeGreaterThan(of(life).day + 5);
    expect(of(away).sides.open!.a.step).toBe(2);
    expect(of(away).sides.ends).toEqual({});
  }
});

test('two whom nobody gets any nearer let it rest, with somebody there', () => {
  let life = far(1, 1, '', (s) => { s.sides.open!.since = s.day - 40; s.laws = [law('take', 'goose')]; s.cast.forEach((p) => { p.wit = 0; }); });
  const { key } = of(life).sides.open!;
  for (let i = 0; i < 6 && of(life).sides.open?.key === key; i++) life = pass(deed({ ...life, pastimes: { statute: { ...life.pastimes.statute!, s: { ...of(life), petition: null, unread: false, reader: '', told: 0, hand: -99 } } } }, 'morning'), 8);
  expect(of(life).sides.open?.key).not.toBe(key);
  expect(of(life).sides.ends).toEqual({});
});

test('whoever sits between them pays for it once, and both have what they wanted for good', () => {
  const life = far(2, 2);
  const n = settling(of(life));
  expect(game.step({ ...life, ennui: n - 1 }, { do: 'deed', p: 'statute', key: 'settle' }).ennui).toBe(n - 1);
  expect(game.step({ ...far(2, 1), ennui: 999 }, { do: 'deed', p: 'statute', key: 'settle' }).ennui).toBe(999);
  const { key } = of(life).sides.open!;
  const both = deed({ ...life, ennui: n }, 'settle');
  expect(both.ennui).toBe(0);
  expect(of(both).street).toEqual([`${key}.a`, `${key}.b`]);
  expect(settling(of(both))).toBeGreaterThan(n);
});

test('two who have been told that you will sit between them wait for it, and no habit spends what it takes', () => {
  let life = far(2, 2, 'a', (s) => open(s, 'a'));
  const gives = (l: Life) => statute.gives!.pledged!(of(l));
  expect(gives(life)).toBe(0);
  life = deed(life, 'promise', { when: 'soon' });
  expect(gives(life)).toBe(settling(of(life)));
  // Whatever else a habit would like to spend it on.
  const upends: Input = { do: 'write', habit: { name: 'x', when: { p: 'statute', key: 'over' }, ifs: [], dos: [{ p: 'statute', key: 'upend', args: { line: '@wide' } }] } };
  const spent = (put: boolean): number => {
    const from = structuredClone(life);
    const s = of(from);
    Object.assign(s.head, { open: true, calm: 4 });
    Object.assign(s, { amends: [], laws: [law('take', 'goose', { used: 9999 })] });
    s.sides.open!.put = put;
    from.firsts = { ...from.firsts, 'deed:statute.upend': from.now };
    const ready = game.step({ ...from, ennui: 900, wonder: 2000 }, upends);
    return settling(s) + 5 - pass(deed({ ...ready, ennui: settling(s) + 5 }, 'morning'), 20).ennui;
  };
  expect(spent(false)).toBeGreaterThan(0);
  expect(spent(true)).toBeLessThanOrEqual(0);
  life = pass(deed(life, 'morning'), 8);
  expect(of(life).sides.open).toMatchObject({ a: { step: 2 }, put: true });
});

test('what has stayed is so for everybody', () => {
  const claim = { ...someone('bird', 22) };
  const board = { laws: [law('take', 'goose', { why: 'why:own' })], amends: ['borrow', 'lead', 'find', 'swap'].map((a) => ({ atom: `act:${a}`, word: 'act:take', on: true, at: 0 })).concat(['duck', 'hen'].map((t) => ({ atom: `thing:${t}`, word: 'thing:goose', on: true, at: 0 }))) };
  expect(does(board, claim)).toMatchObject({ end: 'wrong', way: { why: 'why:claim' } });
  expect(does({ ...board, street: ['asking.b'] }, claim)).toMatchObject({ end: 'fine' });
  expect(does({}, someone('noise'))).toMatchObject({ end: 'wrong' });
  expect(does({ street: ['night.b'] }, someone('noise'))).toMatchObject({ end: 'fine' });
  expect(does({ street: ['night.a'] }, someone('noise')).end).toBe('turnips');
  expect(does({ street: ['night.a'] }, someone('noise', 30)).way.when).not.toBe('when:night');
  // Whoever means no harm sings at night as before.
  expect(does({ street: ['night.a'] }, someone('baby')).way.when).toBe('when:night');
  const asks = { laws: [law('take', 'goose', { why: 'why:asked' })] };
  expect(does({ ...asks, amends: board.amends, street: ['asking.a'] }, someone('bird', 15))).toMatchObject({ end: 'fine', way: { why: 'why:asked' } });
  for (const who of ['child', 'goat', 'two', 'asleep']) for (const w of waysOf('bird', '')) if (w.who === `who:${who}`) expect(thinkable(streetOf(['sending.a', 'sending.b']), w)).toBe(false);
  // Whoever is a child or a goat goes on by themselves, and whoever used to send one goes themselves, that very day.
  for (const want of ['kid', 'goat']) expect(does({ street: ['sending.a', 'sending.b'] }, someone(want)).way.who).toBe(`who:${want === 'kid' ? 'child' : 'goat'}`);
  for (const want of ['bath', 'granny']) expect(does({ street: ['sending.a'] }, someone(want))).toMatchObject({ end: 'fine', way: { who: 'who:grown' } });
  const s = structuredClone(of(begun));
  const room = free(s);
  s.street = ['board.a'];
  expect(free(s)).toBe(room + 1);
});

test('a habit can take a side, open what is waited for, and see to both', () => {
  const start = far(1, 1);
  const s = of(start);
  const [wish] = wishOf(s.sides.open!, 'a').slice(-1);
  const kind = kindOf(wish!);
  const way = goal(s, 'a')!;
  s.laws = [{ ...law('take', 'goose'), act: way.act, thing: way.thing, when: kind === 'when' ? 'when:night' : '' }];
  const word = s.laws[0]![kind];
  if (word !== wish) s.amends = [{ atom: wish!, word, on: true, at: 9999 }];
  const habit = (name: string, key: string, to: string, args: Args): Input => ({ do: 'write', habit: { name, when: { p: 'statute', key }, ifs: [], dos: [{ p: 'statute', key: to, args }] } });
  let life = { ...start, ennui: 900, wonder: 2000 };
  life = game.step(life, habit('side', 'sides', 'side', { who: '@near' }));
  life = pass(deed(life, 'morning'), 20);
  expect(of(life).sides.open!.mine).not.toBe('');
  // On the day after that it can be heard for the first time that nobody has done it.
  life = pass(deed(life, 'morning'), 20);
  if (word !== wish) {
    expect(meanings(of(life))(word, wish!)).toBe(true);
    life = pass(deed(game.step(life, habit('open', 'astray', 'uncount', { what: '@wish', as: '@word' })), 'morning'), 20);
    expect(meanings(of(life))(word, wish!)).toBe(false);
  }
  const near = structuredClone(pass(deed({ ...far(1, 2, 'a', (x) => open(x, 'a')), ennui: 900, wonder: 2000 }, 'morning'), 20));
  expect(of(near).sides.open).toMatchObject({ a: { step: 2 }, b: { step: 2 } });
  // The last of it is forbidden for the time being.
  const last = goal(of(near), 'a')!;
  of(near).laws = [{ ...law('take', 'goose', { used: 9999 }), act: last.act, thing: last.thing }];
  const sat = pass(deed(game.step(near, habit('sit', 'brink', 'settle', {})), 'morning'), 20);
  expect(Object.values(of(sat).sides.ends).map((e) => e.how)).toEqual(['both']);
});

test('somebody good at it gets people what they want, one pair after the other', () => {
  for (const seed of [2, 5]) expect(of(lived(seed, (s) => Object.keys(s.sides.ends).length >= 2)).street.length).toBeGreaterThan(1);
});

test('what a day on its head takes of the words is what is said before it is paid for', () => {
  let life = structuredClone(lived(1, (s) => s.step > 5));
  const s = of(life);
  Object.assign(s, { laws: [law('take', 'goose')], amends: [...['borrow', 'win', 'lead', 'judge', 'eat', 'hat', 'find', 'mind', 'save', 'swap', 'look'].map((a) => ({ atom: `act:${a}`, word: 'act:take', on: true, at: 9999 })), { atom: 'thing:duck', word: 'thing:goose', on: true, at: 9999 }], petition: null, told: 0, reader: 'here', head: { ...s.head, open: true, calm: 4 } });
  const said = loses(s, s.laws[0]!);
  life = pass(deed({ ...life, ennui: 200 }, 'upend', { line: 'L1' }), 8);
  expect(of(life).last.fest).toBeTruthy();
  for (const { word, of: all, lose } of said) expect(countsAs(of(life), word).length, word).toBe(all - lose);
});

test('what can stay of such a day waits for an answer, also overnight, and nothing of it need stay', () => {
  const { life } = read(readFileSync(new URL('./saves/v12-pastime-6.json', import.meta.url), 'utf8'), game.pastimes);
  expect(undecided(of(life))).toBe(true);
  expect(of(pass(life, 600)).day).toBe(of(life).day);
  expect(game.offers(life).map((o) => o.key)).not.toContain('morning');
  const later = pass(life, 8 * 3600, false);
  expect(of(later).day).toBeGreaterThan(of(life).day);
  expect(done(of(later))).toEqual(done(of(life)));
  const [act] = done(of(later));
  expect(of(deed(later, 'custom', { what: act! })).customs.map((c) => c.act)).toContain(act);
  const none = deed(later, 'custom', { what: 'none' });
  expect(undecided(of(none))).toBe(false);
  expect(of(none).customs).toEqual(of(later).customs);
});

test('a board from before anybody wanted anything of anybody goes on as it was, and before long two do', () => {
  const text = readFileSync(new URL('./saves/v12-pastime-6.json', import.meta.url), 'utf8');
  const was = of((JSON.parse(text) as { life: Life }).life);
  const { life } = read(text, game.pastimes);
  expect(of(life)).toMatchObject({ laws: was.laws, amends: was.amends, day: was.day, customs: was.customs, sides: { open: null, ends: {} }, street: [], wish: [] });
  let next = deed(life, 'custom', { what: 'none' });
  for (let i = 0; i < 60 && !of(next).sides.open; i++) {
    next = pass(next, 10);
    for (const key of ['hear', 'refuse', 'hire', 'morning']) next = game.step(next, { do: 'deed', p: 'statute', key });
  }
  expect(of(next).sides.open).not.toBeNull();
  const whole = createGame(pastimes, twists, rooms);
  const old = read(readFileSync(new URL('./saves/v11-pastimes-3-and-6.json', import.meta.url), 'utf8'), whole.pastimes).life;
  expect(of(old)).toMatchObject({ sides: { open: null }, head: { left: [] } });
});

test('whoever is kept from it by no line, but by what has stayed in the street, thinks of another hour also where lines have their days off', () => {
  const life = structuredClone(begun);
  const s = of(life);
  Object.assign(s, { how: 'turns', petition: null, reader: '', unread: false, due: 9999, told: 0, hand: -99 });
  Object.assign(s.sides, { open: null, next: 9999, ends: { night: { how: 'a', a: 'Oda', b: 'Bram', n: 1 } } });
  minds(s);
  Object.assign(s.cast.find((p) => !WANTS[p.want]!.nice && !WANTS[p.want]!.self)!, { want: 'noise', wit: 9, since: s.day });
  s.laws = [];
  s.last.cast = s.cast.map((p) => ({ ...p }));
  const noisy = (l: Life) => { const i = of(l).last.cast.findIndex((p) => p.want === 'noise'); return retold(of(l))[i]!; };
  expect(noisy(life)).toMatchObject({ end: 'turnips', way: { when: 'when:night' } });
  expect(noisy(pass(deed(life, 'morning'), 25))).toMatchObject({ end: 'wrong', way: { act: 'act:ring', when: 'when:dusk' } });
});

test('nobody asks for what would keep them from the thing they wait for', () => {
  const s = of(far(1, 0, '', (x) => open(x, 'a')));
  const q = s.sides.open!;
  const way = goal(s, 'a')!;
  const line = { must: false, who: 'who:grown', act: way.act, thing: way.thing, when: '', why: '' };
  const asks = (by: string) => against(s, { by, edit: { do: 'law', law: line } });
  expect(asks(q.a.who)).toBe(true);
  expect(asks('Nobody they know')).toBe(false);
});

test('whoever asks for something gets what they are after, and it is somebody else who is the worse for it', () => {
  const s = structuredClone(of(begun));
  const cast = [{ ...someone('secret'), name: 'Hob', of: 'Oda' }, { ...someone('nap'), name: 'Oda', of: 'Hob' }];
  Object.assign(s, { how: '', laws: [law('move', 'fence')], amends: [{ word: 'act:move', atom: 'act:tell', on: true, at: 0 }, { word: 'thing:fence', atom: 'thing:secret', on: true, at: 0 }], customs: [], street: [], wish: [] });
  Object.assign(s.sides, { open: null });
  s.last = { ...day, cast: cast.map((p) => ({ ...p, wit: 0 })) };
  const edit = { do: 'count', atom: 'act:tell', word: 'act:move', on: false } as const;
  expect(wouldBe(s, { by: 'Hob', edit })).toMatchObject({ better: [], worse: [0], other: [0], for: 'gets', then: [{ end: 'wrong' }, { end: 'fine' }] });
  // The one whose secret it is does not ask for that, and whoever has nothing to do with it might.
  expect(wouldBe(s, { by: 'Oda', edit }).for).toBe('worse');
  expect(against(s, { by: 'Oda', edit })).toBe(true);
  expect(against(s, { by: 'Hob', edit })).toBe(false);
  expect(wouldBe(s, { by: 'Kit', edit }).for).toBe('');
});
