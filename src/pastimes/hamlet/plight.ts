import type { Ctx, TaleSpec } from '../../core/types.ts';
import { courting, lonely, pair, ways } from './between.ts';
import { helpsToLie, lieDown, lies, restLeft } from './fallow.ts';
import { breadDays, breadIn, folk, homes, kinOut, soilGoes, spelt, WALK, YEAR, type Hamlet, type Person } from './rules.ts';
import type { Remedy } from './short.ts';
import { isFewer, moved } from './table.ts';
import { has, tell } from './tongue.ts';
import { helps, inDays, sends } from './wanes.ts';

/**
 * What a village that gets fewer lacks most, one thing at a time. It is weighed once a day by how many children there would be without it, and stays the same until it is seen to or something else weighs clearly more. Once it is seen to it is counted what came of that.
 */

/** Too few who dig for there to be bread for a child, too few who go home together, or whoever would come along from the Edge. */
type Cause = 'bread' | 'apart' | 'out';
export interface Plight {
  why: Cause;
  /** Since when, or since when it is seen to (`done`). */
  day: number;
  /** Those who went home with somebody as it began. */
  pairs: number[];
  /** The number of whoever is next to be born or to come, as it was on the day before it was seen to: who has a higher one came of that. */
  next: number;
  done?: true | undefined;
}

/** For so many days it is looked ahead, and so many of those who are there have to be gone by then for it to be said before they are. */
const [AHEAD, MANY] = [12, 8];
/** For so long what came of it is told before something else is asked for. */
const SEASON = 6;
/** So many children a day it has to make a difference, which is one a year, and by so many times more than what stands there already. */
const [LEAST, CLEARLY] = [0.05, 1.5];

/** Those who will not be there much longer. */
const old = (s: Hamlet): number => s.people.filter((p) => p.trait !== 'goat' && p.name !== s.soul && p.till - s.day <= AHEAD).length;
/** How many children there are a day with so many couples and bread on every day: with each of them there are more who are small already, so the first couple counts for most. */
const born = (couples: number): number => (0.875 * couples) / (1 + couples);
const share = (s: Hamlet, light: number): number => breadDays(s, light) / YEAR;

/** Whether they are many fewer than they were, or will be before long with as many children as there are now. */
function goesDown(s: Hamlet, light: number): boolean {
  if (s.day < YEAR) return false;
  const n = folk(s);
  return isFewer(s) || (n >= MANY && old(s) * 4 >= n && (n - old(s) + AHEAD * share(s, light) * born(homes(s).length)) * 4 <= n * 3);
}
/** What each thing would come to, in children a day. */
function weigh(s: Hamlet, light: number): Record<Cause, number> {
  const [couples, now] = [homes(s).length, share(s, light)];
  const field = helps(s, light).find((x) => x.to === 'field');
  return {
    bread: field ? (share(moved(s, field.who, 'field'), light) - now) * born(Math.max(1, couples)) : 0,
    apart: pair(s) || courting(s) ? now * (born(couples + 1) - born(couples)) : 0,
    // Three at once, and once a year: worth it, and no reason why they are fewer.
    out: kinOut(s) && isFewer(s) ? LEAST : 0,
  };
}
/** Whether two more go home together than as it began. */
const isPaired = (s: Hamlet, { pairs }: Plight): boolean => s.people.some((p) => p.love !== 0 && !pairs.includes(p.id));
/** Whether somebody has gone to dig since. */
const isManned = (s: Hamlet, { day }: Plight): boolean => s.people.some((p) => p.at === 'field' && p.since >= day);
/** Whether it has been seen to, and not only gone by because there are fewer to feed or nobody is left to send. */
const isDone = (s: Hamlet, it: Plight, by: Record<Cause, number>): boolean => (it.why === 'bread' ? by.bread < LEAST / 2 && isManned(s, it) : it.why === 'apart' ? isPaired(s, it) : (s.kin ?? -YEAR) >= it.day);

/** On every day on which somebody is there. */
export function weighsPlight(s: Hamlet, light: number, here: boolean): void {
  const was = s.plight;
  if (!here) {
    s.plight = null;
    return;
  }
  if (was?.done && s.day - was.day < SEASON) return;
  const open = was?.done ? undefined : was;
  const by = open || goesDown(s, light) ? weigh(s, light) : undefined;
  if (by && open && isDone(s, open, by)) {
    s.plight = { ...open, day: s.day, done: true };
    return;
  }
  if (!by || !goesDown(s, light)) {
    s.plight = null;
    return;
  }
  const best = (['bread', 'apart', 'out'] as const).reduce((a, b) => (by[b] > by[a] ? b : a));
  if (open && by[open.why] >= LEAST / 2 && by[best] < by[open.why] * CLEARLY) s.plight = { ...open, next: s.next };
  else if (by[best] >= LEAST) s.plight = { why: best, day: s.day, pairs: s.people.filter((p) => p.love !== 0).map((p) => p.id), next: s.next };
  else if (open) s.plight = null;
}
/** Once a hand has done all that was to be pressed for it, that stands for some days, whatever tomorrow brings. */
export function seesTo(s: Hamlet, light: number): void {
  const it = s.plight;
  if (it && !it.done && it.why !== 'out' && (it.why === 'apart' ? isPaired(s, it) : isManned(s, it) && !helps(s, light).some((x) => x.to === 'field'))) s.plight = { ...it, day: s.day, done: true };
}
/** A hand has taken it back. */
export function unsees(s: Hamlet): void { if (s.plight?.done) s.plight = { ...s.plight, done: undefined }; }
/** The first who is born after it was seen to is told of as that. */
export function bearsOut(s: Hamlet, ctx: Ctx): void {
  const it = s.plight;
  if (!it?.done) return;
  const [child, more] = s.people.filter((p) => isBorn(p, it.next));
  // Whose child it is matters where it is said that they had nobody.
  const why = it.why === 'apart' && child?.parents.some((id) => it.pairs.includes(id)) ? '' : it.why;
  if (child && !more && child.born === s.day) tell(s, ctx, 'helped', 12, { who: child.name, n: spelt(folk(s)), ...(why && { [why]: 1 }) });
}
/** Whether they are one of those from that number on, and were born here: a child that came along with both of its parents was not. */
const isBorn = (p: Person, next: number): boolean => p.id >= next && p.parents.some((id) => id < next);
/** Somebody waits until whoever has their turn today, or had it last, has been talked about. */
export const waitsTurn = (s: Hamlet, ctx: Ctx, p: Person, turn: Person | undefined): void => { const first = turn ?? s.dead[0]; if (first) tell(s, ctx, 'turn', 4, { who: p.name, first: first.name }); };
export const plightTales: Readonly<Record<string, TaleSpec<Hamlet>>> = {
  helped: { many: 'children who came of what you had seen to', say: [
    (d) => `You had wanted there to be more of them. Now there is ${d.who}, and nobody in the village has slept.`,
    (d) => `${d.who} is the first since you saw to it. They have counted once more, to be sure, and it is ${d.n}.`,
    has('bread', (d) => `${d.who} has been born, out of what is over since more of them dig. Somebody has explained to ${d.who} whose idea that was.`),
    has('bread', (d) => `There was half a loaf left in the evening, and nobody knew what one does with that. Now they have ${d.who}, who will know.`),
    has('apart', (d) => `${d.who} has been born, to two of them who had gone home by different ways all their lives.`),
    has('out', (d) => `It has got louder at supper since those from out there have come. Now there is ${d.who} as well, and that is louder still.`),
  ] },
  turn: { many: 'people who let somebody else go first', say: [
    (d) => `${d.who} was to have died today, and has let ${d.first} go first. They do it one at a time, so that everybody can come.`,
    (d) => `It was to be ${d.who}’s day. ${d.first} has it now, and ${d.who} waits until the cake is eaten.`,
    (d) => `${d.who} had come to say goodbye, and was told that ${d.first} had only just gone. It will have to be another day.`,
    (d) => `There is one black coat in the village, and it is out, for ${d.first}. ${d.who} has put it off.`,
  ] },
};

const big = (n: number): string => spelt(n).replace(/^./, (x) => x.toUpperCase());
/** What came of it since it is seen to. */
function sayAnswer(s: Hamlet, { why, next }: Plight, light: number): string {
  const since = s.people.filter((p) => p.id >= next && p.trait !== 'goat' && p.name !== s.soul);
  const children = since.filter((p) => isBorn(p, next)).length;
  const others = since.length - children;
  const all = [children > 0 && `${spelt(children)} ${children === 1 ? 'was' : 'were'} born`, others > 0 && `${spelt(others)} came`].filter(Boolean);
  if (all.length > 0) return `Since then ${all.join(', and ')}.`;
  if (why === 'apart') return 'Two more of them go home together now.';
  const days = breadIn(s, light);
  return days === 0 ? 'There is bread for a child now.' : days === undefined ? 'It takes its time.' : `Enough of them dig now, and there is bread for a child in ${inDays(days)}.`;
}
export interface Said {
  /** How many they are, and were or will be. */
  heads: string;
  /** What is the matter and what is to be done about it, or what came of it once that is `done`. */
  why: string;
  done: boolean;
  /** The one thing to press for it, or the two whom it is about. */
  way?: Remedy;
  two?: readonly [Person, Person];
}
/** What the page says of it, for as long as it goes on. A hand that has seen to it does not have to wait for tomorrow to be told so. */
export function plight(s: Hamlet, light = 700, ennui = 0): Said | undefined {
  const it = s.plight;
  if (!it) return undefined;
  const [n, few] = [big(folk(s)), old(s)];
  const heads = isFewer(s) ? `${n} of them, and there were ${spelt(s.most.n)}.` : few > 0 ? `${n} of them, and ${spelt(few)} ${few === 1 ? 'is' : 'are'} old.` : `${n} of them.`;
  const answer = { heads, why: sayAnswer(s, it, light), done: true };
  if (it.done) return answer;
  const all = sends(s, light, ennui);
  switch (it.why) {
    case 'bread': {
      // Of what the soil lacks and what the bowls lack it is one that matters more today, and that is said.
      if (lies(s)) return { heads, why: `The Field has ${restLeft(s)} to itself, and gives more after that.`, done: true };
      if (helpsToLie(s, light)) return { heads, why: 'Bread for a child is rare, and the soil gives less every day. It wants a day with nobody in it, and not more hands.', done: false, way: lieDown(s, light) };
      const field = helps(s, light).find((x) => x.to === 'field');
      const way = all.find((x) => x.args.to === 'field');
      if (!field || !way) return isManned(s, it) ? answer : undefined;
      return { heads, why: `${breadDays(s, light) * 6 < YEAR ? 'There is no bread for a child' : 'Bread for a child is rare'}: ${spelt(field.who.length)} more should dig${soilGoes(s).six < 0 ? ', and the soil will want a rest the sooner' : ''}.`, done: false, way };
    }
    case 'apart': {
      if (isPaired(s, it)) return answer;
      const near = courting(s);
      if (near) return { heads, why: `${near[0].name} and ${near[1].name} stand beside each other now. That takes a day or two.`, done: true };
      const two = lonely(s, light) ?? pair(s);
      return two && ways(s, ...two, light, ennui).length > 0 ? { heads, why: `${homes(s).length === 0 ? 'There are no couples' : 'There are few couples'}, and ${two[0].name} and ${two[1].name} go home alone.`, done: false, two } : undefined;
    }
    case 'out': {
      const out = s.people.find((p) => p.at === 'edge' && p.seeks);
      if (out) return { heads, why: `${out.name} has gone to ask, and is back in ${backIn(s, out)}.`, done: true };
      const way = all.find((x) => x.args.to === 'edge');
      return way ? { heads, why: 'Others out there are getting fewer as well. Somebody could ask them.', done: false, way } : (s.kin ?? -YEAR) >= it.day ? answer : undefined;
    }
  }
}
const backIn = (s: Hamlet, p: Person): string => inDays(Math.max(1, WALK - (s.day - p.since)));
/** The same in one go. */
export const sayPlight = (s: Hamlet, light = 700): string => { const x = plight(s, light); return x ? `${x.heads} ${x.why}` : ''; };
