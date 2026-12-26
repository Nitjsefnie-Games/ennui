import { wears } from './button.ts';
import { listed, PLACE_SAY, type Hamlet, type Person, type Place } from './rules.ts';
import { mourned } from './since.ts';

type Moved = Hamlet['just']['moved'][number];
/** Whom habits have put where on this day, or `folded` on that day alone. Whoever has been sent about more than once is where they came to last, and whom something else has moved since, or who has died, is not there out of habit. */
function last(s: Hamlet, folded: boolean): Moved[] {
  if (s.day - s.just.day > (folded ? 0 : 1)) return [];
  const all = new Map<string, Moved>();
  for (const { who, to, from: here, beside: by } of s.just.moved) {
    const from = all.get(who)?.from ?? here;
    const beside = all.get(who)?.beside ?? by;
    all.set(who, { who, to, ...(from && { from }), ...(beside && { beside }) });
  }
  return [...all.values()].filter(({ who, to }) => s.people.some((p) => p.name === who && p.at === to && (to === 'edge' || !p.kept)));
}
/** Those whom a habit has taken from where a hand had put them, or from beside somebody whom it had put there for them (`beside`), the last of them last: that is said with the name of the habit, and not only that it was one. */
export function takenAway(s: Hamlet, folded: boolean): { p: Person; from: Place; to: Place; beside?: string }[] {
  return last(s, folded).flatMap(({ who, from, to, beside }) => { const p = from && from !== to && s.people.find((x) => x.name === who); return p ? [{ p, from, to, ...(beside && { beside }) }] : []; });
}
/** One thing that befell them: `away` is somebody whom a habit has taken from where a hand had put them. */
export interface Befell { what: 'lost' | 'picked' | 'died' | 'away' | 'moved'; says: string; /** The page says right after it which habit that was. */ leads?: true }
/**
 * What befell people today, for whoever has not heard it said: whoever has a button off the coat comes first (`picked`, and `lost` where they have died), then what is new today. `by` says of somebody which habit has taken them away from where a hand had put them, where that is known. With `leads` the page says that of the last of them
 * itself, right after it. `some` puts several names into one, and of `but` it has been said already.
 */
export function befell(s: Hamlet, folded: boolean, some: (all: readonly string[]) => string = listed, by: (p: Person) => string | undefined = () => undefined, leads = false, but = ''): Befell[] {
  const lost = mourned(s);
  const all: Befell[] = lost ? [{ what: 'lost', says: lost }] : [];
  if (s.day - s.just.day > (folded ? 0 : 1)) return all;
  // With `leads` the last of them is said to be that one by the page, whoever it is.
  const away = takenAway(s, folded).filter((x) => x.p.name !== but);
  const has = (who: string) => s.people.some((p) => p.name === who && wears(p));
  const rest = last(s, folded).filter((m) => m.who !== but && !away.some((x) => x.p.name === m.who));
  const [picked, others] = [rest.filter((m) => has(m.who)), rest.filter((m) => !has(m.who))];
  // In a life in which the hand does everything once more it is the hand that was there, and no habit.
  const again = (who: string) => s.people.some((p) => p.name === who && p.by < 0);
  const sent = (all: readonly Moved[], how: string): string[] => {
    const to = [...new Set(all.map((m) => m.to))].map((x) => `${some(all.filter((m) => m.to === x).map((m) => m.who))} to ${PLACE_SAY[x]}`);
    return to.length > 0 ? [`${to.join(', ')}, ${how}.`] : [];
  };
  const moved = (all: readonly Moved[]) => [...sent(all.filter((m) => !again(m.who)), 'out of habit'), ...sent(all.filter((m) => again(m.who)), 'by your hand, once more')];
  const [first, to] = [moved(picked), moved(others)];
  // Whoever is spoken of as somebody the player knew is not counted among the others.
  const died = s.just.died.filter((d) => !s.losses.some((x) => x.who === d.who)).slice(0, 2).map((d) => `${d.who} ${d.at === '' ? 'is gone' : `${d.at.startsWith('into') ? 'walked off' : 'died'} ${d.at}`}.`);
  const taken = away.map(({ p, from, to: there, beside }, i) => {
    const [put, how] = [beside ? `You had put ${beside} beside ${p.name}` : `You had put ${p.name} at ${PLACE_SAY[from]}`, by(p)];
    if (p.by < 0) return `${put}. Then your hand did that once more, by itself, and it was ${p.name}, who is at ${PLACE_SAY[there]} now.`;
    // Of the two it is said first which of them it is about.
    if (leads && i === away.length - 1) return beside ? `${put}, who has been sent away since.` : `${put}.`;
    return how ? `${put}${beside ? ', who has been sent away since' : ''}. ${how}` : `${put}, and a habit has moved ${beside ? p.name : 'them'} to ${PLACE_SAY[there]}.`;
  });
  const gone = (all: readonly string[], own: boolean): Befell[] => { const says = all.filter((_, i) => wears(away[i]!.p) === own); return says.length === 0 ? [] : [{ what: 'away', says: says.join(' '), ...(leads && wears(away.at(-1)!.p) === own && { leads: true as const }) }]; };
  const theirs: Befell[] = [...gone(taken, true), ...(first.length > 0 ? [{ what: 'picked' as const, says: first.join(' ') }] : [])];
  // Whoever had one and has died is spoken of before anybody else, however long ago that was. Of the others what is new today comes first: they have been gone for longer.
  const [front, back] = s.losses.some((x) => x.chain !== undefined) ? [all, []] : [[], all];
  return [...front, ...theirs, ...(died.length > 0 ? [{ what: 'died' as const, says: died.join(' ') }] : []), ...gone(taken, false), ...(to.length > 0 ? [{ what: 'moved' as const, says: to.join(' ') }] : []), ...back];
}
export const lately = (...x: Parameters<typeof befell>): string => befell(...x).map(({ says }) => says).join(' ');
