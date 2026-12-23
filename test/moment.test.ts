import { afterEach, expect, test, vi } from 'vitest';
import { again, onlyAt, withDraft, type Night } from '../src/core/again.ts';
import { sayTale } from '../src/core/chronicle.ts';
import { createGame, fresh } from '../src/core/game.ts';
import { write } from '../src/core/save.ts';
import type { Done, Habit, HabitDraft, Life } from '../src/core/types.ts';
import { variants } from '../src/core/vary.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';
import { byHand, byOthers, sayAnother, sayHands } from '../src/ui/elsewhere.ts';
import type { Stretch } from '../src/ui/minutes.ts';
import { matterOf, matters, outcome, sayOutcome, search, type Matter } from '../src/ui/moment.ts';
import { Session } from '../src/ui/session.ts';
import { playsWell } from './player.ts';

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

/** What can be asked about something that has just gone wrong. */

const game = createGame(pastimes, twists, rooms);
/** An evening on which the candle still has somebody's whole attention, with the habits that they get later. */
const early = playsWell(game, game.begin(4), 150);
const life: Life = { ...early, habits: playsWell(game, early, 420).habits.filter((h) => h.when.p === 'ember').map((h) => fresh({ ...h, ifs: [] }, h.id, early.now)), nextHabit: 50 };
const shield = life.habits.find((h) => h.dos[0]!.key === 'shield')!;

function whole<T>(all: Generator<unknown, T>): T {
  for (;;) {
    const { done, value } = all.next();
    if (done) return value as T;
  }
}
const lived = ({ left, to }: Stretch, habits: readonly Habit[], did: readonly Done[]): Night => whole(again(game, left, habits, to, undefined, did));

/** Somebody who watches these habits, until `done`. */
function watched(habits: Habit[], done: (s: Session) => boolean): Session {
  vi.useFakeTimers({ now: 1e12, toFake: ['Date'] });
  const text = write({ wall: 1e12, life: { ...life, habits } as Life });
  vi.stubGlobal('localStorage', { getItem: () => text, setItem: () => {} });
  const session = new Session(game);
  for (let i = 0; i < 3600 && !done(session); i++) {
    vi.advanceTimersByTime(1000);
    session.stir();
    session.catchUp();
  }
  return session;
}
const without = (h: Habit) => life.habits.filter((x) => x !== h);
const swap = (h: Habit, to: Partial<Habit>) => life.habits.map((x) => (x === h ? { ...x, ...to } : x));

test('nothing is asked about before a habit has done something wrong with somebody there', () => {
  // The candle is out for minutes, and nobody has a habit for that.
  const match = life.habits.find((h) => h.dos[0]!.key === 'light')!;
  const session = watched(without(match).filter((h) => h.dos[0]!.key !== 'shield'), ({ minutes, life: now }) => (minutes.unanswered(now)['ember.dark'] ?? 0) >= 3);
  expect(session.minutes.unanswered(session.life)['ember.dark']).toBeGreaterThanOrEqual(3);
  expect(matters(game, session)).toEqual([]);
  // Whoever has asked before is told of it, and it can be asked of a habit that is only being written.
  session.send({ do: 'lookBack', lately: true });
  expect('rule:mind.again' in session.life.firsts).toBe(false);
  const matter = matterOf(game, session, { when: match.when })!;
  expect(matter.call).toMatchObject({ p: 'ember', key: 'dark' });
  const { stretch } = matter;
  const was = lived(stretch, stretch.left.habits, stretch.did);
  const now = lived(stretch, withDraft(session.life, { name: 'x', when: match.when, ifs: [], dos: match.dos }), stretch.hands);
  expect(outcome(was, was, matter).how).toBe('same');
  expect(outcome(was, now, matter).how).toBe('gone');
  expect(sayOutcome(game, session.life, was, now, matter)).toMatch(/^This time it is seen to\./);
});

test('a hand that lights the candle has answered, and nobody is told that a habit is missing', () => {
  const match = life.habits.find((h) => h.dos[0]!.key === 'light')!;
  const session = watched(without(match), ({ life: now, minutes }) => (minutes.unanswered(now)['ember.dark'] ?? 0) >= 3);
  session.send({ do: 'lookBack', lately: true });
  const asked = () => matters(game, session).some(({ call }) => call?.key === 'dark');
  expect(asked()).toBe(true);
  expect(session.send({ do: 'deed', p: 'ember', key: 'light' })).toBe(true);
  expect(asked()).toBe(false);
});

test('the other words that would have stopped it are found, by the card they are on', () => {
  // They have gone through a night again before.
  const { firsts } = life;
  life.firsts = { ...firsts, 'rule:mind.again': 0 };
  // A hand that is only cupped round it when the air in it is old comes to nothing.
  const session = watched(swap(shield, fresh({ ...shield, ifs: [{ p: 'ember', key: 'stale', op: 'atLeast', v: 10 }] }, shield.id, shield.made)), (s) => {
    const about = matterOf(game, s, shield);
    return about?.tale?.kind === 'blown' && outcome(lived(about.stretch, about.stretch.left.habits, about.stretch.did), lived(about.stretch, withDraft(s.life, { ...shield, ifs: [] }), about.stretch.hands), about).how === 'gone';
  });
  life.firsts = firsts;
  const matter = matterOf(game, session, shield)!;
  expect(matter.tale).toMatchObject({ kind: 'blown', h: shield.id, card: 1 });
  const { stretch } = matter;
  const was = lived(stretch, stretch.left.habits, stretch.did);
  const h = session.life.habits.find((x) => x.id === shield.id)!;
  const cut: HabitDraft = { ...h, ifs: [] };
  const as = (x: HabitDraft) => withDraft(session.life, x);
  expect(outcome(was, lived(stretch, as(h), stretch.hands), matter).how).toBe('same');
  expect(outcome(was, lived(stretch, as(cut), stretch.hands), matter).how).toBe('gone');
  const found = whole(search(game, matter, was, session.life.habits, h.id, variants(game.pastimes, session.life, h), as));
  expect(found.tried).toBe(found.of);
  expect(found.without).toBe(false);
  expect(found.cards.get(1)?.stops).toBe(true);
  // In their first hour, and before any night, it is not shown to anybody.
  session.life = { ...session.life, firsts };
  expect(matterOf(game, session, shield)).toBeUndefined();
  // An hour in which they were away for most of it is not one that they have sat there.
  session.life = { ...session.life, now: session.life.now + 3600, story: { ...session.life.story, from: session.life.now + 3000 } };
  expect(matterOf(game, session, shield)).toBeUndefined();
  session.life = { ...session.life, story: { ...session.life.story, from: 0 } };
  expect(matterOf(game, session, shield)).toBeDefined();
});

test('what goes wrong instead is said, and so is what only goes wrong at another moment', () => {
  const tale = (kind: string, at: number, w = 5) => ({ at, p: 'ember', kind, d: {}, w, h: 1, card: 0 });
  const night = (...wrongs: ReturnType<typeof tale>[]) => ({ wrongs, unanswered: {}, late: [] }) as unknown as Night;
  const matter = { tale: tale('blown', 100) } as unknown as Matter;
  const was = night(tale('blown', 40), tale('blown', 100), tale('starved', 120));
  expect(outcome(was, night(tale('blown', 40), tale('starved', 150)), matter)).toEqual({ how: 'gone', by: 0, instead: undefined });
  expect(outcome(was, night(tale('blown', 130)), matter)).toMatchObject({ how: 'later', by: 30 });
  expect(outcome(was, night(tale('blown', 70), tale('starved', 120)), matter)).toMatchObject({ how: 'sooner', by: 30 });
  const instead = outcome(was, night(tale('starved', 120), tale('smothered', 60, 4), tale('drowned', 80, 9)), matter);
  expect(instead).toMatchObject({ how: 'gone', instead: { kind: 'drowned' } });
  // What goes on somewhere else in those minutes is not said of it, and does not count.
  const both = { ...night(tale('starved', 120), { ...tale('fight', 130, 20), p: 'hamlet' }), fared: { ember: [5], hamlet: [9] }, parts: {}, wrong: {}, counts: { 'ember.starved': 1, 'hamlet.fight': 1 } };
  expect(outcome(was, both, matter).instead?.kind).toBe('fight');
  const here = onlyAt(both, 'ember');
  expect(outcome(was, here, matter)).toEqual({ how: 'gone', by: 0, instead: undefined });
  expect(here).toMatchObject({ fared: { ember: [5] }, counts: { 'ember.starved': 1 } });
  expect(Object.keys({ ...here.fared, ...here.counts })).toEqual(['ember', 'ember.starved']);
  // A hand that a changed habit got there before says so, and for what.
  const late = { ...night(), late: [{ at: 100, card: { p: 'ember', key: 'light', args: {} }, because: 'it was burning already' }] };
  expect(sayOutcome(game, life, was, late, matter)).toBe('This time it does not happen. This time your own hand could not strike a match: it was burning already.');
});

test('where no word of a habit would have stopped it, a hand could have up to some moment, or another habit would have', () => {
  // It waits for something else altogether, and the draught comes unanswered.
  const other = fresh({ ...shield, when: { p: 'ember', key: 'smoke' } }, shield.id, shield.made);
  const session = watched(swap(shield, other), ({ minutes }) => minutes.wrongs.filter((t) => t.kind === 'blown').length > 1);
  // The second time it is a habit that had lit it.
  const tale = session.minutes.wrongs.findLast((t) => t.kind === 'blown')!;
  const stretch = session.minutes.upTo(session.life)!;
  const matter: Matter = { stretch, tale };
  const was = lived(stretch, stretch.left.habits, stretch.did);
  const { hand } = whole(byHand(game, matter, was, session.life.habits, shield.id, () => false));
  expect(hand).toMatchObject({ card: { p: 'ember', key: 'shield' }, say: 'cup a hand round it' });
  expect(sayHands(game, matter, false, { hand: hand! })).toBe('This habit could not have stopped it, but a hand could have, a moment before: “cup a hand round it”.');
  expect(sayHands(game, matter, true, { hand: hand! })).toBe('Only resting it would have stopped it, or a hand, a moment before: “cup a hand round it”.');
  // Somebody who is out of patience is told so, and not that there is nothing.
  expect(whole(byHand(game, matter, was, session.life.habits, shield.id, () => true))).toMatchObject({ short: true });
  const match = session.life.habits.find((h) => h.dos[0]!.key === 'light')!;
  const found = whole(byOthers(game, matter, was, session.life.habits, shield.id, () => [], () => [], () => false));
  expect(found.rests?.id).toBe(match.id);
  expect(sayAnother(game, matter, (h) => h.name, found)).toBe(`“${match.name}” would have stopped it by resting${found.brings ? `, and brought on this: “${sayTale(found.brings, game.pastimes)}”` : '.'}`);
});

test('one that was called and held back is tried with other words as well, and what was so is no reason unless it lasted', () => {
  // Nobody but this one could put a hand round it, and it wants the air to be old first.
  const held = fresh({ ...shield, ifs: [{ p: 'ember', key: 'stale', op: 'atLeast', v: 10 }] }, shield.id, shield.made);
  const session = watched(swap(shield, held), ({ minutes }) => minutes.wrongs.some((t) => t.kind === 'blown'));
  const matter: Matter = { stretch: session.minutes.upTo(session.life)!, tale: session.minutes.wrongs.find((t) => t.kind === 'blown')! };
  const { stretch } = matter;
  const was = lived(stretch, stretch.left.habits, stretch.did);
  const others = session.life.habits.filter((h) => h.dos[0]!.key !== 'light');
  const found = whole(byOthers(game, matter, was, others, -1, (h) => (h.id === shield.id ? [{ card: 1, draft: { ...h, ifs: [] } }] : []), (draft) => withDraft({ ...session.life, habits: others }, draft), () => false));
  expect(found.worded?.id).toBe(shield.id);
  // With nothing in reach of a hand it was too late, and the calm before it is not given as the reason.
  const mute = createGame(pastimes.map((x) => (x.id === 'ember' ? { ...x, deeds: Object.fromEntries(Object.entries(x.deeds).map(([key, d]) => [key, { ...d, handOnly: true }])) } : x)), twists, rooms);
  const late = whole(byHand(mute, matter, was, session.life.habits, shield.id, () => false));
  expect(late.hand).toBeUndefined();
  expect(late.began).not.toMatch(/draught/);
  expect(sayHands(game, matter, false, late)).toMatch(/^This habit could not have stopped it, nor could a hand: it was too late already when these minutes began/);
});
