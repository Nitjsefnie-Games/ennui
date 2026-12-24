import { readFileSync } from 'node:fs';
import { afterEach, expect, test, vi } from 'vitest';
import { createGame } from '../src/core/game.ts';
import { read, type Begun } from '../src/core/save.ts';
import type { HabitDraft } from '../src/core/types.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';
import { blank, isChanged, placesOn } from '../src/ui/habits.ts';
import { Session } from '../src/ui/session.ts';

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

/** What somebody was writing when they closed the page over it is there when they come back. */

const game = createGame(pastimes, twists, rooms);
const old = readFileSync(new URL('./saves/v21-asked-for-and-tried.json', import.meta.url), 'utf8');
function open(text: string): Session {
  vi.useFakeTimers({ now: (JSON.parse(text) as { wall: number }).wall, toFake: ['Date'] });
  vi.stubGlobal('localStorage', { getItem: () => text, setItem: () => {} });
  return new Session(game);
}
const writing = (draft: HabitDraft): Begun => ({ draft, from: blank('ember') });
const half = (key: string): HabitDraft => blank('ember', { p: 'ember', key });

test('a save from before drafts were kept has none, and one that is begun in it is there again once the page is opened anew', () => {
  expect(read(old, game.pastimes).begun).toBeUndefined();
  const session = open(old);
  expect(session.begun).toEqual([]);
  const [first, more] = [writing(half('dark')), writing({ ...half('dark'), dos: [{ p: 'ember', key: 'light', args: {} }] })];
  session.writes(undefined, first);
  session.writes(first, more);
  const again = open(session.text());
  expect(again.begun).toEqual([more]);
  // Once it is kept or let go there is nothing to come back to.
  again.writes(again.begun[0]);
  expect(open(again.text()).begun).toEqual([]);
});

test('other words on a habit take the place of those that were begun on it before, and are gone with the habit', () => {
  const session = open(old);
  const { id, name, when, ifs, dos } = session.life.habits.find((x) => !x.nature)!;
  const from = { id, name, when, ifs, dos };
  session.writes(undefined, { from, draft: { ...from, name: 'one' } });
  session.writes(undefined, { from, draft: { ...from, name: 'two' } });
  expect(session.begun.map((x) => x.draft.name)).toEqual(['two']);
  session.send({ do: 'forget', id });
  expect(session.begun).toEqual([]);
});

test('what is known of a card goes with that card when somebody goes on with a draft, and not with the place where it stood', () => {
  const [low, high] = [{ p: 'ember', key: 'wax', op: 'under', v: 300 }, { p: 'ember', key: 'force', op: 'atLeast', v: 3 }] as const;
  const from: HabitDraft = { ...half('dark'), ifs: [low, high], dos: [{ p: 'ember', key: 'light', args: {} }] };
  expect(placesOn(from, from)).toEqual([0, 1, 2, 3]);
  expect(placesOn(from, { ...from, ifs: [high] })).toEqual([0, 2, 3]);
  expect(placesOn(from, { ...from, ifs: [{ ...low, v: 500 }, high] })).toEqual([0, -1, 2, 3]);
  // The same card twice is two cards.
  expect(placesOn({ ...from, ifs: [low, low] }, { ...from, ifs: [low, low, low] })).toEqual([0, 1, 2, -1, 3]);
});

test('another name is something to come back to as well, and what has been put back as it was is not', () => {
  const from: HabitDraft = { ...half('dark'), name: 'Strike a match', dos: [{ p: 'ember', key: 'light', args: {} }] };
  expect(isChanged(game, from, structuredClone(from))).toBe(false);
  expect(isChanged(game, from, { ...from, name: 'Not again' })).toBe(true);
  expect(isChanged(game, from, { ...from, ifs: [{ p: 'ember', key: 'wax', op: 'under', v: 300 }] })).toBe(true);
  expect(isChanged(game, half('dark'), { ...half('dark'), name: 'Mine' })).toBe(true);
});

test('no more than the last few are kept, they go with the life and come back with it', () => {
  const session = open(old);
  for (const key of ['dark', 'smoke', 'low', 'draught']) session.writes(undefined, writing(half(key)));
  const kept = session.begun.map((x) => x.draft.when.key);
  expect(kept).toEqual(['smoke', 'low', 'draught']);
  session.ended = { life: session.life, laid: [], begun: session.begun };
  session.writes(session.begun[0]);
  session.takeBack();
  expect(session.begun.map((x) => x.draft.when.key)).toEqual(kept);
});

test('one with a word that there is not any more is left out, and the save can be read all the same', () => {
  const save = JSON.parse(old) as Record<string, unknown>;
  const good = writing(half('dark'));
  const begun = [good, writing(half('never')), writing({ ...half('dark'), dos: [{ p: 'nowhere', key: 'light', args: {} }] }), { draft: null }, 'dark'];
  expect(read(JSON.stringify({ ...save, begun }), game.pastimes).begun).toEqual([good]);
});
