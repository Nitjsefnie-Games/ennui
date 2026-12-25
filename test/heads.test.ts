import { readFileSync } from 'node:fs';
import { afterEach, expect, test, vi } from 'vitest';
import { changed } from '../src/core/evening.ts';
import { createGame, fresh } from '../src/core/game.ts';
import { write } from '../src/core/save.ts';
import type { Habit, HabitDraft } from '../src/core/types.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { folk, type Hamlet } from '../src/pastimes/hamlet/rules.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';
import { bestFor, borneOut, ifWoken, isKept, mostsOf, pressFor, sayAllTheSame, sayAnswer, sayLastNight, sayMost, sayPriceOf, type Answer, type Tried } from '../src/ui/answer.ts';
import { isSeenTo } from '../src/ui/done.ts';
import { didThere, doerOf, doerOfAll, isDoing, isLeftOver, isShared, knownDoer, lackedAt, sayDoerOf, sayNoDoer, sinceEvening, sinceWhen, type Had } from '../src/ui/doer.ts';
import { foremost, occasionsOf, ofLack } from '../src/ui/foremost.ts';
import { handsIn } from '../src/ui/many.ts';
import { between, handIn, headsOf, sayBetween, sayHand, sayHeads, sayHeadsFor } from '../src/ui/heads.ts';
import { Session } from '../src/ui/session.ts';
import { allJudged, doesHarm, judgeAll, verdictOf, type Verdict } from '../src/ui/verdict.ts';
import { goThrough, type Book } from '../src/ui/worth.ts';
import { playsWell } from './player.ts';

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

const game = createGame(pastimes, twists, rooms);
/** Somebody with two dozen habits, the morning after. */
const old = readFileSync(new URL('./saves/v6-last-night.json', import.meta.url), 'utf8');
function page(name?: string, saved?: string): Session {
  const text = saved ?? (name ? readFileSync(new URL(`./saves/${name}.json`, import.meta.url), 'utf8') : old);
  const stored = new Map([['ennui', text]]);
  vi.useFakeTimers({ now: (JSON.parse(text) as { wall: number }).wall, toFake: ['Date'] });
  vi.stubGlobal('localStorage', { getItem: (k: string) => stored.get(k) ?? null, setItem: (k: string, v: string) => stored.set(k, v) });
  return new Session(game);
}
function sleep(session: Session, minutes = 480) {
  vi.advanceTimersByTime(minutes * 60_000);
  session.catchUp();
}
/** What is found out of the last absence before anything else. */
function first<T>(session: Session, work: (book: Book) => Generator<void, T>): T {
  const waiting: (() => void)[] = [];
  vi.stubGlobal('requestAnimationFrame', (f: () => void) => waiting.push(f));
  let found: T;
  goThrough(game, session, () => true, () => {}, { first: function* (book) { found = yield* work(book); } });
  for (let f = waiting.shift(); f; f = waiting.shift()) f();
  return found!;
}
const draftOf = ({ id, name, when, ifs, dos }: Habit): HabitDraft => ({ id, name, when, ifs, dos });
const village = (session: Session, at: 'left' | 'life') => session[at]!.pastimes.hamlet!.s as Hamlet;

test('the morning says how many there were at bedtime, the most or the fewest in between where that is news, and how many there are, as the page counts them', () => {
  const session = page();
  session.stayedAt = 'hamlet';
  sleep(session);
  session.stayedAt = 'hamlet';
  const heads = headsOf(game, session)!;
  expect(heads).toMatchObject({ p: 'hamlet', was: folk(village(session, 'left')), now: folk(village(session, 'life')) });
  expect(sayHeads({ many: 'people', was: 9, now: 12 })).toBe(', people: 9 when you left, 12 when you came back.');
  expect(sayHeads({ many: 'people', was: 9, now: 0 })).toBe(', people: 9 when you left, none when you came back.');
  // Nine, then nineteen, and in the morning twelve.
  expect(sayBetween({ was: 9, now: 12 }, [9, 14, 19, 12])).toBe('19 for a while.');
  expect(sayBetween({ was: 12, now: 11 }, [12, 4, 13, 11])).toBe('4 for a while.');
  expect(sayBetween({ was: 9, now: 12 }, [9, 10, 13, 12])).toBe('Between 9 and 13 all the while.');
  expect(sayBetween({ was: 9, now: 9 }, [9, 9])).toBe('It was never otherwise.');
  expect(first(session, function* (book) { return between(game, heads, book); })).toMatch(/\d/);
});

test('a sheet about a night says the same when it is read again later, also once the page has been opened anew', () => {
  const session = page();
  session.stayedAt = 'hamlet';
  sleep(session);
  session.stayedAt = 'hamlet';
  const { to } = session.night()!;
  const found = () => ({ news: [], better: [], became: [{ p: 'hamlet', say: `There are ${folk(village(session, 'life'))}.` }], heads: headsOf(game, session)! });
  const sheet = session.sheet(to, found);
  expect(sheet.heads!.now).toBe(folk(village(session, 'life')));
  // Two of them have died since.
  session.life = structuredClone(session.life);
  village(session, 'life').people.splice(0, 2);
  expect(found()).not.toEqual(sheet);
  expect(session.sheet(to, found)).toEqual(sheet);
  expect(page(undefined, session.text()).sheet(to, found)).toEqual(sheet);
  // How the places went is noted beside it, and leaves it as it is.
  session.went(to, { hamlet: 'It went.' });
  expect(session.sheet(to, found)).toEqual(sheet);
});

test('a save from before the sheet was kept opens, and what is found there first stays', () => {
  const session = page('v25-first-morning');
  const { to } = session.night()!;
  expect(session.wentAt(to)?.sheet).toBeUndefined();
  const sheet = session.sheet(to, () => ({ news: [], better: [], became: [] }));
  expect(session.sheet(to, () => ({ news: [], better: [], became: [{ p: 'hamlet', say: 'Something else.' }] }))).toEqual(sheet);
});

test('a goat is not counted among the people, as on the page', () => {
  const s = village(page(), 'life');
  const { parts, counted } = game.pastimes.get('hamlet')!.fares!;
  const people = (x: Hamlet) => parts(x).find((y) => y.key === 'people')!.n / counted!.people!.each;
  const all = s.people.map((x) => ({ ...x, trait: x.trait === 'goat' ? 'gentle' as const : x.trait }));
  expect(people({ ...s, people: all })).toBe(all.length);
  expect(people({ ...s, people: all.map((x, i) => (i === 0 ? { ...x, trait: 'goat' as const } : x)) })).toBe(all.length - 1);
});

test('a rule of the evening of which every night says the same is named, and where nothing was changed nobody is', () => {
  // Whenever somebody dies the youngest goes to where the food comes from, and there is more of them for it on any night.
  const session = page('v17-pastime-2');
  session.life = { ...session.life, ennui: 100 };
  session.send({ do: 'write', habit: { name: 'to the field', when: { p: 'hamlet', key: 'died' }, ifs: [], dos: [{ p: 'hamlet', key: 'put', args: { who: '@youngest', to: 'field' } }] } });
  sleep(session);
  const named = () => { const heads = headsOf(game, session); return heads && first(session, (book) => handIn(game, session, heads, book)); };
  const hand = named()!;
  expect(changed(session.left!.habits, session.tried!).map((x) => x.id)).toContain(hand.h.id);
  // What has been said of the night stays so once that one has been laid to rest.
  session.send({ do: 'rest', id: hand.h.id, on: false });
  expect(named()).toBe(hand);
  expect(hand.by).toBeGreaterThan(0.5);
  expect([sayHand('19 for a while.', '“X”', { by: 2 }), sayHand('19 for a while.', '“X”', { by: -2 })]).toEqual(['19 for a while, and fewer without “X”.', '19 for a while, and more without “X”.']);
  expect([sayHeadsFor({ by: 1.2 }, 'people'), sayHeadsFor({ by: -3 }, 'people')]).toEqual(['More people for it on nights to come, by 1.', 'Fewer people for it on nights to come, by 3.']);
  sleep(session);
  expect(named()).toBeUndefined();
});

test('what is to be done about a habit is what the page of habits says of it, and under the worst thing it stands only where there is less of that with it', () => {
  // One that does no harm, of which nobody would look for a better way if the morning had not asked.
  const session = page('v22-pastime-2');
  session.stir();
  vi.advanceTimersByTime(5000);
  session.catchUp();
  sleep(session);
  // The first of them for which there is another way.
  const asks = () => {
    for (const { h: of, kinds } of foremost(game, session).worst) {
      const h = session.life.habits.find((x) => x.id === of?.id && x.on && !x.nature);
      if (!h) continue;
      const against = first(session, (book) => bestFor(game, session, book, h, kinds));
      const answer = first(session, (book) => bestFor(game, session, book, h, []));
      if (answer.word === 'change') return { h, against, answer };
    }
    return undefined;
  };
  const { h, against, answer } = asks()!;
  expect(against.word === 'leave' || against.then < against.was).toBe(true);
  // Whoever goes from the morning to its cards at once reads the same there.
  expect(verdictOf(game, session, h)).toMatchObject({ word: 'change', way: answer.way });
  for (const work = judgeAll(game, session, () => {}); !work.next().done;);
  expect(allJudged(game, session)).toBe(true);
  expect(answer.word).toBe('change');
  expect(verdictOf(game, session, h)).toMatchObject({ word: 'change', way: answer.way });
  expect(doesHarm(answer.worth)).toBe(false);
  expect(sayAnswer(game, session.life, h, answer)).toMatch(/^Better by about \d+ most nights/);
});

test('an answer says its number first, and whether the thing itself would have happened', () => {
  const { life } = page();
  const h = life.habits.find((x) => x.on)!;
  const worth = { odds: { better: 1 as const, by: 90, changes: [] }, gains: [], minded: [], idle: false };
  const say = (more: Partial<Answer>, vain = false) => sayAnswer(game, life, h, { worth, word: 'rest', by: 52, was: 28, then: 28, ...more }, vain);
  expect(say({})).toBe('Better by about 5 most nights without it.');
  expect(say({ then: 0 })).toBe('Better by about 5 most nights without it, and last night none of this.');
  expect(say({ then: 15 })).toBe('Better by about 5 most nights without it, and last night this 15 times, not 28.');
  expect(say({ then: 30 })).toBe('Better by about 5 most nights without it, but last night this 30 times, not 28.');
  // What is done for a wish says what it costs, where that is worth a word.
  const people = { of: { p: 'hamlet', key: 'x' }, part: 'people', was: 9, now: 11, differs: true, steady: true, never: false, way: 1 as const, by: 2 };
  expect(say({ wish: people, costs: 150 })).toBe('On most nights 2 more people, without it, but all in all worse by 15.');
  expect(say({ wish: people, costs: 4 })).toBe('On most nights 2 more people, without it.');
  expect(say({ word: 'change', way: { at: h.ifs.length + 1, draft: { ...draftOf(h), dos: [{ p: 'ember', key: 'trim', args: {} }] } } })).toBe('Better by about 5 most nights: “trim the wick” instead.');
  expect(say({ word: 'leave' })).toBe('Keep it as it is: most nights are better with “Cup a hand round it”, by about 9. Nothing that came to mind helps against this.');
  expect(say({ word: 'leave', named: 'the one it is about' }, true)).toBe('Leave it as it is. “The one it is about” would have done something, and most nights are no better for it.');
  // What the page of habits would have rest is not said to be best left as it is.
  expect(say({ word: 'leave', own: { word: 'rest', by: 52 } })).toBe('Nothing that the page tried is sure to help against this. All the same most nights are better without “Cup a hand round it”, by about 5: let it rest.');
  expect(say({ word: 'leave', own: { word: 'change', gains: people } })).toBe('Nothing that the page tried is sure to help against this. All the same on most nights 2 more people with something else on “Cup a hand round it”: the page of habits says with what.');
  expect(say({ word: 'leave', worth: { ...worth, idle: true } }, true)).toBe('It can rest, or be rewritten. Nothing that came to mind helps against this.');
});

test('where a habit is to be kept the trouble is called the price of it, and where no night is the worse without it that is said', () => {
  const { life } = page();
  const h = life.habits.find((x) => x.on)!;
  const odds = (better: -1 | 0 | 1, by = 52) => ({ better, by: better * by, changes: [] });
  const people = { of: { p: 'hamlet', key: 'x' }, part: 'people', was: 9, now: 11, differs: true, steady: true, never: false, way: 1 as const, by: 2 };
  const say = (...x: Parameters<typeof odds>) => sayPriceOf(game, life, h, { odds: odds(...x) });
  expect(say(1)).toEqual(['That is what “Cup a hand round it” costs, and most nights are better for it, by about 5.', 'That is what it costs, and most nights are better for it, by about 5.']);
  // What it does for what is wanted most is good enough to keep it, whatever else it costs.
  const wished = sayPriceOf(game, life, h, { odds: odds(-1), wish: people });
  expect(wished[0]).toMatch(/^That is what “Cup a hand round it” costs\. .+ All in all most nights are worse for it, by about 5\.$/);
  // Nobody is offered a rest for what they have just been told to keep, and whoever is behind a trouble for nothing can have one.
  const press = (better: -1 | 0 | 1, isFound = false, own?: Answer['own']) => pressFor({ worth: { odds: odds(better), minded: [], idle: false }, ...(own && { own }) }, isFound);
  expect([press(1), press(1, true), press(0), press(-1, true), press(1, true, { word: 'rest' }), press(1, false, { word: 'change', way: { at: 0, draft: h } })]).toEqual(['look', 'write', 'rest', 'rest', 'rest', 'change']);
  expect([isKept({ odds: odds(1) }), isKept({ odds: odds(-1), wish: people }), isKept({ odds: odds(0) }), isKept({ odds: odds(0), wish: { ...people, way: -1 } })]).toEqual([true, true, false, false]);
  expect([sayAllTheSame({ odds: odds(0) }), sayAllTheSame({ odds: odds(-1) })]).toEqual(['Without it there is less of that, and all in all most nights come to much the same.', 'Without it there is less of that, and all in all most nights are better, by about 5.']);
});

test('of a trouble that many had a hand in the one is named without which there is less of it, and it is one that the page of the place names as well', () => {
  // A night in which one habit did most: nobody comes to the doors, who would keep two of them alive for longer and make another night of it.
  const save = JSON.parse(readFileSync(new URL('./saves/v11-pastime-2.json', import.meta.url), 'utf8')) as { life: { pastimes: { hamlet: { s: Hamlet } } } };
  save.life.pastimes.hamlet.s.pleas = { at: 1e9, is: 'gone', two: [], n: 0 };
  const session = page(undefined, JSON.stringify(save));
  sleep(session);
  const worst = foremost(game, session).worst.find((x) => isShared(game, x))!;
  expect(worst.kinds).toEqual(['hamlet.ebb']);
  const [what, doer] = first(session, function* (book) { return [lackedAt(book, worst), yield* doerOf(game, session, book, worst)] as const; });
  expect(what).toBe('field');
  expect(doer!.without).toBeLessThan(doer!.now);
  // Fourteen against thirteen is nobody's doing.
  expect([isDoing(14, 13), isDoing(25, 17), isDoing(1, 0), isDoing(0, 0)]).toEqual([false, true, true, false]);
  expect(handsIn(game, session, { p: 'hamlet', what: 'field' }).filter((y) => y.did).map((y) => y.x.id)).toContain(doer!.h!.id);
  // It stays named whatever is done about it, and so it is known that this has been seen to.
  expect(isSeenTo(session, session.night()!, doer!.h!)).toBe(false);
  session.send({ do: 'rest', id: doer!.h!.id, on: false });
  expect(first(session, (book) => doerOf(game, session, book, worst))).toBe(doer);
  expect(isSeenTo(session, session.night()!, doer!.h!)).toBe(true);
  // Whoever was at it oftenest comes first.
  const often = doer!.hands.map((y) => y.did!.n);
  expect(often).toEqual(often.toSorted((a, b) => b - a));
  // A quarrel is somebody's doing, and no place is short of anything for it.
  expect(isShared(game, { p: 'hamlet', kinds: ['hamlet.fight'] })).toBe(false);
  // It is named with what it did where something was missing, and with how much less of the trouble there is without it: two numbers that say what they are of.
  const had: Had = { x: doer!.h!, did: { n: 20, at: 9, no: 1, say: 'took Osk from the Field to the Edge' }, moves: true };
  const did = (hands: readonly Had[], book = { why: { mostAt: () => undefined }, asked: new Map([[doer!.h!.id, { did: 3 }]]) } as unknown as Book) => didThere(game, book, 'hamlet', { h: doer!.h!, hands }, 'people out of the Field');
  expect([did([had]), did([{ ...had, did: { ...had.did, n: 1 } }]), did([])]).toEqual(['took people out of the Field 20 times', 'took people out of the Field', 'did something 3 times']);
  expect(did([], { why: { mostAt: () => ({ ...had.did, n: 2, say: 'had the soup made thin' }) }, asked: new Map() } as unknown as Book)).toBe('had the soup made thin, the last of twice');
  expect(sayDoerOf('“X”', did([had]), { now: 14, without: 3 }, 'days without bread')).toBe('“X” took people out of the Field 20 times. Days without bread: 14 on average, and 3 without it.');
  expect(sayDoerOf(sinceEvening('“X”', 'rewritten'), did([had]), { now: 14, without: 0 }, 'days without bread')).toBe('“X”, rewritten last evening, took people out of the Field 20 times. Days without bread: 14 on average, and none without it.');
  // How often it was last night is told right above it, and where that was like none of those nights it is said.
  const onAverage = (last: number, now = 1) => sayDoerOf('“X”', 'fed it', { now, without: 0, high: 3 }, 'times that it drowned in tallow', last);
  expect([onAverage(13), onAverage(3), onAverage(4, 3)]).toEqual(['“X” fed it. Times that it drowned in tallow: 1 on average, and none without it. Last night was out of the ordinary.', '“X” fed it. Times that it drowned in tallow: 1 on average, and none without it.', '“X” fed it. Times that it drowned in tallow: 3 on average, and none without it.']);
  expect([sinceEvening('“X”', undefined), sinceWhen('“X”', { made: 0 }, undefined, 172_800), sinceWhen('“X”', { made: 0 }, 'woken', 172_800)]).toEqual(['“X”', '“X”, written 2 days ago,', '“X”, awake since last evening,']);
});

test('there is no wood, and it is winter: behind that is the habit that takes people out of the Wood, and none that was at another place oftener', () => {
  const save = JSON.parse(readFileSync(new URL('./saves/v5-pastime-2.json', import.meta.url), 'utf8')) as { life: { habits: Habit[]; nextHabit: number; now: number } };
  const { life } = save;
  const school: HabitDraft = { name: 'Put someone from the Wood at the School', when: { p: 'hamlet', key: 'ending' }, ifs: [], dos: [{ p: 'hamlet', key: 'put', args: { who: '@from-wood', to: 'school' } }] };
  const harm = life.habits[life.habits.push(fresh(school, life.nextHabit++, life.now)) - 1]!;
  const session = page(undefined, JSON.stringify(save));
  sleep(session, 500);
  const [lacks] = session.lacks();
  expect(lacks).toMatchObject({ p: 'hamlet', say: 'There is no wood, and it is winter.' });
  const { worst } = foremost(game, session);
  const m = ofLack(game, session, worst, 'hamlet', lacks!.all)!;
  expect([m.lack, m.kinds, isShared(game, m), occasionsOf(game, m)]).toEqual(['wood', ['hamlet.froze'], true, ['cold', 'snow', 'frost']]);
  const [doer, did] = first(session, function* (book) { const it = yield* doerOf(game, session, book, m); return [it, it.h && didThere(game, book, 'hamlet', { ...it, h: it.h }, 'people out of the Wood')] as const; });
  expect(doer.h?.id).toBe(harm.id);
  expect(sayDoerOf('“X”', did!, doer, 'days of burning furniture')).toMatch(/^“X” took people out of the Wood \d+ times\. Days of burning furniture: \d+ on average, and \d+ without it\.$/);
  expect(doer.now - doer.without).toBeGreaterThanOrEqual(doer.now * 0.2);
  // What the night has no number for is another trouble than whatever went wrong.
  expect(ofLack(game, session, worst, 'hamlet', [{ ...lacks!.all[0]!, when: 'grown' }])).toBeUndefined();
});

test('nobody has a child any more, and no habit is behind that: whoever took people out of the Field oftenest is not named for it, once all of them have been asked', () => {
  const session = page('v11-pastime-8');
  sleep(session);
  const m = foremost(game, session).worst.find((x) => x.kinds.includes('hamlet.ebb'))!;
  const [some, all, known, other] = first(session, function* (book) {
    const some = yield* doerOf(game, session, book, m);
    yield* judgeAll(game, session, () => {});
    return [some, yield* doerOfAll(game, session, book, m), knownDoer(book, m), knownDoer(book, { p: 'hamlet', kinds: ['hamlet.bare'], lack: 'field' })] as const;
  });
  // A candle that nobody lights is not blown out: whoever lights it is not behind that, and whoever only makes a place a little better can be.
  const fares = (ember: number) => ({ fared: { ember: [ember, ember], hamlet: [500] }, parts: {}, wrongs: [] });
  expect([[700, 30], [700, 640], [30, 700]].map(([now, without]) => isLeftOver('ember')([[fares(now!), fares(without!)]]))).toEqual([false, true, true]);
  // Somebody was at it often enough, and that is all that there is to be said of them.
  expect([some.h, some.hands[0]!.did.n > 9, some.asked]).toEqual([undefined, true, undefined]);
  // It is known of this trouble, and says nothing of another one that the same night can be told with.
  expect([known === all, other]).toEqual([true, undefined]);
  expect([all.h, all.asked, all.hands]).toEqual([undefined, 'all', some.hands]);
  expect([sayNoDoer(all), sayNoDoer({ asked: 'some' })]).toEqual(['None of your habits is behind that by itself: without any one of them it is much the same.', 'None of those that the page asked is behind that by itself: without any one of them it is much the same.']);
});

test('of a trouble that many had a hand in what was written last evening comes first, and whoever only brings somebody there is not named', () => {
  const session = page('v11-pastime-2');
  session.life.ennui = 500;
  const put = (key: string, who: string, to: string): HabitDraft => ({ name: `Put ${who} at the ${to}`, when: { p: 'hamlet', key }, ifs: [], dos: [{ p: 'hamlet', key: 'put', args: { who, to } }] });
  for (const habit of [put('died', '@youngest', 'watch'), put('grown', '@it', 'field')]) expect(session.send({ do: 'write', habit })).toBe(true);
  const [takes, brings] = session.life.habits.slice(-2) as [Habit, Habit];
  sleep(session);
  const { doer, did } = first(session, function* (book) { return { doer: (yield* doerOf(game, session, book, { p: 'hamlet', kinds: ['hamlet.ebb'] }))!, did: book.why.did('hamlet', 'field')! }; });
  expect(doer.hands[0]).toMatchObject({ x: { id: takes.id }, how: 'new', moves: true });
  // The other one has sent people there, and is not behind there being too few.
  expect(did.get(brings.id)!.n).toBeGreaterThan(0);
  expect(doer.hands.map(({ x }) => x.id)).not.toContain(brings.id);
  // It is told how often each of them took somebody, and not how often it did anything there.
  for (const { x, did: { n, say } } of doer.hands) expect([n, say]).toEqual([did.get(x.id)!.took!.n, did.get(x.id)!.took!.say]);
  expect(doer.hands[0]!.did.say).toMatch(/^took .+ from the Field to the Watch$/);
});

test('what would have helped is looked for in the numbers of the others that had a hand in it as well, a step up and a step down', () => {
  const life = playsWell(game, game.begin(4), 1500);
  // A match that waits for more tallow than there mostly is once it is dark.
  const match = life.habits.find((x) => x.dos[0]!.key === 'light')!;
  match.ifs = [{ p: 'ember', key: 'wax', op: 'atLeast', v: 400 }];
  const session = page(undefined, write({ wall: 1e12, life }));
  sleep(session);
  const [other, late] = [session.life.habits.find((x) => x.dos[0]!.key === 'without')!, session.life.habits.find((x) => x.id === match.id)!];
  const answer = first(session, (book) => bestFor(game, session, book, other, ['ember.starved'], undefined, [late]));
  expect(answer).toMatchObject({ word: 'change', of: { id: late.id }, way: { at: 1, draft: { ifs: [{ key: 'wax', op: 'atLeast', v: 300 }] } } });
  expect(sayAnswer(game, session.life, other, answer)).toContain('“if the tallow is at least 3 tenths”');
  expect(sayAnswer(game, session.life, other, answer)).toContain('on “Strike a match”');
  // It is none of what the page of habits tries by itself, and it says so all the same.
  for (const work = judgeAll(game, session, () => {}); !work.next().done;);
  expect(verdictOf(game, session, late)).toMatchObject({ word: 'change', way: answer.way });
});

test('an answer that is the way somebody had it before says so, and so does one that lies there at rest', () => {
  const { life: mine } = page();
  const x = mine.habits.find((y) => y.on)!;
  const draft = { id: x.id, name: x.name, when: x.when, ifs: [], dos: x.dos };
  const answer = { worth: { odds: { better: 0 as const, by: 0, changes: [] }, minded: [], idle: false }, word: 'change' as const, way: { at: 1, draft }, by: 260, was: 0, then: 0 };
  const turned = { then: -40, now: 260 };
  expect(sayAnswer(game, mine, x, { ...answer, turned })).toMatch(/^Better by about 26 most nights: .+ You had it like that until last evening, and nights were worse for it then, by 4\. They are others now\.$/);
  expect(sayAnswer(game, mine, x, { ...answer, turned }, false, true)).toMatch(/ So it was until last evening\.$/);
  const life = { ...mine, habits: [...mine.habits, { ...x, ...draft, id: 991, name: 'the old one', on: false }] };
  expect(sayAnswer(game, life, x, answer)).toMatch(/ “the old one” is just that, and rests\.$/);
});

test('where nothing helped it says what was tried, and what did only that night good says so', () => {
  const { life } = page();
  const [h, other] = life.habits.filter((x) => x.on) as [Habit, Habit];
  const worth = { odds: { better: 0 as const, by: 0, changes: [] }, minded: [], idle: false };
  const say = (more: Partial<Answer>) => sayAnswer(game, life, h, { worth, word: 'leave', by: 0, was: 28, then: 28, ...more });
  expect(say({ tried: { ways: 9, numbers: 1, out: 3 } })).toBe('Leave it as it is. Nothing that the page tried is sure to help: 9 other ways to write it, 1 other number and leaving out each of 3 habits.');
  expect(say({ tried: { ways: 0, numbers: 0, out: 1 } })).toBe('Leave it as it is. Nothing that the page tried is sure to help: leaving it out.');
  // What to do has to be read whole: whoever only wants that is not told all that was tried.
  expect(sayAnswer(game, life, h, { worth, word: 'leave', by: 0, was: 28, then: 28, tried: { ways: 9, numbers: 1, out: 3 } }, false, true)).toBe('Leave it as it is. Nothing that the page tried is sure to help.');
  // It would have spared them that, and that is no reason to do it.
  expect(say({ spared: 0, tried: { ways: 8, numbers: 2, out: 1 } })).toBe('Leave it as it is. Nothing that the page tried is sure to help: 8 other ways to write it, 2 other numbers and leaving it out. Without it there would have been none of this, and the night as a whole no better.');
  expect(say({ tried: { ways: 0, numbers: 0, out: 0 } })).toBe('Leave it as it is. Nothing that came to mind helps against this.');
  expect(say({ word: 'rest', then: 20, once: { by: 52, torn: true } })).toBe('Last night goes better by 5 without it. Of other nights some do, and some go worse, so that is no reason to change it.');
  expect(say({ word: 'rest', of: other, then: 20, once: { by: 52, torn: false } })).toMatch(/^Last night goes better by 5 without “.+”\. Most other nights come to the same, so that is no reason to change it\.$/);
});

test('where nothing helps against the worst the one thing to do is what helps most nights most, whatever it is about, and it says so in few words', () => {
  const { life } = page();
  const [a, b, c] = life.habits.filter((x) => x.on) as [Habit, Habit, Habit];
  const v = (more: Partial<Verdict>): Verdict => ({ odds: { better: -1, by: -90, changes: [] }, minded: [], idle: false, ...more });
  const known = new Map([[a, v({ word: 'rest', by: 40 })], [b, v({ word: 'change', by: 90, way: { at: b.ifs.length + 1, draft: { ...draftOf(b), dos: [{ p: 'ember', key: 'trim', args: {} }] } } })], [c, v({ word: 'leave' })]]);
  const most = (all: readonly Habit[], tried: Parameters<typeof mostsOf>[2] = []) => mostsOf(all, (x) => known.get(x), tried)[0];
  expect(most([a, b, c])).toMatchObject({ x: b });
  expect(sayMost(game, life, most([a, b, c])!)).toMatch(/^Better by about 9 most nights: “trim the wick” instead, on “.+”\.$/);
  // Another card on it is not told without whose it would be.
  const more = { ...draftOf(b), ifs: [...b.ifs, { p: 'ember', key: 'force', op: 'atLeast' as const, v: 3 }] };
  expect(sayMost(game, life, { x: b, v: v({ word: 'change', by: 40, way: { at: -1, draft: more } }) })).toMatch(/^Better by about 4 most nights: add “if .+”, on “.+”\.$/);
  expect(sayMost(game, life, most([a, c])!)).toMatch(/^Better by about 4 most nights without “.+”\.$/);
  // Something that has been offered against what nobody answered can be the best of all.
  const { id: _, ...draft } = draftOf(c);
  expect(sayMost(game, life, most([a, b], [{ draft, by: 120 }])!)).toMatch(/^Better by about 12 most nights, with a new habit, “.+”/);
  // What helps in another place is not given away.
  const elsewhere = sayMost(game, life, { draft, there: { ...draft, dos: [{ p: 'hamlet', key: 'feast', args: {} }] }, by: 120 });
  expect(elsewhere).toBe('Better by about 12 most nights, with something that can be done in the Hamlet.');
  // Where there is one of that name already it says what the new one would wait for.
  expect(sayMost(game, life, { draft, by: 120 })).toMatch(/, with a new habit, “.+”, when .+\.$/);
  // What somebody had until last evening says so, also where it rests and would be woken.
  const had = 'You had it like that until last evening: nights are others now.';
  const rests = { ...life, habits: life.habits.map((x, i) => (i === 0 ? { ...x, on: false } : x)) };
  for (const it of [{ draft, by: 120, had }, { draft: rests.habits[0]!, wakes: true as const, by: 120, had }]) expect(sayMost(game, rests, it)).toContain(had);
  expect(most([c], [{ draft, by: 2 }])).toBeUndefined();
  // What does something for what is wanted comes before any number.
  const wish = { of: { p: 'hamlet', key: '' }, part: 'people', way: 1 as const, by: 1, was: 9, now: 10 } as unknown as NonNullable<Verdict['gains']>;
  expect(most([a, b], [{ draft, by: 0, wish }])).toMatchObject({ wish });
});

/** Somebody who feeds the candle at each draught, with whoever would hold a hand round it at rest, on the morning after. */
function drowned(): { session: Session; feeds: Habit; hand: Habit } {
  const does = (id: number, when: string, key: string, on = true): Habit => ({ ...fresh({ name: key, when: { p: 'ember', key: when }, ifs: [], dos: [{ p: 'ember', key, args: {} }] }, id, 0), on });
  const life = playsWell(game, game.begin(4), 1500);
  const [feeds, hand] = [does(901, 'draught', 'feed'), does(902, 'draught', 'shield', false)];
  const session = page(undefined, write({ wall: 1e12, life: { ...life, nextHabit: 910, habits: [does(900, 'dark', 'light'), feeds, hand, does(903, 'low', 'feed'), does(904, 'smoke', 'trim')] } }));
  sleep(session);
  return { session, feeds, hand };
}
test('what helps most nights is held against last night before anybody is told of it, and where that speaks against it that is said', () => {
  const { session, feeds } = drowned();
  const x = session.life.habits.find((y) => y.id === feeds.id)!;
  // The same habit for a time that never comes, and a candle that nobody feeds when there is a draught.
  const never: Tried = { draft: { name: 'never', when: x.when, ifs: [{ p: 'ember', key: 'wax', op: 'atLeast', v: 9999 }], dos: x.dos }, by: 200 };
  const rests: Verdict = { odds: { better: -1, by: -90, changes: [] }, minded: [], idle: false, word: 'rest', by: 90 };
  const ask = (all: Parameters<typeof borneOut>[3]) => first(session, (book) => borneOut(game, session, book, all))!;
  const [idle, good] = [ask([never]), ask([never, { x, v: rests }])];
  expect([idle.most, idle.last!.idle]).toEqual([never, true]);
  expect([good.most, good.last!.idle]).toEqual([{ x, v: rests }, false]);
  expect(good.last!.by).toBeGreaterThan(0);
  // Of one that has been written since that night it has nothing to say.
  expect(ask([{ x: { ...x, id: 999 }, v: rests }]).last).toBeUndefined();
  expect(first(session, (book) => borneOut(game, session, book, []))).toBeUndefined();
  expect([{ by: 90, idle: false }, { by: 2, idle: false }, { by: -40, idle: false }, { by: 0, idle: true }].map(sayLastNight))
    .toEqual(['So it is of last night.', 'Last night would have come to the same.', 'Last night would have been worse for it, by 4.', 'Last night it would have done nothing.']);
});
test('what is offered against a trouble leaves less of it, and is found again once another habit is another one', () => {
  const { session, feeds, hand } = drowned();
  const kinds = ['ember.blown', 'ember.drowned'];
  const ask = () => first(session, (book) => bestFor(game, session, book, session.life.habits.find((x) => x.id === feeds.id)!, kinds));
  const answer = ask();
  expect(answer.word).not.toBe('leave');
  expect(answer.then).toBeLessThan(answer.was);
  session.send({ do: 'rest', id: 904, on: false });
  const again = ask();
  expect(again.word).not.toBe('leave');
  expect(again.then).toBeLessThan(again.was);
  // With the hand awake it is put out less often, and nothing is said of that where it makes no difference to the thing.
  const run = (of: readonly string[]) => { const work = ifWoken(game, session, hand, of); for (;;) { const { done, value } = work.next(); if (done) return value; } };
  expect(run(['ember.blown'])).toBeGreaterThanOrEqual(0);
  expect(run(['ember.nothing'])).toBeUndefined();
});
