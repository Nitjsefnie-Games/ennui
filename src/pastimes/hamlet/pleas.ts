import type { Ctx, DeedSpec, TaleSpec } from '../../core/types.ts';
import { asked } from './bucket.ts';
import { birth, CRAFT_SAY, crafts, DAY, daysOf, find, FINDINGS, givesMore, grown, hasWord, listens, MOST, NUMBER, putsOff, type Craft, type Hamlet, type Person, type Place } from './rules.ts';
import { from, tell } from './tongue.ts';
import { isThere, type Queue } from './turn.ts';

/**
 * Two at the doors. In the evening it is said that two of them will be standing there in the morning, whoever is alive by then, and that only one of them can have what they want. A night brings ennui all at once, and this is what there is to
 * want for it: each has a price, and whoever is sent home sits down over it. They wait for some minutes of company, and not at all for whoever is away.
 */
export interface Pleas {
  /** By `company`, when it was said that they would come, when they came, or when it was over. */
  at: number;
  is: 'said' | 'open' | 'gone';
  two: Plea[];
  /** How often they have come. */
  n: number;
  /** Somebody has been away since it was said. */
  slept?: true;
  /** Those who were told that it is over between them, by twos. */
  peace?: (readonly [number, number])[];
}
type Kind = 'stay' | 'learn' | 'child' | 'peace';
/** What one of them would like: with whom, or from whom, and what they would know then. */
export interface Plea { kind: Kind; who: number; of: number; craft?: Craft }

const PRICE: Readonly<Record<Kind, number>> = { stay: 38, learn: 30, child: 34, peace: 26 };
export const CHEAPEST = Math.min(...Object.values(PRICE));
/** Days that somebody has more of. Nobody else has to give them. */
const DAYS = 12;
/** Whoever has more than so many left does not ask for any. */
const FEW = 10;
/** The day of the story from which on it is thought of. */
const FROM = 45;
/** Seconds of company between two such mornings, for whoever never goes away until they come all the same, and for which they stand there. */
const [BETWEEN, AWAKE, WAIT] = [1500, 1200, 600];
/** Seconds of being away that are a night. */
const NIGHT = 3600;

const isWaiting = (s: Hamlet): boolean => s.pleas?.is === 'open';
/** Whether anybody stands at the doors or has a story. It is one question for both deeds, since it is asked after everything that happens here for as long as there has been none of either. */
export const anybody = (s: Hamlet): boolean => isWaiting(s) || (s.ears !== null && s.ears.who > 0);
export const priceOf = ({ kind }: Plea): number => PRICE[kind];
/** Whether it can still be had. */
function holds(s: Hamlet, { kind, who, of, craft }: Plea): boolean {
  const [p, q] = [find(s, who), find(s, of)];
  if (!p || !listens(s, p)) return false;
  if (kind === 'stay') return true;
  if (!q || !listens(s, q)) return false;
  if (kind === 'child') return p.love === of && s.people.length < MOST;
  if (kind === 'peace') return p.hate === of;
  const { bit } = FINDINGS.find((f) => f.craft === craft)!;
  return (q.knows & bit) !== 0 && (p.knows & bit) === 0;
}
/** Those who stand there, and what each of them would like. */
export const standing = (s: Hamlet): Plea[] => (isWaiting(s) ? s.pleas!.two.filter((x) => holds(s, x)) : []);
/** Where somebody is to be seen: whoever waits for an answer is at the doors, and is missed by nobody where they work. */
export const seenAt = (s: Hamlet, p: Person): Place | '' => (standing(s).some((x) => x.who === p.id) ? '' : p.at);
/** Seconds of company until they come for whoever does not go away, and until they go home. */
export const comeIn = (s: Hamlet): number => Math.max(0, s.pleas!.at + AWAKE - s.company);
export const goIn = (s: Hamlet): number => Math.max(0, s.pleas!.at + WAIT - s.company);
export const willStand = (s: Hamlet): boolean => s.pleas?.is === 'said';
/** Whether there are two of them who want anything, as things are. */
export const twoWant = (s: Hamlet): boolean => wishes(s).length > 1;

/** All that somebody could want just now, one of each kind. */
function wishes(s: Hamlet): Plea[] {
  const all = s.people.filter((p) => grown(s, p) && listens(s, p));
  const old = all.filter((p) => p.till - s.day <= FEW).sort((a, b) => crafts(b.knows).length - crafts(a.knows).length || a.id - b.id)[0];
  const last = FINDINGS.flatMap(({ bit, craft }) => { const know = s.people.filter((p) => p.knows & bit); return know.length === 1 && all.includes(know[0]!) ? [{ q: know[0]!, craft, bit }] : []; }).sort((a, b) => a.q.till - b.q.till)[0];
  const heir = last && all.filter((p) => p !== last.q && p !== old && !(p.knows & last.bit)).sort((a, b) => b.till - a.till || a.id - b.id)[0];
  const two = s.people.length < MOST ? all.find((p) => p !== old && p !== heir && p.love !== 0 && all.some((q) => q.id === p.love)) : undefined;
  const cross = all.find((p) => p !== old && p !== heir && p !== two && p.hate !== 0 && all.some((q) => q.id === p.hate));
  return [
    ...(old ? [{ kind: 'stay' as const, who: old.id, of: 0 }] : []), ...(last && heir ? [{ kind: 'learn' as const, who: heir.id, of: last.q.id, craft: last.craft }] : []),
    ...(two ? [{ kind: 'child' as const, who: two.id, of: two.love }] : []), ...(cross ? [{ kind: 'peace' as const, who: cross.id, of: cross.hate }] : []),
  ];
}

/** One more day. */
export function pleads(s: Hamlet, ctx: Ctx, { comes }: Queue): void {
  const { pleas: x } = s;
  const due = x ? x.is === 'gone' && s.company - x.at >= BETWEEN : s.story >= FROM;
  if (!isThere(ctx)) {
    if (ctx.now - ctx.here < NIGHT) return;
    // In a night those who stood there have grown old, and others have taken their place.
    if (x?.is === 'open') Object.assign(x, { is: 'said', at: s.company, two: [], slept: true });
    else if (x?.is === 'said') x.slept = true;
    // They have thought of it while nobody was there to be told.
    else if (due) s.pleas = { ...x, at: s.company, is: 'said', two: [], n: x?.n ?? 0, slept: true };
    return;
  }
  if (x?.is === 'open') {
    const left = standing(s);
    if (left.length > 0 && goIn(s) > 0) return;
    Object.assign(x, { is: 'gone', at: s.company, two: [] });
    if (left.length > 0) tell(s, ctx, 'pleas-gone', 6);
    return;
  }
  if (s.choice !== '') return;
  if (x?.is === 'said') {
    if (!x.slept && comeIn(s) > 0) return;
    if (wishes(s).length < 2) return;
    return comes('pleas', () => {
      // The day is over by now, and not everybody has seen the end of it.
      const all = wishes(s);
      if (all.length < 2) return;
      // It is not the same two things every time.
      const two = [0, 1].map((i) => all[(x.n + i) % all.length]!);
      Object.assign(x, { is: 'open', at: s.company, two, n: x.n + 1 });
      delete x.slept;
      // Nobody whom it is about dies while they stand there.
      for (const p of two.flatMap(({ who, of }) => [find(s, who), find(s, of)])) if (p) putsOff(p, s.day + WAIT / DAY + 1);
      const [a, b] = two.map((y) => find(s, y.who)!.name) as [string, string];
      tell(s, ctx, 'pleas-open', 13, { a, b, x: says(s, two[0]!, x.n), y: says(s, two[1]!, x.n) });
    }, true);
  }
  if (!due || s.waits !== '' || asked(s) || wishes(s).length < 2) return;
  comes('pleas', () => {
    s.pleas = { ...x, at: s.company, is: 'said', two: [], n: x?.n ?? 0 };
    tell(s, ctx, 'pleas', 12);
  });
}

/** What they say that they would like, after their name. */
const WANTS: Readonly<Record<Kind, readonly ((of: string, craft: string) => string)[]>> = {
  stay: [() => 'would like to see how it goes on, for another twelve days', () => 'would like twelve days more to finish something, and will not say what', () => 'would like some more days, and has brought a bowl to show how many'],
  learn: [(q, c) => `would like to know ${c}, before there is nobody left to ask but ${q}, and then not even ${q}`, (q, c) => `has stood beside ${q} for a long time, and still does not know ${c}`, (q, c) => `has asked ${q} about ${c}, and has been told that one simply knows it`],
  child: [(q) => `would like a child with ${q}, and has thought of a name for it`, (q) => `has built something with ${q}. It is small, and one can rock it`, (q) => `has kept a place free at the table, and so has ${q}, and it is the same one`],
  peace: [(q) => `would like to stop being cross with ${q}, and does not know how one begins`, (q) => `has forgotten what it was about with ${q}, and would like to be told that this counts`, (q) => `would like to sit beside ${q} once without anybody looking`],
};
function says(s: Hamlet, { kind, of, craft }: Plea, n: number): string {
  const all = WANTS[kind];
  return all[n % all.length]!(find(s, of)?.name ?? '', craft ? CRAFT_SAY[craft] : '');
}
const left = (s: Hamlet, p: Person): string => { const n = daysOf(s, p); return n <= 0 ? 'should have died by now' : n === 1 ? 'has one day left' : `has ${NUMBER[n] ?? n} days left`; };
const only = (s: Hamlet, craft: Craft): boolean => { const { bit } = FINDINGS.find((f) => f.craft === craft)!; return s.people.filter((p) => p.knows & bit).length === 1; };
/** What each of them would have, and what becomes of it without that, for whoever is about to choose. */
export function pleaChoices(s: Hamlet): { args: { who: string }; say: string; note: string }[] {
  const two = standing(s);
  return two.map((x) => {
    const [p, q] = [find(s, x.who)!, find(s, x.of)];
    const knows = crafts(p.knows).sort((a, b) => Number(only(s, b)) - Number(only(s, a)))[0];
    const of = q?.name ?? '';
    return { args: { who: `p${p.id}` }, ...{
      stay: { say: `Twelve more days for ${p.name}`, note: `They are nobody’s, for once. ${daysOf(s, p) <= 0 ? '' : 'Without them '}${p.name} ${left(s, p)}${knows ? `, and ${only(s, knows) ? 'is the only one who ' : ''}knows ${CRAFT_SAY[knows]}` : ''}.${hasWord(s, p) ? ' To keep your word takes twelve ennui more then: it is one for each day.' : ''}` },
      learn: { say: `Tell ${p.name} ${x.craft ? CRAFT_SAY[x.craft] : ''}`, note: `${of} is the only one who knows it${q ? `, and ${left(s, q)}` : ''}.` },
      child: { say: `A child for ${p.name} and ${of}`, note: 'It is there at once, whatever is in the barn. It eats as well.' },
      peace: { say: `Tell ${p.name} and ${of} that it is over`, note: 'Neither of them goes for the other any more. Without that one of them gets hurt sooner or later.' },
    }[x.kind] };
  }).map((c, i) => ({ ...c, note: `${c.note}${two.length > 1 ? ` ${find(s, two[1 - i]!.who)!.name} goes home, and sits down over it.` : ''}` }));
}

export const pleaDeeds: Readonly<Record<string, DeedSpec<Hamlet>>> = {
  plea: {
    say: 'do what {who} would like', handOnly: true, light: true, needs: anybody,
    costs: (s, { who }) => { const x = standing(s).find((y) => `p${y.who}` === who); return x ? `${priceOf(x)} ennui` : `${CHEAPEST} ennui or more`; },
    slots: [{ name: 'who', options: (s) => standing(s).map(({ who }) => ({ value: `p${who}`, say: find(s, who)!.name })) }],
    can: (s, { who }, ctx) => standing(s).some((x) => `p${x.who}` === who && ctx.ennui >= priceOf(x)),
    act(s, { who }, ctx) {
      const two = standing(s);
      const x = two.find((y) => `p${y.who}` === who)!;
      const [p, q] = [find(s, x.who)!, find(s, x.of)];
      const other = two.flatMap((y) => (y === x ? [] : [find(s, y.who)!]))[0];
      ctx.spend(priceOf(x), `for what ${p.name} would like`);
      s.hand = ctx.now;
      Object.assign(s.pleas!, { is: 'gone', at: s.company, two: [] });
      if (other && other.at !== '') other.sulks = true;
      ctx.first('rule', `plea-${x.kind}`);
      tell(s, ctx, `plea-${x.kind}`, 14, { who: p.name, ...(q && { of: q.name }), ...(x.craft && { what: CRAFT_SAY[x.craft] }), ...(other && { home: other.name }) });
      if (x.kind === 'stay') givesMore(s, p, DAYS);
      else if (x.kind === 'learn') { p.knows |= FINDINGS.find((f) => f.craft === x.craft)!.bit; p.lesson = 0; }
      else if (x.kind === 'child') birth(s, ctx, p, q!, 9);
      else {
        for (const y of [p, q!]) y.hate = 0;
        s.pleas!.peace = [...(s.pleas!.peace ?? []).filter((two) => two.every((id) => find(s, id))), [p.id, q!.id]];
      }
      return true;
    },
  },
};

const HOME: readonly ((name: string) => string)[] = [
  (x) => ` ${x} has gone home, and has sat down there, facing the wall.`,
  (x) => ` ${x} has said that it was not important, and has sat down in the middle of the way.`,
  (x) => ` ${x} has nodded for rather too long, and is sitting on the ground now.`,
];
const home = (i: number, x: unknown): string => (x ? HOME[i]!(String(x)) : '');
export const pleaTales: Readonly<Record<string, TaleSpec<Hamlet>>> = {
  pleas: { so: willStand, many: 'evenings on which two of them made up their minds', say: [
    () => 'They have agreed that two of them may ask you for something, once, in the morning. They have not agreed on which two. They may have to leave that to their grandchildren.',
    () => 'Somebody has drawn two pairs of feet on the ground before the doors. Whoever stands in them when you come back may ask you for something, and one of the two will get it.',
    () => 'There is a queue at the doors. It is for tomorrow, and it is for two. They are practising how one stands there.',
    () => 'Two of them mean to ask you for something in the morning. They have drawn straws all evening, and the straws are getting short.',
  ] },
  'pleas-open': { stays: isWaiting, many: 'mornings on which two of them stood at the doors', say: [
    (d) => `Two of them are standing at the doors. ${d.a} ${d.x}. ${d.b} ${d.y}. They have agreed that it is only one of them.`,
    (d) => `${d.a} and ${d.b} have been at the doors since before it was light. ${d.a} ${d.x}. ${d.b} ${d.y}. They both know that you will do it for one.`,
    (d) => `There are two at the doors, and they have let each other go first for a while. ${d.a} ${d.x}. ${d.b} ${d.y}. The other one is to go home.`,
    (d) => `${d.a} is at the doors, and so is ${d.b}, and neither had counted on the other. ${d.a} ${d.x}. ${d.b} ${d.y}. You have one of it, whatever it is.`,
  ] },
  'pleas-gone': { many: 'mornings on which nobody had an answer', say: [
    () => 'The two at the doors have looked at the sun, and then at each other, and have gone home. They got on rather well by the end.',
    () => 'Nobody is standing at the doors any more. They say that it was good to have had it on the tip of the tongue.',
    () => 'The two of them have stopped waiting. One of them has swept the place where they stood.',
  ] },
  'plea-stay': { many: 'people who had twelve days that were nobody’s', say: [
    (d) => `${d.who} has twelve more days, and has begun the first of them by sleeping in.${home(0, d.home)}`,
    (d) => `“Twelve,” ${d.who} says, and counts them on somebody else’s fingers, so as to have both hands free.${home(1, d.home)}`,
    (d) => `You have told ${d.who} that there is some time left over. ${d.who} has asked whose. You have said that nobody was using it.${home(2, d.home)}`,
  ] },
  'plea-learn': { many: 'people who were told something in time', say: [
    (d) => `You have told ${d.who} ${d.what}, as you had it from ${d.of}. ${d.of} listened, and says that it is nearly right.${home(1, d.home)}`,
    (d) => `${d.who} knows ${d.what} now, and has gone to tell ${d.of}, who knew.${home(0, d.home)}`,
    (d) => `It took you all morning. ${d.who} knows ${d.what}, and ${d.of} can forget it in peace.${home(2, d.home)}`,
  ] },
  'plea-child': { many: 'children who were asked for at the doors', say: [
    (d) => `You have said yes to ${d.who} and ${d.of}. They have gone very quiet, and then both began to look for a blanket.${home(2, d.home)}`,
    (d) => `${d.who} and ${d.of} have been told that they may. They had been afraid of that.${home(1, d.home)}`,
    (d) => `“It is going to be small at first,” ${d.who} has explained to ${d.of}, who had thought so.${home(0, d.home)}`,
  ] },
  'plea-peace': { many: 'grudges that ended at the doors', say: [
    (d) => `You have told ${d.who} and ${d.of} that it is over. They have asked who won.${home(0, d.home)}`,
    (d) => `${d.who} has held out a hand to ${d.of}. There was a turnip in it. It was meant well.${home(2, d.home)}`,
    (d) => `${d.who} and ${d.of} are sitting side by side. Nobody has said anything yet, and it is going well.${home(1, d.home)}`,
    from(4, (d) => `${d.who} and ${d.of} have made up, and have already found something that they both cannot stand. It is the draught.${home(0, d.home)}`),
  ] },
};
