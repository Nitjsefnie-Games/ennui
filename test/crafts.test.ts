import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { createGame, fresh } from '../src/core/game.ts';
import { read } from '../src/core/save.ts';
import type { Life } from '../src/core/types.ts';
import { whyLost } from '../src/pastimes/hamlet/craft.ts';
import { bareAfter, hamlet, lasting, MOST, whyNot, YEAR, type Hamlet, type Person, type Place } from '../src/pastimes/hamlet/rules.ts';
import { lasts } from '../src/pastimes/hamlet/signs.ts';
import { heads } from '../src/pastimes/hamlet/table.ts';
import { wantsHands } from '../src/pastimes/hamlet/wanes.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';
import { Worked } from '../src/ui/worked.ts';

/** What pastime 2 promises comes, and what would have kept something from being forgotten can be found out. */

const game = createGame(pastimes, twists, rooms);
const text = readFileSync(new URL('./saves/v22-pastime-2.json', import.meta.url), 'utf8');
const saved = (): Life => read(text, game.pastimes).life;
const village = (life: Life) => life.pastimes.hamlet!.s as Hamlet;
const day = (life: Life): Life => game.step(life, { do: 'pass', to: life.now + 20, here: true, at: 'hamlet' });
const [CANDLES, FEASTS, GRAVES, SONG, LETTERS] = [1, 8, 16, 32, 64];
const of = (place: Place, n: number): Place[] => Array.from({ length: n }, () => place);

/** Grown people in the middle of their lives, who know a song for bad nights and nothing else, and go home with nobody, on this day of the tenth year. */
function town(places: readonly Place[], on: number, over: Partial<Hamlet> = {}): Life {
  const life = structuredClone({ ...saved(), habits: [], taken: [], ennui: 0 });
  const s = village(life);
  const like = s.people.find((p) => p.trait !== 'goat' && p.name !== s.soul)!;
  const today = YEAR * 9 + on;
  Object.assign(s, { day: today, grain: 800, fuel: 900, soil: 1000, open: ['field', 'wood', 'chandlery', 'hill', 'school', 'edge'], lost: [], gone: {}, near: {}, dead: [], losses: [], choice: '', waits: '', holder: 0, thing: false, cough: 9999, holy: '', customs: ['lantern'], years: 0, grace: 0, told: {}, laid: 1, undo: null, eyes: [], loans: [],
    without: { who: '', days: 0, hand: false, till: 0, by: 0, made: 0, ate: false }, word: { who: 0, given: false, till: 9999 }, hunger: { ...s.hunger, why: '', due: '', times: 0, sown: { from: 0, till: 0, of: 10 } }, bench: { made: 1, at: '' }, ...over });
  // Nobody falls out with anybody, so nobody is hit.
  s.bucket = { ...s.bucket, at: '', whose: 'nobody' };
  s.people = places.map((at, i): Person => ({ ...structuredClone(like), id: 1000 + i, name: `N${i}`, trait: 'counts', wish: at, at, born: today - 9 - (i % 5), till: today + 40, since: today - 5, parents: [], love: 0, hate: 0, knows: SONG, lesson: 0, hurt: 0, ill: 0, had: today, sulks: false, asked: 0, moved: 0, kept: true, held: 0, by: 0 }));
  s.next = 2000;
  return life;
}

test('while the winter is said to last there is no day on which there is no grain, and a winter that is short has one', () => {
  let [lasted, short] = [0, 0];
  for (const diggers of [0, 1, 3]) for (let grain = 300; grain <= 1100; grain += 40) {
    let life = town([...of('field', diggers), ...of('hill', 8 - diggers)], 13, { grain });
    const [{ short: lacks }, after] = [lasting(village(life), 'grain')!, bareAfter(village(life))];
    const none: number[] = [];
    while (village(life).day % YEAR !== 2) {
      life = day(life);
      // Whoever comes along is something that has happened.
      village(life).people = village(life).people.filter((p) => p.id < 2000);
      if (village(life).grain < village(life).people.length * 10) none.push(village(life).day % YEAR);
    }
    expect(none.some((x) => x > 13), `${diggers} dig, ${grain / 10} sacks`).toBe(lacks > 0);
    if (lacks === 0) expect(none.length > 0, `${diggers} dig, ${grain / 10} sacks, spring`).toBe(after);
    if (lacks > 0) short += 1;
    else lasted += 1;
  }
  expect(Math.min(lasted, short)).toBeGreaterThan(5);
});

test('once things have been lost before it is said how far somebody had got with it, what came between and what is enough', () => {
  const moves = (hand: boolean, whom: string) => {
    const life = town([...of('chandlery', 2), ...of('field', 5)], 3, { gone: { feasts: 1 } });
    const [master] = village(life).people as [Person];
    master.knows |= CANDLES;
    const habit = fresh({ name: 'Clear the place', when: { p: 'hamlet', key: 'tired' }, ifs: [], dos: [{ p: 'hamlet', key: 'put', args: { who: whom, to: 'field' } }] }, 900, 0);
    let now: Life = { ...life, habits: [habit] };
    for (let i = 0; i < 4; i++) now = day(now);
    expect(village(now).people[1]!.lesson).toBe(8);
    const ctx = Object.create(game.look(now, 'hamlet'), { habit: { value: hand ? 0 : 900 }, tell: { value: () => {} }, signal: { value: () => {} } });
    hamlet.deeds.put!.act(village(now), { who: whom, to: 'field' }, ctx);
    village(now).people.find((p) => p.id === master.id)!.till = village(now).day + 1;
    village(now).eyes = [];
    now = day(now);
    expect(village(now).lost).toContain('candles');
    return { says: whyLost(village(now), 'candles', now.habits), now };
  };
  const { says, now } = moves(false, 'p1001');
  expect(says).toMatch(/^It went with N0\. N1 had stood beside N0 for four days, and two more would have been enough\. Then “Clear the place” took N1 to the Field\. It takes six days beside somebody who knows it at the Chandlery, twelve elsewhere\./);
  // A habit that says something else by now is not named for it.
  expect(whyLost(village(now), 'candles', now.habits.map((h) => ({ ...h, made: h.made + 1 })))).toContain('Then a habit took N1');
  expect(moves(true, 'p1001').says).toContain('Then you put N1 at the Field.');
  expect(moves(false, 'p1000').says).toContain('Then “Clear the place” took N0 to the Field.');
  // The first time nobody has gone over it yet.
  expect(whyLost({ ...village(now), gone: { candles: 1 } }, 'candles', now.habits)).toBe('');
});

test('whoever knew several things and had nobody to learn them is said to have, and six days beside somebody are enough', () => {
  const life = town([...of('chandlery', 1), ...of('field', 5)], 3, { gone: { feasts: 1 } });
  Object.assign(village(life).people[0]!, { knows: CANDLES | FEASTS | SONG, till: village(life).day + 1 });
  expect(whyLost(village(day(life)), 'candles', [])).toContain('Nobody was learning it from N0 in the end. N0 knew three things, and one learns them one after the other.');
  let now = town([...of('chandlery', 2), ...of('field', 5)], 3);
  village(now).people[0]!.knows |= CANDLES;
  for (let i = 0; i < 6; i++) { expect(village(now).people[1]!.knows).toBe(SONG); now = day(now); }
  expect(village(now).people[1]!.knows).toBe(CANDLES | SONG);
});

test('whoever was learning it or knew it as well and died first is told of, and the School is quicker only while somebody there can read', () => {
  const ends = (who: number, knows: number, at: Place = 'chandlery') => {
    const life = town([...of(at, 2), ...of('field', 5)], 3, { gone: { feasts: 1 } });
    const all = village(life).people;
    all[0]!.knows |= CANDLES;
    all[1]!.knows |= knows;
    let now = life;
    for (let i = 0; i < 3; i++) now = day(now);
    for (const i of [who, 0]) { village(now).people.find((p) => p.id === 1000 + i)!.till = village(now).day + 1; now = day(now); }
    return whyLost(village(now), 'candles', []);
  };
  expect(ends(1, 0)).toMatch(/N1 had stood beside N0 for three days, and three more would have been enough\. Then N1 died\./);
  expect(ends(1, CANDLES)).toContain('N1 had known it as well, and died first.');
  expect(ends(1, 0)).not.toContain('at the School');
  expect(ends(1, LETTERS)).not.toContain('at the School');
  expect(ends(2, LETTERS)).toMatch(/N1 had stood beside N0 .* three at the School, twelve elsewhere/);
});

test('for how many days somebody has to be stood beside is said where that would be learnt first', () => {
  const s = village(town([...of('chandlery', 1), ...of('hill', 1), ...of('field', 5)], 3));
  const [maker, other] = s.people as [Person, Person];
  Object.assign(maker, { knows: CANDLES, till: s.day + 9 });
  expect(lasts(s, maker)).toMatch(/whoever stood beside them for six days would\.$/);
  Object.assign(maker, { knows: SONG });
  // On the Hill who lies where is told first, and only then how candles are made.
  Object.assign(other, { knows: CANDLES | GRAVES, till: s.day + 9 });
  s.people[2]!.knows |= GRAVES;
  expect(lasts(s, other)).toMatch(/whoever stood beside them for long enough would\.$/);
});

test('whoever has only just set out is not said to be beyond recall, and where there is no room for more of them it is said', () => {
  const life = town([...of('hill', 6), ...of('field', 4)], 3);
  const sent = game.step(life, { do: 'deed', p: 'hamlet', key: 'put', args: { who: 'p1000', to: 'edge' } });
  const p = (x: Life) => village(x).people.find((y) => y.id === 1000)!;
  expect(whyNot(village(sent), p(sent), 'field')).toMatch(/can be put back/);
  const later = day(day(sent));
  expect(whyNot(village(later), p(later), 'field')).toMatch(/nobody can be called back/);
  expect(heads(village(town(of('field', MOST), 3)))).toMatch(/no room for another/);
  expect(heads(village(town(of('field', MOST - 1), 3)))).not.toMatch(/room/);
});

test('where a soil goes and more hands are wanted all the same the one is not said without the other', () => {
  const life = town([...of('field', 5), ...of('hill', 10)], 3, { soil: 801, short: { grain: false, winter: false, fuel: false, heads: false, soil: false } });
  expect(wantsHands(village(life))).toBe(true);
  const told = day(life).lately.find((t) => t.kind === 'thins');
  expect(told?.d.more).toBe(1);
  expect(hamlet.tales.thins!.say[told!.way!]!(told!.d)).toMatch(/more of them all the same|is wanted there/);
});

test('a habit that puts somebody else where a hand had put somebody has undone nothing', () => {
  const put = (who: string, id: string) => [{ what: 'field', say: `put ${who} there` }, { what: id, say: 'put them at the Field' }];
  const against = (all: { what: string; say: string }[]) => {
    const worked = new Worked();
    worked.hand('hamlet', put('Nell', 'p1'), 10);
    worked.habit('hamlet', all, 20);
    return worked.against({ hands: { since: 0, all: all.map((x) => ({ ...x, p: 'hamlet', by: 7, at: 20 })) } });
  };
  expect(against(put('Reed', 'p2')).size).toBe(0);
  expect(against([{ what: 'wood', say: 'put Nell there' }, { what: 'field', say: 'took Nell from the Field to the Wood' }, { what: 'p1', say: 'put them at the Wood' }]).get(7)).toMatchObject({ say: 'put Nell there' });
});

test('a village from before that goes on as it was', () => {
  const old = JSON.parse(text) as { life: Life };
  const [was, life] = [village(old.life), saved()];
  expect([old.life.pastimes.hamlet!.v, life.pastimes.hamlet!.v]).toEqual([22, hamlet.v]);
  expect(village(life)).toMatchObject({ ...was, near: {} });
  let now = life;
  for (let i = 0; i < 30; i++) now = day(now);
  expect(village(now).day).toBe(was.day + 30);
});

test('to put somebody elsewhere breaks off what nobody else could teach, and nothing else', () => {
  const life = town(['school', 'school', 'field', 'field', 'wood', 'school'], 8);
  const [last, pupil, one, other, far] = village(life).people as [Person, Person, Person, Person, Person];
  last.knows |= GRAVES;
  // Two know this one, so either can go.
  for (const p of [one, other]) p.knows |= FEASTS;
  const broken = (p: Person, to: Place) => hamlet.deeds.put!.touches!(village(life), { who: `p${p.id}`, to }, game.look(life, 'hamlet')).flatMap((x) => x.breaks ?? []);
  // Nobody has begun with it, and it is the School that they are taken from.
  expect(broken(last, 'field').map((x) => x.say)).toEqual(['take N0 from the School, who is the last to know who is buried where']);
  expect([one, other, far, pupil].flatMap((p) => broken(p, 'hill'))).toEqual([]);
  pupil.lesson = 3;
  expect(broken(last, 'field')[0]!.say).toMatch(/and is teaching it to N1$/);
  // Elsewhere it is only so with somebody beside them, and at the School whoever is to learn it can come after.
  [last.at, pupil.at] = ['hill', 'hill'];
  expect(broken(last, 'field')).toHaveLength(1);
  expect(broken(last, 'school')).toEqual([]);
  pupil.lesson = 0;
  expect(broken(last, 'field')).toEqual([]);
});
