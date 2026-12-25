import { afterEach, expect, test, vi } from 'vitest';
import { sayTale } from '../src/core/chronicle.ts';
import { createGame } from '../src/core/game.ts';
import type { Pastime, Tale } from '../src/core/types.ts';
import type { Hamlet } from '../src/pastimes/hamlet/rules.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';
import { AT_ONCE, atMost, brief, enough, isLate, isOver, isStale, Kept, LARGE, nextOf, Spoken, Stack, Standing, STORY } from '../src/ui/large.ts';
import { Session } from '../src/ui/session.ts';
import { turnOf } from '../src/ui/worked.ts';
import { MANNERS, play } from './players.ts';

const game = createGame(pastimes, twists, rooms);
/** What is large is there until somebody has read it, what happened first is told first, and little is large. */

test('it stands until somebody who was there for long enough goes on to something else', () => {
  const line = new Standing(0, 10_000);
  const sees = (from: number, to: number) => { for (let t = from; t <= to; t += 500) line.passes(t, true); };
  sees(0, 1000);
  // The press that brought it about says nothing, nor does one before anybody can have read it.
  expect(line.stirs(1000)).toBe(false);
  sees(1000, 9000);
  expect(line.stirs(9000)).toBe(false);
  expect(line.rested).toBe(false);
  sees(9000, 11_500);
  expect(line.rested).toBe(true);
  // Whoever only moves the mouse is given twice as long.
  expect(line.stirs(11_500, 2)).toBe(false);
  expect(line.stirs(11_500)).toBe(true);
  sees(11_500, 21_500);
  expect(line.stirs(21_500, 2)).toBe(true);
});

test('whoever looks up after minutes finds it, and has time to read it', () => {
  const line = new Standing(0, 10_000);
  line.passes(500, true);
  expect(line.stirs(500)).toBe(false);
  line.passes(240_000, true);
  expect(line.stirs(240_000)).toBe(false);
  line.passes(245_000, true);
  expect(line.stirs(245_000)).toBe(false);
  line.passes(251_000, true);
  expect(line.stirs(251_000)).toBe(true);
});

test('whoever gives a sign only now and then, or has been at a sheet meanwhile, has read it in the end as well', () => {
  // Whoever presses something once a minute has been there in between, and is not told the same thing four times over.
  const seldom = new Standing(0, 10_000);
  seldom.passes(60_000, true);
  expect(seldom.stirs(60_000)).toBe(true);
  // Whoever was elsewhere as it came, or for minutes, has had a glance at it.
  for (const line of [new Standing(300_000, 10_000, 0), new Standing(0, 10_000)]) {
    const read = [1, 2, 3].map((i) => { line.passes(i * 300_000 + 300_000, true); return line.stirs(i * 300_000 + 300_000); });
    expect(read).toEqual([false, false, true]);
  }
  const line = new Standing(0, 10_000);
  line.passes(4000, true);
  line.stirs(4000);
  line.passes(8000, true);
  // A minute at a sheet, in which it could not be seen.
  for (let t = 8000; t <= 68_000; t += 5000) {
    line.passes(t, false);
    expect(line.stirs(t)).toBe(false);
  }
  line.passes(71_000, true);
  expect(line.stirs(71_000)).toBe(true);
});

test('behind a sheet nobody reads it', () => {
  const line = new Standing(0, 10_000);
  line.stirs(0);
  line.passes(30_000, false);
  expect(line.stirs(30_000)).toBe(false);
  expect(line.rested).toBe(false);
});

const tale = (kind: string, w: number, p = 'hamlet'): Tale => ({ at: 0, p, kind, d: {}, w, h: 0, card: 0 });
const kinds = (all: readonly Tale[]) => all.map((t) => t.kind);

test('the better of two that wait is told first, what befell somebody first before what befell them later, and what is not worth waiting for is left out', () => {
  const turn = () => 2;
  const all = (some: readonly Tale[]): string[] => { const x = nextOf(some, turn, (t) => t.w >= 12); return x ? [x.next.kind, ...all(x.rest)] : []; };
  const then = (...some: Tale[]) => some.map((t, i) => ({ ...t, at: i }));
  expect(all(then(tale('river', 12), tale('small', 3), tale('went', 14), tale('after', 3)))).toEqual(['went', 'river', 'after']);
  const about = (kind: string, w: number, who: string): Tale => ({ ...tale(kind, w), d: { who } });
  expect(all(then(about('proposes', 12, 'Reed'), tale('river', 13), about('dies', 16, 'Reed'), about('comes', 12, 'Una')))).toEqual(['proposes', 'dies', 'river', 'comes']);
  // Two that were told in one moment are one story, whether or not a hand has brought it about.
  const story = [tale('light', 9), tale('stand round it', 12)];
  expect(all(story)).toEqual(['light', 'stand round it']);
  expect(nextOf(story, () => AT_ONCE, () => true)!.next.kind).toBe('light');
  // Another place has its own order.
  expect(all([tale('cake', 4, 'bazaar'), tale('went', 14)])).toEqual(['went', 'cake']);
  // What nobody is to hear yet waits, and nothing is lost by that.
  const { next, rest } = nextOf([tale('later', 20), tale('now', 4)], (t) => (t.w === 20 ? Infinity : 0), (t) => t.w >= 12)!;
  expect([next.kind, kinds(rest)]).toEqual(['now', ['later']]);
  expect(nextOf([tale('later', 20)], () => Infinity, () => true)).toBeUndefined();
  expect(nextOf([], () => 0, () => true)).toBeUndefined();
});

test('what is to be said at once waits for nothing that came before it, and that is said afterwards', () => {
  const all = [tale('river', 12), tale('talk', 3), tale('won', 5), tale('after', 3)];
  const { next, rest } = nextOf(all, (t) => (t.kind === 'won' ? AT_ONCE : 2), (t) => t.w >= 12)!;
  expect([next.kind, kinds(rest)]).toEqual(['won', ['river', 'after']]);
});

test('what a press has brought about is not talked over by what came of the one before it, and of one press the best is said first', () => {
  // Somebody gives away a goose, with which a sentence comes true, and a moment later the last of three things that somebody else had waited for.
  const [goose, sentence, play] = [tale('goose', 11), tale('sentence', STORY), tale('play', 4)];
  const turn = (answers: readonly Tale[]) => (t: Tale) => (answers.includes(t) ? AT_ONCE : turnOf({ large: false, earned: true, answers: false, help: false, here: true, grave: false, silent: false }));
  const first = nextOf([goose, sentence], turn([goose, sentence]), () => true)!;
  expect(first.next).toBe(sentence);
  const second = nextOf([...first.rest, play], turn([play]), () => true)!;
  expect([second.next, second.rest]).toEqual([play, [goose]]);
});

test('large lines that others have taken the place of are there again one after the other', () => {
  const all = [0, 1, 2].map((i) => ({ i, stands: new Standing(0, 10_000) }));
  const lines = new Stack<(typeof all)[number]>();
  for (const x of all) lines.puts(x);
  expect(lines.takes((x) => x.i === 1)).toEqual([all[1]]);
  expect([lines.top, lines.under, lines.goes(5)]).toEqual([all[2], all[0], all[0]]);
});

test('a large line that another one has taken the place of is there again after it, and has been in nobody’s sight meanwhile', () => {
  const [first, over] = ['first', 'over'].map((name, i) => ({ name, stands: new Standing(i * 1000, 10_000) })) as [{ name: string; stands: Standing }, { name: string; stands: Standing }];
  const lines = new Stack<typeof first>();
  lines.puts(first);
  lines.puts(over);
  expect([lines.top, lines.under]).toEqual([over, first]);
  expect(lines.goes(60_000)).toBe(first);
  expect([lines.top, lines.under, first.stands.rested]).toEqual([first, undefined, false]);
  first.stands.passes(71_000, true);
  expect(first.stands.rested).toBe(true);
  expect(lines.goes(72_000)).toBeUndefined();
  expect(lines.top).toBeUndefined();
});

test('what belongs to a page that somebody has left is taken off, and goes on there with the time that it has had', () => {
  const [mine, theirs] = ['mine', 'theirs'].map((p) => ({ p, stands: new Standing(0, 10_000) })) as [{ p: string; stands: Standing }, { p: string; stands: Standing }];
  const lines = new Stack<typeof mine>();
  lines.puts(mine);
  lines.puts(theirs);
  expect(lines.takes((x) => x.p === 'theirs')).toEqual([theirs]);
  expect([lines.top, lines.under]).toEqual([mine, undefined]);
  lines.puts(theirs);
  expect(lines.takes(() => true)).toEqual([mine, theirs]);
  expect(lines.top).toBeUndefined();
  // Three seconds there, a minute elsewhere, and three more: it goes on standing for whoever stays, and does not call back whoever goes.
  const { stands } = theirs;
  stands.passes(3000, true);
  expect([stands.stirs(3000), stands.read]).toEqual([false, false]);
  stands.passes(63_000, false);
  stands.passes(66_000, true);
  expect([stands.stirs(66_000), stands.read]).toEqual([false, true]);
  // So it is for whoever has only watched for minutes, with their hands in their lap.
  const watched = new Standing(0, 10_000, -100_000);
  watched.passes(120_000, true);
  expect([watched.stirs(120_000), watched.read]).toEqual([false, true]);
});

test('no page opens on a queue: a few large things wait for whoever comes, and of what is only part of a story the latest', () => {
  const kept = (t: Tale) => t.p !== 'ember';
  const left = (...some: Tale[]) => kinds(atMost(some, kept, (t) => t.w));
  expect(left(tale('boots', STORY), tale('home', STORY), tale('more boots', STORY))).toEqual(['more boots']);
  expect(left(tale('one', LARGE), tale('boots', STORY), tale('two', LARGE), tale('three', LARGE), tale('end', 20))).toEqual(['two', 'three', 'end']);
  // Each place has its own, and what is said here is none of that.
  const here = Array.from({ length: 5 }, (_, i) => tale(`here${i}`, 3, 'ember'));
  expect(left(tale('hamlet', STORY), tale('tide', STORY, 'tide'), ...here)).toEqual(['hamlet', 'tide', ...kinds(here)]);
});

test('nobody is called to a page for what they have read already, and what they have left half read waits for them there', () => {
  const heard = new Spoken();
  const say = [() => 'It rains.', () => 'It rains again.'];
  const text = (t: Tale) => say[t.way ?? 0]!();
  const rain = { ...tale('rain', STORY), way: 0 };
  heard.says(rain, text, 0);
  const knows = (some = [say[0]!]) => () => heard.knows(rain, { say: some }, text);
  expect([knows(say)(), knows()()]).toEqual([false, true]);
  const kept = new Kept();
  expect([kept.takes(rain, knows()), kept.has(rain)]).toEqual([false, false]);
  // It had been put on the page, and they went before they had read it.
  const begun = { text: 'It rains.', stands: new Standing(0, 10_000) };
  kept.keeps(rain, begun);
  expect([kept.takes(rain, knows()), kept.begun(rain)]).toEqual([true, begun]);
  // Once it has been read it calls nobody any more, also where it is told again as something that may have been missed.
  kept.reads(rain);
  expect([kept.takes(rain, () => false), kept.takes({ ...rain }, () => false), kept.takes({ ...rain, at: rain.at + 1 }, () => false), kept.takes({ ...rain, d: { who: 'Una' } }, () => false)]).toEqual([false, false, true, true]);
});

test('nothing is said twice in the same words, and what has several is said in others', () => {
  const heard = new Spoken();
  const say = [() => 'It rains.', () => 'It rains again.'];
  const text = (t: Tale) => say[t.way ?? 0]!();
  const told = { ...tale('rain', 5), way: 1 };
  const said = Array.from({ length: 3 }, (_, i) => { const t = heard.fresh(told, { say }, text); if (t) heard.says(t, text, i); return t && text(t); });
  expect(said).toEqual(['It rains again.', 'It rains.', undefined]);
  // Which of them is so on this occasion only the place can say.
  const some = [say[0]!, Object.assign(say[1]!, { fits: () => true })];
  heard.forget();
  heard.says(told, text, 9);
  expect(heard.fresh(told, { say: some }, text)).toBeUndefined();
  // What was said with nobody there nobody has heard.
  heard.unsays(10);
  expect(heard.fresh(told, { say: some }, text)).toBeUndefined();
  heard.unsays(9);
  expect(heard.fresh(told, { say: some }, text)).toBe(told);
});

test('a joke that has been heard is not told again about somebody else while there is another', () => {
  const heard = new Spoken();
  const say = [(d: Tale['d']) => `${d.who} is in the hat.`, (d: Tale['d']) => `The hat is on ${d.who}.`, (d: Tale['d']) => `${d.who} has no hat.`];
  const text = (t: Tale) => say[t.way ?? 0]!(t.d);
  // The place has told all of them in the same way.
  const said = ['Una', 'Kit', 'Oda', 'Wick'].map((who, i) => { const t = heard.fresh({ ...tale('hat', 5), d: { who }, way: 1 }, { say }, text)!; heard.says(t, text, i); return text(t); });
  expect(said).toEqual(['The hat is on Una.', 'Kit has no hat.', 'Oda is in the hat.', 'The hat is on Wick.']);
});

/** A life in which the Chronicle is written beforehand, and a place in which it rains. */
function written() {
  const say = [() => 'It was a duck, Kit says, and it was too late to show anybody.', () => 'Kit has seen it, and it was a duck.'];
  const heard = new Spoken();
  const chronicle = game.pastimes.get('foretold')!.tales;
  const text = (t: Tale) => (t.p === 'foretold' ? sayTale(t, game.pastimes) : say[t.way ?? 0]!());
  const duck = { ...tale('duck', 5), way: 0 };
  const of = (kind: string, d: Tale['d'] = {}): Tale => ({ ...tale(kind, 5, 'foretold'), d: { text: say[0]!(), ...d }, way: 0 });
  /** What is said of it, if anything is. */
  const says = (t: Tale) => {
    const spec = t.p === 'foretold' ? chronicle[t.kind]! : { say };
    const come = heard.comes(t, spec, text);
    const as = come === undefined ? heard.fresh(t, spec, text) : undefined;
    if (as || come) heard.says(t, text, 0, as);
    return come ?? (as && text(as));
  };
  return { heard, duck, of, says };
}

test('a sentence that has been read does not come back, whether it was coming, has come or has been crossed out', () => {
  const { duck, of, says } = written();
  expect(says(duck)).toMatch(/^It was a duck/);
  for (const again of [of('soon'), of('first'), of('crossed', { did: 'hush' }), of('crossed', { did: 'hush', bad: 1 })]) expect(says(again), again.kind).toBeUndefined();
  // In other words it is another sentence.
  expect(says({ ...duck, way: 1 })).toMatch(/^Kit has seen it/);
});

test('what was said to be coming is only said to have come, and named by its first words where it has been crossed out', () => {
  const { of, duck, says } = written();
  expect(says(of('soon'))).toMatch(/^Before long: “It was a duck/);
  expect(says({ ...duck, way: 1 })).toBe('As it was written: “It was a duck, Kit says …” That is so now.');
  const other = written();
  other.says(of('soon'));
  expect(other.says(of('crossed', { did: 'hush' }))).toBe('Crossed out: “It was a duck, Kit says …” You had to hush.');
  expect(other.says(of('crossed', { did: 'hush', bad: 1 }))).toBeUndefined();
});

test('whoever is cut short in the middle of what they say is quoted to the end', () => {
  expect(brief('“There is a post at the Edge,” says Una. “Somebody ought to see.”')).toBe('“There is a post at the …”');
  expect(brief('“Fire.” The fire nods, and goes on nodding.')).toBe('“Fire.” The fire nods, and goes …');
  expect(brief('It nods at everything.')).toBe('It nods at everything.');
});

test('of what nobody had read only trouble is crossed out before their eyes', () => {
  const { of, says } = written();
  expect(says(of('crossed', { did: 'hush' }))).toBeUndefined();
  expect(says(of('crossed', { did: 'hush', bad: 1 }))).toMatch(/It was a duck, Kit says, and it was too late to show anybody/);
});

test('what has waited for minutes is said to be a while ago, and then not at all, unless it is known to be so still', () => {
  const [plain, asks] = [{}, { so: () => true }];
  expect([30, 120, 200].map((age) => [isLate(age, plain), isStale(age, plain, false), isStale(age, plain, true)])).toEqual([[false, false, false], [true, false, false], [true, true, false]]);
  expect(isStale(700, plain, true)).toBe(true);
  expect([isLate(700, asks), isStale(700, asks, false)]).toEqual([false, false]);
});

test('however many large things wait to be read, small ones are still told beside them, and only the least of those are left out', () => {
  const large = Array.from({ length: 6 }, (_, i) => tale(`large${i}`, LARGE));
  const small = [tale('dies', 5), tale('born', 4), tale('talk', 2), tale('coughs', 3)];
  const left = enough([...large, ...small], (t) => t.w >= LARGE, (t) => t.w);
  expect(kinds(left)).toEqual([...kinds(large), 'dies', 'born', 'coughs']);
  // While one of the large ones stands there the others have no turn.
  expect(nextOf(left, (t) => (t.w >= LARGE ? Infinity : -t.w), (t) => t.w >= 12)!.next.kind).toBe('dies');
});

test('what has been answered is not asked any more', () => {
  const { tales } = pastimes.find((p) => p.id === 'hamlet')!;
  const life = play(createGame(pastimes, twists, rooms), MANNERS[0]!, 1, { now: 1300 }).life;
  const s = structuredClone(life.pastimes.hamlet!.s) as Hamlet;
  Object.assign(s, { waits: 'road', holder: 1, word: { who: 7, given: false, till: 99 } });
  const asked = ['holds', 'outside', 'overdue', 'word-asked'];
  expect(asked.map((x) => tales[x]!.stays!(s))).toEqual(asked.map(() => true));
  Object.assign(s, { waits: '', holder: 0, soul: '', word: { ...s.word, given: true } });
  expect(asked.map((x) => tales[x]!.stays!(s))).toEqual(asked.map(() => false));
});

test('what has stopped being so while it waited is not said, whatever it was told with', () => {
  const tales: Pastime<string[]>['tales'] = {
    lost: { say: [(d) => `Nobody knows ${d.what}.`], so: (s, d) => !s.includes(String(d.what)) },
    asks: { say: [() => 'What is that?'], stays: (s) => s.length === 0 },
    fell: { say: [() => 'It fell.'] },
  };
  const over = (kind: string, known: string[]) => isOver({ kind, d: { what: 'letters' } }, { tales } as Pick<Pastime, 'tales'>, known);
  expect(['lost', 'asks', 'fell'].map((x) => over(x, []))).toEqual([false, false, false]);
  expect(['lost', 'asks', 'fell'].map((x) => over(x, ['letters']))).toEqual([true, true, false]);
  expect(over('lost', ['candles'])).toBe(false);
});

test('a handful of things in an hour are large', () => {
  const game = createGame(pastimes, twists, rooms);
  const large = new Map<string, number>();
  const step = game.step.bind(game);
  Object.defineProperty(game, 'step', { value: (...[life, input, witness]: Parameters<typeof step>) => {
    const next = step(life, input, witness);
    for (const t of next.lately) if (t.w >= LARGE && !t.quiet) large.set(`${t.p}.${t.kind} ${t.at}`, t.at);
    return next;
  } });
  play(game, MANNERS[0]!, 1, { now: 3600 });
  expect(large.size).toBeGreaterThanOrEqual(6);
  // This player had 15 before anybody asked them for a night, and 16 since: what they press meanwhile moves the rest. Others with other seeds had 16 without it.
  expect(large.size).toBeLessThanOrEqual(16);
  expect([...large.keys()].some((x) => x.startsWith('hamlet.found-road'))).toBe(true);
});

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });
test('what is large can be read again, whether a hand has brought it about, a habit or nobody', () => {
  const says = (...all: string[]) => Object.fromEntries(all.map((x) => [x, { say: [() => x] }]));
  const bell: Pastime<{ n: number }> = {
    id: 'bell', no: 1, name: 'Bell', v: 1, begin: () => ({ n: 0 }), signals: {}, senses: {}, tales: says('struck', 'rung', 'fell', 'creaks'),
    beat(s, ctx) {
      if (++s.n === 2) ctx.tell('fell', LARGE);
      if (s.n === 3) ctx.tell('creaks', LARGE - 1);
      return 1;
    },
    deeds: Object.fromEntries((['struck', 'rung'] as const).map((x) => [x, { say: x, can: () => true, act: (_, __, ctx) => (ctx.tell(x, x === 'struck' ? LARGE : LARGE - 1), true) }])),
  };
  vi.useFakeTimers({ now: 1e12 });
  vi.stubGlobal('localStorage', { getItem: () => null, setItem() {} });
  const session = new Session(createGame([bell as Pastime]));
  for (const key of ['struck', 'rung']) session.send({ do: 'deed', p: 'bell', key });
  for (let i = 0; i < 4; i++) session.send({ do: 'pass', to: session.life.now + 1, here: true, at: 'bell' });
  expect(session.earned.map((t) => t.kind)).toEqual(['struck', 'rung', 'fell']);
});
