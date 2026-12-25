import { expect, test } from 'vitest';
import { createGame } from '../src/core/game.ts';
import type { Ctx, Life, Pastime } from '../src/core/types.ts';
import { bazaarView } from '../src/pastimes/bazaar/view.ts';
import { bazaar, type Bazaar } from '../src/pastimes/bazaar/rules.ts';
import { atBend, bendTales, goesRound, isAnyRound, LARGE, rather, rounds, type Stopped } from '../src/pastimes/bazaar/bend.ts';
import type { Kind, Want } from '../src/pastimes/bazaar/goods.ts';

/** What is left to a hand at a table that habits see to: those who stop at the bend with what they have got. */

const game = createGame([bazaar] as unknown as Pastime[]);
const at = (life: Life) => life.pastimes.bazaar!.s as Bazaar;
const looks = (life: Life, seconds: number) => { for (const to = life.now + seconds; life.now < to;) life = game.step(life, { do: 'pass', to: life.now + 4, here: true, at: 'bazaar' }); return life; };
const does = (life: Life, key: string, args: Record<string, string>) => game.step(life, { do: 'deed', p: 'bazaar', key, args });
function table(kinds: Kind[], change: (s: Bazaar) => void = () => {}): Life {
  const life = structuredClone(game.step(game.begin(1), { do: 'pass', to: 40 }));
  const s = at(life);
  Object.assign(s, { table: [0, 1, 2, 3, 4].map((i) => (kinds[i] ? { kind: kinds[i], since: s.n } : null)), swaps: 10, next: 100, guests: [] });
  change(s);
  return life;
}
/** Somebody who has got this here, and has thought at the bend of what they would rather have. */
function stopped(has: Kind, wants: string, from = 1): Stopped {
  for (let id = from; id < from + 5000; id++) if (rather({ id, because: has }) === wants) return { id, name: `Oda ${id}`, road: 'hills', because: has, owes: '', found: '', pressed: false, at: 9999 };
  throw new Error(`nobody with ${has} would rather have something ${wants}`);
}
const bend = (all: Stopped[], kinds: Kind[] = ['egg'], change: (s: Bazaar) => void = () => {}) => table(kinds, (s) => { Object.assign(s.past, { hold: 0, bend: 0 }); s.due = all; change(s); });
const ids = (all: readonly Stopped[]) => all.map((d) => `d${d.id}`).join(' ');
const lies = (life: Life) => at(life).table.flatMap((t) => (t ? [t.kind] : []));
const sits = (wants: Want[]) => (s: Bazaar) => void s.sitters.push({ id: 80, key: 'duel', name: 'Bram', road: 'village', since: s.n, seen: true, wants, till: s.n + 900, ready: false });

test('at the bend things go round where each has what the one before would rather have, and what the first one had is left over', () => {
  const all = [stopped('ring', 'warm'), stopped('wool', 'loud'), stopped('bell', 'sharp'), stopped('knife', 'old')] as const;
  const [ring, wool, bell, knife] = all;
  const life = bend([...all]);
  const can = (who: string) => bazaar.deeds.round!.can(at(life), { who }, game.look(life, 'bazaar'));
  expect(can(ids([ring, wool, bell, knife]))).toBe(true);
  // A knife is what nobody but the third would take, and nobody goes round by themselves or twice.
  for (const no of [[ring, bell, wool, knife], [ring], [ring, ring], [ring, wool]]) expect(can(ids(no)), ids(no)).toBe(false);
  expect(can(`${ids([ring, wool, bell])} d999999`)).toBe(false);
  const now = does(life, 'round', { who: ids([ring, wool, bell, knife]) });
  expect(at(now).due.map((d) => d.because)).toEqual(['wool', 'bell', 'knife', 'ring']);
  expect(lies(now)).toContain('ring');
  expect(at(now).table.find((t) => t?.kind === 'ring')!.gift).toBe(true);
  // They are content, and stand there no longer.
  expect(atBend(at(now))).toEqual([]);
});

test('in a round of four or more there is somebody who has what whoever sits at the table lacks, and in a shorter one there is not', () => {
  const three = [stopped('ring', 'warm'), stopped('wool', 'loud'), stopped('hen', 'old')];
  const four = [stopped('ring', 'warm'), stopped('wool', 'loud'), stopped('bell', 'sharp'), stopped('knife', 'old')];
  const [short, long] = [three, four].map((all) => lies(does(bend(all, ['egg'], sits(['food', 'drum'])), 'round', { who: ids(all) })));
  expect(short).toEqual(['egg', 'ring']);
  expect(long).toEqual(['egg', 'ring', 'drum']);
  expect(four).toHaveLength(LARGE);
  // Where the table is full they hold it, and nothing is lost.
  const full = at(does(bend(four, ['egg', 'egg', 'wool', 'wool', 'bell'], sits(['food', 'drum'])), 'round', { who: ids(four) }));
  expect(full.gifts.map((g) => g.kind)).toEqual(['ring', 'drum']);
});

test('those stop there whom habits have served before somebody’s eyes, it is said once, and only where something would go round', () => {
  let life = table(['egg', 'wool', 'ring', 'jar', 'bell'], (s) => { s.known = ['egg']; });
  life = game.step({ ...life, ennui: 100, firsts: { ...life.firsts, 'signal:bazaar.comes': 0, 'deed:bazaar.swap': 0 } }, { do: 'write', habit: { name: 'g', when: { p: 'bazaar', key: 'comes' }, ifs: [], dos: [{ p: 'bazaar', key: 'swap', args: { give: '@fit', who: '@any' } }] } });
  expect(life.habits).toHaveLength(1);
  let first = 0;
  let there = 0;
  for (let i = 0; i < 300; i++) {
    const was = at(life).past.bend;
    life = looks(life, 4);
    if (was === undefined && at(life).past.bend !== undefined) {
      first = i;
      expect(isAnyRound(at(life))).toBe(true);
      expect(life.lately.filter((t) => t.kind === 'bend')).toHaveLength(1);
      expect(bazaarView.describe(life)).toContain('At the bend: ');
    }
    if (first > 0) there += isAnyRound(at(life)) ? 1 : 0;
  }
  // Within some minutes, and then more often than not.
  expect(first).toBeGreaterThan(0);
  expect(first * 4).toBeLessThan(300);
  expect(there / (300 - first)).toBeGreaterThan(0.5);
  expect('place:bazaar.bend' in life.firsts).toBe(true);
});

test('to have things go round bores nobody the first time that it takes so many, and each longer round is something new', () => {
  const all = [stopped('ring', 'warm'), stopped('wool', 'old'), stopped('bell', 'soft'), stopped('boot', 'loud')];
  const life = bend(all);
  const two = rounds(at(life), all[0]!).find((x) => x.length === 2)!;
  const dull = (l: Life) => bazaar.deeds.round!.dull!(at(l), { who: ids(two) }, game.look(l, 'bazaar') as Ctx);
  expect(goesRound(at(life), two)).toBe(true);
  expect(dull(life)).toBe(false);
  const now = does(life, 'round', { who: ids(two) });
  expect(dull(now)).toBe(true);
  expect('rule:bazaar.round-2' in now.firsts).toBe(true);
  for (let n = 2; n <= 8; n++) expect(bendTales[`round-${n}`]).toBeDefined();
});

test('nobody stands at the bend in a save from before there was one, until something would go round there', () => {
  const life = bend([stopped('ring', 'warm'), stopped('wool', 'food'), stopped('bell', 'sweet')], ['egg'], (s) => { delete s.past.bend; });
  expect(atBend(at(life))).toEqual([]);
  const none = looks(life, 4);
  expect(at(none).past.bend).toBeUndefined();
  at(none).due.push(stopped('knife', 'old', 5000), stopped('cake', 'loud', 5000));
  const now = looks(structuredClone(none), 4);
  expect(atBend(at(now)).length).toBeGreaterThan(3);
});
