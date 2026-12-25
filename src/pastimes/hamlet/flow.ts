import type { Habit, HabitDraft, Life } from '../../core/types.ts';
import { isAble, isTold, lacks, lasting, listed, season, spelt, wise, type Hamlet } from './rules.ts';
import { empty } from './table.ts';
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
/** Which of the habits there are now stand against each other in the Field, where some take people from there: “…” and “…” have taken nine of them out of the Field within a year, and “…” has put four there. */
export function against(s: Hamlet, habits: readonly Habit[]): string {
  const all = habits.filter((h) => h.on).map((h) => {
    const [x, y] = [s.flow.now[h.id], s.flow.last[h.id]].map((of) => (of?.made === h.made ? of : undefined));
    return { name: `“${h.name}”`, put: (x?.put ?? 0) + (y?.put ?? 0), took: (x?.took ?? 0) + (y?.took ?? 0) };
  });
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

/** The habit whose words they know by heart, where some of those who dig were sent there by them: of several with the same words the one that has said them most. With what that costs, for whoever asks why so few bowls are filled. */
export function byHeart(s: Hamlet, habits: readonly Habit[]): { h: Habit; say: string } | undefined {
  if (!wise(s)) return undefined;
  const dig = s.people.filter((p) => p.at === 'field' && p.trait !== 'goat' && isAble(s, p));
  const half = dig.filter(isTold).length;
  const says = habits.filter((h) => h.on && h.dos.some((d) => d.p === 'hamlet' && d.key === 'put' && `${d.args.who}|${d.args.to}` === s.rule));
  const [h] = says.sort((a, b) => b.done - a.done);
  if (!h || half === 0) return undefined;
  const who = half === dig.length ? (half === 1 ? 'The one who digs does' : half === 2 ? 'Both of those who dig do' : `All ${spelt(half)} who dig do`) : `${cap(spelt(half))} of the ${spelt(dig.length)} who dig ${half === 1 ? 'does' : 'do'}`;
  return { h, say: `${who} half of what they could, since they have heard the same for ${spelt(s.years)} years. Whoever is told in other words does all of it.` };
}

/** Whatever waits for one of these is asked while something still grows. */
const IN_TIME = ['scant', 'bowl'];
/** What a habit begins with that sees to it in time, where there is not enough and none does: while something still grows, and not once there is nothing. */
export function inTime(life: Life): HabitDraft | undefined {
  const s = life.pastimes.hamlet!.s as Hamlet;
  if (!('signal:hamlet.scant' in life.firsts) || life.habits.some((h) => h.on && h.when.p === 'hamlet' && IN_TIME.includes(h.when.key))) return undefined;
  if (!lacks(s).some((x) => x.key === 'grain') && !(season(s.day) >= 2 && lasting(s, 'grain')!.short > 0)) return undefined;
  return { name: 'A new habit', when: { p: 'hamlet', key: 'scant' }, ifs: [], dos: [{ p: 'hamlet', key: 'thin', args: {} }] };
}

/** From so many places somebody is called: in 36 villages that were getting fewer there were 1.6 more of them for it in the second year and 1.2 in the third, when nothing was left of what a hand had done once. */
const CALLS = 3;
/** What a habit begins with that goes on with what a hand can only do once, where more of them are wanted in the Field and no habit sees to it. */
export function goesOn(life: Life, light: number): HabitDraft | undefined {
  const s = life.pastimes.hamlet!.s as Hamlet;
  if (!('signal:hamlet.bowl' in life.firsts) || life.habits.some((h) => h.on && h.when.p === 'hamlet' && h.when.key === 'bowl') || empty(s, light) === 0 || !helps(s, light).some((x) => x.to === 'field')) return undefined;
  const at = (x: string) => s.people.filter((p) => p.at === x && isAble(s, p)).length;
  const from = s.open.filter((x) => x !== 'edge' && x !== 'field').sort((a, b) => at(b) - at(a)).slice(0, CALLS);
  return { name: 'A new habit', when: { p: 'hamlet', key: 'bowl' }, ifs: [], dos: from.map((x) => ({ p: 'hamlet', key: 'put', args: { who: `@from-${x}`, to: 'field' } })) };
}
