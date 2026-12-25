import type { Chosen, Ctx, DeedSpec, TaleSpec } from '../../core/types.ts';
import { byHand, from, has } from '../tongue.ts';
import { CARRIED, comesOf, GOODS, KINDS, QUALITIES, QUALITY_SAY, type Kind, type Quality } from './goods.ts';
import type { Bazaar, Guest } from './rules.ts';
import { ASKED, tell } from './tongue.ts';

/**
 * What stands over the table. Somebody comes by who paints nothing but the truth, and has a few sentences that are not true yet. One of them goes up in pencil, and is what the
 * player is after from then on. Once it is so it is painted, somebody watches the paint dry, and then it stays true whatever happens.
 */
export interface Signs {
  /** Those that are painted, the oldest first. */
  up: string[];
  /** Those there are to choose from, until one of them has been painted. */
  offer: string[];
  /** The one in pencil, or ''. */
  aim: string;
  /** How far that is: people one after the other, or, where one thing becomes another, a bit for each step that has been seen here. */
  got: number;
  /** It is true, and the paint is wet. */
  wet: boolean;
  /** How many have been painted in all, and how hard it is made just now. */
  held: number;
  hard: number;
  /** The beat at which a hand last added somebody to the row that is being counted. */
  hand?: number;
  /** Seconds of somebody looking until there is something new to choose from. */
  rest: number;
}
export const newSigns = (): Signs => ({ up: [], offer: [], aim: '', got: 0, wet: false, held: 0, hard: 0, rest: 0 });

type Sort = 'becomes' | 'is' | 'for' | 'leaves';
/** There is room for so many over a table. */
export const ROOM = 3;
const REST = 240;
/** Beats of the road, and deals, before the first. */
const FROM = 30;
const DEALS = 4;
const HARDEST = 3;
/** So many beats after the last one it is large that another sentence has become true: half an hour of looking. */
const RARE = 450;
/** What it takes to watch the paint dry, the first time and after that. */
const DRIES = [8, 12, 18, 27, 40, 60];
export const drying = ({ held }: Signs): number => DRIES[Math.min(held, DRIES.length - 1)]!;
/** How many things, or people, or steps. */
const MANY: Readonly<Record<Sort, readonly number[]>> = { is: [3, 4, 4, 5], for: [3, 3, 4, 5], becomes: [2, 3, 3, 4], leaves: [10, 14, 18, 24] };
/** So many kinds that are like that have to have been seen before anybody writes it down. */
const KNOWN = 3;
export const NUMBER = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty', 'twenty-one', 'twenty-two', 'twenty-three', 'twenty-four'];

export const sortOf = (line: string): Sort => line.split('-')[0] as Sort;
const quality = (line: string): Quality => line.split('-')[1] as Quality;
export const pathOf = (line: string): Kind[] => line.split('-').slice(1) as Kind[];
export const many = (line: string, { hard }: Signs): number => MANY[sortOf(line)][hard]!;

const cap = (x: string) => x.replace(/^./, (c) => c.toUpperCase());
const LIKE: Partial<Record<Quality, string>> = { food: 'fit to eat', holds: 'good for holding things' };
export const like = (q: Quality): string => LIKE[q] ?? q;
/** The sentence, without its full stop. */
export function sayLine(line: string): string {
  const path = pathOf(line);
  switch (sortOf(line)) {
    case 'is': return `Everything here is ${like(quality(line))}`;
    case 'for': return `People come here for ${QUALITY_SAY[quality(line)]}`;
    case 'becomes': return `${cap(GOODS[path[0]!].say)} ${path[0] === 'flowers' ? 'are' : 'is'} ${GOODS[path.at(-1)!].say}`;
    case 'leaves': return 'Nobody leaves here with what they came with';
  }
}
/** What has to be so before it is painted. */
export function sayTask(line: string, signs: Signs): string {
  const n = NUMBER[many(line, signs)]!;
  const path = pathOf(line);
  switch (sortOf(line)) {
    case 'is': return signs.hard === 0 ? `${cap(n)} things on the table at once that are ${like(quality(line))}. The first time nobody asks about the rest.` : `At least ${n} things on the table, all of them ${like(quality(line))}.`;
    case 'for': return `${cap(n)} people in a row are given ${QUALITY_SAY[quality(line)]}, and nobody anything else.`;
    case 'becomes': return `Each step is seen here once, from ${GOODS[path[0]!].say} to ${GOODS[path.at(-1)!].say}.`;
    case 'leaves': return `${cap(n)} people in a row get what they want, and nobody goes without.`;
  }
}
/** What it does once it stands there. */
export function sayThen(line: string): string {
  const path = pathOf(line);
  switch (sortOf(line)) {
    case 'is': return `whoever wants ${QUALITY_SAY[quality(line)]} will take whatever lies there`;
    case 'for': return `every second one who is new here has come for ${QUALITY_SAY[quality(line)]}`;
    case 'becomes': return `whoever wants ${GOODS[path.at(-1)!].say}, or something like it, takes ${GOODS[path[0]!].say} for it, and whoever is given that comes back with ${GOODS[path.at(-1)!].say} at once`;
    case 'leaves': return 'whoever goes without anything leaves here what they had brought, where there is room';
  }
}

/** What is painted there, for whoever wants to know what is behind something. */
export const painted = ({ signs }: Pick<Bazaar, 'signs'>): Chosen<Bazaar>[] =>
  signs.up.map((line) => ({ key: line, say: `what stands over your table, “${sayLine(line)}”`, does: `${cap(sayThen(line))}.`, at: 'signs', without(s) { s.signs.up = s.signs.up.filter((x) => x !== line); } }));

/** Whether it says over the table that a thing like this is what somebody wants: that everything is like that, or that it is another thing, which is. */
export function saysSo(up: readonly string[], kind: Kind, want: string): boolean {
  for (const line of up) {
    if (line === `is-${want}`) return true;
    if (!line.startsWith(`becomes-${kind}-`)) continue;
    const end = pathOf(line).at(-1)!;
    if (end === want || GOODS[end].is.includes(want as Quality)) return true;
  }
  return false;
}
const says = (s: Pick<Bazaar, 'signs'>, line: string): boolean => s.signs.up.includes(line);
/** Whether a thing is like that, or it says so over the table. */
export const isLike = (s: Pick<Bazaar, 'signs'>, kind: Kind, q: Quality): boolean => GOODS[kind].is.includes(q) || saysSo(s.signs.up, kind, q);
const lying = (s: Bazaar): Kind[] => s.table.flatMap((t) => (t ? [t.kind] : []));
/** How far the line in pencil has got. */
export function far(s: Bazaar): number {
  const { aim, got } = s.signs;
  if (sortOf(aim) === 'is') return Math.min(many(aim, s.signs), lying(s).filter((k) => isLike(s, k, quality(aim))).length);
  return sortOf(aim) === 'becomes' ? steps(s).filter((x) => x).length : got;
}
/** Of one thing that becomes another, each step, and whether it has been seen here. */
export const steps = ({ signs: { aim, got } }: Bazaar): boolean[] => pathOf(aim).slice(1).map((_, i) => !!(got & (1 << i)));
/** What lies there and spoils it. The first time nothing does. */
export const spoils = (s: Bazaar): Kind[] => (sortOf(s.signs.aim) === 'is' && s.signs.hard > 0 ? [...new Set(lying(s).filter((k) => !isLike(s, k, quality(s.signs.aim))))] : []);

/** So many things are kept for a row of people: habits need places as well. */
const PILE = 2;
/** Whether what lies in this place is one of those that the line in pencil needs: the things that have to lie there or that are to be given to one after the other, or the next of what becomes of one another. */
export function helps(s: Bazaar, place: number): boolean {
  const { aim, wet } = s.signs;
  const kind = s.table[place]?.kind;
  if (!kind || aim === '' || wet) return false;
  if (sortOf(aim) === 'for') return isLike(s, kind, quality(aim)) && s.table.slice(0, place).filter((t) => t && isLike(s, t.kind, quality(aim))).length < PILE;
  if (sortOf(aim) === 'is') return isLike(s, kind, quality(aim)) && lying(s).filter((k) => isLike(s, k, quality(aim))).length <= many(aim, s.signs);
  return sortOf(aim) === 'becomes' && steps(s)[pathOf(aim).indexOf(kind)] === false && s.table.findIndex((t) => t?.kind === kind) === place;
}
/** So many beats a row that a hand has added to is left to the hand. */
const ROW = 45;
/** Whether giving this away would end such a row. */
export const inRow = ({ signs, n }: Bazaar, kind: Kind): boolean => signs.hand !== undefined && signs.got > 0 && !signs.wet && sortOf(signs.aim) === 'for' && n - signs.hand < ROW && !isLike({ signs }, kind, quality(signs.aim));
/** Whether it has become true. */
export function check(s: Bazaar, ctx: Ctx) {
  const { signs } = s;
  if (signs.aim === '' || signs.wet || far(s) < many(signs.aim, signs) || spoils(s).length > 0) return;
  signs.wet = true;
  ctx.first('rule', 'sign-true');
  // It is what they have worked for, and stands there until they have read it. Whoever is so quick about it that the last one was only just now knows what it means.
  const last = s.voice.told['sign-true']?.[1] ?? -RARE;
  tell(s, ctx, 'sign-true', s.n - last >= RARE ? 16 : 14, { line: sayLine(signs.aim) });
}
/** Only what somebody sees counts, whoever does it. What just happens is nobody’s hand. */
const sees = (s: Bazaar, ctx: Ctx): boolean => s.signs.aim !== '' && !s.signs.wet && (s.eyes || byHand(s, ctx));
function wiped(s: Bazaar, ctx: Ctx, d: Record<string, string>) {
  const { signs } = s;
  // Whoever has hardly begun has lost nothing.
  if (signs.got > 1) tell(s, ctx, 'sign-wiped', 6, { n: NUMBER[signs.got]!, ...d });
  signs.got = 0;
  delete signs.hand;
}
/** Somebody who stood there has been given something. */
export function gave(s: Bazaar, ctx: Ctx, kind: Kind) {
  if (!sees(s, ctx)) return;
  const { signs } = s;
  const sort = sortOf(signs.aim);
  if (sort === 'leaves' || (sort === 'for' && isLike(s, kind, quality(signs.aim)))) {
    signs.got += 1;
    if (ctx.habit === 0) signs.hand = s.n;
  }
  else if (sort === 'for') wiped(s, ctx, { what: GOODS[kind].say, want: QUALITY_SAY[quality(signs.aim)] });
  check(s, ctx);
}
/** Somebody has come back with what has come of something. */
export function became(s: Bazaar, ctx: Ctx, because: Kind, what: Kind) {
  if (!s.eyes || !sees(s, ctx) || sortOf(s.signs.aim) !== 'becomes') return;
  const path = pathOf(s.signs.aim);
  const [a, b] = [path.indexOf(because), path.indexOf(what)];
  // Whoever has left out a step has shown both.
  if (a >= 0) for (let i = a; i < b; i++) s.signs.got |= 1 << i;
  check(s, ctx);
}
/** Somebody goes who has got nothing. Says whether they have to leave here what they had brought. */
export function went(s: Bazaar, ctx: Ctx, g: Guest): boolean {
  if (sees(s, ctx) && sortOf(s.signs.aim) === 'leaves') wiped(s, ctx, { who: g.name });
  return says(s, 'leaves') && g.has !== '' && s.table.includes(null);
}
/** What those who are new here have come for, because it says so. */
export function comeFor(s: Bazaar, ctx: Ctx): Quality | undefined {
  const all = s.signs.up.filter((x) => sortOf(x) === 'for');
  return all.length > 0 && ctx.roll(91, 2) === 0 ? quality(all[ctx.roll(92, all.length)]!) : undefined;
}

/** What nobody writes over a table: what is not to be had for giving something away, what is mud by the sea, and what the first who sits there has to find out. */
const UNSAID: readonly Kind[] = ['jar', 'goat', 'coin', 'mud', 'smell', 'cow'];
function pathFrom(s: Bazaar, start: Kind, n: number): Kind[] | undefined {
  const path = [start];
  while (path.length <= n) {
    const next = comesOf(path.at(-1)!, undefined, s.signs.up)?.[0];
    if (!next || path.includes(next) || UNSAID.includes(next) || (next === 'ring' && s.past.cow === undefined)) return undefined;
    path.push(next);
  }
  return path;
}
/** The one sort that is left out this time. */
const LEAVES_OUT: readonly Sort[] = ['for', 'leaves', 'is', 'becomes'];
function thinks(s: Bazaar, ctx: Ctx) {
  const { signs } = s;
  signs.hard = Math.min(HARDEST, signs.held + Number(ctx.again > 0));
  const known = QUALITIES.filter((q) => KINDS.filter((k) => s.met.includes(k) && GOODS[k].is.includes(q)).length >= KNOWN);
  // Nothing that is so already.
  const so = (q: Quality) => { const all = lying(s); const n = all.filter((k) => isLike(s, k, q)).length; return n >= MANY.is[signs.hard]! && (signs.hard === 0 || n === all.length); };
  const [is, wants] = (['is', 'for'] as const).map((sort) => known.filter((q) => !says(s, `${sort}-${q}`) && !(sort === 'is' && so(q))));
  const first = is![ctx.roll(93, Math.max(1, is!.length))];
  const others = wants!.filter((q) => q !== first);
  const second = others[ctx.roll(94, Math.max(1, others.length))];
  // It begins with something that people bring.
  const brought = s.roads.flatMap((r) => CARRIED[r]);
  const paths = s.met.filter((k) => brought.includes(k) && !UNSAID.includes(k) && !signs.up.some((x) => x.startsWith(`becomes-${k}-`))).flatMap((k) => { const path = pathFrom(s, k, MANY.becomes[signs.hard]!); return path ? [path] : []; });
  const path = paths[ctx.roll(95, Math.max(1, paths.length))];
  const all: Record<Sort, string | undefined> = { becomes: path && `becomes-${path.join('-')}`, is: first && `is-${first}`, for: second && `for-${second}`, leaves: says(s, 'leaves') ? undefined : 'leaves' };
  const there = (Object.keys(all) as Sort[]).filter((sort) => all[sort] !== undefined);
  signs.offer = there.filter((sort) => there.length <= ROOM || sort !== LEAVES_OUT[signs.held % LEAVES_OUT.length]).map((sort) => all[sort]!);
}
/** So many seconds have gone by at the table. */
export function paints(s: Bazaar, ctx: Ctx, seconds: number) {
  const { signs } = s;
  if (!s.eyes) return;
  check(s, ctx);
  if (signs.aim !== '' || signs.offer.length > 0 || (signs.rest -= seconds) > 0 || !(ctx.folded || (s.seen >= FROM && s.swaps >= DEALS))) return;
  thinks(s, ctx);
  if (ctx.first('rule', 'sign')) ctx.tell(ctx.again > 0 ? 'sign-again' : 'sign', 14);
  else tell(s, ctx, 'sign-more', 9);
}

const quoted = (line: string): string => `“${sayLine(line)}.”`;
export const AWAY = 'free';
const hasPainter = ({ signs }: Bazaar): boolean => signs.aim !== '' || signs.wet || signs.offer.length > 0;
export const signDeeds: Readonly<Record<string, DeedSpec<Bazaar>>> = {
  aim: {
    say: 'have {line} written over the table', handOnly: true, light: true, needs: hasPainter,
    slots: [{ name: 'line', options: ({ signs }) => (signs.aim === '' ? signs.offer.map((value) => ({ value, say: quoted(value) })) : []) }],
    can: ({ signs }, { line = '' }) => signs.aim === '' && signs.offer.includes(line),
    act(s, { line = '' }, ctx) {
      Object.assign(s.signs, { aim: line, got: 0 });
      delete s.signs.hand;
      tell(s, ctx, 'sign-aim', ASKED, { line: sayLine(line) });
      check(s, ctx);
      return true;
    },
  },
  rub: {
    say: 'have {line} rubbed out again', handOnly: true, light: true, needs: hasPainter,
    slots: [{ name: 'line', options: ({ signs }) => (signs.aim === '' || signs.wet ? [] : [{ value: signs.aim, say: quoted(signs.aim) }]) }],
    can: ({ signs }, { line = '' }) => signs.aim === line && line !== '' && !signs.wet,
    act(s, _, ctx) {
      tell(s, ctx, 'sign-rubbed', ASKED, { line: sayLine(s.signs.aim) });
      Object.assign(s.signs, { aim: '', got: 0 });
      return true;
    },
  },
  dry: {
    say: 'watch the paint dry {over}', handOnly: true, light: true, needs: hasPainter,
    costs: ({ signs }) => `${drying(signs)} ennui`,
    slots: [{ name: 'over', options: ({ signs }) => (!signs.wet ? [] : signs.up.length < ROOM ? [{ value: AWAY, say: 'where there is room for it' }] : signs.up.map((value) => ({ value, say: `over ${quoted(value)}` }))) }],
    can: ({ signs }, { over = '' }, ctx) => signs.wet && (signs.up.length < ROOM ? over === AWAY : signs.up.includes(over)) && ctx.ennui >= drying(signs),
    because: ({ signs }, _, ctx) => (!signs.wet ? 'there was no wet paint over the table' : ctx.ennui < drying(signs) ? `it takes ${drying(signs)} ennui to watch paint dry, and there was less than that` : 'that sign did not hang there'),
    act(s, { over = '' }, ctx) {
      const { signs } = s;
      const { aim } = signs;
      ctx.spend(drying(signs), 'to watch paint dry');
      const path = pathOf(aim);
      const sort = sortOf(aim);
      Object.assign(signs, { up: [...signs.up.filter((x) => x !== over), aim], offer: [], aim: '', got: 0, wet: false, held: signs.held + 1, rest: REST });
      // Whoever stands there may be content with something else by now.
      s.asked = '';
      ctx.first('rule', `sign-${sort}`);
      tell(s, ctx, `dry-${sort}`, 14, { line: sayLine(aim), ...(sort === 'becomes' ? { from: GOODS[path[0]!].say, to: GOODS[path.at(-1)!].say } : sort === 'leaves' ? {} : { want: QUALITY_SAY[quality(aim)] }) });
      return true;
    },
  },
};

const isOffered = ({ signs }: Bazaar): boolean => signs.aim === '' && signs.offer.length > 0;
export const signTales: Readonly<Record<string, TaleSpec<Bazaar>>> = {
  sign: { so: isOffered, say: [() => 'Somebody with a pot of paint has stopped, and is looking at the air over your table, where there is no sign. They only paint what is true, and had to leave the town because of it. They have brought a few sentences that are not true yet.'] },
  'sign-again': { so: isOffered, say: [() => 'Somebody with a pot of paint is standing at the table, who only paints what is true. They have painted for you before, they say, and have brought a few sentences that are not true yet. You do not remember them. They nod, and write that on the lid.'] },
  'sign-more': { many: 'times the painter came back', say: [
    () => 'The painter is back, and has some more sentences that are not true. There is no shortage of them, they say.',
    () => 'The painter has come by to see whether what they wrote is still so. It is. It has to be. They have brought something else that is not.',
    () => 'The pot of paint stands beside the table again, and somebody is reading out what could be so here, if somebody saw to it.',
    () => 'The painter has sat down, and has asked what else is going to be true. One gets into the way of it, they say.',
    from(3, () => 'You can hear the painter from the bend. They are trying out a sentence, and it does not hold yet.'),
  ] },
  'sign-aim': { many: 'sentences in pencil', say: [
    (d) => `“${d.line}.” It stands over the table now, in pencil, and very faint. It is a lie for the time being, and the painter would rather not be seen beside it.`,
    (d) => `The painter has written it up, in pencil: “${d.line}.” Those who come by read it, and look at the table, and then at you.`,
    (d) => `“${d.line},” it says over the table. The painter has not put the full stop yet. That is for when it is so.`,
    (d) => `It says “${d.line}” over your table, as softly as a pencil can say that. The painter has sat down where they can see everything.`,
  ] },
  'sign-rubbed': { many: 'sentences rubbed out again', say: [
    (d) => `“${d.line}.” The painter has rubbed it out, and has blown away the crumbs. It had not been true for a moment.`,
    () => 'It has been rubbed out. The painter says that most things are not so, and that nobody has to be ashamed of any particular one.',
    (d) => `The painter has taken it back. One can still read it, if one knows that it was “${d.line}”.`,
  ] },
  'sign-wiped': { many: 'times the painter had to begin counting again', say: [
    has('what', (d) => `The painter had got to ${d.n}. That was ${d.what}, and it is not ${d.want}. They have wiped out the strokes with a thumb.`),
    has('what', (d) => `There were ${d.n} of them, one after the other. Then somebody was given ${d.what}. The painter has looked away, so as not to have to say anything, and has begun again at nothing.`),
    has('what', (d) => `“${cap(String(d.what))},” says the painter, and crosses out ${d.n} strokes, one at a time, so that one can think about each.`),
    has('who', (d) => `${d.who} has gone, with everything that they came with. The painter had ${d.n} strokes, and has none.`),
    has('who', (d) => `It was to have been nobody. It was ${d.who}. The painter has put down the pencil, and has wiped out ${d.n} strokes.`),
    has('who', (d) => `The painter has gone after ${d.who} as far as the bend, to see whether they might still turn round. That was ${d.n}, and now it is none.`),
    () => 'The painter has begun to count again, from nothing.',
  ] },
  'sign-true': { many: 'sentences that became true', stays: ({ signs }) => signs.wet, say: [
    (d) => `“${d.line}.” The painter has looked at it from both sides, and it is so. The paint is on. It has to be watched while it dries, or it runs, and one has heard that nobody can do that as well as you.`,
    (d) => `It is true. The painter has gone over the pencil, and has put the full stop: “${d.line}.” Now somebody would have to look at it until it is dry. The painter has never had the patience.`,
    (d) => `“${d.line}.” Nobody can say anything against it any more. It is painted, and it is wet, and a fly is on the way. Somebody ought to watch it.`,
  ] },
  'dry-is': { many: 'things that were so because it said so', say: [
    (d) => `You watch it dry, from the left. “${d.line}.” From here on that is so whatever lies there, and the things on the table have begun to behave accordingly.`,
    (d) => `The first letter was dry first. You had thought so. “${d.line},” and somebody who wanted ${d.want} has looked at the table, and at the sign, and has said that they are not going to argue.`,
    (d) => `You have seen all of it dry. “${d.line}.” The button has been told. It had always suspected something of the kind.`,
  ] },
  'dry-for': { many: 'signs that brought people here', say: [
    (d) => `The paint is dry, and you were there for all of it. “${d.line}.” Two of them have read it from the bend, and find that it is just what they have come for.`,
    (d) => `You have watched it until there was nothing left to watch. “${d.line}.” Somebody who only wanted to ask the way has asked for ${d.want}.`,
    (d) => `It has dried in the order in which it was painted. “${d.line}.” In the hills they are said to be packing already.`,
  ] },
  'dry-becomes': { many: 'things that were something else from then on', say: [
    (d) => `You look at it until it is dry. “${d.line}.” That is settled, then. Whatever used to happen in between has been told that it is not needed.`,
    (d) => `The paint took its time, and you had some to spare. “${d.line}.” Somebody has held ${d.from} up to the light, and says that one can see it, if one knows.`,
    (d) => `It is dry. “${d.line}.” It saves people the walk, says the painter, and they look down the road as if they were sorry for it.`,
  ] },
  'dry-leaves': { say: [(d) => `You watch it dry. “${d.line}.” The painter reads it through once more, and then again, more slowly, and has gone home rather quickly, without the pot.`] },
  'came-by-sign': { many: 'people who came back with what it says over the table', say: [
    (d) => `${d.who} was given ${d.gave}, and is back with ${d.has}. It says over the table that it is the same.`,
    (d) => `“Where is the rest?” somebody asks. There is no rest, says ${d.who}. It was ${d.gave}, and it is ${d.has}. One can read it up there.`,
    (d) => `${d.who} has ${d.has} already, and says that nothing happened on the way. They had been looking forward to it a little.`,
    (d) => `${d.who} went off with ${d.gave}. By the bend it was ${d.has}. They have come straight back, before it could get any further.`,
  ] },
  'left-behind': { many: 'people who left here what they came with', say: [
    (d) => `${d.who} has gone, and had wanted to take ${d.has} along again. Then they read what it says over the table, and sighed.`,
    (d) => `${d.who} has got nothing here, and has left ${d.has}. It is in writing. They have asked whether it could not be put differently.`,
    (d) => `“Nobody,” ${d.who} has read out, and then the rest of it. They have put ${d.has} on the table, and have gone home with both hands free.`,
    (d) => `${d.who} is as far as the bend already, without ${d.has}. They look back at the sign, and not at you.`,
    from(4, (d) => `${d.who} has put down ${d.has} before anybody had said anything, and has gone. It has got about what kind of a table this is.`),
  ] },
};
