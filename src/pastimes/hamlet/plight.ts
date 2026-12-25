import type { Ctx, TaleSpec } from '../../core/types.ts';
import { lonely, pair, ways } from './between.ts';
import { breadDays, breadIn, folk, homes, kinOut, spelt, WALK, YEAR, type Hamlet, type Person } from './rules.ts';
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
  /** Since when, or since when it is seen to. */
  day: number;
  /** How many couples there were as it began. */
  homes: number;
  /** Once it is seen to: the number of whoever is next to be born or to come. */
  next?: number;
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
    apart: pair(s) ? now * (born(couples + 1) - born(couples)) : 0,
    // Three at once, and once a year: worth it, and no reason why they are fewer.
    out: kinOut(s) && isFewer(s) ? LEAST : 0,
  };
}
const isDone = (s: Hamlet, { why, day, homes: were }: Plight, by: Record<Cause, number>): boolean => (why === 'bread' ? by.bread < LEAST / 2 : why === 'apart' ? homes(s).length > were : (s.kin ?? -YEAR) >= day);

/** On every day on which somebody is there. */
export function weighsPlight(s: Hamlet, light: number, here: boolean): void {
  const was = s.plight;
  // A field that is taken off a village makes all that is asked of it afterwards twice as slow, and a night asks a great deal.
  if (!here && !was) return;
  if (!here || (!goesDown(s, light) && !(was?.next !== undefined && s.day - was.day < SEASON))) {
    s.plight = undefined;
    return;
  }
  if (was?.next !== undefined && s.day - was.day < SEASON) return;
  const by = weigh(s, light);
  if (was && was.next === undefined && isDone(s, was, by)) {
    s.plight = { ...was, day: s.day, next: s.next };
    return;
  }
  const best = (['bread', 'apart', 'out'] as const).reduce((a, b) => (by[b] > by[a] ? b : a));
  if (was && was.next === undefined && by[was.why] >= LEAST / 2 && by[best] < by[was.why] * CLEARLY) return;
  if (by[best] >= LEAST) s.plight = { why: best, day: s.day, homes: homes(s).length };
  else if (was?.next === undefined) s.plight = undefined;
}

/** The first who is born after it was seen to is told of as that. */
export function bearsOut(s: Hamlet, ctx: Ctx): void {
  const { next, why } = s.plight ?? {};
  if (next === undefined) return;
  const [child, more] = s.people.filter((p) => p.id >= next && p.parents.length > 0 && p.name !== s.soul);
  if (child && !more && child.born === s.day) tell(s, ctx, 'helped', 12, { who: child.name, n: spelt(folk(s)), [why!]: 1 });
}
/** Somebody waits until the last one who has died has been talked about. */
export const waitsTurn = (s: Hamlet, ctx: Ctx, p: Person): void => { const [first] = s.dead; if (first) tell(s, ctx, 'turn', 4, { who: p.name, first: first.name }); };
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
function sayAnswer(s: Hamlet, { why, next = s.next }: Plight, light: number): string {
  const since = s.people.filter((p) => p.id >= next && p.trait !== 'goat' && p.name !== s.soul);
  // A child that came along with both of its parents has come, and was not born here.
  const isBorn = (p: Person) => p.parents.length > 0 && p.parents.some((id) => id < next);
  const [children, others] = [since.filter(isBorn).length, since.filter((p) => !isBorn(p)).length];
  const [were, came] = [children > 0 && `${spelt(children)} ${children === 1 ? 'was' : 'were'} born`, others > 0 && `${spelt(others)} came`];
  if (were || came) return `Since then ${[were, came].filter(Boolean).join(', and ')}.`;
  const days = breadIn(s, light);
  if (why === 'apart') return 'Two more of them go home together now.';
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
/** What the page says of it, for as long as it goes on. */
export function plight(s: Hamlet, light = 700, ennui = 0): Said | undefined {
  const it = s.plight;
  if (!it) return undefined;
  const heads = isFewer(s) ? `${big(folk(s))} of them, and there were ${spelt(s.most.n)}.` : `${big(folk(s))} of them, and ${spelt(old(s))} are old.`;
  const all = it.next === undefined ? sends(s, light, ennui) : [];
  const out = s.people.find((p) => p.at === 'edge' && p.seeks);
  if (out && it.why === 'out') return { heads, why: `${out.name} has gone to ask, and is back in ${backIn(s, out)}.`, done: true };
  if (it.next === undefined && it.why === 'bread') {
    const field = helps(s, light).find((x) => x.to === 'field');
    const way = all.find((x) => x.args.to === 'field');
    // A hand that has seen to it today does not have to wait for tomorrow to be told so.
    if (field && way) {
      const more = `${spelt(field.who.length)} more should dig`;
      return { heads, why: `${breadDays(s, light) * 6 < YEAR ? 'There is no bread for a child' : 'Bread for a child is rare'}: ${more}.`, done: false, way };
    }
  }
  if (it.next === undefined && it.why === 'apart') {
    const two = lonely(s, light) ?? pair(s);
    if (two && ways(s, ...two, light, ennui).length > 0) return { heads, why: `${homes(s).length === 0 ? 'There are no couples' : 'There are few couples'}, and ${two[0].name} and ${two[1].name} go home alone.`, done: false, two };
  }
  const way = all.find((x) => x.args.to === 'edge');
  if (it.next === undefined && it.why === 'out' && way) return { heads, why: 'Others out there are getting fewer as well. Somebody could ask them.', done: false, way };
  return { heads, why: sayAnswer(s, it, light), done: true };
}
const backIn = (s: Hamlet, p: Person): string => inDays(Math.max(1, WALK - (s.day - p.since)));
/** The same in one go. */
export const sayPlight = (s: Hamlet, light = 700): string => { const x = plight(s, light); return x ? `${x.heads} ${x.why}` : ''; };
