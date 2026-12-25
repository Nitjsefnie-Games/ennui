import { readFileSync } from 'node:fs';
import { afterEach, expect, test, vi } from 'vitest';
import { createGame } from '../src/core/game.ts';
import type { Life } from '../src/core/types.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';
import { hastiest, leadOf } from '../src/ui/lead.ts';
import { Session } from '../src/ui/session.ts';
import { thePlace } from '../src/ui/words.ts';

/** The one sentence that a morning begins with, and whoever waits and will not wait long. */

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });
const game = createGame(pastimes, twists, rooms);
function page(name: string): Session {
  const text = readFileSync(new URL(`./saves/${name}.json`, import.meta.url), 'utf8');
  const stored = new Map([['ennui', text]]);
  vi.useFakeTimers({ now: (JSON.parse(text) as { wall: number }).wall, toFake: ['Date'] });
  vi.stubGlobal('localStorage', { getItem: (k: string) => stored.get(k) ?? null, setItem: (k: string, v: string) => stored.set(k, v) });
  return new Session(game);
}
function sleep(session: Session) {
  vi.advanceTimersByTime(8 * 3_600_000);
  session.catchUp();
}

test('the morning begins with what people say of a habit of the player’s, and leads to that habit', () => {
  const session = page('v25-first-morning');
  sleep(session);
  const lead = leadOf(game, session, [{ p: 'hamlet', say: 'Tobit has died at the Field, where you had put them.' }])!;
  expect(game.pastimes.get(lead.p)!.tales[lead.t!.kind]!.stale).toBe(true);
  expect(lead.h && session.life.habits).toContain(lead.h);
  // Whoever comes next is, on the card, the one that it is about.
  const old = page('v6-last-night');
  sleep(old);
  const next = leadOf(game, old, [])!;
  expect(next.t!.d.who).toBe('whoever is next');
  expect(next.h!.dos.some((x) => x.args.who === '@it')).toBe(true);
});

test('somebody whom the player had to do with goes before what has only never been before, and what still takes ennui is no news', () => {
  const session = page('v1');
  sleep(session);
  const alone = leadOf(game, session, []);
  const died = { p: 'hamlet', say: 'Moss has died, who knew from you what Isolde was like. Now it is only you again.' };
  expect(alone?.say).not.toBe(died.say);
  expect(leadOf(game, session, [died])).toEqual(died);
  expect(leadOf(game, session, [{ p: 'hamlet', say: 'Wick has died, and has your word. It takes 35 ennui to keep it, with 24 days left as you came back.' }])).toEqual(alone);
});

test('no morning begins as the one before it did, or with what went wrong and has a place of its own', () => {
  const session = page('v6-last-night');
  const said = new Set<string>();
  for (let night = 0; night < 4; night++) {
    sleep(session);
    const lead = leadOf(game, session, []);
    if (!lead) continue;
    const name = `${lead.t!.p}.${lead.t!.kind}`;
    const night_ = session.night()!;
    // What goes on all night is news only the first time.
    if (night_.counts[name]! > 9) expect(session.life.firsts[`tale:${name}`]).toBeGreaterThan(night_.from);
    const { bad, stale } = game.pastimes.get(lead.p)!.tales[lead.t!.kind]!;
    expect(!bad || stale).toBe(true);
    expect(said).not.toContain(lead.say);
    said.add(lead.say);
    vi.advanceTimersByTime(60_000);
    session.stir();
    session.catchUp();
  }
  expect(said.size).toBeGreaterThan(2);
});

test('whoever will not wait long is named with how long, or in the words of what became of them, and what comes again and again is not', () => {
  const life = { pastimes: { hamlet: page('v25-first-morning').life.pastimes.hamlet! } } as Pick<Life, 'pastimes'>;
  const word = { key: 'word 1', p: 'hamlet', say: 'Ibb would like your word', left: '8 days', within: 960 };
  expect(hastiest(life, [word], [])?.say).toBe('Ibb would like your word. That can wait for 8 days, and no longer.');
  expect(hastiest(life, [{ key: 'why', p: 'hamlet', say: 'Somebody asks why' }], [])).toBeUndefined();
  const owed = { p: 'hamlet', say: 'Wick has died, and has your word. It takes 35 ennui to keep it, with 24 days left as you came back.' };
  expect(hastiest(life, [{ ...word, say: 'Wick has your word', want: 'word' }], [owed])).toMatchObject({ say: owed.say, told: owed });
});

test('a page that has a “The” of its own is not given another one', () => {
  expect(['Hamlet', 'The hand'].map(thePlace)).toEqual(['the Hamlet', 'the hand']);
});
