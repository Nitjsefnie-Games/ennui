import { readFileSync } from 'node:fs';
import { afterEach, expect, test, vi } from 'vitest';
import { again, type Night } from '../src/core/again.ts';
import { createGame } from '../src/core/game.ts';
import { habitCost } from '../src/core/habits.ts';
import { write } from '../src/core/save.ts';
import type { Done, Habit, Input, Life } from '../src/core/types.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';
import { SPAN, type Stretch } from '../src/ui/minutes.ts';
import { Session } from '../src/ui/session.ts';
import { playsWell } from './player.ts';

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

/** The last few minutes, lived again as an absence is. */

const game = createGame(pastimes, twists, rooms);
const saved = (name: string) => readFileSync(new URL(`./saves/${name}.json`, import.meta.url), 'utf8');

function page(text: string): Session {
  const stored = new Map([['ennui', text]]);
  vi.useFakeTimers({ now: (JSON.parse(text) as { wall: number }).wall, toFake: ['Date'] });
  vi.stubGlobal('localStorage', { getItem: (k: string) => stored.get(k) ?? null, setItem: (k: string, v: string) => stored.set(k, v) });
  return new Session(game);
}
function wait(session: Session, seconds: number, each: (n: number) => void = () => {}) {
  for (let n = 1; n <= seconds; n++) {
    vi.advanceTimersByTime(1000);
    session.stir();
    session.catchUp();
    each(n);
  }
}
/** Somebody who turns pages, does whatever there is to do, and forms, lays to rest and rewrites habits meanwhile. */
function busy(session: Session, seconds: number) {
  wait(session, seconds, (n) => {
    const { life } = session;
    const open = life.deal.filter((id) => life.pastimes[id]);
    if (n % 25 === 1) session.page = open[Math.floor(n / 25) % open.length]!;
    if (n % 7 === 0) {
      const all = game.offers(life).filter((o) => o.p !== 'past');
      const deed = all[(n * 31) % Math.max(1, all.length)];
      if (deed) session.send({ do: 'deed', ...deed });
      for (const id of Object.keys(session.life.tired)) {
        const [p, key] = id.split('.') as [string, string];
        if (habitCost(session.life, id) <= session.life.ennui) session.send({ do: 'form', p, key });
      }
    }
    const h = life.habits[n % Math.max(1, life.habits.length)];
    if (h && n % 40 === 0) session.send({ do: 'rest', id: h.id, on: !h.on });
    if (h && n % 90 === 0) session.send({ do: 'write', habit: { ...h, ifs: [] } });
  });
}
const lived = ({ left, to }: Stretch, did: readonly Done[]): Life => {
  let life: Life | undefined;
  for (life of game.along(left, [to], undefined, did));
  return life!;
};
const nightOf = ({ left, to }: Stretch, habits: readonly Habit[], did: readonly Done[]): Night => {
  const nights = again(game, left, habits, to, undefined, did);
  for (;;) {
    const { done, value } = nights.next();
    if (done) return value;
  }
};

test.each(['v1', 'v6-last-night', 'v6-three-finished', 'v5-second-life'])('minutes in which somebody was busy are lived again to the last number: %s', (name) => {
  const session = page(saved(name));
  busy(session, 2 * SPAN + 100);
  const { life } = session;
  const last = session.minutes.upTo(life)!;
  const kinds = new Set(last.did.flatMap((x) => ('input' in x ? [x.input.do] : [])) as Input['do'][]);
  expect([...kinds]).toEqual(expect.arrayContaining(['pass', 'deed']));
  const { pastimes: places, habits, ennui, firsts, quiet, here, at, wonder } = lived(last, last.did);
  expect({ places, habits, ennui, firsts, quiet, here, at, wonder }).toEqual({
    places: life.pastimes, habits: life.habits, ennui: life.ennui, firsts: life.firsts, quiet: life.quiet, here: life.here, at: life.at, wonder: life.wonder,
  });
});

test('time that passed at one go is looked at as often as any other', () => {
  const session = page(saved('v6-last-night'));
  vi.advanceTimersByTime(50_000);
  session.catchUp();
  wait(session, 50);
  const last = session.minutes.upTo(session.life)!;
  const { wrong, wrongs } = nightOf(last, last.left.habits, last.did);
  const looks = Object.values(wrong).flatMap((list) => list.flatMap((n = 0, i) => Array<number>(n).fill(i))).sort((a, b) => a - b);
  expect(wrongs.length).toBeGreaterThan(0);
  expect(looks).toEqual(wrongs.map((t) => Math.max(0, Math.ceil(((t.at - last.left.now) * 120) / (last.to - last.left.now)) - 1)));
});

test('there are a few minutes to go back to while somebody plays, and never more than that', () => {
  const session = page(saved('v6-last-night'));
  const back = () => session.life.now - session.minutes.upTo(session.life)!.left.now;
  wait(session, SPAN);
  expect(back()).toBe(SPAN);
  let [least, most] = [Infinity, 0];
  wait(session, 4 * SPAN, () => { [least, most] = [Math.min(least, back()), Math.max(most, back())]; });
  expect(least).toBeGreaterThanOrEqual(SPAN);
  expect(most).toBeLessThanOrEqual(2 * SPAN);
  // They are over with an absence, and nothing of them is written down.
  expect(Object.keys(JSON.parse(session.text()) as object)).not.toContain('minutes');
  vi.advanceTimersByTime(3600_000);
  session.catchUp();
  expect(session.minutes.upTo(session.life)).toBeUndefined();
});

test('where a changed habit was there first, a hand comes too late, and it is known for what', () => {
  // The candle goes out and is lit by hand, by somebody who has no habit that would do it.
  const life = playsWell(game, game.begin(4), 420);
  const match = life.habits.find((h) => h.dos[0]!.key === 'light')!;
  const session = page(write({ wall: 1e12, life: { ...life, habits: life.habits.map((h) => (h === match ? { ...h, on: false } : h)) } }));
  let struck = 0;
  wait(session, SPAN, () => { if (session.send({ do: 'deed', p: 'ember', key: 'light' })) struck += 1; });
  expect(struck).toBeGreaterThan(0);
  const last = session.minutes.upTo(session.life)!;
  const was = nightOf(last, last.left.habits, last.did);
  expect(was.late).toEqual([]);
  expect(was.counts['ember.lit']).toBe(struck);
  const now = nightOf(last, last.left.habits.map((h) => (h.id === match.id ? { ...h, on: true, ifs: [] } : h)), last.hands);
  expect(now.late.length).toBeGreaterThan(0);
  expect(now.late[0]).toMatchObject({ card: { p: 'ember', key: 'light' }, because: 'it was burning already' });
});
