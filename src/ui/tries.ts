import type { Game } from '../core/game.ts';
import type { Habit, HabitDraft, Life, Need } from '../core/types.ts';
import { byWorth, isSlate, LAST, SLATE, withSlate, type Slate, type Try } from '../twists/tasks.ts';
import { h } from './dom.ts';
import { sayCard } from './habits.ts';
import { sayCame } from './trial.ts';
import { capital, listed, nameIn } from './words.ts';

/** What has been tried for a night that somebody asks for: each slate by what was done to the one before it, with what the four nights came to, and one press to have it back. */

type Some = Pick<Slate, 'drafts' | 'struck'>;
const cardsOf = ({ when, ifs, dos }: Pick<HabitDraft, 'when' | 'ifs' | 'dos'>): string[] => [when, ...ifs, ...dos].map((x) => JSON.stringify(x));
const print = (x: HabitDraft): string => JSON.stringify([x.id, cardsOf(x)]);

/** What is on the one and not on the other. Two that have the same place, or stand for the same habit, are one that was written anew. */
function between(was: Some, now: Some): { anew: [old: HabitDraft, now: HabitDraft][]; more: HabitDraft[]; less: HabitDraft[]; struck: number[]; back: number[]; n: number } {
  const [old, is] = [new Set(was.drafts.map(print)), new Set(now.drafts.map(print))];
  const [gone, come] = [was.drafts.filter((x) => !is.has(print(x))), now.drafts.filter((x) => !old.has(print(x)))];
  const anew = come.flatMap((x): [HabitDraft, HabitDraft][] => { const y = gone.find((z) => (x.id !== undefined ? z.id === x.id : z.id === undefined && was.drafts.indexOf(z) === now.drafts.indexOf(x))); return y ? [[y, x]] : []; });
  const [more, less] = [come.filter((x) => !anew.some(([, y]) => y === x)), gone.filter((x) => !anew.some(([y]) => y === x))];
  const [struck, back] = [now.struck.filter((x) => !was.struck.includes(x)), was.struck.filter((x) => !now.struck.includes(x))];
  return { anew, more, less, struck, back, n: anew.length + more.length + less.length + struck.length + back.length };
}
/** So many cards that are others name a habit that was written anew. With more it is another habit. */
const FEW = 2;
/** So much of what was done is named, and the rest counted. */
const NAMED = 2;
/** What sets a slate apart from whichever of those that were tried is most like it, the later of two that are. */
export function sayTry(game: Game, life: Life, now: Some, tried: readonly Some[]): string {
  if (isBare(now)) return 'Your habits as they are';
  const ways = [...tried].reverse().map((x) => between(x, now));
  const least = ways.reduce((a, b) => (b.n < a.n ? b : a), ways[0] ?? between({ drafts: [], struck: [] }, now));
  const nameOf = (x: HabitDraft, all: readonly HabitDraft[]) => { const at = all.indexOf(x); return `“${nameIn(game, at < 0 ? life : { ...life, habits: withSlate(life.habits, { drafts: [...all], struck: [] }, life.now) }, { ...x, id: SLATE + Math.max(0, at) })}”`; };
  const own = (id: number) => { const x = life.habits.find((y) => y.id === id); return x ? `“${nameIn(game, life, x)}”` : 'a habit since forgotten'; };
  const written = ([old, x]: [HabitDraft, HabitDraft]) => {
    const [a, b] = [cardsOf(old), cardsOf(x)];
    const say = (of: HabitDraft, cards: string[], others: string[]) => cards.flatMap((y, i) => (others.includes(y) ? [] : [`“${sayCard(game, life, of, i)}”`]));
    const [come, gone] = [say(x, b, a), say(old, a, b)];
    return come.length > FEW ? `with ${nameOf(x, now.drafts)}` : come.length > 0 ? listed(come) : `without ${listed(gone)}`;
  };
  const all = [...least.anew.map(written), ...least.more.map((x) => `with ${nameOf(x, now.drafts)}`), ...least.less.map((x) => `without “${x.name}”`), ...least.struck.map((id) => `without ${own(id)}`), ...least.back.map((id) => `with ${own(id)} again`)];
  // What was there before anybody took note of what is tried is nothing that was done to another.
  if (tried.length === 0 && all.length > NAMED) return 'The slate as it was';
  return capital([...all.slice(0, NAMED), ...(all.length > NAMED ? [`and ${all.length - NAMED} more`] : [])].join(', '));
}

/** The best of them, and then the last few, the latest first. All others stand behind them. */
export function shownOf(tries: readonly Try[], needs: readonly Need[]): { best: Try | undefined; last: Try[]; others: Try[] } {
  const [best, ...rest] = byWorth(tries, needs);
  const last = tries.filter((x) => x !== best).slice(-LAST).reverse();
  return { best, last, others: rest.filter((x) => !last.includes(x)) };
}
/** Those lines of numbers in which any of them was not what is wanted. What all of them had is nothing to tell them apart by. */
const tellsApart = (tries: readonly Try[], needs: readonly Need[]): number[] => { const some = needs.flatMap((_, i) => (tries.some((x) => x.came.some((came) => !came[i]?.ok)) ? [i] : [])); return some.length > 0 ? some : needs[0] ? [0] : []; };

/** A list of them, for the sheet and for whoever has the cards of one before them. `now` is what is on the slate, and `isOld` says of one that its numbers are of other nights than those that are tried now. */
export function triesList(tries: readonly Try[], needs: readonly Need[], now: Some, isOld: (x: Try) => boolean, back: (at: number) => void): HTMLElement {
  const lines = tellsApart(tries, needs);
  const { best, last, others } = shownOf(tries, needs);
  const row = (x: Try, name = '') => {
    const on = isSlate(x, now);
    const say = lines.map((i) => `${needs[i]!.say}: ${x.came.map((came) => sayCame(needs[i]!, came[i]!)).join(', ')}`).join('; ');
    return h('button', { class: `try${on ? ' on' : ''}${isOld(x) ? ' old' : ''}`, disabled: on, 'aria-label': `${on ? 'On the slate now' : 'Have it back'}: ${name && `${name}, `}${x.say}. ${say}`, onclick: () => back(tries.indexOf(x)) },
      h('span', { class: 'what' }, name && h('b', {}, `${name} `), x.say, on && h('small', {}, ' on the slate now')),
      h('span', { class: 'numbers' }, ...lines.flatMap((i) => x.came.map((came) => h('i', { class: came[i]!.ok ? 'met' : 'missed' }, sayCame(needs[i]!, came[i]!))))));
  };
  return h('div', { class: 'tries' }, best && row(best, best.ok ? 'It did:' : 'Best:'), ...last.map((x) => row(x)),
    others.length > 0 && h('details', { class: 'by-place' }, h('summary', {}, `${others.length} more`), ...others.map((x) => row(x))));
}
/** Whether there is nothing on it. */
export const isBare = ({ drafts, struck }: Some): boolean => drafts.length + struck.length === 0;
/** The slate on which a habit stands in these words, in the place of the one that it has there or of one's own. */
export function slateWith(slate: Slate, own: readonly Habit[], at: number | undefined, x: HabitDraft): Some {
  const mine = own.find((y) => y.id === x.id);
  const as = ({ id, name, when, ifs, dos }: HabitDraft): HabitDraft => ({ ...(id !== undefined && mine && { id }), name, when, ifs, dos });
  if (at !== undefined) return { drafts: slate.drafts.toSpliced(at, 1, as(x)), struck: slate.struck };
  const others = slate.drafts.filter((y) => y.id === undefined || y.id !== x.id);
  return { drafts: mine && JSON.stringify(cardsOf(mine)) === JSON.stringify(cardsOf(x)) ? others : [...others, as(x)], struck: slate.struck };
}
