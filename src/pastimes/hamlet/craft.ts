import type { Break, Habit } from '../../core/types.ts';
import { BIT, CRAFT_SAY, crafts, FINDINGS, isTold, learning, midway, PLACE_SAY, spelt, TEACH, wise, type Craft, type Hamlet, type Person, type Place } from './rules.ts';
import { inDays } from './since.ts';

/** What each day beside somebody who knows something comes to, of the `TEACH` that it takes: at the School, where it is taught best or on the bench, and anywhere else. */
const [SCHOOL, HOME, HEDGE] = [4, 2, 1];
export const lettered = (s: Hamlet): boolean => s.people.some((p) => p.knows & BIT.letters);
export const pace = (s: Hamlet, p: Person, taught: Place, letters: boolean): number => (p.at === 'school' && letters ? SCHOOL : taught === p.at || (s.bench.at !== '' && p.at === s.bench.at) ? HOME : HEDGE);
/** Whoever has seen through the card that has put them there only listens every other day. */
const slow = (s: Hamlet, p: Person): number => (wise(s) && isTold(p) ? 2 : 1);
const taughtAt = (craft: Craft): Place => FINDINGS.find((f) => f.craft === craft)!.taught;
const daysOf = (s: Hamlet, p: Person, craft: Craft, points: number): number => Math.ceil(points / pace(s, p, taughtAt(craft), lettered(s))) * slow(s, p);
/** For how many days yet somebody has to stand where they are until they know what they are learning, and for how many whoever knows nothing yet would: nothing where they would learn something else first, since one learns things one after the other. */
export const daysLeft = (s: Hamlet, p: Person, craft: Craft): number => daysOf(s, p, craft, TEACH - p.lesson);
export function daysBeside(s: Hamlet, p: Person, craft: Craft): number | undefined {
  const novice: Person = { ...p, id: -1, name: '', knows: 0, lesson: 1, stone: '', meant: false, kept: true };
  const first = learning({ ...s, people: [...s.people, novice] }, novice);
  return first?.what === craft && first.from === p.name ? daysOf(s, novice, craft, TEACH) : undefined;
}

/** How far anybody has got with something beside the only one who knew it, and what came between: that is what there is to be found out once it is lost. */
export interface Near {
  /** Who was the only one, and who had got furthest: '' for nobody. */
  of: number;
  who: string;
  days: number;
  left: number;
  /**
   * What came between: one of the two (`whom`) was `put` somewhere (`to`), by hand or by a habit as it was written then, or `went` there by themselves, the bench among them, or everybody moved round in `spring`. The only one died
   * over it (`late`), or whoever was learning it (`heir`), or somebody `knew` it as well and died first.
   */
  how: 'put' | 'went' | 'spring' | 'late' | 'heir' | 'knew';
  whom: string;
  to: Place | '';
  by: number;
  made: number;
  /** With whom it went, and how many things that one knew. */
  lost?: string;
  knew?: number;
}
/** Asked whenever somebody goes anywhere, so nothing is laid out for it. */
function onlyOne(s: Hamlet, bit: number, but?: Person): Person | undefined {
  let one: Person | undefined;
  for (const p of s.people) if (p.knows & bit && p !== but) {
    if (one) return undefined;
    one = p;
  }
  return one;
}
function takes(s: Hamlet, p: Person, why: Pick<Near, 'how' | 'whom' | 'to' | 'by' | 'made'>): void {
  const lesson = learning(s, p);
  if (!lesson) return;
  const teacher = onlyOne(s, BIT[lesson.what]);
  if (!teacher || teacher.name !== lesson.from) return;
  const old = s.near[lesson.what];
  // What somebody has learnt of something else counts for the next thing, and was not learnt here.
  const days = Math.max(1, Math.min(daysOf(s, p, lesson.what, p.lesson), s.day - Math.max(p.since, teacher.since)));
  if (old && old.lost === undefined && old.of === teacher.id && old.days > days) return;
  s.near[lesson.what] = { of: teacher.id, who: p.name, days, left: daysLeft(s, p, lesson.what), ...why };
}
/** Mostly there are none, and it is asked whenever somebody goes anywhere. */
function pupils(s: Hamlet, p: Person): readonly Person[] {
  if (p.at === '' || p.knows === 0) return NOBODY;
  let all: Person[] | undefined;
  for (const x of s.people) if (x !== p && x.at === p.at && x.lesson > 0 && learning(s, x)?.from === p.name) (all ??= []).push(x);
  return all ?? NOBODY;
}
const NOBODY: readonly Person[] = [];
/** Somebody goes elsewhere, and with that a lesson is over that nobody else could give, or get. Asked just before they do. */
export function breaksOff(s: Hamlet, p: Person, to: Place, how: 'put' | 'went' | 'spring', by = 0, made = 0): void {
  if (p.at === '' || p.at === to) return;
  const why = { how, whom: p.name, to, by, made };
  if (p.lesson > 0) takes(s, p, why);
  for (const x of pupils(s, p)) takes(s, x, why);
}
/** What is broken off if somebody is put elsewhere now: the only one who knows something goes from whoever is learning it from them, or from the School, where anybody would. Nothing where they go to the School themselves: anybody can learn it there. */
export function breaking(s: Hamlet, p: Person, to: Place): Break | undefined {
  if (p.knows === 0 || p.at === '' || p.at === to || to === 'school') return undefined;
  const isLast = (craft: Craft) => (p.knows & BIT[craft]) !== 0 && onlyOne(s, BIT[craft]) === p;
  const pupil = pupils(s, p).find((x) => isLast(learning(s, x)!.what));
  const craft = pupil ? learning(s, pupil)!.what : p.at === 'school' ? FINDINGS.find((f) => isLast(f.craft))?.craft : undefined;
  return craft && { say: `take ${midway(p)} from ${PLACE_SAY[p.at]}, who is the last to know ${CRAFT_SAY[craft]}${pupil ? ` and is teaching it to ${midway(pupil)}` : ''}`, ever: 'the last who knows something away from where somebody could learn it' };
}
/** Somebody is just about to die: whoever was learning from them, or they themselves, or with only one other who knows the same. */
export function brokenBy(s: Hamlet, p: Person): void {
  const why = { whom: p.name, to: '', by: 0, made: 0 } as const;
  if (p.lesson > 0 && p.at !== '') takes(s, p, { ...why, how: 'heir' });
  for (const x of pupils(s, p)) takes(s, x, { ...why, how: 'late' });
  if (p.knows !== 0) for (const { craft, bit } of FINDINGS) {
    if ((p.knows & bit) === 0) continue;
    const other = onlyOne(s, bit, p);
    if (other) s.near[craft] = { of: other.id, who: p.name, days: 0, left: 0, ...why, how: 'knew' };
  }
}
/** Nobody knows it any more, and it went with this one. */
export function goesWith(s: Hamlet, craft: Craft, { id, name, knows }: Pick<Person, 'id' | 'name' | 'knows'>): void {
  const near = s.near[craft];
  s.near[craft] = { ...(near?.of === id && near.lost === undefined ? near : { of: id, who: '', days: 0, left: 0, how: 'late', whom: '', to: '', by: 0, made: 0 }), lost: name, knew: crafts(knows).length };
}

const more = (n: number): string => (n === 1 ? 'one more' : `${spelt(n)} more`);
const ORDINAL = ['second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth'];
/** So many times something has to have been lost in this village before anybody has gone over how that came about. */
const AGAIN = 2;
/** What there would have had to be for it not to be forgotten: how far it had got, what came between, and what is enough. Nothing the first time that anything is lost, nor of what was lost before that was written down. */
export function whyLost(s: Hamlet, craft: Craft, habits: readonly Habit[]): string {
  const near = s.near[craft];
  if (!near?.lost || !s.lost.includes(craft) || Object.values(s.gone).reduce((a, b) => a + b, 0) < AGAIN) return '';
  const [times, { who, lost, how, whom, by, knew = 1 }] = [s.gone[craft] ?? 1, near];
  const to = near.to === '' ? '' : PLACE_SAY[near.to];
  const habit = habits.find((h) => h.id === by && h.made === near.made)?.name;
  const then = how === 'late' ? '' : how === 'heir' ? ` Then ${who} died.` : how === 'spring' ? ' Then it was spring, and everybody moved round one place.' : how === 'went' ? ` Then ${whom} went to ${to} without being told.`
    : by > 0 ? ` Then ${habit ? `“${habit}”` : 'a habit'} took ${whom} to ${to}.` : ` Then you put ${whom} at ${to}.`;
  const far = who === '' ? `Nobody was learning it from ${lost} in the end.${knew > 1 ? ` ${lost} knew ${spelt(knew)} things, and one learns them one after the other.` : ''}`
    : how === 'knew' ? `${who} had known it as well, and died first.` : `${who} had stood beside ${lost} for ${inDays(near.days)}, and ${more(near.left)} would have been enough.${then}`;
  return `It went with ${lost}${times > 1 ? (ORDINAL[times - 2] ? `, for the ${ORDINAL[times - 2]} time` : ', once more') : ''}. ${far} ${enough(s, craft)}`;
}
/** What is enough, for whoever wants it to stay. */
function enough(s: Hamlet, craft: Craft): string {
  const taught = taughtAt(craft);
  const bench = s.bench.at !== '' && s.bench.at !== taught && taught !== 'school' ? ' or your bench' : '';
  return `It takes ${inDays(TEACH / (taught === 'school' ? SCHOOL : HOME))} beside somebody who knows it at ${PLACE_SAY[taught]}${bench}, ${s.open.includes('school') && taught !== 'school' && lettered(s) ? `${spelt(TEACH / SCHOOL)} at the School, ` : ''}${spelt(TEACH)} elsewhere. Once two of them know it, one can go.`;
}
