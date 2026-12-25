import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { setBack } from '../src/core/again.ts';
import { createGame, fresh } from '../src/core/game.ts';
import { withChances } from '../src/core/odds.ts';
import { read, write } from '../src/core/save.ts';
import { cardsIn, MOST_CARDS } from '../src/core/habits.ts';
import type { Habit, HabitDraft, IfCard, Life, Need, TaleData } from '../src/core/types.ts';
import type { Hamlet } from '../src/pastimes/hamlet/rules.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';
import { byWorth, GIFTS, nightsThere, PAYS, soFar, specOf, staysIn, TASKS, tasks, tasksOf, TRIES, triedOf, untouched, withSlate, type Tasks, type Try } from '../src/twists/tasks.ts';
import { countDeed, MEASURED, judgeNight, lookAt, newTally } from '../src/core/tasks.ts';
import { aboutOf, inTheWay, limitOf, tryNight, withAsked } from '../src/ui/trial.ts';
import { eveOf, leaving } from '../src/ui/sleeper.ts';
import { callTry, sayTry, shownOf, tookUp } from '../src/ui/tries.ts';

/** Nights that somebody asks for: when they ask, what a night comes to, and what is left for whoever has brought it about. */

const game = createGame(pastimes, twists, rooms);
const load = (name: string): Life => read(readFileSync(new URL(`./saves/${name}.json`, import.meta.url), 'utf8'), game.pastimes).life;
const NIGHT = 8 * 3600;
const candle = (when: string, key: string, ...ifs: IfCard[]): HabitDraft => ({ name: `${when} ${key}`, when: { p: 'ember', key: when }, ifs, dos: [{ p: 'ember', key, args: {} }] });
const fresher: IfCard = { p: 'ember', key: 'stale', op: 'under', v: 2 };
/** What everybody writes, and the same with one thing found out about it. */
const everybody = [candle('dark', 'light'), candle('smoke', 'trim'), candle('low', 'feed'), candle('draught', 'shield'), candle('door', 'shield')];
const careful = everybody.with(3, candle('draught', 'shield', fresher));
const as = (all: readonly HabitDraft[]): Habit[] => all.map((x, i) => fresh(x, 900 + i, 0));
const pass = (life: Life, seconds: number, here = true): Life => {
  // Company is counted as it passes, and not in one go.
  for (let left = seconds; left > 0; left -= 30) life = game.step(life, { do: 'pass', to: life.now + Math.min(30, left), here, at: here ? 'ember' : '' });
  return life;
};
const deed = (life: Life, key: string, args: Record<string, string> = {}): Life => game.step(life, { do: 'deed', p: TASKS, key, args });
const sleep = (life: Life): Life => game.step(game.step(game.step(life, { do: 'leave' }), { do: 'pass', to: life.now + NIGHT }), { do: 'return' });
/** An evening on which somebody has asked for a night on so many matches. */
const evening = (habits: readonly HabitDraft[]): Life => {
  const life = pass({ ...load('v10-pastime-2'), habits: as(habits) }, 240);
  const place = life.pastimes[TASKS]!;
  return { ...life, pastimes: { ...life.pastimes, [TASKS]: { ...place, s: { ...tasksOf(life)!, now: { p: 'ember', key: 'box', d: { n: 12 }, at: life.now, nights: 0 }, tally: null, was: null } } } };
};

test('somebody asks once there are habits enough and somebody has been there for a while, and never before', () => {
  const few = pass({ ...load('v10-pastime-2'), habits: as(everybody.slice(0, 3)) }, 600);
  expect(tasksOf(few)!.now).toBeNull();
  const life = pass({ ...load('v10-pastime-2'), habits: as(everybody) }, 600);
  expect(tasksOf(life)!.now).not.toBeNull();
  expect(specOf(game.pastimes, tasksOf(life)!.now!)).toBeDefined();
});

test('the habits that everybody writes do not bring the night about, and one thing found out does', () => {
  const nights = [1, 2, 3].map((i) => [everybody, careful].map((habits) => sleep(withChances(evening(habits), i))));
  for (const [plain, better] of nights) {
    expect(tasksOf(plain!)!.last).toMatchObject({ ok: false });
    expect(tasksOf(better!)!.last).toMatchObject({ ok: true, gift: 'chalk' });
  }
});

test('what a night has left can be met in its place, also in the life after it, and nowhere before', () => {
  const life = evening(careful);
  expect(staysIn(life, game.pastimes, 'ember')).toEqual([]);
  const back = sleep(life);
  expect(staysIn(back, game.pastimes, 'ember')).toHaveLength(1);
  expect(staysIn(back, game.pastimes, 'hamlet')).toEqual([]);
  const next = { pastimes: { [TASKS]: { ...back.pastimes[TASKS]!, s: tasks.goesOn!(tasksOf(back)!) } } };
  expect(staysIn(next, game.pastimes, 'ember')).toHaveLength(1);
});

test('a night that is none takes nothing away, and it can be tried again on the next', () => {
  const life = evening(everybody);
  const back = sleep(life);
  expect(tasksOf(back)).toMatchObject({ now: { p: 'ember', key: 'box', nights: 1 }, gifts: [], done: {} });
  expect(back.habits.map((x) => [x.when, x.ifs, x.dos])).toEqual(life.habits.map((x) => [x.when, x.ifs, x.dos]));
});

test('a night that is only tried comes to what the same night comes to', () => {
  const life = game.step(evening(careful), { do: 'leave' });
  let last: Life = life;
  for (const x of game.along(life, [life.now + NIGHT], undefined, [])) last = x as Life;
  const tried = soFar(last, game.pastimes);
  const came = tasksOf(game.step(game.step(life, { do: 'pass', to: life.now + NIGHT }), { do: 'return' }))!.last!.came;
  expect(came).toEqual(tried);
});

test('what has been left are words for habits that nobody has otherwise', () => {
  const before = evening(careful);
  expect(Object.keys(before.firsts).filter((x) => x.includes(`:${TASKS}.mark`))).toEqual([]);
  const life = pass(sleep(before), 60);
  const own: HabitDraft = { name: 'count', when: { p: 'ember', key: 'smoke' }, ifs: [{ p: TASKS, key: 'marks', op: 'under', v: 3 }], dos: [{ p: TASKS, key: 'mark', args: {} }] };
  const written = game.step({ ...life, ennui: 50 }, { do: 'write', habit: own });
  expect(written.habits).toHaveLength(life.habits.length + 1);
  const { now } = written;
  expect(tasksOf(game.step(written, { do: 'pass', to: now + 3600 }))!.marks).toBe(3);
});

test('a night that somebody sees to begins with no marks on the door frame, and any other with those that there are', () => {
  const life = evening(everybody);
  const place = life.pastimes[TASKS]!;
  const marked = (taken?: true): Life => ({ ...life, pastimes: { ...life.pastimes, [TASKS]: { ...place, s: { ...tasksOf(life)!, gifts: ['chalk'], marks: 3, now: { ...tasksOf(life)!.now!, ...(taken && { taken }) } } } } });
  expect(tasksOf(game.step(marked(true), { do: 'leave' }))!.marks).toBe(0);
  expect(tasksOf(game.step(marked(), { do: 'leave' }))!.marks).toBe(3);
});

test('an egg timer rings after as long as it was turned for, about what it was turned for', () => {
  const life = evening(everybody);
  const place = life.pastimes[TASKS]!;
  const mine: Life = { ...life, pastimes: { ...life.pastimes, [TASKS]: { ...place, s: { ...tasksOf(life)!, gifts: ['chalk', 'egg'] } } } };
  const turned = game.step(mine, { do: 'deed', p: TASKS, key: 'turn', args: { long: '300' } });
  expect(tasksOf(game.step(turned, { do: 'pass', to: mine.now + 299 }))!.egg).toBe(mine.now + 300);
  const rung = game.step(turned, { do: 'pass', to: mine.now + 300 });
  expect(tasksOf(rung)!.egg).toBe(0);
  expect(`signal:${TASKS}.rings` in rung.firsts).toBe(true);
});

test('whoever would rather not is not asked again before they ask', () => {
  const shut = pass(deed(evening(everybody), 'shut'), 1800);
  expect(tasksOf(shut)!.now).toBeNull();
  expect(tasksOf(deed(shut, 'open'))!.now).not.toBeNull();
});

test('a break of half an hour is no night, and neither brings one about nor counts as one that failed', () => {
  const life = evening(careful);
  const back = game.step(game.step(game.step(life, { do: 'leave' }), { do: 'pass', to: life.now + 1800 }), { do: 'return' });
  expect(tasksOf(back)).toMatchObject({ now: { key: 'box', nights: 0 }, last: null, gifts: [] });
});

/** The plain habits with the better one on the slate, in the place of the one that is struck out. */
const thoughtOf = (): Life => {
  const life = evening(everybody);
  return deed(deed(life, 'note', { draft: JSON.stringify(careful[3]) }), 'strike', { id: '903' });
};
test('what is on the slate is lent for one night when it has been found to do, costs nothing, and is gone in the morning', () => {
  const life = thoughtOf();
  expect(tasksOf(sleep(life))!.last).toMatchObject({ ok: false });
  const lent = deed(life, 'lend');
  const back = sleep(lent);
  expect(tasksOf(back)!.last).toMatchObject({ ok: true });
  expect(tasksOf(back)!.loan).toMatchObject([{ when: { key: 'draught' } }]);
  expect(back.habits.map((x) => [x.id, x.on])).toEqual(life.habits.map((x) => [x.id, x.on]));
  // A night can leave some by itself, with it or without it.
  expect(back.ennui).toBe(sleep(life).ennui + PAYS);
  expect(tasksOf(back)!.slate).toEqual({ drafts: [], struck: [] });
  // Four plain ones and the one that was lent, which counts also when it is gone or has been kept.
  const { took } = tasksOf(back)!.last!;
  expect(took).toMatchObject({ habits: 5, cards: 11 });
  expect(tasksOf(deed(back, 'keep', { at: '0' }))!.last!.took).toEqual(took);
});

test('what the last night took can be begun with for the next one, but for what is theirs by now', () => {
  const back = sleep(deed(thoughtOf(), 'lend'));
  expect(deed(back, 'again')).toBe(back);
  const later = pass(back, 900);
  expect(tasksOf(deed(later, 'again'))!.slate).toMatchObject({ drafts: [{ when: { key: 'draught' } }], struck: [903] });
  expect(tasksOf(deed(later, 'again'))!.slate.lent).toBeUndefined();
  const kept = game.step({ ...later, ennui: 50 }, { do: 'write', habit: careful[3]! });
  expect(tasksOf(deed(kept, 'again'))!.slate).toMatchObject({ drafts: [], struck: [903] });
  // Whoever has something else on it already has begun.
  const begun = deed(later, 'note', { draft: JSON.stringify(everybody[3]) });
  expect(deed(begun, 'again')).toBe(begun);
});

test('a save from before that was kept begins with what is on loan', () => {
  const later = pass(sleep(deed(thoughtOf(), 'lend')), 900);
  const place = later.pastimes[TASKS]!;
  const { again: _, ...was } = tasksOf(later)!;
  const old = read(write({ wall: 0, life: { ...later, pastimes: { ...later.pastimes, [TASKS]: { ...place, s: was } } } }), game.pastimes).life;
  expect(tasksOf(deed(old, 'again'))!.slate).toMatchObject({ drafts: [{ when: { key: 'draught' } }], struck: [] });
});

test('whoever changes something on the slate has not tried that yet, and a break leaves it lent', () => {
  const lent = deed(thoughtOf(), 'lend');
  const rested = game.step(game.step(game.step(lent, { do: 'leave' }), { do: 'pass', to: lent.now + 900 }), { do: 'return' });
  expect(tasksOf(rested)!.slate.lent).toBe(true);
  expect(rested.habits.map((x) => x.id)).toEqual(lent.habits.map((x) => x.id));
  expect(tasksOf(deed(lent, 'rub', { at: '0' }))!.slate.lent).toBeUndefined();
});

test('nothing goes on the slate that has not been met, or that cannot be read', () => {
  const life = evening(everybody);
  for (const draft of ['', '{', '{}', JSON.stringify({ ...careful[3], dos: [{ p: 'bazaar', key: 'swap', args: { give: 'ring', who: '@any' } }] }), JSON.stringify({ ...careful[3], id: 777 })]) expect(deed(life, 'note', { draft })).toBe(life);
  // One and the same habit has nobody else in its place, and what nobody can change has none.
  const placed = deed(life, 'note', { draft: JSON.stringify({ ...careful[3], id: 903 }) });
  expect(deed(placed, 'note', { draft: JSON.stringify({ ...everybody[3], id: 903 }) })).toBe(placed);
  const noticed: Life = { ...life, habits: life.habits.map((x) => (x.id === 903 ? { ...x, nature: true } : x)) };
  expect(deed(noticed, 'note', { draft: JSON.stringify({ ...careful[3], id: 903 }) })).toBe(noticed);
});

test('a habit of one’s own is tried in other words without being changed, and has its place back in the morning', () => {
  const life = evening(everybody);
  const noted = deed(life, 'note', { draft: JSON.stringify({ ...careful[3], id: 903 }) });
  expect(noted.habits).toEqual(life.habits);
  // On the nights that are tried it stands where the other one stood, which rests.
  const tried = withSlate(noted.habits, tasksOf(noted)!.slate, noted.now);
  expect(tried.map((x) => [x.when.key, x.ifs.length, x.on])).toEqual([['dark', 0, true], ['smoke', 0, true], ['low', 0, true], ['draught', 0, false], ['draught', 1, true], ['door', 0, true]]);
  const lent = game.step(deed(noted, 'lend'), { do: 'leave' });
  expect(lent.habits.map((x) => [x.when.key, x.ifs.length, x.on])).toEqual(tried.map((x) => [x.when.key, x.ifs.length, x.on]));
  const back = sleep(deed(noted, 'lend'));
  expect(tasksOf(back)!.last).toMatchObject({ ok: true });
  expect(back.habits.map((x) => [x.id, x.ifs.length, x.on])).toEqual(life.habits.map((x) => [x.id, x.ifs.length, x.on]));
  // It can be had like that from then on, for nothing, and the next slate knows whose place it takes.
  const [loan] = tasksOf(back)!.loan;
  const mine = game.step(back, { do: 'write', habit: loan! });
  expect([mine.ennui, mine.habits.find((x) => x.id === 903)!.ifs.length]).toEqual([back.ennui, 1]);
  const later = pass(back, 900);
  expect(tasksOf(deed(later, 'again'))!.slate.drafts).toMatchObject([{ id: 903 }]);
  const gone: Life = { ...later, habits: later.habits.filter((x) => x.id !== 903) };
  expect(tasksOf(deed(gone, 'again'))!.slate.drafts[0]).not.toHaveProperty('id');
});

test('what is lent for a night that is none is not lent for the next one before it has been tried again', () => {
  const life = evening(everybody);
  const back = sleep(deed(deed(life, 'note', { draft: JSON.stringify(everybody[3]) }), 'lend'));
  expect(tasksOf(back)).toMatchObject({ last: { ok: false }, loan: [], slate: { drafts: [{ when: { key: 'draught' } }] } });
  expect(tasksOf(back)!.slate.lent).toBeUndefined();
});

test('the night that is tried is the one that comes with what is lent, also where one of them is asked before all others', () => {
  const life = game.step(evening(everybody), { do: 'pass', to: evening(everybody).now, here: true });
  const known: Life = { ...life, firsts: { ...life.firsts, 'deed:mind.leave': 0 } };
  const stale: HabitDraft = { name: 'leave it', when: { p: 'ember', key: 'draught' }, ifs: [{ p: 'ember', key: 'stale', op: 'atLeast', v: 2 }], dos: [{ p: 'mind', key: 'leave', args: { long: 'now' } }] };
  const noted = deed(known, 'note', { draft: JSON.stringify(stale) });
  const tries = tryNight(game, { life: game.step(known, { do: 'leave' }) }, withSlate(known.habits, tasksOf(noted)!.slate, known.now), NIGHT);
  let next = tries.next();
  while (!next.done) next = tries.next();
  const { came } = tasksOf(sleep(deed(noted, 'lend')))!.last!;
  expect(next.value.came).toEqual(came);
  expect(came.every((x) => x.ok)).toBe(true);
});

test('what is lent is there as if it always had been, so that nobody calls once more as somebody leaves, and the night is the one that was tried', () => {
  // Somebody had these on the slate as they went to bed, and the night was not what four others had said.
  const life = load('v20-asked-for-and-lent');
  const { slate } = tasksOf(life)!;
  const left = game.step(life, { do: 'leave' });
  expect(Math.max(...left.habits.map((x) => x.made))).toBe(Math.max(...life.habits.map((x) => x.made)));
  for (const i of [1, 2]) {
    const place = life.pastimes[TASKS]!;
    const bare: Life = { ...life, pastimes: { ...life.pastimes, [TASKS]: { ...place, s: { ...tasksOf(life)!, slate: { drafts: [], struck: [] }, tally: null, was: null } } } };
    const tries = tryNight(game, { life: withChances(bare, i) }, withSlate(life.habits, slate, life.now), NIGHT);
    let next = tries.next();
    while (!next.done) next = tries.next();
    expect(tasksOf(sleep(withChances(life, i)))!.last!.came).toEqual(next.value.came);
  }
  // It was thought of for that night, however old it is taken to be.
  expect(tasksOf(sleep(deed(thoughtOf(), 'lend')))!.last!.took!.anew).toBe(false);
  const young = thoughtOf();
  expect(tasksOf(sleep(deed({ ...young, habits: young.habits.map((x) => ({ ...x, made: young.now })) }, 'lend')))!.last!.took!.anew).toBe(true);
});

const came = (...n: number[]) => JSON.stringify(n.map((x) => [{ n: x, ok: x <= 12 }, { n: 1, ok: true }]));
const tried = (life: Life, slate: { drafts: readonly HabitDraft[]; struck: readonly number[] }, ...n: number[]): Life => deed(life, 'tried', { slate: JSON.stringify(slate), came: came(...n), say: `${slate.drafts.length} and ${slate.struck.length}` });
test('somebody agrees to a night once, and has to again for another slate or another night, and a save from before that has not agreed', () => {
  const old = load('v20-asked-for-and-lent');
  expect(tasksOf(old)!.slate).toMatchObject({ lent: true });
  expect(tasksOf(old)!.slate.agreed).toBeUndefined();
  const life = deed(old, 'agree');
  expect(tasksOf(life)!.slate).toEqual({ ...tasksOf(old)!.slate, agreed: true });
  expect(life.lately.at(-1)).toMatchObject({ p: TASKS, kind: 'agreed' });
  expect(deed(life, 'agree')).toBe(life);
  expect(tasksOf(deed(life, 'rub', { at: '0' }))!.slate.agreed).toBeUndefined();
  expect(tasksOf(sleep(life))!.slate.agreed).toBeUndefined();
  // It is the same night, whether anybody has said so or not.
  expect(tasksOf(sleep(life))!.last!.came).toEqual(tasksOf(sleep(old))!.last!.came);
});
test('what somebody asks for is said until they have been told that it will be seen to', () => {
  const so = (life: Life) => tasks.tales.asks!.so!(tasksOf(life)!, {});
  const life = evening(everybody);
  expect(so(life)).toBe(true);
  expect(so(deed(life, 'take'))).toBe(false);
});
test('what has been left is untouched until it is on a card, also on one that was only tried', () => {
  const life = evening(everybody);
  const has = (some: Partial<Tasks>, habits = life.habits) => untouched({ habits, pastimes: { [TASKS]: { ...life.pastimes[TASKS]!, s: { ...tasksOf(life)!, ...some } } } });
  const mark: HabitDraft = { name: '', when: { p: 'ember', key: 'dark' }, ifs: [], dos: [{ p: TASKS, key: 'mark', args: {} }] };
  expect(has({})).toEqual([]);
  expect(has({ gifts: ['chalk', 'egg'] })).toEqual(['chalk', 'egg']);
  expect(has({ gifts: ['chalk', 'egg'] }, as([mark]))).toEqual(['egg']);
  expect(has({ gifts: ['chalk'], tries: [{ drafts: [mark], struck: [], say: '', no: 1, came: [] }] })).toEqual([]);
});
test('what was tried can be taken up again, the last of it first, but for what is on the slate or theirs already', () => {
  const [a, b, c] = [candle('fox', 'trim'), candle('moth', 'wave'), candle('fox', 'light')];
  const tried = [[a], [a, b], [c, everybody[0]!]].map((drafts, i): Try => ({ drafts, struck: [], say: '', no: i + 1, came: [] }));
  expect(tookUp(tried, { drafts: [c], struck: [] }, as(everybody))).toEqual([b, a]);
});

test('a save from before anybody took note of what was tried has none of it, and keeps its slate', () => {
  const life = load('v20-asked-for-and-lent');
  expect(tasksOf(life)).toMatchObject({ tries: [], slate: { lent: true } });
  expect(tasksOf(life)!.slate.drafts).toHaveLength(6);
  // What was lent already had been found to do.
  expect(tasksOf(tried(life, tasksOf(life)!.slate, 14, 12, 13, 3))!.tries).toMatchObject([{ ok: true }]);
});

test('what has been tried can be had back, and what did it once this evening is lent again at once', () => {
  const life = evening(everybody);
  const [better, worse] = [{ drafts: [careful[3]!], struck: [903] }, { drafts: [candle('smoke', 'shield')], struck: [] }];
  let now = tried(tried(tried(life, { drafts: [], struck: [] }, 40, 50, 60, 70), better, 4, 9, 10, 10), worse, 80, 80, 12, 80);
  now = deed(deed(now, 'back', { at: '2' }), 'strike', { id: '900' });
  expect(tasksOf(now)!.slate).toMatchObject({ drafts: worse.drafts, struck: [900] });
  now = deed(deed(now, 'strike', { id: '900' }), 'back', { at: '1' });
  expect(tasksOf(now)!.slate).toEqual({ ...better, lent: true, no: 2 });
  expect(tasksOf(deed(now, 'back', { at: '2' }))!.slate).toEqual({ ...worse, no: 3 });
  // The same slate once more is no other one, whatever becomes of its numbers.
  const again = tasksOf(tried(now, better, 13, 9, 10, 10))!.tries;
  expect(again.map((x) => [x.say, x.ok, x.came[0]![0]!.n])).toEqual([['0 and 0', undefined, 40], ['1 and 1', true, 13], ['1 and 0', undefined, 80]]);
  // The night is over: it has to do it again for another.
  const back = sleep(deed(now, 'back', { at: '2' }));
  expect(tasksOf(back)!.tries.map((x) => x.ok)).toEqual([undefined, undefined, undefined]);
  expect(tasksOf(sleep(now))!.tries).toEqual([]);
  // What stood there and had not been tried to the end is in the list as well, last of all by its worth.
  const begun = deed(deed(now, 'strike', { id: '900' }), 'back', { at: '2', say: 'begun' });
  expect(tasksOf(begun)!.tries.at(-1)).toMatchObject({ say: 'begun', struck: [903, 900], came: [] });
  expect(byWorth(tasksOf(begun)!.tries, []).at(-1)!.say).toBe('begun');
  // One that stands for somebody who has been forgotten since is tried like any other.
  const gone: Life = { ...now, habits: now.habits.filter((x) => x.id !== 902) };
  expect(tasksOf(tried(gone, { drafts: [{ ...careful[2]!, id: 902 }], struck: [] }, 3, 3, 3, 3))!.tries).toHaveLength(4);
  // In the same words nothing is another slate.
  expect(tasksOf(deed(now, 'note', { at: '0', draft: JSON.stringify({ ...careful[3], name: 'another name' }) }))!.slate.lent).toBe(true);
  for (const args of [{}, { slate: '{', came: came(1) }, { slate: JSON.stringify(better), came: '[]' }, { slate: JSON.stringify({ drafts: [{}], struck: [] }), came: came(1) }] as Record<string, string>[]) expect(deed(life, 'tried', args)).toBe(life);
});

test('one that has been tried keeps its number and its name when a habit of it is theirs by now, and has another once it is changed', () => {
  const [mine, other] = [careful[3]!, candle('smoke', 'shield')];
  let now = tried(tried(evening(everybody), { drafts: [mine, other], struck: [] }, 4, 9, 10, 10), { drafts: [mine], struck: [] }, 4, 40, 40, 40);
  // One of the two that were on the first is kept for good, and so it stands there with the other alone.
  now = { ...now, habits: [...now.habits, fresh(mine, 950, 0)] };
  now = deed(now, 'back', { at: '0' });
  expect(tasksOf(now)!.slate).toEqual({ drafts: [other], struck: [], no: 1, lent: true });
  const { slate } = tasksOf(now)!;
  now = deed(now, 'tried', { slate: JSON.stringify(slate), came: came(5, 5, 5, 5), say: '' });
  expect(tasksOf(now)!.tries.map((x) => [x.no, x.say, x.drafts.length])).toEqual([[1, '2 and 0', 2], [2, '1 and 0', 1]]);
  // A slate from before that was kept is told by what stands on it.
  now = tried(deed(now, 'note', { at: '0', draft: JSON.stringify(candle('smoke', 'trim', fresher)) }), { drafts: [candle('smoke', 'trim', fresher)], struck: [] }, 6, 6, 6, 6);
  expect(tasksOf(now)!.tries.map((x) => x.no)).toEqual([1, 2, 3]);
  expect(tasksOf(now)!.slate.no).toBe(3);
});

test('the best of what was tried comes first and is never forgotten, and the last few after it', () => {
  const needs = specOf(game.pastimes, { p: 'ember', key: 'box' })!.needs({ n: 12 });
  const under = (v: number): HabitDraft => candle('draught', 'shield', { ...fresher, v });
  let life = tried(evening(everybody), { drafts: [under(1)], struck: [] }, 11, 12, 13, 12);
  for (let v = 2; v <= TRIES + 4; v++) life = tried(life, { drafts: [under(v)], struck: [] }, 60 - v, 60, 60, 60);
  const { tries } = tasksOf(life)!;
  expect(tries).toHaveLength(TRIES);
  // Each keeps its number, and the last of them says how many there were, also those that are forgotten.
  expect(tries.map((x) => x.no)).toEqual([1, ...Array.from({ length: TRIES - 1 }, (_, i) => i + 6)]);
  expect(triedOf(tries)).toBe(TRIES + 4);
  const { best, last, others } = shownOf(tries, needs);
  const of = (x: Try) => x.drafts[0]!.ifs[0]!.v;
  expect([of(best!), last.map(of), others.length]).toEqual([1, [16, 15, 14], TRIES - 4]);
  // More nights that were what is wanted come before fewer, and what came nearer before what did not.
  const as = (...n: number[]): Try => ({ drafts: [], struck: [], say: n.join(), no: 1, came: JSON.parse(came(...n)) });
  expect(byWorth([{ ...as(1, 2, 3, 4), ok: true }, as(80, 80, 80, 80), as(13, 40, 40, 40), as(12, 12, 90, 90), as(13, 13, 13, 13), { ...as(99, 99, 99, 99), ok: true }], needs).map((x) => x.say)).toEqual(['1,2,3,4', '99,99,99,99', '12,12,90,90', '13,13,13,13', '13,40,40,40', '80,80,80,80']);
});

test('attempts from before they had numbers are counted in their order', () => {
  const { life } = read(readFileSync(new URL('./saves/v22-attempts-without-a-number.json', import.meta.url), 'utf8'), game.pastimes);
  const { tries } = tasksOf(life)!;
  expect(tries.length).toBeGreaterThan(2);
  expect(tries.map((x) => x.no)).toEqual(tries.map((_, i) => i + 1));
  const { tries: old } = (JSON.parse(readFileSync(new URL('./saves/v22-attempts-without-a-number.json', import.meta.url), 'utf8')) as { life: { pastimes: { tasks: { s: { tries: object[] } } } } }).life.pastimes.tasks.s;
  expect(tries.map(({ no: _, ...x }) => x)).toEqual(old);
  // Those of a night that was put aside are counted as well.
  const { dropped } = tasks.migrations![3]!({ tries: [], dropped: [{ tries: old }] }, life) as { dropped: { tries: Try[] }[] };
  expect(dropped[0]!.tries.map((x) => x.no)).toEqual(tries.map((x) => x.no));
});

test('what was tried is called by what was done to the slate that is most like it', () => {
  const life = evening(everybody);
  const [none, one] = [{ drafts: [], struck: [] }, { drafts: [careful[3]!], struck: [] }];
  const two = { drafts: [candle('draught', 'shield', { ...fresher, v: 4 })], struck: [] };
  expect(sayTry(game, life, none, [])).toBe('Your habits as they are');
  expect(sayTry(game, life, one, [none])).toMatch(/^With “.+”$/);
  expect(sayTry(game, life, two, [none, one])).toMatch(/^The air in your hand is under 4 breaths old, and not \d+ breaths? old$/);
  // Of what can only be so or not it is said once.
  const winter = (op: 'is' | 'isNot') => ({ drafts: [candle('low', 'feed', { p: 'hamlet', key: 'season', op, v: 'winter' })], struck: [] });
  expect(sayTry(game, life, winter('is'), [winter('isNot')])).toBe('The season is winter');
  expect(sayTry(game, life, winter('isNot'), [winter('is')])).toBe('The season is not winter');
  // Another card beside that is said by itself.
  expect(sayTry(game, life, { drafts: [{ ...two.drafts[0]!, ifs: [...two.drafts[0]!.ifs, { p: 'ember', key: 'wax', op: 'under', v: 300 }] }], struck: [] }, [one])).toMatch(/^“if the tallow is under 3 tenths”; the air in your hand is under 4 breaths old, and not \d+ breaths? old$/);
  // With several on it, it says which of them was changed, and that last.
  const [other] = careful;
  expect(sayTry(game, life, { drafts: [other!, ...two.drafts], struck: [] }, [{ drafts: [other!, ...one.drafts], struck: [] }])).toMatch(/^The air in your hand is under 4 breaths old, and not \d+ breaths? old, in “.+”$/);
  expect(sayTry(game, life, { ...two, struck: [900] }, [none, one, two])).toMatch(/^Without “.+”$/);
  expect(sayTry(game, life, two, [none, { ...two, struck: [900] }])).toMatch(/^With “.+” again$/);
  // One that has been kept for good since is not done without, and one that rests by now is not there again.
  const [own, ...others] = life.habits;
  const kept = { ...life, habits: [{ ...own!, ...one.drafts[0]!, id: own!.id, on: true }, ...others] };
  expect(sayTry(game, kept, { ...none, struck: [900] }, [{ ...one, struck: [900] }])).toMatch(/^“.+” is yours for good$/);
  expect(sayTry(game, { ...life, habits: life.habits.map((x) => (x.id === 900 ? { ...x, on: false } : x)) }, two, [none, { ...two, struck: [900] }])).toMatch(/^“.+” rests for good$/);
  // One of two cards that say the same is gone.
  const twice = { drafts: [{ ...careful[3]!, dos: [careful[3]!.dos[0]!, careful[3]!.dos[0]!] }], struck: [] };
  expect(sayTry(game, life, one, [twice])).toMatch(/^“.+” with .+\w$/);
  expect(sayTry(game, life, { drafts: careful, struck: [] }, [])).toBe('The slate as it was');
  expect(sayTry(game, life, { drafts: careful, struck: [] }, [none])).toMatch(/^With “.+”, with “.+”, and 3 more$/);
});

/** Each form in which a night of that name is asked for. */
const askedOf = (key: string): TaleData[] => ({ box: [12, 4], stool: [700, 900], shift: [0], first: [0], drawn: [0], thirteen: [13], hand: [160, 85], four: [4], knock: [0], guard: [4], rounds: [3, 2], ring: [4, 6] }[key] ?? [0, 1])
  .flatMap((n): TaleData[] => [{ n, ...MEASURED, words: n ? 'water*not' : '' }, ...(key === 'thirteen' ? [{ n, long: 1 }] : [])]);

test('in the list of all that was tried each is called by one thing that sets it apart, and by more where another is called so already', () => {
  const life = evening(everybody);
  const slates = [2, 4, 2].map((v) => ({ drafts: [candle('draught', 'shield', { ...fresher, v }), candle('smoke', 'trim', { p: 'ember', key: 'wick', op: 'atLeast', v: 800 })], struck: [] }));
  const tries: (typeof slates[number] & { say: string })[] = [{ drafts: [], struck: [], say: callTry(game, life, { drafts: [], struck: [] }, []) }];
  for (const x of slates) tries.push({ ...x, say: callTry(game, life, x, tries) });
  const said = tries.map((x) => x.say);
  expect(said[0]).toBe('Your habits as they are');
  expect(said[1]).toMatch(/^With “.+”, and 1 more$/);
  expect(said[2]).toBe('The air in your hand is under 4 breaths old');
  // Two of the same kind on the slate: which of them it is about is said as well.
  const both = [candle('draught', 'shield', { ...fresher, v: 4 }), candle('smoke', 'trim', { ...fresher, v: 3 })];
  expect(callTry(game, life, { drafts: both.with(1, candle('smoke', 'trim', { ...fresher, v: 5 })), struck: [] }, [{ drafts: both, struck: [] }])).toMatch(/^The air in your hand is under 5 breaths old, in “[^“]+”$/);
  // With another deed it is another habit, and is called by that.
  expect(callTry(game, life, { drafts: [candle('smoke', 'feed'), both[0]!], struck: [] }, [{ drafts: [candle('smoke', 'trim'), both[0]!], struck: [] }])).toMatch(/^With “[^“]+”$/);
  expect(new Set(['The air in your hand is under 4 breaths old', callTry(game, life, slates[1]!, [{ ...slates[0]!, say: 'The air in your hand is under 4 breaths old' }])]).size).toBe(2);
});

test('what is wanted is said in a line that a phone has room for, and for how long below it', () => {
  // The column beside the four numbers has room for some 25 letters at 390 px.
  for (const { tasks = {}, id } of pastimes) for (const [key, spec] of Object.entries(tasks)) for (const d of askedOf(key)) for (const need of spec.needs(d)) {
    expect(aboutOf(need).length, `${id}.${key}: ${aboutOf(need)}`).toBeLessThanOrEqual(25);
    expect([aboutOf(need), limitOf(need)].filter(Boolean).join(', ')).toBe(need.say);
  }
});

test('whoever asks for something else can go back to what they had put together, also when it is asked for again', () => {
  const life = deed(tried(thoughtOf(), { drafts: [careful[3]!], struck: [903] }, 4, 9, 10, 10), 'take');
  const { slate, tries, now } = tasksOf(life)!;
  const given = deed(life, 'give');
  expect(tasksOf(given)).toMatchObject({ now: null, slate: { drafts: [] }, tries: [] });
  expect(tasksOf(deed(given, 'resume', { at: '0' }))).toMatchObject({ now, slate, tries, dropped: [] });
  // What has been begun since is not lost for that, and an empty slate takes nobody's place.
  const place = given.pastimes[TASKS]!;
  const other = { p: 'hamlet', key: 'stool', d: { n: 800 }, at: given.now, nights: 0, taken: true as const };
  const next: Life = { ...given, pastimes: { ...given.pastimes, [TASKS]: { ...place, s: { ...tasksOf(given)!, now: other } } } };
  expect(tasksOf(deed(next, 'give'))!.dropped).toMatchObject([{ now }]);
  const both = deed(deed(next, 'strike', { id: '900' }), 'resume', { at: '0' });
  expect(tasksOf(both)).toMatchObject({ now, slate, dropped: [{ now: other, slate: { struck: [900] } }] });
  // Nor is the first of two, and what has been tried is something also where the slate is empty just then.
  expect(tasksOf(deed(deed(next, 'strike', { id: '900' }), 'give'))!.dropped.map((x) => x.now.key)).toEqual(['box', 'stool']);
  expect(tasksOf(deed(tried(next, { drafts: [careful[3]!], struck: [] }, 40, 40, 40, 40), 'give'))!.dropped).toHaveLength(2);
  expect(tasksOf(deed(tried(next, { drafts: [], struck: [] }, 40, 40, 40, 40), 'give'))!.dropped).toHaveLength(1);
  expect(tasksOf(pass(given, 600))).toMatchObject({ now: { p: 'ember', key: 'box' }, slate, dropped: [] });
  expect(deed(life, 'resume')).toBe(life);
  expect(deed(life, 'resume', { at: '0' })).toBe(life);
});

test('what had been put together for a night is there again when it is asked for with another limit, in a save from before that', () => {
  const life = load('v25-first-morning');
  const old = tasksOf(life)!.dropped.find((x) => x.now.key === 'stool');
  expect(old!.now).toMatchObject({ key: 'stool', d: { n: 800 } });
  const place = life.pastimes[TASKS]!;
  const given = { ...life, pastimes: { ...life.pastimes, [TASKS]: { ...place, s: { ...tasksOf(life)!, shut: true, now: null, last: null, slate: { drafts: [], struck: [] }, tries: [], done: { 'ember.box': 2, 'ember.thirteen': 2 } } } } };
  const again = tasksOf(deed({ ...given, at: 'hamlet' }, 'open'))!;
  expect(again).toMatchObject({ now: { key: 'stool', d: { n: 700 } }, slate: old!.slate, dropped: [] });
  expect(again.tries).toEqual(old!.tries);
});

test('there is ennui in a night that was as somebody had asked, once, and in none that was not', () => {
  const tired: Life = { ...deed(thoughtOf(), 'lend'), ennui: 50 };
  const back = sleep(tired);
  expect([tasksOf(back)!.last!.ok, tasksOf(back)!.last!.ennui, back.ennui - tired.ennui]).toEqual([true, PAYS, PAYS]);
  expect(sleep(back).ennui).toBe(back.ennui);
  const missed = sleep(thoughtOf());
  expect([tasksOf(missed)!.last!.ok, tasksOf(missed)!.last!.ennui]).toEqual([false, undefined]);
});

test('what was lent can still be kept when somebody asks for something else', () => {
  const back = sleep(deed(thoughtOf(), 'lend'));
  const later = pass(back, 900);
  expect(tasksOf(later)!.now).not.toBeNull();
  expect(tasksOf(deed(deed(later, 'take'), 'give'))!.loan).toHaveLength(1);
  // A few short breaks are no other night, however short the last ones were.
  let day = back;
  for (let i = 0; i < 5; i++) day = game.step(game.step(game.step(day, { do: 'leave' }), { do: 'pass', to: day.now + 900 }), { do: 'return' });
  expect(tasksOf(day)!.loan).toHaveLength(1);
  expect(tasksOf(sleep(day))!.loan).toEqual([]);
});

/** What the page says was in the way of a night, with these habits. */
function wayOf(life: Life, p: string, key: string, habits: readonly HabitDraft[]): string {
  const place = life.pastimes[TASKS]!;
  const asked = { p, key, d: { n: key === 'box' ? 12 : 0 }, at: life.now, nights: 0 };
  const eve = game.step({ ...life, habits: as(habits), pastimes: { ...life.pastimes, [TASKS]: { ...place, s: { ...tasksOf(life)!, now: asked, gifts: ['chalk', 'egg'], tally: null, was: null } } } }, { do: 'leave' });
  const spec = specOf(game.pastimes, asked)!;
  const all = [1, 2].map((i) => {
    const tries = tryNight(game, { life: withChances(eve, i) }, eve.habits, NIGHT);
    let next = tries.next();
    while (!next.done) next = tries.next();
    return next.value;
  });
  return inTheWay(game, eve, spec.needs(asked.d), all, (i, n, told) => spec.amiss[i]!(asked.d, n, told))!.say;
}
const timer = (when: string, p: string, key: string, args = {}, ...ifs: IfCard[]): HabitDraft => ({ name: `${when} ${key}`, when: { p: when === 'rings' ? TASKS : 'ember', key: when }, ifs, dos: [{ p, key, args }] });

test('what was in the way is what put an end to it, and not whoever did something in the same minute', () => {
  const life = pass({ ...load('v19-pastime-2'), habits: as(everybody) }, 60);
  const late = [timer('dark', TASKS, 'turn', { long: '3600' }, { p: TASKS, key: 'egg', op: 'is', v: 'still' }), timer('rings', 'ember', 'light'), candle('smoke', 'trim'), candle('low', 'feed')];
  expect(wayOf(life, 'ember', 'box', late)).toContain('a draught put it out');
});

test('between too few and too many nobody is told that it was just what was wanted', () => {
  const life = pass({ ...load('v19-pastime-2'), habits: as(everybody) }, 60);
  const spec = specOf(game.pastimes, { p: 'ember', key: 'thirteen' })!;
  const none = { wrongs: new Map(), by: new Map(), alone: [], each: [], looks: 0 };
  const tried = [12, 14, 12, 14].map((n) => ({ came: [{ n, ok: false }, { n: 1000, ok: true }, { n: 1, ok: true }], behind: [none, none, none], did: new Map(), acts: new Map(), asked: new Map(), bad: new Map(), lacked: new Map(), looks: 0, habits: [], from: 0, last: life, watched: { moved: [], changes: new Map(), gaps: [[], [], []], past: new Map(), held: new Map(), came: new Set<string>(), made: new Map() } }));
  const { say } = inTheWay(game, life, spec.needs({ n: 13 }), tried, (i, n, told) => spec.amiss[i]!({ n: 13 }, n, told))!;
  expect(say).toMatch(/^It has struck (?:twelve|14)\./);
  // Beside that number a place hears of all that was told in the same night.
  const some = tried.map((x, i) => ({ ...x, last: { ...life, story: { ...life.story, counts: { 'ember.night': i } } } }));
  expect(inTheWay(game, life, spec.needs({ n: 13 }), some, (_, n, told) => `${n} ${told('ember.night')} ${told('ember.blown')}`)!.say).toMatch(/^(?:12 0|14 1) 0/);
});

test('of two places it is said which one was not as it should be', () => {
  const life = pass({ ...load('v19-pastime-2'), habits: as(everybody) }, 60);
  expect(wayOf(life, 'hamlet', 'shift', everybody)).toContain('the candle is out');
});

const winter = (op: 'is' | 'isNot'): IfCard => ({ p: 'hamlet', key: 'season', op, v: 'winter' });

test('of what is wanted every second winter the candle is missing, and never the winter', () => {
  const life = pass({ ...load('v19-pastime-2'), habits: as(everybody) }, 60);
  const [no, snip] = [candle('dark', 'light', winter('isNot')), ['trim', 'trim'].map((key) => ({ p: 'ember', key, args: {} }))];
  // Dark for a while whenever there is no snow, which is most of the time.
  const never = [no, ...careful.slice(1), { name: 'hay', when: { p: 'hamlet', key: 'thaw' }, ifs: [], dos: snip }];
  for (const habits of [everybody, never]) expect(wayOf(life, 'hamlet', 'turns', habits)).toContain('the candle is out');
  // Where it is about the candle alone nobody is told how often any dark at all came to an end.
  expect(wayOf(life, 'ember', 'knock', [no, ...careful.slice(1)])).not.toContain('came to an end');
});

test('where something is wanted in a season, what is said to be missing is the thing and not the season, and nobody is blamed who has not touched it', () => {
  const life = pass({ ...load('v19-pastime-2'), habits: as(everybody) }, 60);
  const fed = [...everybody, card('hamlet.grown', [], 'hamlet.put who=@it to=@missed')];
  const to = (place: string, when: string, ...ifs: string[]) => card(when, ifs, `hamlet.carry to=${place}`);
  // It stands at the Field as somebody leaves, goes to the Wood in the first summer, and is never brought back.
  const said = wayOf(life, 'hamlet', 'year', [...fed, to('wood', 'hamlet.died', 'hamlet.season is summer'), to('chandlery', 'hamlet.frost'), to('watch', 'hamlet.snow')]);
  expect(said).toMatch(/^The Field in spring.*place of your bucket is the Field.*None of your habits/);
  expect(said).not.toContain('came to an end');
});

test('the goat at the Watch is nobody who has sat there for too long', () => {
  const life = pass({ ...load('v19-pastime-2'), habits: as(everybody) }, 60);
  const s = structuredClone(life.pastimes.hamlet!.s) as Hamlet;
  const goat = s.people.find((x) => x.trait === 'goat')!;
  const sat = () => game.pastimes.get('hamlet')!.senses.sat!.read(s, game.look(life, 'hamlet'));
  for (const x of s.people) x.at = 'field';
  Object.assign(goat, { at: 'watch', since: s.day - 20 });
  expect(sat()).toBe(0);
  const one = s.people.find((x) => x !== goat && s.day - x.born > 12 && x.hurt <= s.day && x.ill <= s.day && !x.sulks)!;
  Object.assign(one, { at: 'watch', since: s.day - 3 });
  expect(sat()).toBe(3);
});

test('what somebody has given back is asked for again only when there is nothing else', () => {
  const life = pass({ ...load('v19-pastime-2'), habits: as(everybody) }, 60);
  const place = life.pastimes[TASKS]!;
  // Everything else that these two could ask for by now has been had once.
  const done = { 'ember.box': 1, 'ember.thirteen': 1, 'hamlet.stool': 1, 'hamlet.stars': 1 };
  const asked: Life = { ...life, pastimes: { ...life.pastimes, [TASKS]: { ...place, s: { ...tasksOf(life)!, gifts: ['chalk', 'egg'], done, now: { p: 'ember', key: 'four', d: { n: 4 }, at: life.now, nights: 0, taken: true } } } } };
  for (let [x, i] = [asked, 0]; i < 6; i++) {
    const { p, key } = tasksOf(x)!.now!;
    x = pass(deed(deed(x, 'take'), 'give'), 120);
    const { now } = tasksOf(x)!;
    expect(`${now!.p}.${now!.key}`).not.toBe(`${p}.${key}`);
  }
});

/** What each need of a night comes to, on two of them. */
function comes(life: Life, p: string, key: string, n: number, habits: readonly HabitDraft[], more = {}, chances: readonly number[] = [1, 2]): readonly (readonly boolean[])[] {
  const place = life.pastimes[TASKS]!;
  const eve = game.step({ ...life, habits: as(habits), pastimes: { ...life.pastimes, [TASKS]: { ...place, s: { ...tasksOf(life)!, now: { p, key, d: { n, ...more }, at: life.now, nights: 0 }, gifts: ['chalk', 'egg'], tally: null, was: null } } } }, { do: 'leave' });
  return chances.map((i) => {
    let last: Life = eve;
    for (const x of game.along(withChances(eve, i), [eve.now + NIGHT], undefined, [])) last = x as Life;
    return soFar(last, game.pastimes)!.map((x) => x.ok);
  });
}

test('what did it the first time does not do it the second time, and is where the answer begins', () => {
  const life = pass({ ...load('v19-pastime-2'), habits: as(everybody) }, 60);
  // The drawer: whoever cuts at every bit of smoke cuts too often, whoever never does has it eat too much, and a card that waits until it is long does both.
  const long = careful.with(1, candle('smoke', 'trim', { p: 'ember', key: 'wick', op: 'atLeast', v: 800 }));
  for (const met of comes(life, 'ember', 'box', 4, careful)) expect(met).toEqual([true, true, false, true]);
  for (const met of comes(life, 'ember', 'box', 4, careful.filter((x) => x.when.key !== 'smoke'))) expect(met[3]).toBe(false);
  for (const met of comes(life, 'ember', 'box', 4, long)) expect(met).toEqual([true, true, true, true]);
  // The stars: no timer knows when there is snow, and neither half of what does is enough.
  const timer = [...everybody.slice(1), { name: 'turn', when: { p: 'ember', key: 'dark' }, ifs: [{ p: TASKS, key: 'egg', op: 'is' as const, v: 'still' }], dos: [{ p: TASKS, key: 'turn', args: { long: '10800' } }] }, { name: 'rings', when: { p: TASKS, key: 'rings' }, ifs: [], dos: [{ p: 'ember', key: 'light', args: {} }] }];
  const no = [candle('dark', 'light', winter('isNot')), ...careful.slice(1)];
  const snuff: HabitDraft = { name: 'snuff', when: { p: 'hamlet', key: 'snow' }, ifs: [], dos: [{ p: 'ember', key: 'trim', args: {} }, { p: 'ember', key: 'trim', args: {} }] };
  const thaw: HabitDraft = { name: 'thaw', when: { p: 'hamlet', key: 'thaw' }, ifs: [], dos: [{ p: 'ember', key: 'light', args: {} }] };
  for (const some of [timer, no, [...everybody, snuff]]) for (const met of comes(life, 'hamlet', 'stars', 1, some)) expect(met).toContain(false);
  for (const met of comes(life, 'hamlet', 'stars', 1, [...no, snuff, thaw])) expect(met).toEqual([true, true]);
});

/** Whether a night comes about like that. Nobody is promised that somebody lives until they are back, so one of three may be unlucky. */
const isWay = (...[life, p, key, n, habits, more]: Parameters<typeof comes>): boolean => comes(life, p, key, n, habits, more, [1, 2, 3]).filter((met) => !met.includes(false)).length >= 2;

/** A habit from words: `p.when`, `p.sense op value`, and `p.deed slot=value`. */
const card = (when: string, ifs: readonly string[], ...dos: string[]): HabitDraft => {
  const at = (x: string) => { const [p, key] = x.split('.') as [string, string]; return { p, key }; };
  const sense = (x: string): IfCard => { const [word, op, v] = x.split(' ') as [string, 'is', string]; return { ...at(word), op, v: /^\d+$/.test(v) ? Number(v) : v }; };
  return { name: `${when} ${dos.join()}`, when: at(when), ifs: ifs.map(sense), dos: dos.map((x) => { const [deed, ...args] = x.split(' ') as [string, ...string[]]; return { ...at(deed), args: Object.fromEntries(args.map((y) => y.split('='))) }; }) };
};

test('each of the others takes a thought of its own: the plain card for it is not enough, and there are two ways that are', () => {
  const life = pass({ ...load('v19-pastime-2'), habits: as(everybody) }, 60);
  const snip = ['ember.trim', 'ember.trim'];
  const [sup, small] = [card('ember.thief', [], 'ember.thief how=join'), card('ember.fox', [], 'ember.fox how=dog')];
  const [moth, dusk] = [card('ember.moth', ['ember.air is still'], 'ember.moth how=catch'), card('ember.fox', [], 'ember.fox how=dark')];
  const left = (what: string, ...ifs: string[]) => card('hamlet.post', ifs, `hamlet.leave-${what}`);
  const [lamp, snuff] = [card('ember.dark', ['hamlet.at-edge atLeast 1'], 'ember.light'), card('ember.draught', ['hamlet.at-edge under 1'], ...snip)];
  const bare = everybody.filter((x) => x.dos[0]!.key !== 'shield');
  // Somebody has to dig, or there is nothing that could be left anywhere.
  const fed = [...everybody, card('hamlet.grown', [], 'hamlet.put who=@it to=@missed')];
  const nights: readonly [p: string, key: string, n: number, plain: readonly HabitDraft[], ...ways: readonly HabitDraft[][]][] = [
    ['ember', 'thirteen', 13, [...everybody, card('hamlet.snow', [], ...snip)],
      [...everybody, card('ember.draught', [`${TASKS}.marks under 10`], ...snip, `${TASKS}.mark`), card('ember.smoke', [`${TASKS}.marks atLeast 10`, `${TASKS}.marks under 15`], ...snip, `${TASKS}.mark`, `${TASKS}.mark`)], [...everybody, card('hamlet.snow', [], ...snip), card('hamlet.thaw', [`${TASKS}.marks under 3`], ...snip, `${TASKS}.mark`)]],
    ['ember', 'guests', 0, [...everybody, sup, small],
      [...everybody, card('ember.thief', ['ember.wax under 500'], 'ember.feed'), sup, card('ember.fox', ['ember.flame atLeast 600'], 'ember.trim'), small], [...everybody, card('ember.draught', ['ember.wax under 500'], 'ember.feed'), sup, card('ember.draught', ['ember.wick atLeast 400'], 'ember.trim'), small]],
    ['ember', 'hand', 150, [...bare, moth],
      [...bare, moth, dusk], [...bare, card('ember.moth', ['ember.air is moving'], 'ember.moth how=wave'), moth, dusk, card('ember.thief', ['ember.wax atLeast 500'], 'ember.thief how=join')]],
    ['hamlet', 'rounds', 0, [...fed, left('grain'), left('wood'), left('goat')],
      [...fed, left('grain', 'hamlet.gave is goat'), left('wood', 'hamlet.gave is grain'), left('goat', 'hamlet.gave is wood'), left('grain', 'hamlet.gave isNot grain')], [...fed, left('wood', 'hamlet.gave is goat'), left('grain', 'hamlet.gave is wood'), left('goat', 'hamlet.gave isNot goat')]],
    ['hamlet', 'lamp', 0, [...fed.slice(1), lamp, snuff],
      [...fed.slice(1), lamp, snuff, ...['frost', 'snow', 'thaw'].map((x) => card(`hamlet.${x}`, [], 'hamlet.put who=@oldest to=edge'))], [...fed.slice(1), lamp, snuff, card('hamlet.post', [], 'hamlet.put who=@idle to=edge', 'hamlet.put who=@oldest to=edge')]],
  ];
  // Each number on them is one that a card can say.
  for (const x of nights.flatMap(([, , , ...all]) => all.flat().flatMap((h) => h.ifs))) if (typeof x.v === 'number' && x.p !== 'hamlet') expect((pastimes.find((y) => y.id === x.p) ?? tasks).senses[x.key]!.steps, x.key).toContain(x.v);
  for (const [p, key, n, plain, ...ways] of nights) {
    for (const some of [everybody, plain]) for (const met of comes(life, p, key, n, some)) expect(met, `${key}: ${some.length}`).toContain(false);
    for (const [i, way] of ways.entries()) expect(isWay(life, p, key, n, way), `${key}, way ${i}`).toBe(true);
  }
});

test('the answers to earlier nights do not bring the later ones about, and two others do', () => {
  const life = pass({ ...load('v19-pastime-2'), habits: as(everybody) }, 60);
  const [snip, mark, wipe, rings, dark, still] = [['ember.trim', 'ember.trim'], `${TASKS}.mark`, `${TASKS}.wipe`, `${TASKS}.rings`, 'ember.dark', `${TASKS}.egg is still`];
  const [marks, turn] = [(op: string, n: number) => `${TASKS}.marks ${op} ${n}`, (long: number) => `${TASKS}.turn long=${long}`];
  const no = 'hamlet.season isNot winter';
  const put = (who: string, to: string) => `hamlet.put who=${who} to=${to}`;
  const fed = [...everybody, card('hamlet.grown', [], put('@it', '@missed'))];
  const [bare, unlit] = [fed.slice(1).filter((x) => x.when.key !== 'draught').concat(careful[3]!), [careful[3]!, ...fed.slice(1).filter((x) => x.when.key !== 'draught')]];
  const [light, waits] = [card(dark, [still], 'ember.light'), card(rings, [], 'ember.light')];
  // Dark in the snow and light at any other time: what the second night with stars takes.
  const stars = [...unlit, card(dark, [no], 'ember.light'), card('hamlet.thaw', [], 'ember.light')];
  const turns = [...stars, card('hamlet.snow', [], mark), card('hamlet.snow', [marks('atLeast', 2)], wipe), card('hamlet.snow', [marks('atLeast', 1)], ...snip), card(dark, [marks('under', 1)], 'ember.light')];
  const home = put('@from-watch', 'field');
  const carry = (when: string, to: string, goat: string, ...ifs: string[]) => card(when, ifs, `hamlet.carry to=${to}`, ...(goat ? [put('@is-goat', goat)] : []));
  const round = (goat: boolean) => [...fed, carry('hamlet.thaw', 'field', goat ? 'watch' : ''), carry('hamlet.snow', 'watch', goat ? 'chandlery' : ''), carry('ember.draught', 'wood', goat ? 'field' : '', 'hamlet.season is summer'), carry('ember.draught', 'chandlery', goat ? 'wood' : '', 'hamlet.season is autumn')];
  const follow = (when: string) => ['spring watch', 'summer field', 'autumn wood', 'winter chandlery'].map((x) => { const [season, to] = x.split(' ') as [string, string]; return card(when, [`hamlet.season is ${season}`], put('@is-goat', to)); });
  const left = (what: string, ...ifs: string[]) => card('hamlet.post', ifs, `hamlet.leave-${what}`);
  const [spring, autumn] = ['hamlet.season is spring', 'hamlet.season is autumn'];
  const lamp = [...unlit.filter((x) => x.when.key !== 'draught'), card(dark, ['hamlet.at-edge atLeast 1'], 'ember.light'), card('ember.draught', ['hamlet.at-edge under 1'], ...snip)];
  const thirteen = [card('ember.draught', [marks('under', 10)], ...snip, mark), card('ember.smoke', [marks('atLeast', 10), marks('under', 15)], ...snip, mark, mark)];
  // With the timer on each of them there is no room for the marks as well: they are made as it rings.
  const heard = [light, card(rings, [marks('atLeast', 10)], mark), card(rings, [], 'ember.light', mark), card('ember.draught', [still, marks('under', 10)], ...snip, turn(300)), card('ember.smoke', [still, marks('atLeast', 10), marks('under', 15)], ...snip, turn(300))];
  const knocks = (when: string) => [...unlit, light, waits, card(when, [still, marks('under', 2)], ...snip, mark, turn(300)), card(when, [still, marks('atLeast', 2)], ...snip, wipe, turn(1200))];
  const both = card('ember.low', [], 'ember.feed', 'ember.trim');
  const swap = card('hamlet.grown', [], put('@from-watch', 'field'), put('@it', 'watch'));
  const fill = card('ember.draught', ['hamlet.at-watch under 1'], put('@from-field', 'watch'));
  const off = card('ember.draught', ['hamlet.at-watch atLeast 2'], home);
  const nights: readonly [p: string, key: string, d: Record<string, number>, earlier: readonly HabitDraft[][], ...ways: readonly HabitDraft[][]][] = [
    ['ember', 'thirteen', { n: 13, long: 1 }, [[...bare, everybody[0]!, ...thirteen]],
      [...unlit, ...heard],
      [...unlit, light, waits, card('hamlet.snow', [], ...snip, turn(300)), card('hamlet.thaw', [marks('under', 3)], ...snip, mark, turn(300))]],
    ['ember', 'four', { n: 4 }, [careful, careful.filter((x) => x.when.key !== 'smoke')],
      [careful[0]!, both, careful[3]!, careful[4]!], [careful[0]!, careful[2]!, careful[3]!, card('ember.door', [], 'ember.shield', 'ember.trim')]],
    ['ember', 'knock', { n: 0 }, [[...stars, card('hamlet.snow', [], ...snip)], knocks('ember.draught')], knocks('ember.fox'), knocks('hamlet.post')],
    ['hamlet', 'turns', { n: 0 }, [[...stars, card('hamlet.snow', [], ...snip)], [...stars, card('hamlet.snow', [marks('under', 1)], ...snip, mark), card('hamlet.snow', [marks('atLeast', 1)], wipe)]],
      turns, [...stars, card('hamlet.snow', [still], ...snip, turn(3600), mark), card('hamlet.thaw', [], wipe), card(dark, [marks('under', 1)], 'ember.light')]],
    ['hamlet', 'turns', { n: 1 }, [turns], [...turns, fill, card(dark, [], home, home, home), card('hamlet.dark', [], home, home, home)]],
    ['hamlet', 'year', { n: 0 }, [[...fed, carry('hamlet.thaw', 'field', ''), carry('hamlet.frost', 'chandlery', ''), carry('hamlet.snow', 'watch', '')]],
      round(false), [...fed, card('hamlet.thaw', [], 'hamlet.carry to=field', turn(300)), carry('hamlet.snow', 'watch', ''), card(rings, [], turn(300)), carry(rings, 'wood', '', 'hamlet.season is summer'), carry('hamlet.frost', 'chandlery', '')]],
    ['hamlet', 'year', { n: 1 }, [round(false)], round(true), [...round(false), ...follow('ember.draught')]],
    ['hamlet', 'guard', { n: 4 }, [[...fed, fill, off]],
      [...fed, swap, fill, off], [...fed, fill, card('hamlet.died', [], home, put('@from-wood', 'watch')), off]],
    ['hamlet', 'rounds', { n: 2 }, [[...fed, left('grain', 'hamlet.gave is goat'), left('wood', 'hamlet.gave is grain'), left('goat', 'hamlet.gave is wood'), left('grain', 'hamlet.gave isNot grain')]],
      [...fed, card('hamlet.post', [spring], 'hamlet.leave-goat', mark), card('hamlet.post', [autumn, marks('atLeast', 2)], 'hamlet.leave-grain', wipe), left('wood', autumn)], [...fed, left('goat', spring), left('wood', autumn, 'hamlet.fuel atLeast 800'), left('grain', autumn)]],
    ['hamlet', 'lamp', { n: 1 }, [[...lamp, card('hamlet.died', ['hamlet.at-edge under 1'], put('@oldest', 'edge'))], [...lamp, card('hamlet.post', [], put('@idle', 'edge'), put('@oldest', 'edge'))]],
      [...lamp, card('hamlet.died', [no, 'hamlet.season isNot autumn'], put('@oldest', 'edge'))], [...lamp, card('hamlet.thaw', [], put('@oldest', 'edge')), card('ember.smoke', ['hamlet.season is summer', 'hamlet.at-edge under 1'], put('@oldest', 'edge')), card('ember.smoke', [spring], put('@oldest', 'edge'))]],
  ];
  // And each of them can be written.
  for (const x of nights.flatMap(([, , , , ...ways]) => ways.flat())) expect(cardsIn(x), x.name).toBeLessThanOrEqual(MOST_CARDS);
  for (const [p, key, { n, ...more }, earlier, ...ways] of nights) {
    for (const [i, some] of [fed, ...earlier].entries()) for (const met of comes(life, p, key, n!, some, more)) expect(met, `${key} ${n}, earlier ${i}`).toContain(false);
    for (const [i, way] of ways.entries()) expect(isWay(life, p, key, n!, way, more), `${key} ${n}, way ${i}`).toBe(true);
  }
});

/** What a slate comes to on the four evenings on which the page tries it: a minute after one another, with the habits of the evening going on until then. */
function onThePage(life: Life, p: string, key: string, d: TaleData, drafts: readonly HabitDraft[], struck: readonly number[], chances = [1, 2, 3, 4]): boolean[] {
  // Somebody opens the sheet before they have agreed to anything.
  const evening: Life = { ...life, pastimes: { ...life.pastimes, [TASKS]: { ...life.pastimes[TASKS]!, s: { ...tasksOf(life)!, now: { p, key, d, at: life.now, nights: 0 }, slate: { drafts: [], struck: [] } } } } };
  const eve = withAsked(game, leaving(game, evening, p), tasksOf(evening)!.now!, GIFTS);
  return chances.map((i) => {
    const begins = eveOf(game, eve, i);
    let next = begins.next();
    while (!next.done) next = begins.next();
    let last: Life = next.value;
    const habits = setBack(last, withSlate(evening.habits, { drafts: [...drafts], struck: [...struck] }, evening.now));
    for (const x of game.along({ ...last, habits, nextHabit: Math.max(...habits.map((h) => h.id)) + 1 }, [last.now + NIGHT], undefined, [])) last = x as Life;
    return soFar(last, game.pastimes)!.every((x) => x.ok);
  });
}

test('the tightest of them are solved in two ways on the evenings on which the page tries them, from the save of a player, and not by what there is', () => {
  // Marks lie on the door frame from another night, and somebody in the village makes more of them all evening.
  const life = load('v24-pastime-2');
  const marks = `${TASKS}.marks`;
  const put = (who: string, to: string) => `hamlet.put who=${who} to=${to}`;
  const does = (...deeds: string[]) => life.habits.filter((h) => h.on && h.dos.some((x) => deeds.includes(`${x.p}.${x.key}`) || (x.p === 'hamlet' && deeds.includes(x.args.to ?? '')))).map((h) => h.id);
  const [fill, off] = [card('ember.draught', ['hamlet.at-watch under 1'], put('@from-field', 'watch')), card('ember.draught', ['hamlet.at-watch atLeast 2'], put('@from-watch', 'field'))];
  const [snow, no] = ['hamlet.season is winter', 'hamlet.season isNot winter'];
  const chalk = [card('ember.dark', [`${marks} atLeast 1`], 'ember.light'), card('ember.dark', [`${marks} under 1`, `${TASKS}.egg is still`], `${TASKS}.turn long=10800`), card(`${TASKS}.rings`, [], `${TASKS}.mark`, 'ember.light')];
  const thrice = [card('ember.dark', [`${marks} atLeast 3`], 'ember.light'), card('ember.dark', [`${marks} under 3`, `${TASKS}.egg is still`], `${TASKS}.turn long=3600`), chalk[2]!];
  const [moved, lit, counted] = [does('@missed', '@wish', 'watch'), does('ember.light'), does(`${TASKS}.mark`, `${TASKS}.wipe`)];
  const field = card('hamlet.grown', [], put('@idle', 'field'));
  const home = card('hamlet.died', ['ember.lit is out'], put('@from-watch', 'field'));
  const back = card('hamlet.died', ['ember.lit is lit', 'hamlet.at-watch under 1'], put('@youngest', 'watch'));
  const lamp = [card('ember.dark', ['hamlet.at-edge atLeast 1'], 'ember.light'), card('ember.draught', ['hamlet.at-edge under 1'], 'ember.trim', 'ember.trim')];
  const nights: readonly [key: string, n: number, plain: readonly HabitDraft[], ...ways: readonly (readonly [readonly HabitDraft[], readonly number[]])[]][] = [
    ['stool', 900, [fill, off], [[fill, card('ember.draught', ['hamlet.at-watch atLeast 2', no], put('@from-watch', 'field')), card('ember.draught', ['hamlet.at-watch under 2', snow], put('@from-field', 'watch'))], []],
      [[fill, card('ember.draught', ['hamlet.at-watch atLeast 2', no], put('@from-watch', 'field')), card('hamlet.snow', [], put('@from-field', 'watch'), put('@from-wood', 'watch')), card('hamlet.thaw', [], put('@from-watch', 'field'))], []]],
    ['stars', 0, [], [chalk, [...lit, ...counted]], [thrice, [...lit, ...counted]]],
    ['shift', 0, [home, back], [[...chalk, home, back, field], [...lit, ...counted, ...moved]], [[...chalk, card('ember.dark', [], put('@from-watch', 'field'), put('@from-watch', 'field')), card('hamlet.dark', [], put('@from-watch', 'field'), put('@from-watch', 'field')), fill], [...lit, ...counted]]],
    ['lamp', 0, lamp, [[...lamp, ...['frost', 'snow', 'thaw'].map((x) => card(`hamlet.${x}`, [], put('@oldest', 'edge')))], lit], [[...lamp, card('hamlet.post', [], put('@idle', 'edge'), put('@oldest', 'edge'))], lit]],
  ];
  for (const [key, n, plain, ...ways] of nights) {
    expect(onThePage(life, 'hamlet', key, { n, ...MEASURED }, plain, key === 'lamp' ? lit : [], [1, 4]), `${key} ${n}, plain`).toEqual([false, false]);
    for (const [i, [drafts, struck]] of ways.entries()) expect(onThePage(life, 'hamlet', key, { n, ...MEASURED }, drafts, struck).filter(Boolean).length, `${key} ${n}, way ${i}`).toBeGreaterThanOrEqual(3);
  }
});

test('a wedding and a list of who has asked are had on those evenings as well', () => {
  const life = load('v22-pastime-2');
  const swap = (who: string, ifs: string[], ...give: string[]) => card('bazaar.comes', ifs, ...give.map((x) => `bazaar.swap give=${x} who=${who}`));
  const own = life.habits.filter((h) => h.on && h.dos.some((d) => d.p === 'bazaar')).map((h) => h.id);
  // A ring that lies there is taken away by hand before anybody goes.
  const table = life.pastimes.bazaar!.s as { table: ({ kind: string } | null)[] };
  const eve: Life = { ...life, pastimes: { ...life.pastimes, bazaar: { ...life.pastimes.bazaar!, s: { ...table, table: table.table.map((x) => (x?.kind === 'ring' ? null : x)) } } } };
  // Whoever sits there gets what they came for, anything goes until there is a ring, all but ring and flowers goes by its name from then on, and the voice sees to the flowers.
  const names = (life.pastimes.bazaar!.s as { met: string[] }).met.filter((x) => !['ring', 'flowers'].includes(x));
  const wedding = [card('bazaar.comes', [], 'bazaar.hand who=@any'), swap('@any', ['bazaar.n-ring under 1'], '@fit'), ...[0, 6, 12, 18].map((n) => swap('@any', [], ...names.slice(n, n + 6))), swap('@any', ['bazaar.n-ring atLeast 2'], 'ring'), card('bazaar.comes', ['bazaar.n-flowers under 1'], 'bazaar.cry how=bring what=sweet')];
  expect(onThePage(eve, 'bazaar', 'wedding', { n: 0 }, [swap('@any', [], '@fit')], own, [1, 4])).toEqual([false, false]);
  expect(onThePage(eve, 'bazaar', 'wedding', { n: 0 }, wedding, own).filter(Boolean).length).toBeGreaterThanOrEqual(3);
  // Or without a single name: whoever brings flowers for anything, the second of everything, and anything where nothing goes any more.
  const none = ['bazaar.n-ring under 1', 'bazaar.n-flowers under 1'] as const;
  const unnamed = [card('bazaar.comes', [none[0]], 'bazaar.hand who=@any'), swap('@any', [none[0]], '@fit'), swap('@any', [], '@two'), swap('@has-flowers', [none[1]], '@fit'), card('bazaar.comes', [none[1]], 'bazaar.cry how=bring what=sweet'), card('bazaar.still', [none[1]], 'bazaar.swap give=@fit who=@any')];
  expect(onThePage(eve, 'bazaar', 'wedding', { n: 0 }, unnamed, own).filter(Boolean).length).toBeGreaterThanOrEqual(3);
  const town = load('v24-pastime-2');
  const wishes = town.habits.filter((h) => h.on && h.when.key === 'wish').map((h) => h.id);
  const there = 'hamlet.put who=@it to=@wish';
  expect(onThePage(town, 'hamlet', 'ask', { by: 'list', ...MEASURED }, [card('hamlet.wish', [], there)], wishes, [1, 4])).toEqual([false, false]);
  expect(onThePage(town, 'hamlet', 'ask', { by: 'list', ...MEASURED }, [card('hamlet.wish', [`${TASKS}.listed is on`], there), card('hamlet.wish', [], `${TASKS}.enter`)], wishes).filter(Boolean).length).toBeGreaterThanOrEqual(3);
});

test('what an evening has to be is read as somebody leaves, and not once their habits have been at it', () => {
  const life = load('v22-pastime-2');
  const swap = fresh(card('bazaar.comes', [], 'bazaar.swap give=cake who=@any'), 900, life.now);
  // Somebody brings a ring for the cake, and has not been asked yet.
  const as = (first: string): Life => {
    const l = structuredClone({ ...life, habits: [swap] });
    const s = l.pastimes.bazaar!.s as { n: number; asked: string; table: ({ kind: string; since: number } | null)[]; guests: object[] };
    Object.assign(s, { asked: '', table: [first, 'egg', 'wool', 'grain', 'milk'].map((kind) => ({ kind, since: s.n })), guests: [{ id: 9999, name: 'Oda', road: 'village', has: 'ring', more: '', want: 'cake', till: s.n + 90, because: '' }] });
    l.pastimes[TASKS]!.s = { ...tasksOf(l)!, now: { p: 'bazaar', key: 'wedding', d: { n: 0 }, at: l.now, nights: 0 }, tally: null, was: null };
    return l;
  };
  const soon = game.step(game.step(as('cake'), { do: 'leave' }), { do: 'pass', to: life.now + 60 });
  expect((soon.pastimes.bazaar!.s as { table: ({ kind: string } | null)[] }).table.some((x) => x?.kind === 'ring')).toBe(true);
  expect(tasksOf(sleep(as('cake')))!.last!.came[0]).toMatchObject({ ok: true });
  expect(tasksOf(sleep(as('ring')))!.last!.came[0]).toMatchObject({ ok: false });
  // The evenings that the page tries begin a little later, and all of them go by the one that they are tried on.
  const eve = withAsked(game, leaving(game, as('cake'), 'bazaar'), tasksOf(as('cake'))!.now!, GIFTS);
  const begins = eveOf(game, eve, 4);
  let later = begins.next();
  while (!later.done) later = begins.next();
  expect((later.value.pastimes.bazaar!.s as { table: ({ kind: string } | null)[] }).table.some((x) => x?.kind === 'ring')).toBe(true);
  expect(tasksOf(later.value)!.now!.dusk![0]).toBe(true);
});

test('a wedding with a cake and a table with one of each are had in two ways each on those evenings, and not by a plain card', () => {
  const life = load('v22-pastime-2');
  const swap = (who: string, ifs: string[], ...give: string[]) => card('bazaar.comes', ifs, ...give.map((x) => `bazaar.swap give=${x} who=${who}`));
  const still = (ifs: string[], ...dos: string[]) => card('bazaar.still', ifs, ...dos);
  const own = life.habits.filter((h) => h.on && h.dos.some((d) => d.p === 'bazaar')).map((h) => h.id);
  const table = life.pastimes.bazaar!.s as { table: ({ kind: string } | null)[] };
  const eve: Life = { ...life, pastimes: { ...life.pastimes, bazaar: { ...life.pastimes.bazaar!, s: { ...table, table: table.table.map((x) => (x?.kind === 'ring' ? null : x)) } } } };
  // Whoever sits there is served until there is a ring, and then all goes that no card names, and the second of what they name: ring, cake and flowers are named by asking for them.
  const both = [card('bazaar.comes', ['bazaar.n-ring under 1'], 'bazaar.hand who=@any'), swap('@any', ['bazaar.n-ring under 1'], 'cake'), swap('@any', [], '@rest', '@two')];
  const voice = [...both, card('bazaar.comes', ['bazaar.n-flowers under 1'], 'bazaar.cry how=bring what=sweet')];
  const road = [both[0]!, both[1]!, swap('@any', [], 'goose', 'cow', 'egg', 'drum', 'letter', 'mirror'), both[2]!, still(['bazaar.n-flowers under 1'], 'bazaar.drop what=@rest')];
  expect(onThePage(eve, 'bazaar', 'wedding', { n: 1 }, [swap('@any', [], '@rest')], own, [1, 4])).toEqual([false, false]);
  for (const way of [voice, road]) expect(onThePage(eve, 'bazaar', 'wedding', { n: 1 }, way, own).filter(Boolean).length).toBeGreaterThanOrEqual(3);
  const once = { n: 1, ...MEASURED };
  const two = swap('@any', [], '@two');
  expect(onThePage(life, 'bazaar', 'drawn', once, [two], own, [1, 4])).toEqual([false, false]);
  for (const way of [[two, still([], 'bazaar.drop what=@two', 'bazaar.swap give=@fit who=@any')], [swap('@any', ['bazaar.twice atLeast 1'], '@two', '@fit'), card('bazaar.going', [], 'bazaar.swap give=@fit who=@it')]])
    expect(onThePage(life, 'bazaar', 'drawn', once, way, own).filter(Boolean).length).toBeGreaterThanOrEqual(3);
});

test('what is asked for until a page folds is not asked for after it, nor is it one of those that are still to be had, and what is under way stays', () => {
  const eve = load('v22-pastime-2');
  const s = eve.pastimes.bazaar!.s as { table: ({ kind: string } | null)[] };
  s.table = s.table.map((x) => (x?.kind === 'ring' ? null : x));
  const fold = (life: Life, p: string): Life => ({ ...life, pastimes: { ...life.pastimes, [p]: { ...life.pastimes[p]!, folded: true } } });
  const having = (life: Life, had: Partial<Tasks>): Life => ({ ...life, pastimes: { ...life.pastimes, [TASKS]: { ...life.pastimes[TASKS]!, s: { ...tasksOf(life)!, now: null, tally: null, was: null, done: {}, ...had } } } });
  const there = (life: Life) => nightsThere(life, game.pastimes).all;
  // All others have been had.
  const others = Object.fromEntries(eve.deal.flatMap((p) => Object.entries(game.pastimes.get(p)?.tasks ?? {}).map(([key, { times = 1 }]) => [`${p}.${key}`, times])).filter(([name]) => name !== 'bazaar.wedding'));
  const asked = (life: Life) => tasksOf(deed(having(life, { shut: true, done: others }), 'open'))!.now;
  expect(asked(eve)).toMatchObject({ p: 'bazaar', key: 'wedding' });
  expect(asked(fold(eve, 'bazaar'))).toBeNull();
  const none = having(eve, {});
  expect(there(none) - there(fold(none, 'bazaar'))).toBe(3);
  // One that was had still counts, and so does the one that somebody has asked for.
  expect(there(none) - there(fold(having(eve, { done: { 'bazaar.wedding': 1 } }), 'bazaar'))).toBe(2);
  const now = { p: 'bazaar', key: 'wedding', d: { n: 0 }, at: eve.now, nights: 0 };
  const underWay = fold(having(eve, { now }), 'bazaar');
  expect(there(none) - there(underWay)).toBe(2);
  expect(tasksOf(pass(underWay, 600))!.now).toMatchObject({ p: 'bazaar', key: 'wedding', d: { n: 0 } });
  expect(tasksOf(sleep(underWay))!.last!.task).toMatchObject({ p: 'bazaar', key: 'wedding' });
  // What came along from a life with other pastimes is as many as were had there.
  const without = { ...none, deal: none.deal.filter((p) => p !== 'tide'), pastimes: Object.fromEntries(Object.entries(none.pastimes).filter(([p]) => p !== 'tide')) };
  expect(there(having(without, { done: { 'tide.boats': 1 } })) - there(without)).toBe(1);
});

test('a night that is under way in a save keeps what was asked, and what is asked for from now on has other limits', () => {
  const life = load('v24-pastime-2');
  const { now } = tasksOf(life)!;
  expect(now).toMatchObject({ p: 'hamlet', key: 'stool', d: { n: 800 } });
  const least = (d: TaleData, key = 'stool') => specOf(game.pastimes, { p: 'hamlet', key })!.needs(d).map((x) => ('least' in x ? x.least : undefined));
  expect(least(now!.d)).toEqual([800]);
  expect(least(tasksOf(pass(life, 600))!.now!.d)).toEqual([800]);
  expect(least(specOf(game.pastimes, now!)!.asks(life.pastimes.hamlet!.s, 0, game.look(life, 'hamlet'))!)).toEqual([700]);
  // The same of one whose number says only how often it was had.
  expect(least({ n: 0 }, 'shift')).toEqual([200, 400, undefined]);
  expect(least({ n: 0, ...MEASURED }, 'shift')).toEqual([120, 300, undefined]);
  const drawn = (d: TaleData) => specOf(game.pastimes, { p: 'bazaar', key: 'drawn' })!.needs(d).map((x) => ('least' in x ? x.least : 'most' in x ? x.most : undefined));
  expect([{ n: 0 }, { n: 0, ...MEASURED }, { n: 1, ...MEASURED }].map(drawn)).toEqual([[700, 90], [600, 110], [700, 100]]);
});

test('what is of another kind is asked for once some nights have been had, and from one place after the other', () => {
  const life = pass({ ...load('v19-pastime-2'), habits: as(everybody) }, 60);
  const place = life.pastimes[TASKS]!;
  const done: Record<string, number> = {};
  const next = (last: string) => {
    const [p = '', key = ''] = last.split('.');
    const had = { ...tasksOf(life)!, shut: true, now: null, last: last ? { task: { p, key, d: {}, at: 0, nights: 1 }, came: [], ok: true, to: life.now } : null, gifts: ['chalk' as const, 'egg' as const], done };
    const { now } = tasksOf(deed({ ...life, pastimes: { ...life.pastimes, [TASKS]: { ...place, s: had } } }, 'open'))!;
    return now ? `${now.p}.${now.key}` : '';
  };
  const asked: string[] = [];
  for (let name = next(''); name && asked.length < 60; name = next(name)) {
    asked.push(name);
    done[name] = (done[name] ?? 0) + 1;
  }
  expect(asked[0]).toBe('ember.box');
  // One each evening is more than two weeks of them, by two places alone, and none is asked for more often than it is another one.
  expect(asked.length).toBeGreaterThan(14);
  for (const [name, n] of Object.entries(done)) expect(n, name).toBeLessThanOrEqual(specOf(game.pastimes, { p: name.split('.')[0]!, key: name.split('.')[1]! })!.times ?? 1);
  // As long as there are new ones in both places they take turns, and nothing comes for the second time before all of them have been there once.
  const first = asked.slice(0, asked.findIndex((x, i) => asked.indexOf(x) !== i));
  expect(first).toHaveLength(new Set(asked).size);
  expect(first.join(' ')).not.toMatch(/(?:ember\.\w+(?: |$)){3}/);
  expect(nightsThere({ ...life, pastimes: { ...life.pastimes, [TASKS]: { ...place, s: { ...tasksOf(life)!, done } } } }, game.pastimes)).toMatchObject({ had: asked.length });
});

test('there is as much ennui in the second one as in the first, and it is counted by its own words', () => {
  const life = evening(careful.with(1, candle('smoke', 'trim', { p: 'ember', key: 'wick', op: 'atLeast', v: 800 })));
  const place = life.pastimes[TASKS]!;
  const again = { ...life, pastimes: { ...life.pastimes, [TASKS]: { ...place, s: { ...tasksOf(life)!, now: { ...tasksOf(life)!.now!, d: { n: 4 } }, done: { 'ember.box': 1 } } } } };
  const back = sleep(again);
  expect(tasksOf(back)).toMatchObject({ last: { ok: true, ennui: PAYS }, done: { 'ember.box': 2 } });
  expect(tasksOf(back)!.last!.came).toHaveLength(4);
});

test('a night that was asked for in other words before is counted anew', () => {
  const life = evening(careful);
  const place = life.pastimes[TASKS]!;
  const old = { ...life, pastimes: { ...life.pastimes, [TASKS]: { ...place, s: { ...tasksOf(life)!, now: { ...tasksOf(life)!.now!, d: { n: 4 } }, tally: { from: life.story.from, looks: 3, n: [2, 1], hands: [] }, slate: { drafts: [careful[3]!], struck: [], lent: true as const } } } } };
  expect(tasksOf(pass(old, 120))!.tally!.n).toHaveLength(4);
  expect(tasksOf(pass(old, 120))!.slate).toEqual({ drafts: [careful[3]], struck: [] });
  expect(tasksOf(sleep(old))!.last!.came.every((x) => Number.isInteger(x.n))).toBe(true);
});

test('a place that has opened since the last night that was had asks first', () => {
  const life = pass(load('v7-pastime-3'), 60);
  const { pastimes: all } = life;
  const swaps: HabitDraft = { name: 'swap', when: { p: 'bazaar', key: 'comes' }, ifs: [], dos: [{ p: 'bazaar', key: 'swap', args: { give: '@two', who: '@any' } }] };
  const put = (key: string, to: string): HabitDraft => ({ name: to, when: { p: 'hamlet', key }, ifs: [], dos: [{ p: 'hamlet', key: 'put', args: { who: '@idle', to } }] });
  const had = (to: number) => ({ ...tasksOf(life)!, shut: true, now: null, done: { 'ember.box': 1 }, last: { task: { p: 'ember', key: 'box', d: { n: 12 }, at: 0, nights: 1 }, came: [], ok: true, to } });
  const asks = (to: number) => tasksOf(deed({ ...life, habits: as([...everybody, put('grown', 'field'), put('died', 'wood'), swaps]), pastimes: { ...all, [TASKS]: { ...all[TASKS]!, s: had(to) } } }, 'open'))!.now?.p;
  expect(asks(all.bazaar!.opened - 1)).toBe('bazaar');
  expect(asks(life.now)).toBe('hamlet');
});

test('what is so before a need counts it is no part of what it comes to, and neither is that time', () => {
  const need: Need = { say: '', of: 'time', least: 500, after: 120, so: [{ p: 'ember', key: 'lit', op: 'is', v: 'lit' }] };
  const life = evening(everybody);
  const { ember } = life.pastimes;
  const tally = newTally(0, [need]);
  // Out for as long as it is too early, then light at three looks and out at the fourth.
  for (const [now, lit] of [[60, false], [120, false], [180, true], [240, true], [300, true], [360, false]] as const)
    lookAt(tally, [need], { now, pastimes: { ember: { ...ember!, s: { ...ember!.s as object, lit } } } }, game.pastimes, (p) => game.look(life, p));
  expect(judgeNight([need], { counts: {} }, tally)).toEqual([{ n: 750, ok: true }]);
});

test('what is wanted every second time is not there when it is so each time, nor when it never is, and it may begin with either', () => {
  const life = evening(everybody);
  const needs: readonly Need[] = [true, false].map((lit) => ({ say: '', of: 'time', every: 2, least: 200, so: [{ p: 'ember', key: 'wax', op: 'atLeast', v: 500 }, { p: 'ember', key: 'lit', op: 'is', v: lit ? 'lit' : 'out' }] }));
  /** Four times it comes to be so, for five looks each with as many in between, and it is light on these of them. */
  const night = (...light: boolean[]) => {
    const tally = newTally(0, needs);
    const { ember } = life.pastimes;
    for (const lit of light) for (const wax of [100, 900]) for (let i = 0; i < 5; i++) lookAt(tally, needs, { pastimes: { ember: { ...ember!, s: { ...ember!.s as object, wax, lit } } } }, game.pastimes, (p) => game.look(life, p));
    return judgeNight(needs, { counts: {} }, tally).map((x) => x.ok);
  };
  expect(night(true, false, true, false)).toEqual([true, true]);
  expect(night(false, true, false, true)).toEqual([true, true]);
  expect(night(true, true, true, true)).toEqual([true, false]);
  expect(night(true, true, false, false)).toEqual([false, false]);
});

test('of so many habits at most each counts once, however often it does something there, and none that does it elsewhere', () => {
  const needs: readonly Need[] = [{ say: '', of: 'hands', p: 'ember', most: 2 }, { say: '', of: 'deed', name: 'ember.light', most: 9 }];
  const tally = newTally(0, needs);
  for (const [name, by] of [['ember.light', 1], ['ember.trim', 1], ['ember.light', 1], ['hamlet.put', 2], ['ember.feed', 3]] as const) countDeed(tally, needs, name, by);
  tally.looks = 1;
  expect(judgeNight(needs, { counts: {} }, tally)).toEqual([{ n: 2, ok: true }, { n: 2, ok: true }]);
  countDeed(tally, needs, 'ember.shield', 4);
  expect(judgeNight(needs, { counts: {} }, tally)[0]).toEqual({ n: 3, ok: false });
});

test('every night that can be asked for has a line for each way of missing it, and speaks of what there is', () => {
  for (const { tasks = {}, id } of pastimes) for (const [key, spec] of Object.entries(tasks)) for (const d of askedOf(key)) {
    const needs = spec.needs(d);
    expect(needs.length, `${id}.${key}`).toBeLessThanOrEqual(spec.amiss.length);
    for (const need of needs) {
      const of = 'name' in need ? [need.name.split('.') as [string, string]] : need.of === 'hands' ? [] : (need.of === 'time' ? need.so : [need.so]).map((c) => [c.p, c.key] as const);
      for (const [p, word] of of) expect(Object.keys(game.pastimes.get(p)![need.of === 'tale' ? 'tales' : need.of === 'deed' ? 'deeds' : 'senses'])).toContain(word);
    }
  }
});
