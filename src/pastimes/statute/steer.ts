import { boardOf, countsAs, edited, excusing, forbidder, outcome, waysOf, type Board, type Edit, type Way } from './law.ts';
import { doer, wishOf, type Which } from './sides.ts';
import { free, nearly, type Statute } from './rules.ts';
import { fits, streetOf, thinkable } from './street.ts';
import { WANTS } from './wants.ts';
import { kindOf, KINDS } from './words.ts';

/** For the boredom test alone: what somebody would change who has worked out how to get one of two people what they wait for. */
const DEEP = 6;
const WIDE = 5;
/** The changes after which whoever it takes has nothing nearer left than what is waited for, or nothing where none were found. */
export function steer(s: Statute, x: Which, deep = DEEP, wide = WIDE): Edit[] {
  const i = doer(s, x);
  const q = s.sides.open;
  if (!q || i < 0 || s.last.still || s.last.fest) return [];
  const p = s.last.cast[i]!;
  const street = streetOf(s.street);
  const wish = wishOf(q, x);
  // Whoever has not thought of it yet will.
  const all = waysOf(p.want, p.trait).filter((w) => WANTS[p.want]!.nice || thinkable(street, w));
  const at = all.findIndex((w) => fits(wish, w));
  if (at < 0) return [];
  const nearer = all.slice(0, at).filter((w) => !fits(wish, w));
  const goal = all.slice(at).filter((w) => fits(wish, w)).slice(0, 1)[0]!;
  const mine = (b: Board) => b.laws.filter((l) => l.by === 'you' && !l.must);
  const rate = (b: Board) => {
    const open = nearer.filter((w) => !forbidder(b, w));
    const others = s.last.cast.reduce((n, o, j) => { if (j === i) return n; const { end } = outcome(b, s.last, o, s.words); return n + Number(end === 'wrong' || end === 'without' || end === 'stuck'); }, 0);
    return { open, shut: forbidder(b, goal), n: open.length * 10 + (forbidder(b, goal) ? 25 : 0) + others };
  };
  type Node = { board: Board; edits: Edit[]; room: number; laws: number; r: ReturnType<typeof rate> };
  const count = (atom: string, word: string, on: boolean): Edit => ({ do: 'count', atom, word, on });
  const apply = (from: Node, edits: Edit[]): Node => {
    let { board, room, laws } = from;
    for (const e of edits) {
      board = edited(board, e, PLANNED + laws, s.day);
      if (e.do === 'law') laws += 1;
      if (e.do === 'law') room -= 1;
      if (e.do === 'strike') room += 1;
    }
    return { board, room, laws, edits: [...from.edits, ...edits], r: rate(board) };
  };
  const moves = (n: Node): Edit[][] => {
    const out: Edit[][] = [];
    if (n.r.shut) for (const a of wish) { const word = n.r.shut[kindOf(a)]; if (word && word !== a && (countsAs(n.board, word).includes(a) || nearly(n.board, word, a))) out.push([count(a, word, false)]); }
    if (n.r.shut && n.r.shut.when === '' && s.can.when) for (const to of ['when:night', 'when:day', 'when:dusk', 'when:dawn']) if (to !== goal.when) out.push([{ do: 'word', law: n.r.shut.id, kind: 'when', to }]);
    if (n.r.shut?.by === 'you') out.push([{ do: 'strike', law: n.r.shut.id }]);
    const [w] = n.r.open;
    if (w) {
      for (const l of excusing(n.board, w)) out.push([{ do: 'word', law: l.id, kind: 'why', to: '' }]);
      for (const l of mine(n.board)) out.push(KINDS.flatMap((k) => (k === 'why' || l[k] === '' || countsAs(n.board, l[k]).includes(w[k]) ? [] : [count(w[k], l[k], true)])));
      for (const l of mine(n.board)) if (l.when === '' && s.can.when) out.push([{ do: 'word', law: l.id, kind: 'when', to: w.when }, ...KINDS.flatMap((k) => (k === 'why' || k === 'when' || countsAs(n.board, l[k]).includes(w[k]) ? [] : [count(w[k], l[k], true)]))]);
      const law = (way: Way, when: string): Edit => ({ do: 'law', law: { must: false, who: way.who, act: way.act, thing: way.thing, when, why: '' } });
      if (n.room > 0) out.push([law(w, '')], ...(s.can.when ? [[law(w, w.when)]] : []));
      else for (const l of mine(n.board)) out.push([{ do: 'strike', law: l.id }, law(w, s.can.when ? w.when : '')]);
    }
    return out.filter((e) => e.length > 0);
  };
  // What is a custom has to be minded again first, which is another deed.
  const { customs: _, ...board } = boardOf(s);
  const first: Node = { board, edits: [], room: free(s), laws: 0, r: rate(board) };
  let beam = [first];
  for (let turn = 0; turn < deep; turn++) {
    const won = beam.find((n) => !n.r.shut && n.r.open.length === 0);
    if (won) return won.edits;
    const seen = new Set<string>();
    beam = beam.flatMap((n) => moves(n).map((m) => apply(n, m))).filter((n) => { const id = JSON.stringify([n.board.laws.map((l) => [l.act, l.thing, l.when, l.why]), n.board.amends.map((a) => `${a.word}${a.atom}${a.on}`).sort()]); return !seen.has(id) && !!seen.add(id); }).sort((a, b) => a.r.n + a.edits.length - b.r.n - b.edits.length).slice(0, wide);
  }
  return beam.find((n) => !n.r.shut && n.r.open.length === 0)?.edits ?? [];
}

/** Lines that are only thought of are counted from here. */
const PLANNED = 9000;
/** What is still to be changed on the day it was last thought about, and which line of the board each line became that was only thought of. */
let plan: { id: string; left: Edit[]; lines: Map<number, number> } | undefined;
/** A line is written first and is told its hour after that, as by hand. */
function spelt(edits: readonly Edit[]): Edit[] {
  let n = 0;
  return edits.flatMap((e): Edit[] => {
    if (e.do !== 'law') return [e];
    const law = PLANNED + n++;
    return e.law.when ? [{ do: 'law', law: { ...e.law, when: '' } }, { do: 'word', law, kind: 'when', to: e.law.when }] : [e];
  });
}
/** The next of those changes. They are thought of once a day, and then made one after the other. */
export function steers(s: Statute, x: Which): Edit | undefined {
  const id = JSON.stringify([x, s.sides.open, s.day, s.last.cast]);
  if (plan?.id !== id) plan = { id, lines: new Map(), left: spelt(steer(s, x)) };
  const edit = plan.left.shift();
  if (edit?.do === 'word' || edit?.do === 'strike') return { ...edit, law: plan.lines.get(edit.law) ?? edit.law };
  if (edit?.do === 'law') plan.lines.set(PLANNED + plan.lines.size, s.nextLaw);
  return edit;
}
