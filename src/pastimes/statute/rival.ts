import { mix } from '../../core/rand.ts';
import type { Ctx, DeedSpec, TaleSpec } from '../../core/types.ts';
import { ALONE } from '../tongue.ts';
import { boardOf, countsAs, edited, harms, meanings, MOST, opener, outcome, sayLaw, wayOf, waysOf, type Edit, type Law, type Way } from './law.ts';
import { hurt, taken, type Move, type Step } from './near.ts';
import { lawOf, learn, retold, type Statute } from './rules.ts';
import { brinks, costs, doer, goal, leaves, LINE, missing, other, STEPS, storyOf, walled, wishOf, type Which } from './sides.ts';
import { fits, streetOf, thinkable } from './street.ts';
import { WANTS } from './wants.ts';
import { speak } from './tongue.ts';
import { isCoined, kindOf, sayAtom, sayCount, type Kind } from './words.ts';

/**
 * In two of three quarrels after the first the one whose side you have not taken has chalk as well. Once yours has got something they write a line against the next of it, which is theirs: nobody else can change it or
 * strike it out. In the one it says that nobody may, and in the other that everybody has to do something else first, which keeps people from anything of their own. It is kept to the letter,
 * and what a word means is for you to say. So it can be made to speak of something else, for a day. They come by every evening, set right what they find, and leave a
 * finger on it. Or they can be let have something for it. While nobody looks they have nobody to write it for.
 */
export interface Chalk {
  /** Their line, or 0 while there is none, and against whom it was written, and how much that one had got by then. */
  line: number;
  at: number;
  who?: Which;
  /** It says that everybody has to, and what they have had everybody do already. */
  must?: true;
  had: string[];
  /** The word of it that they have a finger on. They have the chalk in the other hand. */
  held?: Kind;
  /** The last few things that they have said the word does not mean, whoever says it. */
  no: string[];
  /** They have been let have something, once, and how much yours had got by then: they write nothing more against the next of it. */
  let?: number;
}
export const noChalk = (must: boolean): Chalk => ({ line: 0, at: 0, no: [], had: [], ...(must && { must }) });
/** So many of those they remember: there are not many things that nobody minds. */
const RECALLS = 3;
/** What a line of theirs can be made to say something else by. */
const WORDS = ['act', 'thing'] as const;

export const theirLine = (s: Statute): Law | undefined => { const c = s.sides.open?.chalk; return c?.line ? lawOf(s, c.line) : undefined; };
/** Every line but that one: what is said of the board as a whole is said of these. */
export const ours = (s: Statute): Law[] => { const c = s.sides.open?.chalk; return c?.line ? s.laws.filter((l) => l.id !== c.line) : s.laws; };
/** Whether a change is one that they do not let anybody make: to their line itself, to the word of it that they have a finger on, or back to what they have said no to. */
export function guarded(s: Statute, e: Edit): boolean {
  const [c, law] = [s.sides.open?.chalk, theirLine(s)];
  if (!c || !law || e.do === 'law') return false;
  if (e.do !== 'count') return e.law === c.line;
  return e.on ? e.word === law.thing && c.no.includes(e.atom) : e.atom === e.word && !!c.held && law[c.held] === e.word;
}
/** Whether a word on their line does not mean itself. */
const turnedOf = (s: Statute, law: Law): Kind[] => WORDS.filter((k) => !meanings(s)(law[k], law[k]));
/** Whether it does not keep yours from anything as it is. */
function idle(s: Statute, law: Law): boolean {
  if (!law.must) return turnedOf(s, law).length > 0;
  const { mine } = s.sides.open ?? {};
  const p = mine ? s.last.cast[doer(s, mine)] : undefined;
  const { off: _, ...day } = s.last;
  const o = p && !s.last.still && !s.last.fest ? outcome(boardOf(s), day, { ...p, wit: MOST }, s.words) : undefined;
  return !!o && !(o.law === law.id && (o.made || o.end === 'stuck'));
}
/** A word means itself again. */
function rights(s: Statute, word: string) {
  s.amends = s.amends.filter((a) => a.word !== word || a.atom !== word);
  s.asis = false;
}
/** The word of it that does not mean what they have written, and what it means instead. `vain` says that everybody has to do something all the same that somebody minds. */
export function bent(s: Statute): { word: string; as: string; vain?: true } | undefined {
  const law = theirLine(s);
  if (!law || !(idle(s, law) || turnedOf(s, law).length > 0)) return undefined;
  const word = law[turnedOf(s, law)[0] ?? 'thing'];
  return { word, as: s.amends.findLast((a) => a.word === word && a.on)?.atom ?? '', ...(!idle(s, law) && { vain: true }) };
}
/** Their line goes, and its words mean themselves again. What else they have come to mean stays, as everything does that is said. */
export function rubs(s: Statute) {
  const [c, law] = [s.sides.open?.chalk, theirLine(s)];
  if (c && law) {
    for (const k of turnedOf(s, law)) rights(s, law[k]);
    s.laws = s.laws.filter((l) => l !== law);
    s.asis = false;
  }
  if (c) c.line = 0;
}
/** What everybody could have to do that keeps whoever it is from anything else: something that somebody is the worse for, and that no line forbids. What they are after themselves comes first. It is a thing
 * whose word still means one thing, since they would like to be understood, and that no other line speaks of, nor is likely to: not what yours is about. */
function chore(s: Statute, ctx: Ctx, mine: Which): Pick<Law, 'act' | 'thing'> | undefined {
  const q = s.sides.open!;
  const open = opener(boardOf(s), '');
  const plain = (w: Way) => w.who === 'who:grown' && w.when === 'when:day' && w.why === 'why:none';
  const [theirs, own] = [storyOf(q, other(mine)).theme, storyOf(q, mine).theme];
  const taken = new Set([...ours(s).map((l) => l.thing), ...Object.keys(WANTS[own]!.thing).map((k) => `thing:${k}`)]);
  const more = Object.keys(WANTS).filter((k) => !WANTS[k]!.nice && !WANTS[k]!.self && k !== own && k !== theirs);
  const from = ctx.roll(540, more.length);
  for (const theme of [theirs, ...more.slice(from), ...more.slice(0, from)]) {
    const all = waysOf(theme, '').filter((w) => plain(w) && harms(w) && !q.chalk!.had.includes(w.act) && !taken.has(w.thing) && countsAs(s, w.thing).length === 1 && open(w) && !s.customs.some((c) => c.act === w.act) && !streetOf(s.street).kind.has(w.thing) && !fits(wishOf(q, mine), w) && s.words.includes(w.act) && s.words.includes(w.thing));
    if (all.length > 0) return all[ctx.roll(541, Math.min(all.length, FEW))];
  }
  return undefined;
}
/** Whether somebody looks at that page, whom they could write it for. */
export const watched = (ctx: Ctx): boolean => ctx.looked && ctx.now - ctx.here <= ALONE;
/** They write a line against the next thing that yours waits for, where there is none that is about it, or none any more. */
export function chalks(s: Statute, ctx: Ctx) {
  const q = s.sides.open;
  const c = q?.chalk;
  if (!q || !c) return;
  const { mine } = q;
  const waits = mine && watched(ctx) && q[mine].step > 0 && q[mine].step < STEPS && c.let !== q[mine].step && !(s.end > 0 && s.end < 7) && !s.last.still;
  const law = theirLine(s);
  // Whoever it is about has to be on it.
  const names = s.how !== 'names' ? {} : { names: (c.must ? s.cast : s.cast.filter((p) => p.for === mine)).map((p) => p.name) };
  if (waits && law && c.at === q[mine].step && c.who === mine) {
    // Nobody forgets a line that they are standing before.
    s.laws = s.laws.map((l) => (l === law ? { ...l, used: s.day, ...names } : l));
    return;
  }
  rubs(s);
  const must = !!c.must && waits ? chore(s, ctx, mine) : undefined;
  const way = waits ? must ?? goal(s, mine) : undefined;
  if (!waits || !way) return;
  [c.line, c.at, c.who] = [s.nextLaw++, q[mine].step, mine];
  if (must) { c.had = [...c.had, must.act]; delete c.held; }
  s.laws = [...s.laws, { id: c.line, must: !!must, who: 'who:grown', act: way.act, thing: way.thing, when: '', why: '', by: 'them', made: s.day, used: s.day, ...names }];
  s.asis = false;
  ctx.first('rule', must ? 'chalk-must' : 'chalk');
  speak(s, ctx, must ? 'bidden' : 'chalked', 11, { r: q[other(mine)].who, o: q[mine].who, law: sayLaw(theirLine(s)!) });
}
/** Everybody has had to do it, and nobody has done anything else. */
export function keptBusy(s: Statute, ctx: Ctx) {
  const [q, law] = [s.sides.open, theirLine(s)];
  if (!q?.mine || !law) return;
  ctx.first('failure', 'kept-busy');
  speak(s, ctx, 'obeyed', 7, { r: q[other(q.mine)].who, o: q[q.mine].who, law: sayLaw(law) });
}
/** It is evening, and they come by, and set right what does not say what they have written. */
export function comesBy(s: Statute, ctx: Ctx) {
  const q = s.sides.open;
  const [c, law] = [q?.chalk, theirLine(s)];
  if (!q?.mine || !c || !law || !bent(s)) return;
  const r = q[other(q.mine)].who;
  const [k] = turnedOf(s, law);
  for (const w of turnedOf(s, law)) rights(s, law[w]);
  if (!law.must) {
    c.held = k!;
    speak(s, ctx, 'righted', 8, { r, what: sayCount(law[k!], law[k!], true) });
    return;
  }
  // Whatever it was that nobody minded doing it to is not that any more.
  const was = s.amends.findLast((a) => a.word === law.thing && a.on);
  if (!was) return;
  c.no = [...c.no, was.atom].slice(-RECALLS);
  s.amends = s.amends.filter((a) => a.word !== law.thing || !a.on);
  s.asis = false;
  speak(s, ctx, 'righted', 8, { r, what: sayCount(was.atom, law.thing, false) });
}
/**
 * Where both of them wait for one and the same person the other one has no chalk, but a sponge: in the evening they take back a word that keeps that one from doing it for them, the last one that was said, where that would come before what yours waits
 * for. So to forbid it holds for a day, and whatever else that word had forbidden comes back with it. What comes sooner than that is what is in their way, and in yours.
 */
export function takesBack(s: Statute, ctx: Ctx) {
  const q = s.sides.open;
  const now = q?.one && q.mine && watched(ctx) ? missing(s, q.mine) : undefined;
  if (!q || !now || now.theirs !== undefined) return;
  const [y, street] = [other(q.mine as Which), streetOf(s.street)];
  const mine = goal(s, q.mine as Which);
  const theirs = waysOf(now.p.want, now.p.trait).filter((w) => (!mine || w.cost < mine.cost) && fits(wishOf(q, y), w) && thinkable(street, w, WANTS[now.p.want]!)).slice(0, FEW);
  for (const a of s.amends.toReversed()) {
    if (!a.on || !theirs.some((w) => w[kindOf(a.atom)] === a.atom)) continue;
    const board = edited(s, { do: 'count', atom: a.atom, word: a.word, on: false }, 0, s.day);
    const open = opener(boardOf({ ...s, ...board }), now.p.name);
    if (!theirs.some((w) => open(w))) continue;
    [s.amends, s.asis] = [board.amends, false];
    // Whoever says it again tomorrow has not come back to a board that was of no use.
    q.tried = [];
    ctx.first('rule', 'sponge');
    speak(s, ctx, 'sponged', 9, { r: q[y].who, what: sayCount(a.atom, a.word, false), p: now.p.name });
    return;
  }
}
/** Yours has got the next of it, although a line of theirs said that nobody may. */
export function outread(s: Statute, ctx: Ctx, x: Which) {
  const [q, law] = [s.sides.open!, theirLine(s)];
  if (!law || x !== q.mine || !idle(s, law)) return;
  // They know that trick by now, and are not going to have it played on the next line.
  const [k] = turnedOf(s, law);
  if (law.must) q.chalk!.no = [...q.chalk!.no, bent(s)!.as].slice(-RECALLS);
  else if (k) q.chalk!.held = k;
  ctx.first('rule', 'outread');
  speak(s, ctx, law.must ? 'outdone' : 'outread', 11, { r: q[other(x)].who, law: sayLaw(law), p: s.last.cast[doer(s, x)]?.name ?? 'Somebody' });
}

export interface Turn extends Step { word: Kind; to: string }
/** The word means that, and not itself any more, nor what else it had been made to mean where everybody has to do it to the least of all that counts. */
const movesOf = (s: Statute, word: string, to: string): Move[] => {
  const means = meanings(s);
  const others = theirLine(s)?.must ? countsAs(s, word).filter((a) => a !== to && a !== word) : [];
  return [...(means(word, to) ? [] : [{ do: 'count' as const, atom: to, word, on: true }]), ...[...others, ...(means(word, word) ? [word] : [])].map((atom) => ({ do: 'count' as const, atom, word, on: false }))];
};
/** “A letter is a bed, and a bed is not.” */
export const sayTurn = (s: Statute, { word, to }: Pick<Turn, 'word' | 'to'>): string => { const it = theirLine(s)![word]; return `${sayCount(to, it, true)}, and ${sayAtom(it)} is not`; };
/** Whether what everybody has to do could be that, and nobody would mind it, or not. */
const mild = (s: Statute, law: Law, thing: string): boolean => !harms(wayOf(`who:grown ${law.act} ${thing} when:day why:none`)) || streetOf(s.street).kind.has(thing);
/** Whether a word of their line can be made to mean something else instead. */
function turns(s: Statute, word: string, to: string): word is (typeof WORDS)[number] {
  const law = theirLine(s);
  const k = word as Kind;
  return !!law && WORDS.includes(k as 'act') && (law.must ? !idle(s, law) && !meanings(s)(law[k], to) : !turnedOf(s, law).includes(k)) && kindOf(to) === k && to !== law[k] && !isCoined(to) && (s.words.includes(to) || (law.must && k === 'thing' && mild(s, law, to))) && movesOf(s, law[k], to).every((m) => !guarded(s, m as Edit));
}
const lot = (x: string, n: number): number => [...x].reduce((m, c) => mix(m, c.charCodeAt(0)), n);
/** So many words are tried for each of theirs, and so many are offered. */
const [TRIED, OFFERED, FEW] = [10, 3, 4];
/** What belongs to nobody, whether or not anybody has thought of it yet. */
const PLAIN = ['thing:stone', 'thing:cradle', 'thing:bench', 'thing:trough', 'thing:river'];
let latest: { id: string; all: Turn[] } | undefined;
/**
 * What their line could be made to speak of instead, the best of it first: what lets in least of what would come sooner, and nobody is the worse for. One for each word of it, and then one that costs somebody
 * something. Where everybody has to do it, it has to be something that nobody minds, so then it is about the thing, and one of them is something that somebody does mind.
 */
export function turnings(s: Statute): Turn[] {
  const [q, law] = [s.sides.open, theirLine(s)];
  const x = q?.mine;
  if (!q || !x || !law) return [];
  const id = JSON.stringify([s.laws, s.amends, s.customs, s.last, s.how, s.street, s.words.length, q]);
  if (latest?.id === id) return latest.all;
  const now = missing(s, x);
  const did = retold(s);
  const wish = wishOf(q, x);
  // It is another one each time that would do, or nobody would have to think about it twice.
  const mixed = (all: string[]) => [...all].sort((a, b) => lot(a, law.id) - lot(b, law.id));
  const from = (word: 'act' | 'thing'): string[] => (law.must ? [...mixed(PLAIN.filter((a) => mild(s, law, a))), ...mixed(s.words.filter((a) => kindOf(a) === 'thing' && a !== 'thing:word' && !mild(s, law, a))).slice(0, FEW)] : [...now!.sooner.map((w) => w[word]), ...did.map((o) => o.way[word]), ...s.words.filter((a) => kindOf(a) === word)]);
  const all = !now ? [] : (law.must ? ['thing' as const] : WORDS).flatMap((word) => [...new Set(from(word))]
    .filter((to) => !wish.includes(to) && turns(s, word, to)).slice(0, TRIED).flatMap((to): (Turn & { harm: number })[] => {
      const moves = movesOf(s, law[word], to);
      const then = taken(s.words.includes(to) ? s : { ...s, words: [...s.words, to] }, moves, now.p.name);
      const left = then && missing(then, x);
      return left && (law.must || !walled(left)) ? [{ word, to, moves, left, again: false, harm: hurt(s, { moves, left }).length }] : [];
    }));
  const far = (t: Turn) => t.left.sooner.length + LINE * (t.left.laws.length + 2 * Number(walled(t.left)));
  all.sort((a, b) => far(a) - far(b) || a.harm - b.harm);
  const some = law.must ? [...all.filter((t) => !walled(t.left)).slice(0, 1), ...all.filter((t) => walled(t.left)).slice(0, 2)] : WORDS.flatMap((word) => all.find((t) => t.word === word) ?? []);
  const rest = all.filter((t) => !some.includes(t));
  latest = { id, all: [...some, ...[rest.find((t) => t.harm > 0) ?? rest[0]].flatMap((t) => t ?? [])].slice(0, OFFERED).sort((a, b) => far(a) - far(b)) };
  return latest.all;
}
/** Whether they would wipe it out for the next thing that they wait for themselves: once, and not for the last. */
export function deals(s: Statute): boolean {
  const q = s.sides.open;
  const y = q?.mine ? other(q.mine) : undefined;
  return !!q && !!y && !!theirLine(s) && q.chalk!.let === undefined && q[y].step < STEPS - 1 && q.help?.x !== y;
}

const FREE = '@free';
const BEST = '@best';
const SAY: Readonly<Record<string, string>> = { act: 'what nobody may do', thing: 'what it is done to' };
/** What a card or a hand means: a word of their line, and what it is to mean instead. */
function meant(s: Statute, { word = '', to = '' }: Readonly<Record<string, string>>): Pick<Turn, 'word' | 'to'> | undefined {
  if (word !== FREE && to !== BEST) return turns(s, word, to) ? { word, to } : undefined;
  return turnings(s).find((t) => (word === FREE || t.word === word) && (to === BEST || t.to === to));
}
const NONE = 'there was no line of the other one’s';
export const rivalDeeds = (hold: (s: Statute, ctx: Ctx) => void): Readonly<Record<string, DeedSpec<Statute>>> => ({
  turn: {
    say: 'have {word} in the line of the other one mean {to} instead', chore: 'turning the words of somebody else', answers: 'astray', light: true, needs: (s) => theirLine(s) !== undefined,
    called: () => 'have the other one’s line mean something else',
    comes: () => ['outread', 'outdone', 'righted'],
    starts: () => ({ word: FREE, to: BEST }),
    slots: [
      { name: 'word', options: (s, forHabit) => [...(forHabit ? [{ value: FREE, say: 'whichever word nobody has a finger on' }] : []), ...(forHabit || theirLine(s) ? WORDS.map((value) => ({ value, say: SAY[value]! })) : [])] },
      { name: 'to', options: (s, forHabit) => [...(forHabit ? [{ value: BEST, say: 'what lets in least' }] : []), ...(theirLine(s) ? s.words.filter((a) => WORDS.includes(kindOf(a) as 'act') && !isCoined(a)).map((value) => ({ value, say: sayAtom(value) })) : [])] },
    ],
    can: (s, args) => meant(s, args) !== undefined,
    because: (s) => (theirLine(s) ? 'they had a finger on that word, or it did not mean itself any more' : NONE),
    touches: (s, args) => { const it = meant(s, args); return it ? [{ what: `L${theirLine(s)!.id}`, say: `said about it: “${sayTurn(s, it)}”` }] : []; },
    act(s, args, ctx) {
      const it = meant(s, args)!;
      leaves(s, ctx);
      const board = movesOf(s, theirLine(s)![it.word], it.to).reduce<Pick<Statute, 'laws' | 'amends'>>((b, m) => edited(b, m as Edit, 0, s.day), s);
      [s.amends, s.asis] = [board.amends, false];
      learn(s, it.to);
      if (ctx.habit === 0) s.same = 0;
      else s.routine += 1;
      costs(s, ctx);
      hold(s, ctx);
      ctx.first('rule', 'turned');
      return true;
    },
  },
  deal: {
    say: 'let the other one have the next of it, so that they wipe out their line', answers: 'astray', light: true, needs: (s) => theirLine(s) !== undefined,
    called: () => 'let the other one have something for their line',
    can: deals,
    because: (s) => (!theirLine(s) ? NONE : s.sides.open!.chalk!.let !== undefined ? 'they had done that once already' : 'the next of it would have been the last'),
    act(s, _, ctx) {
      const q = s.sides.open!;
      const [x, y] = [q.mine as Which, other(q.mine as Which)];
      const law = sayLaw(theirLine(s)!);
      rubs(s);
      q.chalk!.let = q[x].step;
      q[y].step += 1;
      [q.rush, q.since] = [0, s.day];
      hold(s, ctx);
      ctx.first('rule', 'deal');
      speak(s, ctx, 'dealt', 9, { r: q[y].who, o: q[x].who, law });
      brinks(s, ctx);
      return true;
    },
  },
});

const stands = (s: Statute): boolean => theirLine(s) !== undefined;
export const rivalTales: Readonly<Record<string, TaleSpec<Statute>>> = {
  chalked: { many: 'lines that somebody else has written', so: stands, help: (s) => (stands(s) ? '' : undefined), say: [
    (d) => `${d.r} has bought chalk, and there is a line on the board that you have not written: “${d.law}.” ${d.o} has read it twice.`,
    (d) => `“${d.law}.” ${d.r} has asked whether anybody may write on the board, and has not waited for the answer.`,
    (d) => `There is a line of ${d.r}’s on the board: “${d.law}.” The full stop was made by somebody who means it.`,
    (d) => `“${d.law}.” It is about ${d.o}, says ${d.o}. It is about everybody, says ${d.r}, and that this is what is so nice about laws.`,
    (d) => `“${d.law},” ${d.r} has written, and has stepped back to look at it. ${d.r} had not known that it was so easy.`,
    (d) => `Somebody has been at the board: “${d.law}.” ${d.r} has washed both hands, and has shown them to everybody who came by.`,
  ] },
  bidden: { many: 'lines that somebody else has written for everybody', so: stands, help: (s) => (stands(s) ? '' : undefined), say: [
    (d) => `“${d.law}.” ${d.r} does not forbid anybody anything, says ${d.r}. It is only that they will be busy. ${d.o} has gone rather pale.`,
    (d) => `${d.r} has written “${d.law}”. Nobody had been going to. Now there is a queue.`,
    (d) => `“${d.law}.” ${d.r} has found that nobody has to be kept from a thing, as long as there is something else that they have to do.`,
    (d) => `There is a new line on the board, and it is ${d.r}’s: “${d.law}.” Several people have asked how often.`,
    (d) => `“${d.law},” ${d.r} has written, and has gone from house to house to say that it means them as well. ${d.o} was called on twice.`,
    (d) => `Somebody would like to see everybody do something for once, and has written down what: “${d.law}.” It is ${d.r}’s hand.`,
  ] },
  obeyed: { many: 'days on which everybody had to', say: [
    (d) => `“${d.law}.” Everybody has. ${d.r} has seen to it, and ${d.o} cannot say any more what it was that they had all been going to do instead.`,
    (d) => `They have been at it since breakfast, one after the other, since it is on the board. ${d.r} has brought a chair, to watch.`,
    (d) => `It has been done by all of them, the goat as well. ${d.r} has ticked them off. What ${d.o} waits for is not on the list.`,
    (d) => `“${d.law}.” ${d.o} has done it too. It was not even difficult, says ${d.o}, and that is what is so terrible.`,
    (d) => `Everybody has done what it says, and has gone home with sore feet. ${d.r} calls it a very full day.`,
    (d) => `“And now?” they have asked ${d.r}, when all of them had done it. ${d.r} has pointed to the board. It does not say that once is enough.`,
  ] },
  righted: { many: 'words that somebody else has set right', say: [
    (d) => `“${d.what},” it says on the board this morning, in ${d.r}’s hand. It has been underlined by somebody who had all night.`,
    (d) => `${d.r} has come by with a lamp, has read all of it, and has gone home for the chalk. “${d.what}.”`,
    (d) => `“${d.what}.” ${d.r} would not have thought that this had to be written down.`,
    (d) => `${d.r} has asked eleven people in the night, from door to door, and they were all of one mind. “${d.what}.”`,
    (d) => `“${d.what},” says ${d.r}, with one finger on it, and does not take the finger away.`,
    (d) => `Something was said about the board that ${d.r} has not slept after. “${d.what},” it says there now, and below that: “Still.”`,
  ] },
  sponged: { many: 'words that somebody else has taken back', say: [
    (d) => `“${d.what},” says ${d.r}, and has a wet sleeve. ${d.p} has been told, and was not even asleep yet.`,
    (d) => `${d.r} has gone over the board with a sponge, and has left everything as it was, but for one thing. “${d.what}.”`,
    (d) => `There is a clean place on the board this morning. “${d.what},” it says beside it. ${d.r} is drying both hands.`,
    (d) => `${d.r} has brought ${d.p} a cake, and has told them that “${d.what}”. It was a small cake.`,
    (d) => `“That was surely a mistake,” says ${d.r}, about something that you had said, and has wiped it away for you. “${d.what}.”`,
    (d) => `Somebody was seen at the board after dark, on a box. “${d.what}.” The box has ${d.r}’s name on it.`,
  ] },
  outread: { many: 'times that somebody was forbidden something, and it was not that', say: [
    (d) => `“But that is forbidden,” says ${d.r}, and reads it out to ${d.p}, and stops in the middle.`,
    (d) => `“${d.law}.” Nobody has. ${d.r} has asked everybody, and there were witnesses.`,
    (d) => `${d.r} has read “${d.law}” to ${d.p}, who has nodded at every word, and is entirely for it.`,
    (d) => `${d.p} has done it before ${d.r}’s eyes, and has then pointed to the board. ${d.r} has been looking at the board since.`,
    (d) => `It still says “${d.law}”, and all the words are where ${d.r} has put them. ${d.r} has counted them.`,
    (d) => `“What else could it mean?” ${d.r} has asked. That was not wise, with you standing there.`,
  ] },
  outdone: { many: 'times that everybody had to do something, and it took no time', say: [
    (d) => `“${d.law}.” ${d.r} has asked ${d.p} whether it was done. It was. ${d.r} has asked what to, and wishes that this had been the first question.`,
    (d) => `${d.p} has done it, as the board says, and then something else, as the board does not say. ${d.r} had not thought of a second thing. “${d.law},” reads ${d.r}, aloud, to be sure.`,
    (d) => `They have all been very good about it, and it was over by breakfast. ${d.r} is turning the chalk round and round.`,
    (d) => `“${d.law}.” ${d.r} had wanted to keep them busy until it was dark. They have thanked ${d.r} for the exercise.`,
    (d) => `Everybody has, in passing, and has gone on with the day. ${d.r} had put a chair out, to watch, and a cushion.`,
    (d) => `${d.p} has done it twice, to be on the safe side, and there was still time for everything else. ${d.r} has said nothing at all, rather loudly.`,
  ] },
  dealt: { many: 'lines that somebody has wiped out for something', say: [
    (d) => `${d.r} has wiped out “${d.law}”, and has blown the dust off. ${d.r} and ${d.o} have nodded to each other, like two people who have both been cheated.`,
    (d) => `“Then I have not seen anything,” says ${d.r}, and has wiped it out. ${d.o} would like to know what that has cost.`,
    (d) => `${d.r} has it, and the line is gone. It took no longer than a sneeze. ${d.o} has found it a little quick.`,
    (d) => `“${d.law}” is wiped out. ${d.r} has used a sleeve for it, and is wearing the sleeve with some pride.`,
  ] },
};
