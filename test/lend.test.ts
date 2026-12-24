import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { createGame, fresh } from '../src/core/game.ts';
import { read } from '../src/core/save.ts';
import type { HabitDraft, Life } from '../src/core/types.ts';
// Their parts need the rules that they belong to, which begin here.
import { pastimes } from '../src/pastimes/index.ts';
import { DAYS, givers, KIN, OTHER } from '../src/pastimes/hamlet/lend.ts';
import { lastDays } from '../src/pastimes/hamlet/questions.ts';
import type { Hamlet, Person } from '../src/pastimes/hamlet/rules.ts';
import type { Statute } from '../src/pastimes/statute/rules.ts';
import type { Understudy } from '../src/pastimes/understudy/rules.ts';
import { wantsOf } from '../src/pastimes/wants.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';

/** Somebody who has not long left can have some more days, and those are somebody else's. */

const game = createGame(pastimes, twists, rooms);
const old = readFileSync(new URL('./saves/v20-pastimes-2-6-and-8.json', import.meta.url), 'utf8');
const { life: saved } = read(old, game.pastimes);
const village = (life: Life) => life.pastimes.hamlet!.s as Hamlet;
const deed = (life: Life, key: string, args = {}): Life => game.step(life, { do: 'deed', p: 'hamlet', key, args });
const day = (life: Life): Life => game.step(life, { do: 'pass', to: life.now + 20, here: true, at: 'hamlet' });
/** Five of them, whom nothing is the matter with. The first has not long left, the second is their child, and the third goes home with the second. */
function five(change: (all: Person[], s: Hamlet) => void = () => {}): Life {
  const life = structuredClone({ ...saved, ennui: 100, twists: [], learnt: {} });
  const s = village(life);
  const one = s.people.find((p) => p.trait === 'gentle')!;
  Object.assign(s, { grain: 1000, fuel: 1000, cough: 99999, waits: '', choice: '', holder: 0, customs: [], losses: [], word: { who: 0, given: false, till: 0 }, asks: { ...s.asks, ever: true, who: 0, of: 0 }, day: 24 * 200 + 7 });
  const temper = ['gentle', 'thrifty', 'counts', 'sings', 'why'] as const;
  s.people = temper.map((trait, i): Person => ({ ...structuredClone(one), id: 5000 + i, name: ['Ada', 'Ben', 'Cid', 'Dot', 'Eve'][i]!, trait, wish: 'field', at: 'field', born: s.day - 10, till: s.day + 24, since: s.day - 3, parents: [], love: 0, hate: 0, knows: 0, lesson: 0, hurt: 0, ill: 0, had: s.day, sulks: false, kept: false, held: 0, asked: 0 }));
  delete s.people[0]!.due;
  Object.assign(s.people[0]!, { born: s.day - 25, till: s.day + 4 });
  s.people[1]!.parents = [5000];
  [s.people[1]!.love, s.people[2]!.love] = [5002, 5001];
  change(s.people, s);
  return life;
}
/** Nobody asks for your word, or they would wait to die until they had it. */
const quiet = (s: Hamlet) => { s.word.till = 1e6; };
const give = (who: number, of: number) => ({ who: `p${5000 + who}`, of: `p${5000 + of}` });

test('what one of them gets is what another one loses, and it takes less to ask one of their own', () => {
  const life = five();
  const was = village(life);
  for (const [of, n] of [[1, KIN], [3, OTHER]] as const) {
    const next = deed(life, 'lend', give(0, of));
    expect(next.ennui).toBe(life.ennui - n);
    expect(village(next).people[0]!.till).toBe(was.people[0]!.till + DAYS);
    expect(village(next).people[of]!.till).toBe(was.people[of]!.till - DAYS);
    // Nobody is given any twice running.
    expect(deed(next, 'lend', give(0, 4))).toBe(next);
  }
  // Nor is whoever had only been waiting by then.
  const late = deed(five((all) => { all[0]!.due = all[0]!.till - 2; }), 'lend', give(0, 1));
  expect(village(late).loans).toHaveLength(1);
  // Your word is another matter, and can be offered meanwhile.
  const short = structuredClone(late);
  village(short).people[0]!.till = village(short).day + 9;
  expect(deed(short, 'lend', give(0, 4))).toBe(short);
  expect(village(deed(short, 'offer', { who: 'p5000' })).word.who).toBe(5000);
  expect(deed(late, 'lend', give(0, 4))).toBe(late);
  expect(deed({ ...life, ennui: KIN - 1 }, 'lend', give(0, 1)).ennui).toBe(KIN - 1);
});

test('nobody gives any who has none to spare or cannot stand them, and nobody gets any who has weeks yet', () => {
  for (const change of [(all: Person[]) => { all[1]!.till = all[1]!.born + 10 + DAYS; }, (all: Person[]) => { all[1]!.hate = 5000; }, (all: Person[]) => { all[0]!.hate = 5001; }, (all: Person[]) => { all[0]!.till += 20; }]) {
    const life = five(change);
    expect(deed(life, 'lend', give(0, 1))).toBe(life);
  }
  const life = five();
  expect(deed(life, 'lend', give(0, 0))).toBe(life);
});

test('whoever is named on the page can be had, one of their own first, with what each of them takes', () => {
  const life = five((all) => { all[3]!.knows = 1; });
  const s = village(life);
  const list = lastDays(s, s.people[0]!).filter((x) => x.key === 'lend');
  expect(list.map((x) => x.args.of)).toEqual(givers(s, s.people[0]!).map((q) => `p${q.id}`));
  expect(list[0]!.args.of).toBe('p5001');
  for (const x of list) {
    const next = deed(life, x.key, x.args);
    expect(next).not.toBe(life);
    expect(x.guess).toContain(`${life.ennui - next.ennui} ennui`);
  }
  expect(lastDays(s, s.people[1]!)).toEqual([]);
  expect(wantsOf('hamlet', s).all.find((x) => x.key === 'days')).toMatchObject({ n: KIN, most: OTHER, at: 'p5000' });
});

test('whoever gave some dies so much sooner, and whoever went home with them does not forget who had them', () => {
  let life = deed(five((all, s) => { all[1]!.till = all[1]!.born + 10 + DAYS + 6; quiet(s); }), 'lend', give(0, 1));
  const told: string[] = [];
  const seen = new Set<object>();
  for (let i = 0; i < 9; i++) {
    life = day(life);
    for (const t of life.lately) if (!seen.has(t) && t.p === 'hamlet' && t.kind.startsWith('days-')) { seen.add(t); told.push(t.kind); }
  }
  const s = village(life);
  expect(s.people.map((p) => p.id)).toEqual(expect.arrayContaining([5000, 5002]));
  expect(s.people.some((p) => p.id === 5001)).toBe(false);
  expect(s.people.find((p) => p.id === 5002)!.hate).toBe(5000);
  // On the day on which they would have died they get up.
  expect(told).toEqual(expect.arrayContaining(['days-on', 'days-gave']));
  // To whoever comes back days later nobody says that it is today.
  const left = deed(five((_, x) => quiet(x)), 'lend', give(0, 1));
  const back = day(game.step(left, { do: 'pass', to: left.now + 8 * 3600 }));
  expect(back.lately.filter((t) => t.kind === 'days-on')).toEqual([]);
});

test('whoever was given days twice has died on the last of them', () => {
  const life = five((all, s) => { quiet(s); all[0]!.till = s.day + 1; s.loans = [[5001, 'Ben'], [5003, 'Dot']].map(([of, from]) => ({ who: 5000, of: Number(of), name: 'Ada', from: String(from), due: s.day - 20, said: true as const })); });
  expect(day(life).lately.find((t) => t.kind === 'days-had')!.d).toMatchObject({ who: 'Ada', of: 'Dot', alive: 1 });
});

test('a habit can do it, and leaves what is put by', () => {
  const habit: HabitDraft = { name: 'days', when: { p: 'hamlet', key: 'last' }, ifs: [], dos: [{ p: 'hamlet', key: 'lend', args: { who: '@it', of: '@heir' } }] };
  const life = five((all, s) => { all[0]!.knows = 1; quiet(s); });
  const run = (l: Life) => { let next: Life = { ...l, habits: [fresh(habit, 7001, l.now - 1)], nextHabit: 7002 }; for (let i = 0; i < 6; i++) next = day(next); return village(next).loans.at(-1); };
  expect(run(life)).toMatchObject({ who: 5000, of: 5001 });
  expect(run({ ...life, shut: true })?.who).not.toBe(5000);
});

test('your word can be offered to whoever has not long left, and is kept like one that was asked for', () => {
  const life = five((all) => { all[0]!.knows = 5; });
  const given = deed(life, 'offer', { who: 'p5000' });
  expect(village(given).word).toMatchObject({ who: 5000, given: true });
  expect(deed(given, 'offer', { who: 'p5000' })).toBe(given);
  // Whoever has it can have days as well, and there it can be taken back too.
  const offered = lastDays(village(given), village(given).people[0]!).map((x) => x.key);
  expect([offered.includes('lend'), offered.at(-1)]).toEqual([true, 'release']);
  expect(deed(life, 'offer', { who: 'p5001' })).toBe(life);
  // It can be taken back while they are alive, like any other, and is not believed again at once.
  const back = deed(given, 'release', { of: '@alive' });
  expect(village(back).word).toMatchObject({ who: 0, given: false });
  expect(deed(back, 'offer', { who: 'p5000' })).toBe(back);
  // Nobody believes the next one right after one that was broken.
  const broken = five((_, s) => { s.word.till = s.day + 40; });
  expect(deed(broken, 'offer', { who: 'p5000' })).toBe(broken);
  let next = given;
  for (let i = 0; i < 9 && village(next).people.some((p) => p.id === 5000); i++) next = day(next);
  const kept = deed(next, 'tell', { who: 'p5003', of: 'p5000' });
  expect(village(kept).people.find((p) => p.id === 5003)!.knows & 5).toBe(5);
  expect(village(kept).word.given).toBe(false);
});

test('in a save from before any of this nobody has been given anything, and whoever owed a favour owes it still', () => {
  const was = (JSON.parse(old) as { life: Life }).life;
  const [then, now] = [was.pastimes, saved.pastimes];
  expect(village(saved)).toMatchObject({ loans: [], people: (then.hamlet!.s as Hamlet).people, word: (then.hamlet!.s as Hamlet).word });
  expect(saved.firsts).toHaveProperty(['sense:hamlet.season']);
  expect((now.statute!.s as Statute).dares).toEqual({ ...(then.statute!.s as Statute).dares, large: [], minds: [], asks: 0, done: null });
  expect(now.understudy!.s as Understudy).toMatchObject({ doubt: 0, pens: (then.understudy!.s as Understudy).pens });
});
