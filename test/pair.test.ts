import { readFileSync } from 'node:fs';
import { afterEach, expect, test, vi } from 'vitest';
import { createGame } from '../src/core/game.ts';
import { priceOf } from '../src/core/habits.ts';
import { read, write } from '../src/core/save.ts';
import type { HabitDraft } from '../src/core/types.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';
import { billOf, keepsAll, rowsOf, sayComes } from '../src/ui/pair.ts';
import { Session } from '../src/ui/session.ts';

/** Habits that are tried together before any of them is paid for. */

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

const game = createGame(pastimes, twists, rooms);
const old = readFileSync(new URL('./saves/v10-pastime-2.json', import.meta.url), 'utf8');
const { life } = read(old, game.pastimes);
const put = (when: string, to: string): HabitDraft => ({ name: '', when: { p: 'hamlet', key: when }, ifs: [], dos: [{ p: 'hamlet', key: 'put', args: { who: '@idle', to } }] });
const [snow, thaw] = [put('snow', 'wood'), put('thaw', 'field')];
const own = life.habits.find((x) => x.on && !x.nature)!;

test('both are tried together and each by itself, and one alone only once', () => {
  const both = { drafts: [snow, thaw], struck: [] };
  expect(rowsOf(game, life, both).map((x) => x.slate)).toEqual([both, { drafts: [snow], struck: [] }, { drafts: [thaw], struck: [] }]);
  expect(rowsOf(game, life, { drafts: [snow], struck: [] })).toHaveLength(1);
  expect(rowsOf(game, life, { drafts: [snow], struck: [own.id] }).map((x) => x.slate.struck)).toEqual([[own.id], [], [own.id]]);
  expect(rowsOf(game, life, { drafts: [], struck: [] })).toEqual([]);
});

test('both are paid for or neither, for what they take one after the other', () => {
  const rich = { ...life, ennui: 1000, wonder: 1000 };
  const slate = { drafts: [snow, thaw], struck: [own.id] };
  const bill = billOf(game, rich, slate);
  expect(bill.no).toBe('');
  let now = game.step(rich, { do: 'rest', id: own.id, on: false });
  for (const habit of slate.drafts) now = game.step(now, { do: 'write', habit });
  expect(rich.ennui - now.ennui).toBe(bill.n);
  expect(now.habits).toHaveLength(rich.habits.length + 2);
  // Enough for one of them is not enough.
  const one = priceOf(rich, game.pastimes, snow).n;
  expect(bill.n).toBeGreaterThan(one);
  expect(billOf(game, { ...rich, ennui: bill.n - 1 }, slate).no).toContain(`${bill.n} ennui`);
  expect(billOf(game, { ...rich, ennui: bill.n }, slate).no).toBe('');
});

test('where it takes more by now than there is nothing is paid, nobody rests, and all of it is still there', () => {
  vi.useFakeTimers({ now: (JSON.parse(old) as { wall: number }).wall, toFake: ['Date'] });
  vi.stubGlobal('localStorage', { getItem: () => old, setItem: () => {} });
  const session = new Session(game);
  const slate = { drafts: [snow, thaw], struck: [own.id] };
  const { n } = billOf(game, { ...session.life, ennui: 1000, wonder: 1000 }, slate);
  // It is enough for one of them.
  session.life = { ...session.life, ennui: n - 1, wonder: 1000 };
  session.triesTogether(slate);
  const { habits } = session.life;
  expect(keepsAll(game, session)).toBe(false);
  expect([session.life.habits, session.life.ennui, session.beside]).toEqual([habits, n - 1, slate]);
  session.life = { ...session.life, ennui: n };
  expect(keepsAll(game, session)).toBe(true);
  expect([session.life.ennui, session.life.habits.length, session.life.habits.find((x) => x.id === own.id)!.on]).toEqual([0, habits.length + 2, false]);
  expect(session.beside).toEqual({ drafts: [], struck: [] });
});

test('of one that nothing calls by itself that is said, and of both which of them never does anything', () => {
  const none = { odds: { better: 0, by: 0, nights: 4, changes: [] }, ways: [0, 0, 0, 0], minded: [], purpose: '', idle: [{ id: 1, name: 'B', asked: 0 }] } as const;
  const say = (drafts: HabitDraft[]) => sayComes(game, life, { who: 'With them', slate: { drafts, struck: [] } }, none);
  expect(say([thaw])).toMatch(/nothing is otherwise: nothing calls it/);
  expect(say([snow, thaw])).toMatch(/come to the same.*“B”/);
  // Whoever has it do something with what is not there any more reads that before they pay.
  const gone = { ...none, idle: [{ id: 1, name: 'B', asked: 9, why: 'It could not be done, because there was no goat.' }] };
  expect(sayComes(game, life, { who: 'With both', slate: { drafts: [snow, thaw], struck: [] } }, gone)).toMatch(/“B” never does anything on them\. It could not be done, because there was no goat\.$/);
  expect(sayComes(game, life, { who: 'With it', slate: { drafts: [snow], struck: [] } }, gone)).toMatch(/it never does anything on nights like this one\. It could not be done, because there was no goat\.$/);
});

test('that it comes to the same is said so that it is true beside the numbers over it', () => {
  const say = (...ways: number[]) => sayComes(game, life, { who: 'With both', slate: { drafts: [snow, thaw], struck: [] } }, { odds: { better: 0, by: 0, nights: ways.length, changes: [] }, ways, minded: [], purpose: '', idle: [] });
  expect(say(1, 1, -1, 1, 0, -1, -1, 1)).toBe('It goes up and down with both, and over eight nights it comes to about the same.');
  expect(say(1, -1, -1, -1)).toBe('It goes up and down with both, and over four nights it comes to about the same.');
  expect(say(0, 0, 0, -1)).toBe('Over four nights it comes to about the same with both.');
  expect(say(0, 0, 0, 0)).toBe('With both most nights come to the same.');
});

test('that both help is said with the number of nights on which they do', () => {
  const say = (nights: number) => sayComes(game, life, { who: 'With both', slate: { drafts: [snow, thaw], struck: [] } }, { odds: { better: 1, by: 60, nights, changes: [] }, ways: [], minded: [], purpose: '', idle: [] });
  expect(say(8)).toMatch(/^With both most nights are better, by 6, going by 8 nights\.$/);
  expect(say(4)).toMatch(/^With both most nights are better, by 6, on each of 4 nights tried\.$/);
});

test('what is tried together is kept in a save, and a save from before it has none', () => {
  const save = read(old, game.pastimes);
  expect(save.beside).toBeUndefined();
  const beside = { drafts: [snow, { ...thaw, id: own.id }], struck: [3] };
  expect(read(write({ ...save, beside }), game.pastimes).beside).toEqual(beside);
  // Of what nobody has words for any more nothing is left.
  const odd = { drafts: [snow, { ...thaw, when: { p: 'nowhere', key: 'thaw' } }, null], struck: ['x', 3] };
  expect(read(JSON.stringify({ ...JSON.parse(write(save)), beside: odd }), game.pastimes).beside).toEqual({ drafts: [snow], struck: [3] });
});
