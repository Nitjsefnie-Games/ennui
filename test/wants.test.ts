import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { createGame } from '../src/core/game.ts';
import { read } from '../src/core/save.ts';
import type { Life } from '../src/core/types.ts';
import type { Ember } from '../src/pastimes/ember/rules.ts';
import type { Dead, Hamlet, Person } from '../src/pastimes/hamlet/rules.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { waitsFor } from '../src/pastimes/hamlet/bucket.ts';
import { LARGE, minutes, nearest, wantsOf } from '../src/pastimes/wants.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';
import { affordable, isGoal, toCome, tooDear } from '../src/ui/ennui.ts';
import { sayMore } from '../src/ui/left.ts';

/** What ennui could be for, as whoever touches the number is told. */

const game = createGame(pastimes);

test('how long something takes yet is said in whole minutes, and is never none', () => {
  expect([1, 60, 61, 420].map(minutes)).toEqual(['1 minute', '1 minute', '2 minutes', '7 minutes']);
});

test('in every pastime something large is still to come when it opens, with what it takes and something to be curious about, each another one', () => {
  const says = new Set<string>();
  for (const { id } of pastimes) {
    const life = game.begin(1, id === 'understudy' ? ['ember', id] : [id]);
    const s = life.pastimes[id]?.s ?? game.pastimes.get(id)!.begin(game.look(life, 'ember'));
    const { all, soon } = wantsOf(id, s);
    expect(all, id).toEqual([]);
    expect(soon!.n, id).toBeGreaterThanOrEqual(LARGE[0]);
    expect(soon!.n, id).toBeLessThanOrEqual(LARGE[1]);
    says.add(soon!.say);
    expect(soon!.when, id).toMatch(/^(once|in about|as soon as|when) /);
  }
  expect(says.size).toBe(pastimes.length);
});

test('something large is there with what it takes before anybody is told what it is, by whoever has said that they want it', () => {
  const begun = game.begin(1, ['ember']);
  const life: Life = structuredClone({ ...begun, ennui: 100 });
  (life.pastimes.ember!.s as Ember).end.open = 1;
  const wants = (l: Life) => wantsOf('ember', l.pastimes.ember!.s);
  const [want] = wants(life).all;
  // It is another thing that is still to come, if any.
  expect(wants(life).soon).toBeUndefined();
  expect(want).not.toHaveProperty('say');
  expect(want!.n).toBeGreaterThanOrEqual(LARGE[0]);
  expect(want!.n).toBeLessThanOrEqual(LARGE[1]);
  const put = game.step(life, { do: 'deed', p: 'ember', key: 'scratch', args: { what: 'end' } });
  expect(wants(put).all).toEqual([{ key: want!.key, n: want!.n, say: expect.any(String), put: true }]);
  // What somebody saves for is in front however little there is, and anything else as large once it could be had.
  expect([isGoal({ ...put, ennui: 0 }, 'ember', 'end'), isGoal(life, 'ember', 'end'), isGoal({ ...life, ennui: want!.n - 1 }, 'ember', 'end')]).toEqual([true, true, false]);
  // It is no news that it could be had once somebody has looked, whatever it is called since.
  expect(affordable(life)).toEqual(affordable(put));
  expect(affordable(life)).toHaveLength(1);
  expect(affordable({ ...life, ennui: want!.n - 1 })).toEqual([]);
  // What is said is what it takes: a part of it is paid for, and the rest is less by as much.
  const watched = game.step(put, { do: 'deed', p: 'ember', key: 'watch', args: { what: 'end' } });
  expect(wants(watched).all[0]!.n).toBe(want!.n - (put.ennui - watched.ennui));
});

test('whoever has more than small things take has one large thing before them that is still to come, but where there are two to choose from already', () => {
  const life: Life = structuredClone({ ...game.begin(1, ['ember', 'hamlet', 'bazaar']), ennui: 60 });
  expect(toCome(life)?.p).toBe('ember');
  expect(toCome({ ...life, ennui: 19 })).toBeUndefined();
  (life.pastimes.ember!.s as Ember).end.open = 1;
  // There is one still that nobody has spoken of, and it is not that one.
  expect(toCome(life)?.p).not.toBe('ember');
  expect(toCome(life, 1)).toBeUndefined();
});

test('of what is still to come it is the one that is sure to, then the one that comes first by itself, and last what waits for something to happen', () => {
  const soon = (n: number, more: object = {}) => ({ n, say: String(n), when: 'once', ...more });
  const [waits, late, early, sure] = [soon(36), soon(40, { in: 900 }), soon(90, { in: 60 }), soon(100, { in: 9000, sure: true })];
  expect(nearest([waits, late, early, sure])).toBe(sure);
  expect(nearest([waits, late, early])).toBe(early);
  expect(nearest([soon(50), waits])).toBe(waits);
  expect(nearest([])).toBeUndefined();
});

test('the matter that everybody has heard about says what it waits for, and comes as soon as that is so', () => {
  let life: Life = structuredClone(read(readFileSync(new URL('./saves/v20-asked-for-and-lent.json', import.meta.url), 'utf8'), createGame(pastimes, twists, rooms).pastimes).life);
  const village = (l: Life) => l.pastimes.hamlet!.s as Hamlet;
  const [a, b] = village(life).people.filter((p) => p.trait !== 'goat' && p.trait !== 'looks').filter((p, i, all) => all.findIndex((x) => x.trait === p.trait) === i) as [Person, Person];
  Object.assign(village(life), { story: 90, waits: '', choice: '', word: { who: 0, given: false, till: 99_999 }, coat: { at: village(life).company, is: 'gone', n: 1, beside: [], when: 0, peace: [] } });
  Object.assign(village(life).bucket, { n: 0, sides: [] });
  expect(waitsFor(village(life), 20)).toContain('not at all alike');
  Object.assign(village(life).bucket, { n: 2, sides: [{ name: a.name, trait: a.trait }, { name: b.name, trait: b.trait }] });
  expect(waitsFor(village(life), 20)).toBeLessThanOrEqual(0);
  // Something that has no answer yet holds it up, and it comes next.
  Object.assign(village(life), { choice: 'statue', until: village(life).day + 9 });
  expect(waitsFor(village(life), 20)).toContain('an answer');
  const pass = (seconds: number) => { for (let i = 0; i < seconds && village(life).bucket.open === 0; i += 10) life = game.step(life, { do: 'pass', to: life.now + 10, here: true, at: 'hamlet' }); };
  pass(120);
  expect(village(life).bucket.open).toBe(0);
  Object.assign(village((life = structuredClone(life))), { choice: '' });
  pass(100);
  expect(village(life).bucket.open).toBeGreaterThan(0);
});

test('a page whose story has been told names what there is to do for its own sake or is still to come, and never sends anybody away who has not seen all of it', () => {
  const life = game.begin(1, ['ember']);
  const ember = game.pastimes.get('ember')!;
  const s = life.pastimes.ember!.s as Ember;
  const at = (more: Partial<Life>, end: object, hall = false): Life => ({ ...life, ...more, pastimes: { ...life.pastimes, ember: { ...life.pastimes.ember!, s: { ...s, end: { ...s.end, ...end }, hall: { ...s.hall, open: hall } } } } });
  expect(sayMore(ember, at({}, {}), 'Over.')).toContain('still to come');
  expect(sayMore(ember, at({}, { open: 1 }, true), 'Over.')).toContain('hands');
  expect(sayMore(ember, at({}, { open: 1 }), 'Over.')).not.toContain('Over.');
  expect(sayMore(ember, at({ firsts: Object.fromEntries(Object.keys(ember.tales).map((kind) => [`tale:ember.${kind}`, 1])) }, { open: 1 }), 'Over.')).toBe('Over.');
});

test('another moment by heart is only too dear while there is one to learn', () => {
  const all = createGame(pastimes, [], rooms);
  const begun = all.begin(1, ['ember']);
  const over = (best: Life['story']['best']): Life => all.step({ ...begun, no: 2, ennui: 39, story: { ...begun.story, best } }, { do: 'pass', to: 1, here: true });
  expect(tooDear(over([{ at: 0, p: 'ember', kind: 'blown', d: {}, w: 14, h: 0, card: 0 }]))).toEqual([40]);
  expect(tooDear(over([]))).toEqual([]);
});

test('a word to somebody who is alive says when it will be due, and is nothing that could be had yet', () => {
  const life: Life = { ...read(readFileSync(new URL('./saves/v12-purse.json', import.meta.url), 'utf8'), createGame(pastimes, twists, rooms).pastimes).life, ennui: 500 };
  const s = structuredClone(life.pastimes.hamlet!.s) as Hamlet;
  const who = s.people.find((p) => p.trait !== 'goat')!;
  Object.assign(who, { till: s.day + 3 });
  s.word = { who: who.id, given: true, till: 0 };
  const word = (x: Hamlet) => wantsOf('hamlet', x).all.find((w) => w.key === 'word')!;
  expect(word(s)).toMatchObject({ say: `your word to ${who.name}`, at: `p${who.id}`, due: expect.stringContaining('alive') });
  expect(word(s).due).toContain('3 days');
  const of = (x: Hamlet): Life => ({ ...life, pastimes: { ...life.pastimes, hamlet: { ...life.pastimes.hamlet!, s: x } } });
  expect(affordable(of(s))).not.toContain('hamlet word');
  const dead = { ...s, people: s.people.filter((p) => p !== who), dead: [{ id: who.id, name: who.name, days: 20 } as Dead, ...s.dead], word: { ...s.word, till: s.day + 9 } };
  expect(word(dead).due).toContain('9 days');
  expect(affordable(of(dead))).toContain('hamlet word');
});
