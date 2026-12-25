import { readFileSync } from 'node:fs';
import { afterEach, expect, test, vi } from 'vitest';
import { sayTale } from '../src/core/chronicle.ts';
import { createGame, fresh } from '../src/core/game.ts';
import { titleOf } from '../src/core/habits.ts';
import type { Habit, HabitDraft, IfCard } from '../src/core/types.ts';
import { titles } from '../src/core/vary.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { askedIn, before, happenedIn } from '../src/twists/telling.ts';
import { twists } from '../src/twists/index.ts';
import { foremost, inFront, sayDoer, sayVainly } from '../src/ui/foremost.ts';
import { Session } from '../src/ui/session.ts';
import { keyOf } from '../src/ui/verdict.ts';

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

const game = createGame(pastimes, twists, rooms);
/** Somebody with two dozen habits, the morning after. */
const old = readFileSync(new URL('./saves/v6-last-night.json', import.meta.url), 'utf8');
function page(): Session {
  const stored = new Map([['ennui', old]]);
  vi.useFakeTimers({ now: (JSON.parse(old) as { wall: number }).wall, toFake: ['Date'] });
  vi.stubGlobal('localStorage', { getItem: (k: string) => stored.get(k) ?? null, setItem: (k: string, v: string) => stored.set(k, v) });
  const session = new Session(game);
  look(session);
  return session;
}
/** Somebody is there for a moment: from then on it is written down who did what. */
function look(session: Session) {
  session.stir();
  vi.advanceTimersByTime(5000);
  session.catchUp();
}
function sleep(session: Session) {
  vi.advanceTimersByTime(8 * 3_600_000);
  session.catchUp();
}
const draftOf = ({ id, name, when, ifs, dos }: Habit): HabitDraft => ({ id, name, when, ifs, dos });
/** A night, and then an evening in which one that has much to do is rewritten so that there is never anybody for it. */
function vainly(said?: number): { session: Session; id: number } {
  const session = page();
  sleep(session);
  const x = session.life.habits.find((y) => y.on && y.when.p === 'hamlet' && y.when.key === 'grown')!;
  if (said !== undefined) session.foresee = () => ({ by: said, to: session.life.now, on: 'most' });
  session.send({ do: 'write', habit: { ...draftOf(x), ifs: [], dos: [{ p: 'hamlet', key: 'put', args: { who: 'p99999', to: 'wood' } }] } });
  sleep(session);
  return { session, id: x.id };
}

/** What the evening had said of a habit by itself, as it was written then. */
const number = (x: Pick<Habit, 'id' | 'when' | 'ifs' | 'dos'>, by: number): readonly [string, unknown] => [keyOf(x), { odds: { better: Math.sign(by), by, changes: [] }, gains: [], minded: [], idle: by === 0 }];
const judged = (session: Session, ...worth: (readonly [string, unknown])[]) => { session.judged = { at: session.left!.now, tried: '', words: [], worth }; };

test('one thing that is worth reading for itself stands in front, and what is so for the first time goes before what can happen on any night', () => {
  const tale = (kind: string, w: number) => ({ at: 0, p: 'ember', kind, d: {}, w, h: 0, card: 0 });
  const [letter, almanac, joke, other] = [tale('letter', 14), tale('almanac', 16), tale('joke', 20), tale('other', 9)];
  expect(inFront([letter, almanac], [joke, other], true)).toEqual({ news: [almanac], sentences: [] });
  expect(inFront([], [joke, other], true)).toEqual({ news: [], sentences: [joke] });
  // Where nobody has waited for the player there is room for both.
  expect(inFront([letter], [joke, other], false)).toEqual({ news: [letter], sentences: [joke] });
});

test('a morning begins with what somebody changed, had been told was good for something, and did nothing all night, and that is taken back', () => {
  const { session, id } = vainly();
  judged(session, number(session.left!.habits.find((y) => y.id === id)!, 60));
  const [first] = foremost(game, session).worst;
  expect(first).toMatchObject({ p: 'hamlet', promised: 60, card: 1 });
  expect(first!.h!.id).toBe(id);
  expect(first!.vain).toBeGreaterThan(8);
  expect(sayVainly('“X”', first!)).toBe(`“X” was called ${first!.vain} times and did nothing. You had been told that it would make most nights better by about 6. That is taken back.`);
});

test('where the good of a change was that a habit does no more harm, that it did nothing is no failure and nothing is taken back', () => {
  const vain = (session: Session, id: number) => foremost(game, session).worst.filter((x) => x.h?.id === id && x.vain !== undefined);
  const { session, id } = vainly(60);
  const old_ = { id, ...session.tried![id]!.was! };
  judged(session, number(old_, -70), number(session.left!.habits.find((y) => y.id === id)!, 0));
  expect(vain(session, id)).toEqual([]);
  // The same where only the change had a number, and that was held against the habit as it was.
  const other = vainly(60);
  expect(vain(other.session, other.id)).toEqual([]);
});

test('a change of which nobody had said anything comes after what went wrong, and first only where nothing did', () => {
  const { session, id } = vainly();
  const { worst } = foremost(game, session);
  const at = worst.findIndex((x) => x.h!.id === id && x.vain !== undefined);
  expect(worst[at]).not.toHaveProperty('promised');
  expect(worst.length).toBeGreaterThan(1);
  // Where something went wrong for its doing nothing it has the place of that.
  if (worst[at]!.kinds.length === 0) expect(at).toBe(worst.length - 1);
  const quiet = vainly();
  const [was, night] = [before(quiet.session.life, quiet.session.night()!)!, quiet.session.night()!];
  Object.assign(night, { counts: { ...was.counts } });
  expect(foremost(game, quiet.session).worst[0]).toMatchObject({ h: { id: quiet.id }, kinds: [] });
});

test('one grave thing weighs more than what goes wrong all night', () => {
  const session = page();
  sleep(session);
  look(session);
  sleep(session);
  const [night, last] = [session.night()!, before(session.life, session.night()!)!];
  const [draught, loss] = ['ember.blown', 'hamlet.lost-many'];
  const { habits } = session.life;
  const tale = (p: string, kind: string, w: number) => ({ at: night.from + 60, p, kind, d: { who: 'Quill', what: 'letters' }, w, h: habits[0]!.id, card: 0 });
  const [blown, lost] = [tale('ember', 'blown', 10), tale('hamlet', 'lost-many', 12)];
  Object.assign(last, { counts: { [draught]: 12 } });
  Object.assign(night, { counts: { [draught]: 30, [loss]: 1 }, best: [blown, lost] });
  expect(foremost(game, session).worst.flatMap((x) => x.kinds).slice(0, 2)).toEqual([loss, draught]);
});

test('whom a habit loses every night is told of every morning, with the habit that did it', () => {
  const session = page();
  sleep(session);
  look(session);
  sleep(session);
  const [night, last] = [session.night()!, before(session.life, session.night()!)!];
  const { habits } = session.life;
  const taken = (h: number) => ({ at: night.from + 60, p: 'hamlet', kind: 'taken', d: { who: 'Una' }, w: 9, h, card: 0 });
  Object.assign(last, { counts: { 'hamlet.taken': 4 } });
  Object.assign(night, { counts: { 'hamlet.taken': 4 }, best: [taken(habits[0]!.id)] });
  const { worst, lost } = foremost(game, session);
  expect(worst.flatMap((x) => x.kinds)).not.toContain('hamlet.taken');
  expect(lost.find((x) => x.kinds.includes('hamlet.taken'))).toMatchObject({ h: { id: habits[0]!.id }, line: { n: 4, was: 4 } });
  // Where nobody has had a hand in it no habit is named for it.
  Object.assign(night, { best: [taken(0)] });
  expect(foremost(game, session).lost.flatMap((x) => x.kinds)).not.toContain('hamlet.taken');
});

test('what went most wrong and what went best is what was not so the night before, each with a habit to go to, and nothing is said twice', () => {
  const session = page();
  sleep(session);
  sleep(session);
  const { worst, best, sentences } = foremost(game, session);
  expect(worst.length).toBeGreaterThan(0);
  for (const x of [...worst, ...best]) {
    expect(session.life.habits).toContainEqual(expect.objectContaining({ id: x.h!.id }));
    expect(x.say).not.toBe('');
  }
  const told = [worst[0], best[0]].flatMap((x) => x?.kinds ?? []);
  expect(told).toHaveLength(new Set(told).size);
  for (const t of sentences) {
    expect(told).not.toContain(`${t.p}.${t.kind}`);
    expect(sayTale(t, game.pastimes)).not.toBe('');
  }
  expect(new Set(sentences.map((t) => t.p)).size).toBe(sentences.length);
  // What the morning has begun with already is no sentence for a friend any more.
  for (const t of sentences) expect(foremost(game, session, [t]).sentences.some((x) => x.p === t.p && x.kind === t.kind)).toBe(false);
});

test('a habit is said to have done something less often only where it has, and only once somebody has changed it', () => {
  const session = page();
  let claims = 0;
  const isBad = (name: string) => { const [p, kind] = name.split(/\.(.*)/s) as [string, string]; return game.pastimes.get(p)!.tales[kind]!.bad === true; };
  const said = () => [...foremost(game, session).worst, ...foremost(game, session).best].filter((y) => y.less);
  for (let i = 0; i < 6; i++) {
    // Whatever went wrong for a habit does so less often once that one waits for a dark evening.
    const dark: IfCard = { p: 'ember', key: 'lit', op: 'is', v: 'out' };
    const wrong = i < 3 || !session.night() ? [] : happenedIn(game.pastimes, session.life, session.night()!).flat().flatMap(({ t }) => (isBad(`${t.p}.${t.kind}`) ? [t.h] : []));
    for (const x of session.life.habits) if (x.on && wrong.includes(x.id) && x.ifs.length < 2) session.send({ do: 'write', habit: { ...draftOf(x), ifs: [...x.ifs, dark] } });
    sleep(session);
    look(session);
    const [{ life }, night] = [session, session.night()!];
    const last = before(life, night)!;
    if (!askedIn(life, last)) continue;
    const by = (story: typeof night, name: string, id: number) => happenedIn(game.pastimes, life, story).flat().find(({ t }) => `${t.p}.${t.kind}` === name && t.h === id)?.n ?? 0;
    if (wrong.length === 0) expect(said().filter((x) => isBad(x.kinds[0]!))).toEqual([]);
    for (const x of said()) {
      claims++;
      expect(by(night, x.kinds[0]!, x.h!.id)).toBeLessThan(by(last, x.kinds[0]!, x.h!.id));
    }
  }
  expect(claims).toBeGreaterThan(0);
});

test('whose doing it was says how many of the evening are for the same', () => {
  const x = page().life.habits[0]!;
  const line = { t: { at: 0, p: 'ember', kind: 'evening', d: {}, w: 5, h: x.id, card: 0 }, n: 2 };
  expect(sayDoer('“X”', { line, with: [x, x], did: 'wrote' })).toBe('“X” did that with 2 more, and you wrote them last evening.');
  // It sees to something only where that has been tried.
  expect(sayDoer('“X”', { with: [], did: 'changed', proven: true })).toBe('“X” sees to that, which you changed last evening.');
  expect(sayDoer('“X”', { with: [] })).toBe('“X” is there for that.');
});

test('a habit that was never given a name goes by its cards, also where one of them has been changed since', () => {
  const { life } = page();
  const put = (who: string, name: string): HabitDraft => ({ name, when: { p: 'hamlet', key: 'grown' }, ifs: [], dos: [{ p: 'hamlet', key: 'put', args: { who, to: 'hill' } }] });
  const old_ = titleOf(game.pastimes, put('@is-thrifty', 'Someone is ready to work'), life);
  const now = titleOf(game.pastimes, put('@is-looks', 'Someone is ready to work'), life);
  expect(old_).not.toBe(now);
  const named = (name: string) => [...titles(game.pastimes, { ...life, habits: [fresh(put('@is-looks', name), 1, 0)] }).values()];
  expect(named(old_)).toEqual([now]);
  expect(named('Up there')).toEqual(['Up there']);
});
