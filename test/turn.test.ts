import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { createGame } from '../src/core/game.ts';
import { read, write } from '../src/core/save.ts';
import type { Life, Tale } from '../src/core/types.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { hamlet, type Hamlet } from '../src/pastimes/hamlet/rules.ts';
import { isNew } from '../src/pastimes/hamlet/turn.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';

/** What is new in pastime 2 and wants something of a hand comes one thing at a time, and nothing is lost by that. */

const game = createGame(pastimes, twists, rooms);
const village = (l: Life) => l.pastimes.hamlet!.s as Hamlet;
/** A village late in its story in which nothing of all that has come yet, and all of it is due. */
function town(so: (s: Hamlet) => void = () => {}): Life {
  const { life } = read(readFileSync(new URL('./saves/v10-pastime-2.json', import.meta.url), 'utf8'), game.pastimes);
  Object.assign(life, { habits: [], ennui: 100 });
  const s = village(life);
  Object.assign(s, { story: 80, waits: '', choice: '', word: { who: 0, given: false, till: 99_999 }, grain: 900, fuel: 900, hunger: { ...s.hunger, due: '' }, memory: { ...s.memory, due: 0, asking: false }, bench: { made: 0, at: '' }, people: s.people.filter((p) => p.trait !== 'goat') });
  for (const p of s.people) Object.assign(p, { hate: 0, sulks: false, asked: 0, wish: p.at || 'field', hurt: 0, ill: 0, till: s.day + 90 });
  so(s);
  return life;
}
const NEW = /^(bench-made|coat|goat|goatagain|odd-.*|left-\d|cradle-made|asked-first|days-thought|back.*|lights|bucket|word-asked)$/;
/** There is bread for all of them. */
const fed = (l: Life): Life => { village((l = structuredClone(l))).grain = 900; return l; };
/** What comes in so many seconds of company, and when. */
function watch(life: Life, seconds: number, each: (l: Life) => Life = (l) => l, here = true): { life: Life; came: { kind: string; at: number }[] } {
  const came: { kind: string; at: number }[] = [];
  const from = life.now;
  while (life.now < from + seconds) {
    life = game.step(life, { do: 'pass', to: life.now + 10, here, at: 'hamlet' }, { call() {}, tale: (t: Tale) => { if (t.p === 'hamlet' && NEW.test(t.kind)) came.push({ kind: t.kind, at: t.at - from }); } });
    life = each(life);
  }
  return { life, came };
}

test('of all that is due at once one comes at a time, with a while for each, and all of it comes', () => {
  const { came } = watch(town(), 1200, fed);
  for (const kind of [/^bench-made$/, /^coat$/, /^goat/]) expect(came.map((x) => x.kind)).toContainEqual(expect.stringMatching(kind));
  expect(came.filter((x) => x.kind.startsWith('odd-')).length).toBeGreaterThan(0);
  came.slice(1).forEach((x, i) => expect(x.at - came[i]!.at, `${x.kind} after ${came[i]!.kind}`).toBeGreaterThanOrEqual(60));
});

test('what nobody has touched has the page to itself for longer than what somebody has', () => {
  const second = (touch: boolean): number => {
    const { came } = watch(town((s) => { s.odd = ['bees', 'flood', 'stone', 'theatre', 'twins', 'choir', 'beloved', 'statue', 'elder']; }), 500, (l) => (touch && village(l).coat?.is === 'hangs' ? game.step({ ...l, ennui: 100 }, { do: 'deed', p: 'hamlet', key: 'coat', args: { what: 'coat' } }) : l));
    expect(came[0]!.kind).toBe('coat');
    return came[1]!.at - came[0]!.at;
  };
  expect(second(false)).toBeGreaterThan(second(true));
});

test('who goes without is asked before anything new is, and what comes only in winter does not wait for the next one', () => {
  const hungry = town((s) => { s.grain = 0; s.soil = 0; for (const p of s.people) p.at = 'wood'; s.without = { ...s.without, till: s.day + 3 }; });
  expect(watch(hungry, 40).came).toEqual([]);
  const snow = town((s) => { const on = (20 - (s.day % 24) + 24) % 24; s.day += on; for (const p of s.people) { p.born += on; p.till += on; } s.cradle.made = false; s.turn = { what: 'coat', at: s.company, due: {}, days: true, word: true }; s.coat = { n: 0, at: s.company, is: 'hangs', beside: [], when: 0, peace: [] }; });
  expect(watch(snow, 80).came.map((x) => x.kind)).toEqual(['cradle-made']);
});

test('where nothing has come for long the next thing comes sooner than on its own day', () => {
  const early = (quiet: number) => watch(town((s) => { Object.assign(s, { story: 34, news: 34, seen: 34, turn: { what: 'odd', at: s.company - quiet, due: {}, days: true, word: true } }); }), 30).came.map((x) => x.kind);
  expect(early(0)).toEqual([]);
  expect(early(400).length).toBe(1);
});

test('with nobody there nothing waits for anything else', () => {
  const night = (turn?: Hamlet['turn']) => {
    const life = town((s) => { if (turn) s.turn = turn; });
    const { turn: _, ...rest } = village(game.step(life, { do: 'pass', to: life.now + 8 * 3600 }));
    return rest;
  };
  expect(night({ what: 'coat', at: village(town()).company, due: {}, days: true, word: true })).toEqual(night());
});

test('that somebody can have some of somebody’s days is said by itself, after the first evening has been asked for', () => {
  const life = town((s) => { s.asks.ever = true; s.people.slice(0, 2).forEach((p) => { p.till = s.day + 9; }); s.turn = { what: 'evenings', at: s.company, due: {}, days: false, word: false }; s.story = 45; s.coat = { n: 0, at: s.company, is: 'gone', beside: [], when: 0, peace: [] }; s.odd = ['bees', 'flood', 'stone', 'theatre', 'twins', 'choir', 'beloved', 'statue', 'elder']; });
  const [old, young] = [village(life).people[0]!, village(life).people.at(-1)!];
  const lends = (l: Life) => game.pastimes.get('hamlet')!.deeds.lend!.can(village(l), { who: `p${old.id}`, of: `p${young.id}` }, game.look(l, 'hamlet'));
  expect(lends(life)).toBe(false);
  const { life: later, came } = watch(life, 160);
  expect(came.map((x) => x.kind)).toContain('days-thought');
  expect(lends(later)).toBe(true);
});

test('whoever has sat up with somebody before any of this was written down can still give somebody days, and offer their word', () => {
  const life = town((s) => { s.asks.ever = true; s.turn = null; s.people[0]!.till = s.day + 5; });
  const back = read(write({ wall: 0, life }), game.pastimes).life;
  const can = (l: Life) => ['lend', 'offer'].map((key) => game.pastimes.get('hamlet')!.deeds[key]!.can({ ...village(l), word: { who: 0, given: false, till: 0 } }, { who: `p${village(l).people[0]!.id}`, of: `p${village(life).people.at(-1)!.id}` }, game.look(l, 'hamlet')));
  expect(can(back)).toEqual([true, true]);
  // Nor once the first of all that has come.
  expect(can(watch(back, 30).life)).toEqual([true, true]);
});

test('what somebody has only been offered is new still, and what they have begun is not, in this life or in the next', () => {
  const life = { ...town((s) => { s.coat = { n: 0, at: s.company, is: 'hangs', beside: [], when: 0, peace: [] }; s.bench = { made: s.day, at: '' }; }), firsts: { 'deed:hamlet.bench': 1, 'deed:hamlet.coat': 1 } } as Life;
  expect([isNew(life, 'bench'), isNew(life, 'coat')]).toEqual([true, true]);
  const sat = game.step(life, { do: 'deed', p: 'hamlet', key: 'bench', args: { to: 'field' } });
  expect([isNew(sat, 'bench'), isNew(sat, 'coat')]).toEqual([false, true]);
  expect(isNew({ firsts: {}, known: { 'tale:hamlet.bench-sat': true } }, 'bench')).toBe(false);
  // Whatever is told of having begun with something can be told.
  for (const what of ['days', 'cradle', 'post', 'bucket', 'coat', 'evenings', 'pleas', 'ears', 'bench', 'day'] as const) expect(Object.keys(hamlet.tales).some((x) => !isNew({ firsts: { [`tale:hamlet.${x}`]: 1 }, known: {} }, what)), what).toBe(true);
});
