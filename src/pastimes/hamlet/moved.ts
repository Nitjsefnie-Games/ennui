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
/** The last of those whom a habit has taken from where a hand had put them: that is said with the name of the habit, and not only that it was one. */
export function takenAway(s: Hamlet, folded: boolean): { p: Person; from: Place; to: Place } | undefined {
  const m = last(s, folded).findLast((x) => x.from && x.from !== x.to);
  const p = m && s.people.find((x) => x.name === m.who);
  return p && { p, from: m.from!, to: m.to };
}
/** What befell people today, for whoever has not heard it said. With `named` it is said right after it which habit has taken somebody away from where a hand had put them. `some` puts several names into one. */
export function lately(s: Hamlet, folded: boolean, named: boolean, some: (all: readonly string[]) => string = listed): string {
  const lost = mourned(s);
  if (s.day - s.just.day > (folded ? 0 : 1)) return lost;
  const [away, all] = [takenAway(s, folded), last(s, folded)];
  const others = all.filter((m) => m.who !== away?.p.name);
  const to = [...new Set(others.map((m) => m.to))].map((x) => `${some(others.filter((m) => m.to === x).map((m) => m.who))} to ${PLACE_SAY[x]}`);
  // Whoever is spoken of as somebody the player knew is not counted among the others.
  return [lost, ...s.just.died.filter((d) => !s.losses.some((x) => x.who === d.who)).slice(0, 2).map((d) => `${d.who} ${d.at === '' ? 'is gone' : `${d.at.startsWith('into') ? 'walked off' : 'died'} ${d.at}`}.`), to.length > 0 && `${to.join(', ')}, out of habit.`,
    away && `You had put ${away.p.name} at ${PLACE_SAY[away.from]}${named ? '' : `, and a habit has moved them to ${PLACE_SAY[away.to]}`}.`].filter(Boolean).join(' ');
}
