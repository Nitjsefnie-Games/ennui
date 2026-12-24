import type { TaleSpec } from '../../core/types.ts';
import { listed, spelt, type Hamlet } from './rules.ts';
import { from, has } from './tongue.ts';

/** What has become of them since there were the most of them: for whoever sees that there are fewer, and wants to know what they were lost to. */
export interface Since {
  /** Those who have died: of old age, of hunger, in the dark, or taken along by whoever is out there. */
  old: number;
  hungry: number;
  dark: number;
  taken: number;
  /** Those who have been born, and those who have come. */
  born: number;
  came: number;
  /** Days on which there was not bread enough for a child, and those that took a day off each of them: with water in the soup, and without a fire. */
  lean: number;
  soup: number;
  cold: number;
  /** What habits had a hand in, by their number, as they were written at that time (`made`), and what those did that have been written anew since. */
  by: Record<string, Share & { made: number }>;
  then?: Share;
  /** They had begun to be fewer before anybody wrote it down. */
  late?: true;
}
/** Sacks that one of them took, people whom it took from the Field while something grew there, and those who died because it had said that they were to go without. */
export interface Share { sacks: number; hands: number; dead: number }
export const noSince = (): Since => ({ old: 0, hungry: 0, dark: 0, taken: 0, born: 0, came: 0, lean: 0, soup: 0, cold: 0, by: {} });
/** Takes note of what a habit had a hand in. What a hand does is nobody's fault but the player's, who knows. */
export function blames(s: Hamlet, habit: number, made: number, key: keyof Share, n = 1): void {
  if (habit <= 0) return;
  const { since } = s.most;
  const old = since.by[habit];
  if (old && old.made !== made) {
    since.then = sum(old, since.then);
    delete since.by[habit];
  }
  (since.by[habit] ??= { sacks: 0, hands: 0, dead: 0, made })[key] += n;
}
const sum = (a: Share, b: Share = { sacks: 0, hands: 0, dead: 0 }): Share => ({ sacks: a.sacks + b.sacks, hands: a.hands + b.hands, dead: a.dead + b.dead });

/** So many habits are named, those with the largest share first. */
const NAMED = 2;
/** What one that died weighs, and one who was taken from the Field, in sacks. */
const [LIFE, HAND] = [60, 8];
const weight = ({ sacks, hands, dead }: Share): number => sacks + hands * HAND + dead * LIFE;
const cap = (x: string): string => x.replace(/^./, (c) => c.toUpperCase());
const inDays = (n: number): string => (n === 1 ? 'one day' : `${spelt(n)} days`);

/** Whatever habits did that say something else by now. */
const BEFORE = 'what your habits said before you rewrote them';
/** What they lost them to, in as few words as it takes, and which of it was the doing of a habit. `known` gives a habit its name and when it was written, where it is there still: what it did before that is told, and not of what it says now. */
export function shrunk({ day, most: { day: then, since: x } }: Hamlet, known: (habit: number) => { name: string; made: number } | undefined): string {
  const died = x.old + x.hungry + x.dark + x.taken;
  const how = ([[x.old, 'of old age'], [x.hungry, 'of hunger'], [x.dark, 'in the dark'], [x.taken, 'at the hands of whoever is out there']] as const).filter(([n]) => n > 0);
  const new_ = [x.born > 0 && `${spelt(x.born)} ${x.born === 1 ? 'was' : 'were'} born`, x.came > 0 && `${spelt(x.came)} came`].filter((y) => y !== false);
  const days = Math.max(1, day - then);
  const off = [x.soup > 0 && `the thin soup took ${inDays(x.soup)}`, x.cold > 0 && `the cold took ${inDays(x.cold)}`].filter((y) => y !== false);
  // Two of one name are one to whoever reads it.
  const shares = new Map<string, Share>();
  if (x.then) shares.set(BEFORE, x.then);
  for (const [id, share] of Object.entries(x.by)) {
    const h = known(Number(id));
    const name = h && (h.made === share.made ? `“${h.name}”` : BEFORE);
    if (name !== undefined) shares.set(name, sum(share, shares.get(name)));
  }
  const by = [...shares].map(([name, share]) => ({ name, share })).sort((a, b) => weight(b.share) - weight(a.share)).slice(0, NAMED);
  const did = ({ sacks, hands, dead }: Share) => listed([dead > 0 && `let ${spelt(dead)} die of going without`, sacks > 0 && `took ${sacks} sacks`, hands > 0 && `took ${spelt(hands)} of them from the Field`].filter((y) => y !== false));
  return [
    x.late && 'Nobody wrote it down at first.',
    died === 0 ? 'Nobody has died since.' : `Since then ${died === 1 ? 'one has' : `${spelt(died)} have`} died${how.length === 1 ? `, ${how[0]![1]}` : `: ${listed(how.map(([n, of]) => `${spelt(n)} ${of}`))}`}.`,
    `${new_.length === 0 ? 'Nobody was born, and nobody came' : cap(listed(new_))}${x.lean * 3 >= days ? `: there was no bread for a child on ${x.lean >= days ? 'any' : spelt(x.lean)} of these days` : ''}.`,
    off.length > 0 && `${cap(listed(off))} off each of them.`,
    by.length > 0 ? `${by.map(({ share, name }) => `${name} ${did(share)}`).join(', and ').replace(/^./, (c) => c.toUpperCase())}.` : Object.keys(x.by).length > 0 ? 'A habit had a hand in it that is not there any more.' : !x.late && 'No habit took bread or hands away.',
  ].filter(Boolean).join(' ');
}

/** Somebody who has died whom a hand had paid for, or had put where they were, until it has been read. */
export interface Loss {
  who: string;
  /** What has become of them: “died at the Field”. */
  how: string;
  /** Whom a hand had told them about. */
  of?: string;
  /** Days for which the page has said so by now. */
  read: number;
}
/** For so many days it stands on the page, not counting those on which something else has to be said there first. */
const READ = 6;
/** So many are remembered, the last of them. */
const KEPT = 6;
export function loses(s: Hamlet, loss: Omit<Loss, 'read'>): void {
  s.losses.push({ ...loss, read: 0 });
  // Whom it has cost something is not pushed out by whoever was only put somewhere.
  if (s.losses.length > KEPT) s.losses.splice(Math.max(0, s.losses.findIndex((x) => x.of === undefined)), 1);
}
/** A day has gone by on which it could be read. */
export function readLosses(s: Hamlet): void {
  if (s.losses.length === 0) return;
  for (const x of s.losses) x.read += 1;
  s.losses = s.losses.filter((x) => x.read < READ);
}
/** What there is to say of them, whoever has cost something first. */
export function mourned({ losses }: Hamlet): string {
  const [paid, put] = [losses.filter((x) => x.of !== undefined), losses.filter((x) => x.of === undefined)];
  return [
    ...paid.map((x) => `${x.who} has ${x.how}, to whom you had told all of ${x.of}.`),
    put.length === 0 ? '' : put.length === 1 ? `${put[0]!.who} has ${put[0]!.how}, where you had put them.` : `${listed(put.map((x) => x.who))} are gone from where you had put them.`,
  ].filter(Boolean).join(' ');
}

export const sinceTales: Readonly<Record<string, TaleSpec>> = {
  'yours-told': { many: 'people who had heard something from you', say: [
    (d) => `${d.who} is dead, to whom you had told all of ${d.of}. So there are two of them now whom only you remember.`,
    has('still', (d) => `${d.who} has died. It was you who had told ${d.who} what ${d.of} was like, and ${d.who} had kept to it, up to yesterday.`),
    has('still', (d) => `They have found ${d.who} ${d.at}. ${d.who} had ${d.of}’s way of doing things, and had it from you. They have tidied it up with the rest.`),
    from(3, (d) => `${d.who} is dead, and takes ${d.of} along for the second time. You are left with both.`),
  ] },
  torn: { many: 'people whom a habit took from where you had put them', say: [
    (d) => `You had put ${d.who} at ${d.from}. ${d.ill ? `${d.who} has a cough` : `${d.foe} was there, whom ${d.who} cannot stand`}, so a habit has moved them to ${d.to}.`,
    (d) => `${d.who} was to stay at ${d.from}, since you had said so. ${d.ill ? 'Then there was the cough' : `So was ${d.foe}, and they cannot stand each other`}. It is ${d.to} now, out of habit.`,
  ] },
};
