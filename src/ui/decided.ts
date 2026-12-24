import { sayTale } from '../core/chronicle.ts';
import type { Game } from '../core/game.ts';
import type { Habit, Life, Need, Tale } from '../core/types.ts';
import type { Tried } from './trial.ts';
import type { Hint } from './hints.ts';
import { HAPPENS, type Gap, type Past, type Times } from './watched.ts';
import { capital, nameIn, sayIf, sayTime, sayWord } from './words.ts';

/** What decided a night that somebody asks for, in words: when something was over for the last time, by whom, and why nobody has brought it back, and how trouble got past whoever is there for it. All of it is taken from the nights as they went. */

export const times = (n: number): string => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`);
/** The most of several, by how much each of them comes to. */
const mostOf = <T>(all: readonly T[], much: (x: T) => number): T | undefined => all.reduce<T | undefined>((a, b) => (a !== undefined && much(a) >= much(b) ? a : b), undefined);
const sum = (all: readonly number[]): number => all.reduce((a, b) => a + b, 0);

/** What names are to be had from, and the habits of the night in which something was. */
export interface Among {
  game: Game;
  life: Life;
  habits: readonly Habit[];
}
export const nameOf = ({ game, life, habits }: Among, id: number): string => { const x = habits.find((y) => y.id === id); return x ? `“${nameIn(game, life, x)}”` : 'a habit since forgotten'; };

/** What a lot of something that goes wrong is called, for one of them: “times that a draught put it out” is “a draught put it out”. Where it is called by who was there and not by what happened, it is told as it was told then. */
export function sayWrong({ game }: Pick<Among, 'game'>, tale: Tale): string {
  const [, one] = HAPPENS.exec(game.pastimes.get(tale.p)?.tales[tale.kind]?.many ?? '') ?? [];
  return one ?? `this: “${sayTale(tale, game.pastimes).replace(/[“”]/g, '')}”`;
}
/** By what something was over: what went wrong, or who did something. */
const sayOver = (to: Among, { tale, h }: Gap): string => (tale ? `${sayWrong(to, tale)}${h !== undefined ? `, and that was ${nameOf(to, h)}` : ''}` : h !== undefined ? `${nameOf(to, h)} did something` : 'it was over by itself');
const causeOf = ({ tale, h }: Gap): string => (tale ? `${tale.p}.${tale.kind}` : String(h ?? ''));

/** Which card held a habit back most often, in a sentence. */
function sayHeld(to: Among, id: number, held: ReadonlyMap<number, Times>): string {
  const [card, { say = '' }] = mostOf([...held], ([, x]) => x.n) ?? [0, { n: 0 }];
  const check = to.habits.find((x) => x.id === id)?.ifs[card - 1];
  return check ? `“${sayIf(to.game, check, to.life)}” held it back` : (say || 'It could not be done').replace(/\.$/, '').replace(/^It could not/, 'it could not');
}
/** The same card on several nights. */
function heldOn(all: readonly ReadonlyMap<number, Times>[]): Map<number, Times> {
  const both = new Map<number, Times>();
  for (const one of all) for (const [card, x] of one) both.set(card, { n: (both.get(card)?.n ?? 0) + x.n, say: x.say ?? both.get(card)?.say });
  return both;
}

/** Whoever has brought it back oftenest on these nights. */
const backBy = (gaps: readonly Gap[]): number | undefined => {
  const by = new Map<number, number>();
  for (const x of gaps) if (x.by !== undefined) by.set(x.by, (by.get(x.by) ?? 0) + 1);
  return mostOf([...by], ([, n]) => n)?.[0];
};
/** Why nobody has brought it back since. */
function sayNotBack(to: Among, gap: Gap, all: readonly Gap[]): string {
  const id = backBy(all);
  if (id === undefined) return 'None of your habits has brought it back on any of these nights.';
  const mine = gap.asked.get(id);
  if (!mine) return `Nothing has called ${nameOf(to, id)} since.`;
  const often = `${nameOf(to, id)} was called ${times(mine.n)} after that`;
  return mine.held.size > 0 ? `${often}, and ${sayHeld(to, id, mine.held)}.` : `${often}${mine.vain ? `: “${mine.vain.replace(/[“”]/g, '')}”` : ', and it did not help.'}`;
}

/** A stretch that is shorter than this was as good as over, and whoever comes back just then has bad luck. */
const BRIEF = 600;
const HALF = 0.5;
/** Why it was not so when somebody was back. `all` are the gaps of every night that was tried. */
function sayMorning(to: Among, x: Tried, i: number, all: readonly Gap[], on: string): string {
  const [gaps, last] = [x.watched.gaps[i]!, x.watched.gaps[i]!.at(-1)];
  if (!last) return '';
  const night = x.last.now - x.from;
  if (last.first) return last.last && gaps.length === 1 ? 'it never came to that, at any hour.' : '';
  const long = last.to - last.from;
  const share = Math.min(0.99, 1 - sum(gaps.map((y) => y.to - y.from)) / Math.max(1, night));
  const luck = long < BRIEF && share >= HALF ? ` It was so for ${Math.round(100 * share)} of a hundred hours, and you came back in one of the others.` : '';
  return `${on}it was so until ${sayTime(long).replace(/^1 /, 'a ').replace(/^a hour/, 'an hour')} before the end. Then ${sayOver(to, last)}. ${sayNotBack(to, last, all)}${luck}`;
}

export const NIGHTS = ['first', 'second', 'third', 'fourth'] as const;
/** A need about how things are, for so long or when somebody is back. */
export type Gapped = { say: string } & Extract<Need, { so: unknown }>;
/** What it was that had not begun yet for most of the time, and what held back whoever could have begun it. */
function sayBegins(to: Among, begins: readonly Gap[], all: readonly Gap[], it: string): { say: string; by?: number } {
  const long = sum(begins.map((x) => x.to - x.from)) / begins.length;
  const said = begins.every((x) => x.last) ? `${it} never came to that, at any hour.` : `${it} took about ${sayTime(long)} to begin.`;
  const id = backBy(all);
  const mine = id === undefined ? [] : begins.flatMap((x) => x.asked.get(id) ?? []);
  const n = Math.round(sum(mine.map((x) => x.n)) / begins.length);
  const held = heldOn(mine.map((x) => x.held));
  return { say: id === undefined ? said : n < 1 ? `${said} Nothing had called ${nameOf(to, id)} until then.` : held.size > 0 ? `${said} ${nameOf(to, id)} was called ${times(n)} meanwhile, and ${sayHeld(to, id, held)}.` : said };
}
/** What a need about how things are came to on the nights on which it was missed. `it` names it. */
export function sayGaps(to: Among, need: Gapped, i: number, tried: readonly Tried[], missed: readonly Tried[], it: string): { say: string; by?: number | undefined; tale?: Tale | undefined } {
  const all = tried.flatMap((x) => x.watched.gaps[i]!);
  if (need.of === 'morning') {
    const [one] = missed as [Tried];
    const last = one.watched.gaps[i]!.at(-1);
    return { say: `${it}: ${sayMorning(to, one, i, all, tried.length > 1 && !(last?.first && last.last) ? `on the ${NIGHTS[tried.indexOf(one)] ?? 'last'} night ` : '')}`, by: last?.h, tale: last?.tale };
  }
  // What came to an end, and not what had not begun, by what took the most time.
  const lots = new Map<string, Gap[]>();
  for (const gap of missed.flatMap((x) => x.watched.gaps[i]!)) if (!gap.first) lots.set(causeOf(gap), [...(lots.get(causeOf(gap)) ?? []), gap]);
  const lasts = (some: readonly Gap[]) => sum(some.map((y) => y.to - y.from));
  const most = mostOf([...lots.values()], lasts);
  const begins = missed.flatMap((x) => x.watched.gaps[i]!.filter((y) => y.first));
  if (begins.length > 0 && lasts(begins) >= lasts(most ?? [])) return sayBegins(to, begins, all, it);
  if (!most) return { say: `${it} hardly ever began.` };
  const often = times(Math.max(1, Math.round(most.length / missed.length)));
  // A stretch that the night ended in was not over, and for a few minutes that is the luck of when somebody came back.
  const [back, rest] = [most.filter((x) => !x.last || x.to - x.from < BRIEF), most.filter((x) => x.last && x.to - x.from >= BRIEF)];
  const long = lasts(back) / Math.max(1, back.length);
  const until = back.length === 0 ? 'It was not so again until the morning'
    : `${long < 60 ? 'It was soon so again' : `Each time it took about ${sayTime(long)} until it was so again`}${rest.length > 0 ? ', but the last time not until the morning' : ''}`;
  const id = backBy(all);
  const mine = id === undefined ? [] : most.flatMap((x) => x.asked.get(id) ?? []);
  const held = heldOn(mine.map((x) => x.held));
  const [first] = most as [Gap];
  const why = id === undefined ? ', and none of your habits did anything for that' : sum([...held.values()].map((x) => x.n)) * 2 > sum(mine.map((x) => x.n)) ? `. ${nameOf(to, id)} brings it back, but often ${sayHeld(to, id, held)}` : '';
  const ends = first.tale ? `over this: ${sayWrong(to, first.tale).replace(/^this: /, '')}${first.h !== undefined ? `, by ${nameOf(to, first.h)}` : ''}` : first.h !== undefined ? `because of ${nameOf(to, first.h)}` : 'by itself';
  return { say: `${it} came to an end ${often} a night ${ends}. ${until}${why}.`, by: first.h, tale: first.tale };
}

/** Who does something too often (`what`, by what a lot of it is called), by how often each of them does. */
export function sayDoers(to: Among, what: string, by: ReadonlyMap<number, number>, nights: number): string {
  const all = [...by].map(([id, n]) => ({ id, n: Math.round(n / nights) })).filter((x) => x.n > 0).sort((a, b) => b.n - a.n);
  const [one] = all;
  if (!one) return '';
  if (all.length === 1) return `${capital(what)}: ${one.n} a night, all by ${nameOf(to, one.id)}.`;
  return `${capital(what)}: ${all.slice(0, FEW).map(({ id, n }, i) => `${n}${i === 0 ? ' a night' : ''} by ${nameOf(to, id)}`).join(', ')}${all.length > FEW ? `, and ${sum(all.slice(FEW).map((x) => x.n))} by others` : ''}.`;
}
const FEW = 3;
/** Why something does not happen often enough, by whoever does it most: how often that is called, and what holds it back. */
export function sayTooFew(to: Among, doers: readonly number[], nights: readonly Tried[]): string {
  const id = mostOf(doers, (x) => sum(nights.map((y) => y.asked.get(x) ?? 0)));
  if (id === undefined) return '';
  const [asked, held] = [sum(nights.map((x) => x.asked.get(id) ?? 0)) / nights.length, heldOn(nights.flatMap((x) => x.watched.held.get(id) ?? []))];
  const often = Math.round(sum([...held.values()].map((x) => x.n)) / nights.length);
  if (asked === 0) return `Nothing calls ${nameOf(to, id)} on such a night.`;
  return `${nameOf(to, id)} is called ${times(Math.max(1, Math.round(asked)))} a night${often > 0 ? `, and does nothing ${times(often)} of those. Mostly ${sayHeld(to, id, held)}` : ''}.`;
}

/** A habit is there for a trouble that comes as often as this in a night all the same: that is worth a word. */
const COMES = 2;
/** How something that goes wrong got past the habits that are there for it, on these nights, and which habit it is about. Nothing where it hardly ever does. Of a hint that `isVain` nothing is said, but of the next one. */
export function sayPast(to: Among, p: string, kind: string, tried: readonly Tried[], isVain: (hint: Hint) => boolean = () => false): { say: string; h?: number | undefined } | undefined {
  const { game, life } = to;
  const lots = new Map<string, { n: number; of: Past; after: number[]; then: Map<number, number> }>();
  for (const { n, of, after } of tried.flatMap((x) => x.watched.past.get(`${p}.${kind}`) ?? [])) {
    const key = JSON.stringify([of.how, 'h' in of && of.h, 'card' in of && of.card, 'when' in of && of.when]);
    const lot = lots.get(key) ?? { n: 0, of, after: [], then: new Map<number, number>() };
    lot.n += n;
    lot.after.push(...after);
    if ('then' in of && of.then !== undefined) lot.then.set(of.then, (lot.then.get(of.then) ?? 0) + n);
    lots.set(key, lot);
  }
  const [ways, left] = [[...lots.values()], [...lots.values()].filter((x) => !isVain({ p, of: x.of }))];
  const [all, most] = [sum(ways.map((x) => x.n)), mostOf(left, (x) => x.n)];
  if (!most || sum(left.map((x) => x.n)) < COMES * tried.length) return undefined;
  const { of } = most;
  const sayCame = (name: string) => `“${sayWord(game, 'signals', { p: name.slice(0, name.indexOf('.')), key: name.slice(name.indexOf('.') + 1) }, life)}”`;
  const share = most.n === all ? 'Each time' : `${times(Math.max(1, Math.round(most.n / tried.length)))} a night`;
  const after = [...most.after].sort((a, b) => a - b)[most.after.length >> 1];
  const then = mostOf([...most.then], ([, n]) => n);
  const by = then && then[1] >= most.n * HALF ? nameOf(to, then[0]) : '';
  switch (of.how) {
    case 'held': return { h: of.h, say: `${nameOf(to, of.h)} is there for that. ${capital(share)} ${sayHeld(to, of.h, new Map([[of.card, { n: 1, say: of.say }]]))}.` };
    case 'other': {
      const mine = to.habits.find((x) => x.id === of.h)!;
      const waits = to.habits.some((x) => x.on && `${x.when.p}.${x.when.key}` === of.when);
      return { h: of.h, say: `${nameOf(to, of.h)} is there for that, and waits for ${sayCame(`${mine.when.p}.${mine.when.key}`)}. ${capital(share)} it was ${sayCame(of.when)}, and ${waits ? `of those who wait for that nobody does anything about it in the ${game.pastimes.get(p)!.name}` : 'nobody waits for that'}${after !== undefined && most.after.length * 2 > most.n ? `. ${sayAgo(after)} before, it had done something, and that was over by then` : ''}.` };
    }
    case 'did': return { h: of.h, say: `${nameOf(to, of.h)} is there for that. ${capital(share)} it had done something ${after === undefined ? 'before' : `${sayAgo(after).toLowerCase()} before`}, and ${by ? `after it ${by} had done something as well` : 'it came all the same'}.` };
    case 'unheard': return by ? { say: `${capital(share)} nothing had come up that a habit could wait for: ${by} had only just done something.` } : undefined;
    case 'by': return { h: of.h, say: `${most.n === all ? 'That was' : 'Mostly that was'} ${nameOf(to, of.h)}.` };
    case 'nobody': return { say: `Nobody is there for that. It comes with ${sayCame(of.when)}.` };
  }
}
/** Under a minute the seconds are what tells one from another. */
const sayAgo = (seconds: number): string => (seconds < 60 ? `${seconds} seconds` : capital(sayTime(seconds).replace(/^1 /, 'a ')));
