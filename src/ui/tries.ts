import type { Game } from '../core/game.ts';
import { titleOf } from '../core/habits.ts';
import { shortBy } from '../core/tasks.ts';
import { OPS } from '../core/habits.ts';
import type { DoCard, Habit, HabitDraft, IfCard, Life, Need, WhenCard } from '../core/types.ts';
import { byWorth, doesIt, isBare, LAST, SLATE, triedOf, withSlate, type Slate, type Try } from '../twists/tasks.ts';
import { h } from './dom.ts';
import { sayCard } from './habits.ts';
import { aboutOf, sayCame } from './trial.ts';
import { capital, listed, nameIn, sayChoice, sayValue, sayWord } from './words.ts';

/** What has been tried for a night that somebody asks for: each slate by what was done to the one before it, with what the four nights came to, and one press to have it back. */

type Some = Pick<Slate, 'drafts' | 'struck'>;
const cardsOf = ({ when, ifs, dos }: Pick<HabitDraft, 'when' | 'ifs' | 'dos'>): string[] => [when, ...ifs, ...dos].map((x) => JSON.stringify(x));
const print = (x: HabitDraft): string => JSON.stringify([x.id, cardsOf(x)]);

/** What is on the one and not on the other. Two that have the same place, or stand for the same habit, are one that was written anew. */
export function between(was: Some, now: Some): { anew: [old: HabitDraft, now: HabitDraft][]; more: HabitDraft[]; less: HabitDraft[]; struck: number[]; back: number[]; n: number } {
  const [old, is] = [new Set(was.drafts.map(print)), new Set(now.drafts.map(print))];
  const [gone, come] = [was.drafts.filter((x) => !is.has(print(x))), now.drafts.filter((x) => !old.has(print(x)))];
  const anew = come.flatMap((x): [HabitDraft, HabitDraft][] => { const y = gone.find((z) => (x.id !== undefined ? z.id === x.id : z.id === undefined && was.drafts.indexOf(z) === now.drafts.indexOf(x))); return y ? [[y, x]] : []; });
  const [more, less] = [come.filter((x) => !anew.some(([, y]) => y === x)), gone.filter((x) => !anew.some(([y]) => y === x))];
  const [struck, back] = [now.struck.filter((x) => !was.struck.includes(x)), was.struck.filter((x) => !now.struck.includes(x))];
  return { anew, more, less, struck, back, n: anew.length + more.length + less.length + struck.length + back.length };
}
/** So many cards that are others name a habit that was written anew. With more it is another habit. */
const FEW = 2;
/** What there is to say of one on which nothing else is written than before. */
const NAMELESS = 'The same in another order';
const AS_THEY_ARE = 'Your habits as they are';
/** What is another word on a card of the same kind, and what stood there before, with nothing of what both of them say. Nothing where they are not about the same. */
function sayOther(game: Game, life: Life, was: WhenCard | IfCard | DoCard, now: WhenCard | IfCard | DoCard): [now: string, was?: string] | undefined {
  if (was.p !== now.p || was.key !== now.key) return undefined;
  // Of the same word it is enough to say that it is so now, or is not.
  if ('op' in was && 'op' in now && was.v === now.v && [was.op, now.op].every((x) => x === 'is' || x === 'isNot')) return [`${sayWord(game, 'senses', now, life)} ${OPS[now.op]} ${sayValue(game, now)}`];
  if ('op' in was && 'op' in now) return [`${sayWord(game, 'senses', now, life)} ${OPS[now.op]} ${sayValue(game, now)}`, `${was.op === now.op ? '' : `${OPS[was.op].replace(/^is /, '')} `}${sayValue(game, was)}`];
  if (!('args' in was && 'args' in now)) return undefined;
  const slots = Object.keys(now.args).filter((x) => now.args[x] !== was.args[x]);
  const say = (c: DoCard) => listed(slots.map((x) => sayChoice(game, c, x, life.pastimes[c.p]?.s)));
  return slots.length === 0 ? undefined : [say(now), say(was)];
}
/** So much of what was done is named, and the rest counted. */
const NAMED = 2;
/** What was done to whichever of those that were tried is most like it, the later of two that are. */
function leastBetween(now: Some, tried: readonly Some[]): ReturnType<typeof between> {
  const ways = [...tried].reverse().map((x) => between(x, now));
  return ways.reduce((a, b) => (b.n < a.n ? b : a), ways[0] ?? between({ drafts: [], struck: [] }, now));
}
/** What sets a slate apart from that one, with what was there before. */
export function sayTry(game: Game, life: Life, now: Some, tried: readonly Some[]): string {
  if (isBare(now)) return AS_THEY_ARE;
  const least = leastBetween(now, tried);
  const nameOf = (x: HabitDraft, all: readonly HabitDraft[]) => { const at = all.indexOf(x); return `“${nameIn(game, at < 0 ? life : { ...life, habits: withSlate(life.habits, { drafts: [...all], struck: [] }, life.now) }, { ...x, id: SLATE + Math.max(0, at) })}”`; };
  /** What has been kept for good, or laid to rest, since it was tried is no part of the slate any more, and nobody has done without it. */
  const isKept = (x: HabitDraft) => life.habits.some((y) => y.on && cardsOf(y).join() === cardsOf(x).join());
  const rests = (id: number) => life.habits.some((x) => x.id === id && !x.on);
  const own = (id: number) => { const x = life.habits.find((y) => y.id === id); return x ? `“${nameIn(game, life, x)}”` : 'a habit since forgotten'; };
  const written = ([old, x]: [HabitDraft, HabitDraft]) => {
    const [a, b] = [cardsOf(old), cardsOf(x)];
    const alone = (cards: string[], others: string[]) => cards.flatMap((y, i) => (others.includes(y) ? [] : [i]));
    const say = (of: HabitDraft, those: number[]) => listed(those.map((i) => `“${sayCard(game, life, of, i)}”`));
    const [come, gone] = [alone(b, a), alone(a, b)];
    if (come.length + gone.length === 0) return `${nameOf(x, now.drafts)} with the same cards, in another order or number`;
    if (come.length > FEW) return `with ${nameOf(x, now.drafts)}`;
    // Which habit it is stands last, and only where there are several: what they all have in common tells nobody which of them was which.
    const on = now.drafts.length > 1 ? `, in ${nameOf(x, now.drafts)}` : '';
    const at = (of: HabitDraft, i: number) => [of.when, ...of.ifs, ...of.dos][i]!;
    const anew: string[] = [];
    // A card that asks the same with another word says that word.
    const more = come.filter((i) => {
      const [k, words] = gone.flatMap((j, n) => { const y = sayOther(game, life, at(old, j), at(x, i)); return y ? [[n, y.join(', and not ')] as const] : []; })[0] ?? [];
      if (words !== undefined) { anew.push(words); gone.splice(k!, 1); }
      return words === undefined;
    });
    return `${[...(more.length > 0 ? [`${say(x, more)}${gone.length > 0 && gone.length <= FEW ? `, and not ${say(old, gone)}` : ''}`] : gone.length > 0 ? [`without ${say(old, gone)}`] : []), ...anew].join('; ')}${on}`;
  };
  const all = [...least.anew.map(written), ...least.more.map((x) => `with ${nameOf(x, now.drafts)}`), ...least.less.map((x) => (isKept(x) ? `“${titleOf(game.pastimes, x, life)}” is yours for good` : `without “${titleOf(game.pastimes, x, life)}”`)), ...least.struck.map((id) => `without ${own(id)}`), ...least.back.map((id) => (rests(id) ? `${own(id)} rests for good` : `with ${own(id)} again`))];
  // What was there before anybody took note of what is tried is nothing that was done to another.
  if (tried.length === 0 && all.length > NAMED) return 'The slate as it was';
  if (all.length === 0) return NAMELESS;
  return capital([...all.slice(0, NAMED), ...(all.length > NAMED ? [`and ${all.length - NAMED} more`] : [])].join(', '));
}

/** A name of a habit that is longer than this goes without what tells it from others of its kind. */
const LONG = 60;
/** The one thing that sets a slate apart, for the list of all that was tried: what was there before stands on the one before it. Where another is called so already it is said in full. */
export function callTry(game: Game, life: Life, now: Some, tried: readonly (Some & Partial<Pick<Try, 'say'>>)[]): string {
  const full = sayTry(game, life, now, tried);
  const { anew: [first], more, n } = leastBetween(now, tried);
  const title = (x: HabitDraft) => titleOf(game.pastimes, x, life);
  const named = (x: HabitDraft) => { const name = nameIn(game, { ...life, habits: withSlate(life.habits, { drafts: now.drafts, struck: [] }, life.now) }, { ...x, id: SLATE + now.drafts.indexOf(x) }); return `“${name.length > LONG ? title(x) : name}”`; };
  const [one, cards] = first ? sayWritten(game, life, now, first, title) : [more[0] && `with ${named(more[0])}`, 1];
  if (full === AS_THEY_ARE || !one || (tried.length === 0 && n > NAMED)) return full;
  const others = n - 1 + cards - 1;
  const rest = others > 0 ? `, and ${others} more` : '';
  const ways = [one, ...(first && title(first[0]) !== title(first[1]) ? [`with “${title(first[1])}”, and not “${title(first[0])}”`] : [])].map((x) => capital(x + rest));
  return ways.find((way) => !tried.some((x) => x.say === way)) ?? full;
}
/** One that was written anew, by the first card on it that is another one now, and how many there are. */
function sayWritten(game: Game, life: Life, { drafts }: Some, [old, now]: [HabitDraft, HabitDraft], title: (x: HabitDraft) => string): [say: string, cards: number] {
  const [was, is] = [old, now].map(({ when, ifs, dos }) => [when, ...ifs, ...dos]) as [(WhenCard | IfCard | DoCard)[], (WhenCard | IfCard | DoCard)[]];
  const others = (all: typeof was, but: typeof was) => all.filter((x) => !but.some((y) => JSON.stringify(x) === JSON.stringify(y)));
  const [come, gone] = [others(is, was), others(was, is)];
  // With another deed, or another moment for it as well, it is another habit.
  if (come.some((x) => 'args' in x) && (drafts.length > 1 || come.length > 1)) return [`with “${title(now)}”`, 1];
  const x = come[0] ?? gone[0];
  if (!x) return [`“${title(now)}” in another order`, 1];
  const changed = come[0] && gone.map((y) => sayOther(game, life, y, x)?.[0]).find((y) => y !== undefined);
  const on = drafts.some((y) => y !== now && y.ifs.some((c) => 'op' in x && c.p === x.p && c.key === x.key)) ? `, in “${title(now)}”` : '';
  return [`${changed ?? `${come[0] ? '' : 'without '}“${sayCard(game, life, come[0] ? now : old, (come[0] ? is : was).indexOf(x))}”`}${on}`, Math.max(1, come.length)];
}

/** The best of them, and then the last few, the latest first. All others stand behind them. `but` stands somewhere else already. */
export function shownOf(tries: readonly Try[], needs: readonly Need[], but?: Try): { best: Try | undefined; last: Try[]; others: Try[] } {
  const [best, ...rest] = byWorth(tries, needs);
  const last = tries.filter((x) => x !== best && x !== but).slice(-LAST).reverse();
  return { best: best === but ? undefined : best, last, others: rest.filter((x) => x !== but && !last.includes(x)) };
}
/** Those lines of numbers in which any of them was not what is wanted. What all of them had is nothing to tell them apart by. */
const tellsApart = (tries: readonly Try[], needs: readonly Need[]): number[] => { const some = needs.flatMap((_, i) => (tries.some((x) => x.came.some((came) => !came[i]?.ok)) ? [i] : [])); return some.length > 0 ? some : needs[0] ? [0] : []; };

/** Of how much was missing at first there may be so much left for each of the large steps, and at first it has to have been worth a step: something that is nearly there needs none. */
const [STEPS, WORTH] = [[1 / 2, 1 / 5, 1 / 20], 0.5];
/** By how much what is wanted was missed on these nights. */
export const farOf = (came: Try['came'], needs: readonly Need[]): number => came.reduce((sum, x) => sum + shortBy(needs, x), 0) / Math.max(1, came.length);
/** How many large steps nearer to what is wanted these nights are than the first ones were. Once they are what is wanted there are none any more: that is said by itself. */
export function stepsFrom(began: Try['came'], came: Try['came'], needs: readonly Need[]): number {
  const [first, now] = [farOf(began, needs), farOf(came, needs)];
  return first < WORTH || now === 0 || began.some((x) => x.length !== needs.length) ? 0 : STEPS.filter((x) => now <= first * x).length;
}
const NEARER = [
  'More than half of what was missing is not missing any more. Nobody has noticed but you, and now the page.',
  'Four fifths of what was missing are there. Whoever has asked for it has heard, and has begun to look for a clean shirt.',
  'There is next to nothing missing. They say that this is the longest part.',
];
/** What somebody is told once at each of those steps, with what came the longest way: how it was at first, and how it is. */
export function sayNearer(step: number, began: Try['came'], came: Try['came'], needs: readonly Need[]): string {
  const by = needs.map((need, i) => [began, came].map((all) => farOf(all.map((x) => [x[i]!]), [need])) as [number, number]).map(([a, b]) => a - b);
  const i = by.indexOf(Math.max(...by));
  const row = (all: Try['came']) => listed(all.map((x) => sayCame(needs[i]!, x[i]!)));
  return `${NEARER[step - 1]} ${capital(aboutOf(needs[i]!))}: ${row(came)}, and ${row(began)} at first.`;
}

/** What one of them is called, everywhere. */
export const nameOfTry = ({ no, say }: Pick<Try, 'no' | 'say'>): [no: string, say: string] => [`Try ${no}.`, say || NAMELESS];
/** A list of them, for the sheet and for whoever has the cards of one before them. `now` is what is on the slate, which has a line of its own above the numbers on the `sheet`, and `isOld` says of one that its numbers are of other nights than those that are tried now. `tonight` is what is known of tonight with one of them. */
export function triesList(tries: readonly Try[], needs: readonly Need[], now: Try | undefined, isOld: (x: Try) => boolean, back: (at: number) => void, began: Try['came'] | undefined, sheet: boolean, tonight: (x: Try) => string): HTMLElement {
  const lines = tellsApart(tries, needs);
  const { best, last, others } = shownOf(tries, needs, sheet ? now : undefined);
  const numbers = (all: Try['came']) => h('span', { class: 'numbers' }, ...lines.flatMap((i) => all.map((came) => h('i', { class: came[i]!.ok ? 'met' : 'missed' }, sayCame(needs[i]!, came[i]!)))));
  const row = (x: Try, name = '') => {
    const on = x === now;
    const say = lines.map((i) => `${needs[i]!.say}: ${x.came.map((came) => sayCame(needs[i]!, came[i]!)).join(', ')}`).join('; ');
    return h('button', { class: `try${on ? ' on' : ''}${isOld(x) ? ' old' : ''}`, disabled: on, 'aria-label': `${on ? 'On the slate now' : 'Have it back'}: ${name && `${name} `}try ${x.no}, ${x.say || NAMELESS}. ${say}`, onclick: () => back(tries.indexOf(x)) },
      h('span', { class: 'what' }, h('b', {}, `${name && `${name} `}${x.no}. `), x.say || NAMELESS, on ? h('small', {}, ' on the slate now') : tonight(x) !== '' && h('small', {}, ` ${tonight(x)}`)),
      numbers(x.came));
  };
  return h('div', { class: 'tries' }, best && row(best, doesIt(best) ? 'It did:' : best.ok ? 'It did on other nights:' : 'Best:'), ...last.map((x) => row(x)),
    others.length > 0 && h('details', { class: 'by-place' }, h('summary', {}, `${others.length} more`), ...others.map((x) => row(x)), triedOf(tries) > tries.length && h('p', { class: 'note' }, `Of ${triedOf(tries)} that were tried the best are remembered, and the last few.`)),
    // Where somebody began is worth knowing for as long as it is another place.
    !!began && began.every((x) => x.length === needs.length) && !tries.some((x) => JSON.stringify(x.came) === JSON.stringify(began)) && h('p', { class: 'try began' }, h('span', { class: 'what' }, h('b', {}, 'At first')), numbers(began)));
}
/** All that have been on a slate and are not on it now, nor among one's own in these words, the last of them first. Of those that were tried only for a moment while the cards were being written there are as many. */
export function tookUp(tries: readonly Try[], now: Some, own: readonly Pick<Habit, 'when' | 'ifs' | 'dos'>[]): HabitDraft[] {
  const seen = new Set([...now.drafts, ...own].map((x) => cardsOf(x).join()));
  return [...tries].sort((a, b) => b.no - a.no).flatMap((x) => [...x.drafts].reverse()).filter((x) => { const key = cardsOf(x).join(); return !seen.has(key) && !!seen.add(key); });
}
/** The slate on which a habit stands in these words, in the place of the one that it has there or of one's own. */
export function slateWith(slate: Slate, own: readonly Habit[], at: number | undefined, x: HabitDraft): Some {
  const mine = own.find((y) => y.id === x.id);
  const as = ({ id, name, when, ifs, dos }: HabitDraft): HabitDraft => ({ ...(id !== undefined && mine && { id }), name, when, ifs, dos });
  if (at !== undefined) return { drafts: slate.drafts.toSpliced(at, 1, as(x)), struck: slate.struck };
  const others = slate.drafts.filter((y) => y.id === undefined || y.id !== x.id);
  return { drafts: mine && JSON.stringify(cardsOf(mine)) === JSON.stringify(cardsOf(x)) ? others : [...others, as(x)], struck: slate.struck };
}
