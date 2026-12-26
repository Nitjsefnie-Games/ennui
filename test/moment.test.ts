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
import { byHand, byOthers, doesIt, sayAnother, sayHands, sayLooked, sayThere, type Hands } from '../src/ui/elsewhere.ts';
import { sayVain } from '../src/ui/again.ts';
import type { Stretch } from '../src/ui/minutes.ts';
import type { Cure } from '../src/ui/cures.ts';
import { live } from '../src/ui/sleeper.ts';
import { askedBefore, changedAt, inTurn, Looking, matterOf, matters, momentOf, outcome, sayOutcome, sayTried, sayWhich, search, NEARLY, WAIT, type How, type Matter, type Search, type Wording } from '../src/ui/moment.ts';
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

/** A draught that a hand is there for and does nothing about, and nothing that anybody has done since. */
function unshielded(): { session: Session; matter: Matter; was: Night; h: Habit } {
  const held = fresh({ ...shield, ifs: [{ p: 'ember', key: 'stale', op: 'atLeast', v: 10 }] }, shield.id, shield.made);
  const session = watched(swap(shield, held), ({ minutes }) => minutes.wrongs.some((t) => t.kind === 'blown' && t.h === shield.id));
  const stretch = session.minutes.upTo(session.life)!;
  return { session, matter: { stretch, tale: session.minutes.wrongs.find((t) => t.kind === 'blown')! }, was: lived(stretch, stretch.left.habits, stretch.did), h: session.life.habits.find((x) => x.id === shield.id)! };
}

test('each word has the answer that those minutes give, also when they are lived elsewhere', () => {
  const { session: { life: now }, matter, was, h } = unshielded();
  const { stretch: { left, to, hands }, tale } = matter;
  const words = variants(game.pastimes, now, h);
  const as = (x: HabitDraft) => withDraft(now, x);
  const cured = words.map(({ draft }) => { const { how, instead } = outcome(was, onlyAt(lived(matter.stretch, as(draft), hands), 'ember'), matter); return how === 'gone' ? { instead } : undefined; });
  expect(cured.filter(Boolean).length).toBeGreaterThan(0);
  expect(cured).toContain(undefined);
  const sought = { trouble: { tale: tale! }, held: { was, now: was }, hands, id: h.id, tries: words.map((x) => as(x.draft)) };
  const sent = structuredClone({ what: 'cures' as const, habits: [], seconds: to - left.now, sought });
  const came: (Cure | undefined)[] = whole(live(game, { ...sent, life: JSON.parse(JSON.stringify(left)) as Life }));
  expect(came.map((x) => x && { instead: x.instead })).toEqual(cured);
  const found = whole(search(game, matter, was, now.habits, h.id, words, as));
  const on = (card: number) => cured.filter((x, i) => x && words[i]!.card === card && (!found.without || came[i]!.acts));
  expect([...found.cards.keys()]).toEqual([...new Set(words.map((x) => x.card))].filter((card) => on(card).length > 0));
  for (const [card, { stops }] of found.cards) expect(stops).toBe(on(card).some((x) => !x!.instead));
});

test('something that nobody answers is no longer lived through once it has been left again', () => {
  const session = watched(without(life.habits.find((h) => h.dos[0]!.key === 'light')!), ({ minutes, life: now }) => (minutes.unanswered(now)['ember.dark'] ?? 0) >= 3);
  const stretch = session.minutes.upTo(session.life)!;
  const was = lived(stretch, stretch.left.habits, stretch.did);
  const n = was.unanswered['ember.dark']!;
  const matter: Matter = { stretch, call: { p: 'ember', key: 'dark', n } };
  const [other] = session.life.habits as [Habit];
  const match = { ...other, when: { p: 'ember', key: 'dark' }, ifs: [], dos: life.habits.find((h) => h.dos[0]!.key === 'light')!.dos };
  const words: Wording[] = [{ card: 0, draft: { ...other, ifs: [] } }, { card: 1, draft: match }];
  const found = whole(search(game, matter, was, session.life.habits, other.id, words, (x) => withDraft(session.life, x)));
  expect(found).toMatchObject({ tried: 2, of: 2, without: false });
  expect([...found.cards.keys()]).toEqual([1]);
});

test('one word on each card is tried before the second on any, and of one more card first what the deed is about', () => {
  const [about] = game.pastimes.get('ember')!.deeds.shield!.about!;
  const more = (key: string, v: number): Wording => ({ card: -1, draft: { ...shield, ifs: [{ p: 'ember', key, op: 'atLeast', v }] } });
  const on = (card: number): Wording => ({ card, draft: shield });
  // The card that somebody has pressed is the first of the list, and stays that.
  // Another deed is about something else, and is no reason to ask that.
  const words = [{ card: 1, draft: { ...shield, dos: [{ p: 'ember', key: 'nobody', args: {} }] } }, on(1), on(1), on(0), more('nothing', 1), more('nothing', 2), more(about!, 1), on(2), on(2)];
  const turns = inTurn(game, words);
  expect(turns.slice(0, 4).map((i) => words[i]!.card)).toEqual([1, 0, -1, 2]);
  expect(turns.toSorted((a, b) => a - b)).toEqual(words.map((_, i) => i));
  const asks = turns.flatMap((i) => (words[i]!.card === -1 ? [i] : []));
  expect(asks).toEqual([6, 4, 5]);
});

test('a search stops after some seconds by the clock, whatever has been done in them, and goes on where it was for whoever wants the rest', () => {
  let clock = 0;
  const frames: (() => boolean)[] = [];
  const all: Search = { tried: 0, of: 100, cards: new Map(), since: { how: 'same', by: 0 } };
  const work = (function* () { while (all.tried < all.of) { yield all; all.tried += 1; } return all; })();
  // One word in each frame.
  const looking = new Looking(work, undefined, () => clock, (gen, alive, _busy, tell) => { frames.push(() => { if (!alive()) return true; const { value, done } = gen.next(); tell(value, !!done); return !!done; }); });
  const draw = (ms: number) => { clock += ms; for (const x of [...frames]) if (x()) frames.splice(frames.indexOf(x), 1); };
  let [there, heard]: [boolean, [How, number, number][]] = [true, []];
  const on = (rest?: boolean) => looking.on(() => there, () => false, ({ tried }, how, far) => { heard.push([how, tried, far]); }, rest);
  on();
  draw(WAIT * 2);
  // On a machine that takes so long for the minutes themselves there is an answer all the same before it stops.
  expect(heard).toEqual([['looks', 0, 0]]);
  draw(0);
  expect(heard.at(-1)).toEqual(['stopped', 1, 1]);
  draw(1);
  expect(frames).toEqual([]);
  // The rest takes as long as it takes, and it is not said at every word how far it is.
  heard = [];
  on(true);
  for (let i = 0; i < 30; i++) draw(WAIT);
  expect(heard.every(([how]) => how === 'goes')).toBe(true);
  expect([...new Set(heard.map((x) => x[2]))]).toEqual([1, 11, 21, 31]);
  looking.stop();
  expect(heard.at(-1)).toEqual(['stopped', 31, 31]);
  draw(1);
  expect(frames).toEqual([]);
  // Whoever leaves the page and comes back has what was found, and it goes on from there.
  on();
  expect(heard.at(-1)).toEqual(['looks', 31, 31]);
  there = false;
  draw(1);
  expect(all.tried).toBe(31);
  there = true;
  heard = [];
  on(true);
  for (let i = 0; i < 100; i++) draw(1);
  expect(heard.at(-1)).toEqual(['over', 100, 100]);
  heard = [];
  on();
  expect(heard).toEqual([['over', 100, 100]]);
});

test('a search that is nearly through when its time is up goes on to the end, and one that has come to nothing new does not', () => {
  const ends = (tried: number, more: number): How => {
    let clock = 0;
    let step = (): void => {};
    const all: Search = { tried: 0, of: 100, cards: new Map(), since: { how: 'same', by: 0 } };
    const looking = new Looking((function* () { for (;;) yield all; })(), undefined, () => clock, (gen, alive, _busy, tell) => { step = () => { if (alive()) tell(gen.next().value as never, false); }; });
    looking.on(() => true, () => false, () => {});
    all.tried = tried;
    clock = WAIT + more;
    step();
    return looking.how;
  };
  // At that pace the rest takes just as long as it may, and a little longer.
  const nearly = Math.ceil(100 * WAIT / (WAIT + NEARLY));
  expect([ends(nearly, 0), ends(nearly - 1, 0), ends(0, 0), ends(1, 0)]).toEqual(['looks', 'stopped', 'looks', 'stopped']);
});

test('where it stops with nothing found a hand is looked for by itself, and a word that is found later takes its place', () => {
  const { matter } = unshielded();
  const said: [How, string][] = [];
  let clock = 0;
  let step = (): void => {};
  const all: Search = { tried: 0, of: 100, cards: new Map(), since: { how: 'same', by: 0 } };
  const found: Hands = { hand: { before: 30, card: { p: 'ember', key: 'shield', args: {} }, say: 'cup a hand round it', fits: [] } };
  let looked = 0;
  const looking = new Looking((function* () { while (all.tried < all.of) { yield all; all.tried += 10; if (all.tried === 60) all.cards = new Map([[0, { stops: true, best: { draft: shield, by: 0 } }]]); } return all; })(),
    function* () { looked += 1; yield {}; return found; }, () => clock,
    (gen, alive, _busy, tell) => { step = () => { if (!alive()) return; const { value, done } = gen.next(); tell(value as never, !!done); }; });
  const on = (rest?: boolean) => looking.on(() => true, () => false, (x, how, far) => { said.push([how, sayLooked(game, matter, x, how, far, looking.hands)]); }, rest);
  const none = 'It happens with every one of those, and without this habit as well.';
  const hand = 'So far no other word would have stopped it, but a hand could have, a moment before: “cup a hand round it”, and nothing else would have gone wrong there.';
  on();
  step();
  clock = WAIT;
  for (let n = 0; n < 3; n++) step();
  // It says that it looks for a hand, which takes the time that it takes, and only then has it stopped.
  expect(said).toEqual([['looks', 'The page tries 100 other words on it.'], ['hand', `The page has tried 10 of 100 other words on it so far. ${none} The page looks for what a hand could have done.`], ['stopped', hand]]);
  // Whoever goes on and stops again is told so once more, and nobody looks for it a second time.
  on(true);
  step();
  expect(said.at(-1)).toEqual(['goes', 'The page has tried 20 of 100 other words on it, and goes on.']);
  looking.stop();
  expect([said.at(-1), looked]).toEqual([['stopped', hand], 1]);
  on(true);
  while (all.tried < 60) step();
  looking.stop();
  expect(said.at(-1)).toEqual(['stopped', 'The page has tried 60 of 100 other words on it so far. Where one would have stopped it, the card says so.']);
  on(true);
  while (looking.how !== 'over') step();
  expect([said.at(-1), looked]).toEqual([['over', 'The page tried 100 other words on it. Where one would have stopped it, the card says so.'], 1]);
});

test('of a hand it is said what is true of the words by then', () => {
  const { matter } = unshielded();
  const say = (how: How, tried: number, hands?: Hands, more: Partial<Search> = {}) => sayLooked(game, matter, { tried, of: 319, cards: new Map(), since: { how: 'same', by: 0 }, ...more }, how, tried, hands);
  expect(say('stopped', 140, { short: true })).toBe('So far no other word would have stopped it, nor could a hand, as far as you got.');
  expect(say('stopped', 140, { began: '' })).toBe('So far no other word would have stopped it, nor could a hand: it was too late already when these minutes began.');
  expect(say('stopped', 140, { short: true }, { without: true })).toBe('So far only resting it would have stopped it, and nothing else would have gone wrong there. No hand could have, as far as you got.');
  // Once all of them have been tried it says what it has always said.
  expect(say('hand', 319)).toBe('This habit could not have stopped it. The page looks for what a hand could have done.');
  expect(say('over', 319, { short: true })).toBe('This habit could not have stopped it, nor could a hand, as far as you got.');
  expect(say('over', 319, { short: true }, { without: true })).toBe('Only resting it would have stopped it, and nothing else would have gone wrong there. No hand could have, as far as you got.');
});

test('what is said is true of what has been tried by then', () => {
  const { stretch } = unshielded().matter;
  const [tale, call]: [Matter, Matter] = [{ stretch, tale: { at: 1, p: 'ember', kind: 'blown', d: {}, w: 5, h: 1, card: 0 } }, { stretch, call: { p: 'ember', key: 'dark', n: 4 } }];
  const found = { stops: true, best: { draft: shield, by: 0 } };
  const say = (matter: Matter, how: Exclude<How, 'hand'>, cards: Search['cards'] = new Map(), more: Partial<Search> = {}) => sayTried(game, matter, { tried: 140, of: 319, cards, since: { how: 'same', by: 0 }, ...more }, how, 140);
  expect(sayTried(game, call, { tried: 0, of: 319, cards: new Map() }, 'looks')).toBe('You go through these minutes once more.');
  expect(say(call, 'looks')).toBe('The page tries 319 other words on it.');
  expect(say(call, 'goes')).toBe('The page has tried 140 of 319 other words on it, and goes on.');
  expect(say(call, 'stopped')).toBe('The page has tried 140 of 319 other words on it so far. Nobody sees to it with any of those.');
  expect(say(tale, 'stopped')).toBe('The page has tried 140 of 319 other words on it so far. It happens with every one of those, and without this habit as well.');
  expect(say(tale, 'stopped', undefined, { without: true })).toBe('The page has tried 140 of 319 other words on it so far. It happens with every one of those, but for those that keep it from doing anything.');
  expect(say(call, 'stopped', new Map([[1, found]]))).toBe('The page has tried 140 of 319 other words on it so far. Where one would have seen to it, the card says so.');
  expect(say(tale, 'stopped', new Map([[-1, found]]), { without: true })).toBe('The page has tried 140 of 319 other words on it so far, and none would have stopped it. One more card would have. Without this habit it does not happen, and nothing else goes wrong there for it.');
  // Once all of them have been tried it says what it has always said.
  expect(say(call, 'over')).toBe('The page tried 319 other words on it. Nobody sees to it with any of them.');
  expect(say(tale, 'over')).toBe('The page tried 319 other words on it. It happens with every one of them, and without this habit as well.');
  expect(say(tale, 'over', new Map([[-1, found]]))).toBe('The page tried 319 other words on it, and none would have stopped it. One more card would have.');
  expect(say(call, 'over', new Map([[0, found]]))).toBe('The page tried 319 other words on it. Where one would have seen to it, the card says so.');
});

test('the same question asked again of the same habits is the one that was asked before', () => {
  const { session, matter, h } = unshielded();
  const again = (): Matter => ({ ...matter, stretch: session.minutes.upTo(session.life)! });
  const first = askedBefore(session, again(), h);
  expect(askedBefore(session, again(), h)).toBe(first);
  expect(askedBefore(session, again(), { ...h, id: h.id + 1 })).not.toBe(first);
  expect(askedBefore(session, again(), h)).toBe(first);
  // What is only tried on a slate goes by the same number and has other cards.
  expect(askedBefore(session, again(), { ...h, ifs: [] })).not.toBe(first);
  // With another habit in force those are other minutes.
  session.life = { ...session.life, habits: session.life.habits.map((x) => (x.id === h.id ? { ...x, ifs: [] } : x)) };
  expect(askedBefore(session, again(), h)).not.toBe(first);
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
    return { found, said: sayTried(game, matter, found, 'over') };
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
  const say = (tale: Partial<Tale>, instead?: Tale) => sayTried(game, { stretch, tale: { at, p: 'ember', kind: 'blown', d: {}, w: 5, h: 1, card: 0, ...tale } }, { tried: 0, of: 5, cards: new Map(), since: { how: 'gone', by: 0, instead } }, 'over');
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
});
