import type { Ctx, DeedSpec, SignalSpec, TaleSpec } from '../../core/types.ts';
import { putByElsewhere } from '../gifts.ts';
import { asked, setBy } from './bucket.ts';
import { costs, hangs } from './coat.ts';
import { setAside } from './named.ts';
import { priceOf, standing } from './pleas.ts';
import { find, grown, listens, nobody, putBy, who as pick, whoCan, type Hamlet, type Person, type Trait } from './rules.ts';
import { tell } from './tongue.ts';
import { isThere } from './turn.ts';

/**
 * Whoever saves for something is short of boredom, and down there that gets about: two of them have a great deal of it, and begin to tell at the same time. One is listened to. Every temper has its own story, so that whoever is short has something to do that is
 * not the same press again, and what they have not heard yet counts as new for whoever has put something by (`src/twists/right.ts`).
 */
export interface Ears {
  /** By `company`, when they came last. */
  at: number;
  /** Who is waiting to begin. Nobody, once somebody has been listened to. */
  all: number[];
}
/** Seconds of company between two times, and for which they wait. */
const [BETWEEN, WAIT] = [120, 100];
/** Seconds of company after which a story has been forgotten by whoever has heard it. */
const FORGOTTEN = 3900;
/** What they eat while they tell it: a sack. */
const EATEN = 10;

/** What there is not enough for: what is put by anywhere, or whatever can be had here just now. */
function short(s: Hamlet, ctx: Ctx): boolean {
  const put = putBy(s) + setBy(s) + setAside(s) + putByElsewhere(ctx, 'owed');
  return Math.max(put, hangs(s) ? costs(s) : 0, ...standing(s).map(priceOf)) > ctx.ennui;
}
const kindOf = (trait: Trait): string => `ear-${trait}`;
/** Whether they have a story that has not been heard for an hour. */
const hasOne = (s: Hamlet, { trait }: Person): boolean => { const all = STORIES[trait]; const heard = s.told[kindOf(trait)]; return !!all && all.some((_, i) => { const at = heard?.[i + 2] ?? -1; return at < 0 || s.company - at > FORGOTTEN; }); };
/** Those who are about to begin. */
export const tellers = (s: Hamlet): Person[] => (s.ears?.all ?? []).flatMap((id) => { const p = find(s, id); return p && listens(s, p) ? [p] : []; });
export const isTelling = (s: Hamlet): boolean => tellers(s).length > 0;

/** One more day. */
export function gathers(s: Hamlet, ctx: Ctx): void {
  const { ears } = s;
  if (ears && ears.all.length > 0 && (!isThere(ctx) || s.company - ears.at >= WAIT)) ears.all = [];
  if (!isThere(ctx) || s.choice !== '' || s.waits !== '' || asked(s) || (ears && s.company - ears.at < BETWEEN) || !short(s, ctx)) return;
  // First those whose like has been listened to least often, and no two who would tell the same.
  const often = (p: Person) => s.told[kindOf(p.trait)]?.[0] ?? 0;
  const all = s.people.filter((p) => grown(s, p) && listens(s, p) && hasOne(s, p)).sort((a, b) => often(a) - often(b) || a.id - b.id);
  const two = all.filter((p, i) => all.findIndex((q) => q.trait === p.trait) === i).slice(0, 2);
  if (two.length === 0) return;
  s.ears = { at: s.company, all: two.map((p) => p.id) };
  if (ctx.first('rule', 'ears')) tell(s, ctx, 'ears', 12, { a: two[0]!.name, ...(two[1] && { b: two[1].name }) });
  for (const p of two) ctx.signal('tells', `p${p.id}`);
}

export const earSignals: Readonly<Record<string, SignalSpec<Hamlet>>> = {
  tells: { say: 'somebody has something to tell you', quiet: true, once: true },
};
export const earDeeds: Readonly<Record<string, DeedSpec<Hamlet>>> = {
  heed: {
    say: 'let {who} tell you all of it', chore: 'listening to people', answers: 'tells', needs: isTelling,
    called: () => 'let somebody tell all of it', starts: () => ({ who: '@it' }),
    slots: [{ name: 'who', options: (s, forHabit) => (forHabit ? whoCan(s) : tellers(s).map((p) => ({ value: `p${p.id}`, say: p.name }))) }],
    fits: (s, { who = '' }, ctx) => (who === ctx.subject ? ['who=@it'] : [`who=@is-${pick(s, who, ctx)?.trait ?? ''}`]),
    can: (s, { who = '' }, ctx) => { const p = pick(s, who, ctx); return !!p && tellers(s).includes(p); },
    because: (s, { who = '' }, ctx) => { const p = pick(s, who, ctx); return p ? `${p.name} had nothing to tell just then` : nobody(s, who, ctx); },
    touches: (s, { who = '' }, ctx) => { const p = pick(s, who, ctx); return p ? [{ what: `p${p.id}`, say: 'let them tell all of it' }] : []; },
    act(s, { who = '' }, ctx) {
      const p = pick(s, who, ctx)!;
      if (ctx.habit === 0) s.hand = ctx.now;
      s.ears!.all = [];
      s.grain = Math.max(0, s.grain - EATEN);
      // Whoever has been listened to has forgotten what else they wanted.
      Object.assign(p, { asked: 0, sulks: false });
      tell(s, ctx, kindOf(p.trait), 9, { who: p.name });
      return true;
    },
  },
};
/** Who they are and what it is going to be about, for whoever chooses. */
export function earChoices(s: Hamlet): { args: { who: string }; say: string; note: string }[] {
  return tellers(s).map((p) => ({ args: { who: `p${p.id}` }, say: `${p.name}, about ${ABOUT[p.trait]!}`, note: (s.told[kindOf(p.trait)]?.[0] ?? 0) === 0 ? 'You have not heard that one.' : 'You have heard one like it. This is another one, says ' + `${p.name}.` }));
}

const ABOUT: Partial<Record<Trait, string>> = {
  thrifty: 'a piece of string', counts: 'the steps to the Wood', afraid: 'a noise', hungry: 'a soup', gentle: 'a beetle', sings: 'a song without the tune', why: 'why', tells: 'everybody else', restless: 'a walk', stubborn: 'who was right',
};
type Story = (d: { who?: string | number }) => string;
const STORIES: Partial<Record<Trait, readonly Story[]>> = {
  thrifty: [
    ({ who }) => `${who} has told you about a piece of string. It was too short for anything. ${who} has kept it, and it is still too short, and now you have seen it.`,
    ({ who }) => `It was about a bent nail, and how ${who} straightened it, and about the nail with which ${who} did that, which is bent now.`,
    ({ who }) => `${who} has shown you a lid. There is no pot. There has never been one. ${who} looks at every new pot with great attention.`,
  ],
  counts: [
    ({ who }) => `There are four hundred and twelve steps to the Wood. ${who} went through all of them with you, and lost count near the end, and began again.`,
    ({ who }) => `${who} has told you how many beans there were. You had guessed fewer. ${who} was very pleased, and asked you to guess again.`,
    ({ who }) => `${who} has counted how often you have yawned. You were told at the end, with the total for the year.`,
  ],
  afraid: [
    ({ who }) => `There was a noise. ${who} did not go to look what it was. That was the first half. In the second half there was no noise, and that was worse.`,
    ({ who }) => `${who} once saw something behind the Chandlery, in the dark. It was the Chandlery. It has taken until now to say so aloud.`,
    ({ who }) => `${who} has told you everything that could happen, by the order of the alphabet. You got as far as geese.`,
  ],
  hungry: [
    ({ who }) => `${who} has described a soup to you. There was a pause where the second helping came. You are both rather quiet now.`,
    ({ who }) => `It was about a loaf that ${who} did not eat, on one certain day, although nobody would have noticed. Everybody has been told since.`,
    ({ who }) => `${who} has told you what everybody had for supper, back to the winter before last. Mostly it was the same thing. ${who} did not skip any of it.`,
  ],
  gentle: [
    ({ who }) => `${who} has carried a beetle across the way. It walked back. ${who} carried it across again. You now know the beetle quite well.`,
    ({ who }) => `${who} has told you how one wakes somebody without waking them. It took so long that you were nearly asleep, and then nobody woke you.`,
    ({ who }) => `There is a stone at the Field that looks cold, says ${who}, and has put something round it. You have heard which stones do not.`,
  ],
  sings: [
    ({ who }) => `${who} has told you a song, without the tune, so that you could follow the words. There are nine verses. The words are mostly “oh”.`,
    ({ who }) => `${who} has hummed you the same bar until it was right. It had been right at the beginning, it turns out.`,
    ({ who }) => `It was about who came in too early, and in which year. ${who} has sung it for you both ways.`,
  ],
  why: [
    ({ who }) => `${who} asked you why it gets dark. You said something. ${who} asked why. By the end you had said that you did not know, eleven times, each time in other words.`,
    ({ who }) => `${who} would like to know what you do all day. You began to tell it. ${who} has listened to all of it, and is sorry to have asked.`,
    ({ who }) => `Why is a spoon called that? ${who} has thought it through from the beginning, with you there, and has got as far as the handle.`,
  ],
  tells: [
    ({ who }) => `${who} has told you a secret about everybody down there, one after the other. You knew all of them. You had been there. You acted surprised.`,
    ({ who }) => `Nobody is to know this, ${who} began. Then came what somebody else had for breakfast, and what a third one said to that.`,
    ({ who }) => `${who} has told you what they say about you. It was shorter than you had thought. Then ${who} told it again, with the voices.`,
  ],
  restless: [
    ({ who }) => `${who} has told you about a walk, walking up and down. It was the walk up and down that they were telling you about.`,
    ({ who }) => `${who} went to see what was behind the hill. It was the other side of the hill. ${who} has shown you with both arms how much of it there was.`,
    ({ who }) => `It began well. Then ${who} saw something over there, and came back, and began again a little further on. You have the middle of it four times.`,
  ],
  stubborn: [
    ({ who }) => `${who} has told you who was right. It was ${who}. You had not said anything. ${who} has explained it to you all the same, from the other side as well.`,
    ({ who }) => `${who} has not moved a wheelbarrow, once, for nine days, because of how it had been put. You have heard about each of the days.`,
    ({ who }) => `They had said that one cannot tell a story backwards. ${who} has told you one backwards. It ends with somebody getting up.`,
  ],
};
export const earTales: Readonly<Record<string, TaleSpec<Hamlet>>> = {
  ears: { say: [(d) => `It has got about down there that you are short of boredom. ${d.a}${d.b ? ` and ${d.b} have` : ' has'} a great deal of it, and would let you have some. ${d.b ? 'They have begun to tell you, both at the same time.' : 'It is a long story.'}`] },
  ...Object.fromEntries(Object.entries(STORIES).map(([trait, all]) => [kindOf(trait as Trait), { many: 'stories that you listened to until the end', say: [...all!] }])),
};
