import type { TaleSpec } from '../../core/types.ts';
import { isAble, late, listed, soilGoes, spelt, WORN, type Hamlet, type Trait } from './rules.ts';
import { empty, table } from './table.ts';
import { cap } from './tales.ts';
import { lostButtons } from './button.ts';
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
  /** Days on which there was bread enough, and nobody had one because the player had said that there were too many of them. */
  hushed: number;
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
export const noSince = (): Since => ({ old: 0, hungry: 0, dark: 0, taken: 0, born: 0, came: 0, lean: 0, hushed: 0, soup: 0, cold: 0, by: {} });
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
export const inDays = (n: number): string => (n === 1 ? 'one day' : `${spelt(n)} days`);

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

/** How often that was so, of all these days, and what was so then. */
const often = (n: number, days: number, what: string): string => (n * 100 >= days * 85 ? `on nearly every day ${what}` : n * 100 >= days * 55 ? `on most days ${what}` : `on every other day ${what}`);
/** Why they are fewer than they were: what took those who are gone, and why hardly anybody has come after them. Where that was the player's own answer it is said to be. */
export function because({ day, people, most: { day: then, since: x } }: Hamlet): string {
  const died = x.old + x.hungry + x.dark + x.taken;
  if (died === 0) return '';
  const days = Math.max(1, day - then);
  // Everybody dies of old age in the end. It is something else that is news.
  const [n, what] = ([[x.hungry, 'Hunger'], [x.dark, 'The dark'], [x.taken, 'Whoever is out there']] as const).reduce((a, b) => (b[0] > a[0] ? b : a));
  const took = n * 3 >= died ? `${what} took ${n === died ? (n === 1 ? 'the one who is gone' : 'all who are gone') : `${spelt(n)} of the ${spelt(died)} who are gone`}` : 'They died of old age';
  const none = x.hushed > x.lean && x.hushed * 3 >= days ? 'nobody had a child, since you had said that there were too many of them' : x.lean * 3 >= days ? often(x.lean, days, 'there was no bread for a child') : people.some((p) => p.love !== 0) ? 'fewer were born' : 'no two of them go home together';
  return `${took}, and ${none}.`;
}

/** What comes of what they were told it was, as they stand now, by the bowls that are filled. Nothing where they have not been told. */
export function weigh(s: Hamlet, light?: number): string {
  const { hunger: { why }, people } = s;
  if (why === '') return '';
  const none = empty(s, light);
  const bowls = (n: number) => (n === 1 ? 'one bowl' : `${spelt(n)} bowls`);
  const still = none === 0 ? 'and every bowl is filled' : `and ${none === 1 ? 'one bowl stays' : `${spelt(none)} bowls stay`} empty`;
  switch (why) {
    case 'winter': {
      const more = table(s, light).full - table({ ...s, hunger: { ...s.hunger, why: '' } }, light).full;
      return more > 0 ? `In bed they eat half as much, which fills ${bowls(more)} more, ${still}.` : `They lie in bed all winter, ${more < 0 ? `which fills ${bowls(-more)} fewer` : 'which fills no bowl more'}, ${still}.`;
    }
    case 'mouths': return none > 0 ? `Nobody has a child until a bowl is over, and ${bowls(none)} ${none === 1 ? 'stays' : 'stay'} empty all the same.` : table(s, light).full > people.length ? 'Every bowl is filled, and one is over, so there can be a child again.' : 'Every bowl is filled, and none is over, so nobody has a child.';
    case 'hands': {
      const dig = people.filter((p) => p.at === 'field' && isAble(s, p)).length;
      return `${dig === 0 ? 'Nobody digs' : dig === 1 ? 'One of them digs' : `${cap(spelt(dig))} of them dig`} now, ${still}.${dig > 0 && soilGoes(s).six < 0 && s.soil > WORN ? ' The soil wears out under it.' : ''}`;
    }
    case 'goat': return `It brings five sacks whenever the grain runs low. That is ${people.length <= 5 ? 'a day' : people.length <= 12 ? 'half a day' : 'a third of a day'} for all of them, ${still}.`;
  }
}

/** Somebody who has died whom a hand had paid for, or had put where they were, until it has been read. */
export interface Loss {
  who: string;
  /** What they were like: names are given again, and by that they are told apart from whoever has theirs now. */
  trait?: Trait;
  /** What has become of them: “died at the Field”. */
  how: string;
  /** Whom a hand had told them about. */
  of?: string;
  /** They had a button off the coat: by whose name it is known who has it now. */
  chain?: string;
  /** Days for which the page has said so by now. */
  read: number;
}
/** For so many days it stands on the page, not counting those on which something else has to be said there first: twice as long as it takes to read. For so many nobody is given their name. */
const [SHOWN, READ] = [2, 6];
/** So many are remembered, the last of them. */
const KEPT = 6;
export function loses(s: Hamlet, loss: Omit<Loss, 'read'>): void {
  s.losses.push({ ...loss, read: 0 });
  // Whom it has cost something is not pushed out by whoever was only put somewhere.
  if (s.losses.length > KEPT) s.losses.splice(Math.max(0, s.losses.findIndex((x) => x.of === undefined && x.chain === undefined)), 1);
}
/** A day has gone by on which it could be read. */
export function readLosses(s: Hamlet): void {
  if (s.losses.length === 0) return;
  for (const x of s.losses) x.read += 1;
  s.losses = s.losses.filter((x) => x.read < READ);
}
/** What there is to say of them, whomever the player has picked out first, and then whoever has cost something. */
export function mourned(s: Hamlet): string {
  const losses = s.losses.filter((x) => x.read < SHOWN);
  const name = (x: Loss) => late(s, { name: x.who, trait: x.trait });
  const others = losses.filter((x) => x.chain === undefined);
  const [paid, put] = [others.filter((x) => x.of !== undefined), others.filter((x) => x.of === undefined)];
  return [
    lostButtons(s, losses, listed),
    ...paid.map((x) => `${cap(name(x))} has ${x.how}, to whom you had told all of ${x.of}.`),
    put.length === 0 ? '' : put.length === 1 ? `${cap(name(put[0]!))} has ${put[0]!.how}, where you had put them.` : `${cap(listed(put.map(name)))} are gone from where you had put them.`,
  ].filter(Boolean).join(' ');
}

export const sinceTales: Readonly<Record<string, TaleSpec>> = {
  // Somebody could be told about them in turn, and once somebody has been this is no news.
  'yours-told': { many: 'people who had heard something from you', help: (s, { who }) => ((s as Hamlet).dead.find((x) => x.name === who)?.told === undefined ? '' : undefined), say: [
    (d) => `${d.who} is dead, to whom you had told all of ${d.of}. So there are two of them now whom only you remember.`,
    has('still', (d) => `${d.who} has died. It was you who had told ${d.who} what ${d.of} was like, and ${d.who} had kept to it, up to yesterday.`),
    has('still', (d) => `They have found ${d.who} ${d.at}. ${d.who} had ${d.of}’s way of doing things, and had it from you. They have tidied it up with the rest.`),
    from(3, (d) => `${d.who} is dead, and takes ${d.of} along for the second time. You are left with both.`),
  ] },
  torn: { many: 'people whom a habit took from where you had put them', say: [
    (d) => `You had put ${d.who} at ${d.from}. ${d.ill ? `${d.who} has a cough` : `${d.foe} was there, whom ${d.who} cannot stand`}, so a habit has moved them to ${d.to}.`,
    (d) => `${d.who} was to stay at ${d.from}, since you had said so. ${d.ill ? 'Then there was the cough' : `So was ${d.foe}, and they cannot stand each other`}. So a habit has moved them to ${d.to}.`,
  ] },
};
