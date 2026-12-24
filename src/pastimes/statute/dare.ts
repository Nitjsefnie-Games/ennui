import type { Ctx, DeedSpec, SignalSpec, TaleSpec } from '../../core/types.ts';
import { from, has, yes } from '../tongue.ts';
import { roomFor } from './head.ts';
import { boardOf, edited, forbidders, KEEN, meanings, misses, opener, outcome, sayLaw, sayWay, waysOf, type Board, type Edit, type Law, type Outcome, type Person, type Way } from './law.ts';
import { sharing, valid, type Statute } from './rules.ts';
import { streetOf, thinkable } from './street.ts';
import { QUARRELS } from './stories.ts';
import { speak } from './tongue.ts';
import { cap, kindOf, sayAtom, sayCount } from './words.ts';
import { WANTS } from './wants.ts';

/**
 * Somebody has read a line and says that they will be past it on three mornings of five. They think a little further every night, and the player may say one word each morning. To forbid what they
 * did yesterday comes a day late every time, so what has to be forbidden is what they will think of next. It comes between two quarrels, and what it leaves is of use in the next one.
 */
export interface Dare {
  who: string;
  /** The line that it is about. */
  line: number;
  /** You have shaken hands on it. */
  on: boolean;
  /** The day on which it was said. */
  day: number;
  /** How far they thought when it began, and how much further they think with every night. */
  from: number;
  pace: number;
  /** One for each morning: 1 when they got what they are after, 0 when not. */
  marks: string;
  /** The words that a hand has said since it was last morning, when the last of them was, and how many of all of them were one too many. */
  said: number;
  at: number;
  more: number;
  /** What they last got past with, and that in a sentence, as it was on that morning. */
  last: string;
  did: string;
}
export interface Dares {
  open: Dare | null;
  /** Who owes you a favour, and the day on which somebody can come with such a thing again. */
  owes: string[];
  next: number;
  /** Who it was the last time. */
  was: string;
}
export const noDares = (): Dares => ({ open: null, owes: [], next: 0, was: '' });

/** Whoever has so many mornings first has it. */
export const NEED = 3;
const PACES = [2, 3, 4, 5, 7, 9, 12] as const;
/** Days between two of them, after one that was turned down, and for which it is asked. */
const REST = 1;
const DECLINED = 3;
const ASKED = 3;
/** So many things there have to be that they could think of, and no more, or it is no question or too much of one. */
const LEAST = 2;
const MOST = 8;
/** So many favours are remembered. */
const OWED = 3;

const darer = (s: Statute, d: Dare): Person | undefined => s.cast.find((p) => p.name === d.who);
/** Whether that is going on. */
export const daring = (s: Statute): Dare | undefined => (s.dares.open?.on ? s.dares.open : undefined);

type Idea = { edit: Edit & { do: 'count' }; cost: number };
/** Every word that they could get past the line with, how far out of their way it is, and what would have to be said so that it is of no use to them. The nearest comes first. */
function ideas(s: Statute, law: Law, p: Person, board: Board = s): Idea[] {
  const means = meanings(board);
  const nearest = new Map<string, number>();
  for (const way of waysOf(p.want, p.trait)) {
    if (!thinkable(streetOf(s.street), way, WANTS[p.want]!) || way.why === 'why:asked') continue;
    for (const k of misses(law, way, means)) if (!nearest.has(way[k])) nearest.set(way[k], way.cost);
  }
  return [...nearest].map(([atom, cost]) => { const kind = kindOf(atom); return { cost, edit: { do: 'count' as const, atom, word: law[kind], on: kind !== 'why' } }; }).filter(({ edit }) => edit.atom !== edit.word && valid({ ...s, amends: board.amends } as Statute, edit));
}
/** How far they will have thought by the morning. */
const reach = (d: Dare): number => d.from + d.pace * (d.marks.length + 1 + d.more + Math.max(0, d.said - 1));
/** What they could still think of before it is over, for whoever has to say which of it comes next: in no order that would give it away. */
export function guesses(s: Statute): (Edit & { do: 'count' })[] {
  const d = s.dares.open;
  const [law, p] = d ? [s.laws.find((l) => l.id === d.line), darer(s, d)] : [];
  if (!d || !law || !p) return [];
  const far = d.from + d.pace * (2 * NEED + d.more);
  return ideas(s, law, p).filter((x) => x.cost <= far).map((x) => x.edit).sort((a, b) => (sayCount(a.atom, a.word, a.on) < sayCount(b.atom, b.word, b.on) ? -1 : 1));
}

const got = (o: Outcome): boolean => o.end === 'wrong' || o.end === 'fine' || o.end === 'back';
/** How it goes when nothing is said but the next word every morning, or only ever the last one: the first has to win it, and the second must not. */
function goes(s: Statute, law: Law, p: Person, from: number, pace: number, ahead: boolean): boolean {
  let board: Board = s;
  let [mine, theirs] = [0, 0];
  let did: Way | undefined;
  const { off: _, fest: __, ...day } = s.last;
  for (let n = 1; mine < NEED && theirs < NEED; n++) {
    const all = ideas(s, law, p, board);
    const word = ahead ? all[0]?.edit : all.find((x) => did && did[kindOf(x.edit.atom)] === x.edit.atom)?.edit;
    if (word) board = { ...board, ...edited(boardOf(board), word, 0, s.day) };
    const o = outcome(boardOf(board), { ...day, dark: false, shy: false, keen: false }, { ...p, dares: true, wit: from + pace * n }, s.words);
    did = got(o) ? o.way : undefined;
    if (did) theirs += 1;
    else mine += 1;
  }
  return mine >= NEED;
}
/** What it would be about, if this one were after that: a line that forbids what comes to them first, and a pace at which it can be won by thinking ahead, and not by coming after. */
function fair(s: Statute, p: Person, turn: number): Pick<Dare, 'line' | 'from' | 'pace'> | undefined {
  const board = boardOf(s);
  const ways = waysOf(p.want, p.trait).filter((w) => thinkable(streetOf(s.street), w, WANTS[p.want]!));
  const line = ways[0] && forbidders(board, ways[0], p.name).find((l) => !l.must && l.by === 'you' && sharing(s).includes(l));
  const open = opener(board, p.name);
  const first = line && ways.find((w) => w.why !== 'why:asked' && open(w));
  if (!line || !first) return undefined;
  const from = Math.max(0, first.cost - 1);
  for (const pace of [...PACES.slice(turn), ...PACES.slice(0, turn)]) {
    const n = ideas(s, line, p).filter((x) => x.cost <= from + pace * 2 * NEED).length;
    if (n >= LEAST && n <= MOST && goes(s, line, p, from, pace, true) && !goes(s, line, p, from, pace, false)) return { line: line.id, from, pace };
  }
  return undefined;
}
/** Somebody says that they can get past a line, on a day on which nothing else is the matter. Whoever is after nothing that would do takes something up for it, of what people here are `after`. */
export function challenges(s: Statute, ctx: Ctx, after: readonly string[], turnTo: (p: Person, want: string) => void): boolean {
  if (s.dares.open || s.day < s.dares.next || !s.counts) return false;
  const turned = <T>(all: readonly T[], salt: number): T[] => { const at = ctx.roll(salt, Math.max(1, all.length)); return [...all.slice(at), ...all.slice(0, at)]; };
  const all = turned(s.cast.filter((p) => !WANTS[p.want]!.nice && !WANTS[p.want]!.self && !p.for), 520).sort((a, b) => Number(a.name === s.dares.was) - Number(b.name === s.dares.was));
  const some = [...all.map((p) => ({ p, want: p.want })), ...turned(after, 522).flatMap((want) => all.slice(0, 2).map((p) => ({ p, want })))];
  for (const { p, want } of some) {
    const is = fair(s, { ...p, want }, ctx.roll(521, PACES.length));
    if (!is) continue;
    if (want !== p.want) turnTo(p, want);
    p.dares = true;
    s.dares.open = { who: p.name, ...is, on: false, day: s.day, marks: '', said: 0, at: 0, more: 0, last: '', did: '' };
    ctx.first('rule', 'dare');
    speak(s, ctx, 'dares', 12, { who: p.name, law: sayLaw(s.laws.find((l) => l.id === is.line)!) });
    ctx.signal('dared', p.name);
    return true;
  }
  // Where nobody has anything to try there is nothing to wait for either.
  s.sides.next = Math.min(s.sides.next, s.day + 1);
  return false;
}
/** A hand says something about the board. The first word of a morning is free. */
export function overhears(s: Statute, ctx: Ctx) {
  const d = daring(s);
  if (d && ctx.habit === 0 && d.at !== ctx.now) [d.at, d.said] = [ctx.now, d.said + 1];
}
/** The night before a day: whoever has said so thinks as far as they can, and nobody further than that while nobody looks. */
export function thinksOn(s: Statute, keen: boolean) {
  const d = s.dares.open;
  const p = d && darer(s, d);
  if (p) p.wit = Math.max(0, (d.on ? reach(d) : d.from) - (keen ? KEEN : 0));
}
function over(s: Statute, rest: number) {
  for (const p of s.cast) delete p.dares;
  s.dares = { ...s.dares, open: null, next: s.day + rest, was: s.dares.open!.who };
}
/** Whoever owes you a favour and could do it now: nobody does one for themselves. */
export const owing = (s: Statute): string | undefined => { const q = s.sides.open; return q?.mine && !q.asked && !q.put && q.help?.x !== q.mine ? s.dares.owes.find((name) => name !== q.a.who && name !== q.b.who) : undefined; };
/** Whether anybody will ever wait for a favour again: once every two of them have what they wanted, both of them and for good, nobody does. */
export const useful = (s: Statute): boolean => Object.keys(QUARRELS).some((key) => s.sides.ends[key]?.how !== 'both');
/** A day has been lived. `seen` says that somebody was there. Where nobody waits for a favour whoever has lost mends their ways, as they had staked: `mends` gives them something else to want. */
export function settlesDare(s: Statute, ctx: Ctx, all: readonly Outcome[], seen: boolean, mends: (p: Person) => void) {
  const d = s.dares.open;
  if (!d) return;
  const law = s.laws.find((l) => l.id === d.line);
  const i = s.last.cast.findIndex((p) => p.name === d.who);
  if (!law || i < 0) {
    over(s, REST);
    if (d.on) speak(s, ctx, 'dare-off', 8, { who: d.who });
    return;
  }
  // Nobody forgets a line that somebody is standing before.
  law.used = s.day;
  if (!seen) { if (!d.on) d.day = s.day; return; }
  if (!d.on) { if (s.day - d.day > ASKED) over(s, DECLINED); return; }
  const o = all[i]!;
  const past = got(o);
  Object.assign(d, { more: d.more + Math.max(0, d.said - 1), said: 0, marks: d.marks + Number(past), ...(past && { last: o.way.act, did: sayWay(s.last.cast[i]!, o.way) }) });
  const n = [...d.marks].filter((m) => m === String(Number(past))).length;
  if (n < NEED) { if (!past) speak(s, ctx, 'dare-held', 6, { who: d.who, n }); return; }
  over(s, REST);
  ctx.first('rule', past ? 'dare-lost' : 'dare-won');
  if (!past && !useful(s)) {
    mends(darer(s, d)!);
    speak(s, ctx, 'dare-mends', 14, { who: d.who });
    return;
  }
  if (!past) {
    s.dares.owes = [...s.dares.owes, d.who].slice(-OWED);
    speak(s, ctx, 'dare-won', 14, { who: d.who });
    return;
  }
  // One cannot well mind something that everybody has clapped for.
  const has = s.customs.some((c) => c.act === d.last);
  const [gone] = !has && s.customs.length >= roomFor(s) ? s.customs : [];
  if (!has) s.customs = [...s.customs.filter((c) => c !== gone), { act: d.last, at: s.time }];
  speak(s, ctx, 'dare-lost', 14, { who: d.who, act: sayAtom(d.last), ...yes({ gone: gone && sayAtom(gone.act) }) });
}

export const dareSignals: Readonly<Record<string, SignalSpec>> = {
  dared: { say: 'somebody says that they can get past a line', once: true, quiet: true },
};
const ANSWERS = [{ value: 'yes', say: 'that they may try' }, { value: 'no', say: 'that it is not the day for it' }];
export const dareDeeds = (hold: (s: Statute, ctx: Ctx) => void): Readonly<Record<string, DeedSpec<Statute>>> => ({
  dare: {
    say: 'tell whoever says that they can get past a line {what}', chore: 'answering whoever dares you', answers: 'dared', light: true,
    called: ({ what }) => (what === 'no' ? 'take up no dare' : 'take up every dare'),
    slots: [{ name: 'what', options: (s, forHabit) => (forHabit || (s.dares.open && !s.dares.open.on) ? ANSWERS : []) }],
    can: (s, { what }) => !!s.dares.open && !s.dares.open.on && (what === 'yes' || what === 'no'),
    because: (s) => (s.dares.open ? 'you had shaken hands on it already' : 'nobody had said that they could'),
    act(s, { what }, ctx) {
      const d = s.dares.open!;
      hold(s, ctx);
      if (what === 'no') {
        over(s, DECLINED);
        // Then somebody else has the days.
        s.sides.next = Math.min(s.sides.next, s.day + 1);
      } else [d.on, d.said] = [true, 0];
      speak(s, ctx, what === 'no' ? 'dare-no' : 'dare-on', 6, { who: d.who });
      return true;
    },
  },
  favour: {
    say: 'call in a favour for the one whose side you have taken', answers: 'astray', light: true,
    can: (s) => owing(s) !== undefined,
    because: (s) => (!s.sides.open?.mine ? 'you were on nobody’s side' : s.sides.open.asked ? 'you had asked for one already, and one does not ask twice' : 'nobody owed you a favour'),
    act(s, _, ctx) {
      const q = s.sides.open!;
      const who = owing(s)!;
      s.dares.owes = s.dares.owes.toSpliced(s.dares.owes.indexOf(who), 1);
      // Theirs is put off by it: there is one evening, and everybody goes to look.
      Object.assign(q, { help: { x: q.mine, who, yours: true }, asked: true });
      hold(s, ctx);
      ctx.first('rule', 'favour');
      return true;
    },
  },
});

export const dareTales: Readonly<Record<string, TaleSpec<Statute>>> = {
  dares: { many: 'dares', stays: (s) => !!s.dares.open && !s.dares.open.on, help: (s) => (s.dares.open && !s.dares.open.on ? '' : undefined), say: [
    (d) => `${d.who} has read “${d.law}” for a long time, and has then looked at you. “Three mornings of five,” says ${d.who}, “whatever you write there.” It sounded quite friendly.`,
    (d) => `“That one,” says ${d.who}, and points: “${d.law}.” It can be got past on three mornings of five, says ${d.who}. Somebody has gone to fetch chairs for those who would like to watch.`,
    (d) => `${d.who} has rolled up both sleeves before “${d.law}”, and has asked whether you are doing anything for the next few mornings.`,
    (d) => `There is money on it already, and it is about “${d.law}”. ${d.who} says three mornings of five. The goat has put down a button.`,
    from(3, (d) => `“${d.law},” reads ${d.who}, aloud, and laughs, and then waits until you have asked why.`),
  ] },
  'dare-on': { many: 'dares that you took up', say: [
    (d) => `You have shaken hands on it. ${d.who} has counted the fingers afterwards, and was fair enough to count yours.`,
    (d) => `You have said that ${d.who} may try. ${d.who} has gone home to think, and can be heard doing it.`,
    (d) => `It is settled, and everybody has said what they would do in your place. They do not agree, and ${d.who} has written all of it down.`,
  ] },
  'dare-no': { many: 'dares that you turned down', say: [
    (d) => `Not today, you have said. ${d.who} rolls both sleeves down again, one after the other, so that everybody can see.`,
    (d) => `You have other things to do. ${d.who} understands that. ${d.who} has told everybody how well.`,
  ] },
  'dare-off': { many: 'dares that came to nothing', say: [
    (d) => `The line is gone from the board, so there is nothing to get past. ${d.who} had trained for it.`,
    (d) => `${d.who} came out ready for anything, and the line was not there any more. It has been agreed that this was not nice of it.`,
  ] },
  'dare-held': { many: 'mornings on which nobody got past you', say: [
    (d) => `${d.who} came out this morning with a plan, read the board, and has gone back in for another one.`,
    (d) => `You had thought of it before ${d.who} had. ${d.who} stands before the word and breathes on it, to see whether it is dry.`,
    (d) => `${d.who} has had turnips, with great concentration.`,
    (d) => `Nothing today, says ${d.who}, and that this was how it was meant to go.`,
    (d) => `${d.who} has read it from the left, and then from the right. A good many have come to watch, and somebody has sold them turnips.`,
    (d) => `“Who told you?” ${d.who} has asked. Nobody had. It was written all over ${d.who}.`,
    from(6, (d) => `${d.who} had it all worked out by midnight, and had told nobody but the goat. The goat will not look at anybody.`),
  ] },
  'dare-won': { better: 'more', many: 'dares that you won', say: [
    (d) => `Three of the mornings are yours. ${d.who} has shaken your hand, and owes you a favour, and has had that written down by somebody with a good hand.`,
    (d) => `${d.who} has lost, and says that it was close, and shows with two fingers how close. You have a favour owing. Between the fingers there is room for a goose.`,
    (d) => `“A favour, then,” says ${d.who}. “It will have to be a small one.” Then ${d.who} has asked what you do all day, to know such things.`,
  ] },
  'dare-mends': { better: 'more', many: 'people who have mended their ways', say: [
    (d) => `That was your third morning. ${d.who} had said what would happen then, and is a person of principle: from today ${d.who} means no harm to anybody. It suits them badly.`,
    (d) => `${d.who} has lost, and has mended their ways before lunch. Somebody has asked whether it hurts.`,
    (d) => `You were ahead three times, and ${d.who} has gone over to those who mean no harm. They have moved up a little on the bench, and are holding on to their things.`,
  ] },
  'dare-lost': { bad: true, many: 'dares that you lost', say: [
    (d) => `${d.who} has got past you for the third time, and has bowed. They clapped, all of them, and so nobody can very well mind ${d.act} any more.${gone(d.gone)}`,
    (d) => `That was three. ${d.who} was carried round the board, twice, and set down where it had begun. Since then nobody minds ${d.act}.${d.gone ? ` They have had enough of ${d.gone}, for that.` : ''}`,
    (d) => `${d.who} has won, and would like it to be remembered. It is to be ${d.act}: nobody minds that from today.${d.gone ? ` It has been put where ${d.gone} was, and one does not do that any more.` : ''}`,
  ] },
  favour: { many: 'favours', say: [
    (d) => `${d.what}. It was for ${d.w}, and nobody had to. It was a favour, and no law has anything to say to those.`,
    has('yours', (d) => `${d.who} owed you one. ${d.what}, and has looked at you over one shoulder, to see whether that was it.`),
    has('yours', (d) => `${d.what}, because you had asked. ${d.who} says that you are even now, and has walked home rather lightly.`),
    (d) => `${d.w} has gone from door to door, and at the last one somebody has said, “Oh, very well.” ${d.what}.`,
    (d) => `${d.what}. ${d.w} had only asked whether it was very difficult.`,
  ] },
};
const gone = (x: unknown): string => (x ? ` ${cap(String(x))} is minded again. There were only so many hands to clap with.` : '');
