import { below } from '../../core/rand.ts';
import type { Ctx, DeedSpec, TaleData, TaleSpec } from '../../core/types.ts';
import { from, has, is, yes } from '../tongue.ts';
import { GOODS, KINDS, QUALITIES, sayWant, type Kind, type Quality } from './goods.ts';
import { fits, type Bazaar } from './rules.ts';
import { isOpen } from './snatch.ts';
import { ASKED, tell } from './tongue.ts';

/**
 * Whoever has got something here looks at it once they are at the bend, and would rather have had something else. One of the others there has that. Somebody who sees all of them at once can have things
 * handed on in a round: each gives what they have to the one before, everybody is content, and what the first of them had is left over. Among so many as go round in a long one there is also somebody who has what whoever sits at the table is waiting for. A table swaps with one at a time, and so does a habit, and the more a habit has given
 * away the more of them stand there.
 */
export type Stopped = Bazaar['due'][number];

/** So many of them can be told apart from here. */
export const SEEN = 8;
/** Of so many there is one who has something for whoever sits at the table. */
export const LARGE = 4;
const SALT = 545;
/** How many things are like that. */
const LIKE = Object.fromEntries(QUALITIES.map((q) => [q, KINDS.filter((k) => GOODS[k].is.includes(q)).length])) as Record<Quality, number>;

/** Those who stand there. Whoever waits to hear whether they may keep what they have has something else on their mind. */
export const atBend = (s: Bazaar): Stopped[] => (s.past.bend === undefined ? [] : there(s));
const there = (s: Bazaar): Stopped[] => s.due.filter((d) => d.because !== '' && !d.sought && !d.round && GOODS[d.because].is.length > 0 && !(isOpen(s) && s.snatch!.id === d.id)).slice(0, SEEN);
/** What somebody would rather have than what they have got: that is theirs, and it is never anything like it. */
export function rather({ id, because }: Pick<Stopped, 'id' | 'because'>): Quality {
  const all = QUALITIES.filter((q) => !GOODS[because as Kind].is.includes(q));
  const [a, b] = [0, 1].map((i) => all[below(all.length, id, SALT, i)]!) as [Quality, Quality];
  // Of two things that somebody could wish for they mostly come to think of what there is more of.
  return LIKE[a] >= LIKE[b] ? a : b;
}
/** Whether this one has what that one would rather have. */
export const suits = (s: Bazaar, wants: Stopped, has: Stopped): boolean => wants !== has && fits(s, has.because as Kind, rather(wants));
/** Whether it goes round: each of them wants what the next one has, and the last one what the first one has. */
export const goesRound = (s: Bazaar, all: readonly Stopped[]): boolean => all.length > 1 && all.every((d, i) => suits(s, d, all[(i + 1) % all.length]!));
/** All the rounds that begin with somebody, so many of them at most. */
export function rounds(s: Bazaar, first: Stopped, most = 40): Stopped[][] {
  const [people, all] = [atBend(s), [] as Stopped[][]];
  if (!people.some((d) => suits(s, d, first))) return all;
  const on = (row: Stopped[]) => {
    if (all.length >= most) return;
    if (goesRound(s, row)) all.push(row);
    for (const d of people) if (!row.includes(d) && suits(s, row.at(-1)!, d)) on([...row, d]);
  };
  on([first]);
  return all;
}
/** Whether there is any. */
export const isAnyRound = (s: Bazaar): boolean => atBend(s).some((d) => rounds(s, d, 1).length > 0);

/** The first time that things could go round it is said, once habits have given away so much that somebody has noticed. */
export function stops(s: Bazaar, ctx: Ctx) {
  if (s.past.bend !== undefined || !s.eyes || s.past.hold === undefined) return;
  s.past.bend = s.seen;
  if (!isAnyRound(s)) return void delete s.past.bend;
  ctx.first('place', 'bend');
  ctx.tell('bend', 13, { n: COUNT[atBend(s).length]! });
}

const COUNT = ['nobody', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'];
const named = (s: Bazaar, who = ''): Stopped[] => { const all = atBend(s); return who.split(' ').flatMap((id) => all.find((d) => `d${d.id}` === id) ?? []); };
/** `puts` lays something down for the player, or has it held for them, and `finds` thinks of something that whoever sits there lacks, or that is good in any case. */
export const bendDeeds = (puts: (s: Bazaar, ctx: Ctx, kind: Kind, who: string) => void, finds: (s: Bazaar, ctx: Ctx) => { gift: Kind; sitter?: { name: string } | undefined }): Readonly<Record<string, DeedSpec<Bazaar>>> => ({
  round: {
    say: 'have things handed on by {who}', chore: 'having things go round', handOnly: true, needs: (s) => s.past.bend !== undefined,
    // There is something new in each round that is longer than any before it.
    dull: (s, { who = '' }) => s.past[`round-${who.split(' ').length}`] !== undefined,
    slots: [{ name: 'who', options: (s) => atBend(s).flatMap((d) => rounds(s, d, 1)).map((all) => ({ value: all.map((d) => `d${d.id}`).join(' '), say: all.map((d) => d.name).join(', ') })) }],
    can: (s, { who = '' }) => { const all = named(s, who); return all.length === who.split(' ').length && new Set(all).size === all.length && goesRound(s, all); },
    because: () => 'not all of them had what the one before would rather have',
    act(s, { who = '' }, ctx) {
      const all = named(s, who);
      const had = all.map((d) => d.because as Kind);
      const n = all.length;
      const [a, b, c, e] = all;
      all.forEach((d, i) => {
        Object.assign(d, { because: had[(i + 1) % n], round: true, at: Math.max(d.at, s.n + 3 + i) });
        // What one thing had led to does not go on with what somebody else had, nor has a hand given them that.
        delete d.first;
        delete d.turns;
        delete d.hand;
      });
      const news = ctx.first('rule', `round-${n}`);
      s.past[`round-${n}`] ??= s.seen;
      puts(s, ctx, had[0]!, a!.name);
      const found = n < LARGE ? undefined : finds(s, ctx);
      const d: TaleData = { who: a!.name, other: b!.name, ...yes({ third: c?.name, more: found && GOODS[found.gift].say, sitter: found?.sitter?.name }), what: GOODS[had[0]!].say, got: GOODS[had[1]!].say, n: COUNT[n]! };
      tell(s, ctx, news ? `round-${n}` : 'round', news ? 12 : ASKED, d);
      if (found) puts(s, ctx, found.gift, e!.name);
      s.word += (1000 - s.word) >> 5;
      return true;
    },
  },
});

const cap = (x: unknown) => String(x).replace(/^./, (c) => c.toUpperCase());
/** What is left over, and whether that is one thing or more. */
const all = (d: TaleData) => `${d.what}${d.more ? ` and ${d.more}` : ''}`;
const are = (d: TaleData) => (d.more || d.what === 'flowers' ? 'are' : 'is');
export const bendTales: Readonly<Record<string, TaleSpec<Bazaar>>> = {
  bend: { say: [(d) => `Your habit gives people something, and has the next one before it. What it was they only see at the bend. ${cap(d.n)} of them have stopped there. Each would rather have had something else, and some of them can see it, in the hands of the one beside them. They are too polite to say so.`] },
  round: { many: 'times that things went round at the bend', say: [
    (d) => `“And what did you give?” ${d.who} asks ${d.other}. All ${d.n} of them go through it, on their fingers, and come to ${all(d)} each time.`,
    (d) => `${d.who} has ${d.got} now, and would not part with it for ${d.what}. That does leave ${all(d)}. You have held out a hand before anybody could think about it.`,
    (d) => `It has gone round once. ${cap(d.n)} of them have what they wanted, and nobody has less than before. ${cap(all(d))} ${are(d)} left over. It has been counted twice.`,
    (d) => `Everybody has handed on what they had, to the left, and is content. There ${are(d)} ${all(d)} over. Nobody can say whose, so you can.`,
    (d) => `You have pointed at ${d.n} people, and they have done the rest. ${cap(all(d))} ${are(d)} still lying in the middle of the road.`,
    (d) => `Nobody has paid anything, says ${d.who}, and everybody has something better, and there ${are(d)} ${all(d)}. They would rather not think about it any further.`,
    (d) => `They have gone on, each with what one of the others had. ${cap(all(d))} ${are(d)} yours. ${d.other} has looked back once, moving their lips, and has begun to count again.`,
    is('n', 'two', (d) => `“Swap?” says ${d.who}. “Swap,” says ${d.other}. Somebody only had to say it. ${cap(all(d))} ${are(d)} left over, and neither of them had brought two.`),
    is('n', 'two', (d) => `${d.who} and ${d.other} had stood beside each other the whole time, each with what the other one wanted, and had talked about the weather. You have ${all(d)} for that.`),
    is('n', 'three', (d) => `${d.who} has what ${d.other} had, ${d.other} has what ${d.third} had, and ${d.third} asks who had begun. It does not matter any more. There ${are(d)} ${all(d)} for you.`),
    has('more', (d) => `It was such a long way round that nobody remembers what they came with. You have ${all(d)}, and nobody has asked for either.`),
    has('sitter', (d) => `Somebody in the middle of it had ${d.more} the whole time. ${d.sitter} has gone over to see for themselves, and is back in their place, and says nothing. That and ${d.what} are yours.`),
    has('more', (d) => `Somebody from the table has come to the bend to have a look. ${cap(d.n)} people, and not one of them has needed a table. You have ${all(d)}, and have promised not to tell it.`),
    from(4, (d) => `They stand in a circle by themselves now, as soon as you look over there. This time it has come to ${all(d)}.`),
    from(7, (d) => `${d.who} has held out what they had before you had said anything. One hears about the bend, they say. That is ${all(d)} for you, and they have asked whether one can come again.`),
  ] },
  'round-2': { say: [(d) => `${d.who} has what ${d.other} had, and ${d.other} has what ${d.who} had. Both are content, and nobody has given anything up. But ${d.what} ${are(d)} still there. You have all looked at it for a while. Then you have taken it.`] },
  'round-3': { say: [(d) => `${d.other} hands it to ${d.who}, ${d.third} hands it to ${d.other}, and ${d.who} hands it to ${d.third}. Said aloud it sounds like a song. ${cap(d.what)} ${are(d)} left over, as at the end of every song.`] },
  'round-4': { say: [(d) => `Four people, and all of them have what they wanted. One of so many was sure to have ${d.more}, and has put it down beside ${d.what}, which is left over. Your table has not been asked, and behaves as if it had not noticed.`] },
  'round-5': { say: [(d) => `Five of them, one after the other. By the time it was back at ${d.who} they had forgotten that it was their turn. What is there now ${are(d)} ${all(d)}. A child at the bend would like to go round once more, without any things.`] },
  'round-6': { say: [(d) => `Six of them. Halfway round somebody was asked to hold two things for a moment, and has not been seen to breathe. You have ${all(d)}, and your habits have stopped, all of them, and have looked at your hands.`] },
  'round-7': { say: [(d) => `Seven. ${d.who} had begun it, and was not told how it had ended until ${d.other} asked them to let go. It has brought you ${all(d)}. The table has been moved a little closer to the bend. Nobody will say by whom.`] },
  'round-8': { say: [(d) => `All eight, and there is nobody left at the bend. It is very quiet there. You have ${all(d)}. Somebody who only wanted to ask the way has taken off their hat.`] },
};
export const sayRather = (d: Stopped): string => sayWant(rather(d));
