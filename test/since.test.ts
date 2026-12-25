import { readFileSync } from 'node:fs';
import { afterEach, expect, test, vi } from 'vitest';
import { gain } from '../src/core/again.ts';
import { createGame, fresh } from '../src/core/game.ts';
import { livedWith } from '../src/core/habits.ts';
import { withChances, type Brief } from '../src/core/odds.ts';
import { read } from '../src/core/save.ts';
import type { Habit, HabitDraft, IfCard, Life } from '../src/core/types.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { loanOf, TASKS, tasksOf, withSlate, type Slate } from '../src/twists/tasks.ts';
import { twists } from '../src/twists/index.ts';
import { leaving } from '../src/ui/odds.ts';
import type { Begins } from '../src/ui/sleeper.ts';
import type { Session } from '../src/ui/session.ts';
import { sayOtherwise, whatMoved } from '../src/ui/since.ts';
import { sayOnOthers } from '../src/ui/again.ts';
import { subjectsOf } from '../src/ui/purpose.ts';
import { elsewhere, Nights, sayGone } from '../src/ui/tasks.ts';
import { isAskedStill, sayTonight, sayWhyNot, whoUndid, type Tried } from '../src/ui/trial.ts';
import { ifAwake } from '../src/ui/verdict.ts';

/** Numbers that somebody has been told are others a while later: what is said of that. */

afterEach(() => { vi.unstubAllGlobals(); });
const game = createGame(pastimes, twists, rooms);
const load = (name: string): Life => read(readFileSync(new URL(`./saves/${name}.json`, import.meta.url), 'utf8'), game.pastimes).life;
const whole = <T>(all: Generator<unknown, T>): T => { for (;;) { const { done, value } = all.next(); if (done) return value as T; } };
const candle = (when: string, key: string, ...ifs: IfCard[]): HabitDraft => ({ name: `${when} ${key}`, when: { p: 'ember', key: when }, ifs, dos: [{ p: 'ember', key, args: {} }] });
const careful = [candle('dark', 'light'), candle('smoke', 'trim'), candle('low', 'feed'), candle('draught', 'shield', { p: 'ember', key: 'stale', op: 'under', v: 2 }), candle('door', 'shield')];
const as = (all: readonly HabitDraft[], on = true): Habit[] => all.map((x, i) => ({ ...fresh(x, 900 + i, 0), on }));
const base = load('v10-pastime-2');
const NIGHT = 8 * 3600;
const NOTHING: Slate = { drafts: [], struck: [] };
/** An evening on which somebody has asked for a night on so many matches. */
const asked = (life: Life): Life => ({ ...life, pastimes: { ...life.pastimes, [TASKS]: { ...life.pastimes[TASKS]!, s: { ...tasksOf(life)!, now: { p: 'ember', key: 'box', d: { n: 12 }, at: life.now, nights: 0 }, tally: null, was: null } } } });
const evening = (habits: readonly Habit[]): Life => game.step({ ...base, habits: [...habits] }, { do: 'pass', to: base.now + 60, here: true, at: 'ember' });

const four = (life: Life): Begins[] => [1, 2, 3, 4].map((i) => ({ life: withChances(asked(leaving(game, life, 'ember')), i) }));
test('a night that was solved stays so for as long as no habit has changed, and whichever has undone it is named', () => {
  const life = evening(as(careful));
  const ask = (now: Life) => whole(whoUndid(game, now, { eves: four(life), own: life.habits }, NOTHING, NIGHT));
  expect(ask(life)).toBeUndefined();
  // An evening that has moved on is nothing that anybody has done.
  const later = game.step(life, { do: 'pass', to: life.now + 3600, here: true, at: 'ember' });
  expect(ask(later)).toBeUndefined();
  // Two are changed, and one of them has nothing to do with it.
  const more = fresh(candle('dark', 'light'), 950, 0);
  const careless = fresh(candle('draught', 'shield'), 903, 0);
  expect(ask({ ...later, habits: [...later.habits.map((x) => (x.id === 903 ? careless : x)), { ...more, on: false }] })).toMatch(/^“.+” says something else since$/);
});

test('what was lent for a night is told from what there was without it', () => {
  const life = asked(evening(as(careful)));
  const place = life.pastimes[TASKS]!;
  const lent: Life = { ...life, pastimes: { ...life.pastimes, [TASKS]: { ...place, s: { ...tasksOf(life)!, slate: { drafts: [candle('smoke', 'feed')], struck: [900], lent: true } } } } };
  const left = game.step(lent, { do: 'leave' });
  expect(loanOf(left)).toMatchObject({ drafts: [{ when: { key: 'smoke' }, dos: [{ key: 'feed' }] }], struck: [900] });
  expect(loanOf(left)!.own.map((x) => [x.id, x.on])).toEqual(life.habits.map((x) => [x.id, x.on]));
  expect(loanOf(game.step(life, { do: 'leave' }))).toBeUndefined();
  // What stood in the place of one's own says whose, and that one was not struck out.
  const placed: Life = { ...life, pastimes: { ...life.pastimes, [TASKS]: { ...place, s: { ...tasksOf(life)!, slate: { drafts: [{ ...candle('smoke', 'feed'), id: 901 }], struck: [900], lent: true } } } } };
  const loan = loanOf(game.step(placed, { do: 'leave' }))!;
  expect(loan).toMatchObject({ drafts: [{ id: 901, dos: [{ key: 'feed' }] }], struck: [900] });
  expect(loan.own.map((x) => [x.id, x.on])).toEqual(life.habits.map((x) => [x.id, x.on]));
});

test('a slate on which one’s own stands in other words is as good as it was, whatever becomes of that one, and somebody else is named who undoes it', () => {
  const [better, plain] = [careful[3]!, fresh(candle('draught', 'shield'), 903, 0)];
  const life = evening(as(careful).map((x) => (x.id === 903 ? plain : x)));
  const slate: Slate = { drafts: [{ ...better, id: 903 }], struck: [] };
  const ask = (habits: readonly Habit[]) => whole(whoUndid(game, { ...life, habits: [...habits] }, { eves: four(life), own: life.habits }, slate, NIGHT));
  const with903 = (x: Partial<Habit>) => life.habits.map((y) => (y.id === 903 ? { ...y, ...x } : y));
  expect(ask(life.habits)).toBeUndefined();
  // Rewritten for good, or laid to rest: the night that comes is still the one that was tried, since the other one has its place.
  const other = { dos: candle('draught', 'light').dos };
  for (const habits of [with903(other), with903({ on: false })]) {
    expect(ask(habits)).toBeUndefined();
    expect(livedWith(withSlate(habits, slate, life.now))).toBe(livedWith(withSlate(life.habits, slate, life.now)));
  }
  // Of two that are changed it is the one beside it that has undone the night, and that one is named.
  const undone = with903(other).map((x) => (x.id === 900 ? { ...x, on: false } : x));
  expect(ask(undone)).toBe('“dark light” rests since');
});

/** A page that somebody has open: nothing but the life is asked of it. */
const pageOf = (life: Life): Session => ({ life, page: 'ember', left: undefined }) as unknown as Session;
test('a number that is another one later says whether that comes of the habits beside it, and nothing where it is much the same', () => {
  const trims = fresh(candle('smoke', 'trim'), 901, 0);
  const lot = (session: Session): Habit[] => session.life.habits.filter((x) => x.id === 901);
  const session = pageOf(evening(as(careful).map((x) => (x.id === 901 ? { ...trims, on: false } : x))));
  const first = whole(ifAwake(game, session, lot(session)));
  expect(first.better).toBe(1);
  expect(whole(sayOtherwise(game, session, lot(session), first))).toBe('');
  const later = game.step(session.life, { do: 'pass', to: session.life.now + 1900, here: true, at: 'ember' });
  session.life = later;
  expect(whole(sayOtherwise(game, session, lot(session), whole(ifAwake(game, session, lot(session)))))).toBe('');
  // Nobody strikes a match any more, so there is nothing to trim.
  session.life = game.step({ ...later, habits: later.habits.map((x) => (x.id === 901 ? x : { ...x, on: false })) }, { do: 'pass', to: later.now + 1900, here: true, at: 'ember' });
  const last = whole(ifAwake(game, session, lot(session)));
  expect(whole(sayOtherwise(game, session, lot(session), last))).toMatch(/^A while ago that was \+\d+: other habits stand beside them since\.$/);
});

test('what an evening has more or less of than another is said in the words of the place, and what flickers is not', () => {
  const [lit, dark] = [evening(as(careful)), evening([])];
  const out = game.step(dark, { do: 'pass', to: dark.now + 3600, here: true, at: 'ember' });
  expect(whole(whatMoved(game, leaving(game, lit, 'ember'), leaving(game, out, 'ember'), ['ember']))).toBe('less light in the Ember');
  const later = game.step(lit, { do: 'pass', to: lit.now + 600, here: true, at: 'ember' });
  expect(whole(whatMoved(game, leaving(game, lit, 'ember'), leaving(game, later, 'ember'), ['ember']))).toBe('');
});

test('what came of what was lent is told of nights with it, and begins with the verdict', () => {
  const same = { better: 0, by: 0, changes: [] } as const;
  expect(sayGone(game, same, [])).toBe('With what was lent to you or without it most nights like that one come to the same.');
  expect(sayGone(game, same, [], { say: 'fights', was: 21, now: 12 })).toMatch(/ Fights: 21 a night with it, and 12 without it\.$/);
  expect(sayGone(game, { better: -1, by: -50, changes: [{ p: 'ember', key: 'light', by: -50, gone: false }] }, [{ say: 'births, 1 a night and 4 without it', good: false, often: { say: 'births', was: 4, now: 1 } }]))
    .toBe('With what was lent to you most nights like that one are better, by 5: more light in the Ember. Births: 4 a night with it, and 1 without it.');
  expect(sayGone(game, { better: 1, by: 50, changes: [] }, [{ say: 'more places standing empty', good: false }])).toBe('With what was lent to you most nights like that one are worse, by 5. Without it: more places standing empty.');
  // How many nights are worse without something that is gone nobody can read once.
  const side = (n: number, p: string, key: string, by: number) => ({ n, by, changes: [{ p, key, by, gone: false }] });
  expect(sayGone(game, { better: 0, by: 0, changes: [], torn: true, nights: 4, split: { better: side(1, 'ember', 'light', 60), worse: side(2, 'hamlet', 'people', -60) } }, []))
    .toBe('2 of 4 nights are better with what was lent to you: more people in the Hamlet, and 1 is worse: less light in the Ember.');
  // Where the night was what they had asked for, only the other places are spoken of.
  const night = (light: number, people: number, out: number): Brief => ({ fared: { ember: [light], hamlet: [people] }, parts: { ember: { light: [light] }, hamlet: { people: [people] } }, wrongs: { length: 0 }, counts: { 'ember.cut': out, 'hamlet.born': 3 }, signals: {}, unanswered: {}, came: {}, calls: {} });
  const [lent, own] = [elsewhere(night(400, 300, 13), 'ember'), elsewhere(night(900, 300, 0), 'ember')];
  expect([gain(lent, own), lent.counts, Object.keys(lent.parts)]).toEqual([0, { 'hamlet.born': 3 }, ['hamlet']]);
  expect(gain(night(400, 300, 13), night(900, 300, 0))).toBe(500);
  expect(sayGone(game, { better: 1, by: 50, changes: [{ p: 'ember', key: 'light', by: 50, gone: false }] }, [], undefined, ' in the other places')).toBe('With what was lent to you most nights like that one are worse in the other places, by 5: less light in the Ember.');
});

test('what is asked for is tried on the evening by which habits are judged, or on a later one until that is over', () => {
  const at = (now: number): Life => ({ ...base, now });
  const eve = at(1000);
  expect(isAskedStill(eve, eve, at(1500))).toBe(true);
  expect(isAskedStill(at(1400), eve, at(1500))).toBe(true);
  expect(isAskedStill(at(900), eve, at(1500))).toBe(false);
  expect(isAskedStill(at(1400), eve, at(1400 + 3600))).toBe(false);
});

test('that a solved night is not one any more is news once, and none any more to whoever has seen to it', () => {
  const frames: (() => void)[] = [];
  vi.stubGlobal('requestAnimationFrame', (f: () => void) => frames.push(f));
  const life = asked(evening(as(careful)));
  const place = life.pastimes[TASKS]!;
  const page = { ...pageOf(life), night: () => undefined } as unknown as Session;
  // Everything is on the slate already: one of theirs is struck out, and stands on it instead.
  page.life = { ...life, pastimes: { ...life.pastimes, [TASKS]: { ...place, s: { ...tasksOf(life)!, now: { ...tasksOf(life)!.now!, taken: true }, slate: { drafts: [careful[3]!], struck: [903], lent: true } } } } };
  const nights = new Nights({ game, session: page, deed: () => true } as unknown as ConstructorParameters<typeof Nights>[0]);
  const look = () => { nights.watch(() => true); while (frames.length > 0) frames.shift()!(); };
  look();
  expect(nights.news).toBe('');
  // The evening goes on, and that by itself is no news.
  page.life = game.step(page.life, { do: 'pass', to: page.life.now + 600, here: true, at: 'ember' });
  look();
  expect(nights.news).toBe('');
  const { habits } = page.life;
  page.life = { ...page.life, habits: [...habits, fresh(candle('draught', 'shield'), 950, 0)] };
  look();
  expect(nights.news).toMatch(/^All four nights were what they want, .+\. They are not any more: “.+” is there as well since\.$/);
  const [first, { news }] = [/“(.+)”/.exec(nights.news)![1], nights];
  nights.told();
  look();
  expect(nights.news).toBe('');
  // Whoever is changed after that has not undone it, and it is no news a second time.
  page.life = { ...page.life, habits: [...page.life.habits, fresh(candle('low', 'trim', { p: 'ember', key: 'stale', op: 'atLeast', v: 8 }), 951, 0)] };
  look();
  expect([nights.news, first && news.includes(first)]).toEqual(['', true]);
  // Once in an evening, and late in it, it is said whether tonight will do.
  page.life = game.step({ ...page.life, habits }, { do: 'pass', to: page.life.now + 1200, here: true, at: 'ember' });
  look();
  look();
  expect(nights.news).toMatch(/^A night on twelve matches, tonight: \d of 8 nights would do\./);
  nights.told();
  page.life = game.step(page.life, { do: 'pass', to: page.life.now + 3000, here: true, at: 'ember' });
  look();
  expect(nights.news).toBe('');
});

test('whether tonight will do is told by how many of the nights would, and by what the others came to', () => {
  const needs = [{ say: 'matches, twelve at most', of: 'deed', name: 'ember.light', most: 12 }, { say: 'a light when you are back', of: 'morning', so: { p: 'ember', key: 'lit', op: 'is', v: 'lit' } }] as const;
  const night = (n: number, lit = 1, bad = 0, soon = 0) => ({ came: [{ n, ok: n <= 12 }, { n: lit, ok: lit === 1 }], bad: new Map([['ember.blown', bad]]), watched: { gaps: [[], lit ? [] : [{ from: 0, to: soon, last: true, ...(!soon && { first: true }) }]] } }) as unknown as Tried;
  const many = (...all: Tried[]) => [...all, ...Array.from({ length: 8 - all.length }, () => night(5, 1, 4))];
  expect(sayTonight(needs, many())).toBe('Tonight: 8 of 8 nights would do.');
  expect(sayTonight(needs, many(night(14), night(18)))).toBe('Tonight: 6 of 8 nights would do. Matches, twelve at most: 14 and 18.');
  expect(sayTonight(needs, many(night(3, 0)))).toMatch(/ 7 of 8 nights would do\. A light when you are back: missing on 1 of them\.$/);
  // By how little it was gone too soon says more than that it was.
  expect(sayTonight(needs, many(night(3, 0, 0, 130), night(3, 0, 0, 900)))).toBe('Tonight: 6 of 8 nights would do. A light when you are back: gone 2 to 15 minutes too soon on 2 of them.');
  expect(sayTonight(needs, many(night(3, 0, 0, 1200), night(3, 0, 0, 7200)))).toContain('gone 20 minutes to 2 hours too soon');
  expect(sayTonight(needs, many(night(3, 0, 0, 20)))).toContain('gone 1 minute too soon on 1 of them.');
  // One that was none is held against others from the same evening.
  const luck = sayWhyNot(game, night(18, 1, 9), many(night(13)));
  expect(luck.say).toBe('It was bad luck. Of eight other nights from that evening seven would have been what they wanted.');
  expect(luck.more).toMatch(/^.+: 9 that night, and \d on the others\.$/);
  expect(sayWhyNot(game, night(18, 1, 4), many(...[14, 15, 16, 17, 18].map((n) => night(n, 1, 4))))).toEqual({ say: 'Of eight other nights from that evening three would have been what they wanted.', more: '' });
});

test('a night that was judged in the words of an older version is not told in those of this one', () => {
  const life = asked(evening(as(careful)));
  const place = life.pastimes[TASKS]!;
  const last = { task: { p: 'hamlet', key: 'stool', d: { n: 900 }, at: 0, nights: 1 }, came: [{ n: 950, ok: true }], ok: true, to: 77 };
  const page = { ...pageOf(life), night: () => undefined } as unknown as Session;
  page.life = { ...life, pastimes: { ...life.pastimes, [TASKS]: { ...place, s: { ...tasksOf(life)!, last } } } };
  const nights = new Nights({ game, session: page, deed: () => true } as unknown as ConstructorParameters<typeof Nights>[0]);
  expect(nights.morning(77, () => {})).toBe(false);
});

test('a count of last night that is far from the one of the nights to come has that one beside it', () => {
  const life = evening(as(careful));
  const session = { ...pageOf(life), left: leaving(game, life, 'ember') } as unknown as Session;
  const [aim] = subjectsOf(game, careful[3]!);
  const of = (n: number) => ({ counts: Object.fromEntries((aim!.shows ?? []).map((key) => [`ember.${key}`, n])), signals: {}, parts: {} });
  expect(whole(sayOnOthers(game, session, life.habits, aim!, of(100_000)))).toMatch(/^On nights like this one there are (none|\d+)/);
  const n = Number(/there are (\d+)/.exec(whole(sayOnOthers(game, session, life.habits, aim!, of(100_000))))?.[1] ?? 0);
  expect(whole(sayOnOthers(game, session, life.habits, aim!, of(n)))).toBe('');
});
