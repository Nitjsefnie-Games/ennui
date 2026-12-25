import { cardsHeld, mind, roomFor } from '../../core/habits.ts';
import type { Habit, HabitDraft, Life } from '../../core/types.ts';
import { isAble, lacks, lasting, listed, season, spelt, type Hamlet } from './rules.ts';
import { empty, halfway, moved, table } from './table.ts';
import { cap } from './tales.ts';
import { helps } from './wanes.ts';

/** Whom each habit has put in the Field, and taken from there while something grew, by its number and as it was written then: this year, and in the one before it. */
export interface Flow { now: Record<string, Pushed>; last: Record<string, Pushed> }
interface Pushed { made: number; put: number; took: number }
export const noFlow = (): Flow => ({ now: {}, last: {} });
export function pushes(s: Hamlet, habit: number, made: number, key: 'put' | 'took'): void {
  if (habit <= 0) return;
  const old = s.flow.now[habit];
  // What it did as it was written before is no matter of what it says now.
  const it = old?.made === made ? old : (s.flow.now[habit] = { made, put: 0, took: 0 });
  it[key] += 1;
}
export function turnsYear(s: Hamlet): void { s.flow = { now: {}, last: s.flow.now }; }

/** So many are named on either side: a phone has to have room for both. */
const NAMED = 1;
/** How many people one has put in the Field or taken from there within a year, as it is written now. */
const flowed = (s: Hamlet, h: Habit, key: 'put' | 'took'): number => [s.flow.now[h.id], s.flow.last[h.id]].reduce((n, x) => n + (x?.made === h.made ? x[key] : 0), 0);
/** Which of the habits there are now stand against each other in the Field, where some take people from there: “…” and “…” have taken nine of them out of the Field within a year, and “…” has put four there. */
export function against(s: Hamlet, habits: readonly Habit[]): string {
  const all = habits.filter((h) => h.on).map((h) => ({ name: `“${h.name}”`, put: flowed(s, h, 'put'), took: flowed(s, h, 'took') }));
  const side = (key: 'put' | 'took') => {
    const those = all.filter((x) => x[key] > 0).sort((a, b) => b[key] - a[key]);
    const names = [...new Set(those.map((x) => x.name))];
    const more = names.length - NAMED;
    return { n: those.reduce((sum, x) => sum + x[key], 0), one: names.length === 1, who: listed([...names.slice(0, NAMED), ...(more > 0 ? [`${spelt(more)} more`] : [])]) };
  };
  const [took, put] = [side('took'), side('put')];
  if (took.n === 0) return '';
  return `${took.who} ${took.one ? 'has' : 'have'} taken ${spelt(took.n)} of them out of the Field lately, and ${put.n === 0 ? 'no habit of yours has put anybody there' : `${put.one ? `${put.who} has` : 'others have'} put ${spelt(put.n)} there`}.`;
}

/** The habit whose words they know by heart, where some of those who dig do half for it, with what that costs: of several with the same words the one that has sent most of them. */
export function byHeart(s: Hamlet, habits: readonly Habit[], light = 700): { h: Habit; say: string } | undefined {
  const half = halfway(s);
  const sent = (h: Habit) => half.filter((p) => p.by === h.id).length;
  const [h] = habits.filter((x) => x.on && x.dos.some((d) => d.p === 'hamlet' && d.key === 'put' && `${d.args.who}|${d.args.to}` === s.rule)).sort((a, b) => sent(b) - sent(a) || b.done - a.done);
  if (!h || half.length === 0) return undefined;
  const [n, dig] = [half.length, s.people.filter((p) => p.at === 'field' && p.trait !== 'goat' && isAble(s, p)).length];
  const who = n < dig ? `${cap(spelt(n))} of the ${spelt(dig)} who dig ${n === 1 ? 'does' : 'do'}` : n === 1 ? 'The one who digs does' : n === 2 ? 'Both who dig do' : `All ${spelt(n)} who dig do`;
  const less = table(moved(s, half, 'field'), light).full - table(s, light).full;
  return { h, say: `${who} only half of what they could, and so does everybody else whom it sends.${less > 0 ? ` With all of it ${less === 1 ? 'one bowl more' : `${spelt(less)} bowls more`} would be filled.` : ''}` };
}

/** The same for whoever has no more room in their head: fewer hands, or in the place of the one that takes most people out of the Field, which has an `id` then. */
function fitting(life: Life, draft: HabitDraft): HabitDraft | undefined {
  const free = mind(life) - cardsHeld(life);
  const s = life.pastimes.hamlet!.s as Hamlet;
  const fits = (room: number): HabitDraft | undefined => (room < 2 ? undefined : { ...draft, dos: draft.dos.slice(0, room - 1) });
  const most = life.habits.filter((h) => h.on && !h.nature && flowed(s, h, 'took') > 0).sort((a, b) => flowed(s, b, 'took') - flowed(s, a, 'took'))[0];
  const there = most && fits(free + roomFor(life, most));
  return fits(free) ?? (there && { ...there, id: most.id });
}

/** Whether there is a habit that does this for that. */
const does = (life: Life, when: string, is: (d: HabitDraft['dos'][number]) => boolean): boolean => life.habits.some((h) => h.on && h.when.p === 'hamlet' && h.when.key === when && h.dos.some((d) => d.p === 'hamlet' && is(d)));
/** Whether somebody is called to the Field from some other place for an empty bowl. */
const calls = (life: Life): boolean => does(life, 'bowl', (d) => d.key === 'put' && !!d.args.who?.startsWith('@from-') && d.args.to === 'field');
/** Whether any habit sees to it while something still grows, by soup or by hands for the Field: one that does something else on the same occasion sees to something else. */
export const inTimeAlready = (life: Life): boolean => ['scant', 'bowl'].some((when) => does(life, when, (d) => d.key === 'thin' || (d.key === 'put' && ['field', '@missed'].includes(d.args.to ?? ''))));
/** With so many of them soup after the hands makes it worse: it takes days off those who dig, and there are too few hands as it is. */
const CROWD = 15;
/**
 * What a habit begins with that sees to it in time, where there is not enough: while something still grows, and not once there is nothing. That somebody or other is sent to the Field for it is not enough, or there would be
 * enough. Where bowls stay empty year in, year out it is hands from everywhere first, and then soup for the winter: over four villages of eleven or twelve something was lacking on 36 days of a hundred, on 22 with the hands and
 * on 14 with both, and over four of seventeen to twenty on 49, 27 and 34.
 */
export function inTime(life: Life, light = 700): HabitDraft | undefined {
  const s = life.pastimes.hamlet!.s as Hamlet;
  if (!lacks(s).some((x) => x.key === 'grain') && !(season(s.day) >= 2 && lasting(s, 'grain')!.short > 0)) return undefined;
  const hands = goesOn(life, light);
  if (hands || !('signal:hamlet.scant' in life.firsts) || does(life, 'scant', (d) => d.key === 'thin') || (s.people.length >= CROWD && empty(s, light) > 0 && calls(life))) return hands;
  return fitting(life, { name: 'A new habit', when: { p: 'hamlet', key: 'scant' }, ifs: [], dos: [{ p: 'hamlet', key: 'thin', args: {} }] });
}

/** From so many places somebody is called: in 36 villages that were getting fewer there were 1.6 more of them for it in the second year and 1.2 in the third, when nothing was left of what a hand had done once. */
const CALLS = 3;
/** What a habit begins with that goes on with what a hand can only do once, where more of them are wanted in the Field and no habit sees to it. */
export function goesOn(life: Life, light: number): HabitDraft | undefined {
  const s = life.pastimes.hamlet!.s as Hamlet;
  if (!('signal:hamlet.bowl' in life.firsts) || calls(life) || table(s, light).full > s.people.length || !helps(s, light).some((x) => x.to === 'field')) return undefined;
  const at = (x: string) => s.people.filter((p) => p.at === x && isAble(s, p)).length;
  const from = s.open.filter((x) => x !== 'edge' && x !== 'field').sort((a, b) => at(b) - at(a)).slice(0, CALLS);
  return fitting(life, { name: 'A new habit', when: { p: 'hamlet', key: 'bowl' }, ifs: [], dos: from.map((x) => ({ p: 'hamlet', key: 'put', args: { who: `@from-${x}`, to: 'field' } })) });
}
