import { expect, test } from 'vitest';
import { createGame } from '../src/core/game.ts';
import type { Pastime } from '../src/core/types.ts';
import { cardsHeld, refusal } from '../src/core/habits.ts';
import { variants } from '../src/core/vary.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { alone, excess, gaps, LIMITS, sayTime, settles } from './bored.ts';
import { edits, MANNERS, missing, play } from './players.ts';

/** Something to answer every ten seconds, something new every so often, and a crack after an hour and a half. */
const chore = (often: number, crack = 540): Pastime<{ n: number }> => ({
  id: 'chore', no: 1, name: 'Chore', v: 1,
  begin: () => ({ n: 0 }),
  beat(s, ctx) {
    s.n += 1;
    ctx.signal('due');
    if (s.n % often === 0) ctx.first('rule', `r${s.n}`);
    return 10;
  },
  signals: { due: { say: 'it is due' } },
  senses: {},
  deeds: {
    do: { say: 'do it', answers: 'due', can: () => true, act: () => true },
    leave: {
      say: 'leave', handOnly: true, light: true, can: (s) => s.n >= crack,
      act: (_, __, ctx) => (ctx.crack(), true),
    },
  },
  tales: {},
});
const lived = (often: number) => play(createGame([chore(often)] as unknown as Pastime[]), MANNERS[0]!, 1, { gap: LIMITS.late * 1.5 });

test('a pastime with nothing new in it is boring, and its crack is not reached', () => {
  const run = lived(10_000);
  expect(gaps(run).some((g) => excess(g) > 0)).toBe(true);
  expect(run.life.pastimes.chore!.folded).toBe(false);
});

test('a pastime with something new every three minutes is not, and its crack is found', () => {
  const run = lived(18);
  expect(gaps(run).filter((g) => excess(g) > 0)).toEqual([]);
  expect(run.life.pastimes.chore!.folded).toBe(true);
});

test('something new every ten minutes is enough only after the first hour', () => {
  const boring = gaps(lived(60)).filter((g) => excess(g) > 0);
  expect(boring.length).toBeGreaterThan(0);
  for (const g of boring) expect(g.from).toBeLessThan(3600);
});

test('time away is no attention, and a return with nothing new to decide is seen', () => {
  const { attention, life, returns } = play(createGame([chore(300, Infinity)] as unknown as Pastime[]), MANNERS.find((m) => m.visit)!, 1, { now: 90_000 });
  expect(life.now).toBeGreaterThan(attention + 40_000);
  expect(returns.at(-1)).toMatchObject({ news: [] });
  expect(returns.at(-1)!.met).toBeGreaterThan(0);
});

test('a return is judged by what there is to decide in its first half minute, and looking is not deciding', () => {
  const twice = MANNERS.find((m) => m.visit)!;
  const visits = (spec: Pastime<{ n: number }>) =>
    play(createGame([spec] as unknown as Pastime[]), twice, 1, { now: 50_000 });
  const plain = chore(300, Infinity);
  const back = visits(plain).returns[0]!.now;
  const from = (after: number) => ({ say: 'do that', can: (_: unknown, __: unknown, ctx: { now: number }) => ctx.now >= back + after, act: () => true });
  const { returns, doings } = visits({
    ...plain,
    deeds: { ...plain.deeds, soon: from(15), late: from(45), see: { ...from(0), answers: 'due', handOnly: true, light: true } },
  });
  const { at, now, news } = returns[0]!;
  expect(now).toBe(back);
  expect(doings.find((d) => d.at >= at && d.what.startsWith('chore.'))!.what).toBe('chore.see, on coming back');
  expect(news).toContain('chore.soon');
  expect(news).not.toContain('chore.late');
  expect(news).not.toContain('chore.see');
});

test('whom an if card can ask about from now on is something to decide, once and for whoever knows that it can be asked', () => {
  const plain = chore(300, Infinity);
  const visits = (known: boolean) => play(createGame([{
    ...plain,
    beat(s, ctx) {
      if (known && s.n === 0) ctx.first('sense', 'who');
      return plain.beat(s, ctx);
    },
    // Somebody has turned up for the first time on the second return.
    senses: { who: { say: 'who it is', read: () => 'cat', options: ({ n }) => (n * 10 > 80_000 ? ['cat', 'fox'] : ['cat']).map((value) => ({ value, say: value })) } },
  } satisfies Pastime<{ n: number }>] as unknown as Pastime[]), MANNERS.find((m) => m.visit)!, 1, { now: 180_000 }).returns.map((r) => r.news);
  const news = visits(true);
  expect(news.flat().filter((d) => d.startsWith('chore.who is '))).toEqual(['chore.who is fox']);
  expect(news[0]).toEqual([]);
  expect(visits(false).flat()).toEqual([]);
});

test('a full set of habits has one for each signal, not one for each way to answer it', () => {
  const plain = chore(300, Infinity);
  const game = createGame([{ ...plain, deeds: { ...plain.deeds, other: plain.deeds.do! } }] as unknown as Pastime[]);
  const life = game.step(game.begin(1), { do: 'pass', to: 60 });
  expect(missing(game, life, 'chore').map((h) => h.dos[0]!.key)).toEqual(['do']);
  const habit = { name: 'other', when: { p: 'chore', key: 'due' }, ifs: [], dos: [{ p: 'chore', key: 'other', args: {} }] };
  expect(missing(game, game.step({ ...life, ennui: 100 }, { do: 'write', habit }), 'chore')).toEqual([]);
});

/** A lamp that wants oil: how much is right depends on `wants`, which may change with time. */
const lamp = (wants: (now: number) => number): Pastime<{ level: number }> => ({
  id: 'lamp', no: 1, name: 'Lamp', v: 1,
  begin: (ctx) => (ctx.first('sense', 'level'), { level: 0 }),
  beat(s, ctx) {
    if (s.level < wants(ctx.now)) ctx.tell('dim', 1);
    s.level = Math.max(0, s.level - 1);
    ctx.signal('burnt');
    return 60;
  },
  signals: { burnt: { say: 'it has burnt a while' } },
  senses: { level: { say: 'the oil', read: (s) => s.level, steps: [2, 5, 8] } },
  deeds: { fill: { say: 'fill it', answers: 'burnt', can: () => true, act: (s) => ((s.level += 2), true) } },
  tales: { dim: { bad: true, say: [() => 'Dim.'] } },
});
function lampAlone(wants: (now: number) => number) {
  const game = createGame([lamp(wants)] as unknown as Pastime[]);
  const start = game.step(game.begin(1), { do: 'pass', to: 100 });
  const habit = { name: 'fill', when: { p: 'lamp', key: 'burnt' }, ifs: [{ p: 'lamp', key: 'level', op: 'under' as const, v: 2 }], dos: [{ p: 'lamp', key: 'fill', args: {} }] };
  return alone(game, game.step({ ...start, ennui: 100 }, { do: 'write', habit }), 'lamp');
}

test('habits that stay right for ever fail the three days alone', () => {
  expect(lampAlone(() => 1)).toMatchObject({ kept: 0, ok: false });
});

test('habits that go stale, and that one edit repairs, pass them', () => {
  const { fresh, kept, best, ok } = lampAlone((now) => (now < 86_400 ? 1 : 4));
  expect(ok).toBe(true);
  expect(kept).toBeLessThan(fresh);
  expect(best!.well).toBeGreaterThan(kept);
});

test('a pastime that comes to next to nothing when it is left alone is ruined, and one that is only worn is not', () => {
  const left = (least: number) => {
    const plain = lamp(() => 1);
    const game = createGame([{
      ...plain, beat: (s, ctx) => (plain.beat(s, ctx), s.level = Math.max(least, 1000 - Math.floor(ctx.now / 200)), 60),
      fares: { by: 'the light', parts: (s) => [{ key: 'level', n: s.level }], words: { level: ['more light', 'less light'] }, say: () => 'It burnt.' },
    } satisfies Pastime<{ level: number }>] as unknown as Pastime[]);
    return alone(game, game.step(game.begin(1), { do: 'pass', to: 100 }), 'lamp');
  };
  expect(left(LIMITS.least - 1)).toMatchObject({ kept: LIMITS.least - 1, ruined: true });
  expect(left(LIMITS.least)).toMatchObject({ kept: LIMITS.least, ruined: false });
  // Without a word for how it fares there is nothing that it could come down from.
  expect(lampAlone(() => 1).ruined).toBe(false);
});

test('what a pastime comes to when it is left alone is that of the middle one of three days, so that no single one has the say', () => {
  const plain = lamp(() => 1);
  /** From the third day on a throw decides how well the lamp burns, once and for all. */
  const game = createGame([{
    ...plain, beat: (s, ctx) => { ctx.signal('burnt'); if (ctx.now > 3 * 86_400 + 200) s.level ||= 1 + ctx.roll(1, 1000); else s.level = 0; return 60; },
    // Whatever anybody does about it.
    deeds: { fill: { ...plain.deeds.fill!, act: () => true } },
    fares: { by: 'the light', parts: (s) => [{ key: 'level', n: s.level }], words: { level: ['more light', 'less light'] }, say: () => 'It burnt.' },
  } satisfies Pastime<{ level: number }>] as unknown as Pastime[]);
  for (let seed = 1; seed < 9; seed++) {
    const { kept, days, ruined, ok, looked } = alone(game, game.step(game.begin(seed), { do: 'pass', to: 100 }), 'lamp');
    expect(new Set(days).size).toBe(3);
    expect(days.filter((x) => x <= kept), `${days}`).toHaveLength(2);
    expect(ruined).toBe(days.filter((x) => x < LIMITS.least).length > 1);
    // Nor does an edit help that changes nothing, on however good a day.
    expect(looked).toBeGreaterThan(0);
    expect(ok, `${days}`).toBe(false);
  }
});

test('whoever writes against what a place lacks gets out of it, and where no habit helps that is seen', () => {
  const dark = (oil: number) => {
    const plain = lamp(() => 1);
    const game = createGame([{
      ...plain, deeds: { fill: { ...plain.deeds.fill!, act: (s) => ((s.level += oil), true) } },
      fares: { by: 'the light', parts: (s) => [{ key: 'level', n: s.level }], words: { level: ['more light', 'less light'] }, say: () => 'It burnt.', lacks: (s) => (s.level < 1 ? [{ key: 'oil', say: 'There is no oil.', what: 'lamp', still: () => true, when: 'burnt' }] : []) },
    } satisfies Pastime<{ level: number }>] as unknown as Pastime[]);
    const start = game.step(game.step(game.begin(1), { do: 'pass', to: 100 }), { do: 'deed', p: 'lamp', key: 'fill' });
    return settles(game, start, 'lamp')!;
  };
  expect(dark(2)).toMatchObject({ wrote: ['burnt: fill'] });
  expect(dark(2).was).toBeGreaterThan(90);
  expect(dark(2).now).toBeLessThanOrEqual(LIMITS.lacking);
  expect(dark(0).now).toBeGreaterThan(LIMITS.lacking);
});

/** A lamp that lacks oil for as long as nobody fills it from the one good jar of sixteen, if there is one, or scrapes some together, which nobody does who has any ennui. */
function lampLacking(good: number, poor = false) {
  const plain = lamp(() => 4);
  const jars = Array.from({ length: 16 }, (_, i) => ({ value: `${i}`, say: `jar ${i}` }));
  const game = createGame([{
    ...plain,
    deeds: {
      fill: { ...plain.deeds.fill!, slots: [{ name: 'jar', options: () => jars }], act: (s, { jar }) => ((s.level = Math.max(s.level, Number(jar) === good ? 6 : 0)), true) },
      ...(poor && {
        scrape: { say: 'scrape some together', can: (_, __, ctx) => ctx.ennui === 0, act: (s) => ((s.level = 6), true) },
        yawn: { say: 'yawn', can: (_, __, ctx) => ctx.ennui > 0, act: (_, __, ctx) => (ctx.spend(1, 'to yawn'), true) },
      }),
    },
    fares: { by: 'the light', parts: (s) => [{ key: 'level', n: s.level }], words: { level: ['more light', 'less light'] }, say: () => 'It burnt.', lacks: (s) => (s.level < 1 ? [{ key: 'oil', say: 'There is no oil.', what: 'lamp', still: () => true, when: 'burnt' }] : []) },
  } satisfies Pastime<{ level: number }>] as unknown as Pastime[]);
  return { game, start: game.step(game.step(game.begin(1), { do: 'pass', to: 100 }), { do: 'deed', p: 'lamp', key: 'fill', args: { jar: '0' } }) };
}

test('the one habit that helps is found among many, and the search for it has an end whatever there is to try', () => {
  const one = lampLacking(11);
  expect(settles(one.game, one.start, 'lamp')).toMatchObject({ was: 100, now: 0, wrote: ['burnt: fill 11'], over: false });
  const none = lampLacking(-1);
  const all = settles(none.game, none.start, 'lamp')!;
  expect(all).toMatchObject({ now: 100, over: false });
  const some = settles(none.game, none.start, 'lamp', 6)!;
  expect(some).toMatchObject({ now: 100, nights: 6, over: true });
  expect(some.nights).toBeLessThan(all.nights);
});

test('whether a habit would find anything to do is asked of somebody who has just paid for it', () => {
  const { game, start } = lampLacking(-1, true);
  const yawns = { name: 'yawn', when: { p: 'lamp', key: 'burnt' }, ifs: [], dos: [{ p: 'lamp', key: 'yawn', args: {} }] };
  const life = { ...game.step({ ...start, ennui: 100, firsts: { ...start.firsts, 'deed:lamp.yawn': 0, 'deed:lamp.scrape': 0 } }, { do: 'write', habit: yawns }), ennui: 1000 };
  expect(settles(game, life, 'lamp')).toMatchObject({ was: 100, now: 0, wrote: ['burnt: scrape'] });
});

/** A lamp that is always too low, with so many jars to fill it from, of which one is any good, or none. */
function lampWith(jars: number, good: number) {
  const plain = lamp(() => 4);
  const pour = Array.from({ length: jars }, (_, i) => ({ value: `${i}`, say: `jar ${i}` }));
  const game = createGame([{
    ...plain,
    deeds: { fill: { ...plain.deeds.fill!, slots: [{ name: 'jar', options: () => pour }], act: (s, { jar }) => ((s.level += Number(jar) === good ? 6 : 1), true) } },
  } satisfies Pastime<{ level: number }>] as unknown as Pastime[]);
  const start = game.step(game.begin(1), { do: 'pass', to: 100 });
  const habit = { name: 'fill', when: { p: 'lamp', key: 'burnt' }, ifs: [], dos: [{ p: 'lamp', key: 'fill', args: { jar: '0' } }] };
  return alone(game, game.step({ ...start, ennui: 100 }, { do: 'write', habit }), 'lamp');
}

test('the one edit of many that helps is found, few nights are lived to their end for it, and where there is none the search ends', () => {
  const found = lampWith(500, 400);
  expect(found).toMatchObject({ ok: true, best: { say: '“fill”: fill with jar=400' } });
  expect(found.tried.length).toBeLessThan(found.looked / 5);
  const none = lampWith(1000, -1);
  expect(none.ok).toBe(false);
  expect(none.looked).toBeLessThan(none.asked);
});

test('every edit that the editor allows is among the edits, and no other', () => {
  const game = createGame(pastimes);
  const { life } = play(game, MANNERS[2]!, 1, { now: 2400 });
  const { habits } = life;
  expect(habits.length).toBeGreaterThan(5);
  for (const wonder of [life.wonder, 4 * cardsHeld(life) - 24]) {
    const tight = { ...life, wonder };
    const allowed = habits.flatMap((h) => variants(game.pastimes, tight, h)).filter((v) => !refusal(tight, game.pastimes, v.draft));
    expect(edits(game, tight).map((v) => [v.draft.id, v.say])).toEqual(allowed.map((v) => [v.draft.id, v.say]));
  }
});

test('whoever takes too long says with what, the longest first', () => {
  expect(sayTime([{ what: 'living it', s: 12.2 }, { what: 'looking', s: 40 }])).toBe('40 s looking, 12 s living it');
});
