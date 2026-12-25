import type { Ctx, DeedSpec, TaleSpec } from '../../core/types.ts';
import { asked } from './bucket.ts';
import { before } from './coat.ts';
import { breaksOff } from './craft.ts';
import { grown, isAble, isHeld, mayStand, PLACE_SAY, rooted, type Hamlet, type Person, type Place } from './rules.ts';
import { from, tell } from './tongue.ts';
import { isThere, sooner, type Queue } from './turn.ts';

/**
 * Somebody has made a bench, early in a first evening. It has to be sat on for an afternoon before it is one, and that takes a little ennui. Where it stands is said once, and changes what goes on there: nobody falls out beside it, and whoever
 * gets old goes there by themselves and explains things to whoever is about.
 */
export interface Bench {
  /** The day on which it was made, or 0. */
  made: number;
  at: Place | '';
}
export const noBench = (): Bench => ({ made: 0, at: '' });

export const AFTERNOON = 14;
/** The day of the story from which on somebody makes one, and days that somebody has left who goes there. */
const FROM = 40;
const OLD = 9;

export const unsat = ({ bench }: Hamlet): boolean => bench.made > 0 && bench.at === '';
/** Whether these stand beside it, and so do not fall out. */
export const benched = (s: Hamlet, a: Person): boolean => s.bench.at !== '' && a.at === s.bench.at;

/** One more day. */
export function sits(s: Hamlet, ctx: Ctx, { comes }: Queue): void {
  const { bench } = s;
  if (bench.made === 0) {
    if (!isThere(ctx) || s.story < FROM - sooner(s, ctx) || s.choice !== '' || s.waits !== '' || asked(s) || before(s)) return;
    const all = s.people.filter((p) => isAble(s, p) && p.at !== '' && p.name !== s.soul);
    const p = all.find((x) => x.at === 'wood') ?? all[0];
    if (!p) return;
    comes('bench', () => {
      bench.made = s.day;
      tell(s, ctx, 'bench-made', 13, { who: p.name });
    });
    return;
  }
  if (bench.at === '') return;
  // A day of hunger or of cold takes two at once: whoever has got past that day by one goes as well, unless somebody has only just seen to where they are.
  for (const p of s.people) if (p.till - s.day === OLD || (p.till - s.day === OLD - 1 && p.at !== bench.at && p.since < s.day - 1)) goesThere(s, ctx, p);
}
/** Somebody old goes and sits down on it, if nothing keeps them where they are. */
function goesThere(s: Hamlet, ctx: Ctx, p: Person): void {
  const { at } = s.bench;
  if (at === '' || p.at === '' || p.name === s.soul || !isAble(s, p) || rooted(p) || isHeld(s, p) || !mayStand(s, p, at)) return;
  breaksOff(s, p, at, 'went');
  if (p.at === 'field') [p.dugTill, p.leftBy] = [s.day, 0];
  Object.assign(p, { at, since: s.day, by: 0, went: 'bench', kept: false, lesson: 0, asked: 0 });
  tell(s, ctx, 'bench-old', 4, { who: p.name, at: PLACE_SAY[at] });
}

const NOTES: Partial<Record<Place, string>> = {
  field: 'They would dig between two sentences. It makes a hand or two more there, and old ones.',
  wood: 'It would be out of the wind. Somebody old knows which tree, and says so until it is down.',
  chandlery: 'It is warm there. There would be more tallow for it, for as long as they last.',
  watch: 'They hardly sleep anyway.',
  hill: 'They would have the stones before them. They say that they do not mind.',
  school: 'That is where somebody would have to listen to them.',
  shrine: 'They would be asked what it was like before anything was holy.',
};
const places = (s: Hamlet): Place[] => s.open.filter((x) => x !== 'edge');
/** What it does where it stands, for whoever asks there. */
export const BENCH = 'Your bench stands there. Nobody falls out beside it, and whoever gets old goes there by themselves.';
export const benchChoices = (s: Hamlet) => places(s).map((to) => ({ args: { to }, say: `At ${PLACE_SAY[to]}`, note: NOTES[to]! }));

export const benchDeeds: Readonly<Record<string, DeedSpec<Hamlet>>> = {
  bench: {
    say: 'sit on the bench {to}', handOnly: true, light: true, needs: unsat,
    costs: () => `${AFTERNOON} ennui`,
    slots: [{ name: 'to', options: (s) => (unsat(s) ? places(s).map((value) => ({ value, say: `at ${PLACE_SAY[value]}` })) : []) }],
    can: (s, { to = '' }, ctx) => unsat(s) && ctx.ennui >= AFTERNOON && places(s).includes(to as Place),
    act(s, { to }, ctx) {
      ctx.spend(AFTERNOON, 'to sit on a bench for an afternoon');
      s.hand = ctx.now;
      s.bench.at = to as Place;
      ctx.first('rule', `bench-${to}`);
      // Whoever is old already does not wait for it any longer.
      for (const p of s.people) if (p.at !== to && p.till - s.day <= OLD) goesThere(s, ctx, p);
      tell(s, ctx, 'bench-sat', 12, { at: PLACE_SAY[to as Place], ...(s.people.some((p) => p.at === to && grown(s, p)) && { others: 1 }) });
      return true;
    },
  },
};

const sitting = (s: Hamlet, name: unknown): Person | undefined => s.people.find((p) => p.name === name && p.at === s.bench.at);
export const benchTales: Readonly<Record<string, TaleSpec<Hamlet>>> = {
  'bench-made': { stays: unsat, say: [(d) => `${d.who} has made something out of what was left over from a door. It is long and low, and nobody knows what it is for. ${d.who} says that somebody has to sit on it for a whole afternoon, somebody who can. They have all looked up.`] },
  'bench-sat': { say: [(d) => `You have sat on it for a whole afternoon, and it has not broken. Now it is a bench. It stands at ${d.at}. ${d.others ? 'They have moved up, and are looking straight ahead, as one does.' : 'Somebody is going to come along.'}`] },
  'bench-old': { so: (s, { who }) => !!sitting(s, who), many: 'people who went and sat down', say: [
    (d) => `${d.who} is getting old, and has gone to sit at ${d.at}. Nobody had said anything. There was room.`,
    (d) => `${d.who} has gone to see who is on the bench. It is ${d.who}.`,
    (d) => `${d.who} sits at ${d.at} now, with both hands on a stick, and explains it to whoever comes by.`,
    (d) => `“Only for a moment,” says ${d.who}, and sits down at ${d.at}. It will be more or less all of them.`,
    from(5, (d) => `${d.who} has gone to ${d.at}, and has wiped the bench first, and then said who used to sit there.`),
  ] },
  'bench-apart': { so: (s, { a, b }) => { const other = sitting(s, b); return !!other && sitting(s, a)?.hate === other.id; }, many: 'quarrels that nobody had, on a bench', say: [
    (d) => `${d.a} and ${d.b} cannot stand each other. They sit at either end of the bench. There is a good deal of bench between them.`,
    (d) => `${d.a} was about to say something to ${d.b}. But one of them would have had to get up for that.`,
    (d) => `${d.a} and ${d.b} have sat on the same bench all day, and have not said a word. It is the best day that they have had.`,
    from(4, (d) => `${d.a} has asked ${d.b} to move up. ${d.b} has moved up. Everybody is pretending not to have seen it.`),
  ] },
};
