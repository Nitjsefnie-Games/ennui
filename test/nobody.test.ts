import { readFileSync } from 'node:fs';
import { afterEach, expect, test, vi } from 'vitest';
import { again, withDraft, type Night } from '../src/core/again.ts';
import { createGame } from '../src/core/game.ts';
import { withChances } from '../src/core/odds.ts';
import { read, write } from '../src/core/save.ts';
import type { Life } from '../src/core/types.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';
import { asks, chosen, findBetter, findHelp, isAsked, sayAsked, sayHelp, sayOneNight, sayWeak, weakSpots, type Weak } from '../src/ui/nobody.ts';
import { answerTo } from '../src/ui/habits.ts';
import { isMostlyIdle, nightAhead, nightsSoFar, tonight, tryCures, type Cure } from '../src/ui/odds.ts';
import { helps } from '../src/ui/purpose.ts';
import { Session } from '../src/ui/session.ts';
import { playsWell } from './player.ts';

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

/** What nobody sees to is said in the evening, also in the first. */

const game = createGame(pastimes, twists, rooms);
const first = playsWell(game, game.begin(4), 1200);

function page(life: Life = first): Session {
  vi.useFakeTimers({ now: 1e12, toFake: ['Date'] });
  const text = write({ wall: 1e12, life });
  vi.stubGlobal('localStorage', { getItem: () => text, setItem: () => {} });
  return new Session(game);
}
function whole<T>(all: Generator<unknown, T>): T {
  for (;;) {
    const { done, value } = all.next();
    if (done) return value as T;
  }
}
function spots(session: Session): Weak[] {
  let all: readonly Weak[] = [];
  whole(weakSpots(game, session, (x) => { all = x; }));
  return [...all];
}
const nameOf = ({ when }: Pick<Weak, 'when'>) => `${when.p}.${when.key}`;

test('on a first evening a few things are named that come up every night, that no habit waits for and that the player has met', () => {
  const session = page();
  const all = spots(session);
  expect(all.length).toBeGreaterThan(0);
  expect(all.length).toBeLessThanOrEqual(3);
  for (const x of all) {
    expect(session.life.habits.some((y) => y.on && y.when.p === x.when.p && y.when.key === x.when.key)).toBe(false);
    expect(session.life.firsts).toHaveProperty([`signal:${nameOf(x)}`]);
  }
  // Whatever goes wrong most stands first.
  const often = all.map((x) => x.n ?? 0);
  expect(often).toEqual([...often].sort((a, b) => b - a));
});

test('what is offered has been tried and does good, and once it is written the thing is gone from there', () => {
  const session = page();
  const [life, seconds, { habits }] = [tonight(game, session), nightAhead(session), session.life];
  const it = spots(session).find((x) => x.helps)!;
  const { draft, odds, purpose } = it.helps!;
  expect(draft.when).toEqual(it.when);
  expect(odds.better > 0 || helps(game, purpose!) > 0).toBe(true);
  expect(odds.better).not.toBe(-1);
  const now = { life, habits: withDraft(session.life, draft) };
  expect(nightsSoFar(seconds, { life, habits }, now)).toHaveLength(4);
  expect(isMostlyIdle(seconds, now, session.life.nextHabit)).toBe(false);
  session.life = { ...session.life, ennui: 100 };
  expect(session.send({ do: 'write', habit: draft })).toBe(true);
  expect(spots(session).map(nameOf)).not.toContain(nameOf(it));
});

test('what somebody has had a habit wait for until they had it wait for something else is not brought up', () => {
  const before = page();
  const it = spots(before)[0]!;
  before.life = { ...before.life, ennui: 100 };
  before.send({ do: 'write', habit: it.plain });
  // It has waited for that since before this evening.
  const session = page(before.life);
  const mine = session.life.habits.at(-1)!;
  session.send({ do: 'write', habit: { ...mine, when: session.life.habits[0]!.when } });
  expect(spots(session).map(nameOf)).not.toContain(nameOf(it));
});

test('that is so as well of one that was written and moved on the same evening, and in a save in which nobody had noted that', () => {
  const session = page();
  const [it, other] = [spots(session)[0]!, session.life.habits[0]!];
  session.life = { ...session.life, ennui: 100 };
  session.send({ do: 'write', habit: it.plain });
  const mine = session.life.habits.at(-1)!;
  // It has nothing to do with the thing any more, and nobody could take it for seen to.
  session.send({ do: 'write', habit: { ...mine, when: other.when, dos: other.dos } });
  expect(session.evening[mine.id]).toMatchObject({ waited: [nameOf(it)] });
  expect(spots(session).map(nameOf)).not.toContain(nameOf(it));
  const save = JSON.parse(session.text()) as { evening: Record<string, { waited?: unknown }> };
  delete save.evening[mine.id]!.waited;
  vi.stubGlobal('localStorage', { getItem: () => JSON.stringify(save), setItem: () => {} });
  expect(spots(new Session(game)).map(nameOf)).toContain(nameOf(it));
});

test('that nothing helps is said for one evening, and what something can be done about comes before it', () => {
  const weak = (n: number, found: Weak['helps']): Weak => ({ when: { p: 'ember', key: `x${n}` }, n, plain: { name: '', when: { p: 'ember', key: `x${n}` }, ifs: [], dos: [] }, ...(found !== undefined && { helps: found }) });
  const good = {} as NonNullable<Weak['helps']>;
  expect(chosen([weak(9, null), weak(8, null), weak(7, null), weak(6, good)]).map((x) => x.n)).toEqual([9, 8, 6]);
  const session = page();
  const vain = spots(session).filter((x) => x.helps === null).map(nameOf);
  expect(Object.keys(session.said).sort()).toEqual(vain.map((x) => `nobody ${x}`).sort());
  // It has been said on an evening before this one.
  const it = spots(page()).find((x) => x.of)!;
  const later = page();
  later.saying(`nobody ${nameOf(it)}`);
  let early: readonly Weak[] | undefined;
  whole(weakSpots(game, later, (x) => { early ??= x; }));
  expect(early!.map(nameOf)).not.toContain(nameOf(it));
});

test('where the deed that is meant for something does nothing for it whatever else can be done there is tried, and the morning finds the same', () => {
  const session = page(read(readFileSync(new URL('./saves/v15-pastime-2.json', import.meta.url), 'utf8'), game.pastimes).life);
  // The morning tries nothing before there has been an absence.
  vi.advanceTimersByTime(120_000);
  session.catchUp();
  const when = { p: 'hamlet', key: 'quarrel' };
  const plain = answerTo(game, session.life, when, true)!;
  expect(plain.dos[0]!.key).toBe('feast');
  const found = whole(findHelp(game, session, plain))!;
  expect(found.draft).toMatchObject({ when, dos: [{ key: 'put', args: { who: '@it' } }] });
  expect(found.purpose!.now).toBeLessThan(found.purpose!.was / 2);
  let other: Parameters<Cure['other']>[0];
  const cure: Cure = { draft: plain, tell: () => {}, other: (x) => { other = x; } };
  whole(tryCures(game, session, [cure]));
  // It makes no difference, so it is no cure.
  expect(cure.harms).toBe(true);
  whole(findBetter(game, session, [cure]));
  expect(other).toEqual(found);
});

test('it says how often something goes wrong and that something helps, and what that is only to whoever asks', () => {
  const session = page();
  const { life } = session;
  const of = { p: 'ember', key: 'door' };
  const plain = { name: 'Cup a hand round it', when: of, ifs: [], dos: [{ p: 'ember', key: 'shield', args: {} }] };
  const weak: Weak = { when: of, of: { of, shows: ['blown'] }, n: 184, plain };
  expect(sayWeak(game, life, weak)).toBe('“A slow draught is at the door.” Times that a draught put it out: 184 a night.');
  const purpose = { of, shows: ['blown'], was: 184, now: 0, differs: true, steady: true, never: false };
  const [cure, nights] = [{ draft: plain, odds: { better: 0, by: 0, changes: [] }, purpose }, { draft: plain, odds: { better: 1, by: 40, changes: [] } }] as const;
  expect(sayHelp(game, life, { ...weak, helps: cure })).toBe('Something can be done about it: none, and not 184.');
  expect(sayAsked(game, life, weak, cure)).toBe('None, and not 184, with a suggestion, “Cup a hand round it”.');
  expect(sayHelp(game, life, { ...weak, helps: nights })).toBe('Something can be done about it: most nights better by about 4.');
  expect(sayAsked(game, life, weak, nights)).toBe('That stays much as it is, but most nights go better by about 4 with a suggestion, “Cup a hand round it”.');
  const [mine] = life.habits;
  expect(sayHelp(game, life, { ...weak, helps: cure, whose: { h: mine!, without: 20 } })).toMatch(/^“.+” does most towards it: 20 a night without that\. Something can be done/);
  expect(isAsked(game, session, of)).toBe(false);
  asks(game, session, of);
  // A fast draught and a slow one are counted by the same, and are one thing. Another life has other answers.
  expect([isAsked(game, session, of), isAsked(game, session, { p: 'ember', key: 'draught' }), isAsked(game, session, { p: 'ember', key: 'low' })]).toEqual([true, true, false]);
  session.life = { ...session.life, no: 2 };
  expect(isAsked(game, session, of)).toBe(false);
  expect(sayHelp(game, life, { ...weak, helps: null })).toMatch(/^Nothing that the page tried did any good/);
});

test('before the first night one like it can be gone through without a habit and with it, and it is not called the last one', () => {
  const session = page();
  const { life } = session;
  const { draft } = spots(session).find((x) => x.helps)!.helps!;
  const habits = withDraft(life, draft);
  const it = habits.find((x) => x.id === life.nextHabit)!;
  const left = withChances(tonight(game, session), 1);
  const [without, has] = [habits.filter((x) => x !== it), habits].map((all) => whole(again(game, left, all, left.now + nightAhead(session)))) as [Night, Night];
  const said = sayOneNight(game, life, without, has, it, habits);
  expect(said).toMatch(/^This one (goes better|goes worse|comes to the same) with it\./);
  expect(said).toContain('Both go the same way for ');
  expect(said).not.toMatch(/last night/i);
  expect(sayOneNight(game, life, without, without, it, habits)).toBe('Both go the same way, to the second. Nothing calls it.');
});
