import { NOBODY_NOW } from '../core/habits.ts';
import type { HabitDraft, Option, Pastime } from '../core/types.ts';
import { saysAll, wordsIn } from './words.ts';

/** A choice in a list: its value, as `pastime.key`, and what it says. Where that is known, when it was met, and what else it goes by for whoever looks for it: what it measures, or what is counted for it. */
export type Choice = readonly [value: string, say: string, met?: number, more?: string];

/** What the words of a list are to the habit that is being written. */
export interface Bearing {
  /** The place it does something in. */
  own: string;
  /** Those of its other cards, and of whatever has stood on them: a cause that belongs to another page is still at hand once the deed is chosen. */
  also?: ReadonlySet<string>;
  /** All places, as they stand at the top of the page. */
  places: readonly string[];
  name(place: string): string;
  /** Whether this habit is plainly about it. */
  about(value: string): boolean;
  /** Whether it can be so of nobody who is there. */
  nobody?(value: string): boolean;
}

/** The heading of what goes with the other cards. */
export const ABOUT = 'What this is about';
const placeIn = (value: string) => value.slice(0, value.indexOf('.'));
/** Nobody looks for “the number at the Field” under T. */
const lookedUp = (say: string) => say.replace(/^(the|an?) /i, '');

/**
 * A long list as somebody goes through it who looks for a word: what this habit is about, the rest of its place, and
 * the other places from the top of the page, and at the end what can be so of nobody just now. Within each it goes by the alphabet, and none has another place because it is new.
 */
export function inOrder<T extends Choice>(all: readonly T[], to: Bearing): Shelf<T>[] {
  const rank = (p: string) => (to.also?.has(p) ? -1 : to.places.includes(p) ? to.places.indexOf(p) : to.places.length);
  const places = [...new Set(all.map(([v]) => placeIn(v)))].filter((p) => p !== to.own).sort((a, b) => rank(a) - rank(b));
  const groupOf = ([v]: T) => (to.nobody?.(v) ? 'nobody' : to.about(v) ? 'about' : placeIn(v) === to.own ? to.own : placeIn(v));
  return ([['about', ABOUT], [to.own, to.name(to.own)], ...places.map((p) => [p, to.name(p)] as const), ['nobody', NOBODY_NOW]] as const)
    .map(([key, label]) => ({ label, of: all.filter((x) => groupOf(x) === key).sort((a, b) => lookedUp(a[1]).localeCompare(lookedUp(b[1]), 'en')) }))
    .filter((g) => g.of.length > 0);
}

/** What of such a list is near to whoever writes: what the habit is about, and the rest of its place. With none of that it is all of it. */
export function nearOf<T extends Choice>(all: readonly Shelf<T>[], to: Pick<Bearing, 'own' | 'also' | 'name'>): readonly Shelf<T>[] {
  const names = [ABOUT, ...[to.own, ...(to.also ?? [])].map((p) => to.name(p))];
  const near = all.filter(({ label }) => names.includes(label));
  return near.length > 0 ? near : all;
}

/** What stands under one heading of a list. */
export interface Shelf<T extends Choice> { label: string; of: T[] }
/** What is left of a list for whoever has written something: all that says it, stands under a heading that does, belongs to a place of that name, or goes by it. */
export function seek<T extends Choice>(all: readonly Shelf<T>[], text: string): Shelf<T>[] {
  const sought = wordsIn(text);
  return all.map(({ label, of }) => ({ label, of: of.filter(([value, say, , more = '']) => saysAll(`${say} ${label} ${value.includes('.') ? placeIn(value) : ''} ${more}`, sought)) })).filter((x) => x.of.length > 0);
}

/** Ways of finding somebody that are a word on cards as well (`@is-sings`, `is-sings`) are offered once that word has been met: nobody is heard of here before they are there. What the card says stays. */
export const metOnly = (all: readonly Option[], words: Readonly<Record<string, unknown>>, met: (key: string) => boolean, now = ''): Option[] =>
  all.filter(({ value }) => value === now || !value.startsWith('@') || !(value.slice(1) in words) || met(value.slice(1)));

/** The senses that say of nobody who is there that it is so, since the word that is on a card for the same (`@is-sings`) finds nobody. The first deed that has such a word goes by those who are there, a later one maybe by the dead. */
export function nobodyIs({ deeds, senses }: Pick<Pastime, 'deeds' | 'senses'>, s: unknown): Set<string> {
  const met = new Map<string, boolean>();
  for (const { options } of Object.values(deeds).flatMap((d) => d.slots ?? []))
    for (const { value, sort } of options(s, true)) if (value.startsWith('@') && value.slice(1) in senses && !met.has(value)) met.set(value, sort === NOBODY_NOW);
  return new Set([...met].flatMap(([value, none]) => (none ? [value.slice(1)] : [])));
}

/** The last word of a name such as “@from-field”, “at-field” or “field”. */
const lastWord = (value: string) => value.slice(value.lastIndexOf('-') + 1);

/** What the cards of a habit name beside the deed that is being chosen for: places, tempers. */
export const namedOn = ({ ifs, dos }: Pick<HabitDraft, 'ifs' | 'dos'>, but: HabitDraft['dos'][number]): string[] =>
  [...ifs.map((c) => c.key), ...dos.flatMap((d) => (d === but ? [] : Object.values(d.args)))].map(lastWord);

/**
 * Whom or what a deed can be done with, for whoever looks for one of many: `first`, which a habit for this signal begins with, and all that is about the
 * same, then what the other cards name, and then the rest under the headings of the pastime, last those by which nobody would be found. A list without headings stays as it is.
 */
export function inSorts(all: readonly Option[], first: string, named: readonly string[]): { label: string; of: Option[] }[] {
  if (!all.some((o) => o.sort)) return [{ label: '', of: [...all] }];
  const it = all.find((o) => o.value === first);
  const near = (o: Option) => o === it || (!!it && o.say.includes(it.say)) || (o.value.includes('-') && named.includes(lastWord(o.value)));
  const about = all.filter(near);
  return [{ label: ABOUT, of: about.sort((a, b) => Number(b === it) - Number(a === it)) },
    ...[...new Set(all.map((o) => o.sort ?? ''))].sort((a, b) => Number(a === NOBODY_NOW) - Number(b === NOBODY_NOW)).map((label) => ({ label, of: all.filter((o) => (o.sort ?? '') === label && !near(o)).sort((a, b) => lookedUp(a.say).localeCompare(lookedUp(b.say), 'en')) }))]
    .filter((g) => g.of.length > 0);
}
