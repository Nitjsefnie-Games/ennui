import { readdirSync, readFileSync } from 'node:fs';
import { afterEach, expect, test, vi } from 'vitest';
import { again, type Night } from '../src/core/again.ts';
import { livedWith } from '../src/core/habits.ts';
import { changed, undo } from '../src/core/evening.ts';
import { createGame, fray, fresh } from '../src/core/game.ts';
import type { Habit, Life, Pastime } from '../src/core/types.ts';
import { folk, price, season, type Hamlet } from '../src/pastimes/hamlet/rules.ts';
import { sayEvenings, was } from '../src/pastimes/hamlet/view.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';
import { proofOf, sayLoan, sayProven } from '../src/ui/blame.ts';
import { isSeenTo, sayDone } from '../src/ui/done.ts';
import { sayKeeps } from '../src/ui/foremost.ts';
import { sayWorn } from '../src/ui/habits.ts';
import { hears, isHeard, sees } from '../src/ui/heard.ts';
import { heapsOf, sayCount } from '../src/ui/heaps.ts';
import { Session } from '../src/ui/session.ts';
import type { Book } from '../src/ui/worth.ts';

/** What the page says of a habit and of a night, held against what is so. */

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

const game = createGame(pastimes, twists, rooms);
const SAVES = readdirSync(new URL('./saves/', import.meta.url)).filter((x) => x.endsWith('.json'));
function page(name: string): Session {
  const text = readFileSync(new URL(`./saves/${name}`, import.meta.url), 'utf8');
  const stored = new Map([['ennui', text]]);
  vi.useFakeTimers({ now: (JSON.parse(text) as { wall?: number }).wall ?? 0, toFake: ['Date'] });
  vi.stubGlobal('localStorage', { getItem: (k: string) => stored.get(k) ?? null, setItem: (k: string, v: string) => stored.set(k, v) });
  return new Session(game);
}
const cards = ({ when, ifs, dos }: Pick<Habit, 'when' | 'ifs' | 'dos'>) => JSON.stringify([when, ifs, dos]);

test('that something has been done about a habit since the night is said of those of which it is so, with what it was', () => {
  let named = 0;
  for (const name of SAVES) {
    const session = page(name);
    const { life, evening, left } = session;
    const night = session.night();
    for (const x of life.habits) {
      const [say, was] = [sayDone(game, session, x), evening[x.id]?.was];
      // Nothing is said of one without which the habits would be what they were.
      const isOther = livedWith(undo(life.habits, evening, x.id)) !== livedWith(life.habits) && changed(life.habits, evening).some((y) => y.id === x.id);
      // An evening that nobody took note of is known by when each was written.
      const then = left?.habits.find((y) => y.id === x.id);
      const isSince = !(x.id in evening) && !!night && x.made >= night.to && !(then?.on && cards(then) === cards(x));
      if (x.on) expect(say !== '', `${name} ${x.id}`).toBe(isOther || isSince);
      if (!x.on || !was?.on || cards(was) === cards(x)) continue;
      named += 1;
      expect(say, name).toMatch(/^has (been rewritten since: |another turn).*“/);
    }
  }
  expect(named).toBeGreaterThan(0);
});

test('a habit that is changed and changed back is as it was, one that is rewritten is said to be with both cards, and one that gives way with who has its place', () => {
  const session = page('v6-last-night.json');
  vi.advanceTimersByTime(8 * 3_600_000);
  session.catchUp();
  const night = session.night()!;
  const x = session.life.habits.find((y) => y.on && !y.nature && y.dos.length === 1 && y.dos[0]!.key === 'put')!;
  const { id, name, when, ifs, dos } = x;
  const write = (to: string) => expect(session.send({ do: 'write', habit: { id, name, when, ifs, dos: [{ ...dos[0]!, args: { ...dos[0]!.args, to } }] } })).toBe(true);
  expect([sayDone(game, session, x), isSeenTo(session, night, x)]).toEqual(['', false]);
  const to = dos[0]!.args.to!;
  const other = to === 'field' ? 'wood' : 'field';
  write(other);
  expect(sayDone(game, session, x)).toMatch(/^has been rewritten since: “put .*(Wood|Field)”, and not “put /);
  expect(isSeenTo(session, night, x)).toBe(true);
  write(to);
  expect([sayDone(game, session, x), isSeenTo(session, night, x)]).toEqual(['', false]);
  session.send({ do: 'rest', id, on: false });
  expect([sayDone(game, session, x), isSeenTo(session, night, x)]).toEqual(['is at rest by now', true]);
  session.send({ do: 'forget', id });
  expect(sayDone(game, session, x)).toBe('has been forgotten since');
});

test('a save that was brought in says as much of what has been done since its last night as one that was opened', () => {
  let n = 0;
  for (const name of SAVES) {
    const [opened, brought] = [page(name), page(name)];
    const night = opened.night();
    if (!night || !opened.left) continue;
    brought.bring(readFileSync(new URL(`./saves/${name}`, import.meta.url), 'utf8'));
    expect(brought.evening).toEqual({});
    for (const x of opened.life.habits) {
      // Rewritten since: the cards of that night are others.
      const then = opened.left.habits.find((y) => y.id === x.id);
      if (!x.on || !then?.on || cards(then) === cards(x) || x.made < night.to) continue;
      n += 1;
      for (const session of [opened, brought]) expect([isSeenTo(session, night, x), sayDone(game, session, x)], `${name} ${x.id}`).toEqual([true, expect.stringMatching(/^has been rewritten since: /)]);
    }
  }
  expect(n).toBeGreaterThan(0);
});

test('whoever is there against something that has gone wrong all the same, or for it, is not said to see to it', () => {
  const say = (kind: string, more = {}) => sayKeeps(game, { kinds: [kind], ...more });
  const { ember, hamlet } = Object.fromEntries(pastimes.map((p) => [p.id, p]));
  expect([ember!.tales.blown!.bad, !!hamlet!.tales.born!.bad]).toEqual([true, false]);
  expect([say('ember.blown'), say('ember.blown', { proven: true })]).toEqual(['is there against that, and it was not enough that night', 'keeps that down on most nights, and it was not enough that night']);
  expect([say('hamlet.born'), say('hamlet.born', { proven: true })]).toEqual(['is there for that, and it was not enough that night', 'sees to that on most nights, and it was not enough that night']);
  expect(say('hamlet.born', { less: true })).toBe('did that less often');
});

test('the places of the list add up to the habits that somebody has, with those at rest beside them', () => {
  for (const name of SAVES) {
    const { life } = page(name);
    const places = [...new Set(life.habits.map((x) => x.dos[0]?.p ?? x.when.p))].map((p) => life.habits.filter((x) => (x.dos[0]?.p ?? x.when.p) === p));
    const sum = (all: readonly string[], of: RegExp) => all.reduce((s, x) => s + Number(of.exec(x)?.[1] ?? 0), 0);
    for (const some of [places, places.flatMap((all) => { const { heaps, alone } = heapsOf(game, life, all); return [...heaps.map((x) => x.all), alone]; })]) {
      const said = some.map(sayCount);
      expect([sum(said, /(\d+) habits?/), sum(said, /(\d+) at rest/)], name).toEqual([life.habits.filter((x) => x.on).length, life.habits.filter((x) => !x.on).length]);
    }
  }
});

test('a card that answers otherwise than when it was written is named, with how often it does now and did then', () => {
  let n = 0;
  for (const name of SAVES) {
    const { life } = page(name);
    for (const x of life.habits) {
      const [say, worn] = [sayWorn(game, life, x), x.wear.some((_, i) => fray(x, i) > 0)];
      expect(say !== '', `${name} ${x.id}`).toBe(worn);
      if (!worn) continue;
      n += 1;
      const [, now, then] = /(?:is so|does some good) (.*) these days, and (?:was|did) (.*)$/.exec(say)!;
      expect(now, say).not.toBe(then);
    }
  }
  expect(n).toBeGreaterThan(10);
});

test('a complaint that has been read is known to have been until the habit is written anew', () => {
  const session = page('v6-last-night.json');
  const [x, y] = session.life.habits as [Habit, Habit];
  const tale = { p: 'cipher', kind: 'stale' };
  expect(isHeard(session, x, tale)).toBe(false);
  hears(session, x, tale);
  expect([isHeard(session, x, tale), isHeard(session, y, tale), isHeard(session, x, { ...tale, kind: 'other' }), isHeard(session, { ...x, made: x.made + 1 }, tale)]).toEqual([true, false, false, false]);
  // It is read once it has been in sight for long enough, on however many openings.
  for (const is of [false, true]) { sees(session, y, tale, 4000, 8000); expect(isHeard(session, y, tale)).toBe(is); }
  // What is known of one that is gone is forgotten with the next.
  session.said = { ...session.said, 'heard 9.1.1 cipher.stale': 1 };
  hears(session, y, tale);
  expect([isHeard(session, x, tale), 'heard 9.1.1 cipher.stale' in session.said]).toEqual([true, false]);
});

test('that telling is cheaper in winter is said of whoever it is so of, by name, and not of whoever has a word', () => {
  const s = structuredClone(page('v24-pastime-2.json').life.pastimes.hamlet!.s as Hamlet);
  expect(folk(s)).toBeGreaterThan(0);
  const [a, b] = s.dead;
  Object.assign(a!, { days: 40 });
  Object.assign(b!, { days: 40 });
  s.word = { who: a!.id, given: true, till: s.day + 99 };
  const on = (day: number) => { s.day = day; return [price(s, a!), price(s, b!), sayEvenings(s, a), sayEvenings(s, b)] as const; };
  const year = Array.from({ length: 24 }, (_, i) => 240 + i);
  const [summer, winter] = [on(year.find((d) => season(d) !== 3)!), on(year.find((d) => season(d) === 3)!)];
  expect([summer.slice(0, 2), winter.slice(0, 2)]).toEqual([[40, 40], [40, 20]]);
  // Beside the one who has it that is said with the price, and nothing is said to be cheaper.
  for (const x of [summer[2], winter[2]]) expect(x).not.toMatch(/half/);
  expect(was(s, a!)).toMatch(/also in winter/);
  for (const x of [summer[3], winter[3]]) expect(x).toContain(`telling of ${b!.name} takes half.`);
});

/** Matches blow out for as long as nobody holds a hand before them. */
const lamp: Pastime<{ held: number }> = {
  id: 'lamp', no: 1, name: 'Lamp', v: 1, begin: () => ({ held: 0 }),
  beat(s, ctx) { if (s.held < ctx.now) ctx.tell('out', 5); ctx.signal('wind'); return 20; },
  signals: { wind: { say: 'it blows' } },
  senses: {},
  deeds: { shield: { say: 'hold a hand before it', can: () => true, act: (s, _, ctx) => { s.held = ctx.now + 60; return true; } }, sing: { say: 'sing', can: () => true, act: () => true } },
  tales: { out: { bad: true, many: 'times that it went out', say: [() => 'It is out.'] } },
};

test('what had been lent for a night, or left out for it, is named where the night went wrong for that', () => {
  const dark = createGame([lamp] as unknown as Pastime[]);
  const life = structuredClone(dark.step(dark.begin(3), { do: 'pass', to: 40 }));
  const has = (key: string, id: number, on: boolean) => ({ ...fresh({ name: key, when: { p: 'lamp', key: 'wind' }, ifs: [], dos: [{ p: 'lamp', key, args: {} }] }, id, 0), on });
  /** Evening on which the first was left out, or something was lent that does nothing about it. */
  const night = (rest: number[], lent: number[]) => {
    const habits = [has('shield', 1, !rest.includes(1)), has('sing', 2, !rest.includes(2)), ...lent.map((id) => has('sing', id, true))];
    const left = { ...life, habits, pastimes: { ...life.pastimes, tasks: { s: { out: { lent, rest }, slate: { drafts: lent.map(() => ({})), struck: rest } } } } } as unknown as Life;
    const to = left.now + 3600;
    const whole = <T,>(all: Generator<unknown, T>): T => { for (;;) { const x = all.next(); if (x.done) return x.value; } };
    const book = { was: whole<Night>(again(dark, left, left.habits, to)) } as Book;
    const session = { left, tried: undefined, night: () => ({ ...left.story, from: left.now, to }) } as unknown as Session;
    return { left, proof: whole(proofOf(dark, session, book, { p: 'lamp', kinds: ['lamp.out'] }, [])) };
  };
  const { left, proof } = night([1], []);
  expect(proof).toMatchObject({ lent: true });
  expect(proof.without).toBeLessThan(proof.was);
  expect(sayProven(sayLoan(dark, left), proof)).toMatch(/^That comes of leaving out “shield” for the night that was asked for: .* without that, and not \d+\.$/);
  // Nor is it named where it makes no difference.
  expect(night([2], [9]).proof.lent).toBeUndefined();
});
