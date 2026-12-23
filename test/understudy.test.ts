import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { createGame } from '../src/core/game.ts';
import { passes } from '../src/core/habits.ts';
import { read } from '../src/core/save.ts';
import type { Args, Life } from '../src/core/types.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { waysOf } from '../src/pastimes/understudy/deal.ts';
import { blame, DARK, darkFor, holds, live, outs, withWay } from '../src/pastimes/understudy/hour.ts';
import { PAGES, understudy, wallHere, type Understudy } from '../src/pastimes/understudy/rules.ts';
import { twists } from '../src/twists/index.ts';

const game = createGame(pastimes, twists);
const second = read(readFileSync(new URL('./saves/v5-second-life.json', import.meta.url), 'utf8'), game.pastimes).life;

/** A later life in which it has just opened. */
function opened(seed: number): Life {
  const place = (s: unknown) => ({ ...second, seed, here: second.now, deal: ['ember', 'understudy'], twists: [], known: { ...second.known },
    pastimes: { ember: second.pastimes.ember!, understudy: { v: 1, opened: second.now, folded: false, next: second.now + 1, s } } });
  return place(understudy.begin(game.look(place({}), 'understudy')));
}
const at = (life: Life) => life.pastimes.understudy!.s as Understudy;
const beside = (life: Life) => game.look(life, 'understudy').beside!;
const pass = (life: Life, seconds: number, here = true) => game.step(life, { do: 'pass', to: life.now + seconds, here });
function dusk(life: Life): Life {
  for (let i = 0; i < 300 && !at(life).tonight; i++) life = pass(life, 1);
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
  life = deed(life, 'on');
  return dusk(at(life).here?.tried ? deed(life, 'keep', { out: 'none' }) : life);
}

/** A game of so many evenings, by the first answer to each. */
function evenings(seed: number, n: number): Life[] {
  const all = [dusk(opened(seed))];
  while (all.length < n) {
    const life = all.at(-1)!;
    all.push(on(at(life).page < 0 ? slip(life, at(life).open[0]!) : deed(life, 'leave')));
  }
  return all;
}
const games = [3, 4, 5].map((seed) => evenings(seed, 10));

describe('next door', () => {
  test('on every evening there is a card that does it, or one evening in their book that shows up all of them', () => {
    let quiet = 0;
    for (const life of games.flat()) {
      const { open, page, tonight, book, wall, known } = at(life);
      expect(open.length).toBeGreaterThan(0);
      for (const f of open) {
        expect(known).not.toContain(f.kind);
        if (page < 0) expect(at(slip(life, f)).slipped).toMatchObject({ end: 'dark', long: f.dark * 10 });
        else {
          const w = waysOf(beside(life), tonight!, wall, wall.find((h) => h.id === f.id)!).find((x) => x.key === f.key)!;
          expect(holds(live(beside(life), book[page]!, wall), live(beside(life), book[page]!, wall, withWay(wall, f.id, w.draft)))).toBe(false);
        }
      }
      if (page >= 0) {
        quiet += 1;
        expect(at(deed(life, 'leave')).slipped!.end).toBe('right');
      }
    }
    expect(quiet).toBeGreaterThan(0);
  });

  test('the first evenings can be looked up, never two in a row have nothing, and their book is never thin', () => {
    for (const lives of games) {
      for (const [n, life] of lives.entries()) {
        const { open, page, book } = at(life);
        if (n < 3) expect(open.some((f) => f.nays === 0)).toBe(true);
        if (page >= 0) expect(at(lives[n + 1] ?? on(deed(life, 'leave'))).page).toBe(-1);
        expect(book.length).toBeGreaterThanOrEqual(Math.min(n + 1, PAGES - 1));
      }
    }
  });

  test('whoever comes has something to do with it: without them some card would do nothing', () => {
    for (const life of games.flat().filter((l) => at(l).page < 0)) {
      const { open, tonight, wall } = at(life);
      for (const x of tonight!.sent) {
        const without = { ...tonight!, sent: tonight!.sent.filter((y) => y !== x) };
        const does = (f: (typeof open)[number]) => {
          const w = waysOf(beside(life), tonight!, wall, wall.find((h) => h.id === f.id)!).find((y) => y.key === f.key)!;
          return darkFor(live(beside(life), without, wall), live(beside(life), without, wall, withWay(wall, f.id, w.draft))) >= DARK;
        };
        expect(open.every(does)).toBe(false);
      }
    }
  });

  test('a card that has fooled them is known, and is not taken again', () => {
    const [f] = at(games[0]![0]!).open;
    let life = slip(games[0]![0]!, f!);
    expect(at(life).known).toEqual([f!.kind]);
    life = on(life);
    const same = waysOf(beside(life), at(life).tonight!, at(life).wall, at(life).wall.find((h) => h.id === f!.id)!).filter((w) => w.kind === f!.kind);
    for (const w of same) expect(game.step(life, { do: 'deed', p: 'understudy', key: 'slip', args: { habit: String(f!.id), way: w.key } }).pastimes.understudy!.s).toEqual(at(life));
  });
});

test('what is said of a card that did not do is what really happened: what it saw it says no to, and what goes wrong can be seen', () => {
  const said = new Set<string>();
  for (const life of games.flat().slice(0, 12)) {
    const { wall, tonight, book } = at(life);
    for (const h of wall) for (const [i, w] of waysOf(beside(life), tonight!, wall, h).entries()) {
      if (i % 7 !== 0) continue;
      const changed = withWay(wall, h.id, w.draft);
      for (const e of [tonight!, ...book]) {
        const [without, night] = [live(beside(life), e, wall), live(beside(life), e, wall, changed)];
        const why = blame(without, night, changed);
        expect(why.length > 0).toBe(!holds(without, night));
        for (const b of why) {
          said.add(b.why);
          const [id, card] = b.finger.split('.').map(Number) as [number, number];
          if (b.why === 'refused') expect(passes(changed.find((x) => x.id === id)!.ifs[card - 1]!, b.saw!)).toBe(false);
          if (b.why === 'out') expect(outs(night)).toContain(b.at);
        }
        // Whoever is told no darkness is told when it went out.
        if (why.length > 0 && darkFor(without, night) < 4) expect(why.at(-1)!.why).toBe('out');
      }
    }
  }
  expect([...said]).toEqual(expect.arrayContaining(['refused', 'out', 'empty', 'lent']));
});

test('over here a card gets past only when no evening that was kept shows it up', () => {
  const ends = new Set<string>();
  for (const life of games.flat()) {
    const { open, page } = at(life);
    const next = deed(page < 0 ? slip(life, open[0]!) : deed(life, 'leave'), 'on');
    const { here, tonight } = at(next);
    if (!here?.tried || here.tried.end === 'idle') continue;
    const { end, id, key } = here.tried;
    ends.add(end);
    const wall = wallHere(beside(next));
    const w = waysOf(beside(next), tonight!, wall, wall.find((h) => h.id === id)!).find((x) => x.key === key)!;
    const shown = here.book.some((e) => !holds(live(beside(next), e, wall), live(beside(next), e, wall, withWay(wall, id, w.draft))));
    expect(shown).toBe(end === 'held');
    expect(here.book.length).toBeLessThanOrEqual(PAGES);
  }
  expect([...ends].toSorted()).toEqual(['held', 'past']);
});

test('the evening that comes is the same however the time was passed, and nobody looks for one in an empty room', () => {
  const life = slip(games[1]![4]!, at(games[1]![4]!).open[0]!);
  const [slow, fast] = [Array.from({ length: 60 }).reduce<Life>((l) => pass(l, 1), life), pass(life, 60)];
  expect(at(fast)).toEqual(at(slow));
  const away = pass(pass(life, 1), 100_000, false);
  expect(at(pass(away, 1, false))).toEqual(at(away));
});
