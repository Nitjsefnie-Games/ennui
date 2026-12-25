import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { createGame } from '../src/core/game.ts';
import { passes, THOUGHT } from '../src/core/habits.ts';
import { read } from '../src/core/save.ts';
import type { Args, Habit, HabitDraft, Life } from '../src/core/types.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { apart, hemOf, nearest, placeOf, taken } from '../src/pastimes/understudy/curtain.ts';
import { chainOf, sayChain } from '../src/pastimes/understudy/chain.ts';
import { cardBy, changesOf, FEW, plain, readingOf, wallWith, waysOf, worth } from '../src/pastimes/understudy/deal.ts';
import { ANY_TIME, blame, burns, darkest, does, draughts, effect, holds, idle, live, longest, outs, PASSING, READ, SPAN, STEP, withWay, type Card, type Evening } from '../src/pastimes/understudy/hour.ts';
import { glance, grown } from '../src/pastimes/understudy/hour.ts';
import { actsOf, momentOf } from '../src/pastimes/understudy/goes.ts';
import { stopsOf, turn } from '../src/pastimes/understudy/lines.ts';
import { answersOf, asItWent, fitsAll, refuses } from '../src/pastimes/understudy/own.ts';
import { pencilOf } from '../src/pastimes/understudy/pencil.ts';
import { backsOf, doorOf, isFirstHere, nameOn, PAGES, understudy, UNREAD, wallHere, wallTonight, type Understudy } from '../src/pastimes/understudy/rules.ts';
import { astray, FOLK, GLUE, isPlain, pageOf, PAGES_OF, parts, PLAIN, PRICE, TEMPERS, wallBy, YOU, type Sat } from '../src/pastimes/understudy/sitters.ts';
import { earns, left, QUESTIONS } from '../src/pastimes/understudy/self.ts';
import { aboutOf, COMES, foxAt, hopeless, inTheWay, LOOKS, spotIn, spotOf, toTurn, turnedBy } from '../src/pastimes/understudy/spot.ts';
import { written } from '../src/pastimes/understudy/strip.ts';
import { fooledWith, sayGrey, sayPage } from '../src/pastimes/understudy/words.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';
import { forGood } from '../src/twists/telling.ts';

const game = createGame(pastimes, twists);
const second = read(readFileSync(new URL('./saves/v5-second-life.json', import.meta.url), 'utf8'), game.pastimes).life;

/** A later life in which it has just opened. */
function opened(seed: number, more: Partial<Life> = {}): Life {
  const place = (s: unknown) => ({ ...second, seed, here: second.now, deal: ['ember', 'understudy'], twists: [], known: { ...second.known }, ...more,
    pastimes: { ember: second.pastimes.ember!, understudy: { v: understudy.v, opened: second.now, folded: false, next: second.now + 1, s } } });
  return place(understudy.begin(game.look(place({}), 'understudy')));
}
const at = (life: Life) => life.pastimes.understudy!.s as Understudy;
const beside = (life: Life) => game.look(life, 'understudy').beside!;
const pass = (life: Life, seconds: number, here = true) => game.step(life, { do: 'pass', to: life.now + seconds, here });
/** The next evening next door. Whoever has just come has them over here before that, and is told here which card it was. */
function dusk(life: Life): Life {
  for (let i = 0; i < 400 && !at(life).tonight; i++) life = isFirstHere(at(life)) ? deed(deed(life, 'told'), 'close') : pass(life, 1);
  expect(at(life).tonight).not.toBeNull();
  return life;
}
function deed(life: Life, key: string, args: Args = {}): Life {
  const next = game.step(life, { do: 'deed', p: 'understudy', key, args });
  expect(next).not.toBe(life);
  return next;
}
const slip = (life: Life, f: { id: number; key: string }) => deed(life, 'slip', { habit: String(f.id), way: f.key });
/** To the next evening, whatever came of this one. */
function on(life: Life): Life {
  return dusk(morning(life));
}
function morning(life: Life): Life {
  return deed(life, 'on');
}
/** What somebody does who sees what can be done. */
const isWhose = (life: Life) => at(life).tonight!.goal.kind === 'whose';
const answered = (life: Life): Life => (at(life).none || at(life).hole ? deed(life, 'leave') : isWhose(life) ? deed(life, 'point', { card: String(at(life).open[0]!.id) }) : slip(life, at(life).open[0]!));
const changed = (life: Life, e: Evening, wall: readonly Card[], f: { id: number; key: string }) => wallWith(beside(life), e, wall, f.id, f.key)!;

/** Every evening until the player goes over. */
function whole(seed: number, more?: Partial<Life>): Life[] {
  const all = [dusk(opened(seed, more))];
  while (at(all.at(-1)!).end < 3) all.push(on(answered(all.at(-1)!)));
  return all;
}
const games = [3, 4].map((seed) => whole(seed));
/** The evenings before anybody leaves a hole on purpose. */
const evenings = games.flatMap((all) => all.filter((l) => at(l).end === 0));

describe('next door', () => {
  test('on every evening there is a card that does what is wanted, or their book shows up all that would', () => {
    for (const life of evenings) {
      const { open, none, tonight, book, wall, known } = at(life);
      expect(open.length).toBeGreaterThan(0);
      if (isWhose(life)) continue;
      for (const f of open) {
        for (const c of changesOf(f.id, f.key)) expect(known).not.toContainEqual({ id: c.id, kind: waysOf(beside(life), tonight!, wall, wall.find((h) => h.id === c.id)!).find((w) => w.key === c.key)!.kind });
        if (!none) expect(at(slip(life, f)).slipped!.end).toBe('dark');
        else expect(book.some((e) => !holds(live(beside(life), e, wall), live(beside(life), e, wall, changed(life, e, wall, f))))).toBe(true);
        expect(does(tonight!.goal, effect(live(beside(life), tonight!, wall), live(beside(life), tonight!, wall, changed(life, tonight!, wall, f))))).toBe(true);
      }
      if (none) expect(at(deed(life, 'leave')).slipped!.end).toBe('right');
    }
    expect(evenings.filter((l) => at(l).none).length).toBeGreaterThan(0);
  });

  test('an evening burns by itself, and most of all while somebody passes', () => {
    let dark = 0;
    for (const life of evenings) {
      const { tonight, wall } = at(life);
      const night = live(beside(life), tonight!, wall);
      const { kind, at: from, to } = tonight!.goal;
      // But for the evening on which it is to burn, and would not.
      if (kind === 'burn') expect(burns(night, from, to)).toBe(false);
      else if (darkest(night) >= 4) dark += 1;
      if (kind === 'seen' || kind === 'stay') expect(burns(night, from, to)).toBe(true);
      if (kind === 'two') for (const t of [from, to]) expect(burns(night, t, t + PASSING)).toBe(true);
    }
    // The last resort of a search that finds nothing: once or twice in six hundred.
    expect(dark).toBeLessThan(2);
    expect(new Set(evenings.map((l) => at(l).tonight!.goal.kind)).size).toBeGreaterThan(6);
  });

  test('the first evenings can be looked up, many of the others need a thought that is still worth something, and one that can be seen coming', () => {
    let thought = 0;
    for (const all of games) for (const [n, life] of all.entries()) {
      const { open, none, end, met, tonight, wall, book } = at(life);
      const { kind } = tonight!.goal;
      if (end > 0 || none) continue;
      expect(book.length).toBeGreaterThanOrEqual(Math.min(n + 1, PAGES - 1));
      if (n < 2) expect(open.some((f) => f.nays === 0)).toBe(true);
      if (n < 3 || ['whose', 'both', 'burn', 'page'].includes(kind)) continue;
      if (open.every((f) => f.nays > 0 && worth(f.main, met) > 0)) thought += 1;
      expect(open.some((f) => f.nays <= FEW && plain(beside(life), tonight!, wall, { ...f, ...effect(live(beside(life), tonight!, wall), live(beside(life), tonight!, wall, changed(life, tonight!, wall, f))) }))).toBe(true);
    }
    expect(thought).toBeGreaterThanOrEqual(2 * games.length);
  });

  test('hardly a thought comes a third time, and there are many of them', () => {
    for (const all of games) {
      const had = Object.entries(at(all.at(-1)!).met).filter(([t]) => !/^(number|word)/.test(t));
      // The last resort of a search that finds nothing is one that has been had twice.
      expect(had.filter(([, n]) => n > 2).length).toBeLessThanOrEqual(1);
      expect(had.length).toBeGreaterThan(12);
    }
  });

  test('whoever comes has something to do with it: without them some card would do nothing', () => {
    for (const life of evenings.filter((l) => !at(l).none && !['seen', 'whose'].includes(at(l).tonight!.goal.kind))) {
      const { open, tonight, wall } = at(life);
      for (const x of tonight!.sent) {
        const without = { ...tonight!, sent: tonight!.sent.filter((y) => y !== x) };
        expect(open.every((f) => does(tonight!.goal, effect(live(beside(life), without, wall), live(beside(life), without, wall, changed(life, without, wall, f)))))).toBe(false);
      }
    }
  });

  test('a card that has fooled them is known for as long as it hangs there', () => {
    const [f] = at(games[0]![0]!).open;
    const life = on(slip(games[0]![0]!, f!));
    expect(at(life).known).toEqual([{ id: f!.id, kind: f!.kind }]);
    const same = waysOf(beside(life), at(life).tonight!, at(life).wall, at(life).wall.find((h) => h.id === f!.id)!).filter((w) => w.kind === f!.kind);
    for (const w of same) expect(at(game.step(life, { do: 'deed', p: 'understudy', key: 'slip', args: { habit: String(f!.id), way: w.key } }))).toEqual(at(life));
    for (const all of games) for (const [n, next] of all.entries()) {
      const { fresh, known, wall } = at(next);
      if (fresh === 0 || n === 0) continue;
      expect(known.some((k) => k.id === fresh)).toBe(false);
      expect(wall.filter((h) => h.id !== fresh)).toEqual(at(all[n - 1]!).wall.filter((h) => h.id !== fresh));
    }
  });

  test('what they write does no harm on any evening in their book', () => {
    let wrote = 0;
    for (const all of games) for (const [n, life] of all.entries()) {
      const { fresh, wall, book } = at(life);
      if (fresh === 0) continue;
      wrote += 1;
      const before = at(all[n - 1]!).wall;
      for (const e of book) expect(holds(live(beside(life), e, before), live(beside(life), e, before, wall))).toBe(true);
    }
    // Now and then nothing they could write is any better.
    expect(wrote).toBeGreaterThanOrEqual(2 * games.length);
  });

  test('while the player thinks, they are got ready for being fooled as well: nobody waits for the card they write, and without it nothing hangs there', () => {
    let [wrote, waited] = [0, 0];
    for (const life of games[0]!) {
      if (!at(life).ahead) continue;
      wrote += 1;
      const thought = pass(life, 200);
      const { wall, open } = at(thought);
      expect([wall, open, at(thought).hang]).toEqual([at(life).wall, at(life).open, null]);
      const fooled = morning(slip(thought, open[0]!));
      if (at(fooled).tonight) expect(at(fooled).fresh).toBe(at(thought).ahead!.hang?.id ?? 0);
      else waited += 1;
      const left = on(deed(thought, 'leave'));
      expect(at(left).fresh).toBe(0);
      expect(at(left).wall).toEqual(wall);
    }
    expect(wrote).toBeGreaterThanOrEqual(3);
    // Now and then what they know since then spoils the evening that was ready.
    expect(waited).toBeLessThan(2);
  });

  test('a card that comes back can be followed by another, and the second to come back ends the evening', () => {
    const life = evenings.find((l) => at(l).evenings > 0 && !at(l).none && at(l).tonight!.goal.kind === 'dark')!;
    const { wall, tonight, book } = at(life);
    const bad = wall.flatMap((h) => waysOf(beside(life), tonight!, wall, h).map((w) => ({ id: h.id, key: w.key, kind: w.kind })))
      .filter((f) => !at(life).known.some((k) => k.id === f.id && k.kind === f.kind))
      .filter((f) => does(ANY_TIME, effect(live(beside(life), tonight!, wall), live(beside(life), tonight!, wall, changed(life, tonight!, wall, f))))
        && book.some((e) => !holds(live(beside(life), e, wall), live(beside(life), e, wall, changed(life, e, wall, f)))));
    const once = slip(life, bad[0]!);
    expect(at(once).slipped!.end).toBe('caught');
    const again = deed(once, 'on');
    expect(at(again)).toMatchObject({ slipped: null, tonight, backs: 1 });
    const twice = slip(again, bad[1]!);
    expect(at(twice).backs).toBe(backsOf(at(twice)));
    expect(at(on(twice)).evenings).toBe(at(life).evenings + 1);
  });
});

test('what is said of a card that did not do is what really happened: what it saw it says no to, and what goes wrong can be seen', () => {
  const said = new Set<string>();
  for (const life of evenings.filter((_, i) => i % 2 === 0)) {
    const { wall, tonight, book } = at(life);
    for (const h of wall) for (const [i, w] of waysOf(beside(life), tonight!, wall, h).entries()) {
      if (i % 7 !== 0) continue;
      const next = withWay(wall, h.id, w.draft);
      for (const e of [tonight!, ...book]) {
        const [without, night] = [live(beside(life), e, wall), live(beside(life), e, wall, next)];
        const why = blame(without, night, next);
        expect(why.length > 0).toBe(!holds(without, night));
        expect(new Set(why.map((b) => `${b.why} ${b.at}`)).size).toBe(why.length);
        for (const b of why) {
          said.add(b.why);
          const [id, card] = b.finger.split('.').map(Number) as [number, number];
          if (b.why === 'refused') expect(passes(next.find((x) => x.id === id)!.ifs[card - 1]!, b.saw!)).toBe(false);
          if (b.why === 'out') expect(outs(night)).toContain(b.at);
          // It is their match that was struck, over a dish that was empty.
          if (b.why === 'empty') expect(night.heard!.find((x) => x.key === 'dark' && x.at - night.from === b.at)!.saw.wax).toBeLessThan(60);
        }
        // Whoever is told no darkness is told when it went out.
        if (why.length > 0 && darkest(without) < 4 && longest(effect(without, night)) < 3) expect(why.at(-1)!.why).toBe('out');
      }
    }
  }
  expect([...said]).toEqual(expect.arrayContaining(['refused', 'out', 'empty', 'lent']));
});

test('an evening that a search has not lived again is what it would have been, whichever way of a card it was asked about first', () => {
  // A match that is away is the one deed that comes to nothing.
  for (const life of evenings.filter((l) => at(l).tonight!.sent.some((x) => x.what === 'matches')).slice(0, 4)) {
    const { wall, tonight, book } = at(life);
    const told = ({ from, fared, wrongs, calls }: ReturnType<typeof glance>, id: number) => ({
      from, fared, wrongs: wrongs.map((t) => [t.at, t.kind]), noes: calls.filter((c) => c.h === id && c.card > 0).map((c) => [c.at, c.card]),
    });
    // The last two wait for the same, and whoever is asked second sees what the first has done.
    for (const hangs of [wall, [...wall, { ...wall.find((x) => x.when.key === 'smoke')!, id: 9, ifs: [{ p: 'ember', key: 'wick', op: 'under' as const, v: 300 }] }]]) for (const h of hangs) for (const [i, w] of waysOf(beside(life), tonight!, hangs, h).entries()) {
      const next = withWay(hangs, h.id, w.draft);
      const e = [tonight!, ...book.slice(-1)][i % 2] ?? tonight!;
      expect(told(glance(beside(life), e, hangs, next), h.id), `${h.when.key} ${w.key}`).toEqual(told(live(beside(life), e, hangs, next), h.id));
      if (i % 5 === 0) expect(told(grown(beside(life), e, hangs, next), h.id), `${h.when.key} ${w.key}`).toEqual(told(live(beside(life), e, next), h.id));
    }
  }
});

test('whatever comes to nothing says why, and it is so', () => {
  const said = new Set<string>();
  for (const life of evenings.filter((_, i) => i % 2 === 0)) {
    const { wall, tonight } = at(life);
    const was = live(beside(life), tonight!, wall);
    for (const h of wall) for (const [i, w] of waysOf(beside(life), tonight!, wall, h).entries()) {
      if (i % 5 !== 0) continue;
      const next = withWay(wall, h.id, w.draft);
      const night = live(beside(life), tonight!, wall, next);
      const { spans, outs: gone } = effect(was, night);
      if (spans.length > 0 || gone.length > 0) continue;
      for (const x of idle(was, night, h, next.find((c) => c.id === h.id)!)) {
        said.add(`${x.why}`);
        const look = Math.floor((draughts(night).find((d) => d.at > x.at)?.at ?? 0) / STEP);
        const [lit, hand] = ['lit', 'hand'].map((key) => night.seen![`ember.${key}`]!) as [string[], string[]];
        // Nothing stands up to a gale.
        if (x.why === 'flame') expect([lit[look], hand[look - 1], x.n! < 3]).toEqual(['lit', 'down', true]);
        if (x.why === 'hand') expect(hand[look - 1]).toBe('up');
        if (x.why === 'same') expect(outs(was).some((t) => t > x.at && t <= x.at + 70)).toBe(true);
        if (x.why === 'fed') expect(night.calls.some((c) => c.h === h.id && c.at - night.from === x.n && c.did.length > 0)).toBe(true);
        if (x.why === 'smoke') for (let t = x.at; t <= (x.n ?? SPAN - STEP); t += STEP) {
          const i = Math.floor(t / STEP);
          if (i < SPAN / STEP) expect(night.seen!['ember.lit']![i] === 'lit' && (night.seen!['ember.wick']![i] as number) >= 700, `${h.when.key} ${w.key} ${t}`).toBe(t !== x.n);
        }
      }
    }
  }
  expect([...said]).toEqual(expect.arrayContaining(['flame', 'fed', 'smoke']));
});

test.each(['new', 'end'])('a life from before the questions at home were dealt otherwise goes on with the evening it had: %s', (name) => {
  const { life } = read(readFileSync(new URL(`./saves/v7-pastime-8-${name}.json`, import.meta.url), 'utf8'), createGame(pastimes, twists, rooms).pastimes);
  const { tonight, evenings: n } = at(life);
  expect(at(life)).toMatchObject({ ahead: null, there: 0, waited: 0, folk: { begun: false, sat: null, found: [], by: '' } });
  const dark = dusk(life);
  if (tonight) expect(at(dark).tonight).toEqual(tonight);
  expect(at(on(answered(dark))).evenings).toBe(n + 1);
});

test('a life that was left while the next evening was looked for goes on looking', () => {
  const { life } = read(readFileSync(new URL('./saves/v11-pastime-8.json', import.meta.url), 'utf8'), createGame(pastimes, twists, rooms).pastimes);
  expect(at(life)).toMatchObject({ looking: { want: 'thought', kinds: [] }, ahead: { looking: { kinds: [] } }, coming: null });
  expect(at(on(answered(pass(life, 60)))).evenings).toBe(at(life).evenings + 1);
});

test('whoever has just come finds the page at rest: for two beats nothing is looked for, and then the evening is there within half a minute', () => {
  const { life } = read(readFileSync(new URL('./saves/v7-pastime-8-new.json', import.meta.url), 'utf8'), createGame(pastimes, twists, rooms).pastimes);
  const there = pass(life, 2);
  expect(at(there).looking).toEqual(at(life).looking);
  // That life has seen nothing here yet, so they come over first.
  expect(at(there).own).toBeNull();
  const found = pass(there, 20);
  expect(isFirstHere(at(found))).toBe(true);
  expect(at(pass(deed(deed(found, 'told'), 'close'), 28)).tonight).not.toBeNull();
  // The same after an absence in the middle of it.
  const left = pass(games[0]![4]!, 3600, false);
  let back = left;
  while (at(back).there < 2) back = pass(back, 1);
  expect(at(back).looking).toEqual(at(left).looking);
  expect(at(pass(back, 5)).looking).not.toEqual(at(left).looking);
});

test('an evening can be written down and read again', () => {
  for (const life of [evenings[4]!, answered(evenings[7]!), games[0]!.at(-1)!]) expect(JSON.parse(JSON.stringify(at(life)))).toEqual(at(life));
});

test('a habit that is made of what a hand did always has something to look for', () => {
  for (const life of evenings.filter((l) => !at(l).none && !isWhose(l))) for (const f of at(life).open)
    expect(understudy.deeds.slip!.fits!(at(life), { habit: String(f.id), way: f.key }, game.look(life, 'understudy')).some((x) => x.startsWith('way=@'))).toBe(true);
});

describe('whoever is there for the first time', () => {
  const news = [1, 2, 3].map((seed) => {
    let life = opened(seed);
    for (let i = 0; i < 20 && !at(life).own; i++) life = pass(life, 1);
    return life;
  });
  const found = (life: Life) => deed(life, 'find', { card: String(at(life).own!.id), way: at(life).own!.key });

  test('has something to find out within twenty seconds, on their own wall, before anything is wanted of them next door', () => {
    for (const life of news) {
      expect(isFirstHere(at(life))).toBe(true);
      expect(at(life).tonight).toBeNull();
      expect(at(pass(life, 300)).own).toMatchObject({ done: null });
      const { own } = at(life);
      const night = live(beside(life), own!.e, own!.wall, asItWent(beside(life), own!));
      const h = asItWent(beside(life), own!).find((c) => c.id === own!.id)!;
      // A curtain does it, and it can be seen on that evening at which minute the card said no.
      expect(own!.key).toMatch(/^\d/);
      expect(night.heard!.some((x) => x.key === h.when.key && h.ifs.some((c) => !passes(c, x.saw[c.key] as number)))).toBe(true);
    }
  });

  test('has it dark next door after that with the card that they have found, which nobody tries, and it takes none of the evenings on which the book is open', () => {
    for (const life of news) {
      const tonight = dusk(deed(found(life), 'close'));
      const { open, pens, peeks } = at(tonight);
      expect([at(tonight).tonight!.goal.kind, pens]).toEqual(['dark', 1]);
      const done = deed(tonight, 'forge', { habit: String(open[0]!.id), way: open[0]!.key });
      expect(at(done)).toMatchObject({ slipped: { end: 'dark' }, peeks, pens: 0 });
    }
  });

  test('is asked for one thing more on each of the first evenings', () => {
    for (const all of games) expect(all.slice(0, 4).map((l) => at(l).tonight!.goal.kind)).toEqual(['dark', 'whose', 'dark', 'seen']);
  });

  test('begins by reading a card next door where they have none at home that anybody could have been at', () => {
    const life = dusk(opened(1, { habits: [] }));
    expect(at(life)).toMatchObject({ own: null, evenings: 0, tonight: { goal: { kind: 'whose' } } });
    expect(at(on(answered(life))).tonight!.goal.kind).toBe('dark');
  });

  test('has the next evening looked for while they think about tonight, also where nobody can think of anything for their own cards', () => {
    let life = dusk(opened(1, { habits: [] }));
    for (let i = 0; i < 9 && (at(life).learnt.length < 3 || at(life).coming); i++) life = on(answered(life));
    expect(at(life)).toMatchObject({ due: true, coming: null });
    const then = pass(life, 60);
    expect(at(then).tonight).not.toBeNull();
    expect(at(then).looking).not.toEqual(at(life).looking);
  });

  test('has them over as soon as the door is open, also before they have learnt anything', () => {
    let life = deed(dusk(deed(found(news[0]!), 'close')), 'invite');
    for (let i = 0; i < 90 && !at(life).own; i++) life = pass(life, 1);
    expect(at(life).own).toMatchObject({ done: null });
  });
});

describe('over here', () => {
  /** Evenings on which something waits on the player's own wall, on walls of two kinds, each as somebody left it who had found all that came before. */
  const waits: Life[] = [];
  for (const from of [read(readFileSync(new URL('./saves/v13-pastime-8-after.json', import.meta.url), 'utf8'), createGame(pastimes, twists, rooms).pastimes).life, opened(2)]) {
    let life = dusk(from);
    for (let i = 0; i < 14; i++) {
      life = pass(life, 45);
      if (at(life).own) {
        waits.push(life);
        life = deed(find(life, at(life).own!), 'close');
      }
      life = on(answered(life));
    }
  }
  function find(life: Life, f: { id: number; key: string }): Life {
    return deed(life, 'find', { card: String(f.id), way: f.key });
  }

  test('it went out over here with one of the player’s own cards changed, and nothing in their own book shows that', () => {
    expect(waits.length).toBeGreaterThan(3);
    for (const life of waits) {
      const own = at(life).own!;
      const went = asItWent(beside(life), own);
      expect(own.hands).not.toContain(own.id);
      expect(holds(live(beside(life), own.e, own.wall), live(beside(life), own.e, own.wall, went))).toBe(false);
      expect(own.book).toHaveLength(PAGES);
      for (const e of own.book) expect(holds(live(beside(life), e, own.wall), live(beside(life), e, own.wall, went))).toBe(true);
      // What hangs there is what the player has at home.
      const mine = life.habits.filter((h) => h.on && h.when.p === 'ember').map((h) => JSON.stringify([h.when, h.ifs, h.dos]));
      for (const c of own.wall.filter((x) => !own.hands.includes(x.id))) expect(mine).toContain(JSON.stringify([c.when, c.ifs, c.dos]));
    }
  });

  test('it is never the same card twice running', () => {
    const cards = waits.map((life) => { const { wall, id } = at(life).own!; return wall.find((c) => c.id === id)!.when.key; });
    // The walls of two lives stand one behind the other.
    const other = waits.findIndex((life, i) => i > 0 && life.seed !== waits[i - 1]!.seed);
    cards.forEach((key, i) => { if (i > 0 && i !== other) expect(key, `${i}: ${cards.join(' ')}`).not.toBe(cards[i - 1]); });
  });

  test('of all that the card could have asked one thing alone is right, whatever number is on it, and the first time that evening says it by itself', () => {
    for (const [i, life] of waits.entries()) {
      const own = at(life).own!;
      const h = own.wall.find((c) => c.id === own.id)!;
      const right = waysOf(beside(life), own.e, own.wall, h).filter((w) => at(find(life, { id: h.id, key: w.key })).own!.done === 'found');
      expect(right.map((w) => w.key), `${i}`).toContain(own.key);
      expect(new Set(right.map((w) => w.key.replace(/\.\d+$/, ''))).size, `${i}`).toBe(1);
    }
  });

  test('what stood on it covers each time that the card did not answer that evening and none that it did, and may cover others on an older one', () => {
    let older = 0;
    for (const [i, life] of waits.entries()) {
      const own = at(life).own!;
      if (own.key.startsWith('>')) continue;
      const wall = asItWent(beside(life), own);
      const [mine, theirs] = [own.wall, wall].map((all) => all.find((c) => c.id === own.id)!) as [Card, Card];
      const all = answersOf(live(beside(life), own.e, own.wall, wall), mine);
      expect(fitsAll(all, theirs), `${i} ${own.key}`).toBe(true);
      // And the fox sits at one of those times.
      const none = all.filter((q) => q.did === false).map((q) => q.at);
      expect(none, own.key).toContain(spotOf(beside(life), own.e, own.wall, own.id, own.key)!.at);
      older += own.book.filter((e) => live(beside(life), e, own.wall).heard!.some((x) => x.key === mine.when.key && !refuses(mine, x.saw) && refuses(theirs, x.saw))).length;
    }
    // That there are such evenings is why the page may not hold them against anybody.
    expect(older).toBeGreaterThan(0);
  });

  test('it waits for the player for as long as it takes, whatever becomes of their own wall, and no habit finds it', () => {
    const [life] = waits as [Life];
    const { own } = at(life);
    const mine = life.habits.find((h) => h.when.p === 'ember')!;
    const asleep = { ...life, habits: life.habits.filter((h) => h !== mine) };
    const later = pass(pass(pass(asleep, 3 * 86_400, false), 5), 1800);
    const { asked: _, ...rest } = at(later).own!;
    const { asked: _was, ...was } = own!;
    expect(rest).toEqual(was);
    expect(at(find(later, own!)).own!.done).toBe('found');
    expect(understudy.deeds.find!.handOnly).toBe(true);
  });

  test('whoever would rather be told is told, by hand or by a habit that says so, and only whoever finds it keeps the card', () => {
    const [life] = waits as [Life];
    const pens = at(life).pens;
    expect(at(find(life, at(life).own!)).pens).toBe(Math.min(3, pens + 1));
    expect(at(deed(life, 'told'))).toMatchObject({ pens, own: { done: 'told' } });
    const known = { ...life, ennui: 500, wonder: 2000, firsts: { ...life.firsts, 'signal:understudy.own': 0, 'deed:understudy.told': 0 } };
    const written = game.step(known, { do: 'write', habit: { name: 'tell', when: { p: 'understudy', key: 'own' }, ifs: [], dos: [{ p: 'understudy', key: 'told', args: {} }] } });
    expect(at(pass(written, 10)).own).toMatchObject({ done: 'told' });
  });

  test('an evening that is kept is in the player’s own book, and what they do next has got past it', () => {
    let held = 0;
    for (const seed of [2, 5]) {
      let life = dusk(opened(seed));
      for (let i = 0; i < 24; i++) {
        life = pass(life, 45);
        const { own, mine } = at(life);
        if (own) {
          // It is hidden from all that had been kept when it was looked for, unless it is about one of those.
          for (const e of mine) if (e.seed !== own.e.seed) {
            expect(own.book.map((x) => x.seed)).toContain(e.seed);
            held += 1;
          }
          const found = find(life, own);
          life = game.step(found, { do: 'deed', p: 'understudy', key: 'keep', args: { which: '0' } });
          if (life !== found && !mine.some((e) => e.seed === own.e.seed)) expect(at(life).mine.at(-1)).toEqual(own.e);
          life = deed(life, 'close');
        }
        life = at(life).end === 3 ? on(deed(life, 'over')) : on(answered(life));
      }
    }
    expect(held).toBeGreaterThan(3);
  });

  test('a card in their own hand they hang up without trying it, once', () => {
    let tricks = 0;
    for (const life of evenings.filter((l) => !at(l).none && at(l).tonight!.goal.kind === 'dark')) {
      const { wall, tonight, book } = at(life);
      const bad = wall.flatMap((h) => waysOf(beside(life), tonight!, wall, h).map((w) => ({ id: h.id, key: w.key, kind: w.kind })))
        .find((f) => !at(life).known.some((k) => k.id === f.id && k.kind === f.kind) && does(ANY_TIME, effect(live(beside(life), tonight!, wall), live(beside(life), tonight!, wall, changed(life, tonight!, wall, f))))
          && book.some((e) => !holds(live(beside(life), e, wall), live(beside(life), e, wall, changed(life, e, wall, f)))));
      if (!bad) continue;
      const args = { habit: String(bad.id), way: bad.key };
      expect(game.step(life, { do: 'deed', p: 'understudy', key: 'forge', args })).toBe(life);
      const rich = structuredClone(life);
      at(rich).pens = 1;
      expect(at(slip(rich, bad))).toMatchObject({ slipped: { end: 'caught' }, pens: 1 });
      expect(at(deed(rich, 'forge', args))).toMatchObject({ slipped: { end: 'dark' }, pens: 0 });
      tricks += 1;
    }
    expect(tricks).toBeGreaterThan(1);
  });

  test('the more often their own hand has fooled them, the more of their book they try such a card on, and they forget it again', () => {
    let tricks = 0;
    for (const life of evenings.filter((l) => !at(l).none && at(l).tonight!.goal.kind === 'dark')) {
      const { wall, tonight, book } = at(life);
      const shows = (f: { id: number; key: string }) => book.map((e) => !holds(live(beside(life), e, wall), live(beside(life), e, wall, changed(life, e, wall, f))));
      const bad = wall.flatMap((h) => waysOf(beside(life), tonight!, wall, h).map((w) => ({ id: h.id, key: w.key, kind: w.kind })))
        .find((f) => !at(life).known.some((k) => k.id === f.id && k.kind === f.kind) && does(ANY_TIME, effect(live(beside(life), tonight!, wall), live(beside(life), tonight!, wall, changed(life, tonight!, wall, f)))) && shows(f).some(Boolean));
      if (!bad) continue;
      const last = shows(bad).lastIndexOf(true);
      for (let doubt = 0; doubt <= 3; doubt++) {
        const rich = structuredClone(life);
        Object.assign(at(rich), { pens: 2, doubt });
        const next = at(deed(rich, 'forge', { habit: String(bad.id), way: bad.key }));
        const fooled = last < book.length - doubt;
        expect(next).toMatchObject(fooled ? { slipped: { end: 'dark', hand: true }, pens: 1, doubt: Math.min(3, doubt + 1) } : { slipped: { end: 'caught' }, pens: 2, doubt });
      }
      tricks += 1;
    }
    expect(tricks).toBeGreaterThan(1);
    const life = structuredClone(evenings.find((l) => !at(l).none && at(l).open.length > 0)!);
    at(life).doubt = 2;
    expect(at(on(answered(life))).doubt).toBe(1);
  });

  test('a good turn on a card in their own hand is told as a good turn, and nothing is said of a darkness', () => {
    const life = structuredClone(games.flat().find((l) => at(l).end === 0 && at(l).tonight!.goal.kind === 'burn' && !at(l).none)!);
    at(life).pens = 1;
    const [a] = at(life).open;
    const next = deed(life, 'forge', { habit: String(a!.id), way: a!.key });
    expect(next.lately.filter((t) => t.p === 'understudy' && t.at === life.now).map((t) => t.kind)).toContain('did-burn');
    expect(next.lately.map((t) => t.kind)).not.toContain('forged');
  });

  test('whoever leaves the door open has them over once more, whatever evening it is, and what they changed bores whoever finds it again and again', () => {
    let life = deed(waits.at(-1)!, 'told');
    life = deed(life, 'close');
    expect(doorOf(at(life))).toBe('shut');
    life = deed(life, 'invite');
    expect(doorOf(at(life))).toBe('thinking');
    expect(game.step(life, { do: 'deed', p: 'understudy', key: 'invite' })).toBe(life);
    for (let i = 0; i < 40 && !at(life).own; i++) {
      for (let t = 0; t < 60 && !at(life).own; t++) life = pass(life, 1);
      if (!at(life).own) life = on(answered(life));
    }
    const own = at(life).own!;
    const other = waysOf(beside(life), own.e, own.wall, own.wall.find((c) => c.id === own.id)!).find((w) => at(find(life, { id: own.id, key: w.key })).own!.wrong)!;
    const wrong = find(life, { id: own.id, key: other.key });
    expect(wrong.ennui).toBe(life.ennui);
    const practised = { ...life, tired: { ...life.tired, 'understudy.find': 3 }, rested: {} };
    expect(find(practised, own).ennui).toBeGreaterThan(life.ennui);
    expect(at(find(life, own)).fronts.at(-1)).toEqual(asItWent(beside(life), own).find((c) => c.id === own.id));
  });

  test('a card in their hand that was won before anybody wrote down what stands on it can still be used', () => {
    const { life } = read(readFileSync(new URL('./saves/v18-pastime-8.json', import.meta.url), 'utf8'), createGame(pastimes, twists, rooms).pastimes);
    expect(at(life)).toMatchObject({ pens: 2, fronts: [] });
    const found = find(life, at(life).own!);
    expect(at(found)).toMatchObject({ pens: 3 });
    expect(at(found).fronts).toHaveLength(1);
    const next = on(answered(deed(found, 'close')));
    if (at(next).open[0] && !isWhose(next)) expect(at(deed(next, 'forge', { habit: String(at(next).open[0]!.id), way: at(next).open[0]!.key }))).toMatchObject({ pens: 2, fronts: at(found).fronts });
  });

  test('a life that was left while they asked about its wall, before it was the player’s to find, has it come the new way, and a habit from then keeps evenings still', () => {
    const { life } = read(readFileSync(new URL('./saves/v13-pastime-8-asked.json', import.meta.url), 'utf8'), createGame(pastimes, twists, rooms).pastimes);
    expect(at(life)).toMatchObject({ due: true, own: null, pens: 0 });
    expect(at(life)).not.toHaveProperty('home');
    let next = on(life);
    for (let i = 0; i < 300 && !at(next).own; i++) next = pass(next, 1);
    expect(at(next).own!.done).toBeNull();
    const found = find(next, at(next).own!);
    expect(at(found).own).toMatchObject({ done: 'found', kept: true });
    expect(at(found).mine).toHaveLength(1);
  });
});

test('what their book would say to a card is seen beforehand on two evenings, and after that only on a page that has shown one up', () => {
  const all = games[0]!.filter((l) => at(l).end === 0);
  expect(all.slice(0, 4).map((l) => at(l).peeks)).toEqual([2, 1, 1, 0]);
  const life = all.find((l) => at(l).peeks === 0 && at(l).tonight!.goal.kind === 'dark' && !at(l).none)!;
  const { wall, tonight, book } = at(life);
  const page = (f: { id: number; key: string }) => book.findIndex((e) => !holds(live(beside(life), e, wall), live(beside(life), e, wall, changed(life, e, wall, f))));
  const bad = wall.flatMap((h) => waysOf(beside(life), tonight!, wall, h).map((w) => ({ id: h.id, key: w.key })))
    .find((f) => page(f) >= 0 && at(game.step(life, { do: 'deed', p: 'understudy', key: 'slip', args: { habit: String(f.id), way: f.key } })).slipped?.end === 'caught')!;
  const next = slip(life, bad);
  expect([at(life).shown, at(next).shown]).toEqual([[], [page(bad)]]);
  expect(at(on(answered(deed(next, 'on')))).shown).toEqual([]);
});

test('of dozens of habits those hang on a wall that did most, one for each thing and one more', () => {
  const [life] = evenings as [Life];
  const like = life.habits.find((h) => h.when.p === 'ember')!;
  const many = ['draught', 'smoke', 'low', 'dark', 'brim', 'door'].flatMap((key, i) => ['trim', 'feed', 'shield', 'light'].map((does, k) => (
    { ...like, id: 900 + i * 4 + k, on: true, done: does === { draught: 'shield', smoke: 'trim', low: 'feed', dark: 'light' }[key] ? 50 : k, when: { p: 'ember', key }, ifs: [], dos: [{ p: 'ember', key: does, args: {} }] })));
  const wall = wallHere(beside({ ...life, habits: many }));
  expect(wall).toHaveLength(5);
  expect(wall.map((h) => `${h.when.key} ${h.dos[0]!.key}`)).toEqual(expect.arrayContaining(['draught shield', 'smoke trim', 'low feed', 'dark light']));
});

test('a habit that rests hangs on no wall, and neither does one that asks what no strip shows', () => {
  const [life] = evenings as [Life];
  const feed = { ...life.habits.find((h) => h.when.p === 'ember')!, id: 900, when: { p: 'ember', key: 'brim' }, ifs: [] as HabitDraft['ifs'], dos: [{ p: 'ember', key: 'trim', args: {} }] };
  const on = (h: typeof feed) => wallHere(beside({ ...life, habits: [...life.habits, h] })).some((x) => x.when.key === 'brim');
  expect(on(feed)).toBe(true);
  expect(on({ ...feed, on: false })).toBe(false);
  expect(on({ ...feed, ifs: [{ p: 'ember', key: 'flame', op: 'under', v: 700 }] })).toBe(false);
});

test('there is a first evening also on a wall with which nothing gets past the page that was in their book', () => {
  const ember = (name: string, key: string, does: string, ...ifs: [string, 'under' | 'atLeast', number][]) =>
    ({ name, when: { p: 'ember', key }, ifs: ifs.map(([k, op, v]) => ({ p: 'ember', key: k, op, v })), dos: [{ p: 'ember', key: does, args: {} }] });
  const wall = [
    ember('Feed it tallow', 'low', 'feed', ['wick', 'under', 500], ['wax', 'under', 200]), ember('Strike a match', 'dark', 'light', ['wick', 'atLeast', 500]),
    ember('A new habit', 'low', 'shield'), ember('Cup a hand round it', 'draught', 'shield', ['wick', 'under', 400], ['stale', 'atLeast', 10]), ember('Trim the wick', 'smoke', 'trim'),
  ].map((h, i) => ({ ...h, id: i + 1 }));
  // Somebody was before such a page when this was found, and saw nothing next door for as long as they stayed.
  const life = structuredClone(opened(1));
  const page: Evening = { n: -1, seed: 19_854, age: 300, sent: [{ what: 'gale', at: 770 }], goal: ANY_TIME };
  Object.assign(at(life), { wall, wrote: [], known: [], hang: null, writing: null });
  Object.assign(at(life).looking!, { want: 'any', n: 0, book: [page], kind: 'dark', tried: 0, least: 0, spare: null, at: 0, found: [] });
  const { book, open } = at(dusk(life));
  expect(book).not.toContainEqual(page);
  expect(open.length).toBeGreaterThan(0);
});

test('a search that can never find anything ends all the same, and there is a way on from there', () => {
  const life = structuredClone(opened(1));
  // With no card at all on the wall there is none to change.
  Object.assign(at(life), { wall: [], wrote: [], known: [], hang: null, writing: null });
  const first = dusk(life);
  expect(at(first)).toMatchObject({ none: true, open: [], evenings: 0 });
  const left = deed(first, 'leave');
  expect(at(left)).toMatchObject({ slipped: { end: 'right' } });
  expect(at(dusk(deed(left, 'on'))).evenings).toBe(1);
});

test('the evening that comes is the same however the time was passed, and nobody looks for one in an empty room', () => {
  const life = answered(games[1]![3]!);
  const [slow, fast] = [Array.from({ length: 60 }).reduce<Life>((l) => pass(l, 1), life), pass(life, 60)];
  expect(at(fast)).toEqual(at(slow));
  const away = pass(pass(life, 1), 100_000, false);
  expect(at(pass(away, 1, false))).toEqual(at(away));
});

test('a habit slips in what it was told to look for, also when nobody is there, and says what was in the way when there was nothing of the kind', () => {
  const write = (life: Life, way: string, habit = '@any') => {
    const draft: HabitDraft = { name: 'x', when: { p: 'understudy', key: 'evening' }, ifs: [], dos: [{ p: 'understudy', key: 'slip', args: { way, habit } }] };
    return { ...life, habits: [], ennui: 100, wonder: 1000, firsts: { ...life.firsts, 'signal:understudy.evening': 0, 'deed:understudy.slip': 0 }, draft };
  };
  const { draft, ...start } = write(games[0]![2]!, `@${at(games[0]![2]!).open[0]!.tags[0]}`);
  const kept = game.step(start, { do: 'write', habit: draft });
  const morning = pass(kept, 8 * 3600, false);
  expect(at(morning).won).toBeGreaterThan(at(kept).won);
  expect(morning.lately.findLast((t) => t.kind === at(kept).tonight!.goal.kind)).toMatchObject({ p: 'understudy', h: kept.habits[0]!.id });
  // Only what had been found before they left goes by without them.
  expect(at(morning).evenings - at(kept).evenings).toBeLessThanOrEqual(1);
  expect(at(pass(morning, 20 * 3600, false))).toEqual(at(morning));
  const { because, can } = understudy.deeds.slip!;
  const args = { way: '@theirs', habit: '@any' };
  const ctx = Object.create(game.look(kept, 'understudy'), { habit: { value: 1 } });
  expect(can(at(kept), args, ctx)).toBe(false);
  expect(because!(at(kept), args, ctx)).toBe('there was nothing to be seen of what they wrote themselves');
});

describe('the end', () => {
  test('they leave the same card open at the same minute twice, and then look after nothing', () => {
    for (const all of games) {
      const [one, two, three] = all.slice(-3) as [Life, Life, Life];
      expect([one, two, three].map((l) => at(l).end)).toEqual([1, 2, 3]);
      expect(at(two).hole).toEqual(at(one).hole);
      for (const l of [one, two]) {
        const { tonight, wall, hole } = at(l);
        expect(tonight!.goal).toMatchObject({ kind: 'seen', at: hole!.at });
        expect(burns(live(beside(l), tonight!, wall, wallTonight(at(l), beside(l))), hole!.at, hole!.at + PASSING)).toBe(false);
        // There is nothing to slip in.
        expect(at(game.step(l, { do: 'deed', p: 'understudy', key: 'slip', args: { habit: '1', way: '0wick.under.300' } }))).toEqual(at(l));
      }
    }
  });

  test('going over is the way on, it goes on after that, and whoever lives there can be kept', () => {
    const last = games[0]!.at(-1)!;
    expect(understudy.memories!.offer(at(last))).toEqual([]);
    const there = deed(last, 'over');
    expect(there.pastimes.understudy!.folded).toBe(true);
    const after = on(there);
    if (at(after).tonight!.goal.kind !== 'burn') expect(darkest(live(beside(after), at(after).tonight!, at(after).wall))).toBeLessThan(4);
    const next = answered(after);
    expect(at(next).slipped!.end).not.toBe('caught');
    const [them] = understudy.memories!.offer(at(there));
    const again = opened(9, { finished: { ember: 1, understudy: 1 } });
    understudy.memories!.take(at(again), them!, game.look(again, 'understudy'));
    expect(at(again).wall).toEqual(at(there).wall);
    expect(at(again).known.length).toBeGreaterThan(2);
    expect(at(dusk(again)).open.length).toBeGreaterThan(0);
  });

  test('whoever has been here before finds one more card on their wall, and what everybody asks first is known', () => {
    const life = dusk(opened(5, { finished: { ember: 1, understudy: 1 } }));
    expect(at(life).wrote).toHaveLength(1);
    expect(at(life).known.length).toBeGreaterThan(2);
    expect(at(life).tonight!.goal.kind).toBe('seen');
  });
});

describe('whoever has sat there', () => {
  /** After the end, with somebody's pages in the book. */
  const met = deed(games[0]!.at(-1)!, 'over');
  const rich = { ...met, ennui: 500 };
  function ready(life: Life): Life {
    for (let i = 0; i < 400 && (at(life).folk.sat?.pages.length ?? 0) < PAGES_OF; i++) life = pass(life, 1);
    expect(at(life).folk.sat!.pages).toHaveLength(PAGES_OF);
    return life;
  }
  function sat(who: string, roll: number, from = rich): Life {
    const life = structuredClone({ ...from, seed: from.seed + roll * 17 });
    const wall = wallBy(who, (n) => roll % n);
    at(life).folk.sat = { who, name: '', wall, mine: [...PLAIN], pages: [], open: 0, paid: 0, tried: 0, asked: 0 };
    return ready(life);
  }
  const reads = (life: Life) => game.step(life, { do: 'deed', p: 'understudy', key: 'guess', args: { card: '@parts', way: '@middle' } });
  /** What somebody does who goes by nothing but the pages: writes what they say, and turns the next when they say nothing else. */
  function madeOut(life: Life): { life: Life; paid: number } {
    const before = [life.ennui, at(life).folk.found.length] as const;
    for (let i = 0; i < 30 && at(life).folk.found.length === before[1]; i++) {
      const next = reads(life);
      life = next === life ? deed(life, 'turn') : next;
    }
    expect(at(life).folk.found.length).toBe(before[1] + 1);
    return { life, paid: before[0] - life.ennui };
  }

  test.each(TEMPERS.flatMap((x) => Object.keys(x)))('by what somebody %s went can be read off their pages, and off nothing else', (who) => {
    for (const roll of [0, 1, 2]) {
      const life = sat(who, roll);
      const { pages, wall } = at(life).folk.sat!;
      expect(isPlain(wall)).toBe(false);
      // The first page already shows that it is not what anybody would have done.
      expect(astray(beside(life), at(life).folk.sat!)).toBe(0);
      for (const e of pages) expect(darkest(pageOf(beside(life), e, { wall })) * STEP).toBeLessThan(SPAN / 2);
      const { life: done, paid } = madeOut(life);
      expect(at(done).folk.found.at(-1)).toMatchObject({ who, wall, pages });
      expect(paid).toBeLessThanOrEqual(PRICE * 3);
    }
  });

  test('a page that goes by the cards costs nothing, one that does not costs more each time, and after a dark evening the next one is free', () => {
    const life = sat('hungry', 1);
    const wrong = deed(life, 'turn');
    expect([life.ennui - wrong.ennui, at(wrong).folk.sat!.open]).toEqual([PRICE, 2]);
    expect(wrong.ennui - deed(wrong, 'turn').ennui).toBeGreaterThan(PRICE);
    const right = structuredClone(life);
    at(right).folk.sat!.mine = at(right).folk.sat!.wall;
    expect(deed(right, 'turn').ennui).toBe(right.ennui);
    const free = structuredClone(life);
    at(free).folk.free = 1;
    const turned = deed(free, 'turn');
    expect([turned.ennui, at(turned).folk.free, at(turned).folk.sat!.paid]).toEqual([free.ennui, 0, 0]);
    // Whoever could not pay for it is told so before.
    expect(game.step({ ...life, ennui: PRICE - 1 }, { do: 'deed', p: 'understudy', key: 'turn' })).toMatchObject({ ennui: PRICE - 1 });
    const evening = answered(on(met));
    expect(at(evening).folk.free).toBe(at(evening).slipped!.end === 'dark' ? 1 : 0);
  });

  test('whoever is known can be asked over: their cards hang there, their pages are the book, and nobody has fooled them yet', () => {
    const life = madeOut(sat('restless', 2)).life;
    const [{ wall, pages }] = at(life).folk.found as Pick<Sat, 'wall' | 'pages'>[] as [Pick<Sat, 'wall' | 'pages'>];
    const theirs = dusk(deed(life, 'ask', { who: 'restless' }));
    expect(at(theirs)).toMatchObject({ wall, book: pages, known: [], wrote: [] });
    const after = answered(theirs);
    expect(at(after).slipped!.end).toBe(at(theirs).none ? 'right' : 'dark');
    const back = deed(after, 'ask', { who: 'them' });
    expect(at(back)).toMatchObject({ wall: at(life).wall, known: at(life).known });
    // What has fooled them they know the next time.
    expect(at(deed(back, 'ask', { who: 'restless' })).known).toEqual(at(after).known);
  });

  test('a question that they have asked is not lost because somebody else is asked over', () => {
    const life = madeOut(sat('restless', 2)).life;
    at(life).tonight = { ...at(life).book[0]!, goal: { kind: 'whose', at: 0, to: 0 } };
    Object.assign(at(life), { slipped: null, hole: null, end: 0 });
    const ask = { do: 'deed', p: 'understudy', key: 'ask', args: { who: 'restless' } } as const;
    expect(at(game.step(life, ask)).tonight).toEqual(at(life).tonight);
    expect(understudy.deeds.ask!.because!(at(life), ask.args, game.look(life, 'understudy'))).toMatch(/hear from you first/);
    at(life).tonight!.goal.kind = 'dark';
    expect(at(game.step(life, ask)).folk.by).toBe('restless');
  });

  test('a life that ends while somebody else sits there keeps whoever lives there, with their own wall', () => {
    const life = madeOut(sat('stubborn', 1)).life;
    const theirs = deed(life, 'ask', { who: 'stubborn' });
    expect(at(theirs).wall).not.toEqual(at(life).wall);
    expect(understudy.memories!.offer(at(theirs))).toEqual(understudy.memories!.offer(at(life)));
  });

  test('what they have written, or are writing, is there when they have their candle back', () => {
    const life = structuredClone(madeOut(sat('stubborn', 1)).life);
    const hang: Card = { ...at(life).wall[0]!, ifs: [] };
    const away = (more: Partial<Understudy>) => {
      const l = structuredClone(life);
      Object.assign(at(l), more);
      return deed(deed(l, 'ask', { who: 'stubborn' }), 'ask', { who: 'them' });
    };
    expect(at(dusk(away({ hang, writing: null }))).fresh).toBe(hang.id);
    const writing = { id: hang.id, at: 0, best: null, on: at(life).book };
    expect(at(away({ hang: null, writing })).writing).toEqual(writing);
  });

  test('a habit that finds the ennui put by is told so', () => {
    const life = sat('hungry', 1);
    const ctx = Object.create(game.look({ ...life, ennui: 60 }, 'understudy'), { habit: { value: 1 }, world: { value: (key: string, otherwise: unknown) => (key === 'kept' ? 55 : otherwise) } });
    const { can, because } = understudy.deeds.turn!;
    expect([can(at(life), {}, ctx), because!(at(life), {}, ctx)]).toEqual([false, 'what there was had been put by for something else']);
  });

  test('the last ones are the player’s own, and have to be loosened', () => {
    let life = structuredClone(rich);
    at(life).folk.found = Array.from({ length: FOLK - 1 }, (_, i) => ({ who: `x${i}`, name: '', wall: [], pages: [] }));
    at(life).folk.sat = null;
    life = ready(life);
    expect(at(life).folk.sat).toMatchObject({ who: YOU, open: 0 });
    expect(game.step({ ...life, ennui: GLUE - 1 }, { do: 'deed', p: 'understudy', key: 'turn' })).toMatchObject({ ennui: GLUE - 1 });
    const loose = deed(life, 'turn');
    expect(life.ennui - loose.ennui).toBe(GLUE);
    const done = madeOut(loose).life;
    expect(at(pass(done, 60)).folk.sat).toBeNull();
    const own = dusk(deed(done, 'ask', { who: YOU }));
    expect(at(own).wall).toEqual(wallHere(beside(own)));
  });

  test('whoever has sat there for some evenings asks once to be relieved, also in a save that does not say since when, and never the player', () => {
    const said = (life: Life) => life.lately.filter((t) => t.kind === 'weary').length;
    const life = dusk(deed(madeOut(sat('counts', 1)).life, 'ask', { who: 'counts' }));
    expect(at(life).folk).toMatchObject({ by: 'counts', since: at(life).evenings });
    const evenings = [life];
    for (let i = 0; i < 4; i++) evenings.push(on(answered(evenings.at(-1)!)));
    // Two of these cards wait for a draught, and the first of them feeds the candle before the second is asked: what is listed gets past their pages all the same.
    for (const l of evenings) expect(at(answered(l)).slipped!.end).not.toBe('caught');
    expect(evenings.map((l) => at(l).folk.weary ?? false)).toEqual([false, false, false, true, true]);
    expect(said(evenings[3]!)).toBe(1);
    const old = structuredClone(life);
    delete at(old).folk.since;
    expect(at(on(answered(old))).folk.weary).toBe(true);
    expect(at(deed(evenings[4]!, 'ask', { who: 'them' })).folk.weary).toBeUndefined();
    const yours = structuredClone(old);
    at(yours).folk.by = YOU;
    expect(at(on(answered(yours))).folk.weary).toBeUndefined();
  });

  test('the pencil draws something else over a card that does nothing for it, stops over the right one, and is on the paper once it is about the right thing', () => {
    const seen = new Set<string>();
    for (const life of evenings.filter((l) => !isWhose(l) && !at(l).hole)) {
      const s = at(life);
      const says = (id: number, key: string) => pencilOf(s, beside(life), [{ id, key }], id);
      expect(pencilOf(s, beside(life), [], s.wall[0]!.id)).toBe('waits');
      if (!s.none && s.tonight!.goal.kind !== 'both') for (const a of s.open) expect(says(a.id, a.key)).toBe('writes');
      for (const card of s.wall) {
        const about = s.open.flatMap((a) => changesOf(a.id, a.key)).filter((c) => c.id === card.id).map((c) => readingOf(c.key, card));
        for (const w of waysOf(beside(life), s.tonight!, s.wall, card)) {
          const is = says(card.id, w.key);
          seen.add(is);
          if (s.none) expect(is).toBe('draws');
          else if (about.includes(readingOf(w.key, card))) expect(is).toBe('writes');
          // What would do it as well, and was not looked for, is never called cold.
          else if (is !== 'writes') expect(is).toBe(about.length > 0 ? 'stops' : 'draws');
        }
      }
    }
    expect([...seen].sort()).toEqual(['draws', 'stops', 'writes']);
  });

  test('what is grey says why: for tonight, to put it out at all, or beside the other card, and that they may know it', () => {
    expect(sayGrey('A ring.', { pale: 0, where: 'tonight', known: true })).toBe('A ring.');
    expect(sayGrey('A ring.', { pale: 1, where: 'out', known: false })).toBe('A ring. What is grey does not put it out at all.');
    expect(sayGrey('A ring.', { pale: 3, where: 'beside', known: true })).toBe('A ring. What is grey is of no use beside your other card, or they know it.');
    expect(sayGrey('A ring.', { pale: READ.length, where: 'tonight', known: false })).toMatch(/^The lines are grey: .* no use tonight\. It could wait/);
  });

  test('a card that gave way is called by what it does, and whether it is the one that was changed', () => {
    const wall = [...PLAIN, { ...PLAIN.find((c) => c.dos[0]!.key === 'shield')!, id: 9 }];
    const id = (does: string) => wall.find((c) => c.dos[0]!.key === does)!.id;
    expect([nameOn(wall, id('feed'), [id('light')], 'Your'), nameOn(wall, id('light'), [id('light')], 'Your'), nameOn(wall, 9, [], 'Your'), nameOn(wall, 9, [9], 'That')])
      .toEqual(['The feeding card', 'Your match card', 'The other hand card', 'That hand card']);
  });

  test('after the end the evenings ask for one thing after the other, and are over here again', () => {
    let life = dusk(deed(madeOut(sat('counts', 1)).life, 'ask', { who: 'counts' }));
    const kinds = new Set<string>();
    let homes = 0;
    for (let i = 0; i < 7; i++) {
      kinds.add(at(life).none ? 'nothing' : at(life).tonight!.goal.kind);
      life = pass(life, 45);
      if (at(life).own) {
        homes += 1;
        life = deed(deed(life, 'told'), 'close');
      }
      life = on(answered(life));
    }
    expect(kinds.size).toBeGreaterThan(3);
    expect(homes).toBeGreaterThan(0);
  });

  test('habits make out what somebody went by while nobody is there, spend no more than there is, and whose pages it was waits', () => {
    let life: Life = { ...sat('sings', 1), habits: [], wonder: 2000, ennui: 60 };
    life = { ...life, firsts: { ...life.firsts, 'signal:understudy.page': 0, 'signal:understudy.fits': 0, 'deed:understudy.guess': 0, 'deed:understudy.turn': 0 } };
    const write = (key: string, does: string, args: Args) => { life = game.step(life, { do: 'write', habit: { name: does, when: { p: 'understudy', key }, ifs: [], dos: [{ p: 'understudy', key: does, args }] } }); };
    write('page', 'guess', { card: '@parts', way: '@middle' });
    write('fits', 'turn', {});
    const spare = { ...life, ennui: 60 };
    const night = pass(spare, 8 * 3600, false);
    expect(at(night).folk.sat).toMatchObject({ open: PAGES_OF, done: true });
    expect(at(night).folk.found).toEqual(at(spare).folk.found);
    expect(at(pass(night, 3)).folk.found.at(-1)).toMatchObject({ who: 'sings' });
    expect(pass({ ...spare, ennui: 0 }, 8 * 3600, false).ennui).toBeGreaterThanOrEqual(0);
  });

  test('where two evenings part is where the first thing is done on one of them alone', () => {
    const { pages, wall } = at(sat('gentle', 0)).folk.sat!;
    for (const e of pages) {
      const [page, plain] = [pageOf(beside(rich), e, { wall }), pageOf(beside(rich), e, { wall }, PLAIN)];
      const part = parts(page, plain)!;
      const done = (n: typeof page) => n.calls.some((c) => c.at - n.from === part.at && c.did.some((d) => d.key === part.does));
      expect([done(page), done(plain)]).toEqual([part.theirs, !part.theirs]);
      expect(parts(page, page)).toBeUndefined();
    }
  });
});

test('the morning after everybody has gone from the wall next door begins with that', () => {
  const all = createGame(pastimes, twists, rooms);
  let { life } = read(readFileSync(new URL('./saves/v7-pastime-8-end.json', import.meta.url), 'utf8'), all.pastimes);
  life = { ...life, ennui: 100, wonder: 2000, firsts: { ...life.firsts, 'signal:understudy.evening': 0, 'deed:understudy.leave': 0 } };
  life = all.step(life, { do: 'write', habit: { name: 'leave', when: { p: 'understudy', key: 'evening' }, ifs: [], dos: [{ p: 'understudy', key: 'leave', args: {} }] } });
  for (let i = 0; i < 20; i++) life = all.step(life, { do: 'pass', to: life.now + 5, here: true, at: 'understudy' });
  life = structuredClone(all.step(life, { do: 'deed', p: 'understudy', key: 'leave' }));
  // As a habit does it: then the evening is over by itself.
  at(life).slipped!.by = life.habits.at(-1)!.id;
  life = all.step(life, { do: 'pass', to: life.now + 5, here: true, at: 'understudy' });
  life = all.step(all.step(all.step(life, { do: 'leave' }), { do: 'pass', to: life.now + 28_800 }), { do: 'return' });
  expect(at(life).end).toBe(3);
  expect(forGood(all.pastimes, life, life.past.at(-1)!, 2).map((t) => t.kind)).toEqual(['empty']);
});

test('the fox sits where a card would first do something else, before it is dark for that, and looks at what decides it there', () => {
  let n = 0;
  for (const life of evenings) {
    const { tonight, wall, book, open, none } = at(life);
    if (isWhose(life)) continue;
    for (const a of open) {
      const s = none ? spotIn(beside(life), book, tonight!, wall, a.id, a.key) : spotOf(beside(life), tonight!, wall, a.id, a.key);
      const [{ id, key }] = changesOf(a.id, a.key) as [{ id: number; key: string }];
      expect(s?.on, a.key).toBe(readingOf(key, wall.find((c) => c.id === id)!));
      const e = none ? book[s!.page!]! : tonight!;
      const did = effect(live(beside(life), e, wall), live(beside(life), e, wall, changed(life, e, wall, a)));
      const ends = [...did.outs, ...did.spans.map(([, b]) => b), ...did.lit.map(([, b]) => b)];
      expect(s!.at, a.key).toBeLessThanOrEqual(Math.max(...ends));
      n += 1;
    }
  }
  expect(n).toBeGreaterThan(20);
});

test('it comes once several things have led nowhere, whatever numbers they were tried with, and looks at something after some more', () => {
  const all = [[1, '0wick.under.300'], [1, '0wick.under.700'], [1, '0wick.atLeast.300'], [1, '>low'], [2, '-1'], [2, '0wax.under.300'], [2, '1force.under.2'], [3, '>low']] as const;
  const names = new Set(all.map(([id, key]) => aboutOf(id, key)));
  expect(names.size).toBe(all.length - 1);
  // What was tried last may still be it.
  expect([COMES, COMES + 1, LOOKS, LOOKS + 1].map(foxAt)).toEqual(['away', 'sits', 'sits', 'looks']);
});

test('of what has been tried in vain that is grey which does nothing with any number, and never what would do it, and where there is nothing for tonight that is all of it', () => {
  let nothing = 0;
  for (const life of evenings) {
    const { tonight, wall, book, open, none, known, hole } = at(life);
    if (isWhose(life) || hole || tonight!.goal.kind === 'both') continue;
    for (const h of wall) {
      const tried = new Set(waysOf(beside(life), tonight!, wall, h).map((w) => aboutOf(h.id, w.key)));
      const grey = hopeless(beside(life), tonight!, book, wall, h, tried);
      const does_ = open.filter((a) => a.id === h.id && !known.some((k) => k.id === a.id && k.kind === a.kind)).map((a) => aboutOf(a.id, a.key));
      if (none) { expect(grey).toEqual(tried); nothing += 1; } else expect(does_.filter((x) => grey.has(x))).toEqual([]);
      expect(hopeless(beside(life), tonight!, book, wall, h, new Set()).size).toBe(0);
    }
  }
  expect(nothing).toBeGreaterThan(3);
});

test('after that a page of their book lies open for whoever tries on, and then another one', () => {
  expect([LOOKS + 1, LOOKS + 2, LOOKS + 3, LOOKS + 4].map(turnedBy)).toEqual([0, 1, 1, 2]);
});

test('what is grey goes by the evenings on which a card would be tried: fewer of them for whoever has one in their hand', () => {
  const life = evenings.find((l) => at(l).book.length === PAGES && !isWhose(l))!;
  const { book } = at(life);
  const of = (pens: number, doubt: number) => inTheWay({ book, unread: false, pens, doubt });
  expect([of(0, 0), of(1, 0), of(1, 1), of(1, PAGES)]).toEqual([book, [], book.slice(-1), book]);
});

test('the page that is turned over is the one that is in the way, or the one on which the fox sits, and each only once', () => {
  const { book } = at(evenings.find((l) => at(l).book.length === PAGES)!);
  const s = { book, unread: false };
  expect(toTurn(s, () => false, (e) => e === book[0], 1)).toBe(0);
  expect(toTurn(s, () => false, () => false, 1)).toBe(1);
  expect(toTurn(s, (i) => i === 1, () => false, 1)).toBe(2);
  expect(toTurn(s, () => true, () => true)).toBeUndefined();
});

describe('how a card has failed', () => {
  const said = (life: Life, e: Evening, wall: readonly Card[], id: number, next: Card[], goal = ANY_TIME) => {
    const [was, night] = [live(beside(life), e, wall), live(beside(life), e, wall, next)];
    const why = blame(was, night, next, goal);
    const chain = chainOf(was, night, wall, next, [id], why);
    return { why, chain, says: chain ? sayChain(next, night, chain, [id], 'Your', beside(life).say) : [] };
  };

  test('is told from the card that was changed on, in no more than two sentences, whatever gave way in the end', () => {
    const ends = new Set<string>();
    for (const life of evenings.filter((_, i) => i % 3 === 0)) {
      const { wall, book } = at(life);
      for (const h of wall) for (const [i, w] of waysOf(beside(life), book[0]!, wall, h).entries()) {
        const next = withWay(wall, h.id, w.draft);
        if (i % 9 !== 0 || holds(live(beside(life), book[0]!, wall), live(beside(life), book[0]!, wall, next))) continue;
        const { why, chain, says } = said(life, book[0]!, wall, h.id, next);
        if (!chain) { expect(why.some((b) => b.finger.startsWith(`${h.id}.`)), w.key).toBe(true); continue; }
        ends.add(chain.gave?.why ?? 'none');
        expect(chain.id).toBe(h.id);
        expect(says.length).toBeLessThanOrEqual(2);
        expect(says[0]).toContain(`${nameOn(next, h.id, [h.id], 'your')} `.replace(/^./, chain.how === 'waits' ? 'Y' : 'y'));
        if (chain.gave) expect(chain.gave.at).toBeGreaterThanOrEqual(chain.what?.key === 'out' ? chain.what.by : chain.at);
      }
    }
    expect(ends.size).toBeGreaterThan(2);
  });

  test('blames no card that says no every evening, because it waits for the same thing as the one that was changed', () => {
    const life = evenings[0]!;
    const card = (id: number, when: string, does: string, ...ifs: [string, 'under' | 'atLeast', number][]): Card => ({ id, name: '', when: { p: 'ember', key: when }, ifs: ifs.map(([key, op, v]) => ({ p: 'ember', key, op, v })), dos: [{ p: 'ember', key: does, args: {} }] });
    const wall = [card(1, 'dark', 'light'), card(2, 'draught', 'feed', ['wax', 'under', 500]), card(3, 'draught', 'shield', ['wick', 'atLeast', 300]), card(4, 'smoke', 'trim')];
    const next = wall.with(2, card(3, 'draught', 'shield', ['wick', 'atLeast', 300], ['wax', 'under', 700]));
    const e: Evening = { n: 21, seed: 56626, age: 300, sent: [{ what: 'matches', at: 551 }], goal: { kind: 'stay', at: 720, to: 840 } };
    const { why, says } = said(life, e, wall, 3, next, e.goal);
    expect(why[0]).toMatchObject({ finger: '2.1', at: 681 });
    expect(says).toEqual(['At 11:21 the tallow is at 7.4 tenths, so your hand card says no, and at 11:51 it goes out in the draught.', 'Then it is to be lit again, and there is no match in the house.']);
  });
});

test('a page of which nobody knows yet what comes of a card says so, and only one that lies open says that nothing does', () => {
  const page = (shut: 'noes' | 'all' | undefined, noes: number, found?: string) => sayPage({ shut, noes, found, times: 'twice' });
  expect(page('noes', 2)).toEqual({ asks: true, say: 'no twice, and what comes of it they find out first' });
  expect(page('all', 0).asks).toBe(true);
  // Where it never says no nothing is any different.
  expect(page('noes', 0)).toEqual({ asks: false, say: '' });
  expect(page(undefined, 2).say).toMatch(/nothing comes of it/);
  expect(page(undefined, 2, 'goes out at 4:51')).toEqual({ asks: false, say: 'goes out at 4:51' });
});

describe('what is brought home', () => {
  const one = evenings.find((l) => !isWhose(l) && !at(l).none && at(l).open.some((a) => a.tags.includes('number')))!;

  test('a hand that has thought of something has a question for its cards at home, and some ennui, and a habit has neither', () => {
    const { brought } = at(one);
    const a = at(one).open.find((x) => x.tags.includes('number'));
    const byHand = slip(one, a!);
    expect(at(byHand).brought).toEqual(earns(brought));
    expect(byHand.ennui - one.ennui).toBe(THOUGHT);
    const { when, dos } = { when: { p: 'understudy', key: 'evening' }, dos: [{ p: 'understudy', key: 'slip', args: { way: '@number', habit: '@any' } }] };
    // Whoever writes in the very second in which it begins is not told of it again.
    const then = pass(one, 2);
    const known = { ...then, ennui: 500, wonder: 2000, firsts: { ...then.firsts, 'signal:understudy.evening': 0, 'deed:understudy.slip': 0 } };
    const does = pass(game.step(known, { do: 'write', habit: { name: 'x', when, ifs: [], dos } }), 30);
    expect(at(does).slipped).not.toBeNull();
    expect(at(does).brought).toEqual(brought);
  });

  test('which of them is chosen by hand, each once, and there are no more than there are', () => {
    let life: Life = structuredClone(one);
    delete at(life).brought;
    expect(game.step(life, { do: 'deed', p: 'understudy', key: 'bring', args: { question: 'since' } })).toBe(life);
    life = slip(life, at(life).open[0]!);
    life = deed(life, 'bring', { question: 'since' });
    expect(life.firsts).toHaveProperty('sense:understudy.since');
    expect(at(life).brought).toEqual({ owed: 0, had: ['since'] });
    expect(left(at(life).brought)).toEqual(['noes', 'next']);
    let all = at(life).brought;
    for (let i = 0; i < 5; i++) all = earns(all);
    expect(all!.owed).toBe(QUESTIONS.length - 1);
  });

  test('a life from before there was anything to bring home goes on, and has its first question for the next thing that is found', () => {
    const old = read(readFileSync(new URL('./saves/v20-pastimes-2-6-and-8.json', import.meta.url), 'utf8'), createGame(pastimes, twists, rooms).pastimes).life;
    expect(at(old).brought).toBeUndefined();
    let life = createGame(pastimes, twists, rooms).step(old, { do: 'pass', to: old.now + 5, here: true });
    const s = at(life);
    if (s.own && !s.own.done) life = deed(life, 'told');
    if (at(life).own) life = deed(life, 'close');
    if (at(life).slipped) life = deed(life, 'on');
    life = dusk(life);
    expect(at(answered(life)).brought).toEqual({ owed: 1, had: [] });
  });

  /** What became in six hours with nobody there of these, all of which cup a hand when a draught is coming, beside whoever strikes a match and feeds it. */
  const after = (...asks: HabitDraft['ifs'][]): Habit[] => {
    const firsts = Object.fromEntries(QUESTIONS.map((q) => [`sense:understudy.${q}`, 0]));
    let life: Life = { ...second, ennui: 999, wonder: 4000, habits: [], twists: [], firsts: { ...second.firsts, ...firsts }, deal: ['ember', 'understudy'], pastimes: opened(1).pastimes };
    const write = (key: string, does: string, ifs: HabitDraft['ifs']) => { life = game.step(life, { do: 'write', habit: { name: 'x', when: { p: 'ember', key }, ifs, dos: [{ p: 'ember', key: does, args: {} }] } }); };
    for (const ifs of asks) write('draught', 'shield', ifs);
    write('dark', 'light', []);
    write('low', 'feed', []);
    expect(life.habits).toHaveLength(asks.length + 2);
    return pass(life, 6 * 3600, false).habits.slice(0, asks.length);
  };
  const does = (...asks: HabitDraft['ifs'][]): number[] => after(...asks).map((h) => h.done);
  const card = (key: string, op: 'atLeast' | 'is', v: number | string) => [{ p: 'understudy', key, op, v }] as HabitDraft['ifs'];

  test('a card that asks how often it has said no does its part every so many times, and one that asks what the one before it did only where that has done nothing', () => {
    const [always, other, third] = [does([]), does(card('noes', 'atLeast', 1)), does(card('noes', 'atLeast', 2))].map(([n]) => n!) as [number, number, number];
    expect(always).toBeGreaterThan(20);
    expect(Math.abs(other - always / 2)).toBeLessThan(always / 6);
    expect(Math.abs(third - always / 3)).toBeLessThan(always / 6);
    // The two of them share it.
    const [a, b] = does(card('noes', 'atLeast', 2), card('next', 'is', 'nothing')) as [number, number];
    expect(b).toBeGreaterThan(a);
    const [, last] = after([], card('next', 'is', 'nothing')) as [Habit, Habit];
    expect([last.done, last.calls.some((c) => c.card === 1)]).toEqual([0, true]);
  });

  test('one that asks when it last did anything lets so long go by, however often it is called meanwhile', () => {
    const [n] = does(card('since', 'atLeast', 60)) as [number];
    expect(n).toBeGreaterThan(2);
    expect(n).toBeLessThanOrEqual(6);
  });

  test('what is about the habit that asks has no number where none does, so that no hand makes a superstition of it', () => {
    for (const q of QUESTIONS) expect(understudy.senses[q]!.read(at(one), game.look(one, 'understudy')), q).toBe('');
  });
});

test('the numbers on an evening are never written over each other, however close the card was asked', () => {
  let seed = 7;
  const roll = (n: number) => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor(seed / 7) % n; };
  for (const [width, lines] of [[374, 3], [374, 2], [1100, 4]] as const) for (let i = 0; i < 300; i++) {
    const all = Array.from({ length: 1 + roll(lines * 14) }, () => ({ mid: roll(width), half: 6 + roll(5) })).sort((a, b) => a.mid - b.mid);
    const at = written(all, width, lines);
    at.forEach(({ mid, up }, k) => {
      expect(up).toBeLessThan(lines);
      expect(mid - all[k]!.half).toBeGreaterThanOrEqual(0);
      expect(mid + all[k]!.half).toBeLessThanOrEqual(width);
      at.forEach((x, j) => { if (j > k && x.up === up) expect(x.mid - all[j]!.half).toBeGreaterThan(mid + all[k]!.half); });
    });
  }
  // One that has room stays where its ring is, and of two that are close the later one is a line higher.
  expect(written([{ mid: 50, half: 8 }, { mid: 55, half: 8 }, { mid: 90, half: 8 }], 374, 3)).toEqual([{ mid: 50, up: 0 }, { mid: 55, up: 1 }, { mid: 90, up: 0 }]);
});

test('several things can be changed on one card before it is written down, each of them on its own', () => {
  let life = games[0]!.at(-1)!;
  life = dusk(on(deed(life, 'over')));
  for (let i = 0; i < 400 && !(at(life).folk.sat?.open); i++) life = pass(life, 1);
  const sat = at(life).folk.sat!;
  const [e, card] = [sat.pages[0]!, sat.mine[0]!];
  const all = waysOf(beside(life), e, sat.mine, card);
  const [when, wick, wax] = [all.find((w) => w.card === 0)!, all.find((w) => /wick\.under/.test(w.key))!, all.find((w) => /wax\.atLeast/.test(w.key))!];
  const keys = [wax, when, wick].map((w) => w.key).join(' ');
  const both = { ...card, when: when.draft.when, ifs: [...card.ifs, wax.draft.ifs.at(-1), wick.draft.ifs.at(-1)] };
  expect(cardBy(beside(life), e, sat.mine, card.id, keys)).toEqual(both);
  expect(cardBy(beside(life), e, sat.mine, card.id, `${keys} nothing`)).toBeUndefined();
  const written = deed(life, 'guess', { card: String(card.id), way: keys });
  expect(at(written).folk.sat!.mine.find((c) => c.id === card.id)).toEqual(both);
  // What was written can be left out again, and the rest of it stays.
  const now = at(written).folk.sat!.mine;
  const out = waysOf(beside(written), e, now, both as typeof card).find((w) => w.key === '-1')!;
  expect(cardBy(beside(written), e, now, card.id, out.key)!.ifs).toEqual([wick.draft.ifs.at(-1)]);
});

describe('no evening is like the one before', () => {
  const later = whole(5, { finished: { ember: 1, understudy: 1 } });
  /** Evenings on an old save on which it has gone on for weeks, each with what was said meanwhile. */
  const old = read(readFileSync(new URL('./saves/v13-pastime-8-after.json', import.meta.url), 'utf8'), createGame(pastimes, twists, rooms).pastimes).life;
  const weeks: Life[] = [old];
  const said: string[] = [];
  const tried: string[] = [];
  for (let i = 0; i < 12; i++) {
    const life = weeks.at(-1)!;
    let next = pass(life, 45);
    const { own } = at(next);
    if (own) {
      tried.push(`${own.id} ${own.key}`);
      next = deed(deed(next, 'find', { card: String(own.id), way: own.key }), 'close');
    }
    next = on(answered(next));
    said.push(...next.lately.filter((t) => t.p === 'understudy' && t.at > life.now).map((t) => understudy.tales[t.kind]!.say[(t.way ?? 0) % understudy.tales[t.kind]!.say.length]!(t.d)));
    weeks.push(next);
  }
  const kindOf = (l: Life) => at(l).tonight!.goal.kind;

  test('what is wanted is never what was wanted the evening before, and there are nine things to be wanted', () => {
    // At the end it is the same hole at the same minute, and that is what it is about.
    for (const all of [...games.map((x) => x.filter((l) => at(l).end < 2)), later.filter((l) => at(l).end < 2), weeks]) all.slice(1).forEach((l, i) => expect(kindOf(l), `evening ${at(l).evenings}`).not.toBe(kindOf(all[i]!)));
    expect(new Set([...evenings, ...later, ...weeks].map(kindOf)).size).toBe(9);
  });

  test('what is heard next door is new for more than ten evenings, and so is what they try over here', () => {
    expect(said.length).toBeGreaterThan(15);
    expect(said.filter((x, i) => said.indexOf(x) !== i)).toEqual([]);
    expect(tried.length).toBeGreaterThan(1);
    expect(tried.filter((x, i) => tried.indexOf(x) !== i)).toEqual([]);
  });

  test('where it takes two cards neither does it alone, and they never make out which of them it was', () => {
    const all = [...evenings, ...later, ...weeks].filter((l) => kindOf(l) === 'both' && !at(l).none);
    expect(all.length).toBeGreaterThan(2);
    for (const life of all) for (const f of at(life).open) {
      const { tonight, wall, known, book } = at(life);
      const two = changesOf(f.id, f.key);
      expect(new Set(two.map((c) => c.id)).size).toBe(2);
      // Or it would do it, and they would find it, or nobody could think it through: it says no at every turn.
      const noes = (c: { id: number; key: string }) => book.reduce((n, e) => n + live(beside(life), e, wall, changed(life, e, wall, c)).calls.filter((x) => x.h === c.id && x.card > 0).length, 0);
      for (const c of two) if (does(tonight!.goal, effect(live(beside(life), tonight!, wall), live(beside(life), tonight!, wall, changed(life, tonight!, wall, c))))) expect(book.some((e) => !holds(live(beside(life), e, wall), live(beside(life), e, wall, changed(life, e, wall, c)))) || noes(c) > FEW).toBe(true);
      expect(at(slip(life, f)).known).toEqual(known);
    }
    // On any other evening they would notice two things.
    const other = evenings.find((l) => kindOf(l) === 'dark' && !at(l).none)!;
    const [f] = at(other).open;
    const more = at(other).wall.find((h) => h.id !== f!.id)!;
    expect(at(game.step(other, { do: 'deed', p: 'understudy', key: 'slip', args: { habit: String(f!.id), way: `${f!.key}+${more.id}:0wick.under.300` } }))).toEqual(at(other));
  });

  test('a card that is out of reach cannot be changed, and the one within reach will do', () => {
    const life = [...evenings, ...later, ...weeks].find((l) => kindOf(l) === 'reach')!;
    const { open, tonight, wall } = at(life);
    expect(open.every((f) => f.id === tonight!.goal.only)).toBe(true);
    for (const h of wall) if (h.id !== tonight!.goal.only) for (const w of waysOf(beside(life), tonight!, wall, h)) expect(at(game.step(life, { do: 'deed', p: 'understudy', key: 'slip', args: { habit: String(h.id), way: w.key } }))).toEqual(at(life));
  });

  test('a page that nobody has shown the player can show a card up, and then it has been shown', () => {
    const life = [...evenings, ...later, ...weeks].find((l) => kindOf(l) === 'page')!;
    const { book, wall, tonight, unread } = at(life);
    expect([unread, book.at(-1)!.n]).toEqual([true, UNREAD]);
    const shows = (e: Evening, w: { id: number; key: string }) => !holds(live(beside(life), e, wall), live(beside(life), e, wall, changed(life, e, wall, w)));
    const astray = wall.flatMap((h) => waysOf(beside(life), tonight!, wall, h).map((w) => ({ id: h.id, key: w.key, kind: w.kind })))
      .find((w) => !at(life).known.some((k) => k.id === w.id && k.kind === w.kind) && does(tonight!.goal, effect(live(beside(life), tonight!, wall), live(beside(life), tonight!, wall, changed(life, tonight!, wall, w)))) && shows(book.at(-1)!, w) && !book.slice(0, -1).some((e) => shows(e, w)))!;
    // Whoever is stuck there is not led to it: nothing goes grey for that page, and it is not turned over.
    expect(inTheWay({ ...at(life), pens: 0 })).toEqual(book.slice(0, -1));
    expect(hopeless(beside(life), tonight!, inTheWay({ ...at(life), pens: 0 }), wall, wall.find((c) => c.id === astray.id)!, new Set([aboutOf(astray.id, astray.key)])).size).toBe(0);
    expect(toTurn(at(life), (i) => i < book.length - 1, () => true, book.length - 1)).toBeUndefined();
    const found = slip(life, astray);
    expect(at(found)).toMatchObject({ unread: false, slipped: { end: 'caught', page: book.length - 1 } });
    expect(at(on(answered(life)))).toMatchObject({ unread: false });
  });

  test('somebody else has been at a card: whoever points at it is right, and whoever points at another is told which it was', () => {
    const life = [...evenings, ...later, ...weeks].find(isWhose)!;
    const [a] = at(life).open;
    expect(at(answered(life)).slipped).toMatchObject({ id: a!.id, end: 'right' });
    expect(at(answered(life)).slipped!.why.length).toBeGreaterThan(0);
    const not = at(life).wall.find((h) => h.id !== a!.id)!.id;
    expect(at(deed(life, 'point', { card: String(not) })).slipped).toMatchObject({ id: a!.id, not, end: 'wrong' });
    expect(at(game.step(life, { do: 'deed', p: 'understudy', key: 'slip', args: { habit: String(a!.id), way: a!.key } }))).toEqual(at(life));
    // A habit goes by what anybody would, and is sometimes right.
    for (const card of ['@last', '@idle']) expect(['right', 'wrong']).toContain(at(deed(life, 'point', { card })).slipped!.end);
    const fits = understudy.deeds.point!.fits!(at(life), { card: String(a!.id) }, game.look(life, 'understudy'));
    for (const x of fits) expect(at(deed(life, 'point', { card: x.replace('card=', '') })).slipped!.end).toBe('right');
  });

  test('a good turn lets it burn when somebody passes, and teaches them nothing', () => {
    const life = [...evenings, ...later, ...weeks].find((l) => kindOf(l) === 'burn')!;
    const { tonight, wall, open } = at(life);
    const { at: from, to } = tonight!.goal;
    for (const f of open) expect(burns(live(beside(life), tonight!, wall, changed(life, tonight!, wall, f)), from + STEP, to)).toBe(true);
    expect(at(answered(life))).toMatchObject({ known: at(life).known, slipped: { end: 'dark', due: false } });
  });

  test('what follows a thought is another one, wherever there is a choice', () => {
    const last = (l: Life) => at(l).last;
    const names = weeks.filter((l) => !at(l).none && !['number', 'word'].includes(at(l).open[0]!.main[0])).map((l) => [last(l), at(l).open[0]!.main[0]]);
    expect(names.filter(([was, is]) => was === is).length).toBeLessThanOrEqual(1);
  });
});

test.each(['v13-pastime-8', 'v13-pastime-8-after'])('a life that was left in the middle of an evening, before there was more to be wanted, goes on with that evening: %s', (name) => {
  const text = readFileSync(new URL(`./saves/${name}.json`, import.meta.url), 'utf8');
  const { life } = read(text, createGame(pastimes, twists, rooms).pastimes);
  const { tonight, open, book, wall, evenings: n } = (JSON.parse(text) as { life: Life }).life.pastimes.understudy!.s as Understudy;
  expect(at(life)).toMatchObject({ tonight, open, book, wall, before: tonight!.goal.kind, unread: false });
  const next = on(answered(life));
  expect(at(next).evenings).toBe(n + 1);
  expect(at(next).tonight!.goal.kind).not.toBe(tonight!.goal.kind);
});

test('whatever would do it tonight can be done with the four lines and by pressing their names, also where a curtain has to come off, and what they know is in nobody’s way', () => {
  let off = 0;
  const all = [...games.flat(), ...evenings.map((l) => ({ ...l }))].filter((l) => !at(l).none && !at(l).hole && at(l).end === 0 && !isWhose(l));
  const wants = (card: Card, ways: ReturnType<typeof waysOf>, key: string, known: (w: (typeof ways)[number]) => string | false) => {
    const k = READ.find((x) => x === readingOf(key, card))!;
    const stops = stopsOf(card, k, ways, known);
    expect([...stops.atLeast, ...stops.under].find((x) => x.key === key), key).toMatchObject({ key });
    expect([...stops.atLeast, ...stops.under].find((x) => x.key === key)!.shut || false).toBe(false);
    // Pressing goes round, and never stops at what is refused.
    const seen: string[] = [];
    let hangs = { atLeast: '', under: '' };
    for (let i = 0; i < 4; i++) {
      const { op, key: to } = turn({ stops, hangs });
      if (to === '') break;
      expect(stops[op].find((x) => x.key === to)!.shut || false).toBe(false);
      seen.push(to);
      hangs = { atLeast: '', under: '', [op]: to };
    }
    const way = (x: string) => (x.startsWith('-') ? x : x.split('.')[1]);
    expect(seen.map(way), key).toContain(way(key));
  };
  for (const life of all) for (const a of at(life).open) for (const { id, key } of changesOf(a.id, a.key)) {
    if (key.startsWith('>')) continue;
    const card = at(life).wall.find((c) => c.id === id)!;
    const ways = waysOf(beside(life), at(life).tonight!, at(life).wall, card);
    wants(card, ways, key, (w) => at(life).known.some((k) => k.id === id && k.kind === w.kind) && 'known');
  }
  // A card that asks for a gust before it strikes a match, and they know every other number.
  const life = evenings[0]!;
  const card: Card = { id: 1, name: '', when: { p: 'ember', key: 'dark' }, ifs: [{ p: 'ember', key: 'force', op: 'atLeast', v: 2 }], dos: [{ p: 'ember', key: 'light', args: {} }] };
  const ways = waysOf(beside(life), at(life).tonight!, [card], card);
  for (const w of ways.filter((x) => x.key.startsWith('-'))) { wants(card, ways, w.key, (x) => x.kind === 'dark.force.atLeast' && 'known'); off += 1; }
  expect(off).toBe(1);
});

test('with what a card has fooled them is said in words that go together, whatever was changed about it', () => {
  expect(fooledWith(['draught-stale'])).toBe('without the air in the hand');
  expect(fooledWith(['low.wick.under', 'low>dark', 'low-wax'])).toBe('with the wick under, with another “when” and without the tallow');
  for (const life of games.flat()) for (const { kind } of at(life).known) expect(fooledWith([kind]), kind).toMatch(/^with(out)? (the|another) (?!.*(undefined|with ))/);
});

test('a curtain covers just what its card says no to', () => {
  const values = { wick: [0, 95, 100, 299, 300, 301, 899, 1000], wax: [0, 99, 100, 640, 999], stale: [0, 1, 2, 5, 6, 11], force: [1, 2, 3] };
  const steps = { wick: [100, 300, 900], wax: [100, 600], stale: [2, 6, 10], force: [1, 2, 3] };
  for (const key of ['wick', 'wax', 'stale', 'force'] as const) for (const v of steps[key]) for (const op of ['under', 'atLeast'] as const) for (const n of values[key]) {
    const covered = op === 'atLeast' ? placeOf(key, n) < hemOf(key, v) : placeOf(key, n) >= hemOf(key, v);
    expect(covered, `${key} ${op} ${v}: ${n}`).toBe(!passes({ p: 'ember', key, op, v }, n));
  }
  // Whichever hem is nearer is the one that is taken hold of, and one that cannot hang anywhere never is.
  const stops = [{ x: 0, key: '' }, { x: 0.3, key: 'a' }];
  expect(taken(0.4, { hem: 0.3, stops }, { hem: 1, stops })).toBe('atLeast');
  expect(taken(0.9, { hem: 0.3, stops }, { hem: 1, stops })).toBe('under');
  expect(taken(0.1, { hem: 0, stops: [] }, { hem: 1, stops })).toBe('under');
  expect(nearest(stops, 0.2)!.key).toBe('a');
});

test('two cards that are named as they hang teach what the deal was after, whichever two they are', () => {
  const life = [...evenings].filter((l) => at(l).tonight!.goal.kind === 'both' && !at(l).none);
  expect(life.length).toBeGreaterThan(0);
  for (const l of life) for (const f of at(l).open) {
    const ids = changesOf(f.id, f.key).map((c) => at(l).wall.findIndex((h) => h.id === c.id));
    expect(ids).toEqual([...ids].sort((a, b) => a - b));
    expect(understudy.deeds.slip!.fits!(at(l), { habit: String(f.id), way: f.key }, game.look(l, 'understudy'))).toContain('way=@both');
    const after = at(slip(l, f));
    expect(after.words).toContain('both');
    expect(after.last).toMatch(/^both /);
    // One that was not looked for is as good.
    const other = structuredClone(l);
    at(other).open = [];
    expect(at(slip(other, f))).toMatchObject({ met: after.met, last: after.last });
  }
});

test.each(['v13-pastime-8', 'v13-pastime-8-after', 'v11-pastime-8'])('whoever leaves them alone on an evening from before that is not asked for the same again: %s', (name) => {
  const { life } = read(readFileSync(new URL(`./saves/${name}.json`, import.meta.url), 'utf8'), createGame(pastimes, twists, rooms).pastimes);
  const { kind } = at(life).tonight!.goal;
  expect(at(life).before).toBe(kind);
  expect(at(on(deed(life, 'leave'))).tonight!.goal.kind).not.toBe(kind);
});

describe('an evening that goes by before somebody who is new next door', () => {
  const life = games[0]![0]!;
  const acts = actsOf(live(beside(life), at(life).tonight!, at(life).wall));
  /** Every look at it until it is over. */
  const looks = (jumps: boolean) => { const all = []; for (let ms = 0, m; (m = momentOf(acts, ms, jumps)); ms += 50) all.push(m); return all; };

  test('goes from card to card, each of them at the minute at which it does something, and is over within a quarter of a minute', () => {
    for (const jumps of [false, true]) {
      const all = looks(jumps);
      expect(all.length * 50).toBeLessThan(15_000);
      expect(all.map((m) => m.t)).toEqual(all.map((m) => m.t).toSorted((a, b) => a - b));
      // Each card that does anything that evening is seen at it.
      expect(new Set(all.map((m) => m.h).filter((h) => h > 0))).toEqual(new Set(acts.map((a) => a.h)));
      for (const m of all) if (m.h > 0) expect(acts).toContainEqual({ at: m.t, h: m.h });
    }
  });
  test('stands still at each of them where nothing is to move', () => {
    for (const m of looks(true)) expect(acts.map((a) => a.at)).toContain(m.t);
  });
});

test('marks that lie on top of each other make room, in their order, and none of them leaves its place between two hems', () => {
  expect(apart([10, 40], 0, 50, 8)).toEqual([10, 40]);
  expect(apart([20, 20, 20], 0, 50, 8)).toEqual([20, 28, 36]);
  expect(apart([49, 48], 0, 50, 8)).toEqual([50, 42]);
  const many = apart([5, 5, 5, 5, 5, 5], 0, 20, 8);
  expect(Math.min(...many)).toBeGreaterThanOrEqual(0);
  expect(Math.max(...many)).toBeLessThanOrEqual(20);
  expect(new Set(many).size).toBe(6);
});
