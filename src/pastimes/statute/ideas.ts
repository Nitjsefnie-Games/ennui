import { boardOf, opener, waysOf, type Way } from './law.ts';
import type { Statute } from './rules.ts';
import type { Missing } from './sides.ts';
import { fits, streetOf, thinkable } from './street.ts';
import { WANTS } from './wants.ts';
import { ACTS, cap, keyOf, kindOf, sayAct, sayAtom, sayWord, THINGS } from './words.ts';

/** What comes to somebody's mind before the one thing that is waited for: as a sheet with rows and columns, and what a change to the board takes off it, in words. */

/** What a change takes off the sheet and what it puts there. */
export interface Comes {
  out: Way[];
  lets: Way[];
  /** All that stands on the sheet before it or after it: a word is only named alone where all that has it goes, or comes. */
  all: Way[];
  /** The nearest way of doing what is waited for, as it was. */
  goal: Way;
  by: 'thing' | 'when';
}
/** What the columns of the sheet are: to what it is done, or when, where it is about that or there is only one thing to do it to. */
const columns = ({ p }: Missing, wish: readonly string[]): 'thing' | 'when' => (wish.some((a) => kindOf(a) === 'when') || Object.keys(WANTS[p.want]!.thing).length < 2 ? 'when' : 'thing');
export function comes(s: Statute, then: Statute, now: Missing, left: Missing, wish: readonly string[]): Comes {
  const [was, is] = [opener(boardOf(s), now.p.name), opener(boardOf(then), now.p.name)];
  const [among, after] = [[...now.sooner, now.way].filter(was), [...left.sooner, left.way].filter(is)];
  return { out: among.filter((w) => !is(w)), lets: after.filter((w) => !was(w)), all: [...new Set([...among, ...after])], goal: now.way, by: columns(now, wish) };
}

/** Something that can be named: words that all of `of` have in common. */
interface Name { act?: string; thing?: string; when?: string; of: Way[] }
/** “sitting on a chair at dusk”. */
export function sayDoing({ act, thing, when }: { act?: string | undefined; thing?: string | undefined; when?: string | undefined }): string {
  const a = act && ACTS[keyOf(act)]!;
  const doing = !a ? thing && sayAtom(thing) : !thing ? sayAtom(act).replace(/ on it$/, '') : `${a.ing.replace(/ on it$/, '')}${a.on ? ` ${sayAct(act, thing).split(' ').at(-1)}` : ''} ${THINGS[keyOf(thing)]!.a}${a.after ?? ''}`;
  return [doing, when && sayWord(when)].filter(Boolean).join(' ');
}
/** The words that something can be named by. `one` says that they are also said where there is only one thing that has them. */
const LISTS: readonly { kinds: readonly ('act' | 'thing' | 'when')[]; one?: true }[] = [{ kinds: ['act'] }, { kinds: ['thing'] }, { kinds: ['when'] }, { kinds: ['act', 'thing'], one: true }, { kinds: ['act', 'when'] }, { kinds: ['act', 'thing', 'when'], one: true }];
/** As few names as there can be for exactly these of all, the largest first, and what cannot be named since only some of its kind is among them. */
export function names(some: readonly Way[], all: readonly Way[]): { whole: Name[]; part: Name[] } {
  const is = new Set(some);
  const found: Name[] = [];
  const single = new Set(all.map((w) => w.thing)).size === 1;
  for (const { kinds, one } of LISTS) {
    const groups = new Map<string, Way[]>();
    for (const w of all) { const id = kinds.map((k) => w[k]).join(); (groups.get(id) ?? groups.set(id, []).get(id)!).push(w); }
    for (const of of groups.values()) {
      // One word alone says too much where there is only one thing that has it, unless there is only one thing at all.
      if (!of.every((w) => is.has(w)) || (!one && !(single && kinds.join() === 'act') && new Set(of.map((w) => w.act + w.thing)).size < 2)) continue;
      found.push({ ...Object.fromEntries(kinds.map((k) => [k, of[0]![k]])), of });
    }
  }
  const left = new Set(some);
  const whole: Name[] = [];
  while (left.size > 0) {
    let [best, most] = [undefined as Name | undefined, 0];
    for (const x of found) { const n = x.of.filter((w) => left.has(w)).length; if (n > most) [best, most] = [x, n]; }
    if (!best) break;
    whole.push(best);
    for (const w of best.of) left.delete(w);
  }
  const part = new Map<string, Name>();
  for (const w of left) { const id = w.act + w.thing; const it = part.get(id) ?? { act: w.act, thing: w.thing, of: [] }; it.of.push(w); part.set(id, it); }
  return { whole, part: [...part.values()].sort((a, b) => b.of.length - a.of.length) };
}
/** So many names are read, and the rest is only mentioned. */
const READ = 3;
const listed = (all: readonly string[], last: string): string => (all.length < 2 ? all.join('') : `${all.slice(0, -1).join(', ')} ${last} ${all.at(-1)}`);
/** “falling in a well by day or after dark”, “leaning against or painting a fence”, “sitting on a chair or in a bed”: what they have in common is said once. */
function deeds(all: readonly Name[], last: string): string {
  const same = (k: 'act' | 'thing' | 'when') => all.length > 1 && all.every((x) => x[k] === all[0]![k]);
  const { act, thing, when } = all[0]!;
  if (same('act') && same('thing')) return `${sayDoing({ act, thing })} ${listed(all.map((x) => sayWord(x.when!)), last)}`;
  const on = (x: string) => sayDoing({ act: x, thing }).slice(0, -THINGS[keyOf(thing!)]!.a.length - 1);
  if (thing && same('thing') && same('when') && all.every((x) => !ACTS[keyOf(x.act!)]!.after)) return `${listed(all.map((x) => on(x.act!)), last)} ${THINGS[keyOf(thing)]!.a}${when ? ` ${sayWord(when)}` : ''}`;
  if (thing && same('act') && same('when') && all.every((x) => x.thing) && !ACTS[keyOf(act!)]!.after) {
    const doing = sayAtom(act!).replace(/ on it$/, '');
    return `${doing} ${listed(all.map((x) => sayDoing({ act, thing: x.thing }).slice(doing.length + 1)), last)}${when ? ` ${sayWord(when)}` : ''}`;
  }
  return listed(all.map(sayDoing), last);
}
interface Say { deed: string; thing: string; when: string; end: string; some: string; last: string }
function list({ whole, part }: ReturnType<typeof names>, goal: Way, say: Say): string {
  // What is waited for is never among what is only mentioned.
  const at = whole.findIndex((x) => x.of.includes(goal));
  const all = at < READ ? whole : [whole[at]!, ...whole.toSpliced(at, 1)];
  const [read, some] = [all.slice(0, READ), part.slice(0, Math.max(0, READ - whole.length))];
  const [acts, pairs, things, hours] = [read.filter((x) => x.act && !x.thing && !x.when), read.filter((x) => x.act && (x.thing || x.when)), read.filter((x) => !x.act && x.thing), read.filter((x) => !x.act && !x.thing)];
  return [acts.length > 0 && `${say.deed}${listed(acts.map(sayDoing), say.last)}`, pairs.length > 0 && `${say.deed}${deeds(pairs, say.last)}`, things.length > 0 && `${say.thing}${listed(things.map(sayDoing), say.last)}${say.end}`,
    hours.length > 0 && `${say.when}${listed(hours.map(sayDoing), say.last)}${say.end}`, some.length > 0 && `${say.some}${listed(some.map(sayDoing), 'and')}`, whole.length + part.length > read.length + some.length && 'a few things more'].filter((x) => x !== false).join(', and ');
}
const NO: Say = { deed: 'no more ', thing: 'nothing with ', when: 'nothing ', end: ' any more', some: 'less ', last: 'or' };
const YES: Say = { deed: '', thing: 'everything with ', when: 'everything ', end: '', some: 'some ', last: 'and' };
/** What comes of a change, for whoever has the sheet before them. It says nothing about whether that is what they want. Nothing where the sheet stays as it is. */
export function sayComes({ out, lets, all, goal }: Comes): string {
  return [out.length > 0 && `${cap(list(names(out, all), goal, NO))}`, lets.length > 0 && `Lets in ${list(names(lets, all), goal, YES)}`].filter(Boolean).join('. ');
}
/** So many names are taken in at a glance. */
const PLAIN = 2;
/** How hard that is to see on the sheet: 0 where it is a word or two that stand beside a row or a column, 1 for any other word or two, and 2 where it takes more, or both gives and takes the same. */
export function hardness({ out, lets, all, by }: Comes): 0 | 1 | 2 {
  const [no, yes] = [names(out, all), names(lets, all)].map((x) => [...x.whole, ...x.part]) as [Name[], Name[]];
  if (no.length + yes.length > PLAIN || no.some((x) => yes.some((y) => sayDoing(x) === sayDoing(y)))) return 2;
  return [...no, ...yes].some((x) => x[by === 'when' ? 'thing' : 'when']) ? 1 : 0;
}

export interface Cell {
  /** So many things of that kind come to mind before what is waited for. */
  n: number;
  /** Whether it is what is waited for, and whether a line forbids that, or the nearest of it while something else still comes sooner than what is left open. */
  goal?: 'open' | 'shut';
  /** The places of these in the order in which they come to mind, the first being 1. */
  at: number[];
}
export interface Sheet {
  /** Words for the columns, and for each row one, with a cell for each column. */
  cols: string[];
  rows: { act: string; cells: Cell[] }[];
}
/** What comes to somebody's mind before what is waited for, by what is done and to what, or when where that is what it is about. What there `had` been has its place in it still, by the words of its row and column. */
export function sheet(s: Statute, now: Missing, wish: readonly string[], had: readonly (readonly [act: string, col: string])[] = []): Sheet {
  const { p, sooner, way } = now;
  // Once they would do it, a line against another way of doing it is nobody's concern.
  const done = sooner.length === 0 && now.laws.length === 0;
  const shut = done ? undefined : now.shut;
  // Of all that would do, the nearest is shown, and the nearest that is left open.
  const near = shut ? [way, shut.way] : [way];
  const want = WANTS[p.want]!;
  const street = streetOf(s.street);
  const by = columns(now, wish);
  const open = opener(boardOf(s), p.name);
  const goals = waysOf(p.want, p.trait).filter((w) => fits(wish, w) && thinkable(street, w, want) && (!done || open(w)));
  const words = (k: 'act' | 'thing' | 'when') => Object.entries(want[k]).sort((a, b) => a[1] - b[1]).map(([key]) => `${k}:${key}`);
  const cols = words(by).filter((c) => near.some((w) => w[by] === c) || sooner.some((w) => w[by] === c) || had.some(([, col]) => col === c));
  return { cols, rows: words('act').map((act) => ({ act, cells: cols.map((c) => {
    const at = (w: Way) => w.act === act && w[by] === c;
    const some = goals.filter(at);
    const places = sooner.flatMap((w, i) => (at(w) ? [i + 1] : []));
    return { n: places.length, at: places, ...(some.length > 0 && { goal: some.some(open) && !(shut && at(shut.way)) ? 'open' as const : 'shut' as const }) };
  }) })).filter((r) => r.cells.some((c) => c.n > 0) || near.some((w) => w.act === r.act) || had.some(([act]) => act === r.act)) };
}
