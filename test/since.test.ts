import { readFileSync } from 'node:fs';
import { afterEach, expect, test, vi } from 'vitest';
import { createGame, fresh } from '../src/core/game.ts';
import { livedWith } from '../src/core/habits.ts';
import { read } from '../src/core/save.ts';
import type { Habit, HabitDraft, IfCard, Life } from '../src/core/types.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { loanOf, TASKS, tasksOf, withSlate, type Slate } from '../src/twists/tasks.ts';
import { twists } from '../src/twists/index.ts';
import { leaving } from '../src/ui/odds.ts';
import type { Session } from '../src/ui/session.ts';
import { sayOtherwise, whatMoved } from '../src/ui/since.ts';
import { sayOnOthers } from '../src/ui/again.ts';
import { subjectsOf } from '../src/ui/purpose.ts';
import { Nights, sayGone } from '../src/ui/tasks.ts';
import { isAskedStill, stillSo } from '../src/ui/trial.ts';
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

test('a night that was solved stays so for as long as nothing has changed, and whoever has undone it is named', () => {
  const life = evening(as(careful));
  const [eve, was] = [leaving(game, life, 'ember'), { own: life.habits }];
  const ask = (now: Life) => whole(stillSo(game, now, { was: { eve, ...was }, of: leaving(game, now, 'ember'), asked, slate: NOTHING, seconds: NIGHT }));
  expect(ask(life)).toBeUndefined();
  const later = game.step(life, { do: 'pass', to: life.now + 300, here: true, at: 'ember' });
  expect(ask(later)).toBeUndefined();
  // The evening is what has moved on where the nights of the first one are as they were.
  const of = leaving(game, later, 'ember');
  const harder = (x: Life): Life => { const y = asked(x); return x !== of ? y : { ...y, pastimes: { ...y.pastimes, [TASKS]: { ...y.pastimes[TASKS]!, s: { ...tasksOf(y)!, now: { ...tasksOf(y)!.now!, d: { n: 0 } } } } } }; };
  expect(whole(stillSo(game, later, { was: { eve, ...was }, of, asked: harder, slate: NOTHING, seconds: NIGHT }))).toEqual({ why: expect.stringMatching(/^the evening has moved on since, /), moved: true });
  // Two are changed, and one of them has nothing to do with it.
  const more = fresh(candle('dark', 'light'), 950, 0);
  const careless = fresh(candle('draught', 'shield'), 903, 0);
  expect(ask({ ...later, habits: [...later.habits.map((x) => (x.id === 903 ? careless : x)), { ...more, on: false }] })).toEqual({ why: expect.stringMatching(/^“.+” says something else since$/) });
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
  const eve = leaving(game, life, 'ember');
  const ask = (habits: readonly Habit[], on = slate) => { const now = { ...life, habits: [...habits] }; return whole(stillSo(game, now, { was: { eve, own: life.habits }, of: leaving(game, now, 'ember'), asked, slate: on, seconds: NIGHT })); };
  const with903 = (x: Partial<Habit>) => life.habits.map((y) => (y.id === 903 ? { ...y, ...x } : y));
  expect(ask(life.habits)).toBeUndefined();
  expect(ask(life.habits, NOTHING)).toBeDefined();
  // Rewritten for good, or laid to rest: the night that comes is still the one that was tried, since the other one has its place.
  const other = { dos: candle('draught', 'light').dos };
  for (const habits of [with903(other), with903({ on: false })]) {
    expect(ask(habits)).toBeUndefined();
    expect(livedWith(withSlate(habits, slate, life.now))).toBe(livedWith(withSlate(life.habits, slate, life.now)));
  }
  // Of two that are changed it is the one beside it that has undone the night, and that one is named.
  const undone = with903(other).map((x) => (x.id === 900 ? { ...x, on: false } : x));
  expect(ask(undone)).toEqual({ why: '“dark light” rests since' });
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

test('what nights are without what was lent begins with the verdict, and says what there is less of', () => {
  const same = { better: 0, by: 0, changes: [] } as const;
  expect(sayGone(game, same, [])).toBe('Without what was lent to you most nights come to the same.');
  expect(sayGone(game, same, [], { say: 'fights', was: 21, now: 12 })).toMatch(/ Fights: 21 a night with it, and 12 without it\.$/);
  expect(sayGone(game, { better: -1, by: -50, changes: [{ p: 'ember', key: 'light', by: -50, gone: false }] }, [{ say: 'births, 1 a night and 4 without it', good: false, often: { say: 'births', was: 4, now: 1 } }]))
    .toBe('Without what was lent to you most nights are worse, by 5: less light in the Ember. Births: 4 a night with it, and 1 without it.');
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
  const nights = new Nights({ game, session: page } as unknown as ConstructorParameters<typeof Nights>[0]);
  const look = () => { nights.watch(() => true); while (frames.length > 0) frames.shift()!(); };
  look();
  expect(nights.news).toBe('');
  const { habits } = page.life;
  page.life = { ...page.life, habits: [...habits, fresh(candle('draught', 'shield'), 950, 0)] };
  look();
  expect(nights.news).toMatch(/^All four nights were what they want, .+\. They are not any more: “.+” is there as well since\.$/);
  nights.told();
  look();
  expect(nights.news).toBe('');
});

test('a night that was judged in the words of an older version is not told in those of this one', () => {
  const life = asked(evening(as(careful)));
  const place = life.pastimes[TASKS]!;
  const last = { task: { p: 'hamlet', key: 'stool', d: { n: 900 }, at: 0, nights: 1 }, came: [{ n: 950, ok: true }], ok: true, to: 77 };
  const page = { ...pageOf(life), night: () => undefined } as unknown as Session;
  page.life = { ...life, pastimes: { ...life.pastimes, [TASKS]: { ...place, s: { ...tasksOf(life)!, last } } } };
  const nights = new Nights({ game, session: page } as unknown as ConstructorParameters<typeof Nights>[0]);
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
