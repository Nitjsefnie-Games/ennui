import { afterEach, expect, test, vi } from 'vitest';
import { again, onlyAt, withDraft, type Night } from '../src/core/again.ts';
import { sayTale } from '../src/core/chronicle.ts';
import { createGame, fresh } from '../src/core/game.ts';
import { write } from '../src/core/save.ts';
import type { Done, Habit, HabitDraft, Life, Tale } from '../src/core/types.ts';
import { variants } from '../src/core/vary.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';
import { byHand, byOthers, doesIt, sayAnother, sayHands, sayThere } from '../src/ui/elsewhere.ts';
import { sayVain } from '../src/ui/again.ts';
import type { Stretch } from '../src/ui/minutes.ts';
import { changedAt, matterOf, matters, momentOf, outcome, sayOutcome, sayTried, sayWhich, search, wordAt, type Matter } from '../src/ui/moment.ts';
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
  expect(sayOutcome(game, session.life, was, now, matter)).toMatch(/^This time it is seen to(, and nothing else goes wrong there for it\.|\. But this does: “)/);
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
  // Nothing has been changed since.
  expect([found.since?.how, found.counted]).toEqual(['same', false]);
  expect(found.without).toBe(false);
  expect(found.cards.get(1)?.stops).toBe(true);
  // The word that is told to whoever asks for it is one that does stop it, and brings on nothing where there is one like that.
  const { best } = found.cards.get(1)!;
  expect(outcome(was, lived(stretch, as(best.draft), stretch.hands), matter)).toMatchObject({ how: 'gone', instead: undefined });
  // Here the best of them is to throw the card away, and no other card is named for it.
  const words = (x: HabitDraft, at: number) => ['the when', ...x.ifs.map((c) => `if ${c.key}`), ...x.dos.map((c) => `do ${c.key}`)][at]!;
  const one = found.cards.get(1)!;
  const [gone, other] = [{ draft: cut, by: 0 }, { draft: { ...cut, ifs: [{ p: 'ember', key: 'lit', op: 'is' as const, v: 'lit' }] }, by: 0, brings: matter.tale! }];
  expect(sayWhich(game, matter, h, 1, { ...one, best: gone }, words)).toBe('Throwing this card away would have stopped it, and nothing else would have gone wrong there.');
  expect(sayWhich(game, matter, h, 1, { ...one, best: other }, words)).toMatch(/^“If lit” would have stopped it, and brought on this: “.+”$/);
  expect(sayWhich(game, matter, cut, -1, { ...one, best: { draft: h, by: 0 } }, words)).toBe('“If stale” would have stopped it, and nothing else would have gone wrong there.');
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
  expect(sayOutcome(game, life, was, late, matter)).toBe('This time it does not happen, and nothing else goes wrong there for it. This time your own hand could not strike a match: it was burning already.');
  // What a hand could not do in another place is not said, and where it happens all the same, why the change was no help.
  const elsewhere = { ...late, wrongs: was.wrongs, late: [{ ...late.late[0]!, card: { p: 'hamlet', key: 'put', args: {} } }] };
  expect(sayOutcome(game, life, was, elsewhere, matter, was, 'It was not asked before that.')).toBe('It happens all the same. It was not asked before that.');
  // What it brings on comes before the reason, or it would seem to have the same one.
  expect(sayOutcome(game, life, was, night(...was.wrongs, tale('drowned', 80, 9)), matter, was, 'It was not asked before that.')).toMatch(/^It happens all the same\. And so does this: “.+” It was not asked before that\.$/);
  const calls = (...all: Partial<Night['calls'][number]>[]) => ({ ...night(), habits: [shield], calls: all.map((c) => ({ at: 90, h: shield.id, card: 0, did: [], ...c })) }) as unknown as Night;
  const vain = (now: Night, at: number | undefined = 100) => sayVain(game, life, { ...was, habits: [] }, now, shield.id, at, new Map());
  expect(vain(calls({ at: 110 }))).toBe('It was not asked before that.');
  expect(sayVain(game, life, was, calls(), shield.id, undefined, new Map())).toBe('It was not asked in all that time.');
  // The last time before it is what counts, and it may have come later than it did.
  const held = { habits: [{ ...shield, ifs: [{ p: 'ember', key: 'lit', op: 'is' as const, v: 'out' }] }] };
  expect(vain({ ...calls({ at: 50, did: shield.dos }, { at: 90, card: 1 }, { at: 120, did: shield.dos }), ...held })).toBe('“If the candle is out” held it back.');
  expect(momentOf(was, night(tale('blown', 130)), matter)).toBe(130);
  expect(momentOf(was, night(tale('blown', 70)), matter)).toBe(70);
  expect(vain({ ...calls({ at: 90, card: 1 }, { at: 120, did: shield.dos }), ...held }, 130)).toBe('It did as it was told, and that was no help.');
  expect(vain(calls({ did: [{ p: 'mind', key: 'leave', args: { long: 'now' } }] }))).toBe('It left it be.');
  expect(vain(calls({ did: shield.dos }))).toBe('It did as it was told, and that was no help.');
  expect(vain({ ...calls({ card: 1 }), habits: [{ ...shield, ifs: [{ p: 'ember', key: 'lit', op: 'is', v: 'out' }] }] })).toBe('“If the candle is out” held it back.');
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
  const { hand } = whole(byHand(game, matter, { was, now: was }, session.life.habits, shield.id, () => false));
  expect(hand).toMatchObject({ card: { p: 'ember', key: 'shield' }, say: 'cup a hand round it' });
  expect(sayHands(game, matter, {}, { hand: hand! })).toBe('This habit could not have stopped it, but a hand could have, a moment before: “cup a hand round it”, and nothing else would have gone wrong there.');
  // Where no habit can be had that does it, nobody is told when it would have had to be.
  expect(sayHands(game, matter, {}, { hand: hand! }, false)).toBe('This habit could not have stopped it, but a hand could have: “cup a hand round it”, and nothing else would have gone wrong there.');
  expect(sayHands(game, matter, { without: true }, { hand: hand! })).toBe('Only resting it would have stopped it, and nothing else would have gone wrong there. A hand could have as well, a moment before: “cup a hand round it”, and nothing else would have gone wrong there.');
  // Each of the two has a price of its own.
  expect(sayHands(game, matter, { without: true, withoutBrings: tale }, { hand: hand! })).toMatch(/^Only resting it would have stopped it, and brought on this: “.+” A hand could have as well, .+, and nothing else would have gone wrong there\.$/);
  // Somebody who is out of patience is told so, and not that there is nothing.
  expect(whole(byHand(game, matter, { was, now: was }, session.life.habits, shield.id, () => true))).toMatchObject({ short: true });
  const match = session.life.habits.find((h) => h.dos[0]!.key === 'light')!;
  const found = whole(byOthers(game, matter, { was, now: was }, session.life.habits, shield.id, () => [], () => [], () => false));
  expect(found.rests?.id).toBe(match.id);
  expect(sayAnother(game, matter, (h) => h.name, found)).toBe(`“${match.name}” would have stopped it by resting${found.brings ? `, and brought on this: “${sayTale(found.brings, game.pastimes)}”` : ', and nothing else would have gone wrong there.'}`);
});

test('one that was called and held back is tried with other words as well, and what was so is no reason unless it lasted', () => {
  // Nobody but this one could put a hand round it, and it wants the air to be old first.
  const held = fresh({ ...shield, ifs: [{ p: 'ember', key: 'stale', op: 'atLeast', v: 10 }] }, shield.id, shield.made);
  const session = watched(swap(shield, held), ({ minutes }) => minutes.wrongs.some((t) => t.kind === 'blown'));
  const matter: Matter = { stretch: session.minutes.upTo(session.life)!, tale: session.minutes.wrongs.find((t) => t.kind === 'blown')! };
  const { stretch } = matter;
  const was = lived(stretch, stretch.left.habits, stretch.did);
  const others = session.life.habits.filter((h) => h.dos[0]!.key !== 'light');
  const found = whole(byOthers(game, matter, { was, now: was }, others, -1, (h) => (h.id === shield.id ? [{ card: 1, draft: { ...h, ifs: [] } }] : []), (draft) => withDraft({ ...session.life, habits: others }, draft), () => false));
  expect(found.worded?.id).toBe(shield.id);
  // With nothing in reach of a hand it was too late, and the calm before it is not given as the reason.
  const mute = createGame(pastimes.map((x) => (x.id === 'ember' ? { ...x, deeds: Object.fromEntries(Object.entries(x.deeds).map(([key, d]) => [key, { ...d, handOnly: true }])) } : x)), twists, rooms);
  const late = whole(byHand(mute, matter, { was, now: was }, session.life.habits, shield.id, () => false));
  expect(late.hand).toBeUndefined();
  expect(late.began).not.toMatch(/draught/);
  expect(sayHands(game, matter, {}, late)).toMatch(/^This habit could not have stopped it, nor could a hand: it was too late already when these minutes began/);
});

test('what was changed since is looked at first: where that has stopped it nothing is looked for, and else it is counted in', () => {
  const held = fresh({ ...shield, ifs: [{ p: 'ember', key: 'stale', op: 'atLeast', v: 10 }] }, shield.id, shield.made);
  const session = watched(swap(shield, held), (s) => s.minutes.wrongs.some((t) => t.kind === 'blown' && t.h === shield.id));
  const tale = session.minutes.wrongs.find((t) => t.kind === 'blown' && t.h === shield.id)!;
  const ask = () => {
    const matter: Matter = { stretch: session.minutes.upTo(session.life)!, tale };
    const { stretch } = matter;
    const h = session.life.habits.find((x) => x.id === shield.id)!;
    const as = (x: HabitDraft) => withDraft(session.life, x);
    const found = whole(search(game, matter, lived(stretch, stretch.left.habits, stretch.did), session.life.habits, h.id, variants(game.pastimes, session.life, h).slice(0, 5), as));
    return { found, said: sayTried(game, matter, found, true) };
  };
  // Another habit now does something at every draught: it happens all the same, and those minutes are other ones.
  const other = session.life.habits.find((h) => h.dos[0]!.key === 'trim')!;
  session.send({ do: 'write', habit: { ...other, when: { p: 'ember', key: 'draught' } } });
  const still = ask().found;
  expect([still.since?.how, still.counted, still.tried]).toEqual(['same', true, still.of]);
  // The card that held it back is thrown away: now it does not happen, and that is all there is to say.
  session.send({ do: 'write', habit: { ...held, ifs: [] } });
  const { found, said } = ask();
  expect([found.since?.how, found.tried, found.cards.size]).toEqual(['gone', 0, 0]);
  expect(said).toMatch(/^You have seen to that\. With what you have changed since, it does not happen any more(, and nothing else goes wrong there for it\.|, but this does: “.+”)$/);
});

test('a habit that is there already is named and not offered, with why it did not do it in time where that is known', () => {
  const card = { p: 'ember', key: 'shield', args: {} };
  expect(doesIt(life, { ...card, key: 'nothing' })).toBeUndefined();
  expect(doesIt({ ...life, habits: [{ ...shield, id: 77, on: false }, ...life.habits] }, card)?.id).toBe(shield.id);
  const matter = { tale: { at: life.now + 100, p: 'ember', kind: 'blown', d: {}, w: 5, h: 1, card: 0 } } as unknown as Matter;
  const say = (h: Habit, ...calls: Partial<Night['calls'][number]>[]) => sayThere(game, life, matter, { calls: calls.map((c, i) => ({ at: life.now + i, h: h.id, card: 0, did: [], ...c })) } as unknown as Night, h, (x) => x.name);
  const held = { ...shield, ifs: [{ p: 'ember', key: 'lit', op: 'is' as const, v: 'out' }] };
  expect(say({ ...shield, on: false })).toBe(`“${shield.name}” does that, and is resting.`);
  expect(say(shield)).toBe(`“${shield.name}” does that already, and was not asked in these minutes before it happened.`);
  expect(say(shield, { did: [card] })).toBe(`“${shield.name}” does that already.`);
  expect(say(held, { card: 1 })).toBe(`“${shield.name}” does that already, and “if the candle is out” held it back.`);
  const match = life.habits.find((h) => h.dos[0]!.key === 'light')!;
  expect(say(shield, { by: match.id })).toBe(`“${shield.name}” does that already, and “${match.name}” had left it be.`);
});

test('what was written before it happened has not seen to it, and says so', () => {
  const session = watched(without(shield), ({ minutes, life: now }) => minutes.upTo(now) !== undefined && now.now > life.now + 5);
  session.life = { ...session.life, ennui: 50, habits: session.life.habits.slice(0, 2) };
  // It is written while they sit there, and does something wrong soon after.
  expect(session.send({ do: 'write', habit: { name: 'late', when: { p: 'ember', key: 'draught' }, ifs: [], dos: shield.dos } })).toBe(true);
  const stretch = session.minutes.upTo(session.life)!;
  const at = session.life.now;
  const say = (tale: Partial<Tale>, instead?: Tale) => sayTried(game, { stretch, tale: { at, p: 'ember', kind: 'blown', d: {}, w: 5, h: 1, card: 0, ...tale } }, { tried: 0, of: 5, cards: new Map(), since: { how: 'gone', by: 0, instead } }, true);
  expect(say({ at: at + 20 })).toBe('It would not have happened, had your habits been as they are now from the beginning of these minutes, and nothing else would have gone wrong there.');
  expect(say({ at })).toBe('You have seen to that. With what you have changed since, it does not happen any more, and nothing else goes wrong there for it.');
  expect(say({ at: at - 1 }, { at, p: 'ember', kind: 'night', d: {}, w: 5, h: 0, card: 0 })).toMatch(/it does not happen any more, but this does: “.+”$/);
});

test('what a change since brought on anyway is not put down to a cure', () => {
  const tale = (kind: string, at: number) => ({ at, p: 'ember', kind, d: {}, w: 5, h: 1, card: 0 });
  const night = (...wrongs: Tale[]) => ({ wrongs, unanswered: {}, late: [] }) as unknown as Night;
  const matter = { tale: tale('blown', 100) } as unknown as Matter;
  const [was, now, cured] = [night(tale('blown', 100)), night(tale('blown', 130), tale('drowned', 50)), night(tale('drowned', 50))];
  expect(outcome(was, cured, matter)).toMatchObject({ how: 'gone', instead: { kind: 'drowned' } });
  expect(outcome(was, cured, matter, now)).toEqual({ how: 'gone', by: 0, instead: undefined });
  expect(sayOutcome(game, life, was, cured, matter, now)).toBe('This time it does not happen, and nothing else goes wrong there for it.');
});

test('it is known which one card is not as it was, and the same word tried twice is one word', () => {
  const [a, b] = [{ p: 'ember', key: 'wick', op: 'atLeast' as const, v: 500 }, { p: 'ember', key: 'wax', op: 'under' as const, v: 300 }];
  const was: HabitDraft = { name: 'x', when: shield.when, ifs: [a], dos: shield.dos };
  const dark = { ...was, when: { p: 'ember', key: 'dark' } };
  expect(changedAt(was, structuredClone(was))).toBeUndefined();
  expect(changedAt(was, dark)).toBe(0);
  expect(changedAt(was, { ...was, ifs: [{ ...a, v: 600 }] })).toBe(1);
  expect(changedAt(was, { ...was, dos: [{ p: 'ember', key: 'trim', args: {} }] })).toBe(2);
  expect(changedAt(was, { ...was, ifs: [a, b] })).toBe(-1);
  // Two that are changed, one that is gone, and one that was added beside a change are none of them one.
  expect([{ ...dark, ifs: [b] }, { ...was, ifs: [] }, { ...dark, ifs: [a, b] }].map((x) => changedAt(was, x))).toEqual([undefined, undefined, undefined]);
  expect(wordAt(dark, 0)).toBe(wordAt(structuredClone(dark), 0));
  expect(wordAt({ ...was, ifs: [a, b] }, -1)).toBe(JSON.stringify(b));
});
