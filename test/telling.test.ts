import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { gist, moments, sayTale } from '../src/core/chronicle.ts';
import { createGame } from '../src/core/game.ts';
import { read, write } from '../src/core/save.ts';
import type { Life, Pastime, Story, Tale } from '../src/core/types.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';
import { forGood, howNow, isFound, plain, sayLine, tell, tellBy, tellingOf, type Line, type Teller } from '../src/twists/telling.ts';
import { inSight } from '../src/ui/telling.ts';
import { took } from './speed.ts';

/** A road by which things come at their own times, most of them often, and a habit that waves at some. */
const road = {
  id: 'road', no: 1, name: 'Road', v: 1,
  begin: () => ({ n: 0 }),
  beat(s, ctx) {
    s.n += 1;
    ctx.tell('cart', 3);
    if (s.n % 10 === 0) ctx.tell('rain', 6);
    if (s.n % 200 === 50) ctx.tell('king', 9, { who: 'Oda' });
    if (s.n % 200 === 60) ctx.tell('wheel', 7);
    if (s.n > 400 && s.n % 4 === 0) ctx.tell('mud', 5);
    if (s.n % 20 === 0) ctx.signal('dog');
    return 60;
  },
  signals: { dog: { say: 'there is a dog' }, never: { say: 'it is never' } },
  senses: {},
  deeds: { wave: { say: 'wave', answers: 'dog', can: () => true, act: (_, __, ctx) => (ctx.tell('waved', 1), true) } },
  tales: {
    cart: { many: 'carts', say: [() => 'A cart has gone by.'] }, rain: { many: 'showers', say: [() => 'It rains. The road does not mind.'] },
    king: { say: [(d) => `${d.who} has gone by, who is a king. Nobody waved.`] }, waved: { many: 'waves', say: [() => 'You waved.'] },
    wheel: { bad: true, say: [() => 'A wheel has come off. It went on by itself.'] }, mud: { bad: true, many: 'carts in the mud', say: [() => 'One is stuck in the mud.'] },
  },
} satisfies Pastime<{ n: number }>;
const game = createGame([road as unknown as Pastime], [], [rooms.at(-1)!]);
const HOUR = 3600;

const teller = (when: Teller['when'], ifs: [Teller['ifs'][number]['about'], string, true?][], ...dos: Teller['dos']): Teller =>
  ({ id: 2, on: true, when, ifs: ifs.map(([about, v, not]) => ({ about, v, ...(not && { not }) })), dos });
/** Three hours and twenty minutes with nobody there, so often, with a habit that waves and one that nothing calls. */
function nights(n: number, by = game): Life {
  let l = by.step(by.begin(1), { do: 'pass', to: 0, here: true });
  l = { ...l, ennui: 100, wonder: 1000, firsts: { ...l.firsts, 'signal:road.dog': 0, 'signal:road.never': 0, 'deed:road.wave': 0 } };
  for (const key of ['dog', 'never']) l = by.step(l, { do: 'write', habit: { name: key, when: { p: 'road', key }, ifs: [], dos: [{ p: 'road', key: 'wave', args: {} }] } });
  for (let i = 0; i < n; i++) l = by.step(by.step(by.step(l, { do: 'leave' }), { do: 'pass', to: l.now + 200 * 60 }), { do: 'return' });
  return l;
}
const told = (l: Life, ...tellers: Teller[]) => tellBy(game.pastimes, l, l.past.at(-1)!, tellers);
const say = (lines: readonly Line[]) => lines.map((x) => sayLine(game.pastimes, x));
const kinds = (lines: readonly Line[]) => lines.map((x) => x.t.kind);
const one = nights(1);

test('what happened only once can come first, and in a few words', () => {
  expect(kinds(told(one, plain()).lines)).toContain('king');
  expect(say(told(one, plain(), teller('any', [['often', '1']], 'first', 'short')).lines).slice(0, 2)).toEqual(['Oda has gone by, who is a king.', 'A wheel has come off.']);
  expect(say(told(one, teller('any', [['what', 'road.cart']], 'short')).lines)).toEqual(['200 carts.']);
  expect(say(told(one, teller('wrong', [], 'say')).lines)).toEqual(['A wheel has come off. It went on by itself.']);
});

test('where two of them disagree the last is right, and the last who wants something first has it first', () => {
  const [rain, king] = ['road.rain', 'road.king'].map((k) => teller('any', [['what', k]], 'first'));
  expect(kinds(told(one, plain(), rain!, king!).lines).slice(0, 2)).toEqual(['king', 'rain']);
  expect(kinds(told(one, plain(), king!, rain!).lines).slice(0, 2)).toEqual(['rain', 'king']);
  expect(kinds(told(one, plain(), king!, teller('any', [['what', 'road.king']], 'count')).lines)).not.toContain('king');
  expect(told(one, plain(), { ...king!, on: false })).toEqual(told(one, plain()));
});

test('whatever is not said is still there to be read, what went wrong first', () => {
  const all = Object.keys(one.past.at(-1)!.counts).map((k) => k.split('.')[1]);
  for (const tellers of [[plain()], [], [teller('any', [], 'say')], [plain(), teller('wrong', [], 'count')]]) {
    const { lines, rest } = told(one, ...tellers);
    expect([...kinds(lines), ...kinds(rest)].sort()).toEqual([...all].sort());
  }
  const { lines, rest } = told(one, plain(), teller('wrong', [], 'count'));
  expect(kinds(lines)).not.toContain('wheel');
  expect(kinds(rest)[0]).toBe('wheel');
  expect(told(one).lines).toEqual([]);
});

test('one night is held against the other', () => {
  const worse = teller('any', [['often', 'more']], 'first', 'short');
  const three = nights(3);
  expect(say(told(three, worse).lines)).toEqual(['50 carts in the mud. None the night before.']);
  // There was no night before the first.
  expect(told(one, worse).lines).toEqual([]);
});

test('what never happened the night before counts as more, however seldom it was', () => {
  const [old] = nights(1).past.slice(-1);
  const { 'road.king': _, ...counts } = old!.counts;
  const two = nights(2);
  const without = { ...two, past: two.past.map((x) => (x.from === old!.from ? { ...x, counts } : x)) };
  expect(say(told(without, teller('any', [['often', 'more']], 'say')).lines)).toEqual(['Oda has gone by, who is a king. Nobody waved.']);
});

test('a night that is over is told as it was told then, whatever is said of the next', () => {
  const rain = [teller('any', [['what', 'road.rain']], 'say')];
  const king = [teller('any', [['what', 'road.king']], 'say')];
  const by = (l: Life, tellers: Teller[]): Life => ({ ...l, pastimes: { ...l.pastimes, telling: { ...l.pastimes.telling!, s: { ...tellingOf(l)!, tellers } } } });
  const away = (l: Life) => game.step(game.step(game.step(l, { do: 'leave' }), { do: 'pass', to: l.now + 200 * 60 }), { do: 'return' });
  const first = by(one, rain);
  // The last one is told anew when somebody has another card written.
  expect(kinds(tell(game.pastimes, by(first, king), one.past.at(-1)!).lines)).toEqual(['king']);
  const later = by(away(first), king);
  expect(kinds(tell(game.pastimes, later, later.past.at(-1)!).lines)).toEqual(['king']);
  const { lines, rest } = tell(game.pastimes, later, one.past.at(-1)!);
  expect(kinds(lines)).toEqual(['rain']);
  expect(kinds(rest)).toContain('wheel');
});

test('a habit says how it did, also one that nothing has asked for', () => {
  expect(say(told(one, teller('habit', [], 'say')).lines).sort()).toEqual(['Nothing has asked “Never” for anything.', '“Dog” was called 10 times, and did what it does.'].map((x) => x.replace('Never', 'never').replace('Dog', 'dog')).sort());
  expect(say(told(one, teller('habit', [['often', '0']], 'short')).lines)).toEqual(['“never”: nothing asked for it.']);
  expect(told(one, teller('habit', [['by', String(one.habits[0]!.id)]], 'say')).lines).toHaveLength(1);
  expect(kinds(told(one, plain()).lines)).not.toContain('account');
});

test('who did it, and whether anybody was there, can be asked', () => {
  expect(kinds(told(one, teller('any', [['by', 'any']], 'say')).lines)).toEqual(['waved']);
  expect(told(one, teller('any', [['by', String(one.habits[1]!.id)]], 'say')).lines).toEqual([]);
  expect(told(one, teller('any', [['you', 'there']], 'say')).lines).toEqual([]);
  const tale = { ...one.past.at(-1)!.best[0]!, kind: 'king', w: 9 };
  const by = (...tellers: Teller[]) => howNow(game.pastimes, { ...one, pastimes: { ...one.pastimes, telling: { ...one.pastimes.telling!, s: { ...tellingOf(one)!, tellers } } } }, tale);
  expect(by(plain())).toEqual({ say: true });
  expect(by(plain(), teller('any', [['you', 'there']], 'count')).say).toBe(false);
  expect(by(plain(), teller('any', [['you', 'gone']], 'count')).say).toBe(true);
});

const all = createGame(pastimes, twists, rooms);
const save = (name: string) => read(readFileSync(new URL(`./saves/${name}.json`, import.meta.url), 'utf8'), all.pastimes).life;

test.each(['v1', 'v3-pastime-2', 'v4-finished', 'v4-pastime-5', 'v5-own', 'v5-second-life'])('in the save %s a night is told as ever until a card says otherwise', (name) => {
  let l = all.step(save(name), { do: 'pass', to: save(name).now, here: true });
  l = all.step(all.step(all.step(l, { do: 'leave' }), { do: 'pass', to: l.now + 8 * HOUR }), { do: 'return' });
  const story = l.past.at(-1)!;
  const here = l.deal.findLast((id) => (l.pastimes[id]?.opened ?? Infinity) < story.to);
  const never = teller('any', [['what', 'x.y']], 'first');
  // Whoever had it told in their own way before a night began with its news still has it told so, but for what it begins with.
  const old: Life = { ...l, pastimes: { ...l.pastimes, telling: { ...l.pastimes.telling!, s: { ...tellingOf(l)!, old: true } } } };
  expect(kinds(tellBy(all.pastimes, old, story, [plain(), never]).lines).sort()).toEqual(moments(story, here).map((t) => t.kind).sort());
  // A card that is never answered changes nothing in it.
  expect(tellBy(all.pastimes, l, story, [plain(), never]).lines.map((x) => x.t)).toEqual(tellBy(all.pastimes, l, story, [plain()]).lines.map((x) => x.t));
});

test.each(['v4-finished', 'v5-own'])('in the save %s no two nights begin with the same line, also where a card has asked for a place first', (name) => {
  const hamlet = [plain(), teller('any', [['at', 'hamlet']], 'first')];
  let l = all.step(save(name), { do: 'pass', to: save(name).now, here: true });
  l = { ...l, pastimes: { ...l.pastimes, telling: { ...l.pastimes.telling!, s: { ...tellingOf(l)!, old: true, tellers: hamlet } } } };
  let last = '';
  for (let night = 0; night < 6; night++) {
    l = all.step(all.step(all.step(l, { do: 'leave' }), { do: 'pass', to: l.now + 8 * HOUR }), { do: 'return' });
    const [first] = tell(all.pastimes, l, l.past.at(-1)!).lines;
    expect(first!.t.p).toBe('hamlet');
    expect(gist(first!.t, all.pastimes)).not.toBe(last);
    last = gist(first!.t, all.pastimes);
    l = all.step(l, { do: 'pass', to: l.now + 300, here: true });
  }
});

test('a life with forty stories behind it is told at once, also where nobody has taken note of how the old ones were told', () => {
  let l = all.step(save('v7-finished'), { do: 'pass', to: save('v7-finished').now, here: true });
  for (let night = 0; night < 21; night++) {
    l = all.step(all.step(all.step(l, { do: 'leave' }), { do: 'pass', to: l.now + 8 * HOUR }), { do: 'return' });
    l = all.step(l, { do: 'pass', to: l.now + 300, here: true });
  }
  expect(l.past).toHaveLength(40);
  // A hundredth of a second each, where telling every night twice for the one after it would take minutes.
  expect(took('eight stories of a life with forty', 2000, () => {
    for (const story of l.past.slice(-8)) tell(all.pastimes, l, story);
    const { telling: _, ...others } = l.pastimes;
    all.step({ ...l, pastimes: others }, { do: 'pass', to: l.now + 1, here: true });
  }, 3)).toBeLessThan(2000);
});

const deed = (l: Life, key: string, args = {}) => all.step(l, { do: 'deed', p: 'telling', key, args });
const there = (l: Life, minutes: number) => {
  for (let i = 0; i < minutes * 6; i++) l = all.step(l, { do: 'pass', to: l.now + 10, here: true });
  return l;
};

test('it is found after the first thing had too little to do, in company, and is then told how', () => {
  const start = all.step(save('v4-finished'), { do: 'pass', to: save('v4-finished').now, here: true });
  expect(isFound(tellingOf(there(start, 5)))).toBe(false);
  const bored = { ...start, firsts: { ...start.firsts, 'rule:own.deed4': start.now } };
  expect(isFound(tellingOf(all.step(bored, { do: 'pass', to: bored.now + 8 * HOUR })))).toBe(false);
  const found = there(bored, 17);
  expect(isFound(tellingOf(found))).toBe(true);
  expect(deed(found, 'tell', { all: '[]' })).toBe(found);

  let l = deed(found, 'ask');
  expect(l.lately.at(-1)).toMatchObject({ p: 'telling', kind: 'asked' });
  const tells = (...tellers: Teller[]) => { l = deed(l, 'tell', { all: JSON.stringify(tellers) }); return l.lately.at(-1)!.kind; };
  expect(tells(plain(), teller('any', [], 'short'))).toBe('short');
  // It speaks of what has just been done, and not of what was done before.
  const said = () => Object.entries(l.story.counts).filter(([k]) => k.startsWith('telling.')).reduce((sum, [, n]) => sum + n, 0);
  const n = said();
  tells(plain(), teller('any', [], 'short', 'first'));
  expect(said()).toBe(n);
  expect(tells({ ...plain(), on: false }, teller('any', [], 'short', 'first'))).toBe('resting');
  expect(tells()).toBe('none');
  expect(tells(plain())).toBe('plain');
  // It says nothing twice.
  l = deed(l, 'tell', { all: '[]' });
  expect(tellingOf(l)!.tellers).toEqual([]);
  expect(l.story.counts['telling.none']).toBe(1);
});

test('a save from before it opens as it was, and what is told of the night after that is the same', () => {
  for (const name of ['v1', 'v5-own', 'v5-second-life']) {
    const without = createGame(pastimes, twists, rooms.slice(0, -1));
    const old = save(name);
    const now = all.step(old, { do: 'pass', to: old.now, here: true });
    const { telling: added, ...rest } = now.pastimes;
    expect(added!.s).toMatchObject({ tellers: [plain()], asked: false });
    expect({ ...now, pastimes: rest }).toEqual(without.step(old, { do: 'pass', to: old.now, here: true }));
    expect(all.offers(now)).toEqual(without.offers(without.step(old, { do: 'pass', to: old.now, here: true })));
    expect(read(write({ wall: 0, life: now }), all.pastimes).life).toEqual(now);
  }
});

test('what went wrong before anybody wrote it down is still to be read, whatever the cards say now', () => {
  const l = all.step(save('v4-finished'), { do: 'pass', to: save('v4-finished').now, here: true });
  const s = structuredClone(l);
  Object.assign(tellingOf(s)!, { asked: true, tellers: [plain(), teller('wrong', [], 'count')] });
  for (const story of l.past.filter((x) => x.best.length > 0)) {
    const { lines, rest } = tell(all.pastimes, s, story);
    const had = moments(story, l.deal.findLast((id) => (l.pastimes[id]?.opened ?? Infinity) < story.to)).map((t) => t.kind);
    for (const kind of had) expect([...kinds(lines), ...kinds(rest)]).toContain(kind);
    // Only the last of them is told anew.
    if (story !== l.past.at(-1)) expect(kinds(lines)).toEqual(had);
  }
});

/** An absence of eight hours, and somebody back from it. */
const night = (l: Life): Life => all.step(all.step(all.step(l, { do: 'leave' }), { do: 'pass', to: l.now + 8 * HOUR }), { do: 'return' });
const hereIn = (l: Life, story: Story) => l.deal.findLast((id) => (l.pastimes[id]?.opened ?? Infinity) < story.to);

test.each(['v4-finished', 'v6-last-night', 'v5-own', 'v5-second-life'])('the first night of the save %s, and one after a visit of no length, are told as they were at first', (name) => {
  // Whoever closes the page over the morning has been there for no time at all.
  let l = night(save(name));
  const said = () => tell(all.pastimes, l, l.past.at(-1)!).lines;
  const nightly = [[l.past.at(-1)!, said()] as const];
  for (const visit of [1, 0]) {
    if (visit > 0) l = all.step(l, { do: 'pass', to: l.now + 1, here: true });
    l = night(l);
    nightly.push([l.past.at(-1)!, said()]);
  }
  l = all.step(l, { do: 'pass', to: l.now + 1, here: true });
  for (const [story, lines] of nightly) expect(tell(all.pastimes, l, story).lines).toEqual(lines);
});

const MORNINGS = ['v3-pastime-2', 'v4-finished', 'v5-own', 'v5-second-life', 'v6-three-finished', 'v7-finished'];
/** Four mornings of a save, each after a night that followed ten minutes of company: how they are told, and how they were before anybody could say how. */
const lived = new Map<string, { l: Life; lines: readonly Line[]; was: readonly Tale[] }[]>();
function mornings(name: string) {
  const old = lived.get(name);
  if (old) return old;
  let l = save(name);
  const four = [0, 1, 2, 3].map(() => {
    l = night(there(l, 10));
    const story = l.past.at(-1)!;
    return { l, lines: tell(all.pastimes, l, story).lines, was: moments(story, hereIn(l, story)) };
  });
  lived.set(name, four);
  return four;
}
test.each(MORNINGS)('morning after morning in the save %s begins with its news and says nothing twice', (name) => {
  let before: readonly Line[] = [];
  for (const [i, { l, lines, was }] of mornings(name).entries()) {
    expect(lines.length).toBeLessThanOrEqual(was.length);
    // Nor what was said the evening before.
    for (const x of lines) if (i > 0 && l.past.at(-2)!.best.some((y) => gist(y, all.pastimes) === gist(x.t, all.pastimes))) expect(x).toMatchObject({ again: true });
    if (i > 0) for (const x of lines) if (before.some((y) => gist(y.t, all.pastimes) === gist(x.t, all.pastimes))) expect(x).toMatchObject({ again: true, short: true });
    // Whoever has just come back can do something about what a habit got wrong, so it does not stand below what went as always.
    if (i > 0) {
      const wrong = lines.map((x) => x.t.h > 0 && all.pastimes.get(x.t.p)!.tales[x.t.kind]!.bad === true);
      const old = l.past.at(-3)!;
      const usual = lines.findIndex((x, k) => !wrong[k] && (old.counts[`${x.t.p}.${x.t.kind}`] ?? 0) >= x.n);
      if (usual >= 0) expect(wrong.slice(usual)).not.toContain(true);
    }
    before = lines;
  }
});
test('all these mornings together are no longer than they were', () => {
  // Of one save it hangs on what its four nights bring: with other chances the same one comes to anything between four fifths and six fifths.
  const four = MORNINGS.flatMap(mornings);
  const now = four.reduce((n, { lines }) => n + lines.reduce((k, x) => k + sayLine(all.pastimes, x).length, 0), 0);
  const was = four.reduce((n, x) => n + x.was.reduce((k, t) => k + sayTale(t, all.pastimes).length, 0), 0);
  expect(now / was).toBeLessThan(1.1);
});

test('what was not so the night before comes first, and what was told already waits or is counted', () => {
  // From the third night on carts get stuck in the mud, and a king goes by every night.
  const l = nights(3);
  const [second, third] = [l.past.at(-3)!, l.past.at(-1)!].map((story) => tell(game.pastimes, l, story).lines);
  expect(say(third!)[0]).toBe('One is stuck in the mud. 50 times. None the night before.');
  // The king and the wheel were told of the night before that, in the words they always have.
  expect(kinds(second!)).not.toEqual(kinds(third!));
  for (const x of third!) expect(kinds(second!)).not.toContain(x.t.kind);
});

test('what was told the night before does not come back because there are other words for it', () => {
  const [king, wheel] = [road.tales.king, road.tales.wheel];
  const tales = {
    ...road.tales,
    king: { say: [...king.say, (d: { who?: unknown }) => `That was ${d.who}, in a crown.`, (d: { who?: unknown }) => `${d.who} was here, and is a king.`] },
    wheel: { ...wheel, say: [...wheel.say, () => 'There goes a wheel.', () => 'A cart sits down. Its wheel does not.'] },
  };
  const by = createGame([{ ...road, tales } as unknown as Pastime], [], [rooms.at(-1)!]);
  const l = nights(3, by);
  const stories = [l.past.at(-3)!, l.past.at(-1)!];
  const words = stories.map((x) => x.best.filter((t) => t.kind === 'king').map((t) => sayTale(t, by.pastimes)));
  expect(words[0]).not.toEqual(words[1]);
  const [second, third] = stories.map((x) => tell(by.pastimes, l, x).lines);
  for (const x of third!) expect(kinds(second!)).not.toContain(x.t.kind);
});

test('a line that was told on one of the last three mornings is not told again as long as there is another, whatever a card would have first', () => {
  const first = teller('any', [['at', 'road']], 'first');
  const by = (l: Life): Life => ({ ...l, pastimes: { ...l.pastimes, telling: { ...l.pastimes.telling!, s: { ...tellingOf(l)!, tellers: [first] } } } });
  /** Every night a line of its own, and one that is worth more and comes on the first and the third. */
  const tales = { ...road.tales, ...Object.fromEntries([1, 2, 3, 4, 5, 6].map((n) => [`bird${n}`, { say: [(d: { night?: unknown }) => `Bird number ${n} of the ${d.night}th night.`] }])) };
  const beat = (s: { n: number }, ctx: Parameters<typeof road.beat>[1]) => {
    s.n += 1;
    const night = Math.floor((s.n - 1) / 200);
    if (s.n % 200 === 50 && night % 2 === 0) ctx.tell('king', 9, { who: 'Oda' });
    // More than there is room for.
    if (s.n % 200 === 60) for (const k of [1, 2, 3, 4, 5]) ctx.tell(`bird${((night + k) % 6) + 1}`, 4, { night });
    return 60;
  };
  const birds = createGame([{ ...road, beat, tales } as unknown as Pastime], [], [rooms.at(-1)!]);
  let l = by(birds.step(birds.begin(1), { do: 'pass', to: 0, here: true }));
  const mornings: string[][] = [];
  for (let i = 0; i < 3; i++) {
    l = birds.step(birds.step(birds.step(l, { do: 'leave' }), { do: 'pass', to: l.now + 200 * 60 }), { do: 'return' });
    mornings.push(kinds(tell(birds.pastimes, l, l.past.at(-1)!).lines));
  }
  expect(mornings[0]).toContain('king');
  expect(mornings[2]![0]).not.toBe('king');
  // What one teller wants first is told in the order in which it happened.
  expect(mornings[0]![0]).toBe('king');
});

test('what is there for the first time and stays is known apart from what is over, and only in the night in which it came', () => {
  type Road = { n: number };
  const tales = { ...road.tales, king: { ...road.tales.king, stays: (s: Road) => s.n > 100 }, wheel: { ...road.tales.wheel, stays: () => true }, rain: { ...road.tales.rain, stays: () => false } };
  const by = createGame([{ ...road, tales } as unknown as Pastime], [], [rooms.at(-1)!]);
  const [first, second] = [nights(1, by), nights(2, by)];
  const good = (l: Life, most = 9) => forGood(by.pastimes, l, l.past.at(-1)!, most).map((t) => t.kind);
  expect(good(first)).toEqual(['king', 'wheel']);
  expect(good(first, 1)).toEqual(['king']);
  expect(good(second)).toEqual([]);
});

test('whoever has cards of their own in an old save keeps their way of telling it', () => {
  const l = all.step(save('v5-own'), { do: 'pass', to: save('v5-own').now, here: true });
  const from = (tellers: Teller[]) => {
    const old = JSON.parse(write({ wall: 0, life: l })) as { life: Life };
    old.life.pastimes.telling = { ...old.life.pastimes.telling!, v: 1, s: { ...tellingOf(old.life)!, tellers } };
    return tellingOf(read(JSON.stringify(old), all.pastimes).life)!;
  };
  expect(from([plain(), teller('wrong', [], 'first')])).toMatchObject({ old: true, tellers: [{ id: 1 }, { when: 'wrong' }] });
  expect(from([plain()]).old).toBeUndefined();
});

test('a night in a life that has the room has something to say', () => {
  const l = nights(2);
  expect(tell(game.pastimes, l, l.past[1]!).lines).not.toEqual([]);
});

test('nothing that happened is left out without a word, in no story of any save', () => {
  for (const name of ['v1', 'v4-finished', 'v5-own', 'v5-pastime-2', 'v5-second-life', 'v6-last-night', 'v6-three-finished']) {
    let l = all.step(save(name), { do: 'pass', to: save(name).now, here: true });
    for (let i = 0; i < 2; i++) l = all.step(night(l), { do: 'pass', to: l.now + 8 * HOUR + 30, here: true });
    const s = structuredClone(l);
    Object.assign(tellingOf(s)!, { asked: true, tellers: [plain(), teller('any', [['by', 'any']], 'count')] });
    for (const story of [...s.past, s.story]) {
      const { lines, rest, gaps } = tell(all.pastimes, s, story);
      const n = new Map<string, number>();
      for (const x of [...lines, ...rest]) if (x.t.kind !== 'account') n.set(`${x.t.p}.${x.t.kind}`, (n.get(`${x.t.p}.${x.t.kind}`) ?? 0) + x.n);
      const missing = Object.entries(story.counts).filter(([kind, times]) => n.get(kind) !== times);
      expect(missing.length > 0, `${name}, from ${story.from}: ${missing.slice(0, 5).join(' ')}`).toBe(gaps);
      for (const [kind, times] of missing) expect(n.get(kind) ?? 0, kind).toBeLessThan(times);
      // What happened in the night after a visit of no length is not told of the visit.
      expect([...n.keys()].filter((kind) => !(kind in story.counts))).toEqual([]);
    }
  }
});

test('what one habit did stays unsaid in a night that is over, where another did the same and is spoken of', () => {
  let l = nights(0);
  l = game.step({ ...l, ennui: 100 }, { do: 'write', habit: { name: 'too', when: { p: 'road', key: 'dog' }, ifs: [], dos: [{ p: 'road', key: 'wave', args: {} }] } });
  l = structuredClone(l);
  tellingOf(l)!.tellers = [teller('any', [['by', String(l.habits[0]!.id)]], 'say')];
  const away = () => { l = game.step(game.step(game.step(l, { do: 'leave' }), { do: 'pass', to: l.now + 200 * 60 }), { do: 'return' }); };
  away();
  const waves = (of: 'lines' | 'rest') => tell(game.pastimes, l, l.past[1]!)[of].filter((x) => x.t.kind === 'waved').map((x) => [x.t.h, x.n]);
  const [first, , third] = l.habits.map((h) => h.id);
  const had = [waves('lines'), waves('rest')];
  expect(had).toEqual([[[first, 10]], [[third, 10]]]);
  away();
  expect([waves('lines'), waves('rest')]).toEqual(had);
  // Whoever is spoken of now, it was the first one then, and the other was left out.
  l = structuredClone(l);
  tellingOf(l)!.tellers = [teller('any', [['by', String(third)]], 'say')];
  expect([waves('lines'), waves('rest')]).toEqual(had);
});

/** A night in which two habits waved, and the one whose wave is kept as the best of them. */
function twoWaved() {
  let l = nights(0);
  l = game.step({ ...l, ennui: 100 }, { do: 'write', habit: { name: 'too', when: { p: 'road', key: 'dog' }, ifs: [], dos: [{ p: 'road', key: 'wave', args: {} }] } });
  const away = (x: Life) => game.step(game.step(game.step(x, { do: 'leave' }), { do: 'pass', to: x.now + 200 * 60 }), { do: 'return' });
  l = structuredClone(away(l));
  return { l, away, best: l.past[1]!.best.find((t) => t.kind === 'waved')!.h };
}
const waved = (lines: readonly Line[]) => lines.filter((x) => x.t.kind === 'waved');

test('what was not said is never put down to the one who was spoken of', () => {
  const { l: first, away, best } = twoWaved();
  tellingOf(first)!.tellers = [teller('any', [['by', String(best)]], 'say')];
  let l = first;
  // Until nothing is known of that night but its best moments.
  for (let i = 0; i < 6; i++) l = away(l);
  const { lines, rest } = tell(game.pastimes, l, l.past[1]!);
  expect(waved(lines).map((x) => [x.t.h, x.n])).toEqual([[best, 10]]);
  expect(waved(rest).map((x) => x.n)).toEqual([10]);
  expect(waved(rest).map((x) => x.t.h)).not.toContain(best);
});

test('two who did the same, and of whom nothing is said, are both left to be read', () => {
  const { l, best } = twoWaved();
  tellingOf(l)!.tellers = [teller('any', [], 'say'), teller('any', [['by', String(best)]], 'count'), ...['cart', 'rain', 'king', 'wheel'].map((k) => teller('any', [['what', `road.${k}`]], 'first'))];
  const { lines, rest } = tell(game.pastimes, l, l.past[1]!);
  expect(waved(lines)).toEqual([]);
  expect(waved(rest).map((x) => x.n)).toEqual([10, 10]);
});

test('what happened before anybody wrote it down is put down to nobody', () => {
  const { l } = twoWaved();
  const [night] = l.past.slice(-1);
  // Five more than are written.
  const more = { ...l, past: l.past.map((x) => (x === night ? { ...x, counts: { ...x.counts, 'road.waved': 25 } } : x)) };
  tellingOf(more)!.tellers = [teller('any', [['by', String(l.habits[0]!.id)]], 'say')];
  const { lines, rest } = tell(game.pastimes, more, more.past.at(-1)!);
  expect(waved(lines).map((x) => x.n)).toEqual([10]);
  expect(waved(rest).map((x) => [x.t.h, x.n])).toEqual([[l.habits[2]!.id, 10], [0, 5]]);
});

test('a visit that was going on when it opened says nothing of who was not asked, and counts from its beginning', () => {
  const l = game.step({ ...nights(0), pastimes: { road: nights(0).pastimes.road! } }, { do: 'pass', to: 200 * 60 });
  const { telling: _, ...rest } = l.pastimes;
  const now = game.step({ ...l, pastimes: rest }, { do: 'pass', to: l.now + 60, here: true });
  const over = game.step(now, { do: 'leave' });
  const by = tellBy(game.pastimes, over, over.past.at(-1)!, [teller('habit', [], 'say'), teller('any', [['often', '1']], 'say')]);
  expect(kinds(by.lines)).not.toContain('account');
  expect(kinds(by.lines)).not.toContain('cart');
});

test('a card written over the morning says nothing new of the visit before the night', () => {
  let l = nights(1);
  l = game.step(l, { do: 'pass', to: l.now + 120 * 60 });
  l = structuredClone(l);
  tellingOf(l)!.asked = true;
  l = game.step(game.step(game.step(l, { do: 'leave' }), { do: 'pass', to: l.now + 200 * 60 }), { do: 'return' });
  const visit = l.past.at(-2)!;
  const had = tell(game.pastimes, l, visit).lines;
  expect(had.length).toBeGreaterThan(0);
  const now = game.step(l, { do: 'deed', p: 'telling', key: 'tell', args: { all: '[]' } });
  expect(tell(game.pastimes, now, visit).lines).toEqual(had);
  expect(tell(game.pastimes, now, l.past.at(-1)!).lines).toEqual([]);
});

test('the next life is told in the same way, and by nobody who is not there', () => {
  const old = save('v4-finished');
  const now = structuredClone(all.step(old, { do: 'pass', to: old.now, here: true }));
  Object.assign(tellingOf(now)!, { asked: true, tellers: [plain(), teller('any', [['by', '1'], ['often', '1']], 'first'), teller('any', [['by', 'any']], 'short')] });
  const next = tellingOf(all.step(now, { do: 'end', keep: [] }))!;
  expect(next.asked).toBe(true);
  expect(next.tellers.map((x) => x.ifs)).toEqual([plain().ifs, [{ about: 'by', v: 'gone' }, { about: 'often', v: '1' }], [{ about: 'by', v: 'any' }]]);
});

test('whatever is new is in sight, in the order in which it is told', () => {
  const lines = [1, 2, 3, 4, 5, 6, 7];
  expect(inSight(lines, (x) => x > 5, 5)).toEqual([1, 2, 6, 7]);
  expect(inSight(lines.slice(0, 5), () => false, 5)).toEqual([1, 2, 3, 4, 5]);
});

test('what a habit got wrong by a rule of the life is told like any other fault', () => {
  const start = save('v7-finished');
  let l = start;
  const heard = new Set<string>();
  // A morning tells of three things, and there are many like it.
  for (let i = 0; i < 16 && !heard.has('thanks.hollow'); i++) {
    l = night(there(l, 10));
    for (const x of tell(all.pastimes, l, l.past.at(-1)!).lines) if (all.pastimes.get(x.t.p)!.no < 0 && x.t.h > 0) heard.add(`${x.t.p}.${x.t.kind}`);
  }
  expect(heard).toContain('thanks.hollow');
});

test('a pastime that remembers what it has said chooses the words, and what was heard only just now is counted and not said', () => {
  const ways = [() => 'A hen.', () => 'Another hen.', () => 'The hen.'];
  const yard = (quiet: boolean) => createGame([{ ...road, beat: (s, ctx) => { s.n += 1; ctx.tell('hen', 5, {}, undefined, { way: 2, ...(quiet && { quiet: true as const }) }); return 60; }, tales: { ...road.tales, hen: { bad: true, many: 'hens', say: ways } } } as Pastime<{ n: number }> as unknown as Pastime], [], [rooms.at(-1)!]);
  for (const quiet of [false, true]) {
    const by = yard(quiet);
    const l = by.step(by.begin(1), { do: 'pass', to: 1800, here: true });
    // It is worth as much the thirtieth time as the first: whether anybody has heard it too often is the pastime's to say.
    for (const t of l.lately) expect([t.w, howNow(by.pastimes, l, t).say, sayTale(t, by.pastimes)]).toEqual([5, !quiet, 'The hen.']);
    const night = nights(1, by);
    const { lines, rest } = tellBy(by.pastimes, night, night.past.at(-1)!, [plain()]);
    expect([...lines, ...rest].filter((x) => x.t.kind === 'hen').map((x) => [x.t.way, x.t.quiet])).toEqual([[2, quiet || undefined]]);
  }
});

test('a night that is told anew says as well of whom it was told whether they had only been asked', () => {
  const by = createGame([{ ...road, beat: (_, ctx) => { ctx.signal('dog'); ctx.tell('hen', 5, {}, 'dog'); return 60; }, deeds: { wave: { ...road.deeds.wave, can: () => false } }, tales: { hen: { say: [() => 'A hen.'] } } } as Pastime<{ n: number }> as unknown as Pastime], [], [rooms.at(-1)!]);
  const night = nights(1, by);
  const { lines, rest } = tellBy(by.pastimes, night, night.past.at(-1)!, [plain()]);
  expect([...lines, ...rest].filter((x) => x.t.kind === 'hen' && x.t.h > 0).map(({ t }) => [t.card, t.asked])).toEqual([[1, true]]);
});
