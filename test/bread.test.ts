import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { createGame, fresh } from '../src/core/game.ts';
import { cardsHeld, mind } from '../src/core/habits.ts';
import { withChances } from '../src/core/odds.ts';
import { read } from '../src/core/save.ts';
import type { HabitDraft, Life, Tale } from '../src/core/types.ts';
import { against, byHeart, inTime } from '../src/pastimes/hamlet/flow.ts';
import { hamlet, lasting, settled, wouldPass, STOPS, YEAR, type Hamlet, type Person, type Place } from '../src/pastimes/hamlet/rules.ts';
import { mourned, noSince } from '../src/pastimes/hamlet/since.ts';
import { remedies, shortAt, winterEats } from '../src/pastimes/hamlet/short.ts';
import { bowlsAt, laid, starved, table } from '../src/pastimes/hamlet/table.ts';
import { hamletView } from '../src/pastimes/hamlet/view.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';

/** That there is no grain in pastime 2 can be settled by habits, in more than one way and at a price, and what is said of a winter holds. */

const game = createGame(pastimes, twists, rooms);
const text = (name: string) => readFileSync(new URL(`./saves/${name}.json`, import.meta.url), 'utf8');
const saved = (name: string): Life => read(text(name), game.pastimes).life;
const village = (life: Life) => life.pastimes.hamlet!.s as Hamlet;
const day = (life: Life): Life => game.step(life, { do: 'pass', to: life.now + 20, here: true, at: 'hamlet' });
const toldOn = (was: Life, now: Life): Tale[] => now.lately.filter((t) => t.at > was.now && t.p === 'hamlet');
const habit = (key: string, who: string, to: string): HabitDraft => ({ name: `${key} ${who} ${to}`, when: { p: 'hamlet', key }, ifs: [], dos: [{ p: 'hamlet', key: 'put', args: { who, to } }] });
const soup: HabitDraft = { name: 'thin soup', when: { p: 'hamlet', key: 'scant' }, ifs: [], dos: [{ p: 'hamlet', key: 'thin', args: {} }] };
const here = (life: Life) => life.habits.filter((h) => !h.dos.some((d) => d.p === 'hamlet'));
/** The same life with these to look after the village, beside whatever looks after the rest. */
const tended = (life: Life, ...drafts: readonly HabitDraft[]): Life => ({ ...life, habits: [...here(life), ...drafts.map((x, i) => fresh(x, life.nextHabit + i, life.now))], nextHabit: life.nextHabit + drafts.length });

const HOURS = 8 * 3600;
/** What there was of a few nights that begin like this evening: for how many hundredths there was no grain, how many days without bread, how many were there and dug, and days of winter with thin soup. */
function nights(life: Life, n = 3): { none: number; bare: number; people: number; dig: number; soup: number } {
  let [none, all, people, bare, dig, soup] = [0, 0, 0, 0, 0, 0];
  const spied = createGame(pastimes.map((p) => (p.id !== 'hamlet' ? p : { ...p, beat(state, ctx) {
    const s = state as Hamlet;
    const was = s.day;
    const next = p.beat(state, ctx);
    if (s.day === was) return next;
    const long = ctx.folded || ctx.now - ctx.here > 3600 ? 6 : 1;
    [none, all, people] = [none + (s.grain < s.people.length * 10 ? long : 0), all + long, people + long * s.people.length];
    dig += long * s.people.filter((x) => x.at === 'field').length;
    soup += Number(s.without.who === 'all' && s.day % YEAR >= 18);
    return next;
  } })), twists, rooms);
  for (let i = 0; i < n; i++) {
    const after = spied.step(spied.step(i === 0 ? life : withChances(life, i), { do: 'leave' }), { do: 'pass', to: life.now + HOURS });
    bare += after.story.counts['hamlet.bare'] ?? 0;
  }
  return { none: (100 * none) / all, bare: bare / n, people: people / all, dig: dig / all, soup: soup / n };
}

/** Grown people in the middle of their lives, on this day of the tenth year. */
function town(places: readonly Place[], on: number, over: Partial<Hamlet> = {}): Life {
  const life = structuredClone({ ...saved('v18-pastime-2'), habits: [], taken: [], ennui: 0 });
  const s = village(life);
  const like = s.people.find((p) => p.trait !== 'goat' && p.name !== s.soul)!;
  const today = YEAR * 9 + on;
  Object.assign(s, { day: today, grain: 800, fuel: 900, soil: 1000, open: ['field', 'wood', 'hill', 'school', 'edge'], lost: [], choice: '', waits: '', holder: 0, cough: 9999, holy: '', customs: ['lantern'], short: { grain: false, winter: false, fuel: false, heads: false, soil: false },
    without: { who: '', days: 0, hand: false, till: 0, by: 0, made: 0, ate: false }, word: { who: 0, given: false, till: 9999 }, asks: { who: 0, of: 0, day: 0, ever: false }, most: { n: places.length, day: today, left: 2 * YEAR, low: { n: places.length, day: today }, since: noSince() }, losses: [], laid: 1, undo: null, looked: 9, eyes: [], dead: [],
    hunger: { ...s.hunger, why: '', weighed: true, times: 0, due: '', fed: 0, bare: -99 }, ...over });
  s.bucket = { ...s.bucket, open: 0, whose: '', at: '' };
  s.people = places.map((at, i): Person => ({ ...structuredClone(like), id: 1000 + i, name: `N${i}`, trait: 'counts', wish: 'field', at, born: today - 9 - (i % 5), till: today + 40, since: today - 5, parents: [], love: 0, hate: 0, knows: 32, lesson: 0, hurt: 0, ill: 0, sulks: false, asked: 0, moved: 0, kept: false, held: 0, by: 0 }));
  s.next = 2000;
  return life;
}
const of = (place: Place, n: number): Place[] => Array.from({ length: n }, () => place);

test('a village that has no grain for half of every night has it for nearly all of it with a few habits that anybody can think of, in more than one way', () => {
  const life = saved('v19-pastime-2');
  const was = nights(life);
  expect(was.none).toBeGreaterThan(40);
  const fill = [habit('grown', '@it', '@missed'), habit('last', '@pupil', '@there')];
  // Hands from wherever they can be spared, whenever a bowl stays empty.
  const hands = nights(tended(life, ...fill, ...['chandlery', 'watch', 'hill', 'shrine'].map((x) => habit('bowl', `@from-${x}`, 'field'))));
  // Or somebody in time for the winter, and water in the soup where that is not enough.
  const winter = nights(tended(life, ...fill, habit('scant', '@youngest', 'field'), soup));
  for (const it of [hands, winter]) {
    expect(it.none).toBeLessThan(20);
    expect(it.bare).toBeLessThan(was.bare / 3);
    expect(it.people).toBeGreaterThan(was.people - 1);
  }
  expect(hands.none).toBeLessThan(12);
  // What each of them costs can be seen: whoever digs is missed elsewhere, and every day of thin soup takes one off all of them.
  expect(hands.dig).toBeGreaterThan(was.dig + 1);
  expect(was.soup).toBe(0);
  expect(winter.soup).toBeGreaterThan(0);
});

test('from autumn on the habits hear that the grain will hardly last, and only where that is so', () => {
  const hears = (life: Life) => { let n = 0; let now = life; for (let i = 0; i < 7; i++) { const was = now.now; now = day(now); n += now.heard.filter((x) => x.key === 'hamlet.scant' && x.at > was).length; } return n; };
  expect(hears(town([...of('hill', 9), ...of('field', 1)], 11, { grain: 300 }))).toBeGreaterThan(1);
  expect(hears(town([...of('hill', 2), ...of('field', 4)], 11, { grain: 900 }))).toBe(0);
  // In spring and summer there is a harvest to come.
  expect(hears(town([...of('hill', 9), ...of('field', 1)], 2, { grain: 300 }))).toBe(0);
});

test('thin soup can be said in autumn, makes the grain last, takes days off all of them, and only for as long as it is needed', () => {
  const winter = (life: Life) => { let [now, bare] = [life, 0]; while (village(now).day % YEAR !== 23) { now = day(now); bare += Number(village(now).hunger.bare === village(now).day); } return { s: village(now), bare }; };
  const life = town(of('hill', 8), 15, { grain: 640 });
  const said = day(life);
  const [, all] = remedies(village(said), 'field', 700, 0);
  expect(all).toMatchObject({ key: 'thin' });
  const thin = game.step(said, { do: 'deed', p: 'hamlet', key: 'thin' });
  expect(thin).not.toBe(said);
  // Nobody is eating it yet, and it is not said that they are.
  expect(thin.lately.at(-1)).toMatchObject({ kind: 'thin', at: thin.now });
  // The Field says that it is the soup that makes it enough, and until when it is so.
  expect(winterEats(village(thin))).toContain('or half of that as thin soup');
  const snow = village(town(of('hill', 8), 19, { grain: 60, without: { ...village(thin).without } }));
  expect(shortAt(snow, 'field', 700, 0)!.join(' ')).toMatch(/thin soup.*until the snow goes/);
  const [a, b] = [winter(said), winter(thin)];
  expect(a.bare).toBeGreaterThan(1);
  expect(b.bare).toBe(0);
  const left = (s: Hamlet) => s.people.filter((p) => p.id < 2000).map((p) => p.till);
  for (const [i, till] of left(b.s).entries()) expect(till).toBeLessThan(left(village(said))[i]!);
  // Where it lasts without that nobody goes without anything.
  const rich = town(of('hill', 8), 17, { grain: 1100, without: { ...village(life).without, who: 'all' } });
  expect(left(winter(rich).s)).toEqual(left(village(rich)));
});

test('what is said of the winter holds, unless something happens, and then it is said what', () => {
  const life = town([...of('hill', 6), ...of('field', 2)], 13, { grain: 610, found: { feasts: 1 }, customs: ['lantern', 'wake'] });
  village(life).people.forEach((p) => { p.knows = 8; });
  const now = day(life);
  expect(lasting(village(now), 'grain')!.short).toBe(0);
  const feast = game.step(now, { do: 'deed', p: 'hamlet', key: 'feast' });
  expect(feast).not.toBe(now);
  const after = day(feast);
  expect(lasting(village(after), 'grain')!.short).toBeGreaterThan(0);
  const [tale] = toldOn(now, after).filter((t) => t.kind === 'broke');
  expect(tale!.w).toBeGreaterThanOrEqual(12);
  expect(String(tale!.d.why)).toContain('feast');
  expect(winterEats(village(after))).toContain('It would have lasted, but there has been a feast.');
  // Whoever finds something in the Wood is missed as well.
  const wood = day(town([...of('wood', 6), ...of('field', 1), ...of('hill', 1)], 17, { grain: 490 }));
  expect(village(wood).vow.holds).toBe(true);
  village(wood).people.forEach((p) => { if (p.at === 'wood') p.at = 'hill'; });
  expect(village(day(wood)).vow.why).toMatch(/is not at the Wood any more$/);
  // Without that it is as it was said, whoever is in love, and whoever dies.
  let calm = now;
  const [a, b] = village(calm).people;
  [a!.love, b!.love] = [b!.id, a!.id];
  village(calm).people[2]!.till = village(calm).day + 3;
  while (village(calm).day % YEAR !== 23) {
    calm = day(calm);
    expect(village(calm).hunger.bare).toBeLessThan(village(now).day);
  }
});

test('whoever has settled it is told so, and has people then who would rather do something else', () => {
  let life = town([...of('field', 6), ...of('hill', 2)], 2, { grain: 1000 });
  for (const p of village(life).people) Object.assign(p, { trait: 'why', wish: 'school' });
  Object.assign(village(life).hunger, { fed: YEAR, bare: 0 });
  village(life).hunger.times = 1;
  const kinds: string[] = [];
  const asked = new Set<string>();
  for (let i = 0; i < 9; i++) {
    const next = day(life);
    for (const t of toldOn(life, next)) { kinds.push(t.kind); if (t.kind === 'wish') asked.add(String(t.d.from)); }
    life = next;
  }
  expect(settled(village(life))).toBe(true);
  expect(kinds.filter((x) => x === 'fed')).toHaveLength(1);
  expect(kinds).toContain('choosy');
  // It is those who dig that have had enough of it.
  expect([...asked]).toEqual(['the Field']);
  // A morning says it as well.
  const [was, now] = [village(town(of('field', 6), 2)), village(town(of('field', 6), 2))];
  Object.assign(was.hunger, { bare: was.day - 3 });
  Object.assign(now, { day: was.day + 3 * YEAR, hunger: { ...now.hunger, bare: was.day - 3, fed: 2 * YEAR } });
  expect(hamlet.fares!.mended!(was, now).join(' ')).toContain('There has been bread on every day');
  now.hunger.bare = was.day + 4;
  expect(hamlet.fares!.mended!(was, now).join(' ')).not.toContain('There has been bread');
});

test('the Field says which habits stand against each other there, and leads to the occasion that comes in time', () => {
  const life = tended(town([...of('field', 4), ...of('hill', 4)], 3, { grain: 40 }), habit('grown', '@it', 'field'), habit('thaw', '@from-field', 'hill'));
  const [puts, takes] = life.habits as [Life['habits'][number], Life['habits'][number]];
  const s = village(life);
  expect(against(s, life.habits)).toBe('');
  s.flow = { now: { [takes.id]: { made: takes.made, put: 0, took: 3 }, [puts.id]: { made: puts.made, put: 2, took: 0 } }, last: { [takes.id]: { made: takes.made, put: 0, took: 1 } } };
  expect(against(s, life.habits)).toBe(`“${takes.name}” has taken four of them out of the Field lately, and “${puts.name}” has put two there.`);
  // What it did before it was written anew is no matter of what it says now.
  expect(against(s, [puts, { ...takes, made: takes.made + 1 }])).toBe('');
  const met = { ...life, firsts: { ...life.firsts, 'signal:hamlet.scant': 1 } };
  expect(inTime(met)).toMatchObject({ when: { key: 'scant' } });
  expect(inTime(tended(met, soup))).toBeUndefined();
  s.grain = 900;
  expect(inTime(met)).toBeUndefined();
});

test('a number that is the same wherever somebody goes is not there', () => {
  const s = village(town([...of('field', 2), ...of('hill', 6)], 3));
  const [digs, idle] = [s.people[0]!, s.people[7]!];
  const says = bowlsAt(s, idle, ['field', 'hill', 'school']);
  expect(says.field).not.toBe(says.hill);
  expect(says.hill).toBeDefined();
  expect(says).not.toHaveProperty('school');
  expect(bowlsAt(s, idle, ['hill', 'school'])).toEqual({});
  // Next year is named where it is another number.
  expect(Object.values(bowlsAt(s, digs, ['field', 'hill', 'school'])).filter((x) => /^(\d+), then \1$/.test(x!))).toEqual([]);
  expect(Object.keys(bowlsAt(s, undefined, ['field', 'hill']))).toEqual(['field']);
});

test('nobody is said to be missing who is there and only has to come up with it', () => {
  const life = town(of('hill', 4), 3, { way: 2 });
  const s = village(life);
  expect(wouldPass(s, STOPS[1]!)).toBeUndefined();
  s.people[1]!.trait = 'afraid';
  expect(wouldPass(s, STOPS[1]!)).toBe(s.people[1]);
});

test('the dead are told apart from whoever has their name, and nobody is given a name while it is still spoken of', () => {
  const s = village(town(of('hill', 3), 3));
  s.losses = [{ who: 'N1', trait: 'sings', how: 'died at the Hill', read: 0 }, { who: 'Osk', trait: 'why', how: 'died at the Hill', read: 0 }];
  expect(mourned(s)).toBe('The N1 who sang and Osk are gone from where you had put them.');
  const life = saved('v19-pastime-2');
  let now = life;
  for (let i = 0; i < 60; i++) {
    const was = village(now).people.map((p) => p.id);
    now = day(now);
    const { people, dead, day: today, soul } = village(now);
    for (const p of people) if (!was.includes(p.id) && p.name !== soul && p.trait !== 'goat') expect(dead.some((d) => d.name === p.name && today - (d.day ?? -99) < 5), p.name).toBe(false);
  }
});

test('a village from before the winter could be seen to goes on as it was', () => {
  const old = JSON.parse(text('v19-pastime-2')) as { life: Life };
  const [was, life] = [village(old.life), saved('v19-pastime-2')];
  const s = village(life);
  expect(life.pastimes.hamlet!.v).toBe(hamlet.v);
  // One of them had waited for four hundred days, which were counted as lived: see `lived.test.ts`.
  const apart = ({ people }: Hamlet) => people.map(({ due: _, ...p }) => p);
  expect(apart(s)).toEqual(apart(was));
  expect([s.grain, s.day, s.hunger.why]).toEqual([was.grain, was.day, was.hunger.why]);
  expect(s.hunger.bare).toBe(s.day);
  expect(hamletView.describe(life)).toBeTruthy();
  expect(village(day(life)).day).toBe(was.day + 1);
});

test('only those slacken whom the words have sent that they know by heart, and the Field says which habit has them and what it costs', () => {
  /** Two from the Hill are sent to the Field in spring, in a village that has heard for thirty years that somebody is to go there from the Hill. */
  const sent = (draft: HabitDraft, years = 30) => {
    const life = tended(town([...of('field', 2), ...of('hill', 6)], 23, { rule: '@from-hill|field', years }), draft, { ...draft, name: 'again' });
    // Nobody has noted in an old save in what words anybody was sent.
    for (const p of village(life).people) expect(p.fresh).toBeUndefined();
    const spring = day(life);
    expect(village(spring).people.filter((p) => p.at === 'field')).toHaveLength(4);
    return spring;
  };
  const [worn, other, young] = [sent(habit('thaw', '@from-hill', 'field')), sent(habit('thaw', '@from-hill', '@missed')), sent(habit('thaw', '@from-hill', 'field'), 2)];
  const full = (life: Life) => table(village(life)).full;
  expect(full(worn)).toBeLessThan(full(other));
  expect(full(other)).toBeLessThan(full(young));
  expect(byHeart(village(worn), worn.habits)).toMatchObject({ h: { id: worn.habits.at(-2)!.id }, say: expect.stringMatching(/^All four who dig do only half of what they could, and so does everybody else whom it sends\. With all of it \w+ bowls more would be filled\.$/) });
  expect(laid(village(worn)).join(' ')).toContain('All of them know what you are going to say');
  // Nobody is to blame for it whose words they are not, and nobody has heard anything for long enough in a village that is young.
  expect(byHeart(village(other), other.habits)).toBeUndefined();
  expect(byHeart(village(young), young.habits)).toBeUndefined();
  // Whoever a hand puts there does all of it, and what the page says of that beforehand is so.
  const s = village(worn);
  const p = s.people.find((x) => x.at === 'hill')!;
  const now = game.step(worn, { do: 'deed', p: 'hamlet', key: 'put', args: { who: `p${p.id}`, to: 'field' } });
  expect(bowlsAt(s, p, ['field', 'hill']).field).toBe(bowlsAt(village(now), undefined, ['field', 'hill']).field);
  // Taken back at once it was nothing, also for somebody who had been sent in other words.
  const mine = village(other).people.find((x) => x.fresh)!;
  const away = game.step(other, { do: 'deed', p: 'hamlet', key: 'put', args: { who: `p${mine.id}`, to: 'hill' } });
  const back = game.step(away, { do: 'deed', p: 'hamlet', key: 'undo', args: { who: `p${mine.id}` } });
  expect(village(back).people.find((x) => x.id === mine.id)).toMatchObject({ at: 'field', fresh: true });
  expect(full(back)).toBe(full(other));
});

test('what the Field offers to write can be written: with less room it calls fewer, and with none it is the habit that takes most of them away', () => {
  const life = tended(town([...of('field', 1), ...of('hill', 5), ...of('school', 3)], 14, { grain: 100 }), habit('thaw', '@from-field', 'hill'), habit('grown', '@it', 'school'));
  const [less, most] = life.habits.slice(-2) as [Life['habits'][number], Life['habits'][number]];
  village(life).flow = { now: { [less.id]: { made: less.made, put: 0, took: 2 }, [most.id]: { made: most.made, put: 0, took: 5 } }, last: {} };
  /** The same with room for so many cards more. */
  const having = (free: number): Life => ({ ...life, ennui: 100, wonder: (cardsHeld(life) + free - 6) * 4, firsts: { ...life.firsts, 'signal:hamlet.bowl': 1, 'signal:hamlet.scant': 1 } });
  for (const [free, id, calls] of [[9, undefined, 3], [3, undefined, 2], [1, most.id, 2], [0, most.id, 1]] as const) {
    const from = having(free);
    expect(mind(from) - cardsHeld(from)).toBe(free);
    const draft = inTime(from)!;
    expect([draft.id, draft.when.key, draft.dos.length], `room for ${free}`).toEqual([id, 'bowl', calls]);
    const now = game.step(from, { do: 'write', habit: draft });
    expect(now.habits.filter((h) => h.when.p === 'hamlet' && h.when.key === 'bowl'), `room for ${free}`).toHaveLength(1);
    // With that they have it, and nothing else is offered in its place.
    expect(inTime(now)?.when.key).not.toBe('bowl');
  }
});

test('after the hands comes the soup, but for a crowd, which is missed in the Field also where the soil tires under it', () => {
  const calls: HabitDraft = { name: 'hands', when: { p: 'hamlet', key: 'bowl' }, ifs: [], dos: [{ p: 'hamlet', key: 'put', args: { who: '@from-hill', to: 'field' } }] };
  const having = (dig: number, idle: number): Life => { const life = tended(town([...of('field', dig), ...of('hill', idle)], 14, { grain: 50, soil: 700 }), calls); return { ...life, wonder: 1000, firsts: { ...life.firsts, 'signal:hamlet.bowl': 1, 'signal:hamlet.scant': 1 } }; };
  const [few, many] = [having(4, 7), having(7, 11)];
  expect(inTime(few)?.dos.map((x) => x.key)).toEqual(['thin']);
  expect(inTime(many)).toBeUndefined();
  expect(starved(village(many))).toBe(true);
  // For as few as can live on black soil it is better to let it rest.
  expect(starved(village(having(6, 5)))).toBe(false);
});
