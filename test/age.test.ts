import { readFileSync } from 'node:fs';
import { afterEach, expect, test, vi } from 'vitest';
import { createGame } from '../src/core/game.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';
import { moveOn, tonight } from '../src/ui/odds.ts';
import { Session } from '../src/ui/session.ts';
import { ageIn, isAnyDue, judgeAll, verdictOf } from '../src/ui/verdict.ts';

/** How old the number beside a habit is, and what makes it so. */

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });
const game = createGame(pastimes, twists, rooms);
const run = (all: Generator<unknown, unknown>): void => { while (!all.next().done); };
const TEXT = readFileSync(new URL('./saves/v10-pastime-2.json', import.meta.url), 'utf8');
function open(text = TEXT): Session {
  vi.useFakeTimers({ now: (JSON.parse(text) as { wall: number }).wall, toFake: ['Date'] });
  vi.stubGlobal('localStorage', { getItem: () => text, setItem: () => {} });
  return new Session(game);
}
/** Somebody with a few habits in two places, all of whose numbers are known. */
function known(): Session {
  const session = open();
  const awake = session.life.habits.filter((x) => x.on);
  const some = ['ember', 'hamlet'].flatMap((p) => awake.filter((x) => x.when.p === p && x.dos.every((d) => d.p === p)).slice(0, 2));
  session.life = { ...session.life, habits: some };
  run(judgeAll(game, session, () => {}));
  return session;
}
const ages = (session: Session) => Object.fromEntries(session.life.habits.filter((x) => x.on).map((x) => [x.when.p, ageIn(game, session, x)?.say]));
const having = (session: Session, share: number): void => {
  const place = session.life.pastimes.hamlet!;
  const { people } = place.s as { people: unknown[] };
  session.life = { ...session.life, now: session.life.now + 300, pastimes: { ...session.life.pastimes, hamlet: { ...place, s: { ...(place.s as object), people: people.slice(0, Math.ceil(people.length * share)) } } } };
};

test('a number is old once a habit of the same place is another one, and once a good part of the people have gone, and in no other place', () => {
  const session = known();
  expect(ages(session)).toEqual({ ember: undefined, hamlet: undefined });
  const [first] = session.life.habits;
  session.send({ do: 'rest', id: first!.id, on: false });
  expect(ages(session)).toMatchObject({ ember: expect.stringMatching(/^From before “.+” was laid to rest\.$/), hamlet: undefined });
  // It is all as it was once that is taken back.
  session.send({ do: 'rest', id: first!.id, on: true });
  expect(ages(session)).toEqual({ ember: undefined, hamlet: undefined });
  having(session, 0.5);
  expect(ages(session)).toMatchObject({ ember: undefined, hamlet: expect.stringMatching(/^From 5 minutes ago, with \d+ people and not \d+\.$/) });
  // Another evening begins, in which the old number stands until it is asked again.
  const hamlet = session.life.habits.find((x) => x.when.p === 'hamlet')!;
  expect(moveOn(game, session)).toBe(true);
  expect(verdictOf(game, session, hamlet)?.age).toMatchObject({ asked: false });
  const asked = new Set<string>();
  run(judgeAll(game, session, (x) => { if (x && verdictOf(game, session, x)?.age?.asked) asked.add(x.when.p); }));
  expect([...asked]).toEqual(['hamlet']);
  expect(ages(session)).toEqual({ ember: undefined, hamlet: undefined });
  expect(isAnyDue(game, session, () => true)).toBe(false);
});

test('half an hour later all of them are asked again, whether or not anybody sees them, and until then they say how old they are', () => {
  const session = known();
  session.life = { ...session.life, now: session.life.now + 1801 };
  tonight(game, session);
  expect(ages(session)).toEqual({ ember: 'From 30 minutes ago.', hamlet: 'From 30 minutes ago.' });
  expect(isAnyDue(game, session, () => false)).toBe(true);
  run(judgeAll(game, session, () => {}, undefined, () => false));
  expect(ages(session)).toEqual({ ember: undefined, hamlet: undefined });
});

test('a page that is opened again knows how old a number is, and one from a save that does not say so is taken for old and is asked again', () => {
  const session = known();
  const text = session.text();
  expect(ages(open(text))).toEqual({ ember: undefined, hamlet: undefined });
  session.send({ do: 'rest', id: session.life.habits[0]!.id, on: false });
  expect(ages(open(session.text()))).toMatchObject({ ember: 'From before other habits were changed.', hamlet: undefined });
  const before = JSON.parse(text) as { judged: { worth: [string, { of?: unknown }][] } };
  for (const [, worth] of before.judged.worth) delete worth.of;
  const old = open(JSON.stringify(before));
  expect(ages(old)).toEqual({ ember: 'From before this page was opened.', hamlet: 'From before this page was opened.' });
  run(judgeAll(game, old, () => {}));
  expect(ages(old)).toEqual({ ember: undefined, hamlet: undefined });
});
