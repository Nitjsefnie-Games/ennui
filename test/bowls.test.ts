import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { createGame, fresh } from '../src/core/game.ts';
import { withChances } from '../src/core/odds.ts';
import { read } from '../src/core/save.ts';
import type { HabitDraft, IfCard, Life, Tale } from '../src/core/types.ts';
import { asleep, BARN, CRAFT_SAY, crafts, fewer, folk, hamlet, isAble, patient, PATIENT, POST, season, YEAR, type Hamlet, type Person, type Place } from '../src/pastimes/hamlet/rules.ts';
import { questions } from '../src/pastimes/hamlet/questions.ts';
import { remedies } from '../src/pastimes/hamlet/short.ts';
import { empty, heads, laid, table, without } from '../src/pastimes/hamlet/table.ts';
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
  Object.assign(s, { day: YEAR * 9 + on, grain: 800, fuel: 800, soil: 1000, open: ALL, lost: [], choice: '', waits: '', cough: 9999, holy: '', customs: ['lantern'], short: { grain: false, fuel: false, heads: false, soil: false }, without: { who: '', days: 0, hand: false, till: 0 },
    word: { who: 0, given: false, till: 9999 }, asks: { who: 0, of: 0, day: 0, ever: false }, most: { n, day: YEAR * 9 + on, left: 2 * YEAR }, ...over });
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
    for (let i = 0; i < 6; i++) {
      let now = structuredClone(withChances(life, i));
      for (let k = 0; k < 5 * YEAR; k++) {
        now = day(now);
        [sum, n] = [sum + folk(village(now)), n + 1];
      }
    }
    return sum / n;
  };
  const [as, word, more] = [start, { ...start, habits: missed }, having({ ...start, habits: missed }, ...(['hill', 'watch', 'chandlery', 'school'] as const).map((x) => put('bowl', `@from-${x}`, 'field')))].map(people) as [number, number, number];
  expect(word).toBeGreaterThan(as + 0.7);
  expect(more).toBeGreaterThan(as + 1.5);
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
  s.most = { n: 16, day: s.day - 10, left: 30 };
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
  // Whoever is on another page has not been asked.
  const elsewhere = game.step(start, { do: 'pass', to: start.now + 20, here: true, at: 'ember' });
  expect(patient(village(elsewhere))).toBe(0);
  expect(paid(elsewhere)).toBe(1);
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
  expect(village(life).without).toEqual({ who: 'all', days: 0, hand: true, till: 0 });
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
    let [life, n] = [told(why, at(town(9, 1), ['field', 2], ['wood', 7])), 0];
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
