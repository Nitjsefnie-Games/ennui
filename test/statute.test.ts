import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { createGame } from '../src/core/game.ts';
import { guess } from '../src/core/habits.ts';
import { read } from '../src/core/save.ts';
import type { Args, Ctx, Life, Pastime } from '../src/core/types.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { heads, price } from '../src/pastimes/statute/head.ts';
import { hint } from '../src/pastimes/statute/hint.ts';
import { harms, meanings, misses, outcome, type Board, type Day, type Edit, type Law, type Person } from '../src/pastimes/statute/law.ts';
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

test('they write laws against whoever writes, who gets past each by its letter, and at the end asks', () => {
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

/** A board that has been quiet for days, with a line that means a good deal by now, and somebody whom that stops. */
function tidy(ennui = 200, acts = ['borrow', 'win', 'lead', 'judge', 'eat', 'hat'], more: (s: Statute) => void = () => {}): Life {
  const life = structuredClone(lived(1, 1200));
  const s = of(life);
  life.ennui = ennui;
  Object.assign(s, { laws: [law('grown', 'take', 'goose')], amends: [...acts.map((a) => as(`act:${a}`, 'act:take')), ...['duck', 'hen', 'pie'].map((t) => as(`thing:${t}`, 'thing:goose'))], petition: null, told: 0, reader: 'here', end: 0, customs: [], head: { ...s.head, open: true, calm: 4, turnips: 0, heat: 0 } });
  more(s);
  return life;
}
const upended = (life: Life): Life => { const next = pass(deed(life, 'upend', { line: 'L1' }), 8); expect(of(next).last.fest?.line).toBe(1); return next; };

test('a line takes more the more it means, half as much again each time, and less for days with turnips', () => {
  const takes = (life: Life) => price(of(life), of(life).laws[0]!);
  const wide = takes(tidy());
  expect(wide).toBeGreaterThan(takes(tidy(200, [])));
  expect(takes(tidy(200, undefined, (s) => { Object.assign(s.head, { heat: 2, at: s.time }); }))).toBe(2 * wide);
  expect(takes(tidy(200, undefined, (s) => { Object.assign(s.head, { heat: 2, at: s.time - 2400 }); }))).toBe(wide);
  expect(takes(tidy(200, undefined, (s) => { s.head.turnips = 2; }))).toBe(wide - 2);
  const life = tidy(wide - 1);
  expect(game.step(life, { do: 'deed', p: 'statute', key: 'upend', args: { line: 'L1' } })).toBe(life);
  expect(deed(tidy(wide), 'upend', { line: 'L1' }).ennui).toBe(0);
});

test('for a day everybody does what the line forbids, each something else, and its words lose that', () => {
  const s = of(upended(tidy()));
  const all = retold(s);
  expect(all.length).toBeGreaterThan(2);
  for (const o of all) {
    expect(o.end).toBe('fine');
    expect(['borrow', 'win', 'lead', 'judge', 'eat', 'hat', 'take'].map((a) => `act:${a}`)).toContain(o.way.act);
  }
  expect(new Set(all.map((o) => o.way.act)).size).toBe(Math.min(6, all.length));
  for (const o of all) if (o.way.act !== 'act:take') expect(meanings(s)('act:take', o.way.act)).toBe(false);
  expect(s.laws).toHaveLength(1);
});

test('one thing that was done can stay: no line speaks of it any more, and nobody is the worse for it', () => {
  let life = upended(tidy());
  const did = of(life).last.fest!.ways.map((w) => w.split(' ')[1]!);
  life = deed(life, 'custom', { what: did[0]! });
  expect(of(life).customs.map((c) => c.act)).toEqual([did[0]]);
  // It is asked once a day, and there is room for two.
  expect(game.step(life, { do: 'deed', p: 'statute', key: 'custom', args: { what: did[1]! } })).toBe(life);
  of(life).customs = [{ act: 'act:sit', at: 0 }, { act: 'act:lie', at: 0 }];
  of(life).head.left = [did[1]!];
  expect(of(deed(life, 'custom', { what: did[1]! })).customs.map((c) => c.act)).toEqual(['act:lie', did[1]]);
  const board = { laws: [law('grown', 'take', 'goose')], amends: [as('act:borrow', 'act:take')] };
  expect(does(board, someone('bird', 9)).end).toBe('turnips');
  for (const how of ['letter', 'meant'] as const) expect(does({ ...board, how, customs: [{ act: 'act:borrow' }] }, someone('bird', 9))).toMatchObject({ end: 'fine', way: { act: 'act:borrow' } });
});

test('nobody is asked before all has been well for days with turnips in them, and nothing comes of saying nothing', () => {
  let life = tidy(200, undefined, (s) => { Object.assign(s.head, { open: false, calm: 0 }); });
  expect(heads(of(life))).toEqual([]);
  of(life).cast.forEach((p) => { Object.assign(p, { want: 'bird', wit: 0, since: of(life).day }); });
  for (let i = 0; i < 400 && !of(life).head.open; i++) {
    life = structuredClone(pass(life, 5));
    for (const p of of(life).cast) Object.assign(p, { want: 'bird', wit: 0, since: of(life).day });
    of(life).petition = null;
  }
  expect(of(life).head.open).toBe(true);
  expect(of(life).laws).toHaveLength(1);
});

test('a petition that a habit has answered unread can be read, and had back, and then no habit touches it', () => {
  const life = tidy();
  of(life).petition = { by: 'Oda', edit: { do: 'word', law: 1, kind: 'when', to: 'when:night' }, day: of(life).day };
  of(life).can.when = true;
  const habit = (l: Life) => Object.create(game.look(l, 'statute'), { habit: { value: 7 } }) as Ctx;
  statute.deeds.refuse!.act(of(life), {}, habit(life));
  expect(of(life)).toMatchObject({ petition: null, answered: { how: 'refused', habit: 7 } });
  expect(of(life).answered!.what).toBe('Nobody takes a goose after dark');
  const back = deed(life, 'reopen', { what: 'petition' });
  expect(of(back)).toMatchObject({ petition: { by: 'Oda', seen: true }, answered: null });
  for (const key of ['refuse', 'grant']) expect(statute.deeds[key]!.can(of(back), {}, habit(back))).toBe(false);
  expect(of(deed(back, 'grant')).laws[0]!.when).toBe('when:night');
});

test('a petition that somebody has opened is theirs for as long as they look at it, and their habits’ again once they have turned away', () => {
  const life = pass(tidy(), 1);
  const petition = { by: 'Oda', edit: { do: 'word', law: 1, kind: 'when', to: 'when:night' }, day: of(life).day } as const;
  of(life).petition = petition;
  of(life).can.when = true;
  const minded = (on: string) => {
    let now = game.step(deed(life, 'hear'), { do: 'write', habit: { name: 'no', when: { p: 'statute', key: 'petition' }, ifs: [], dos: [{ p: 'statute', key: 'refuse', args: {} }] } });
    now = game.step(now, { do: 'write', habit: { name: 'on', when: { p: 'statute', key: 'over' }, ifs: [], dos: [{ p: 'statute', key: 'morning', args: {} }] } });
    let seconds = 0;
    for (; of(now).petition && seconds < 600; seconds++) now = game.step(now, { do: 'pass', to: now.now + 1, here: true, at: on });
    return { seconds, how: of(now).asked.at(-1)!.how };
  };
  const [stays, goes] = [minded('statute'), minded('')];
  expect(stays.seconds).toBeGreaterThan(120);
  expect(stays.how).toBe('granted');
  expect(goes.seconds).toBeLessThan(stays.seconds);
  expect(goes.how).toBe('refused');
});

test('a petition that had been read in an older save is still before whoever read it', () => {
  const save = JSON.parse(readFileSync(new URL('./saves/v1-pastime-6.json', import.meta.url), 'utf8')) as { life: Life };
  of(save.life).petition!.seen = true;
  expect(of(read(JSON.stringify(save), createGame(pastimes, twists, rooms).pastimes).life).petition).toMatchObject({ by: 'Tamsin', seen: true, open: true });
});

test('a board from before any line stood on its head goes on as it was', () => {
  const whole = createGame(pastimes, twists, rooms);
  const text = readFileSync(new URL('./saves/v11-pastimes-3-and-6.json', import.meta.url), 'utf8');
  const was = of((JSON.parse(text) as { life: Life }).life);
  const { life } = read(text, whole.pastimes);
  expect(of(life)).toMatchObject({ laws: was.laws, amends: was.amends, day: was.day, how: was.how, customs: [], answered: null, head: { open: false } });
  expect(of(whole.step(life, { do: 'pass', to: life.now + 120, here: true, at: 'statute' })).day).toBeGreaterThan(was.day);
});

test('nobody goes on asking for what a hand has seen to, or about a line that is gone', () => {
  const asks = (edit: Edit) => tidy(200, undefined, (s) => { s.can.when = true; s.laws.push({ ...s.laws[0]!, id: 2, act: 'act:ring', thing: 'thing:bell' }); s.petition = { by: 'Oda', edit, day: s.day }; });
  const done = deed(asks({ do: 'count', atom: 'thing:egg', word: 'thing:goose', on: true }), 'count', { what: 'thing:egg', as: 'thing:goose' });
  expect(of(done).petition).toBeNull();
  expect(of(done).asked.at(-1)).toEqual({ by: 'Oda', what: 'An egg is a goose', how: 'granted' });
  expect(done.lately.map((x) => x.kind)).toContain('moot');
  const gone = deed(asks({ do: 'word', law: 2, kind: 'when', to: 'when:night' }), 'strike', { law: 'L2' });
  expect(of(gone).petition).toBeNull();
  expect(gone.lately.find((x) => x.kind === 'withdrawn')!.d.what).toBe('Nobody rings a bell after dark');
  // What is about something else is asked for as before.
  expect(of(deed(asks({ do: 'word', law: 1, kind: 'when', to: 'when:night' }), 'strike', { law: 'L2' })).petition).not.toBeNull();
});

test('what a hand has said yes or no to can be read for some days', () => {
  for (const [key, how] of [['grant', 'granted'], ['refuse', 'refused']] as const) {
    const life = tidy(200, undefined, (s) => { s.can.when = true; s.due = 9999; s.petition = { by: 'Oda', edit: { do: 'word', law: 1, kind: 'when', to: 'when:night' }, day: s.day }; });
    const after = deed(deed(life, 'hear'), key);
    expect(of(after)).toMatchObject({ petition: null, answered: { what: 'Nobody takes a goose after dark', how, habit: 0 } });
    expect(of(pass(after, 60 * 20)).answered).toBeNull();
  }
});
