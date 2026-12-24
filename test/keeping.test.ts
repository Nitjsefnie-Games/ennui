import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { createGame } from '../src/core/game.ts';
import { read } from '../src/core/save.ts';
import type { Args, Life } from '../src/core/types.ts';
import { busyElsewhere, putByElsewhere, savesForTwo } from '../src/pastimes/gifts.ts';
import type { Ember } from '../src/pastimes/ember/rules.ts';
import type { Hamlet } from '../src/pastimes/hamlet/rules.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { DEAREST, evening, HOURS, keepTales, pledged, ready, turned, whole } from '../src/pastimes/statute/keeping.ts';
import { forbidder, outcome, wayOf, type Amend, type Day, type How, type Law, type Person } from '../src/pastimes/statute/law.ts';
import { effect, retold, statute, valid, type Statute } from '../src/pastimes/statute/rules.ts';
import { statuteView } from '../src/pastimes/statute/view.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';

/** A day by the player's own laws, and the ways in which a board can be read after it. */

const game = createGame(pastimes, twists, rooms);
const of = (life: Life) => life.pastimes.statute!.s as Statute;
/** From before anybody could ask, with nothing else open that takes a great deal. */
function saved(ennui = 100): Life {
  const life = structuredClone(read(readFileSync(new URL('./saves/v7-finished.json', import.meta.url), 'utf8'), game.pastimes).life);
  life.ennui = ennui;
  Object.assign((life.pastimes.hamlet!.s as Hamlet).bucket, { open: 1, whose: 'nobody', sides: [{ name: 'Oda', trait: 'why' }, { name: 'Osk', trait: 'sings' }] });
  (life.pastimes.hamlet!.s as Hamlet).word = { who: 0, given: false, till: 1e9 };
  return life;
}
const does = (life: Life, key: string, args: Args = { what: 'day' }) => game.step(life, { do: 'deed', p: 'statute', key, args });
const watch = (life: Life, seconds: number, at = 'statute') => {
  for (let i = 0; i < seconds; i += 10) life = game.step(life, { do: 'pass', to: life.now + 10, here: true, at });
  return life;
};
const asked = (ennui?: number): Life => { const life = saved(ennui); Object.assign(of(life).keep, { open: life.now, by: 'Una' }); return life; };
/** One hour of it: by a way that can be done, by one that cannot, or without. */
function hour(life: Life, how: 'free' | 'broken' | 'none'): Life {
  life = does(life, 'hour');
  const { hour: now, board } = of(life).keep;
  const at = now!.ways.findIndex((w) => !!forbidder(board!, wayOf(w)) === (how === 'broken'));
  return does(life, 'act', { way: how === 'none' || at < 0 ? 'none' : String(at) });
}
const day = (life: Life, how: 'free' | 'broken' = 'free') => { for (let i = 0; i < HOURS; i++) life = hour(life, how); return life; };

test('a save from before it goes on as it was, and somebody asks once nothing else that takes as much is open', () => {
  const life = saved();
  expect(of(life)).toMatchObject({ how: '', keep: { open: 0, told: 0 } });
  expect(ready(of(watch(life, 400)))).toBe(true);
  const busy = structuredClone(life);
  (busy.pastimes.hamlet!.s as Hamlet).bucket.whose = '';
  expect(ready(of(watch(busy, 400)))).toBe(false);
  expect(ready(of(game.step(life, { do: 'pass', to: life.now + 40_000 })))).toBe(false);
  // There is nothing to keep on a board with one line.
  const bare = asked();
  of(bare).laws = of(bare).laws.slice(0, 1);
  expect(ready(of(bare))).toBe(false);
  expect(does(bare, 'hour')).toBe(bare);
});

test('it takes more ennui the more the words have come to mean, and no habit spends what is put by for it', () => {
  const life = asked();
  expect(whole(of(life))).toBe(DEAREST);
  const short = structuredClone(life);
  of(short).amends = [];
  expect(whole(of(short))).toBeLessThan(45);
  expect(pledged(of(does(life, 'vow')))).toBe(DEAREST);
  expect(pledged(of(does(does(life, 'vow'), 'unvow')))).toBe(0);
  expect(day(life).ennui).toBe(100 - DEAREST);
  const poor = asked(DEAREST - 1);
  expect(does(poor, 'hour')).toBe(poor);
});

test('nobody else asks for as much while it is open and not put by for, and somebody who will not settle something else is asked all the same in the end', () => {
  const life = asked();
  expect(busyElsewhere(game.look(life, 'ember'), 'ending')).toBe(true);
  // Whoever saves for one such thing can be asked for another, or there would be nothing to choose, and with two they are left in peace.
  const saves = structuredClone(does(life, 'vow'));
  expect(busyElsewhere(game.look(saves, 'ember'), 'ending')).toBe(false);
  expect(savesForTwo(game.look(saves, 'ember'), 'kept')).toBe(false);
  Object.assign((saves.pastimes.hamlet!.s as Hamlet).bucket, { open: 1, whose: '', put: true });
  expect(savesForTwo(game.look(saves, 'ember'), 'kept')).toBe(true);
  expect(putByElsewhere(game.look(does(life, 'vow'), 'ember'), 'kept')).toBe(DEAREST);
  const busy = saved();
  (busy.pastimes.hamlet!.s as Hamlet).bucket.whose = '';
  of(busy).keep.sat = 1500;
  expect(ready(of(watch(busy, 100)))).toBe(true);
  // Whoever is saving for the other has something to choose from.
  (busy.pastimes.hamlet!.s as Hamlet).bucket.put = true;
  expect(ready(of(watch(busy, 100)))).toBe(true);
  // Whoever saves for two things is asked for no third, however long they have been there.
  Object.assign((busy.pastimes.ember!.s as Ember), { kind: '' });
  Object.assign((busy.pastimes.ember!.s as Ember).end, { open: 1, put: true, takes: 50, told: 0 });
  expect(ready(of(watch(busy, 400)))).toBe(false);
});

test('in every hour there is a way that the board has nothing against, and one that it has, where it has a view at all', () => {
  let life = asked();
  let contested = 0;
  for (let i = 0; i < HOURS; i++) {
    life = does(life, 'hour');
    const { hour: now, board } = of(life).keep;
    expect(new Set(now!.ways).size).toBe(3);
    const not = now!.ways.filter((w) => forbidder(board!, wayOf(w))).length;
    expect(now!.free).toBe(not < 3);
    contested += Number(not > 0 && not < 3);
    life = does(life, 'act', { way: now!.free ? String(now!.ways.findIndex((w) => !forbidder(board!, wayOf(w)))) : 'none' });
  }
  expect(contested).toBeGreaterThan(1);
  expect(of(life).keep.broke).toEqual([]);
  expect(evening(of(life))).toBe(true);
});

test('the board cannot be read meanwhile, no other day comes, and what is changed on it does not count', () => {
  const life = hour(asked(), 'free');
  expect(turned(of(life))).toBe(true);
  expect(statuteView.describe(life)).not.toMatch(/Nobody/);
  expect(of(watch(life, 100)).day).toBe(of(life).day);
  const wiped = structuredClone(life);
  of(wiped).laws = [];
  expect(of(does(wiped, 'hour')).keep.board!.laws).toHaveLength(of(life).laws.length);
});

test('a line that somebody breaks themselves is gone in the evening, and two things can be done without', () => {
  let life = asked();
  for (let i = 0; i < HOURS && of(life).keep.broke.length === 0; i++) life = hour(life, 'broken');
  const [broke] = of(life).keep.broke;
  expect(broke).toBeDefined();
  expect(of(life).keep.hour!.law).toMatch(/^“/);
  while (!evening(of(life))) life = hour(life, 'free');
  const after = does(life, 'readby', { how: 'letter' });
  expect(of(after).laws.map((l) => l.id)).not.toContain(broke);
  expect(of(after).laws.length).toBe(of(life).laws.length - of(life).keep.broke.length);
  // It is said once.
  expect(does(after, 'readby', { how: 'names' })).toBe(after);
  expect(ready(of(after))).toBe(false);
  let sparing = asked();
  for (let i = 0; i < 2; i++) { sparing = hour(sparing, 'none'); Object.assign(of(sparing).keep, { without: i + 1 }); }
  sparing = does(sparing, 'hour');
  of(sparing).keep.hour!.free = true;
  expect(does(sparing, 'act', { way: 'none' })).toBe(sparing);
});

const read_ = (how: How): Life => does(day(asked()), 'readby', { how });
const law = (act: string, thing: string, more: Partial<Law> = {}): Law => ({ id: 1, must: false, who: 'who:grown', act: `act:${act}`, thing: `thing:${thing}`, when: '', why: '', by: 'you', made: 0, used: 0, ...more });
const today: Day = { n: 1, cast: [], dark: false, shy: false, keen: false, still: false };
const bram = (want: string, wit = 9): Person => ({ name: 'Bram', trait: 'none', want, wit, since: 0, of: 'Oda' });
const words = ['who:grown', 'act:take', 'act:borrow', 'act:ring', 'thing:goose', 'thing:duck', 'thing:bell', 'when:day', 'when:dusk', 'when:night', 'why:own'];
const ends = (how: How, laws: Law[], who: Person, amends: Amend[] = [], on: Partial<Day> = {}) => outcome({ laws, amends, how }, { ...today, ...on }, who, words);

test('by what was meant one word that is nearly right is right, two are not, and what is said not to be the same is not', () => {
  const goose = [law('take', 'goose')];
  expect(ends('letter', goose, bram('bird')).end).toBe('wrong');
  expect(ends('meant', goose, bram('bird')).end).toBe('turnips');
  const far = ends('meant', goose, bram('bird', 40));
  expect([far.end, far.misses.length]).toEqual(['wrong', 2]);
  // Harmless people are stopped for nearly doing it, until somebody says that by day is not after dark.
  const bell = [law('ring', 'bell', { when: 'when:night' })];
  expect(ends('letter', bell, bram('school')).end).toBe('fine');
  expect(ends('meant', bell, bram('school')).end).toBe('without');
  expect(ends('meant', bell, bram('school'), [{ word: 'when:night', atom: 'when:day', on: false, at: 0 }]).end).toBe('fine');
  // And whoever only says that it is theirs has not been meant.
  const board = { laws: [law('take', 'goose', { why: 'why:own' })], amends: [] };
  const claims = wayOf('who:grown act:take thing:goose when:dusk why:claim');
  expect(forbidder(board, claims)).toBe(undefined);
  expect(forbidder({ ...board, how: 'meant' }, claims)).toBeDefined();
  expect(forbidder({ ...board, how: 'meant' }, wayOf('who:grown act:take thing:goose when:dusk why:own'))).toBe(undefined);
});

test('a line keeps nobody from anything on its day off, and by name nobody whose name is not there', () => {
  const goose = [law('take', 'goose')];
  const plain = bram('bird', 0);
  expect(ends('turns', goose, plain).end).toBe('turnips');
  expect(ends('turns', goose, plain, [], { off: 1 })).toMatchObject({ end: 'wrong', law: 1, misses: [] });
  expect(ends('names', goose, plain)).toMatchObject({ end: 'wrong', law: 1, misses: [] });
  expect(ends('names', [law('take', 'goose', { names: ['Bram'] })], plain).end).toBe('turnips');
});

test('every line has its day off before any has a second one, and it can be said whose turn it is', () => {
  let life = read_('turns');
  const ids = of(life).laws.map((l) => l.id);
  expect(ids.length).toBeGreaterThan(2);
  const off: number[] = [];
  for (let i = 0; i < 5000 && off.length < ids.length; i++) {
    const was = of(life).day;
    life = game.step(life, { do: 'pass', to: life.now + 5, here: true, at: 'statute' });
    life = game.step(life, { do: 'deed', p: 'statute', key: 'morning' });
    if (of(life).day !== was && of(life).last.off !== undefined) off.push(of(life).last.off!);
  }
  expect(new Set(off).size).toBe(ids.length);
  const can = () => of(life).laws.find((l) => does(life, 'dayoff', { line: `L${l.id}` }) !== life);
  for (let i = 0; i < 500 && !can(); i++) life = game.step(life, { do: 'pass', to: life.now + 5, here: true, at: 'statute' });
  expect(of(does(life, 'dayoff', { line: `L${can()!.id}` })).off).toBe(can()!.id);
});

test('a name can be written beside a line and taken off again, and the oldest gives way', () => {
  const life = read_('names');
  const line = of(life).laws[0]!;
  const twin = structuredClone(life);
  of(twin).laws[0]!.names = ['A', 'B', 'C'];
  const named = does(twin, 'name', { who: 'p0', line: `L${line.id}` });
  const who = of(life).last.cast[0]!.name;
  expect(of(named).laws[0]!.names).toEqual(['B', 'C', who]);
  expect(of(does(named, 'unname', { who: 'p0' })).laws[0]!.names).toEqual(['B', 'C']);
});

test('a petition for a line is seen beforehand as it is once it is granted, also by name', () => {
  const s = structuredClone(of(read_('names')));
  s.laws = [];
  s.last.dark = false;
  Object.assign(s.last.cast[0]!, { want: 'bird', wit: 9, trait: 'none' });
  Object.assign(s.cast[0]!, { want: 'bird' });
  const edit = { do: 'law', law: law('take', 'goose') } as const;
  expect(valid(s, edit)).toBe(true);
  expect(effect(s, edit).better).toContain(0);
});

test('a word can be told that it is not itself, and never means nothing at all', () => {
  const s = structuredClone(of(read_('letter')));
  Object.assign(s, { laws: [law('take', 'goose')], amends: [] });
  expect(valid(s, { do: 'count', atom: 'thing:goose', word: 'thing:goose', on: false })).toBe(false);
  expect(valid({ ...s, how: 'meant' }, { do: 'count', atom: 'thing:duck', word: 'thing:goose', on: false })).toBe(true);
  expect(valid(s, { do: 'count', atom: 'thing:duck', word: 'thing:goose', on: false })).toBe(false);
});

test('whoever has done it in another life is told of it in other words', () => {
  for (const kind of ['vowed', 'day-kept', 'day-broken', 'read-meant', 'read-turns', 'read-names', 'read-letter', 'after-meant', 'after-turns', 'after-names', 'after-letter']) {
    const [say] = keepTales[kind]!.say;
    expect(say!({ by: 'Una', who: 'Osk', n: 1, again: 1 }), kind).not.toBe(say!({ by: 'Una', who: 'Osk', n: 1 }));
  }
});

test('a night from before it is gone through again as the board is read by now', () => {
  const [then, now] = [of(saved()), of(read_('meant'))];
  expect(statute.settled!(then, then)).toBe(undefined);
  expect(statute.settled!(then, now)).toMatchObject({ how: 'meant' });
  expect(retold(statute.settled!(then, now)!)).toHaveLength(then.last.cast.length);
  expect(statuteView.became!(saved(), read_('turns'), 0)).toMatch(/days off/);
});

test('whoever breaks a line with something to say for themselves is told why that did not count', () => {
  const said = (why: string, except = '', ill = false) => {
    let life = asked();
    of(life).laws = [1, 2].map((id) => ({ ...of(life).laws[0]!, id, must: false, who: 'who:grown', act: 'act:take', thing: 'thing:goose', when: '', why: except, by: 'you' as const }));
    of(life).amends = ill ? [{ atom: 'why:ill', word: 'why:asked', on: true, at: 0 }] : [];
    life = structuredClone(does(life, 'hour'));
    of(life).keep.hour!.ways[0] = `who:grown act:take thing:goose when:dusk ${why}`;
    return of(does(life, 'act', { way: '0' })).keep.hour!.law;
  };
  expect(said('why:cough')).toContain('Coughing is no excuse');
  expect(said('why:cough', 'why:own')).toMatch(/excuses it is its being their own or .*, and coughing is not any of that/);
  // Being ill has been said to count here, and coughing is not being ill until somebody says so.
  expect(said('why:cough', 'why:asked', true)).toMatch(/asking.* or somebody’s being ill, and coughing is not/);
  expect(said('why:none')).not.toContain('excuse');
});
