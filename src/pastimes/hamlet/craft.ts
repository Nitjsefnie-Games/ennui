import type { Habit } from '../../core/types.ts';
import { crafts, FINDINGS, learning, PLACE_SAY, spelt, TEACH, wise, type Craft, type Hamlet, type Person, type Place } from './rules.ts';

/** What each day beside somebody who knows something comes to, of the `TEACH` that it takes: at the School, where it is taught best or on the bench, and anywhere else. */
const [SCHOOL, HOME, HEDGE] = [4, 2, 1];
export const lettered = (s: Hamlet): boolean => s.people.some((p) => p.knows & FINDINGS.find((f) => f.craft === 'letters')!.bit);
export const pace = (s: Hamlet, p: Person, taught: Place, letters: boolean): number => (p.at === 'school' && letters ? SCHOOL : taught === p.at || (s.bench.at !== '' && p.at === s.bench.at) ? HOME : HEDGE);
/** Whoever has seen through the card that has put them there only listens every other day. */
const slow = (s: Hamlet, p: Person): number => (wise(s) && !p.kept ? 2 : 1);
const taughtAt = (craft: Craft): Place => FINDINGS.find((f) => f.craft === craft)!.taught;
const daysOf = (s: Hamlet, p: Person, craft: Craft, points: number): number => Math.ceil(points / pace(s, p, taughtAt(craft), lettered(s))) * slow(s, p);
/** For how many days yet somebody has to stand where they are until they know what they are learning, and for how many whoever has not begun would. */
export const daysLeft = (s: Hamlet, p: Person, craft: Craft): number => daysOf(s, p, craft, TEACH - p.lesson);
export const daysBeside = (s: Hamlet, p: Person, craft: Craft): number => daysOf(s, { ...p, kept: true }, craft, TEACH);

/** How far anybody has got with something beside the only one who knew it, and what came between: that is what there is to be found out once it is lost. */
export interface Near {
  /** Who was the only one, and who had got furthest: '' for nobody. */
  of: number;
  who: string;
  days: number;
  left: number;
  /** What came between: one of the two was put somewhere (`to`), by hand or by a habit as it was written then, or went to sit down by themselves, or died. */
  how: 'pupil' | 'teacher' | 'bench' | 'died';
  to: Place | '';
  by: number;
  made: number;
  /** With whom it went, and how many things that one knew. */
  lost?: string;
  knew?: number;
}
const onlyOne = (s: Hamlet, bit: number): Person | undefined => { const all = s.people.filter((p) => p.knows & bit); return all.length === 1 ? all[0] : undefined; };
function takes(s: Hamlet, p: Person, how: Near['how'], to: Place | '', by: number, made: number): void {
  const lesson = learning(s, p);
  if (!lesson) return;
  const teacher = onlyOne(s, FINDINGS.find((f) => f.craft === lesson.what)!.bit);
  if (!teacher || teacher.name !== lesson.from) return;
  const old = s.near[lesson.what];
  // What somebody has learnt of something else counts for the next thing, and was not learnt here.
  const days = Math.max(1, Math.min(daysOf(s, p, lesson.what, p.lesson), s.day - Math.max(p.since, teacher.since)));
  if (old && old.lost === undefined && old.of === teacher.id && old.days > days) return;
  s.near[lesson.what] = { of: teacher.id, who: p.name, days, left: daysLeft(s, p, lesson.what), how, to, by, made };
}
/** Somebody goes elsewhere, and with that a lesson is over that nobody else could give, or get. Asked just before they do. */
export function breaksOff(s: Hamlet, p: Person, to: Place, by: number, made: number, bench = false): void {
  if (p.at === '' || p.at === to) return;
  if (p.lesson > 0) takes(s, p, 'pupil', to, by, made);
  if (p.knows !== 0) for (const x of s.people) if (x !== p && x.at === p.at && x.lesson > 0 && learning(s, x)?.from === p.name) takes(s, x, bench ? 'bench' : 'teacher', to, by, made);
}
/** Whoever is learning something from somebody who is just about to die. */
export function brokenBy(s: Hamlet, p: Person): void {
  if (p.at !== '' && p.knows !== 0) for (const x of s.people) if (x !== p && x.at === p.at && x.lesson > 0 && learning(s, x)?.from === p.name) takes(s, x, 'died', '', 0, 0);
}
/** Nobody knows it any more, and it went with this one. */
export function goesWith(s: Hamlet, craft: Craft, { id, name, knows }: Pick<Person, 'id' | 'name' | 'knows'>): void {
  const near = s.near[craft];
  s.near[craft] = { ...(near?.of === id && near.lost === undefined ? near : { of: id, who: '', days: 0, left: 0, how: 'died', to: '', by: 0, made: 0 }), lost: name, knew: crafts(knows).length };
}

const days = (n: number): string => (n === 1 ? 'one day' : `${spelt(n)} days`);
const more = (n: number): string => (n === 1 ? 'one more' : `${spelt(n)} more`);
const ORDINAL = ['second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth'];
/** So many times something has to have been lost in this village before anybody has gone over how that came about. */
const AGAIN = 2;
/** What there would have had to be for it not to be forgotten: how far it had got, what came between, and what is enough. Nothing the first time that anything is lost, nor of what was lost before that was written down. */
export function whyLost(s: Hamlet, craft: Craft, habits: readonly Habit[]): string {
  const near = s.near[craft];
  if (!near?.lost || !s.lost.includes(craft) || Object.values(s.gone).reduce((a, b) => a + b, 0) < AGAIN) return '';
  const [times, { who, lost, how, by, knew = 1 }] = [s.gone[craft] ?? 1, near];
  const to = near.to === '' ? '' : PLACE_SAY[near.to];
  const whom = how === 'pupil' ? who : lost;
  const habit = habits.find((h) => h.id === by && h.made === near.made)?.name;
  const then = how === 'died' ? '' : how === 'bench' ? ` Then ${lost} went to sit down at ${to}.` : by > 0 ? ` Then ${habit ? `“${habit}”` : 'a habit'} took ${whom} to ${to}.` : ` Then you put ${whom} at ${to}.`;
  return `It went with ${lost}${times > 1 ? (ORDINAL[times - 2] ? `, for the ${ORDINAL[times - 2]} time` : ', once more') : ''}. ${who === '' ? knew > 1 ? `Nobody had got as far as that with ${lost}, who knew ${spelt(knew)} things, and one learns them one after the other.` : `Nobody had begun to learn it from ${lost}.` : `${who} had stood beside ${lost} for ${days(near.days)}, and ${more(near.left)} would have been enough.${then}`} ${enough(s, craft)}`;
}
/** What is enough, for whoever wants it to stay. */
function enough(s: Hamlet, craft: Craft): string {
  const taught = taughtAt(craft);
  const bench = s.bench.at !== '' && s.bench.at !== taught && taught !== 'school' ? ' or your bench' : '';
  return `It takes ${days(TEACH / (taught === 'school' ? SCHOOL : HOME))} beside somebody who knows it at ${PLACE_SAY[taught]}${bench}, ${s.open.includes('school') && taught !== 'school' ? `${spelt(TEACH / SCHOOL)} at the School, ` : ''}${spelt(TEACH)} elsewhere. Once two of them know it, one can go.`;
}
