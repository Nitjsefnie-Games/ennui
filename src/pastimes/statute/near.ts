import type { Args } from '../../core/types.ts';
import { NAMES } from './keeping.ts';
import { excusing, meanings, misses, sayLaw, versus, type Edit, type Law } from './law.ts';
import { free, lawOf, nearly, retold, sayEdit, sufferer, valid, with_, type Statute } from './rules.ts';
import { LINE, markOf, missing, type Missing, type Which } from './sides.ts';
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
  if (!law || law.by !== 'you') return [];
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
/** What would keep them from what they do in its place: the words of a line that do not fit it yet, other words in that line, or a line of its own. */
function closing(s: Statute, { o: { way }, p, i }: Missing): Move[][] {
  if (s.customs.some((c) => c.act === way.act)) return [[{ do: 'object', act: way.act }]];
  const all: Move[][] = excusing(s, way).map((l) => [word(l.id, 'why', '')]);
  const means = meanings(s);
  const named = (law: Pick<Law, 'names'>, id: number): Move[] => (s.how !== 'names' || law.names?.includes(p.name) ? [] : [{ do: 'name', law: id }]);
  for (const l of s.laws) {
    if (l.must || l.by !== 'you') continue;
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
    if (left.laws.length <= now.laws.length && far(left, then) < far(now, s)) found.push({ moves, left, again: tried.has(markOf(then)) });
    // What closes too much can be put right in the same breath.
    else if (mend && left.laws.length > 0) for (const e of opening(then, left)) if (e[0]!.do === 'count') look([...moves, ...e], false);
  };
  for (const e of opening(s, now)) look(e, false);
  if (now.laws.length === 0 && (now.o.end === 'wrong' || now.o.end === 'fine')) for (const e of closing(s, now)) look(e, true);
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
/** Whoever else would be the worse for it. */
export function hurt(s: Statute, { moves, left }: Step): string[] {
  const then = retold(s, taken(s, moves, left.p.name)!);
  return [...new Set(versus(retold(s), then).worse.filter((i) => i !== left.i).map((i) => sufferer(s.last.cast[i]!, then[i]!)))];
}
/** Where no step is left there is still room to be made, to begin again from another side: the line least needed without which the board has not been yet. */
export function outOf(s: Statute): Law | undefined {
  if (s.room < 2 || s.laws.length < 2) return undefined;
  const tried = new Set(s.sides.open?.tried.map((t) => t.was));
  return s.laws.filter((l) => l.by === 'you' && !tried.has(markOf({ ...s, laws: s.laws.filter((x) => x !== l) }))).sort((a, b) => a.used - b.used)[0];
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
