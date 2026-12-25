import type { Game } from '../core/game.ts';
import type { Habit, Life, Tick, Touched } from '../core/types.ts';
import { titles } from '../core/vary.ts';

export { sayChoice, sayDo, sayIf, saySeen, sayValue, sayWhen, sayWord } from '../core/say.ts';

export const capital = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

export const wordsIn = (text: string): string[] => text.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
/** Whether each word that was written (`sought`) begins one of the text, or is several of one: “coughs” finds “cough”. */
export const saysAll = (text: string, sought: readonly string[]): boolean => { const all = wordsIn(text); return sought.every((w) => all.some((x) => x.startsWith(w) || w === `${x}s`)); };

/** A text sentence by sentence. What is said within it ends none. */
export function sentencesOf(text: string): string[] {
  const all: string[] = [];
  const isOpen = (x: string) => x.split('“').length > x.split('”').length;
  for (const x of text.match(/.+?(?:[.?!]”?(?= [\p{Lu}“]|$)|$)/gu) ?? []) if (all.length > 0 && isOpen(all.at(-1)!)) all[all.length - 1] += x; else all.push(x);
  return all.map((x) => x.trim());
}

/** After what a habit has not done, or been asked for: that this is so of the words that it has now. */
export const sinceThen = ({ before }: Pick<Habit, 'before'>): string => (before === undefined ? '' : ' since you rewrote it');
/** Of one that has done nothing as it is written now, after “it”. */
export const sayNever = ({ before = 0 }: Pick<Habit, 'before'>): string => (before > 0 ? 'has done nothing since you rewrote it' : 'has never done anything');
/** After the name of a habit that is told of for what it did in a night that was over at `to`: in which of its words that was, where it has had others. Time stands still while somebody reads of the night. */
export const sayAsOf = ({ made, before = 0 }: Pick<Habit, 'made' | 'before'>, to: Tick): string => (made >= to ? ', as you had it then' : before > 0 ? ', as you have it now' : '');

/** “Ember, Hamlet and Tide”. */
export const listed = (all: readonly string[]): string => (all.length < 2 ? all.join('') : `${all.slice(0, -1).join(', ')} and ${all.at(-1)}`);

const called = new WeakMap<Life, ReadonlyMap<number, string>>();
/** What a habit is called where others are named beside it. A life never changes, so its names are looked for once. */
export function nameIn(game: Game, life: Life, h: Pick<Habit, 'id' | 'name'>): string {
  let names = called.get(life);
  if (!names) called.set(life, (names = titles(game.pastimes, life)));
  return names.get(h.id) ?? h.name;
}

const [seen, written] = [new WeakMap<Life, Life>(), new WeakMap<Life, Life>()];
/** A life as the page of a pastime is given it: a habit has the same name there as on every other page. The names are looked for once somebody reads one. */
export function asNamed(game: Game, life: Life): Life {
  let named = seen.get(life);
  if (!named) {
    seen.set(life, (named = { ...life, habits: life.habits.map((h) => ({ ...h, get name() { return nameIn(game, life, h); } })) }));
    written.set(named, life);
  }
  return named;
}
/** The same life with the names as the rules know them, for a page that holds names against each other: those that tell habits apart are not in them. */
export const asWritten = (life: Life): Life => written.get(life) ?? life;

/** The habit that did something at that time, by its number: in the words that it had then (`as`), whatever has become of it since. It completes “… put them at the Edge”. */
export function doneBy(game: Game, life: Life, { by, at, as }: Pick<Touched, 'by' | 'at' | 'as'>): { name: string; h?: Habit } {
  const h = life.habits.find((x) => x.id === by);
  if (h && h.made <= at && as === undefined) return { name: `“${nameIn(game, life, h)}”`, h };
  if (!h) return { name: as === undefined ? 'A habit since forgotten' : `“${as}”, which you have forgotten since,` };
  return { name: as === undefined ? 'A habit of yours, as it was before you rewrote it,' : `“${as}”, as you had it then,`, h };
}

export function sayTime(seconds: number): string {
  const units: [number, string][] = [[86_400, 'day'], [3600, 'hour'], [60, 'minute']];
  for (const [size, name] of units) {
    // Eight hours less a moment are eight hours.
    const n = Math.floor(seconds / size + 0.1);
    if (n >= 1) return `${n} ${name}${n === 1 ? '' : 's'}`;
  }
  return 'a moment';
}

/** How a hand feels about doing this once more. */
export function sayTired(n: number): string {
  if (n > 11) return 'not even tiresome';
  return ['', '', 'again', 'yes, again', 'and again', 'still this', 'every time', 'must you', 'less tiresome'][Math.min(n, 8)]!;
}

/** So many words from the beginning of it, as something that goes on. A name that is left in the middle still ends as one. */
export function begun(words: readonly string[], n: number): string {
  const said = words.slice(0, n).join(' ').replace(/[\s,;:.“]+$/, '');
  return `${said}…${'”'.repeat(Math.max(0, said.split('“').length - said.split('”').length))}`;
}
/** The most of a text that `fits`, which is of `n` parts at most and is told how many to say. */
function most(n: number, say: (n: number) => string, fits: (text: string) => boolean): string {
  let [some, tooMany] = [0, n];
  while (tooMany - some > 1) {
    const half = (some + tooMany) >> 1;
    if (fits(say(half))) some = half;
    else tooMany = half;
  }
  return some > 0 ? say(some) : '';
}
/** As many whole words of a text as fit, or nothing where not even the first one does. */
export function cut(text: string, fits: (text: string) => boolean): string {
  const words = text.split(' ');
  return fits(text) ? text : most(words.length, (n) => begun(words, n), fits);
}
/** As many whole words of a text as fit, with what is left out taken from its middle: how it ends is what tells it from the others. A name in it keeps its first word and as many of its last as there is room for, and where there is none the last part of the sentence is said whole. */
export function ended(text: string, fits: (text: string) => boolean): string {
  if (fits(text)) return text;
  const words = text.split(' ');
  const name = words.findIndex((x, i) => x.startsWith('“') || words[i - 1]?.endsWith(':')) + 1;
  const part = text.lastIndexOf(', ');
  if (name === 0 && part > 0) {
    const before = text.slice(0, part).split(' ');
    return most(before.length + 1, (n) => `${begun(before, n)} ${text.slice(part + 2)}`, fits) || cut(text, fits);
  }
  const head = name || 1;
  // What is said behind a name is said whole.
  const end = words.findLastIndex((x) => x.includes('”'));
  const least = end < 0 ? 1 : Math.max(1, words.length - 1 - end);
  /** How many names, one within the other, are open before each word. */
  const open = words.reduce((all, x) => [...all, all.at(-1)! + x.split('“').length - x.split('”').length], [0]);
  return most(words.length - head - least + 1, (n) => {
    let from = words.length - least - n + 1;
    // The beginning of one name and the end of another are none.
    while (open[from]! > 0 && (open[from] !== open[head] || Math.min(...open.slice(head, from)) < open[head]!)) from++;
    return `${words.slice(0, head).join(' ')} …${'”'.repeat(open[from] === 0 ? open[head]! : 0)} ${words.slice(from).join(' ')}`.trim();
  }, fits) || cut(text, fits);
}
/** A sentence that says that a habit has done something, with its `name` in the place of that. */
export const withName = (text: string, name: string): string => text.replace(/\b(a habit of yours|one of your habits|a habit)(?= has\b)/i, () => name);
/** The name of a page within a sentence: “the Hamlet”, and “the hand” of one that is called “The hand”. */
export const thePlace = (name: string): string => `the ${name.replace(/^The /, '')}`;
