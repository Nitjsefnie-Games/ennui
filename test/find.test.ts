import { readFileSync } from 'node:fs';
import { afterEach, expect, test, vi } from 'vitest';
import { createGame } from '../src/core/game.ts';
import { placeOf } from '../src/core/habits.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';
import { find } from '../src/ui/find.ts';
import { Session } from '../src/ui/session.ts';
import { nameIn } from '../src/ui/words.ts';

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

const game = createGame(pastimes, twists, rooms);
function page(save: string): Session {
  const text = readFileSync(new URL(`./saves/${save}.json`, import.meta.url), 'utf8');
  vi.useFakeTimers({ now: (JSON.parse(text) as { wall: number }).wall, toFake: ['Date'] });
  vi.stubGlobal('localStorage', { getItem: () => text, setItem: () => {} });
  return new Session(game);
}
const names = (session: Session, text: string) => find(game, session, text).map(({ x }) => nameIn(game, session.life, x));

test('a habit is found by the beginnings of words on its cards, in any order, and by its place', () => {
  const session = page('v11-pastimes-3-and-6');
  const x = session.life.habits.find((y) => y.when.key === 'comes')!;
  // “When someone stands at the table”
  expect(names(session, 'TAB stands')).toContain(nameIn(game, session.life, x));
  expect(names(session, 'able tands')).toEqual([]);
  const place = find(game, session, 'bazaar');
  expect(place.length).toBeGreaterThan(0);
  expect(new Set(session.life.habits.filter((x) => placeOf(x) === 'bazaar'))).toEqual(new Set(place.filter((y) => placeOf(y.x) === 'bazaar').map((y) => y.x)));
  expect(find(game, session, '  ')).toEqual([]);
  expect(find(game, session, 'nobody would write this')).toEqual([]);
});

test('by the name of somebody those are found that have done something with them, the last of them first, and it is said what', () => {
  const session = page('v10-pastime-2');
  const s = session.life.pastimes.hamlet!.s as { people: { id: number; name: string }[] };
  const { hands } = session.life;
  const moved = s.people.find((p) => hands.all.some((y) => y.p === 'hamlet' && y.what === `p${p.id}` && session.life.habits.some((x) => x.id === y.by)))!;
  const found = find(game, session, moved.name.toLowerCase());
  const by = new Set(hands.all.filter((y) => y.what === `p${moved.id}`).map((y) => y.by));
  expect(found.length).toBeGreaterThan(0);
  expect(found.every(({ x, did }) => by.has(x.id) && !!did)).toBe(true);
  expect(found[0]!.x.id).toBe(hands.all.findLast((y) => y.what === `p${moved.id}` && session.life.habits.some((x) => x.id === y.by))!.by);
});
