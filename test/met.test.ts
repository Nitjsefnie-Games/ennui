import { readdirSync, readFileSync } from 'node:fs';
import { afterEach, expect, test, vi } from 'vitest';
import { createGame } from '../src/core/game.ts';
import { read } from '../src/core/save.ts';
import type { Life, Tale } from '../src/core/types.ts';
import { ABOUT, meetingsIn, MET } from '../src/pastimes/meet.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';
import { best, done } from '../src/ui/met.ts';
import { BROUGHT, KNOWN, Session } from '../src/ui/session.ts';

/** Whoever has been given a life by somebody else is met by somebody in it. */

const game = createGame(pastimes, twists, rooms);
const SAVES = new URL('./saves/', import.meta.url);
const text = (name: string) => readFileSync(new URL(name, SAVES), 'utf8');
/** Every save of a life in which a habit is at work. */
const lives = readdirSync(SAVES).flatMap((name): { name: string; life: Life }[] => { const { life } = read(text(name), game.pastimes); return life.habits.some((x) => x.on) ? [{ name, life }] : []; });
const openIn = (life: Life) => life.deal.filter((p) => life.pastimes[p]);

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

test('there is somebody to meet in every pastime of every save, in words that are whole', () => {
  expect(Object.keys(ABOUT).sort()).toEqual([...MET].sort());
  expect(lives.length).toBeGreaterThan(20);
  for (const { name, life } of lives) for (const p of openIn(life)) {
    const all = meetingsIn(p, life.pastimes[p]!.s, game.look(life, p));
    expect(all.length, `${name} ${p}`).toBeGreaterThan(0);
    for (const m of all) for (const say of [m.say, m.does.say, ...(m.then === undefined ? [] : [m.then])]) expect(say, `${name} ${p}`).not.toMatch(/undefined|NaN|\[object|  |\.\.|^$/);
  }
});

test('what is offered first can be done, and something good comes of it within two and a half minutes', () => {
  for (const { name, life } of lives) {
    const it = best(game, life, openIn(life));
    expect(it, name).toBeDefined();
    const { p, m } = it!;
    let now = done(game, life, p, m)!;
    expect(now, name).toBeDefined();
    if (!m.came) continue;
    const told: Tale[] = now.lately.filter((t) => !life.lately.includes(t));
    let came = m.came(now.pastimes[p]!.s, told);
    for (let i = 0; i < 160 && (!came || came.does); i++) {
      // What comes between can be seen to.
      if (came?.does) now = done(game, now, p, { does: came.does })!;
      now = game.step(now, { do: 'pass', to: now.now + 1, here: true, at: p, still: 0 }, { call: () => {}, tale: (t, w) => told.push({ ...t, w }), stuck: () => {}, touched: () => {} });
      came = m.came(now.pastimes[p]!.s, told);
    }
    expect(came?.well, `${name} ${p} ${m.say}`).toBe(true);
  }
});

/** A browser with nothing in it but what is kept there. */
function browser() {
  const kept = new Map<string, string>();
  vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => kept.set(k, v) });
  return kept;
}
test('only a life that this browser has never seen is one of somebody else, and it is that once', () => {
  const theirs = text('v5-second-life-finished.json');
  vi.useFakeTimers({ now: (JSON.parse(theirs) as { wall: number }).wall });
  browser();
  const session = new Session(game);
  expect(session.said[BROUGHT]).toBeUndefined();
  const own = session.text();
  session.bring(theirs);
  expect(session.said[BROUGHT]).toBe(1);
  // It is kept with it until they have been met, however often the page is opened before that.
  const again = new Session(game);
  expect(again.said[BROUGHT]).toBe(1);
  again.knows(BROUGHT);
  const later = again.text();
  again.bring(later);
  expect(again.said[BROUGHT]).toBe(KNOWN);
  // Neither is their own from before, nor the same one as it was at first.
  again.bring(own);
  expect(again.said[BROUGHT]).toBeUndefined();
  again.bring(theirs);
  expect(again.said[BROUGHT]).toBeUndefined();
  // Handed on once more it is new to whoever gets it, and so is every page of it.
  browser();
  const next = new Session(game);
  next.bring(later.replace('"brought":99', '"brought":99,"about hamlet":1'));
  expect(next.said[BROUGHT]).toBe(1);
  expect(next.said['about hamlet']).toBeUndefined();
});
test('a life in which no habit does anything yet is as good as a new one', () => {
  const bare = JSON.parse(text('v5-second-life-finished.json')) as { wall: number; life: Life };
  for (const h of bare.life.habits) h.on = false;
  vi.useFakeTimers({ now: bare.wall });
  browser();
  const session = new Session(game);
  session.bring(JSON.stringify(bare));
  expect(session.said[BROUGHT]).toBeUndefined();
});
