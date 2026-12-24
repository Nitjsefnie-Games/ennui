import type { Ctx, TaleData, TaleSpec } from '../../core/types.ts';
import { from, has, is, yes } from '../tongue.ts';
import { GOODS, KINDS, QUALITIES, type Kind, type Quality } from './goods.ts';
import { wrong } from './parcel.ts';
import { covered, fits, lacking, spokenFor, type Bazaar, type Guest } from './rules.ts';
import { far, isLike, many, pathOf, sortOf, steps } from './signs.ts';

/**
 * Those who deal with nobody but a hand, since it takes somebody who knows what they are after: one has something under a cloth, and one has two things and parts with one of them. (A third would like to come
 * back with something in particular: `wished` in the rules.)
 */
export type Way = 'cloth' | 'either';
export const isWay = (x: string | undefined): x is Way => x === 'cloth' || x === 'either';

const ODD: readonly Kind[] = ['goat', 'mud', 'coin', 'smell'];
const USUAL = KINDS.filter((k) => !ODD.includes(k));
const GOOD: readonly Kind[] = ['ring', 'honey', 'blanket', 'coat', 'mirror', 'goose', 'bell', 'letter', 'secret', 'cheese', 'drum', 'lock'];
/** What would help with the line in pencil. */
function forLine(s: Bazaar): Kind[] {
  const { aim, wet } = s.signs;
  if (aim === '' || wet) return [];
  if (sortOf(aim) === 'becomes') return pathOf(aim).filter((_, i) => steps(s)[i] === false);
  return sortOf(aim) === 'for' || (sortOf(aim) === 'is' && far(s) < many(aim, s.signs)) ? USUAL.filter((k) => isLike(s, k, aim.split('-')[1] as Quality)) : [];
}
/** What would help with each of the things that there are to work towards: whoever sits there, the line in pencil, what was left here. */
export function goals(s: Bazaar): Kind[][] {
  const [how, needs] = (wrong(s) ?? '').split('-') as [string, Quality];
  const all = [...s.sitters.map((x) => USUAL.filter((k) => covered(s, x.wants, -1, k) > covered(s, x.wants))), forLine(s), how === 'with' ? USUAL.filter((k) => isLike(s, k, needs)) : []];
  return all.map((some) => some.filter((k) => !s.table.some((t) => t?.kind === k))).filter((some) => some.length > 0);
}
/** Something that lies there will do for it, best of all more than one thing, or one that is kept for somebody: what is given for it is half of the choice. */
function price(s: Bazaar, ctx: Ctx, brought: readonly Kind[]): Quality | undefined {
  const there = (q: Quality) => s.table.flatMap((t, i) => (t && fits(s, t.kind, q) ? [i] : []));
  const all = QUALITIES.filter((q) => there(q).length > 0 && !brought.some((k) => GOODS[k].is.includes(q)));
  const [dear, several] = [all.filter((q) => there(q).some((i) => spokenFor(s, i))), all.filter((q) => there(q).length > 1)];
  const some = dear.length > 0 && ctx.roll(56, 2) === 0 ? dear : several.length > 0 ? several : all;
  return some[ctx.roll(57, Math.max(1, some.length))];
}
/** What somebody brings who has come like that, and what they want, where the table has anything for them. */
export function bids(s: Bazaar, ctx: Ctx, way: Way): Pick<Guest, 'yours' | 'has' | 'want' | 'other'> | undefined {
  const sets = goals(s);
  const first = ctx.roll(53, Math.max(1, sets.length));
  const pick = (some: readonly Kind[] | undefined, salt: number, not?: Kind): Kind | undefined => { const open = (some ?? []).filter((k) => k !== not); return open[ctx.roll(salt, Math.max(1, open.length))]; };
  if (way === 'cloth') {
    // Two in three have what somebody could do with, and the rest have what people have.
    const kind = (ctx.roll(54, 3) > 0 ? pick(sets[first], 55) : undefined) ?? pick(KINDS.filter((k) => !ODD.includes(k) || k === 'smell'), 55)!;
    const want = price(s, ctx, [kind]);
    return want && { yours: way, has: kind, want };
  }
  const one = pick(sets[first], 54) ?? pick(GOOD, 54)!;
  const other = pick(sets[(first + 1) % Math.max(1, sets.length)], 55, one) ?? pick(GOOD, 55, one)!;
  const want = price(s, ctx, [one, other]);
  return want && { yours: way, has: one, want, other };
}

const CLUES: Record<Quality, string> = {
  bright: 'Something glints where the cloth is thin.', old: 'The cloth is new. What is under it is not.', food: 'Whoever stands beside it has begun to look hungry.', soft: 'It gives when somebody leans on it.', warm: 'It is warm, if one holds a hand over it.',
  loud: 'It has made a noise, and they have coughed over it.', sharp: 'It has gone through the cloth in one place.', sweet: 'There are wasps.', holds: 'There would be room in it for something else.', alive: 'It has moved.',
};
/** What can be told of it from here. Of three things that it is one is left out. */
export function clue({ id, has: kind }: Pick<Guest, 'id' | 'has'>): string {
  const { is: all } = GOODS[kind as Kind];
  return all.length === 0 ? 'Nobody cares to stand on that side of it.' : all.filter((_, i) => all.length < 3 || i !== id % all.length).map((q) => CLUES[q]).join(' ');
}

const cap = (x: unknown) => String(x).replace(/^./, (c) => c.toUpperCase());
/** What else is so of what has just been put down, before it was: who has been waiting for it, or for the one that they have kept. */
export const unveiled = (s: Bazaar, kind: Kind, kept?: Kind): TaleData => yes({
  kind, alive: GOODS[kind].is.includes('alive'), junk: kind === 'button' || kind === 'boot',
  sitter: s.sitters.find((x) => covered(s, x.wants, -1, kept ?? kind) > covered(s, x.wants))?.name, sign: !lacking(s, kind) && forLine(s).includes(kind),
});
export const yoursTales: Readonly<Record<string, TaleSpec<Bazaar>>> = {
  'under-cloth': { say: [(d) => `${d.who} has put something on the edge of your table, with a cloth over it, and will not say what it is. It is for you to decide, they say, and not for anybody who does it out of habit.`] },
  either: { say: [(d) => `${d.who} has brought two things, and means to go home with one of them. Which one is for you to say. They have asked for somebody who hesitates.`] },
  'cloth-off': { many: 'things that had been under a cloth', say: [
    (d) => `${d.who} takes the cloth off. It is ${d.what}. They look as surprised as you do, and stop a little sooner.`,
    (d) => `Under the cloth was ${d.what}. ${d.who} folds the cloth, and takes it along. That had been the good part, they say.`,
    (d) => `“There,” says ${d.who}, and pulls the cloth away from ${d.what}. It had looked so much larger.`,
    (d) => `It is ${d.what}. You had thought so. You had thought of four other things as well, and nobody has to know.`,
    has('sitter', (d) => `The cloth comes off, and it is ${d.what}. ${d.sitter} has stopped looking at the road.`),
    has('sitter', (d) => `It is ${d.what}, and ${d.sitter} says that they could have told you that. They had not said a word.`),
    has('sign', (d) => `It is ${d.what}. The painter has leant forward, and has begun to sharpen the pencil.`),
    has('junk', (d) => `It is ${d.what}. ${d.who} had said that it was under a cloth, and that was the truth, and has gone rather quickly.`),
    has('alive', (d) => `The cloth has got up, and has walked as far as the edge of the table. When somebody lifted it there was ${d.what} in it.`),
    is('kind', 'smell', (d) => `Everybody had taken a step back before the cloth was off. It was a fish once. ${d.who} is at the bend already, and waves.`),
    from(4, (d) => `You are getting good at cloths. This one had ${d.what} under it, and you have nodded as if you had put it there.`),
  ] },
  'either-one': { many: 'people who parted with one of two things', say: [
    (d) => `${d.who} puts down ${d.what}, and lays an arm across ${d.other}, in case you have not finished.`,
    (d) => `You have ${d.what}. Most people take ${d.other}, says ${d.who}, and will not say how that is meant.`,
    (d) => `“Good,” says ${d.who}, and holds on to ${d.other}. That was the one they could not have parted with. They only say so now.`,
    (d) => `${cap(d.what)} it is, then. ${d.who} explains to ${d.other} that it was close.`,
    has('sitter', (d) => `You have ${d.what}. ${d.sitter} has looked after ${d.other} as far as the bend, and is still looking at the bend.`),
    has('sitter', (d) => `${d.who} has gone, and has taken ${d.other} along. “No, no,” says ${d.sitter}, whom nobody has asked. “It is your table.”`),
    from(4, (d) => `${d.who} has ${d.other} still. They say that one hears about you: you take a long time, and then you take ${d.what}.`),
  ] },
};
