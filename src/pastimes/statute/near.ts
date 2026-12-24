import type { Args } from '../../core/types.ts';
import { NAMES } from './keeping.ts';
import { boardOf, excusing, forbidder, meanings, misses, sayLaw, type Edit, type Law, type Way } from './law.ts';
import { free, lawOf, nearly, retold, sayEdit, sharing, sufferer, valid, with_, wouldGo, type Statute, type WouldBe } from './rules.ts';
import { LINE, markOf, missing, withAll, type Missing, type Which } from './sides.ts';
import { KINDS, sayAtom, type Kind } from './words.ts';

/** What a hand can do so that somebody does what is waited for, and what is missing after that. */

/** A change to the board, a name beside a line or away from all of them, or minding again what has become a custom. */
export type Move = Edit | { do: 'name' | 'unname'; law: number } | { do: 'object'; act: string };
export interface Step {
  moves: Move[];
  left: Missing;
  /** The board has been like that already since they last got anything. */
  again: boolean;
}
/**
 * How much is missing. A step is only offered where there is less of it after that, so nobody who goes by the page alone ever comes back to a board. What is a custom counts twice, since it has to be minded
 * again before any line can speak of it.
 */
export const far = ({ laws, sooner }: Pick<Missing, 'laws' | 'sooner'>, { customs }: Pick<Statute, 'customs'>): number =>
  laws.length * LINE + sooner.length + sooner.filter((w) => customs.some((c) => c.act === w.act)).length;

const count = (atom: string, word: string, on: boolean): Edit => ({ do: 'count', atom, word, on });
const word = (law: number, kind: Kind, to: string): Edit => ({ do: 'word', law, kind, to });

function after(s: Statute, m: Move, name: string): Statute | undefined {
  switch (m.do) {
    case 'object': return { ...s, customs: s.customs.filter((c) => c.act !== m.act) };
    case 'name': return { ...s, laws: s.laws.map((l) => (l.id === m.law ? { ...l, names: [...(l.names ?? []), name].slice(-NAMES) } : l)) };
    case 'unname': return { ...s, laws: s.laws.map((l) => ({ ...l, names: l.names?.filter((x) => x !== name) ?? [] })) };
    default: {
      if (!valid(s, m)) return undefined;
      const { laws, amends } = with_(s, m);
      return { ...s, laws, amends, nextLaw: s.nextLaw + Number(m.do === 'law') };
    }
  }
}
/** Everything as it would be after all of these, or nothing where one of them cannot be done. */
export const taken = (s: Statute, moves: readonly Move[], name: string): Statute | undefined => moves.reduce<Statute | undefined>((b, m) => b && after(b, m, name), s);

/** What would let them do it: a word that does not mean it any more, an hour of its own for the line, or the line gone. */
function opening(s: Statute, now: Missing): Move[][] {
  const { way, laws: [law] } = now.laws.length > 0 || !now.shut ? now : now.shut;
  const { p } = now;
  if (!law || !sharing(s).includes(law)) return [];
  const all: Move[][] = [];
  if (!law.must) {
    const means = meanings(s);
    for (const k of KINDS) if (k !== 'why' && law[k] !== '' && law[k] !== way[k] && (means(law[k], way[k]) || nearly(s, law[k], way[k]))) all.push([count(way[k], law[k], false)]);
    if (s.can.when && law.when === '') for (const to of ['when:night', 'when:day', 'when:dusk', 'when:dawn']) if (to !== way.when) all.push([word(law.id, 'when', to)]);
  }
  if (s.how === 'names' && law.names?.includes(p.name)) all.push([{ do: 'unname', law: law.id }]);
  if (s.room > 1) all.push([{ do: 'strike', law: law.id }]);
  return all;
}
/** What would keep them from what they do in its place, or would think of first: the words of a line that do not fit it yet, other words in that line, or a line of its own. */
function closing(s: Statute, { p, i }: Missing, way: Way): Move[][] {
  if (s.customs.some((c) => c.act === way.act)) return [[{ do: 'object', act: way.act }]];
  const all: Move[][] = excusing(s, way).map((l) => [word(l.id, 'why', '')]);
  const means = meanings(s);
  const named = (law: Pick<Law, 'names'>, id: number): Move[] => (s.how !== 'names' || law.names?.includes(p.name) ? [] : [{ do: 'name', law: id }]);
  for (const l of sharing(s)) {
    if (l.must) continue;
    const out = misses(l, way, means);
    const counts = (k: Kind) => count(way[k], l[k], k !== 'why');
    all.push([...out.map(counts), ...named(l, l.id)]);
    if (out.includes('when') && out.length > 1) all.push([...out.map((k) => (k === 'when' ? word(l.id, k, '') : counts(k))), ...named(l, l.id)]);
    if (s.can.when && KINDS.every((k) => k === 'why' || s.words.includes(way[k]))) all.push([...KINDS.filter((k) => (k === 'why' ? l.why !== '' : l[k] !== way[k])).map((k) => word(l.id, k, k === 'why' ? '' : way[k])), ...named(l, l.id)]);
  }
  // It is written against what they really did, which may have been another thing on the day off of some line.
  if (free(s) > 0 && s.room > 1 && s.counts && retold(s)[i]!.way === way) for (const when of s.can.when ? ['', way.when] : ['']) {
    const e: Edit = { do: 'law', law: { must: false, who: way.who, act: way.act, thing: way.thing, when: '', why: '' } };
    all.push([e, ...(when ? [word(s.nextLaw, 'when', when)] : []), ...named(with_(s, e).laws.at(-1)!, s.nextLaw)]);
  }
  return all;
}
/** What has to be stopped: what they do now, or would think of first. */
const next = ({ o, sooner }: Missing): Way | undefined => (o.end === 'wrong' || o.end === 'fine' ? o.way : sooner[0]);
/** Every step after which less is missing, the one after which least is first. What else would come sooner than what they do now is counted, and nobody says beforehand what it is. */
export function steps(s: Statute, x: Which): Step[] {
  const now = missing(s, x);
  if (!now) return [];
  const [seen, found] = [new Set<string>(), [] as Step[]];
  const tried = new Set(s.sides.open!.tried.map((t) => t.was));
  const look = (moves: Move[], mend: boolean) => {
    const id = JSON.stringify(moves);
    if (moves.length === 0 || seen.has(id)) return;
    seen.add(id);
    const then = taken(s, moves, now.p.name);
    const left = then && missing(then, x);
    if (!left) return;
    // Nothing is offered that would forbid it.
    if (left.laws.length <= now.laws.length && far(left, then) < far(now, s)) found.push({ moves, left, get again() { return tried.has(markOf(then)); } });
    // What closes too much can be put right in the same breath, also where another way of doing it is still open.
    else if (mend && (left.laws.length > 0 || left.shut)) for (const e of opening(then, left)) if (e[0]!.do === 'count') look([...moves, ...e], false);
  };
  for (const e of opening(s, now)) look(e, false);
  const first = next(now);
  if (now.laws.length === 0 && first) for (const e of closing(s, now, first)) look(e, true);
  return found.sort((a, b) => a.left.laws.length - b.left.laws.length || a.left.sooner.length - b.left.sooner.length || a.moves.length - b.moves.length);
}
/** Whether it makes another line of one that there is, or takes one away. */
const isLarge = ({ moves }: Step): boolean => moves.some((m) => m.do === 'strike' || (m.do === 'word' && (m.kind === 'act' || m.kind === 'thing')));
/** So many are offered, what is said in the fewest words first: the one after which least is missing is among them, and at most one that costs a line. */
const SOME = 4;
export function offered(all: readonly Step[]): Step[] {
  const brief = (a: Step, b: Step) => a.moves.length - b.moves.length;
  const [large, small] = [all.filter(isLarge), all.filter((x) => !isLarge(x))];
  const [best] = small;
  const some = best ? [best, ...small.filter((x) => x !== best).sort(brief).slice(0, SOME - 2)] : [];
  const [other] = large.toSorted((a, b) => a.left.sooner.length - b.left.sooner.length || brief(a, b));
  return [...some.sort(brief), ...(other ? [other] : [])];
}
/** Such a yesterday, as it would have gone with it. */
export const wouldStep = (s: Statute, { moves, left }: Pick<Step, 'moves' | 'left'>): WouldBe => wouldGo(withAll(s), taken(s, moves, left.p.name)!);
/** Whoever else would be the worse for it. */
export function hurt(s: Statute, step: Pick<Step, 'moves' | 'left'>, would = wouldStep(s, step)): string[] {
  return [...new Set(would.worse.filter((i) => i !== step.left.i).map((i) => sufferer(s.last.cast[i]!, would.then[i]!)))];
}
/** So many steps are gone through to see where one leads. */
const FAR_ENOUGH = 16;
const known = new Map<string, boolean>();
/** Whether somebody who goes on by what is offered gets there from this board: it is tried, to the end. */
function leads(s: Statute, x: Which, n = FAR_ENOUGH): boolean {
  const now = missing(s, x);
  if (!now) return false;
  if (far(now, s) === 0) return true;
  if (n === 0) return false;
  const q = s.sides.open!;
  const id = [markOf(s), s.how, x, q.key, q.round, q[x].step, now.p.trait, now.o.way.at, free(s), s.room, s.can.when, s.last.dark, s.last.keen, now.p.wit, s.words.length, s.street, q.tried.map((t) => t.was)].join(' ');
  let yes = known.get(id);
  if (yes === undefined) {
    yes = steps(s, x).filter((y) => !y.again).slice(0, 2).some((y) => leads(after_(s, y.moves, now.p.name), x, n - 1));
    if (known.size > 2000) known.clear();
    known.set(id, yes);
  }
  return yes;
}
/** The board after that, on which somebody remembers this one. */
function after_(s: Statute, moves: readonly Move[], name: string): Statute {
  const then = taken(s, moves, name)!;
  const q = s.sides.open!;
  return { ...then, sides: { ...s.sides, open: { ...q, tried: [...q.tried, { at: -1, was: markOf(s) }] } } };
}
export interface Advice {
  /** What leads there. */
  fresh: Step[];
  /** What stops the same thing and forbids what is waited for as well: whoever reads the words can tell. */
  shuts: Step[];
  /** What the board has been like already. */
  been: Step[];
  /** Where nothing leads there any more, a line without which something does again. */
  out?: Law;
}
let latest: { id: string; is: Advice } | undefined;
/** What can be said about it. What leads there has been tried to the end. It goes by the board alone, so it stays the same until that has changed. */
export function advice(s: Statute, x: Which): Advice {
  // The page asks several times about the same moment.
  const id = JSON.stringify([s.laws, s.amends, s.customs, s.last, s.how, s.street, s.words.length, s.sides.open, x, free(s), s.room, s.can.when]);
  if (latest?.id !== id) latest = { id, is: advise(s, x) };
  return latest.is;
}
/** So many of what shuts it out are among what is offered. */
const WRONG = 2;
function advise(s: Statute, x: Which): Advice {
  const all = steps(s, x);
  const name = s.last.cast.find((p) => p.for === x)?.name ?? '';
  const fresh = offered(all.filter((y) => !y.again && leads(after_(s, y.moves, name), x)));
  const been = offered(all.filter((y) => y.again)).slice(0, 2);
  if (fresh.length > 0) return { fresh, shuts: shutting(s, x), been };
  const out = s.room < 2 || s.laws.length < 2 ? undefined : sharing(s).find((l) => leads(after_(s, [{ do: 'strike', law: l.id }], name), x));
  return { fresh, shuts: [], been, ...(out && { out }) };
}
/** What would stop what they do now, or would think of first, and with it every way of doing what is waited for that is as near as the nearest. */
function shutting(s: Statute, x: Which): Step[] {
  const now = missing(s, x);
  const first = now && now.laws.length === 0 ? next(now) : undefined;
  if (!now || !first) return [];
  const tried = new Set(s.sides.open!.tried.map((t) => t.was));
  // Two lines with a word in common are widened by the same word, which is said once.
  const all = [...new Map(closing(s, now, first).map((e) => [JSON.stringify(e), e])).values()];
  return all.filter((e) => e.every((m) => m.do === 'count')).flatMap((moves): Step[] => {
    const then = taken(s, moves, now.p.name);
    const left = then && missing(then, x);
    return left && left.laws.length > 0 && forbidder(boardOf(then), now.way) && !tried.has(markOf(then)) ? [{ moves, left, again: false }] : [];
  }).sort((a, b) => a.moves.length - b.moves.length).slice(0, WRONG);
}

/** A step in words, as they are said about the board. */
export function sayStep(s: Statute, step: Step): string {
  const { moves, left: { p } } = step;
  const then = taken(s, moves, p.name)!;
  const [first] = moves;
  const line = moves.find((m) => m.do === 'word' || m.do === 'law' || m.do === 'strike');
  if (first!.do === 'strike') return `Strike out “${sayLaw(lawOf(s, first!.law)!)}”`;
  const beside = moves.some((m) => m.do === 'name') ? `, about ${p.name}` : '';
  if (line?.do === 'law') return `“${sayLaw(then.laws.at(-1)!)}”, a line of its own${beside}`;
  if (line?.do === 'word' && isLarge(step)) return `“${sayLaw(lawOf(then, line.law)!)}”${beside}, in the place of “${sayLaw(lawOf(s, line.law)!)}”`;
  let board = s;
  const say = (m: Move): string => {
    switch (m.do) {
      case 'object': return `Mind ${sayAtom(m.act)} again`;
      case 'name': return `“${sayLaw(lawOf(board, m.law)!)}” is about ${p.name} as well`;
      case 'unname': return `No line is about ${p.name} any more`;
      default: return `${sayEdit(board, m)}${m.do === 'count' && !m.on ? ' after all' : ''}`;
    }
  };
  return moves.map((m) => { const said = say(m); board = after(board, m, p.name)!; return said; }).join('. ');
}
/** The deed by which a hand does one of these, to whoever stands in that place of yesterday. */
export function deedOf(m: Move, i: number): { key: string; args: Args } {
  switch (m.do) {
    case 'count': return { key: m.on ? 'count' : 'uncount', args: { what: m.atom, as: m.word } };
    case 'word': return { key: 'change', args: { at: `L${m.law}:${m.kind}`, to: m.to || 'none' } };
    case 'strike': return { key: 'strike', args: { law: `L${m.law}` } };
    case 'law': return { key: 'forbid', args: { what: `p${i}`, over: 'room' } };
    case 'name': return { key: 'name', args: { who: `p${i}`, line: `L${m.law}` } };
    case 'unname': return { key: 'unname', args: { who: `p${i}` } };
    case 'object': return { key: 'object', args: { what: m.act } };
  }
}
