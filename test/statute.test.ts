import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { createGame } from '../src/core/game.ts';
import { guess } from '../src/core/habits.ts';
import { read } from '../src/core/save.ts';
import type { Args, Ctx, Life, Pastime } from '../src/core/types.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { hint } from '../src/pastimes/statute/hint.ts';
import { harms, meanings, misses, outcome, type Board, type Day, type Law, type Person } from '../src/pastimes/statute/law.ts';
import { bad, retold, sayLaw, statute, type Statute } from '../src/pastimes/statute/rules.ts';
import { WANTS } from '../src/pastimes/statute/wants.ts';
import { ACTS, kindOf, KINDS, THINGS, WHEN, WHO, WHY } from '../src/pastimes/statute/words.ts';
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
/** Somebody good at it, for so long or until something is so. */
function lived(seed: number, seconds: number, until: (s: Statute) => boolean = () => false): Life {
  // Those who are only to have lived so long go on from where the last such life stopped.
  const known = until.length === 0 ? [...lives].filter((l) => l.seed === seed && l.now <= seconds).at(-1) : undefined;
  let life = known ?? game.begin(seed);
  while (life.now < seconds && !until(of(life)) && !life.pastimes.statute!.folded) {
    life = pass(life, 5);
    const move = hint.play(of(life), game.look(life, 'statute'));
    if (move) life = game.step(life, { do: 'deed', p: 'statute', ...move });
  }
  if (until.length === 0) lives.add(life);
  return life;
}
const lives = new Set<Life>();

const law = (who: string, act: string, thing: string, more: Partial<Law> = {}): Law => ({
  id: 1, must: false, who: `who:${who}`, act: `act:${act}`, thing: `thing:${thing}`, when: '', why: '', by: 'you', made: 0, used: 0, ...more,
});
const words = [...Object.keys(WHO).map((k) => `who:${k}`), ...Object.keys(ACTS).map((k) => `act:${k}`), ...Object.keys(THINGS).map((k) => `thing:${k}`), ...Object.keys(WHEN).map((k) => `when:${k}`), ...Object.keys(WHY).map((k) => `why:${k}`)];
const someone = (want: string, wit = 9): Person => ({ name: 'Bram', trait: 'none', want, wit, since: 0, of: 'Oda' });
const day: Day = { n: 1, cast: [], dark: false, shy: false, keen: false, still: false };
const does = (board: Partial<Board>, who: Person, on: Partial<Day> = {}) => outcome({ laws: [], amends: [], ...board }, { ...day, ...on }, who, words);
const as = (atom: string, word: string, on = true) => ({ atom, word, on, at: 0 });

test('nobody ever does what a law forbids by its letter, and everybody else who could does', () => {
  for (const seed of [1, 2]) {
    const s = of(lived(seed, 1200));
    const means = meanings(s);
    for (const [i, o] of retold(s).entries()) {
      if (o.made || (o.end !== 'wrong' && o.end !== 'fine')) continue;
      for (const l of s.laws.filter((x) => !x.must)) expect(misses(l, o.way, means), `${s.last.cast[i]!.name}: ${sayLaw(l)}`).not.toEqual([]);
    }
  }
});

test('the first way round is a word that does not fit, and counting it as that word closes it', () => {
  const life = pass(game.begin(1), 12);
  const [first] = retold(of(life));
  expect(first).toMatchObject({ end: 'wrong', misses: ['act'] });
  // One word instead of another only moves the hole.
  const moved = deed(life, 'change', { at: 'L1:act', to: first!.way.act });
  expect(retold(of(moved))[0]).toMatchObject({ end: 'wrong', way: { act: 'act:take' } });
  const closed = deed(moved, 'count', { what: 'act:take', as: first!.way.act });
  expect(retold(of(closed)).some(bad)).toBe(false);
});

test('whoever has to go without thinks a little further every night', () => {
  const board = { laws: [law('grown', 'take', 'goose')] };
  const cost = [9, 19, 29].map((wit) => does({ ...board, amends: [as('act:borrow', 'act:take')] }, someone('bird', wit)));
  expect(cost[0]!.end).toBe('turnips');
  expect(cost[1]!.end).toBe('wrong');
  expect(cost[1]!.way.cost).toBeGreaterThan(9);
});

test('a word that is told to mean more stops people nobody had thought of', () => {
  const board = { laws: [law('grown', 'take', 'goose')] };
  expect(does(board, someone('mend')).end).toBe('fine');
  const wide = { ...board, amends: [as('act:borrow', 'act:take'), as('act:take', 'act:take'), as('thing:ladder', 'thing:goose'), as('thing:chair', 'thing:goose')] };
  expect(does(wide, someone('mend'))).toMatchObject({ end: 'without', law: 1 });
});

test('an exception lets those pass who have the reason, and those who say so, until it is said that saying is not enough', () => {
  const board = { laws: [law('grown', 'take', 'goose', { why: 'why:own' })], amends: ['borrow', 'lead', 'find', 'swap'].map((k) => as(`act:${k}`, 'act:take')) };
  expect(does(board, someone('own')).end).toBe('fine');
  const liar = does(board, someone('bird', 22));
  expect(liar).toMatchObject({ end: 'wrong' });
  const found = does({ ...board, amends: [...board.amends, ...['duck', 'hen'].map((k) => as(`thing:${k}`, 'thing:goose'))] }, someone('bird', 22));
  expect(found).toMatchObject({ way: { why: 'why:claim' }, misses: ['why'] });
});

test('without light nobody can read the board after dark, and by day everybody can', () => {
  const board = { laws: [law('grown', 'ring', 'bell')] };
  expect(does(board, someone('noise', 0)).end).not.toBe('wrong');
  expect(does(board, someone('noise', 0), { dark: true }).end).toBe('wrong');
  expect(does(board, someone('school', 0), { dark: true }).end).toBe('without');
});

test('two laws that contradict each other leave everybody standing, and a law can make good people do harm', () => {
  const eat = law('grown', 'eat', 'pie', { must: true });
  expect(does({ laws: [eat] }, someone('nap'))).toMatchObject({ end: 'wrong', made: true, law: 1 });
  expect(does({ laws: [eat, law('grown', 'eat', 'pie', { id: 2 })] }, someone('nap'))).toMatchObject({ end: 'stuck', law: 1, against: 2 });
});

test('whoever has to make up for something makes up for the least that counts', () => {
  const give = law('grown', 'atone', 'goose', { must: true });
  expect(does({ laws: [give] }, someone('bird')).end).toBe('back');
  expect(does({ laws: [give], amends: [as('thing:egg', 'thing:goose')] }, someone('bird'))).toMatchObject({ end: 'wrong', less: true, duty: { thing: 'thing:egg' } });
  // It is no way out of anything else.
  const other = does({ laws: [give] }, someone('seat'));
  expect(other).toMatchObject({ end: 'wrong', duty: { thing: 'thing:goose' } });
  expect(other.less).toBeUndefined();
});

test('everything anybody can do has words, and everybody who means well does no harm', () => {
  for (const [id, want] of Object.entries(WANTS)) {
    for (const kind of KINDS) for (const key of Object.keys(want[kind])) expect(words, `${id} ${kind}`).toContain(`${kind}:${key}`);
    if (want.nice) expect(harms(does({}, someone(id, 0)).way), id).toBe(false);
  }
  expect(words.every((w) => KINDS.includes(kindOf(w)))).toBe(true);
});

test('what nobody has needed for long is forgotten, and what is needed is not', () => {
  const life = lived(1, 400);
  const s = of(life);
  const changed: Life = structuredClone(life);
  of(changed).amends = [{ ...as('thing:river', 'thing:goose'), at: s.day - 30 }];
  of(changed).cast = [someone('bird', 9)];
  of(changed).laws = [law('grown', 'take', 'goose')];
  of(changed).step = 0;
  const after = of(pass(changed, 3 * 2400 * 8, false));
  expect(after.amends).toEqual([]);
  expect(after.laws.map(sayLaw)).toEqual(['Nobody takes a goose']);
});

test('a habit that counts what they did as the word closes a hole with nobody there', () => {
  const start = structuredClone(lived(1, 700));
  of(start).amends = [];
  const habit = { name: 'x', when: { p: 'statute', key: 'round' }, ifs: [], dos: [{ p: 'statute', key: 'count', args: { what: '@it', as: '@word' } }] };
  const kept = game.step({ ...start, ennui: 100, wonder: 100 }, { do: 'write', habit });
  const [without, with_] = [start, kept].map((life) => of(pass(life, 12 * 2400, false)));
  expect(with_!.amends.length).toBeGreaterThan(without!.amends.length);
  const past = (s: Statute) => s.saw.filter((end) => end === 'wrong').length;
  expect(past(with_!)).toBeLessThan(past(without!));
});

test('people see through habits that have always done the same, until one is written anew', () => {
  const life = structuredClone(lived(1, 700));
  of(life).routine = 40;
  const keen = pass(life, 2 * 2400, false);
  expect(of(keen).last.keen).toBe(true);
  const habit = { name: 'x', when: { p: 'statute', key: 'round' }, ifs: [], dos: [{ p: 'statute', key: 'count', args: { what: '@it', as: '@word' } }] };
  expect(of(pass(game.step({ ...keen, ennui: 100, wonder: 100 }, { do: 'write', habit }), 2 * 2400, false)).last.keen).toBe(false);
});

/** A life in which somebody has asked for something, with nobody to answer it yet. */
function asked(seed: number, law: Partial<Law>): Life {
  const life = structuredClone(lived(seed, 900));
  Object.assign(of(life), { petition: { by: 'Oda', day: of(life).day, edit: { do: 'law', law: { ...law_, ...law } } }, room: 4 });
  return life;
}
const { id: _, by: __, made: ___, used: ____, ...law_ } = law('grown', 'atone', 'goose', { must: true });

test('a duty that is granted is kept for days, and so is one that nobody has said no to', () => {
  for (const thing of ['thing:goose', 'thing:chair', 'thing:pie']) for (const act of ['act:atone', 'act:eat']) for (const seed of [1, 2]) {
    const start = asked(seed, { act, thing });
    for (const life of [pass(deed(deed(start, 'hear'), 'grant'), 600), pass(deed(deed(start, 'hear'), 'grant'), 40 * 2400, false), pass(start, 40 * 2400, false)]) {
      expect(of(life).day).toBeGreaterThan(of(start).day);
      expect(retold(of(life)).every((o) => o.by === undefined || of(life).laws.some((l) => l.id === o.by && l.must)), `${act} ${thing}`).toBe(true);
    }
  }
});

test('a hand that takes back what got somebody past an exception has made a habit that does it for everybody', () => {
  // Whoever asks the goose has asked.
  let life = lived(1, 2400, (s) => retold(s).some((o) => o.end === 'wrong' && o.misses.join() === 'why'));
  const [i, o] = [...retold(of(life)).entries()].find(([, x]) => x.end === 'wrong' && x.misses.join() === 'why')!;
  life = { ...life, watched: {}, heard: [{ at: life.now, key: 'statute.over', subject: '' }, { at: life.now, key: 'statute.round', subject: `p${i}` }] };
  life = deed(life, 'uncount', { what: o.way.why, as: of(life).laws.find((l) => l.id === o.law)!.why });
  expect(guess(life, game.pastimes.get('statute')!, 'uncount')).toMatchObject({ when: { key: 'round' }, dos: [{ args: { what: '@it', as: '@word' } }] });
});

test('two habits that count what they did as different words have different names', () => {
  for (const key of ['count', 'uncount'] as const) {
    const names = ['@word', 'act:eat', 'thing:goose'].map((as) => statute.deeds[key]!.called!({ what: '@it', as }));
    expect(new Set(names).size).toBe(3);
  }
});

test('to count and no longer to count each do what they say', () => {
  const start = structuredClone(lived(1, 900));
  // Nobody else writes on the board in the meantime.
  Object.assign(of(start), { petition: null, due: 9999 });
  for (const [key, on] of [['count', true], ['uncount', false]] as const) {
    const habit = { name: 'x', when: { p: 'statute', key: 'round' }, ifs: [], dos: [{ p: 'statute', key, args: { what: '@it', as: '@word' } }] };
    let life = game.step({ ...start, ennui: 100, wonder: 400 }, { do: 'write', habit });
    for (let i = 0; i < 40; i++) {
      const old = of(life).amends;
      life = pass(life, 2400, false);
      // What somebody else has scrawled there overnight is remembered for longer.
      const fresh = of(life).amends.filter((a) => a.at <= of(life).day && !old.some((b) => b.word === a.word && b.atom === a.atom));
      expect(fresh.every((a) => a.on === on), key).toBe(true);
    }
  }
});

test('nothing goes on over the head of whoever is there until they have seen what waits', () => {
  const start = asked(1, { act: 'act:atone' });
  const { day } = of(start);
  const over = { name: 'x', when: { p: 'statute', key: 'over' }, ifs: [], dos: [{ p: 'statute', key: 'morning', args: {} }] };
  const life = game.step({ ...start, ennui: 100, wonder: 400 }, { do: 'write', habit: over });
  const waiting = pass(life, 300);
  expect(of(waiting)).toMatchObject({ day, petition: { by: 'Oda' } });
  expect(game.offers(waiting).map((o) => o.key).filter((k) => ['hear', 'grant', 'refuse', 'morning'].includes(k))).toEqual(['hear']);
  // Once it has been read the habit goes on where it stopped, and in the end silence is a yes.
  const read = pass(deed(waiting, 'hear'), 400);
  expect(of(read).day).toBeGreaterThan(day + 3);
  expect(read.story.counts['statute.silence']).toBe(1);
  // With nobody there it is not waited for.
  expect(of(pass(life, 5 * 2400, false)).day).toBeGreaterThan(day + 3);
});

test('a night leaves something that was not on the board before', () => {
  for (const seed of [1, 2, 3]) {
    const life = structuredClone(lived(seed, 1500));
    Object.assign(of(life), { petition: null, reader: '' });
    const { best } = pass(game.step(life, { do: 'leave' }), 8 * 3600, false).story;
    expect(best.map((t) => t.kind), String(seed)).toContain('scrawl');
  }
});

test('nothing new is thought of in an empty room', () => {
  const life = lived(3, 700);
  const away = pass(life, 6 * 86_400, false);
  expect(of(away).step).toBe(of(life).step);
  expect(Object.keys(of(away).found).filter((w) => !(w in of(life).found) && !of(life).words.includes(w))).toEqual([]);
});

test('they write laws against whoever writes, who gets past each by its letter, and at the end asks', { timeout: 20_000 }, () => {
  let life = lived(2, 4500, (s) => s.end === 2);
  expect(of(life).laws.map(sayLaw)).toContain('Nobody wipes out a word');
  life = pass(lived(2, 5000, (s) => s.end === 6), 30);
  expect(of(life).laws).toEqual([]);
  // Struck out by whoever is still nobody, it is there again when they have thought of the next thing.
  let bold = lived(2, 5000, (s) => s.end === 3);
  bold = deed(bold, 'uncount', { what: 'who:you', as: 'who:grown' });
  bold = deed(bold, 'strike', { law: `L${of(bold).theirs}` });
  bold = pass(bold, 100);
  expect(of(bold).end).toBeGreaterThan(3);
  expect(of(bold).laws.some((l) => l.by === 'them')).toBe(true);
  // The empty board stays until somebody has looked at it and lets it be morning, whether or not they are there.
  for (const there of [true, false]) expect(of(pass(life, 20_000, there))).toMatchObject({ day: of(life).day, laws: [], end: 7 });
  expect(game.step(life, { do: 'deed', p: 'statute', key: 'morning' })).toBe(life);
  const looked = pass(deed(life, 'look'), 200);
  expect(of(looked).day).toBe(of(life).day);
  const bare = pass(deed(looked, 'morning'), 10);
  // Not even a habit writes on it on the first morning.
  const clerk = game.step({ ...looked, ennui: 99, wonder: 1000 }, { do: 'write', habit: { name: 'x', when: { p: 'statute', key: 'wrong' }, ifs: [], dos: [{ p: 'statute', key: 'forbid', args: { what: '@it', over: 'room' } }] } });
  expect(of(pass(deed(clerk, 'morning'), 30)).laws).toEqual([]);
  expect(of(pass(deed(clerk, 'morning'), 200)).laws).not.toEqual([]);
  // Nothing is as it was, unless somebody wants it back.
  expect(of(bare)).toMatchObject({ laws: [], amends: [] });
  expect(of(deed(bare, 'restore')).laws.length).toBeGreaterThan(2);
  // Whoever goes away without a word finds it as well as they remember it.
  expect(of(pass(bare, 6 * 2400, false)).laws.length).toBeGreaterThan(2);
  // Nobody is taken on to what comes next before they go themselves.
  expect(pass(bare, 200).pastimes.statute!.folded).toBe(false);
  const past = deed(bare, 'trace');
  expect(past.pastimes.statute!.folded).toBe(true);
  // While somebody is there and says nothing, it is they who write.
  let theirs = past;
  for (let i = 0; i < 12 && of(theirs).laws.length === 0; i++) theirs = pass(of(theirs).petition && !of(theirs).petition!.seen ? deed(theirs, 'hear') : theirs, 14_400);
  expect(of(theirs).laws.map((l) => l.by)).toContain('them');
});

test('a law that is kept is there when the next life opens the board, with everything it meant', () => {
  const s = of(lived(1, 900));
  const [memory] = statute.memories!.offer(s);
  const ctx = game.look(game.begin(5), 'statute');
  const next = of(game.begin(5));
  statute.memories!.take(next, JSON.parse(JSON.stringify(memory)), ctx);
  expect(next.laws.map(sayLaw)).toContain(memory!.say);
  expect(next.amends.length).toBeGreaterThan(0);
});

test('a word that cannot be made to mean another says why not', () => {
  const life = lived(1, 600);
  const ctx = Object.create(game.look(life, 'statute'), { habit: { value: 1 } }) as Ctx;
  const why = (what: string, as: string) => statute.deeds.count!.because!(of(life), { what, as }, ctx);
  expect(why('act:take', 'thing:goose')).toBe('the one could never count as the other');
  expect(why('thing:goose', 'thing:goose')).toBe('that was how it counted already');
});

test('a habit from an old save is called by words that say what it does', () => {
  const save = JSON.parse(readFileSync(new URL('./saves/v7-finished.json', import.meta.url), 'utf8')) as { life: Life };
  const [first, second] = save.life.habits;
  [first!.name, second!.name] = ['No longer count asking the thing itself as asking', 'My own words'];
  const { life } = read(JSON.stringify(save), createGame(pastimes, twists, rooms).pastimes);
  expect(life.habits.slice(0, 2).map((h) => h.name)).toEqual([`No longer count ${WHY.askit!.ing} as asking`, 'My own words']);
});

test('whoever had a petition answered by a habit is told that it was one', () => {
  for (const kind of ['granted', 'refused']) {
    const [say] = statute.tales[kind]!.say;
    expect(say!({ who: 'Oda', habit: 1 })).toMatch(/habit/);
    expect(say!({ who: 'Oda' })).not.toMatch(/habit/);
  }
});
