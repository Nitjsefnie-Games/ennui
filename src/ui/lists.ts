/** A choice in a list: its value, as `pastime.key`, and what it says. */
export type Choice = readonly [value: string, say: string];

/** What the words of a list are to the habit that is being written. */
export interface Bearing {
  /** The place it does something in. */
  own: string;
  /** All places, as they stand at the top of the page. */
  places: readonly string[];
  name(place: string): string;
  /** Whether this habit is plainly about it. */
  about(value: string): boolean;
  /** Whether it was met since the lists were last looked through. */
  fresh(value: string): boolean;
}

const placeIn = (value: string) => value.slice(0, value.indexOf('.'));
/** Nobody looks for “the number at the Field” under T. */
const lookedUp = (say: string) => say.replace(/^(the|an?) /i, '');

/**
 * A long list as somebody goes through it who looks for a word: what this habit is about, the rest of its place, what is new elsewhere, and
 * the other places from the top of the page. Within each it goes by the alphabet.
 */
export function inOrder<T extends Choice>(all: readonly T[], to: Bearing): { label: string; of: T[] }[] {
  const rank = (p: string) => (to.places.includes(p) ? to.places.indexOf(p) : to.places.length);
  const places = [...new Set(all.map(([v]) => placeIn(v)))].filter((p) => p !== to.own).sort((a, b) => rank(a) - rank(b));
  const groupOf = ([v]: T) => (to.about(v) ? 'about' : placeIn(v) === to.own ? to.own : to.fresh(v) ? 'fresh' : placeIn(v));
  return ([['about', 'What this is about'], [to.own, to.name(to.own)], ['fresh', 'New elsewhere'], ...places.map((p) => [p, to.name(p)] as const)] as const)
    .map(([key, label]) => ({ label, of: all.filter((x) => groupOf(x) === key).sort((a, b) => lookedUp(a[1]).localeCompare(lookedUp(b[1]), 'en')) }))
    .filter((g) => g.of.length > 0);
}
