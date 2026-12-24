import { listed, PLACE_SAY, type Hamlet, type Person, type Place } from './rules.ts';
import { mourned } from './since.ts';

type Moved = Hamlet['just']['moved'][number];
/** Whom habits have put where on this day, or `folded` on that day alone. Whoever has been sent about more than once is where they came to last, and whom something else has moved since, or who has died, is not there out of habit. */
function last(s: Hamlet, folded: boolean): Moved[] {
  if (s.day - s.just.day > (folded ? 0 : 1)) return [];
  const all = new Map<string, Moved>();
  for (const { who, to, from: here } of s.just.moved) {
    const from = all.get(who)?.from ?? here;
    all.set(who, { who, to, ...(from && { from }) });
  }
  return [...all.values()].filter(({ who, to }) => s.people.some((p) => p.name === who && p.at === to && (to === 'edge' || !p.kept)));
}
/** Those whom a habit has taken from where a hand had put them, the last of them last: that is said with the name of the habit, and not only that it was one. */
export function takenAway(s: Hamlet, folded: boolean): { p: Person; from: Place; to: Place }[] {
  return last(s, folded).flatMap(({ who, from, to }) => { const p = from && from !== to && s.people.find((x) => x.name === who); return p ? [{ p, from, to }] : []; });
}
/**
 * What befell people today, for whoever has not heard it said. `by` says of somebody which habit has taken them away from where a hand had put them, where that is known. With `leads` the page says that of the last of them
 * itself, right after it. `some` puts several names into one.
 */
export function lately(s: Hamlet, folded: boolean, some: (all: readonly string[]) => string = listed, by: (p: Person) => string | undefined = () => undefined, leads = false): string {
  const lost = mourned(s);
  if (s.day - s.just.day > (folded ? 0 : 1)) return lost;
  const away = takenAway(s, folded);
  const others = last(s, folded).filter((m) => !away.some((x) => x.p.name === m.who));
  const to = [...new Set(others.map((m) => m.to))].map((x) => `${some(others.filter((m) => m.to === x).map((m) => m.who))} to ${PLACE_SAY[x]}`);
  // Whoever is spoken of as somebody the player knew is not counted among the others.
  // What is new today comes first: they have been gone for longer.
  return [...s.just.died.filter((d) => !s.losses.some((x) => x.who === d.who)).slice(0, 2).map((d) => `${d.who} ${d.at === '' ? 'is gone' : `${d.at.startsWith('into') ? 'walked off' : 'died'} ${d.at}`}.`), to.length > 0 && `${to.join(', ')}, out of habit.`, lost,
    ...away.map(({ p, from, to: there }, i) => { const [put, how] = [`You had put ${p.name} at ${PLACE_SAY[from]}`, by(p)]; return leads && i === away.length - 1 ? `${put}.` : how ? `${put}. ${how}` : `${put}, and a habit has moved them to ${PLACE_SAY[there]}.`; })].filter(Boolean).join(' ');
}
