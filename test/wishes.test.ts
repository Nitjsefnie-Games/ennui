import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { createGame } from '../src/core/game.ts';
import { read } from '../src/core/save.ts';
import type { Args, Life } from '../src/core/types.ts';
import type { Telling } from '../src/pastimes/tongue.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { against, clanOf, crew, lastOf, skirmish, willful, type Skirmish, type Spot } from '../src/pastimes/skirmish/rules.ts';
import { would } from '../src/pastimes/skirmish/reckon.ts';
import { onestep } from '../src/pastimes/skirmish/study.ts';
import { comesTrue, granted, sayWish } from '../src/pastimes/skirmish/wishes.ts';

/** Yours are asked how they would like to stand, once nobody gets in any more. */

const game = createGame(pastimes.filter((p) => p.id === 'skirmish'));
const of = (life: Life) => life.pastimes.skirmish!.s as Skirmish;
const but = (life: Life, change: (s: Skirmish) => void): Life => {
  const next = structuredClone(life);
  change(of(next));
  return next;
};
const deed = (life: Life, key: string, args: Args = {}) => game.step(life, { do: 'deed', p: 'skirmish', key, args });
const pass = (life: Life, seconds: number) => game.step(life, { do: 'pass', to: life.now + seconds, here: true, at: 'skirmish' });
const holds = (s: Skirmish, line: readonly Spot[] = s.line) => s.clans.every((c) => !c.past || c.banner === s.supper.friend || c.past.far || against(s, c.past, line));

/** A save that knows of no wishes, in which nobody would get in. */
const saved = (): Life => read(readFileSync(new URL('./saves/v23-pastime-5.json', import.meta.url), 'utf8'), game.pastimes).life;
const content = (seed: number): Life => {
  const life = saved();
  const start = { ...life, seed, at: 'skirmish', habits: [] };
  return but(start, (s) => {
    s.clans = s.clans.filter((c) => c.past && !c.past.far && c.banner !== 'both' && c.banner !== 'match' && c.banner !== s.supper.friend);
    s.taken = {};
    const held = s.clans.find((c) => against(s, c.past!))!;
    for (const c of s.clans) if (!against(s, c.past!)) c.past = { ...structuredClone(held.past!), banner: c.banner };
    for (const c of s.clans) [c.last, c.past!.result.held] = ['home', true];
    Object.assign(s, { step: 99, relit: false, look: false, offer: null, phase: 'quiet', until: start.now + 19, recent: [false], latest: '', rush: [], hand: start.now - 99 });
  });
};
/** Everybody is put where they stand there, and told what they have been told there, by hand. */
const stood = (life: Life, way: readonly Spot[]): Life => {
  for (let round = 0; round < 3; round++) way.forEach((p, i) => {
    const at = () => of(life).line[i]!;
    if (!of(life).wishes) return;
    if (p.on !== at().on || (p.on && (p.x !== at().x || p.y !== at().y))) life = deed(life, 'place', { who: `s${i}`, to: p.on ? `c${p.x}${p.y}` : 'wall' });
    if (!willful(of(life).people[i]!)) for (const part of ['if', 'do', 'else'] as const) if (of(life).wishes && at().order[part] !== p.order[part]) life = deed(life, 'tell', { who: `s${i}`, what: `${part}:${p.order[part]}` });
  });
  return life;
};
const asked = (seed: number): Life => {
  let life = content(seed);
  expect(of(life).wished).toBeNull();
  for (let i = 0; i < 10 && of(life).wished === null; i++) life = pass(life, 1);
  expect(of(life).wished).toBe(0);
  return deed(life, 'wishes');
};

test('what yours would like is not so yet, can be had all at once with nobody getting in, and no single change brings it about', () => {
  for (const seed of [1, 2, 3, 4]) {
    const life = asked(seed);
    const s = of(life);
    const { all, way } = s.wishes!;
    expect(all.length).toBeGreaterThan(1);
    expect(new Set(all.map((w) => w.seat)).size).toBe(all.length);
    expect(granted(s)).toBe(0);
    expect(all.every((w) => comesTrue(way, w))).toBe(true);
    expect(holds(s, way)).toBe(true);
    for (const line of onestep(s, s.line, (i) => !willful(s.people[i]!))) expect(granted(s, line) === all.length && holds(s, line)).toBe(false);
    for (const w of all) expect(sayWish(s, w)).not.toMatch(/undefined|\bThe\b/);
  }
});

test('once all of them have it and nobody gets in it is over, that is remembered, and stands for whoever comes', () => {
  for (const seed of [1, 2]) {
    const life = asked(seed);
    const done = stood(life, of(life).wishes!.way);
    const s = of(done);
    expect(s.wishes).toBeNull();
    expect(s.wished).toBe(1);
    expect(s.held).toEqual(s.line);
    // Where whoever has a card of their own stands is no part of a night, and nor is what is told to somebody in bed.
    const told = (line: readonly Spot[]) => JSON.stringify(line.flatMap((p, i) => (['guest', 'aunt'].includes(s.people[i]!.trait) ? [] : [p.on ? [p.x, p.y, p.order] : 0])));
    expect(s.nights.some((n) => told(n.line) === told(s.line))).toBe(true);
    for (const c of s.clans.filter((x) => x.past)) expect(s.mine![c.banner], c.banner).toEqual(s.line);
    // They can be asked again, and would like more.
    const again = deed(done, 'wishes');
    expect(of(again).wishes!.all.length).toBeGreaterThan(1);
    // It can be left at that at any time.
    expect(of(deed(again, 'enough')).wishes).toBeNull();
    expect(of(deed(again, 'enough')).wished).toBe(1);
  }
});

test('it is over also where somebody who sleeps in, or a visit, is what makes the difference, and not only a hand that moves somebody', () => {
  const life = asked(1);
  const { way } = of(life).wishes!;
  const seat = of(life).people.findIndex((p) => !willful(p));
  // All of it is so but for a visit that would get in: nobody has looked since that has changed.
  const there = but(life, (s) => { s.line = structuredClone(way); s.wished = 1; });
  expect(of(there).wishes).not.toBeNull();
  const rested = deed(there, 'rest', { who: `s${seat}` });
  if (holds(of(rested))) expect(of(rested).wishes).toBeNull();
  let later = there;
  for (let i = 0; i < 6 && of(later).wishes; i++) {
    const { raids } = of(later);
    while (of(later).raids === raids || of(later).phase === 'fight') later = pass(later, 2);
    const { wishes } = of(later);
    // Whenever a visit is over, what is so has been seen.
    if (wishes) expect(granted(of(later)) === wishes.all.length && holds(of(later))).toBe(false);
  }
});

test('the answer holds nothing that a player could not do, and is looked for again after a single visit that nobody saw', () => {
  const life = asked(2);
  const seat = of(life).people.findIndex((p) => willful(p));
  expect(seat).toBeGreaterThanOrEqual(0);
  // Whoever has stayed has thought again, and somebody was away for one visit.
  const start = but(life, (s) => {
    s.line[seat]!.order = { if: 'always', do: 'hold', else: 'wait' };
    s.alone = 1;
  });
  const s = of(pass(start, 1));
  if (s.wishes) {
    expect(s.wishes.way[seat]!.order).toEqual(s.line[seat]!.order);
    expect(holds(s, s.wishes.way)).toBe(true);
  }
  expect(s.alone).toBe(0);
});

test('there is still an answer when a band that comes has left what it took', () => {
  let other = 0;
  for (const { banner } of of(content(1)).clans) {
    const life = but(content(1), (s) => {
      s.taken = { shoes: banner, soup: banner, door: banner, goat: banner };
      // It has got in too often to try any more, and is the only one that can be next.
      Object.assign(clanOf(s, banner)!, { wins: 3, past: clanOf(of(saved()), banner)!.past });
      s.clans = [{ ...s.clans.find((c) => c.banner !== banner)!, past: null }, clanOf(s, banner)!];
      Object.assign(s, { banner: s.clans[0]!.banner, wished: 0 });
    });
    const s = of(life);
    // An answer for as long as they have it, and none once it is back.
    const way = [...onestep(s, s.line, (i) => !willful(s.people[i]!))].find((line) => holds(s, line) && !holds({ ...s, taken: {} }, line));
    if (!way) continue;
    const wish = s.people.flatMap((p, seat) => (willful(p) ? [] : (['bed', 'back', 'front', 'peace', 'busy'] as const).map((kind) => ({ seat, who: p.name, kind })))).find((w) => comesTrue(way, w));
    if (!wish) continue;
    const there = of(deed(but(life, (x) => { x.wishes = { all: [wish], way }; }), 'call'));
    if (Object.keys(there.taken).length > 0) continue;
    other += 1;
    if (there.wishes) expect(holds(there, there.wishes.way), banner).toBe(true);
  }
  expect(other).toBeGreaterThan(0);
});

test('the first time they are asked nobody says that it is again', () => {
  const { tales } = skirmish;
  const first = (tales.wishes!.say as readonly Telling[]).filter((x) => !x.fits || x.fits({}, { nth: 1, since: 0, here: true }));
  expect(first.length).toBeGreaterThan(0);
  for (const say of first) expect(say({})).not.toMatch(/again|better at it/);
});

test('nobody is asked while somebody would get in', () => {
  const life = content(1);
  const open = but(life, (s) => { s.wished = 0; for (const p of s.line.slice(1)) p.on = false; });
  expect(holds(of(open))).toBe(false);
  expect(deed(open, 'wishes')).toBe(open);
});

test('when the others come otherwise there is an answer still, or somebody takes a wish back', () => {
  let changed = 0;
  for (const seed of [1, 2, 3]) {
    let life = asked(seed);
    for (let i = 0; i < 12 && of(life).wishes; i++) {
      const before = JSON.stringify(of(life).wishes);
      const raids = of(life).raids;
      while (of(life).raids === raids || of(life).phase === 'fight') life = pass(life, 2);
      const s = of(life);
      if (!s.wishes) break;
      expect(holds(s, s.wishes.way)).toBe(true);
      expect(s.wishes.all.every((w) => comesTrue(s.wishes!.way, w))).toBe(true);
      changed += Number(before !== JSON.stringify(s.wishes));
    }
  }
  expect(changed).toBeGreaterThan(0);
});

test('whoever has slept in does what the card says, and there is one blanket', () => {
  const life = but(content(1), (s) => { s.wished = 1; });
  const bent = (l: Life) => { const { people, line } = of(l); return crew(people, line.map((p) => ({ ...p, on: true })), {}).map((p) => p.bent); };
  const seats = of(life).people.flatMap((p, i) => (willful(p) ? [] : [i]));
  const [a, b] = seats as [number, number];
  expect(bent(life)[a]).not.toBe('');
  const one = deed(life, 'rest', { who: `s${a}` });
  expect(bent(one)[a]).toBe('');
  const other = deed(one, 'rest', { who: `s${b}` });
  expect([bent(other)[a], bent(other)[b]]).toEqual([bent(life)[a], '']);
  expect(bent(deed(other, 'rest', { who: 'nobody' }))).toEqual(bent(life));
  // A habit can see to that as well, once a hand has done it, and the flags reckon with it.
  const awake = { ...deed(other, 'rest', { who: 'nobody' }), ennui: 1000 };
  const by = game.step(awake, { do: 'write', habit: { name: 'bed', when: { p: 'skirmish', key: 'edge' }, ifs: [], dos: [{ p: 'skirmish', key: 'rest', args: { who: `s${a}` } }] } });
  expect(by.habits).toHaveLength(1);
  const start = but(by, (s) => { Object.assign(s, { phase: 'quiet', until: by.now + 9, hand: by.now - 99 }); });
  const said = of(start).clans.map((c) => [c.banner, would(start, c.past!)] as const);
  let later = start;
  while (of(later).raids === of(start).raids) later = pass(later, 1);
  expect(of(later).people[a]!.rested).toBe(true);
  const { banner, theirs } = lastOf(of(later))!;
  const was = clanOf(of(start), banner)!.past!.theirs;
  if (JSON.stringify(was.map((f) => [f.x, f.y, f.order])) === JSON.stringify(theirs.map((f) => [f.x, f.y, f.order]))) expect(lastOf(of(later))!.result.held).toBe(new Map(said).get(banner)!.holds);
  // Nobody has heard of it before yours have had their way once.
  const never = content(1);
  expect(deed(never, 'rest', { who: `s${a}` })).toBe(never);
  expect(clanOf(of(never), 'boot')).toBeDefined();
});

test('that nobody has asked is not said any more once somebody has, whatever came of it', () => {
  const so = (s: Skirmish) => skirmish.tales['wishes-first']!.so!(s, {});
  const life = asked(1);
  expect(so(of(but(life, (s) => { Object.assign(s, { wishes: null, wished: 0 }); delete s.heeded; })))).toBe(true);
  expect(so(of(life))).toBe(false);
  expect(so(of(deed(life, 'enough')))).toBe(false);
  // It can come right after all of the others have been asked in, and does not say that nobody has been asked anything.
  expect(skirmish.tales['wishes-first']!.say[0]!({})).toMatch(/Nobody has asked them what they would like\.$/);
  // In a save from before that was written down it is known for as long as they wish for something.
  expect(so(of(but(life, (s) => { delete s.heeded; })))).toBe(false);
});
