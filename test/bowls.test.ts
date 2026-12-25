import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { createGame, fresh } from '../src/core/game.ts';
import { withChances } from '../src/core/odds.ts';
import { read } from '../src/core/save.ts';
import type { HabitDraft, IfCard, Life, Tale } from '../src/core/types.ts';
import { asleep, BARN, CRAFT_SAY, crafts, fewer, folk, hamlet, HUNGERED, isAble, patient, PATIENT, POST, rocker, season, whyFull, whyNoCradle, YEAR, type Hamlet, type Person, type Place } from '../src/pastimes/hamlet/rules.ts';
import { questions } from '../src/pastimes/hamlet/questions.ts';
import { remedies } from '../src/pastimes/hamlet/short.ts';
import { mourned, noSince, shrunk } from '../src/pastimes/hamlet/since.ts';
import { empty, heads, laid, later, moved, table, wayOut, wears, without } from '../src/pastimes/hamlet/table.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';

/** How many there are in pastime 2, what that hangs on, and what can be done about it: with the bowls, in winter, and when there is nothing to eat for the second time and the third. */

const game = createGame(pastimes, twists, rooms);
const saved = (name: string): Life => read(readFileSync(new URL(`./saves/${name}.json`, import.meta.url), 'utf8'), game.pastimes).life;
const village = (life: Life) => life.pastimes.hamlet!.s as Hamlet;
const day = (life: Life): Life => game.step(life, { do: 'pass', to: life.now + 20, here: true, at: 'hamlet' });
const hand = (life: Life, key: string, args = {}): Life => {
  const next = game.step(life, { do: 'deed', p: 'hamlet', key, args });
  expect(next, `${key} ${JSON.stringify(args)}`).not.toBe(life);
  return next;
};
const put = (key: string, who: string, to: string, ifs: IfCard[] = []): HabitDraft => ({ name: `${key} ${who} ${to}`, when: { p: 'hamlet', key }, ifs, dos: [{ p: 'hamlet', key: 'put', args: { who, to } }] });
const having = (life: Life, ...drafts: readonly HabitDraft[]): Life => ({ ...life, habits: [...life.habits, ...drafts.map((x, i) => fresh(x, life.nextHabit + i, life.now))], nextHabit: life.nextHabit + drafts.length });
const toldOn = (was: Life, now: Life): Tale[] => now.lately.filter((t) => t.at > was.now && t.p === 'hamlet');
const ALL: Place[] = ['field', 'wood', 'chandlery', 'watch', 'hill', 'school'];

/** So many grown people by the doors in the middle of their lives, on this day of the tenth year, whom nothing is the matter with. The candle is nobody's business here, so each has one of their own. */
function town(n: number, on = 6, over: Partial<Hamlet> = {}): Life {
  const life = structuredClone({ ...saved('v14-pastime-2'), habits: [], taken: [], ennui: 0 });
  const s = village(life);
  const one = s.people.find((p) => p.trait !== 'goat' && p.name !== s.soul)!;
  Object.assign(s, { day: YEAR * 9 + on, grain: 800, fuel: 800, soil: 1000, open: ALL, lost: [], choice: '', waits: '', cough: 9999, holy: '', customs: ['lantern'], short: { grain: false, winter: false, fuel: false, heads: false, soil: false }, without: { who: '', days: 0, hand: false, till: 0, by: 0, made: 0, ate: false },
    word: { who: 0, given: false, till: 9999 }, asks: { who: 0, of: 0, day: 0, ever: false }, most: { n, day: YEAR * 9 + on, left: 2 * YEAR, low: { n, day: YEAR * 9 + on }, since: noSince() }, losses: [], laid: 0, undo: null, looked: 0, ...over });
  s.bucket = { ...s.bucket, open: 0, whose: '', at: '' };
  s.people = Array.from({ length: n }, (_, i): Person => ({ ...structuredClone(one), id: 1000 + i, name: `N${i}`, trait: 'counts', wish: 'field', at: '', born: s.day - 9 - (i % 5), till: s.day + 22, since: s.day - 5, parents: [], love: 0, hate: 0, knows: 0, lesson: 0, hurt: 0, ill: 0, sulks: false, asked: 0, moved: 0, kept: false, held: 0, by: 0 }));
  s.next = 2000;
  return life;
}
const at = (life: Life, ...where: readonly (readonly [Place, number])[]): Life => {
  let i = 0;
  for (const [place, n] of where) for (let k = 0; k < n; k++) village(life).people[i++]!.at = place;
  return life;
};

test('a bowl is filled by whoever digs, and one more there fills three or so', () => {
  const s = village(at(town(9, 6, { customs: [] }), ['wood', 1]));
  expect(table(s).full).toBe(0);
  s.people[1]!.at = 'field';
  // They would rather be there than anywhere else.
  expect(table(s)).toMatchObject({ full: 3, mouths: 9, barn: false });
  for (const p of s.people) p.wish = 'hill';
  s.people[2]!.at = 'field';
  expect(table(s).full).toBe(6);
  expect(empty(s)).toBe(3);
  // The oldest go without, and it is their bowls that stay empty.
  expect(Math.max(...[...without(s)].map((p) => p.born))).toBeLessThanOrEqual(Math.min(...s.people.filter((p) => !without(s).has(p)).map((p) => p.born)));
  // On a worn soil, and without a sky, they fill fewer.
  expect(table({ ...s, soil: 500 }).full).toBe(3);
  expect(table(s, 0).full).toBe(3);
  expect(laid(s, 0).join(' ')).toMatch(/sky is out/);
  expect(laid({ ...s, soil: 500 }).join(' ')).toMatch(/If it were black, they would fill six/);
  // Whoever is ill digs nothing.
  s.people[2]!.ill = s.day + 3;
  expect(table(s).full).toBe(3);
});

test('however many dig, a winter has to be got through on what the barn holds', () => {
  const s = village(at(town(20), ['field', 12]));
  // Where the bucket is the soil stays as it is.
  s.bucket.at = 'field';
  expect(table(s)).toMatchObject({ full: BARN / 60, barn: true });
  expect(laid(s).join(' ')).toMatch(/barn/);
});

test('what the bowls say comes true: with one over for each of them nobody goes hungry in a year, and with too few there is no child', () => {
  const year = (dig: number) => {
    let life = at(town(10, 1, { grain: 300 }), ['field', dig], ['wood', 2]);
    const s = village(life);
    [s.people[0]!.love, s.people[1]!.love] = [s.people[1]!.id, s.people[0]!.id];
    const full = table(s).full;
    let bare = 0;
    for (let i = 0; i < 18; i++) {
      life = day(life);
      bare += Number(village(life).grain < village(life).people.length * 10);
    }
    return { full, bare };
  };
  const [few, enough] = [year(1), year(5)];
  expect(few.full).toBeLessThan(5);
  expect(few.bare).toBeGreaterThan(8);
  expect(enough.full).toBeGreaterThanOrEqual(10);
  expect(enough.bare).toBe(0);
});

test('the emptiest place is no good to anybody while a bowl stays empty and there are many places, and then there is a word for where they are missed', () => {
  const offered = (life: Life) => hamlet.deeds.put!.slots![1]!.options(village(life), true).some((o) => o.value === '@missed');
  let life = having(at(town(9), ['wood', 2], ['field', 1], ['chandlery', 1], ['watch', 1], ['hill', 1]), put('grown', '@idle', '@bare'));
  // Whoever has had a day without bread knows as well where somebody is missed.
  expect(offered(life)).toBe(true);
  village(life).hunger.bare = -99;
  expect(offered(life)).toBe(false);
  const next = day(life);
  const [habit] = next.habits;
  expect(habit!.done).toBeGreaterThan(0);
  const said = toldOn(life, next).filter((t) => t.kind === 'thinly');
  expect(said.length).toBeGreaterThan(0);
  expect(said[0]).toMatchObject({ h: habit!.id, card: 1 });
  expect(habit!.calls.some((c) => c.card === 1)).toBe(true);
  expect(offered(next)).toBe(true);
  // With two places, or with bread enough, it is as good as it ever was.
  for (const fine of [at(town(9, 6, { open: ['field', 'wood'] }), ['field', 1], ['wood', 1]), at(town(9), ['field', 5], ['wood', 1])]) {
    const after = day(having(fine, put('grown', '@idle', '@bare')));
    expect(after.habits[0]!.done).toBeGreaterThan(0);
    expect(after.lately.filter((t) => t.kind === 'thinly' && t.at > fine.now)).toEqual([]);
  }
  // With the other word they go where the bread is made, until there is enough of it.
  life = day(having(at(town(9), ['wood', 1], ['hill', 1]), put('grown', '@idle', '@missed')));
  const s = village(life);
  expect(empty(s)).toBe(0);
  expect(s.people.some((p) => p.at !== '' && !['field', 'wood', 'hill'].includes(p.at))).toBe(true);
});

test('a habit can wait for an empty bowl, and one word that is changed, or one habit more, makes more of them', () => {
  const start = saved('v14-pastime-2');
  const missed = start.habits.map((h) => ({ ...h, dos: h.dos.map((d) => (d.args.to === '@bare' ? { ...d, args: { ...d.args, to: '@missed' } } : d)) }));
  expect(missed.some((h, i) => JSON.stringify(h) !== JSON.stringify(start.habits[i]))).toBe(true);
  const people = (life: Life) => {
    let [sum, n] = [0, 0];
    for (let i = 0; i < 12; i++) {
      let now = structuredClone(withChances(life, i));
      for (let k = 0; k < 5 * YEAR; k++) {
        now = day(now);
        [sum, n] = [sum + folk(village(now)), n + 1];
      }
    }
    return sum / n;
  };
  const [as, word, more] = [start, { ...start, habits: missed }, having({ ...start, habits: missed }, ...(['hill', 'watch', 'chandlery', 'school'] as const).map((x) => put('bowl', `@from-${x}`, 'field')))].map(people) as [number, number, number];
  // A barn that holds a winter for all of them does good to every village, and less is left for a habit to do.
  expect(word).toBeGreaterThan(as + 0.3);
  expect(more).toBeGreaterThan(as + 1);
});

test('the words for it are met with the first bowl that stays empty, and a habit can ask how many there are', () => {
  let life: Life = { ...at(town(9, 5), ['field', 1], ['hill', 6]), ennui: 100 };
  life = day(life);
  const draft = put('bowl', '@from-hill', 'field', [{ p: 'hamlet', key: 'bowls', op: 'atLeast', v: 2 }]);
  const written = game.step(life, { do: 'write', habit: draft });
  expect(written).not.toBe(life);
  life = written;
  for (let i = 0; i < 9; i++) life = day(life);
  // It has gone on until there was hardly a bowl left to fill, and no further.
  expect(village(life).people.filter((p) => p.at === 'field').length).toBeGreaterThan(1);
  expect(empty(village(life))).toBeLessThan(2);
});

test('that there are clearly fewer of them is told once, and stands beside the sky for as long as anybody would remember', () => {
  let life = at(town(9), ['field', 5], ['wood', 2], ['hill', 2]);
  const s = village(life);
  s.most = { n: 16, day: s.day - 10, left: 30, low: { n: 16, day: s.day - 10 }, since: noSince() };
  expect(fewer(s)).toBe(true);
  expect(heads(s)).toBe('Nine of them, and there were sixteen');
  const told: Tale[] = [];
  for (let i = 0; i < 12; i++) {
    const next = day(life);
    told.push(...toldOn(life, next).filter((t) => t.kind === 'fewer'));
    life = next;
  }
  expect(told).toHaveLength(1);
  expect(told[0]!.w).toBeGreaterThanOrEqual(12);
  // Two years later nobody says so any more.
  village(life).most.left = 1;
  expect(heads(village(day(life)))).toMatch(/^\S+ of them$/);
});

/** Nothing in the barn, and too few to fill it: somebody goes without on the next day. */
const bare = (times: number, on = 7): Life => {
  const life = at(town(9, on, { grain: 0 }), ['field', 1], ['wood', 3], ['hill', 3]);
  Object.assign(village(life).hunger, { times, last: -99 });
  return life;
};
test('the first time they ask who goes without, the second time about the seed, and the third time why', () => {
  const asks = (life: Life) => questions(village(life), undefined, 700, 0).map((x) => x.key);
  expect(asks(day(bare(0)))).toContain('without');
  expect(village(day(bare(0))).choice).toBe('');
  expect(asks(day(bare(1)))).toEqual(['seed-keep', 'seed-eat']);
  const why = day(bare(2));
  expect(asks(why)).toEqual(['why-mouths', 'why-hands', 'why-winter']);
  // It can only be the goat where there is one, and somewhere to send it.
  const goat = structuredClone(why);
  Object.assign(village(goat), { way: POST });
  Object.assign(village(goat).people[8]!, { trait: 'goat' });
  expect(asks(goat)).toContain('why-goat');
  // It is the same trouble still, and not once more.
  expect(village(day(hand(why, 'why-hands'))).hunger).toMatchObject({ times: 3, why: 'hands', told: 3 });
  // They live by what they were told, and ask again only when that has been no help three times more.
  const again = (times: number) => { const life = bare(times); Object.assign(village(life).hunger, { why: 'winter', told: 3 }); return village(day(life)).choice; };
  expect(again(4)).toBe('');
  expect(again(5)).toBe('why');
});

test('who goes without is asked for some days before anybody does, and for as long as a hand is seeing to it', () => {
  const start = bare(0);
  /** Whom it has cost days. */
  const paid = (life: Life) => village(life).people.filter((p) => village(start).people.some((x) => x.id === p.id && x.till !== p.till)).length;
  let life = day(start);
  expect(patient(village(life))).toBe(PATIENT);
  for (let n = PATIENT - 1; n > 0; n--) {
    life = day(life);
    expect(patient(village(life))).toBe(n);
  }
  expect(paid(life)).toBe(0);
  // Somebody is sent somewhere on the last of these days, and there is a moment more.
  const [who] = village(life).people.filter((p) => p.at === 'hill');
  const busy = day(hand(life, 'put', { who: `p${who!.id}`, to: 'school' }));
  expect(patient(village(busy))).toBeGreaterThan(0);
  expect(paid(busy)).toBe(0);
  // Nobody has said anything, so it is the oldest, and it is asked still.
  life = day(life);
  expect(paid(life)).toBe(1);
  expect(questions(village(life), undefined, 700, 0).map((x) => x.key)).toContain('without');
  // Whoever is on another page is asked as well, and named there with how long they wait. Nobody asks an empty room.
  const elsewhere = game.step(start, { do: 'pass', to: start.now + 20, here: true, at: 'ember' });
  expect(patient(village(elsewhere))).toBe(PATIENT);
  expect(paid(elsewhere)).toBe(0);
  expect(game.pastimes.get('hamlet')!.waits!(village(elsewhere), game.look(elsewhere, 'hamlet')).map(({ say, left }) => [say, left])).toEqual([['Somebody has to go without', `${PATIENT} days`]]);
  // Once it has been said nobody waits any more.
  expect(patient(village(hand(day(start), 'without', { who: '@all' })))).toBe(0);
});

test('they wait again for the next time that there is nothing, also in the same year', () => {
  let life = day(bare(0));
  for (let i = 0; i <= PATIENT; i++) life = day(life);
  expect(patient(village(life))).toBe(0);
  village(life).grain = 900;
  life = day(life);
  Object.assign(village(life), { grain: 0, day: 24 * 9 + 6 });
  expect(patient(village(day(life)))).toBe(PATIENT);
});

test('that time does not run out behind another question', () => {
  let life = day(bare(1));
  expect(village(life).choice).toBe('seed');
  for (let i = 0; i < 6; i++) life = day(life);
  expect([village(life).choice, patient(village(life))]).toEqual(['seed', PATIENT]);
});

test('whoever cannot stand somebody in the Field is not the one who is offered to be sent there', () => {
  const life = at(town(9, 7, { grain: 0 }), ['field', 1], ['hill', 3]);
  const s = village(life);
  const first = () => remedies(s, 'field', 700, 0).find((x) => x.key === 'put')!.args.who;
  const one = s.people.find((p) => `p${p.id}` === first())!;
  one.hate = s.people[0]!.id;
  expect(first()).not.toBe(`p${one.id}`);
  // When there is nobody else it is still they.
  for (const p of s.people.slice(1)) p.hate = s.people[0]!.id;
  expect(first()).toBe(`p${one.id}`);
});

test('a village from before anybody waited to be told who goes without keeps what it was told', () => {
  const old = JSON.parse(readFileSync(new URL('./saves/v15-pastime-2.json', import.meta.url), 'utf8')) as { life: Life };
  expect([old.life.pastimes.hamlet!.v, village(old.life).without]).toEqual([15, { who: 'all', days: 0, hand: true }]);
  const life = saved('v15-pastime-2');
  expect(village(life).without).toMatchObject({ who: 'all', days: 0, hand: true, till: 0 });
  expect(village(day(life)).day).toBe(village(old.life).day + 1);
});

test('a habit can tell them why', () => {
  const habit: HabitDraft = { name: 'x', when: { p: 'hamlet', key: 'why' }, ifs: [], dos: [{ p: 'hamlet', key: 'why-winter', args: {} }] };
  expect(village(day(having(bare(2), habit)))).toMatchObject({ choice: '', hunger: { why: 'winter' } });
});

test('with nobody there it does not come to a question, and one that nobody answers is let go and comes again', () => {
  let life = bare(2);
  expect(village(game.step(life, { do: 'pass', to: life.now + 7200 })).choice).toBe('');
  life = day(life);
  for (let i = 0; i < 9; i++) life = day(life);
  expect(village(life)).toMatchObject({ choice: '', hunger: { why: '' } });
  expect(toldOn({ ...life, now: life.now - 60 }, life).map((t) => t.kind)).toContain('why-unsaid');
});

test('the seed is bread now, or twice the bread later', () => {
  const crop = (key?: string) => {
    let life = day(bare(1));
    if (key) life = hand(life, key);
    const s = village(life);
    const had = s.grain;
    // So few that all of it has room in the barn.
    Object.assign(s, { grain: 200 });
    s.people.forEach((p, i) => { p.at = i < 5 ? 'field' : 'wood'; });
    let n = 0;
    for (let i = 0; i < 6; i++) {
      const was = village(life);
      life = day(life);
      n += village(life).grain - was.grain + was.people.length * 10;
    }
    return { had, n };
  };
  const [eaten, kept] = [crop('seed-eat'), crop('seed-keep')];
  expect(eaten.had).toBeGreaterThan(kept.had + 100);
  expect(kept.n).toBeGreaterThan(2 * eaten.n);
});

test('they live by what they were told it comes from', () => {
  const told = (why: Hamlet['hunger']['why'], life: Life) => { Object.assign(village(life).hunger, { why, times: 3, told: 3 }); return life; };
  const winter = () => at(town(9, 17), ['wood', 6], ['field', 3]);
  // In bed they eat half, and cut no wood.
  const days = (life: Life) => { for (let i = 0; i < 4; i++) life = day(life); return village(life); };
  const [up, bed] = [days(winter()), days(told('winter', winter()))];
  expect(asleep(bed)).toBe(true);
  expect(800 - bed.grain).toBeLessThan((800 - up.grain) * 0.75);
  expect(bed.fuel).toBeLessThan(up.fuel);
  // In spring they go to the Field by themselves, and nobody whom a hand has only just put somewhere.
  const thaw = () => at(town(9, 23), ['hill', 5], ['wood', 3], ['field', 1]);
  expect(village(day(thaw())).people.filter((p) => p.at === 'field')).toHaveLength(1);
  const held = told('hands', thaw());
  Object.assign(village(held).people[0]!, { kept: true, held: village(held).day + 8 });
  const spring = village(day(held));
  expect(empty(spring)).toBe(0);
  expect(spring.people[0]!.at).toBe('hill');
  // Nobody has a child where no bowl is over for it, however full the barn is.
  const births = (why: Hamlet['hunger']['why']) => {
    let [life, n] = [told(why, at(town(9, 1), ['field', 1], ['wood', 8])), 0];
    const { people } = village(life);
    for (let i = 0; i < 8; i += 2) [people[i]!.love, people[i + 1]!.love] = [people[i + 1]!.id, people[i]!.id];
    for (let i = 0; i < 12; i++) {
      village(life).grain = 800;
      const next = day(life);
      n += toldOn(life, next).filter((t) => t.kind === 'born').length;
      life = next;
    }
    return n;
  };
  expect(births('')).toBeGreaterThan(0);
  expect(births('mouths')).toBe(0);
  // The goat sees to it.
  const goat = told('goat', bare(3));
  Object.assign(village(goat).people[8]!, { trait: 'goat', at: 'hill' });
  expect(village(day(goat)).grain).toBeGreaterThan(village(day(told('', structuredClone(goat)))).grain);
});

test('it is over when a whole year has gone by without it', () => {
  let life = at(town(9, 6), ['field', 6], ['wood', 2], ['hill', 1]);
  Object.assign(village(life).hunger, { times: 3, why: 'hands', told: 3 });
  const told: string[] = [];
  for (let i = 0; i < YEAR + 3; i++) {
    village(life).grain = Math.max(village(life).grain, 400);
    const next = day(life);
    told.push(...toldOn(life, next).map((t) => t.kind));
    life = next;
  }
  expect(told.filter((k) => k === 'fed')).toHaveLength(1);
  expect(village(life).hunger).toMatchObject({ times: 0, why: 'hands' });
});

test('there is one cradle, and whoever has it when the snow goes has a child who takes after them and knows something that they know', () => {
  let life = at(town(8, 19), ['wood', 4], ['field', 4]);
  expect(game.step(life, { do: 'deed', p: 'hamlet', key: 'cradle', args: { who: 'p1000' } })).toBe(life);
  life = day(life);
  expect(village(life).cradle).toEqual({ made: true, who: 0, idle: false });
  const s = village(life);
  s.grain = 0;
  // Nobody goes home with them, and there is one whom they would get on with.
  Object.assign(s.people[0]!, { trait: 'sings', knows: 1 });
  Object.assign(s.people[1]!, { trait: 'gentle' });
  life = hand(life, 'cradle', { who: 'p1000' });
  expect(village(life).people[0]!.love).not.toBe(0);
  expect(game.step(life, { do: 'deed', p: 'hamlet', key: 'cradle', args: { who: 'p1001' } })).toBe(life);
  while (season(village(life).day) === 3) life = day(life);
  const child = village(life).people.find((p) => p.parents.includes(1000))!;
  expect(child).toMatchObject({ trait: 'sings', born: village(life).day });
  expect(crafts(child.knows).map((c) => CRAFT_SAY[c])).toEqual(['how to make candles']);
  expect(village(life).cradle.who).toBe(0);
});

test('the cradle comes back when whoever had it dies, and a habit can see to it every winter', () => {
  let life = at(town(8, 19, { cradle: { made: true, who: 0, idle: true } }), ['wood', 4], ['field', 4]);
  life = hand(life, 'cradle', { who: 'p1000' });
  village(life).people[0]!.till = village(life).day + 1;
  life = day(life);
  expect(village(life).cradle.who).toBe(0);
  // Somebody has had it, so nobody says in spring that nobody was given it.
  const told: string[] = [];
  for (let now = life; village(now).day % YEAR !== 1;) {
    const next = day(now);
    told.push(...toldOn(now, next).map((t) => t.kind));
    now = next;
  }
  expect(told.filter((k) => k.startsWith('cradle'))).toEqual([]);
  life = hand(life, 'cradle', { who: 'p1002' });
  // Whoever has nobody to give it to has not lost anything.
  life = having(at(town(8, 17, { cradle: { made: true, who: 0, idle: false } }), ['wood', 4], ['field', 4]), { name: 'c', when: { p: 'hamlet', key: 'snow' }, ifs: [], dos: [{ p: 'hamlet', key: 'cradle', args: { who: '@youngest' } }] });
  life = day(life);
  const s = village(life);
  expect(s.people.find((p) => p.id === s.cradle.who)!.born).toBe(Math.max(...s.people.filter((p) => isAble(s, p)).map((p) => p.born)));
});

test('a village from before the bowls goes on as it was, and knows how many it is', () => {
  const old = JSON.parse(readFileSync(new URL('./saves/v14-pastime-2.json', import.meta.url), 'utf8')) as { life: Life };
  const [was, now] = [village(old.life), village(saved('v14-pastime-2'))];
  expect(old.life.pastimes.hamlet!.v).toBe(14);
  expect(was).not.toHaveProperty('hunger');
  expect(now).toMatchObject({ day: was.day, grain: was.grain, most: { n: folk(was), day: was.day }, cradle: { made: false, who: 0 }, hunger: { why: '', due: '' } });
  let life = saved('v14-pastime-2');
  for (let i = 0; i < 30; i++) life = day(life);
  expect(village(life).day).toBe(was.day + 30);
});

/** The soil has begun to go under so many hands, and there are more of them than it is going to feed. */
const worn = (n = 9, over: Partial<Hamlet> = {}): Life => {
  const life = at(town(17, 2, { soil: 780, short: { grain: false, winter: false, fuel: false, heads: false, soil: true }, ...over }), ['field', n], ['wood', 1], ['chandlery', 3], ['hill', 2], ['school', 2]);
  for (const p of village(life).people) p.wish = 'hill';
  return life;
};

test('the first time that the soil goes whoever is looking is shown the bowls, once, and nobody else is', () => {
  const life = worn();
  expect(wears(village(life))).toBe(true);
  const [seen, elsewhere] = [day(life), game.step(life, { do: 'pass', to: life.now + 20, here: true, at: 'ember' })];
  expect(village(seen).laid).toBe(village(seen).day);
  expect(wears(village(seen))).toBe(false);
  // Whoever is on another page is shown it when they come.
  expect(wears(village(elsewhere))).toBe(true);
  // Not over a question, nor where all of them would be fed all the same, nor where it comes back.
  expect(wears({ ...village(life), choice: 'bees' })).toBe(false);
  expect(wears(village(worn(3)))).toBe(false);
  expect(wears({ ...village(life), soil: 900 })).toBe(false);
});

test('what the bowls say of the next year is so if everybody stays, and so is what would come of what can be done about it', () => {
  /** How much comes in on a day of the year after the next, by the same days as they are lived, in sacks. */
  const lived = (s: Hamlet): number => {
    const all = { ...structuredClone(s), grain: 0 };
    const life = { ...worn(), pastimes: { ...worn().pastimes } };
    life.pastimes.hamlet = { ...life.pastimes.hamlet!, s: all };
    let [now, sum]: [Life, number] = [life, 0];
    for (let i = 1; i <= 2 * YEAR; i++) {
      const was = village(now);
      // Nobody dies of anything here, and the barn has room.
      Object.assign(was, { grain: 400, fuel: 900, choice: '', waits: '' });
      was.people = structuredClone(all.people).map((p) => ({ ...p, born: was.day - 9, till: was.day + 22, since: was.day }));
      now = game.step(now, { do: 'pass', to: now.now + 20 });
      if (i > YEAR) sum += village(now).grain - 400 + all.people.length * 10;
    }
    return sum / YEAR / 10;
  };
  for (const n of [5, 7, 9]) {
    const s = village(worn(n));
    expect(table(s).full).toBeGreaterThan(later(s).full);
    expect(Math.abs(lived(s) - later(s).full), `${n} in the Field`).toBeLessThan(1.7);
    const rest = wayOut(s)!;
    expect(rest).toMatchObject({ to: 'rest' });
    expect(rest.full).toBeGreaterThan(later(s).full);
    const [first, second] = laid(s);
    expect(first).toMatch(/^(Five|Seven|Nine) dig, and .* bowls are filled for seventeen of them\. Next year it is /);
    expect(second).toMatch(/^With a day to itself whenever it begins to give less it would be \w+\.$/);
    // Five bring in less than is eaten, so that somebody goes without in any case, and the sooner it is black the better.
    if (n === 5) continue;
    // Where there is bread from one day to the next a day off has to wait, and it is hands that come first.
    const poor = { ...s, grain: 20 };
    const more = wayOut(poor)!;
    expect(more).toMatchObject({ to: 'field' });
    expect(later(moved(poor, s.people.filter((p) => p.at !== 'field').slice(0, more.n), 'field')).full).toBe(more.full);
    expect(laid(poor)[1]).toMatch(/^With \w+ more in the Field it would be \w+, out of grey soil\.$/);
  }
});

test('whoever asks why there are fewer of them reads what they were lost to, and which of it a habit had a hand in', () => {
  const feast: HabitDraft = { name: 'Call a feast', when: { p: 'hamlet', key: 'thaw' }, ifs: [], dos: [{ p: 'hamlet', key: 'feast', args: {} }] };
  const away = { ...put('thaw', '@from-field', 'hill'), name: 'Off to the Hill' };
  let life = having(at(town(12, 23), ['field', 5], ['wood', 3], ['hill', 4]), feast, away);
  const s = village(life);
  // Feasts, and the song, so that nobody walks off.
  for (const p of s.people) p.knows = 8 | 32;
  s.people.forEach((p, i) => { if (i < 4) p.till = s.day + 2; });
  s.most = { ...s.most, n: 12, day: s.day };
  const names = (id: number) => life.habits.find((h) => h.id === id);
  // They die one at a time, every other day.
  for (let i = 0; i < 9; i++) life = day(life);
  const said = shrunk(village(life), names);
  expect(said).toMatch(/^Since then four have died, of old age\. /);
  expect(said).toContain('“Call a feast” took 20 sacks');
  expect(said).toContain('“Off to the Hill” took one of them from the Field');
  // One that is not there any more has no name, and where none had a hand in it that is said.
  expect(shrunk(village(life), () => undefined)).toMatch(/A habit had a hand in it that is not there any more\.$/);
  expect(shrunk({ ...village(life), most: { ...village(life).most, since: { ...village(life).most.since, by: {} } } }, names)).toMatch(/No habit took bread or hands away\.$/);
  expect(shrunk(village(life), (id) => ({ name: 'The same', made: names(id)!.made }))).toMatch(/“The same” took 20 sacks and took one of them from the Field\.$/);
  // Once there are as many again it begins anew.
  village(life).most.n = 1;
  expect(village(day(life)).most.since).toEqual(noSince());
});

test('what hunger, soup, cold and the dark took is counted as that, and who was told by a habit is laid at its door', () => {
  let life = having(at(town(9, 19, { grain: 0, fuel: 0 }), ['hill', 9]), { name: 'Let the youngest', when: { p: 'hamlet', key: 'hungry' }, ifs: [], dos: [{ p: 'hamlet', key: 'without', args: { who: '@youngest' } }] });
  for (const p of village(life).people) p.till = village(life).day + 7;
  for (let i = 0; i < 4; i++) life = day(life);
  const { since } = village(life).most;
  expect(since.hungry).toBeGreaterThan(0);
  expect(since.cold).toBeGreaterThan(0);
  expect(Object.values(since.by).reduce((n, x) => n + x.dead, 0)).toBe(since.hungry);
  expect(shrunk(village(life), (id) => life.habits.find((h) => h.id === id))).toMatch(/of hunger.*“Let the youngest” let .* die of going without\.$/);
  // As long as there are as many as ever nothing is counted.
  let soup = hand(at(town(9, 19, { grain: 0 }), ['hill', 9]), 'without', { who: '@all' });
  village(soup).most.n = 12;
  for (let i = 0; i < 3; i++) soup = day(soup);
  expect(village(soup).most.since.soup).toBe(3);
});

test('the goat can be told to go without, and does until it has eaten what it was told with, and then somebody else is asked for', () => {
  const life = day(bare(0));
  const [first, ...others] = village(life).people;
  Object.assign(first!, { trait: 'goat', name: 'The goat', at: 'hill', born: village(life).day - 2, till: village(life).day + 400 });
  // With the song nobody walks off.
  for (const p of others) p.knows = 32;
  const tills = (l: Life) => others.map((x) => village(l).people.find((p) => p.id === x.id)?.till);
  let now = hand(life, 'without', { who: `p${first!.id}` });
  expect(toldOn(life, now).concat(now.lately).some((t) => t.kind === 'without-goat')).toBe(true);
  const was = now;
  for (let i = 0; i < HUNGERED; i++) {
    expect(village(now).without.who).toBe(`p${first!.id}`);
    village(now).grain = 0;
    now = day(now);
  }
  // It costs nobody anything.
  expect(tills(now)).toEqual(tills(was));
  expect(toldOn(was, now).map((t) => t.kind)).toContain('goat-ate');
  // They ask again, and the goat is no answer to that until there has been grain.
  expect(village(now).without).toMatchObject({ who: '', hand: false, ate: true });
  expect(questions(village(now), undefined, 700, 0).map((x) => x.key)).toContain('without');
  expect(whyFull(village(now), village(now).people.find((p) => p.trait === 'goat')!)).toMatch(/cannot be told twice/);
  expect(game.step(now, { do: 'deed', p: 'hamlet', key: 'without', args: { who: `p${first!.id}` } })).toBe(now);
  village(now).grain = 900;
  expect(village(day(now)).without.ate).toBe(false);
});

test('whoever cannot go without or have the cradle has a reason, and whoever has none can', () => {
  const life = day(bare(0));
  const s = village(life);
  Object.assign(s.cradle, { made: true, who: 0 });
  const snowed = structuredClone(life);
  village(snowed).day = YEAR * 9 + 20;
  const kinds: Partial<Person>[] = [{}, { trait: 'goat', name: 'The goat', born: s.day - 1 }, { born: s.day - 1 }, { at: 'edge' }, { name: s.soul }, { hurt: 9999 }];
  for (const l of [life, snowed]) kinds.forEach((x, i) => Object.assign(village(l).people[i]!, x));
  for (const p of s.people) {
    const deed = (l: Life, key: string) => game.step(l, { do: 'deed', p: 'hamlet', key, args: { who: `p${p.id}` } }) !== l;
    expect(deed(life, 'without'), `${p.name} without`).toBe(whyFull(s, p) === undefined);
    expect(deed(snowed, 'cradle'), `${p.name} cradle`).toBe(rocker(village(snowed), p));
    if (!rocker(village(snowed), p)) expect(whyNoCradle(village(snowed), p)).toMatch(/^[A-Z].*\.$/);
  }
});

test('one thing is asked at a time, and whoever has to wait for it does not give up', () => {
  const life = town(9, 6);
  const s = village(life);
  Object.assign(s, { choice: 'choir', until: s.day + 5, asks: { ...s.asks, ever: true }, word: { who: s.people[0]!.id, given: false, till: s.day + 2 } });
  const asks = (l: Life) => questions(village(l), undefined, 700, 0).map((x) => x.key);
  expect(asks(life)).toEqual(['choir-hear', 'choir-hush']);
  let now = life;
  for (let i = 0; i < 4; i++) now = day(now);
  expect(village(now).word.who).toBe(s.people[0]!.id);
  expect(asks(hand(now, 'choir-hush'))).toEqual(['promise']);
});

test('whoever comes back reads that somebody has died whom they had paid for or put somewhere, until it has been there to be read', () => {
  const life = at(town(9), ['field', 4], ['wood', 3], ['hill', 2]);
  const s = village(life);
  const [a, b, c] = s.people as [Person, Person, Person];
  Object.assign(a, { paid: 'Osk', after: 'Osk', till: s.day + 1 });
  Object.assign(b, { kept: true, till: s.day + 1 });
  c.till = s.day + 1;
  let now = game.step(life, { do: 'pass', to: life.now + 80, here: true, at: 'ember' });
  expect(mourned(village(now))).toBe(`${a.name} has died at the Field, to whom you had told all of Osk. ${b.name} has died at the Field, where you had put them.`);
  expect(toldOn(life, now).find((t) => t.kind === 'yours-told')).toMatchObject({ w: 12, d: { who: a.name, of: 'Osk' } });
  // It does not go by behind a question.
  const asked = structuredClone(now);
  Object.assign(village(asked), { choice: 'bees', until: village(asked).day + 20 });
  // Nor behind the one about the bread, which is asked anew each day.
  const hungry = structuredClone(now);
  Object.assign(village(hungry), { grain: 0, day: YEAR * 9 + 19 });
  for (const start of [asked, hungry]) {
    let later = start;
    for (let i = 0; i < 8; i++) {
      later = day(later);
      village(later).grain = start === hungry ? 0 : 800;
    }
    expect(mourned(village(later))).toContain(`${a.name} has died at the Field`);
  }
  for (let i = 0; i < 6; i++) now = day(now);
  expect(mourned(village(now))).toBe('');
});

test('nobody says that there has been no child since on the day on which one is lifted out of the cradle', () => {
  const life = at(town(9, 23, { grain: 0 }), ['field', 4], ['wood', 3], ['hill', 2]);
  const s = village(life);
  Object.assign(s.cradle, { made: true, who: s.people[0]!.id });
  [s.people[0]!.love, s.people[1]!.love] = [s.people[1]!.id, s.people[0]!.id];
  for (const p of s.people.slice(2)) p.till = s.day + 6;
  const kinds = toldOn(life, day(life)).map((t) => t.kind);
  expect(kinds).toContain('cradle-born');
  expect(kinds).not.toContain('ebb');
});

test('no telling begins in the middle of a sentence', () => {
  // Places are called “the Field” wherever they stand.
  const d = new Proxy({} as Record<string, string>, { get: (_, key) => (/^(who|a|b|of|with|guest|love|hate|foe|from|widow|kid|pupil|young|old|last)$/.test(String(key)) ? 'Osk' : 'the Watch') });
  for (const [kind, { say }] of Object.entries(hamlet.tales)) for (const one of say) if (!(one as { fits?: unknown }).fits) expect(one(d).trim(), kind).toMatch(/^[“‘]?[A-Z]/);
});

test('a village from before anybody wrote down what became of them goes on, and says so', () => {
  const old = JSON.parse(readFileSync(new URL('./saves/v16-pastime-2.json', import.meta.url), 'utf8')) as { life: Life };
  const was = village(old.life);
  expect([old.life.pastimes.hamlet!.v, 'since' in was.most, 'losses' in was]).toEqual([16, false, false]);
  let life = saved('v16-pastime-2');
  expect(village(life)).toMatchObject({ day: was.day, most: { ...was.most, low: { n: folk(was), day: was.most.day } }, without: was.without, losses: [], laid: 0 });
  expect(shrunk(village(life), () => undefined)).toMatch(/^Nobody wrote it down at first\./);
  for (let i = 0; i < 30; i++) life = day(life);
  expect(village(life).day).toBe(was.day + 30);
});

test('whoever walked off into the dark was not put there', () => {
  const s = village(town(9));
  s.losses = [{ who: 'Osk', how: 'walked off into the dark from the Field', read: 0 }];
  expect(mourned(s)).toBe('Osk has walked off into the dark from the Field, where you had put them.');
});

test('as many are there as there were, without those who have died and with those who were born and came', () => {
  for (const name of ['v7-pastime-2', 'v11-pastime-2', 'v16-pastime-2']) {
    let life = saved(name);
    village(life).most = { n: folk(village(life)), day: village(life).day, left: 9999, low: { n: folk(village(life)), day: village(life).day }, since: noSince() };
    for (let i = 0; i < 200; i++) {
      life = day(life);
      const { n, since: x } = village(life).most;
      expect(n - x.old - x.hungry - x.dark - x.taken + x.born + x.came, `${name}, day ${village(life).day}`).toBe(folk(village(life)));
    }
  }
});

test('the one who came back does not die behind a question, and can be nodded to before anything else is looked at', () => {
  const life = town(9);
  const s = village(life);
  const soul = Object.assign(s.people[0]!, { name: s.soul, trait: 'looks', at: 'field', wish: 'wood', till: s.day + 3 } satisfies Partial<Person>);
  Object.assign(s, { choice: 'bees', until: s.day + 30, memory: { ...s.memory, lives: 1, nod: 0, granted: 1, due: 0 } });
  let now: Life = life;
  for (let i = 0; i < 8; i++) now = day(now);
  expect(village(now).people.some((p) => p.id === soul.id)).toBe(true);
  Object.assign(village(now), { choice: '', waits: 'goat' });
  expect(questions(village(now), undefined, 700, 0).map((x) => x.key)).toEqual(['nod']);
  expect(questions(village(hand(now, 'nod')), undefined, 700, 0).map((x) => x.key)).toEqual(['see']);
});
