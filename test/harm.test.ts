import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { remember, takers } from '../src/core/harm.ts';
import { createGame, fresh } from '../src/core/game.ts';
import { read } from '../src/core/save.ts';
import type { Habit, HabitDraft, Life, Taken } from '../src/core/types.ts';
import { hamlet, type Hamlet } from '../src/pastimes/hamlet/rules.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';
import { Harms, harmsIn, sayBrought } from '../src/ui/harm.ts';

const game = createGame([hamlet as unknown as (typeof pastimes)[number]]);
const village = (life: Life) => life.pastimes.hamlet!.s as Hamlet;
type Person = Hamlet['people'][number];
/** The first thing lacking of which any habit has taken something. */
const harmIn = (life: Life) => harmsIn(game, life, 'hamlet')[0];
const day = (life: Life) => game.step(life, { do: 'pass', to: life.now + 20, here: true, at: 'hamlet' });
const put = (key: string, who: string, to: string): HabitDraft => ({ name: key, when: { p: 'hamlet', key }, ifs: [], dos: [{ p: 'hamlet', key: 'put', args: { who, to } }] });
const inField = (life: Life) => village(life).people.filter((p) => p.at === 'field').length;

/** A village a week before the snow, with three in the Field, one of whom has a week left. They know when it comes and how long everybody has, and something is forgotten. */
function autumn(): Life {
  let life = game.begin(4);
  for (let i = 0; i < 40; i++) life = day(life);
  const s = village(life);
  const [a, b, c, d] = s.people.filter((p) => p.trait !== 'goat') as (Person | undefined)[] as [Person, Person, Person, Person];
  s.people = [a, b, c, d];
  Object.assign(s, { day: 60, open: ['field', 'wood', 'hill', 'school'], customs: ['reckoning'], found: { calendar: 1, graves: 1 }, lost: ['feasts'], choice: '', cough: 999, grain: 110, soil: 480, tired: true, fuel: 600, soul: 'Nobody', dead: [], story: 11, waits: '' });
  for (const p of s.people) Object.assign(p, { born: 50, till: 90, trait: 'counts', wish: 'field', at: 'field', since: 50, knows: 0, love: 0, hate: 999, ill: 0, hurt: 0, sulks: false, kept: false, moved: 0, had: 60, asked: 0 });
  // Whoever has stood there longest is taken first.
  Object.assign(a, { till: 69, since: 55 });
  Object.assign(d, { at: 'wood', knows: 4 | 16 });
  // Those forty days had their own hunger.
  const { 'rule:hamlet.hunger': _, ...firsts } = life.firsts;
  return { ...life, firsts, habits: [], taken: [] };
}
const GOOD = [put('ending', '@it', 'school'), put('lost', '@from-field', 'hill'), put('frost', '@from-field', 'wood')];
const OTHER = put('grown', '@it', 'wood');
const having = (life: Life, drafts: readonly HabitDraft[]): Life => ({ ...life, habits: drafts.map((x, i): Habit => fresh(x, i + 1, life.now)) });

test('three habits that are each good empty the Field together, and are named for it, and a fourth is not', () => {
  // Each of them alone leaves somebody there, and nothing is said.
  for (const one of GOOD) {
    let life = having(autumn(), [one, OTHER]);
    for (let i = 0; i < 6; i++) {
      life = day(life);
      expect(inField(life)).toBeGreaterThan(0);
      expect(harmIn(life)).toBeUndefined();
    }
    expect(life.habits[0]!.done).toBeGreaterThan(0);
  }
  let life = having(autumn(), [...GOOD, OTHER]);
  let harm;
  for (let i = 0; i < 6 && !harm; i++) {
    life = day(life);
    harm = harmIn(life);
    if (!harm) expect(inField(life)).toBeGreaterThan(0);
  }
  expect(inField(life)).toBe(0);
  expect(harm!.key).toBe('hands');
  expect(harm!.all.map((x) => x.h.name).sort()).toEqual(['ending', 'frost', 'lost']);
  expect(life.habits[3]!.done).toBeGreaterThan(0);
});

test('what is said goes when it is no longer so or once a habit has been seen to, and comes back only when it was well for a while', () => {
  let life = having(autumn(), [...GOOD, OTHER]);
  while (inField(life) > 0) life = day(life);
  const harms = new Harms(({ all }, tell) => tell(all));
  const said = (x: Life) => { const now = harms.now(game, x, 'hamlet'); return now && `${now.harm.key}${now.aloud ? '' : ', quietly'}`; };
  expect(said(life)).toBe('hands');
  // One that has been rewritten, or rests, is not what it was then.
  const [one] = life.habits;
  expect(harmIn({ ...life, habits: life.habits.map((h) => (h === one ? { ...h, made: life.now + 1 } : h)) })!.all).toHaveLength(2);
  expect(harmIn({ ...life, habits: life.habits.map((h) => (h.name !== 'grown' ? { ...h, on: false } : h)) })).toBeUndefined();

  const field = (x: Life, to: 'field' | 'wood', later: number): Life => {
    const next = structuredClone({ ...x, now: x.now + later });
    const p = village(next).people.find((y) => y.trait !== 'goat' && !life.taken.some((t) => t.less === `p${y.id}`))!;
    p.at = to;
    return next;
  };
  const well = field(life, 'field', 20);
  expect(said(well)).toBeUndefined();
  // It was well for a moment only, and so it is no news, however long it goes on. Whoever asks hears it all the same.
  for (const later of [20, 100, 180, 260]) expect(said(field(well, 'wood', later))).toBe('hands, quietly');
  // When it gets worse that is said at once.
  const none = field(well, 'wood', 280);
  village(none).grain = 0;
  expect(said(none)).toBe('grain');
  expect(said(field(well, 'field', 300))).toBeUndefined();
  expect(said(field(well, 'wood', 500))).toBe('hands');
  // In the next life, whose time begins anew, nobody has heard of it.
  expect(said(field(well, 'field', 520))).toBeUndefined();
  expect(said({ ...field(well, 'wood', 0), now: 40 })).toBe('hands');
});

test('three are named by the name that they have everywhere, as many as there is room for, and the others are counted', () => {
  let life = having(autumn(), [...GOOD, OTHER]);
  const by = (n: number) => sayBrought(game, life, { p: 'hamlet', key: 'hands', what: 'field', say: '', all: [0, 1, 2, 3].slice(0, n).map((i) => ({ h: life.habits[i]!, n: 1, last: {} as Taken })) });
  expect(by(3)).toEqual({ how: 'Three of your habits had a hand in it:', named: [{ id: 1, say: '“ending”' }, { id: 2, say: '“lost”' }, { id: 3, say: '“frost”' }], more: 0 });
  expect(by(4)).toMatchObject({ how: 'Four of your habits had a hand in it:', more: 1 });
  life = having(autumn(), [...GOOD, OTHER, put('lost', '@from-wood', 'school')]);
  expect(by(3).named.map((x) => x.say)).toEqual(['“ending”', '“lost, but put someone from the Field at the Hill”', '“frost”']);
  const long = (n: number) => 'x'.repeat(n);
  life = having(autumn(), [{ ...GOOD[0]!, name: long(120) }, { ...GOOD[1]!, name: 'lost' }, GOOD[2]!, OTHER]);
  expect([by(3).named.length, by(3).more]).toEqual([1, 2]);
});

test('whoever took somebody last is remembered, however often others are moved after that', () => {
  const taken: Taken[] = [];
  const took = (who: number, by: number, at: number) => remember(taken, { p: 'hamlet', what: 'field', less: `p${who}`, say: '', by, at });
  took(1, 7, 0);
  took(2, 7, 1);
  for (let i = 0; i < 200; i++) took(3 + (i % 20), 8, 2 + i);
  took(2, 9, 300);
  expect(taken.length).toBe(22);
  expect(taken.filter((x) => ['p1', 'p2'].includes(x.less)).map((x) => x.by)).toEqual([7, 9]);
});

test('what hunger does is told once in a life to whoever is there, before anybody has died of it', () => {
  const lean = (here: boolean) => {
    let life = having(autumn(), []);
    // Whoever has only just gone counts as there.
    if (!here) life.here -= 60;
    const s = village(life);
    // For a few days there is something to eat, and then there is nothing.
    for (const p of s.people) p.at = 'wood';
    s.grain = s.people.length * 20;
    const told: string[] = [];
    for (let i = 0; i < 18; i++) life = game.step(life, { do: 'pass', to: life.now + 20, here }, { call() {}, tale: ({ kind }) => { if (kind === 'hunger' || kind === 'starved') told.push(kind); } });
    return told;
  };
  const [there, away] = [lean(true), lean(false)];
  expect(there[0]).toBe('hunger');
  expect(there.filter((x) => x === 'hunger')).toHaveLength(1);
  expect(there).toContain('starved');
  // With nobody there it waits for somebody.
  expect(away).not.toContain('hunger');
});

test('a save from before anybody remembered who took what opens, and from then on it is remembered', () => {
  const all = createGame(pastimes, twists, rooms);
  const text = readFileSync(new URL('./saves/v7-pastime-2.json', import.meta.url), 'utf8');
  expect((JSON.parse(text) as { life: Life }).life.taken).toBeUndefined();
  let { life } = read(text, all.pastimes);
  expect(life.taken).toEqual([]);
  life = { ...life, habits: [fresh(put('wish', '@from-field', 'wood'), 99, life.now)] };
  for (let i = 0; i < 40 && life.taken.length === 0; i++) life = all.step(life, { do: 'pass', to: life.now + 120, here: true });
  expect(life.taken[0]).toMatchObject({ p: 'hamlet', what: 'field', by: 99 });
  expect(takers(life, 'hamlet', { what: 'field', still: () => true })[0]!.h.id).toBe(99);
  // It is the same life whether somebody looks at it or not.
  const later = life.now + 3600;
  const [once, often] = [all.step(life, { do: 'pass', to: later }), [1, 2, 3].reduce((x, i) => all.step(x, { do: 'pass', to: life.now + i * 1200 }), life)];
  expect(once.taken).toEqual(often.taken);
});
