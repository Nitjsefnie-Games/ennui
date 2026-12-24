import { readFileSync } from 'node:fs';
import { afterEach, expect, test, vi } from 'vitest';
import { again, judge, type Night } from '../src/core/again.ts';
import { createGame, fresh } from '../src/core/game.ts';
import { witnessed } from '../src/core/harm.ts';
import { read } from '../src/core/save.ts';
import type { Habit, Life, Touched, Twist } from '../src/core/types.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';
import { nightsOf } from '../src/ui/again.ts';
import { hasMany, heldAgainst, keptApart, MANY, sayWithKept } from '../src/ui/kept.ts';
import { byOccasion, handsIn, isKnown, latestOf, sayFolded, sayHand, sayLatest, sayDoor, sayYielded, theFew, theHands, undoesHands, wants } from '../src/ui/many.ts';
import { Session } from '../src/ui/session.ts';
import type { Verdict } from '../src/ui/verdict.ts';
import { Reasons } from '../src/ui/why.ts';
import { bookOf, goThrough } from '../src/ui/worth.ts';

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

const game = createGame(pastimes, twists, rooms);
const NIGHT = 8 * 3600;
/** Somebody with two dozen habits, the morning after, from before a night could be kept. */
const old = readFileSync(new URL('./saves/v6-last-night.json', import.meta.url), 'utf8');

/** A page that is opened with this save at once, and can be opened again. */
function page(text = old) {
  const stored = new Map([['ennui', text]]);
  vi.useFakeTimers({ now: (JSON.parse(text) as { wall: number }).wall, toFake: ['Date'] });
  vi.stubGlobal('localStorage', { getItem: (k: string) => stored.get(k) ?? null, setItem: (k: string, v: string) => stored.set(k, v) });
  return () => new Session(game);
}
function sleep(session: Session) {
  vi.advanceTimersByTime(NIGHT * 1000);
  session.catchUp();
}
function whole<T>(all: Generator<unknown, T>): T {
  for (;;) {
    const { done, value } = all.next();
    if (done) return value as T;
  }
}
const live = (life: Life, habits: readonly Habit[], to = life.now + NIGHT): Night => whole(again(game, life, habits, to));
const told = ({ fared, wrongs, calls, counts }: Night) => ({ fared, wrongs, calls, counts });

test('a save from before a night could be kept opens, and none is', () => {
  expect(read(old, game.pastimes).kept).toBeUndefined();
  const session = page()();
  expect(session.kept).toBeUndefined();
  expect(session.night()).toBeDefined();
});

test('a kept night is the same night after another one, a closed page and an exported save', () => {
  const open = page();
  const session = open();
  const before = session.text().length;
  session.keepNight();
  // For as long as it is the last one it is written down once.
  expect(session.text().length).toBeLessThan(before * 1.01);
  const same = open();
  expect(same.kept!.life).toBe(same.left);
  const was = told(live(session.left!, session.left!.habits));
  sleep(session);
  expect(keptApart(session)).toBeDefined();
  const { kept, ...without } = JSON.parse(session.text()) as Record<string, unknown>;
  expect(kept).toBeDefined();
  expect(session.text().length).toBeLessThan(JSON.stringify(without).length * 1.5);
  session.keep();
  const later = open();
  later.bring(session.text());
  const { life, to } = keptApart(later)!;
  expect(told(live(life, life.habits, to))).toEqual(was);
});

test('keeping another night takes the place of the first, until it is let go again', () => {
  const session = page()();
  session.keepNight();
  const first = session.kept;
  sleep(session);
  session.keepNight();
  expect(session.kept!.life).toBe(session.left);
  session.letGo();
  expect(session.kept).toBe(first);
  session.letGo();
  expect(session.kept).toBeUndefined();
});

test('a kept night ends with its life, and is back when the end is taken back', () => {
  const session = page()();
  session.keepNight();
  sleep(session);
  const { kept } = session;
  session.life = { ...session.life, deal: ['ember', 'hamlet'] };
  session.theirs.waits('hamlet', ['way-1'], session.life.now);
  session.end([]);
  expect(session.life.no).toBe(2);
  expect(session.kept).toBeUndefined();
  expect(read(session.text(), game.pastimes).ended!.kept!.to).toBe(kept!.to);
  expect(session.theirs.sent).toEqual([]);
  session.takeBack();
  // Whatever was out is out still.
  expect(session.theirs.sent.map((x) => x.kinds)).toEqual([['way-1']]);
  expect(session.kept).toBe(kept);
});

test('nobody with fewer than eight habits has any of this', () => {
  const session = page()();
  session.keepNight();
  sleep(session);
  expect(hasMany(session)).toBe(true);
  session.life = { ...session.life, habits: session.life.habits.slice(0, MANY - 1) };
  expect(hasMany(session)).toBe(false);
  expect(keptApart(session)).toBeUndefined();
});

test('what a habit has been through since is not known in a night that was before it', () => {
  const session = page()();
  const { left, life } = session;
  // The same cards, with a night more behind them.
  expect(life.habits.some((h, i) => h.heard > left!.habits[i]!.heard)).toBe(true);
  expect(told(live(left!, life.habits))).toEqual(told(live(left!, left!.habits)));
  // One that is written later is taken for one that is written then.
  const [h, ...rest] = life.habits as [Habit, ...Habit[]];
  const changed = (made: number) => told(live(left!, [fresh({ ...h, ifs: [{ p: 'ember', key: 'wax', op: 'atLeast', v: 300 }] }, h.id, made), ...rest]));
  expect(changed(life.now)).toEqual(changed(left!.now));
});

test('the kept night has one sentence, that it is beaten or not any more', () => {
  const { left } = page()();
  const was = live(left!, []);
  const night = (...well: number[]): Night => ({ ...was, fared: { ember: well }, parts: { ember: { light: well } }, wrongs: [] });
  const say = (first: number, had: number, has: number) => sayWithKept(game, [night(first), night(had), night(has)], 'ember');
  expect(say(500, 500, 550)).toBe('That beats the night you kept by 5 (more light).');
  expect(say(500, 550, 500)).toBe('The night you kept is not beaten any more.');
  // Whether a change is worth making is said by most nights, and this one does not speak against them.
  expect(say(500, 480, 450)).toBe('');
  expect(say(500, 400, 450)).toBe('');
  // Whoever has another place in mind is told which one it is.
  expect(sayWithKept(game, [night(500), night(500), night(550)], 'hamlet')).toBe('That beats the night you kept by 5 (more light in the Ember).');
  expect(sayWithKept(game, [night(400, 600), night(400, 600), night(700, 400)], 'ember')).toBe('That beats the night you kept by 5, but with a worse morning (more light).');
  expect(sayWithKept(game, [night(1), night(1), night(1)], 'tide', 'tide')).toBe('In the night you kept, the Tide had not opened.');
});

test('a kept night is held against itself while nothing has been changed, and against the habits before a change after that', () => {
  const session = page()();
  session.keepNight();
  sleep(session);
  const { kept, life } = session;
  const [h, ...rest] = life.habits as [Habit, ...Habit[]];
  expect(heldAgainst(kept!, life.habits)).toBe(kept!.life.habits);
  // A card that is opened and not touched has changed nothing.
  expect(heldAgainst(kept!, [{ ...h, made: life.now }, ...rest], life.habits)).toBe(kept!.life.habits);
  expect(heldAgainst(kept!, rest, life.habits)).toBe(life.habits);
});

test('a habit that comes into being on the way is not taken for one that was written since', () => {
  const { left } = page()();
  const born: Twist = {
    id: 'born', no: -9, name: 'Born', v: 1, rule: '', signals: {}, senses: {}, deeds: {}, tales: {}, begin: () => ({}),
    beat: (_, ctx) => {
      const [h] = ctx.mind!.life.habits;
      if (ctx.mind!.life.habits.every((x) => x.name !== 'born')) ctx.mind!.write({ ...structuredClone(h!), name: 'born' });
      return 60;
    },
  };
  const other = createGame(pastimes, [born]);
  const life: Life = { ...left!, twists: ['born'], pastimes: { ...left!.pastimes, born: { v: 1, opened: 0, folded: false, next: left!.now + 60, s: {} } } };
  delete life.pastimes.own;
  const since = fresh({ ...life.habits[0]!, name: 'since' }, life.nextHabit, life.now + 5);
  const night = whole(again(other, life, [...life.habits, since], life.now + 3600));
  const ids = night.habits.map((h) => h.id);
  expect(night.habits.some((h) => h.name === 'born')).toBe(true);
  expect(new Set(ids).size).toBe(ids.length);
});

test('the others stand together with those that wait for the same thing, in the order in which they are asked', () => {
  const all = page()().life.habits;
  const { alone, groups } = byOccasion(all);
  expect([...alone, ...groups.flat()].map((h) => h.id).sort()).toEqual(all.map((h) => h.id).sort());
  for (const lot of groups) {
    expect(lot.length).toBeGreaterThan(1);
    expect(new Set(lot.map((h) => `${h.when.p}.${h.when.key}`)).size).toBe(1);
    expect(lot.map((h) => all.indexOf(h))).toEqual(lot.map((h) => all.indexOf(h)).sort((a, b) => a - b));
  }
  expect(groups.some((lot) => lot.length > 10)).toBe(true);
});

test('a night is lived once with the same habits, however often it is asked for', () => {
  const { left } = page()();
  const ask = () => whole(nightsOf(game, left!, left!.now + 600, [left!.habits, []])) as [Night, Night];
  const [a, b] = ask();
  expect(judge(a, b).better).not.toBe(0);
  const [c, d] = ask();
  expect(c).toBe(a);
  expect(d).toBe(b);
});

test('of many habits those stand out that want an answer, that something is to be done about, and that do most good', () => {
  const session = page()();
  const night = session.night()!;
  const all = session.life.habits.map((h) => ({ ...h }));
  const [a, b, c, d, e, i] = all as [Habit, Habit, Habit, Habit, Habit, Habit];
  a.made = night.to + 5;
  i.on = false;
  session.life = { ...session.life, habits: all };
  const say = new Map<Habit, Partial<Verdict>>([[b, { word: 'rest', by: -30 }], [c, { word: 'change', by: -60 }], [d, { by: 500 }], [e, { by: 90 }]].map(([h, { word = 'leave', by = 0 }]: any) => [h, { word, odds: { better: Math.sign(by), by, changes: [] }, minded: [] }]) as [Habit, Partial<Verdict>][]);
  const verdict = (h: Habit) => (h.on ? say.get(h) ?? { word: 'leave', odds: { better: 0, by: 0, changes: [] }, minded: [] } : undefined) as Verdict | undefined;
  const asks = all.at(-1)!;
  expect(theFew(session, verdict, (h) => h === asks).map((h) => h.id)).toEqual([asks, c, b, d, e].map((h) => h.id));
  // While it is not all known, nothing is taken for the best.
  expect(theFew(session, (h) => (h === asks ? undefined : verdict(h)), () => false).map((h) => h.id)).toEqual([c, b].map((h) => h.id));
  // Only those that want something are counted for anybody.
  expect([asks, c, b, d, e].map((h) => wants(h, verdict, (x) => x === asks))).toEqual([true, true, true, false, false]);
  expect([sayDoor(0), sayDoor(1), sayDoor(3)]).toEqual(['All your habits', 'All your habits, and 1 more that wants something of you', 'All your habits, and 3 more that want something of you']);
  expect([sayFolded([d, e, i]), sayFolded([d, e], true), sayFolded([i])]).toEqual(['All the others, by place', 'All of them, by place', 'Those that rest']);
  // Whoever has just undone what a hand had done is not praised for the good that they do.
  session.worked.hand('hamlet', [{ what: 'p7', say: 'gave them your word' }], session.life.now);
  const put = (say: string, what: string): Touched => ({ p: 'hamlet', what, say, by: d.id, at: session.life.now });
  session.life = { ...session.life, hands: { since: 0, all: [put('put Osk there', 'edge'), put('put them at the Edge', 'p7')] } };
  session.worked.habit('hamlet', [{ what: 'p7', say: '' }], session.life.now);
  expect(undoesHands(session)).toMatchObject({ by: d.id, say: 'put Osk there' });
  expect(theFew(session, verdict, (h) => h === asks).map((h) => h.id)).toEqual([asks, c, b, d, e].map((h) => h.id));
  expect(theFew(session, verdict, () => false).at(-1)!.id).toBe(e.id);
});

test('from a thing one gets to the habits that had a hand in it, in the order in which they are asked, with what each did last', () => {
  const session = page()();
  const left = session.left!;
  const [waiting, frames] = [[] as (() => void)[], (f: () => void) => waiting.push(f)];
  vi.stubGlobal('requestAnimationFrame', frames);
  goThrough(game, session, () => true, () => {});
  for (let f = waiting.shift(); f && !bookOf(session)?.was; f = waiting.shift()) f();
  const field = handsIn(game, session, { p: 'hamlet', what: 'field' });
  const order = session.life.habits.map((x) => x.id);
  expect(field.length).toBeGreaterThan(1);
  expect(field.map(({ x }) => order.indexOf(x.id))).toEqual(field.map(({ x }) => order.indexOf(x.id)).toSorted((a, b) => a - b));
  // Who says it on a card is among them, whether or not it came to that.
  for (const x of session.life.habits) if (x.on && x.dos.some((d) => d.p === 'hamlet' && d.args.to === 'field')) expect(field.map((y) => y.x.id)).toContain(x.id);
  // What each is said to have done is what it did in the night that was.
  const night = live(left, left.habits, session.night()!.to);
  const times = new Map<number, number>();
  whole(again(game, left, left.habits, session.night()!.to, { tale() {}, touched: (h, _, p, all) => { if (p === 'hamlet' && all.some((t) => t.what === 'field')) times.set(h.id, (times.get(h.id) ?? 0) + 1); } }));
  for (const { x, did } of field) {
    if (did) expect(night.calls.some((c) => c.h === x.id && c.at === did.at && c.did.length > 0)).toBe(true);
    // Whoever puts some there and takes others away has done both.
    expect(did?.n ?? 0).toBe(times.get(x.id) ?? 0);
    if (did && did.n > 1) expect(sayHand(session, x, did)).toContain(`the last of ${did.n} times it had a hand in this`);
    expect(sayHand(session, x, did)).toMatch(did ? /^(Put|Took) / : /^It did nothing here/);
    // One that has been rewritten since is not blamed for what its old cards did.
    if (did) expect(sayHand(session, { made: session.life.now }, did)).toMatch(/^As it was written then, it (put|took) /);
  }
  expect(field.some(({ did }) => did)).toBe(true);
  // Of many the few with the most to answer for are seen at once, and whoever did something last is always one of them.
  const few = theHands(field, () => 0);
  expect(field.length).toBeGreaterThanOrEqual(MANY);
  expect(few).toHaveLength(4);
  expect(few).toContain(latestOf(field));
  expect(few).toContain(field.reduce((a, b) => ((b.did?.n ?? 0) > (a.did?.n ?? 0) ? b : a)));
  expect(few).toEqual(field.filter((y) => few.includes(y)));
  expect(theHands(field.slice(0, MANY - 1), () => 0)).toHaveLength(MANY - 1);
  expect(handsIn(game, session, { p: 'hamlet', what: 'nowhere' })).toEqual([]);
});

test('what habits did is known for as long as somebody has listened, and what is not known is not said to be so', () => {
  const session = page()();
  const field = { p: 'hamlet', what: 'field' };
  // Nobody has gone through the absence again.
  expect(isKnown(session)).toBe(false);
  expect(sayLatest(session, latestOf(handsIn(game, session, field)))).toBe('The page goes through your last absence again.');
  vi.stubGlobal('requestAnimationFrame', (f: () => void) => f());
  goThrough(game, session, () => !isKnown(session), () => {});
  expect(isKnown(session)).toBe(true);
  const latest = latestOf(handsIn(game, session, field))!;
  // The page was opened some time after somebody had come back.
  session.listens = session.night()!.to;
  expect(sayLatest(session, latest)).toMatch(/^The last of them to do anything, /);
  session.listens = session.night()!.to + 600;
  session.life = { ...session.life, hands: { since: session.listens, all: [] } };
  expect(sayLatest(session, latest)).toMatch(/^As far as anybody remembers, the last of them to do anything, /);
  // One that says something else on its cards now, and had the last word, does not have it any more.
  const id = latest.x.id;
  session.life = { ...session.life, habits: session.life.habits.map((x) => (x.id === id ? { ...x, made: session.life.now, dos: [{ p: 'hamlet', key: 'put', args: { who: '@it', to: 'hill' } }] } : x)) };
  expect(handsIn(game, session, field).find((y) => y.x.id === id)).toMatchObject({ still: false });
});

test('what habits did while somebody looked is known also after the page has been opened again, and what nobody kept is said to be that', () => {
  const { left: _, ...rest } = JSON.parse(old) as Record<string, unknown>;
  const open = page(JSON.stringify(rest));
  let session = open();
  const ask = (what: string) => sayLatest(session, latestOf(handsIn(game, session, { p: 'hamlet', what })));
  // A save from before it was kept says nothing of what was done, and not that nothing was.
  expect(session.life.hands).toEqual({ since: session.life.now, all: [] });
  expect(ask('field')).toBe('What any of them did here before now was not written down.');
  expect(sayHand(session, session.life.habits[0]!, undefined)).toBe('');
  session.page = 'hamlet';
  for (let i = 0; i < 60; i++) {
    session.stir();
    vi.advanceTimersByTime(20_000);
    session.catchUp();
  }
  session.keep();
  session = open();
  expect(session.why.did('hamlet', 'field')).toBeUndefined();
  const { by, what, say } = session.life.hands.all.findLast((x) => x.p === 'hamlet' && /^[a-z]+$/.test(x.what))!;
  const all = handsIn(game, session, { p: 'hamlet', what });
  expect(latestOf(all)).toMatchObject({ x: { id: by }, did: { say } });
  expect(sayLatest(session, latestOf(all))).toMatch(/^The last of them to do anything, /);
  expect(ask('nowhere')).toMatch(/^None of them did anything here in the last \d+ minutes?\. What any of them did here before that was not written down\.$/);

  // With nobody at it nothing is kept, and so nothing is said to be known of that time, nor of the time before.
  for (let i = 0; i < 180; i++) {
    vi.advanceTimersByTime(20_000);
    session.catchUp();
  }
  session.keep();
  session = open();
  expect(session.life.hands.all).toEqual([]);
  expect(session.life.now - session.life.hands.since).toBeLessThan(600);
  expect(ask('field')).toMatch(/What any of them did here before (now|that) was not written down\.$/);
});

test('of what habits did to a thing the last of each is remembered, and once there is no room it is known from when on', () => {
  const hands: Life['hands'] = { since: 0, all: [] };
  const did = (what: string, by: number, at: number) => witnessed(hands, { p: 'hamlet', what, say: `at ${at}`, by, at });
  for (let i = 0; i < 100; i++) did('field', i % 2, i);
  expect(hands).toEqual({ since: 0, all: [98, 99].map((at) => ({ p: 'hamlet', what: 'field', say: `at ${at}`, by: at % 2, at })) });
  for (let i = 0; i < 47; i++) did(`p${i}`, 7, 100 + i);
  expect(hands.all).toHaveLength(48);
  expect(hands.since).toBe(98);
  expect(hands.all[0]!.at).toBe(99);
});

test('a page that lies open with nobody at it goes on listening', () => {
  const session = page()();
  sleep(session);
  const { to } = session.night()!;
  for (let i = 0; i < 90; i++) {
    vi.advanceTimersByTime(20_000);
    session.catchUp();
  }
  const seen = ['field', 'wood', 'chandlery', 'watch', 'hill', 'school'].flatMap((what) => [...(session.why.did('hamlet', what)?.values() ?? [])]);
  // Nobody has stirred for half an hour.
  expect(Math.max(...seen.map((d) => d.at))).toBeGreaterThan(to + 900);
});

test.each(['v5-pastime-2', 'v6-last-night', 'v4-pastime-5'])('of several who did something in the same second the last is named, and one deed counts once: %s', (name) => {
  const saved = read(readFileSync(new URL(`./saves/${name}.json`, import.meta.url), 'utf8'), game.pastimes);
  const from = saved.left ?? saved.life;
  const why = new Reasons(game);
  const [last, times] = [new Map<string, number>(), new Map<string, number>()];
  whole(again(game, from, from.habits, from.now + NIGHT, { tale() {}, touched(h, at, p, all) {
    why.touched(h, at, p, all);
    for (const what of new Set(all.map((t) => `${p} ${t.what}`))) {
      last.set(what, h.id);
      times.set(`${what} ${h.id}`, (times.get(`${what} ${h.id}`) ?? 0) + 1);
    }
  } }));
  expect(last.size).toBeGreaterThan(5);
  for (const [thing, id] of last) {
    const [p, what] = thing.split(' ') as [string, string];
    const all = from.habits.flatMap((x) => { const did = why.did(p, what)!.get(x.id); return did ? [{ x, did, still: true }] : []; });
    expect(latestOf(all)!.x.id, thing).toBe(id);
    for (const { x, did } of all) expect(did.n, thing).toBe(times.get(`${thing} ${x.id}`));
  }
});

test('what a habit would have done to a thing is said in words that go with that', () => {
  const session = { life: { now: 100 } } as Pick<Session, 'life'>;
  expect(sayYielded(session, { at: 95, say: 'took Dov from the Watch to the Field, but you had put Dov there' })).toBe('A moment ago it would have taken Dov from the Watch to the Field, but you had put Dov there.');
  expect(sayYielded(session, { at: 95, say: 'put Osk there' })).toBe('A moment ago it would have put Osk there.');
});
