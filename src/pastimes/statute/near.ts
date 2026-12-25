import type { Args } from '../../core/types.ts';
import { comes, hardness, sayComes, type Comes } from './ideas.ts';
import { NAMES } from './keeping.ts';
import { boardOf, excusing, forbidder, meanings, misses, sayLaw, type Edit, type Law, type Way } from './law.ts';
import { free, lawOf, nearly, retold, sayEdit, sharing, sufferer, valid, with_, wouldGo, type Statute, type WouldBe } from './rules.ts';
import { ours } from './rival.ts';
import { fits } from './street.ts';
import { doer, happens, LINE, markOf, missing, other, wishOf, withAll, type Missing, type Which } from './sides.ts';
import { kindOf, KINDS, sayAct, sayAtom, sayCount, sayWord, type Kind } from './words.ts';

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
    case 'unname': return { ...s, laws: s.laws.map((l) => (ours(s).includes(l) ? { ...l, names: l.names?.filter((x) => x !== name) ?? [] } : l)) };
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
/** Whether one of them takes back what the other has just said, which nobody would say in one breath. */
const unsays = (a: Move, b: Move): boolean => a.do === 'count' && b.do === 'count' && a.atom === b.atom && a.word === b.word;
/** Every step after which less is missing, the one after which least is first, and the `whole` of them where somebody is to choose. What else would come sooner than what they do now is counted, and nobody says beforehand what it is. */
export function steps(s: Statute, x: Which, whole = true): Step[] {
  const now = missing(s, x);
  if (!now) return [];
  const first = next(now);
  // Where both wait for the same one, it can be better to leave what is first, and to stop what comes after it.
  const later = whole && s.sides.open!.one && now.laws.length === 0 && first ? behind(now, first, wishOf(s.sides.open!, other(x))).flatMap((w) => closing(s, now, w)) : [];
  return search(s, x, now, opening(s, now), now.laws.length === 0 && first ? [...closing(s, now, first), ...later] : []);
}
function search(s: Statute, x: Which, now: Missing, opens: readonly Move[][], closes: readonly Move[][]): Step[] {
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
    else if (mend && (left.laws.length > 0 || left.shut)) for (const e of opening(then, left)) if (e[0]!.do === 'count' && !moves.some((m) => unsays(m, e[0]!))) look([...moves, ...e], false);
  };
  for (const e of opens) look(e, false);
  for (const e of closes) look(e, true);
  return found.sort((a, b) => a.left.laws.length - b.left.laws.length || a.left.sooner.length - b.left.sooner.length || a.moves.length - b.moves.length);
}
/** So many words can be said in one breath. */
const BREATH = 3;
/** What would keep them from everything of one kind that comes sooner, whatever comes first of it: all that is done to one thing, or at one hour, one deed whatever it is done to, or one deed done to one thing. With `through` only what has one of these among it. */
function sweeping(s: Statute, { sooner, p }: Missing, through: readonly Way[] = sooner): Move[][] {
  const means = meanings(s);
  const some = sooner.filter((w) => !s.customs.some((c) => c.act === w.act));
  const groups = new Map<string, Way[]>();
  for (const w of some) for (const id of [w.act, w.thing, w.when, w.act + w.thing]) (groups.get(id) ?? groups.set(id, []).get(id)!).push(w);
  return [...groups.values()].filter((all) => all.length > 1 && all.some((w) => through.includes(w))).flatMap((all) => sharing(s).flatMap((l): Move[][] => {
    if (l.must) return [];
    const said = new Map<string, Move>();
    for (const w of all) {
      for (const k of misses(l, w, means)) { const m = count(w[k], l[k], k !== 'why'); said.set(JSON.stringify(m), m); }
      if (said.size > BREATH) return [];
    }
    return [[...said.values(), ...(s.how !== 'names' || l.names?.includes(p.name) ? [] : [{ do: 'name', law: l.id } as const])]];
  }));
}
/** So many of what comes after the first are tried one by one. */
const LATER = 3;
/** One of each deed done to each thing, those first that come after what the other one waits for, of which there is none among them. */
const behind = ({ sooner, theirs = 0 }: Missing, first: Way, wish: readonly string[]): Way[] =>
  [...new Map([...sooner.slice(theirs), ...sooner.slice(0, theirs)].filter((w) => !fits(wish, w) && (w.act !== first.act || w.thing !== first.thing)).toReversed().map((w) => [w.act + w.thing, w])).values()].toReversed().slice(0, LATER);
/** Whether it makes another line of one that there is, or takes one away. */
const isLarge = ({ moves }: Step): boolean => moves.some((m) => m.do === 'strike' || (m.do === 'word' && (m.kind === 'act' || m.kind === 'thing')));
/** So many are offered, no more than can be held against each other, and so many of them at most lead there. The rest do more than they should. */
const [ALL, SOME] = [3, 2];
const brief = (a: Step, b: Step) => a.moves.length - b.moves.length;
/** What a step takes off the sheet of what comes to mind sooner, and what it puts there. */
export const comesOfStep = (s: Statute, x: Which, { moves, left }: Pick<Step, 'moves' | 'left'>): Comes => comes(s, taken(s, moves, left.p.name)!, missing(s, x)!, left, wishOf(s.sides.open!, x));
interface Offered { step: Step; harm: number }
/**
 * Two of them that do not come to the same: the one after which least is missing of those that can be seen on the sheet, and another one, which is the best of those for which nobody is the worse where somebody is for the first. Of all sentences that come to the
 * same, the one for which fewest are the worse is said, and of those the shortest. What costs a line only comes where nothing else does, or where nobody is the worse for it, and so does what takes many words to tell.
 */
function offered(s: Statute, x: Which, all: readonly Step[], right: (step: Step) => boolean): Step[] {
  const alike = new Map<string, Offered[]>();
  const hard = new Map<Offered[], number>();
  for (const step of all) {
    const come = comesOfStep(s, x, step);
    const id = sayComes(come);
    let l = alike.get(id);
    if (!l) { alike.set(id, (l = [])); hard.set(l, hardness(come)); }
    l.push({ step, harm: hurt(s, step).length });
  }
  const large = (y: Offered) => Number(isLarge(y.step) && y.harm > 0);
  const kinds = [...alike.values()].map((l) => l.sort((a, b) => large(a) - large(b) || a.harm - b.harm || a.step.left.sooner.length - b.step.left.sooner.length || Number(isLarge(a.step)) - Number(isLarge(b.step)) || brief(a.step, b.step)))
    .sort((a, b) => large(a[0]!) - large(b[0]!) || hard.get(a)! - hard.get(b)! || a[0]!.step.left.sooner.length - b[0]!.step.left.sooner.length || a[0]!.harm - b[0]!.harm);
  const some: Offered[] = [];
  const pick = (l: typeof kinds) => { for (const k of l) { if (some.length === SOME) return; const y = some.some((z) => k.includes(z)) ? undefined : k.slice(0, TRIES).find((z) => right(z.step)); if (y) some.push(y); if (y && l !== kinds) return; } };
  pick(kinds.slice(0, 1).filter((k) => hard.get(k)! < 2));
  if (some[0] && some[0].harm > 0) pick(kinds.slice(1).filter((k) => k[0]!.harm === 0));
  pick(kinds.filter((k) => hard.get(k)! < 2));
  if (some.length === 0) pick(kinds);
  return some.filter((y, i) => i === 0 || !large(y)).map((y) => y.step);
}
/** Of what comes to the same so many are tried. */
const TRIES = 3;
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
    yes = steps(s, x, false).filter((y) => !y.again).slice(0, 2).some((y) => leads(after_(s, y.moves, now.p.name), x, n - 1));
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
/** What is wrong with something that can be said: it forbids what is waited for, does the other one’s work, is at somebody’s expense, or opens more than it closes. */
export type Wrong = 'shuts' | 'gives' | 'hurts' | 'opens';
/** So many things more than after the best of them let in more than they have to. */
const MORE = 2;
const WORST: readonly Wrong[] = ['shuts', 'gives', 'hurts', 'opens'];
export interface Advice {
  /** What leads there. */
  fresh: Step[];
  /** What stops the same thing, and does more than it should: whoever reads the words, and what would have been otherwise yesterday, can tell. */
  wrong: (Step & { is: Wrong })[];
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
function advise(s: Statute, x: Which): Advice {
  const all = steps(s, x);
  const now = missing(s, x);
  const name = s.last.cast[doer(s, x)]?.name ?? '';
  const wide = now && now.laws.length === 0 ? search(s, x, now, [], sweeping(s, now)) : [];
  const said = new Set(all.map((y) => JSON.stringify(y.moves)));
  const right = (y: Step) => leads(after_(s, y.moves, name), x);
  const some = [...all, ...wide.filter((y) => !said.has(JSON.stringify(y.moves)))].filter((y) => !y.again);
  // Where both wait for the same one, what takes most is no use if it leaves them to do it for the other one first.
  const safe = some.filter((y) => !gives(s, x, y) && !vain(now, y));
  const fresh = offered(s, x, safe.length > 0 ? safe : some, right);
  const been = all.filter((y) => y.again).sort(brief).slice(0, 2);
  // Without a line it is only done where no word that is nearest does it.
  const out = all.some((y) => !y.again && right(y)) || s.room < 2 || s.laws.length < 2 ? undefined : sharing(s).find((l) => leads(after_(s, [{ do: 'strike', law: l.id }], name), x));
  return { fresh, wrong: fresh.length > 0 ? snares(s, x, fresh, safe.length > 0 ? some.filter((y) => !safe.includes(y)) : []) : [], been, ...(out && { out }) };
}
/** Whether it forbids what the other one waits for too soon, by what a word means: that is taken back in the evening, with whatever else it had forbidden. What the line itself says stays. */
export const vain = (now: Missing | undefined, { left, moves }: Pick<Step, 'left' | 'moves'>): boolean => moves.some((m) => m.do === 'count' && m.on) && now?.theirs !== undefined && left.theirs === undefined && left.sooner.length > 0;
/** Whether somebody would do it for the other one on the next day, by the board after that. */
const gives = (s: Statute, x: Which, { left: { o } }: Step): boolean => !!s.sides.open!.one && happens(o, wishOf(s.sides.open!, other(x)));
/** The same said so that a line gives up a word for it: another word in the place of one, no hour any more, or no exception. */
function looser(s: Statute, { p }: Missing, way: Way): Move[][] {
  const means = meanings(s);
  return sharing(s).flatMap((l): Move[][] => {
    if (l.must || (s.how === 'names' && !l.names?.includes(p.name))) return [];
    const out = misses(l, way, means);
    const counts = (k: Kind) => count(way[k], l[k], k !== 'why');
    const but = (k: Kind, to: string): Move[] => [...out.filter((j) => j !== k).map(counts), word(l.id, k, to)];
    return [...out.filter((k) => k === 'act' || k === 'thing').map((k) => but(k, way[k])), ...(l.when ? [but('when', '')] : []), ...(l.why ? [but('why', '')] : [])];
  });
}
/** What else would stop what they do now, or would think of first, or would let them do it: one of each kind of what is wrong with it, before there are two of any. Nobody is lost by saying one, so something leads there after that as well. */
function snares(s: Statute, x: Which, right: readonly Step[], more: readonly Step[]): Advice['wrong'] {
  const now = missing(s, x)!;
  const first = now.laws.length > 0 ? undefined : next(now);
  const [name, said, was] = [now.p.name, new Set(right.map((y) => sayStep(s, y))), retold(withAll(s))];
  const tried = new Set(s.sides.open!.tried.map((t) => t.was));
  const theirs = wishOf(s.sides.open!, other(x));
  const goes = was.some((o) => happens(o, theirs));
  const all = (first ? [...closing(s, now, first).filter((e) => e.every((m) => m.do === 'count')), ...looser(s, now, first)] : opening(s, now)).filter((e) => e.length > 0 && e.length < 4);
  // What is a custom has to be minded again before any line can speak of it.
  const custom = s.customs.some((c) => c.act === first?.act);
  // How much is missing after the best of them.
  const least = Math.min(...right.map((y) => y.left.sooner.length));
  const found: Advice['wrong'] = [];
  const look = (moves: Move[], stops = first) => {
    if (moves.some((m, i) => moves.slice(0, i).some((n) => unsays(n, m)))) return;
    const then = taken(s, moves, name);
    const left = then && missing(then, x);
    if (!left || tried.has(markOf(then)) || (stops && !custom && !forbidder(boardOf(then), stops))) return;
    const step = { moves, left, again: false };
    const say = sayStep(s, step);
    if (said.has(say)) return;
    said.add(say);
    const would = wouldStep(s, step);
    const is: Wrong | undefined = first && left.laws.length > 0 && forbidder(boardOf(then), now.way) ? 'shuts' : !goes && would.then.some((o) => happens(o, theirs)) ? 'gives' : hurt(s, step, would).length > 0 ? 'hurts' : (first ? far(left, then) > far(now, s) : left.sooner.length > least + MORE) ? 'opens' : undefined;
    if (is) found.push({ ...step, is });
  };
  // What would do most, if it were not for the other one.
  const [most] = [...more].sort((a, b) => a.left.sooner.length - b.left.sooner.length || brief(a, b));
  if (most) { said.add(sayStep(s, most)); found.push({ ...most, is: 'gives' }); }
  for (const moves of all) look(moves);
  // Everything of one kind with what is waited for among it: the row and the column that have the ring in them.
  if (first) for (const moves of sweeping(s, { ...now, sooner: [...now.sooner, now.way] }, [now.way])) look(moves, now.way);
  if (!first && found.length === 0) for (const { moves } of right) for (const a of s.amends) {
    if (a.on && moves.length < 3 && !moves.some((m) => m.do === 'count' && m.atom === a.atom && m.word === a.word) && now.laws.some((l) => l[kindOf(a.word)] === a.word)) look([...moves, count(a.atom, a.word, false)]);
  }
  // What comes to the same as something else that is offered is no other answer. What can be told in a word comes before what cannot.
  const heard = new Set(right.map((y) => sayComes(comesOfStep(s, x, y))));
  const hard = new Map(found.map((y) => [y, hardness(comesOfStep(s, x, y))]));
  found.sort((a, b) => WORST.indexOf(a.is) - WORST.indexOf(b.is) || brief(a, b));
  const nth = new Map<Wrong, number>();
  const turn = new Map(found.map((y) => { const n = nth.get(y.is) ?? 0; nth.set(y.is, n + 1); return [y, n]; }));
  const some: Advice['wrong'] = [];
  for (const y of found.sort((a, b) => hard.get(a)! - hard.get(b)! || turn.get(a)! - turn.get(b)!)) {
    if (some.length === ALL - right.length) break;
    const come = sayComes(comesOfStep(s, x, y));
    // What takes many words is only worth reading where nothing else is wrong.
    if (heard.has(come) || (hard.get(y)! > 1 && some.length > 0) || !leads(after_(s, y.moves, name), x)) continue;
    heard.add(come);
    some.push(y);
  }
  return some;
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
  if (line?.do === 'word') {
    const [was, is] = [lawOf(s, line.law)!, lawOf(then, line.law)!];
    const gone = KINDS.filter((k) => k !== 'who' && was[k] !== '' && was[k] !== is[k]);
    const counts = moves.flatMap((m) => (m.do === 'count' ? [sayCount(m.atom, m.word, m.on)] : []));
    const rest = { when: was.when === is.when ? '' : is.when, why: was.why === is.why ? '' : is.why };
    // What the line gives up for it is said, and nothing of what stays as it was.
    return [...counts, `“${sayLaw({ ...is, ...rest })}”${beside}${gone.length === 0 ? '' : `, no longer “${gone.map((k) => (k === 'act' ? sayAct(was.act, was.thing) : sayWord(was[k]))).join(' ')}”`}`].join('. ');
  }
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
