import { expect, test } from 'vitest';
import { again, type Night } from '../src/core/again.ts';
import { undoAll } from '../src/core/evening.ts';
import { createGame, fresh, type Game } from '../src/core/game.ts';
import type { HabitDraft, Life, Pastime, Touch } from '../src/core/types.ts';
import { proofOf, sayProven, sayThatNight, wantedBy, type Proof } from '../src/ui/blame.ts';
import { isTheirDoing } from '../src/ui/doer.ts';
import { sayCause, sayOwn, type Hand } from '../src/ui/many.ts';
import { Worked } from '../src/ui/worked.ts';
import { Ebbs, sayBehind, sayNobody, sayTried, waning, whoseEbb, type Behind } from '../src/ui/ebb.ts';
import type { Session } from '../src/ui/session.ts';
import type { Book } from '../src/ui/worth.ts';

/** Whose doing it is that there are fewer and fewer of them, and that a night went wrong: it is found by trying, and nobody is named on a guess. */

interface Inn { guests: number; bell: boolean; wanes: boolean; held: number }
/** Somebody comes on most days and somebody goes on some, a bell over the door keeps many away, and lets a plate fall whenever it rings. */
const inn: Pastime<Inn> = {
  id: 'inn', no: 1, name: 'Inn', v: 1, begin: () => ({ guests: 8, bell: false, wanes: true, held: 0 }),
  beat(s, ctx) {
    if (ctx.roll(1, 100) < (s.bell ? 20 : 60) && s.guests < 20) s.guests += 1;
    if (ctx.roll(2, 100) < s.guests * 5) s.guests -= 1;
    if (s.bell && ctx.roll(3, 2) === 0) ctx.tell('plate', 5);
    ctx.signal('morning');
    return 20;
  },
  signals: { morning: { say: 'it is morning' } },
  senses: { guests: { say: 'how many guests there are', read: (s) => s.guests, steps: [2, 4, 6, 8, 10, 12] } },
  deeds: {
    send: { say: 'send somebody home', can: (s, _, ctx) => s.guests > 0 && ctx.roll(4, 3) === 0, act: (s) => { s.guests -= 1; return true; }, touches: () => [{ what: 'house', say: 'sent somebody home', less: 'p1' }] },
    sweep: { say: 'sweep', can: () => true, act: () => true },
    // It is there whenever a plate falls, and holds on to one of them now and then.
    carry: { say: 'carry plates', can: () => true, act: (s, _, ctx) => { s.held += 1; if (s.bell && s.held % 4 > 0) ctx.tell('plate', 5, {}, 'morning'); return true; } },
  },
  tales: { plate: { bad: true, many: 'plates that fell', say: [() => 'A plate has fallen.'] } },
  chosen: (s) => (s.bell ? [{ key: 'bell', say: 'the bell over your door', does: 'It rings for everybody who comes in.', at: 'door', without: (x) => { x.bell = false; } }] : []),
  fares: {
    parts: (s) => [{ key: 'guests', n: s.guests * 10 }], words: { guests: ['more guests', 'fewer guests'] }, by: '', say: () => '',
    counted: { guests: { each: 10, many: 'guests', wanes: (s) => s.wanes } }, moves: { house: { take: 'people out of the house', put: 'people there', is: (less) => less.startsWith('p') } },
  },
};
const game = createGame([inn] as unknown as Pastime[]);
const does = (key: string): HabitDraft => ({ name: key, when: { p: 'inn', key: 'morning' }, ifs: [], dos: [{ p: 'inn', key, args: {} }] });
function having(keys: readonly string[], change: Partial<Inn> = {}): Life {
  const life = structuredClone(game.step(game.begin(3), { do: 'pass', to: 40 }));
  Object.assign(life.pastimes.inn!.s as Inn, change);
  return { ...life, firsts: { ...life.firsts, 'sense:inn.guests': 0 }, habits: keys.map((x, i) => fresh(does(x), i + 1, life.now)), nextHabit: keys.length + 1 };
}
function whole<T>(all: Generator<unknown, T>): T {
  for (;;) {
    const { done, value } = all.next();
    if (done) return value as T;
  }
}
const whose = (life: Life): Behind => whole(whoseEbb(game, life, waning(game, life, 'inn')!));

test('the habit without which there would be more of them is named, with what it takes them from, and none that only was there', () => {
  const found = whose(having(['sweep', 'send', 'sweep']));
  expect(found.who.map((x) => x.h?.name)).toEqual(['send']);
  expect([found.from, found.more >= 0.5]).toEqual(['house', true]);
  expect(sayBehind(game, 'inn', { ...found, more: 1.2 })).toBe('takes people out of the house, and without it there would be about one more of them.');
  // With one more card it does less of what it does, and not nothing.
  expect(found.gentler!.draft).toMatchObject({ id: 2, when: { key: 'morning' }, dos: [{ key: 'send' }] });
  expect(found.gentler!.draft.ifs).toHaveLength(1);
  expect(found.gentler!.more).toBeGreaterThanOrEqual(found.more * 0.6);
  expect(found.gentler!.still).toBeGreaterThanOrEqual(0.3);
  expect(sayTried({ more: 2, gentler: { ...found.gentler!, still: 0.4 } }, 'If X')).toContain('there were about two more of them. “If X” on it as well does nearly the same');
});

test('where it goes on like that without any of them, nobody is named, and that is said', () => {
  const life = having(['sweep', 'sweep']);
  expect(whose(life)).toEqual({ who: [], more: 0 });
  expect([sayNobody(life.habits), sayNobody([{ on: false }])]).toEqual(['It would be no different without your habits.', 'No habit is behind it.']);
});

test('what was won or chosen is named like a habit, with what it does', () => {
  const found = whose(having(['sweep'], { bell: true }));
  expect(found.who.map((x) => x.c?.key)).toEqual(['bell']);
  expect(sayBehind(game, 'inn', { ...found, more: 3.4 })).toBe('has a hand in it. It rings for everybody who comes in. Without it there would be about three more of them.');
});

test('it is asked once for as long as nothing has changed, stays known for a while after it is over, and is asked anew once a habit is another one', () => {
  let [asked, tell]: [number, (x: Behind) => void] = [0, () => {}];
  const ebbs = new Ebbs((_, of, alive, then) => { asked += 1; expect([of, alive()]).toEqual([{ p: 'inn', part: 'guests' }, true]); tell = then; });
  const life = having(['send']);
  const found: Behind = { who: [{ h: life.habits[0]! }], more: 1 };
  const at = (later: number, change: Partial<Inn> = {}, habits = life.habits): Life => { const x = structuredClone({ ...life, now: life.now + later }); Object.assign(x.pastimes.inn!.s as Inn, change); return { ...x, habits }; };
  expect(ebbs.now(game, life, 'inn')).toBeUndefined();
  tell(found);
  expect([ebbs.now(game, at(20), 'inn'), asked]).toEqual([found, 1]);
  expect(ebbs.now(game, at(100, { wanes: false }), 'inn')).toBe(found);
  expect(ebbs.now(game, at(900, { wanes: false }), 'inn')).toBeUndefined();
  // It begins again, and that is another question.
  expect([ebbs.now(game, at(920), 'inn'), asked]).toEqual([undefined, 2]);
  tell(found);
  expect(ebbs.now(game, at(940), 'inn')).toBe(found);
  expect([ebbs.now(game, at(960, {}, []), 'inn'), asked]).toEqual([undefined, 3]);
});

/** A night that began with this life, and what is known of it. */
function morning(left: Life): { session: Pick<Session, 'left' | 'night' | 'tried'>; book: Book } {
  const to = left.now + 7200;
  const was = whole<Night>(again(game as Game, left, left.habits, to));
  return { session: { left, tried: undefined, night: () => ({ ...left.story, from: left.now, to }) }, book: { was } as Book };
}
const proof = (life: Life): Proof => {
  const { session, book } = morning(life);
  const found = whole(proofOf(game, session, book, { p: 'inn', kinds: ['inn.plate'] }, life.habits));
  expect(whole(proofOf(game, session, book, { p: 'inn', kinds: ['inn.plate'] }, life.habits))).toBe(found);
  // Of something else that went wrong nothing is known by that.
  expect(whole(proofOf(game, session, book, { p: 'inn', kinds: ['inn.cup'] }, life.habits))).toEqual({ was: 0, without: 0 });
  return found;
};

test('in the morning it is what the player has won that is named, and not the habit that was there when it happened', () => {
  const life = having(['carry'], { bell: true });
  const found = proof(life);
  expect([found.by?.c?.key, found.without]).toEqual(['bell', 0]);
  expect(sayProven('the bell over your door', { ...found, was: 55, without: 5 })).toBe('That comes of the bell over your door: 5 times without it, and not 55.');
});

test('a habit is blamed for what there would have been less of without it, and nobody where there would have been as much', () => {
  const session = (key: string) => having([key], { bell: true });
  const spec = { ...inn, chosen: () => [] };
  const plain = createGame([spec] as unknown as Pastime[]);
  const ask = (key: string) => { const { session: x, book } = morning(session(key)); return whole(proofOf(plain, x, book, { p: 'inn', kinds: ['inn.plate'] }, x.left!.habits)); };
  expect(ask('carry').by?.h?.name).toBe('carry');
  const none = ask('sweep');
  expect(none.by).toBeUndefined();
  expect(sayProven('“X”', none)).toBe('Much the same without “X”.');
  expect(sayProven('“X”', { was: 55, without: 70 })).toBe('That night it would have been 70 times, and not 55, without “X”.');
  expect(sayProven('“X”', { by: { h: session('carry').habits[0]! }, was: 9, without: 0 })).toBe('“X” did that: none of it without it, and not 9.');
  // Whoever has only been asked about with others is asked about alone as soon as that is wanted.
  const { session: x, book } = morning(session('carry'));
  const about = (habits: Life['habits']) => whole(proofOf(plain, x, book, { p: 'inn', kinds: ['inn.plate'] }, habits)).by?.h?.name;
  expect([about([]), about(x.left!.habits)]).toEqual([undefined, 'carry']);
  // What there would have been less of on that night alone is neither blamed on it nor said to be the same without it.
  expect(sayProven('“X”', { was: 1, without: 0, once: true })).toBe('That night there would have been none, and not 1, without “X”. On other nights that is not so.');
});

test('where neither what did it last nor what was won is behind it, it is looked for in what was changed in the evening', () => {
  const plain = createGame([{ ...inn, chosen: () => [] }] as unknown as Pastime[]);
  // Sweeping has nothing to do with it, and carrying is new.
  const life = having(['sweep', 'carry', 'send'], { bell: true });
  const { session, book } = morning(life);
  const ask = (tried: Session['tried'], habits = life.habits.slice(0, 1)) => { book.proofs?.clear(); return whole(proofOf(plain, { ...session, tried }, book, { p: 'inn', kinds: ['inn.plate'] }, habits)); };
  const found = ask({ 2: {} });
  expect([found.by?.h?.name, found.how, found.without < found.was]).toEqual(['carry', 'new', true]);
  // Of what has no part in it nobody is told, and whoever was not asked about any habit is not told of changes.
  expect(ask({ 3: {} })).toMatchObject({ was: found.was });
  expect(ask({ 3: {} }).by).toBeUndefined();
  expect(ask({ 2: {} }, []).by).toBeUndefined();
  const say = (how: Proof['how']) => sayProven('“X”', { by: { h: life.habits[1]! }, how: how!, was: 19, without: 11 });
  expect([say('new'), say('rewritten'), say('rest')]).toEqual(['“X” is new, and did that: 11 times without it, and not 19.', '“X” does that since you rewrote it: 11 times as you had it, and not 19.', 'It comes of laying “X” to rest: 11 times with it, and not 19.']);
  expect(sayProven('“X”', { all: 14, was: 19, without: 0 })).toBe('That comes of all 14 things that you changed last evening, together: none of it without that, and not 19.');
});

test('several habits that each do a little are found together', () => {
  const life = having(['send', 'send', 'sweep']);
  const { who, more } = whose(life);
  expect(who.length).toBeGreaterThan(0);
  expect(who.map((y) => y.h!.name)).toContain('send');
  expect(more).toBeGreaterThanOrEqual(0.5);
});

test('something is the doing of a habit only where nights with it and without it say so by more than chance', () => {
  const nights = (was: number[], without: number[]) => was.map((n, i) => [n, without[i]!] as const);
  // Days without bread on eight nights of a player, with their changes and without: that one of them had six and none is chance.
  expect(isTheirDoing(nights([6, 13, 20, 1, 0, 0, 1, 3], [0, 22, 8, 0, 0, 6, 3, 2]))).toBe(false);
  expect(isTheirDoing(nights([9, 13, 20, 8, 7, 9, 11, 3], [2, 5, 8, 0, 1, 6, 3, 4]))).toBe(true);
  // What there never is without it is its doing where it is so on half of the nights, and a little more is nobody's.
  expect(isTheirDoing(nights([1, 0, 1, 1, 0, 1, 0, 1], Array<number>(8).fill(0)))).toBe(true);
  expect(isTheirDoing(nights([1, 0, 0, 0, 0, 0, 0, 1], Array<number>(8).fill(0)))).toBe(false);
  expect(isTheirDoing(nights(Array<number>(8).fill(14), Array<number>(8).fill(13)))).toBe(false);
});

test('what became of what somebody wanted most is laid to the change that did most of it, and to none where that night was chance', () => {
  const wished = { p: 'inn', tale: 'plate' };
  const ask = (life: Life, tried: Session['tried'], on = game) => {
    const { session, book } = morning(life);
    const undone = whole<Night>(again(on, life, undoAll(life.habits, tried!), session.night()!.to));
    return whole(wantedBy(on, { ...session, tried }, { ...book, was: whole<Night>(again(on, life, life.habits, session.night()!.to)), undone }, wished));
  };
  const life = having(['sweep', 'carry', 'send'], { bell: true });
  const found = ask(life, { 1: {}, 2: {} })!;
  expect([found.brief('“X”'), found.by?.name]).toEqual(['“X”, which is new, did most towards that.', 'carry']);
  expect(found.full).toMatch(/^\d+ last night without it, and not \d+\. So it is on other nights that begin like it\.$/);
  expect(ask(life, { 2: {} })!.brief('“X”')).toBe('“X”, which is new, did that.');
  // One that was laid to rest is not to blame for what it does no more.
  const { name, on, when, ifs, dos } = life.habits[0]!;
  const guard = { ...inn, chosen: () => [], deeds: { ...inn.deeds, sweep: { say: 'sweep', can: () => true, act: (s: Inn) => { s.held = -1; return true; } } }, beat(s: Inn, ctx: Parameters<typeof inn.beat>[1]) { if (s.held === 0 && ctx.roll(3, 2) === 0) ctx.tell('plate', 5); s.held = 0; ctx.signal('morning'); return 20; } };
  const rested = { ...having(['sweep', 'send']), habits: life.habits.slice(0, 1).map((x) => ({ ...x, on: false })) };
  const gone = ask(rested, { 1: { was: { name, on, when, ifs, dos } } }, createGame([guard] as unknown as Pastime[]))!;
  expect([gone.brief('“X”'), gone.full]).toEqual(['Laying “X” to rest did that.', expect.stringMatching(/^(None|\d+) last night with it, and not \d+\./)]);
  // Two that each make up for the other: to take back one of them alone is not enough, and nobody is cleared by that.
  const both = having(['carry', 'carry'], { bell: true });
  const half = createGame([{ ...inn, chosen: () => [], deeds: { ...inn.deeds, carry: { say: 'carry plates', can: () => true, act: (s: Inn, _: unknown, ctx: Parameters<typeof inn.beat>[1]) => { if (s.held === 0) ctx.tell('plate', 5, {}, 'morning'); s.held = 1; return true; } } }, beat(s: Inn, ctx: Parameters<typeof inn.beat>[1]) { s.held = 0; ctx.signal('morning'); return 20; } }] as unknown as Pastime[]);
  const together = ask(both, { 1: {}, 2: {} }, half)!;
  expect([together.brief(''), together.by, together.full]).toEqual(['That comes of both together.', undefined, 'To take back any one of them makes no clear difference. So it is on other nights that begin like it.']);
  // It makes no difference to the plates that somebody sweeps.
  expect(ask(life, { 1: {} })).toBeUndefined();
  // Here every habit makes other plates fall, and no more of them.
  const luck = createGame([{ ...inn, chosen: () => [], beat(s: Inn, ctx: Parameters<typeof inn.beat>[1]) { if (ctx.roll(5, 60) === s.held % 60) ctx.tell('plate', 5); ctx.signal('morning'); return 20; } }] as unknown as Pastime[]);
  const said = Array.from({ length: 12 }, (_, i) => ask({ ...having(['carry']), seed: i }, { 1: {} }, luck)?.brief('')).filter((x) => x !== undefined);
  expect(said.length).toBeGreaterThan(6);
  expect(said.filter((x) => /chance/.test(x)).length).toBeGreaterThanOrEqual(said.length - 1);
});

test('over the cards of a habit it is said what it did last night, and whether other nights say the same', () => {
  const life = having(['carry', 'sweep'], { bell: true });
  const { session } = morning(life);
  const [carry, sweep] = life.habits as [Life['habits'][number], Life['habits'][number]];
  const key = (id: number) => JSON.stringify(['inn', ['inn.plate'], [id]]);
  const say = (proof: Proof, x = carry) => sayThatNight(game, session, new Map([[key(carry.id), proof]]), x);
  expect(say({ was: 8, without: 4, once: true })).toBe('Last night, plates that fell: 8, and 4 without it. On other nights that is not so.');
  expect(say({ was: 8, without: 0, by: { h: carry } })).toBe('Last night, plates that fell: 8, and none without it. So it is on other nights that begin as that one did.');
  expect(say({ was: 8, without: 4, by: { h: carry }, how: 'rewritten' })).toContain('8, and 4 as you had it.');
  // Of another one, of one that made no difference and of one that is another by now there is nothing to say.
  expect([say({ was: 8, without: 4, once: true }, sweep), say({ was: 8, without: 8 }), say({ was: 8, without: 4, once: true }, { ...carry, made: life.now + 7200 })]).toEqual(['', '', '']);
});

test('a tale says whether the habit behind it did that, or was only asked about it and did no good', () => {
  /** The lamp goes out by itself, and can be lit only while there is oil. */
  const lamp: Pastime<{ oil: number }> = {
    id: 'lamp', no: 1, name: 'Lamp', v: 1, begin: () => ({ oil: 1 }),
    beat(_, ctx) { ctx.signal('out'); ctx.tell('out', 5, undefined, 'out'); return 60; },
    signals: { out: { say: 'the lamp goes out' } }, senses: { oil: { say: 'the oil', read: (s) => s.oil, steps: [1, 2] } },
    deeds: { light: { say: 'light it', can: (s) => s.oil > 0, act: (s, _, ctx) => { s.oil -= 1; ctx.tell('lit', 5); return true; } } },
    tales: { out: { say: [() => 'It is out.'] }, lit: { say: [() => 'It is lit.'] } },
  };
  const game = createGame([lamp] as unknown as Pastime[]);
  const [begun, h] = [game.begin(1, ['lamp']), 1];
  const after = (ifs: HabitDraft['ifs'], oil: number) => {
    const light: HabitDraft = { name: 'Light it', when: { p: 'lamp', key: 'out' }, ifs, dos: [{ p: 'lamp', key: 'light', args: {} }] };
    // The second time that it goes out the habit has been called for the first.
    const { lately } = game.step({ ...begun, habits: [fresh(light, h, 0)], pastimes: { lamp: { ...begun.pastimes.lamp!, s: { oil } } } }, { do: 'pass', to: 70, here: true });
    return Object.fromEntries(lately.toSorted((a, b) => a.at - b.at).map(({ kind, h, card, asked }) => [kind, { h, card, asked }]));
  };
  // What it did itself, and what it was asked about and did.
  expect(after([], 1)).toEqual({ lit: { h, card: 1, asked: undefined }, out: { h, card: 0, asked: undefined } });
  expect(after([], 0)).toEqual({ out: { h, card: 1, asked: true } });
  // One that was held back by a card of its own has not tried.
  expect(after([{ p: 'lamp', key: 'oil', op: 'atLeast', v: 2 }], 0)).toEqual({ out: { h, card: 1, asked: undefined } });
});

test('whose doing it is that something is where it is is said by what its place knows, and then what a hand did there', () => {
  const worked = new Worked();
  const puts = (say: string): Touch[] => [{ what: 'p1', say }];
  const [x, thing] = [{ id: 7, made: 100 } as Hand['x'], { p: 'inn', what: 'p1' }];
  const session = { life: { now: 1000, habits: [x] }, worked, night: () => undefined } as unknown as Session;
  const by = (at: number): Hand => ({ x, still: true, did: { n: 1, no: 1, at, say: 'put them at the School' } });
  const said = (cause: Parameters<typeof sayCause>[1], latest?: Hand) => { const { h, before, after } = sayCause(session, cause, latest); return `${before}${h ? '“It”' : ''}${after}`; };
  const [school, itself] = [{ by: 7, say: 'put them at the School' }, { say: 'They went there by themselves.' }];
  expect(said(school, by(700))).toBe('“It” put them at the School, 5 minutes ago.');
  expect(said(school, by(40))).toBe('“It” put them at the School, 16 minutes ago, as it was written then.');
  // Of what nobody remembers the time of it is known when it was at the latest.
  expect([said({ ...school, until: 90 }), said({ ...school, until: 110 })]).toEqual(['“It” put them at the School, as it was written then.', '“It” put them at the School.']);
  // Something else is the last that is remembered of it.
  expect(said(school, { ...by(700), did: { ...by(700).did!, say: 'told them a story' } })).toBe('“It” put them at the School.');
  expect(said({ ...school, by: 8 })).toBe('A habit since forgotten put them at the School.');
  expect(said({ ...school, by: 0 })).toBe('You put them at the School yourself.');
  expect(said({ ...school, by: -1 })).toBe('Your hand put them at the School, and nobody had told it to.');
  expect(said(itself)).toBe('They went there by themselves.');

  expect(sayOwn(session, thing, itself)).toBe('');
  worked.hand('inn', puts('put them at the Watch'), 400);
  // The hand was the last to do anything, and all the same it is not what has brought them there.
  expect(sayOwn(session, thing, itself)).toBe('The last that your own hand did here was 10 minutes ago: it put them at the Watch.');
  expect(sayOwn(session, thing, { by: 0, say: 'put them at the Watch' })).toBe('');
  expect(sayOwn(session, thing, undefined)).toBe('Your own hand did something here last, 10 minutes ago: it put them at the Watch.');
  worked.habit('inn', puts('put them at the School'), 700);
  expect(sayOwn(session, thing, undefined)).toBe('');
});
