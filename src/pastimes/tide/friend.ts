import type { Ctx, DeedSpec, TaleSpec } from '../../core/types.ts';
import { keptElsewhere } from '../gifts.ts';
import { KINDS, tideNo, type Kind, type Tide } from './rules.ts';
import { tell } from './tongue.ts';

/**
 * Somebody who sits still for long enough beside one of those who live here is taken for a part of the shore, and that one does not go any more, whatever is done to the place. It is one at a time, and whoever it was before
 * has seen it.
 */
export interface Friend {
  kind: Kind;
  /** The tide on which that was, and whether it has been told what comes of it. */
  since: number;
  told?: true;
}
/** What it takes to sit as still as that. */
export const STILL = 30;
const FROM = 8;
/** Tides until something has come of it. */
const LATER = 3;
/** What each does that nobody would drive away any more. */
export const STAYS: Readonly<Record<Kind, { say: string; note: string }>> = {
  crab: { say: 'the crab', note: 'It would stay, heron or no heron, and go on making holes in whatever you heap up.' },
  heron: { say: 'the heron', note: 'No spade would drive it away any more, yours or any other. It would go on eating what lives in the water.' },
  folk: { say: 'whoever lives in the hut', note: 'They would come back here after each flood sooner than go home. The village would have to do without them.' },
  swan: { say: 'the swan', note: 'It would not go when its young have gone. It would want its island dry for good.' },
  eel: { say: 'the eel', note: 'It would stay in however little water there is, where nobody could eat it, and keep the bar open.' },
  beaver: { say: 'the beaver', note: 'It would stay without reeds, and build where your hand was last, since it takes that for the beginning of something.' },
  otter: { say: 'the otter', note: 'It would stay without any company but yours, and wear out your banks for fun.' },
};
const ready = (s: Tide): boolean => s.sits;
export const isFriend = (s: Tide, kind: Kind): boolean => s.friend?.kind === kind;
/** Whom one could sit beside. */
export const shy = (s: Tide): Kind[] => (ready(s) && !s.off.on ? KINDS.filter((k) => s.folk[k] && !isFriend(s, k)) : []);

/** The water is out, and somebody is there. */
export function befriended(s: Tide, ctx: Ctx, n: number): void {
  if (!ready(s) && s.story >= FROM && s.met.length >= 2 && Object.keys(s.folk).length > 0) {
    s.sits = true;
    ctx.tell('still', 12);
  }
  const { friend } = s;
  if (!friend || friend.told || n - friend.since < LATER || !s.folk[friend.kind]) return;
  friend.told = true;
  ctx.tell(`friend-${friend.kind}`, 14, { who: s.folk[friend.kind]!.name });
}

export const friendDeeds = (goes: (s: Tide, ctx: Ctx, kind: Kind) => void): Readonly<Record<string, DeedSpec<Tide>>> => ({
  beside: {
    say: 'sit still beside {whom}', chore: 'sitting still', answers: 'came', light: true, needs: ready,
    called: ({ whom }) => `sit still beside ${STAYS[whom as Kind]?.say ?? 'somebody'}`,
    slots: [{ name: 'whom', options: (s, forHabit) => (!ready(s) ? [] : (forHabit ? s.met : shy(s)).map((value) => ({ value, say: STAYS[value].say }))) }],
    costs: () => `${STILL} ennui`,
    can: (s, { whom = '' }, ctx) => ready(s) && ctx.ennui >= STILL + (ctx.habit === 0 ? 0 : keptElsewhere(ctx)) && shy(s).includes(whom as Kind),
    because: (s, { whom = '' }, ctx) => (!ready(s) ? 'nobody had thought of sitting down yet' : s.off.on ? 'the sea was away, and you were it' : isFriend(s, whom as Kind) ? 'you had sat there already'
      : !s.folk[whom as Kind] ? `${STAYS[whom as Kind]?.say ?? 'nobody'} was not there` : ctx.ennui < STILL ? `it takes ${STILL} ennui to sit as still as that, and there was less` : 'what there was had been put by'),
    touches: (_, { whom = '' }) => [{ what: whom, say: 'sat still beside it' }],
    comes: ({ whom = '' }) => [`friend-${whom}`],
    act(s, { whom }, ctx) {
      const [kind, old] = [whom as Kind, s.friend?.kind];
      ctx.spend(STILL, `to sit still beside ${STAYS[kind].say}`);
      s.friend = { kind, since: tideNo(s) };
      ctx.first('rule', 'friend');
      ctx.first('rule', `friend-${kind}`);
      tell(s, ctx, 'sat', 10, { whom: STAYS[kind].say });
      if (old && s.folk[old]) {
        tell(s, ctx, 'jilted', 12, { old: STAYS[old].say, whom: STAYS[kind].say });
        goes(s, ctx, old);
      }
      return true;
    },
  },
});

export const friendTales: Readonly<Record<string, TaleSpec<Tide>>> = {
  still: { stays: (s) => !s.friend, say: [() => 'They all keep one eye on you here, and on the spade. It has occurred to you that nobody minds a post. You could sit down beside one of them, and be so bored that you are taken for part of the shore.'] },
  sat: { many: 'times that you were taken for a part of the shore', say: [
    (d) => `You have sat beside ${d.whom} until your foot went to sleep, and then your other foot, and then whatever it is that makes people look dangerous. Something has settled on your hat.`,
    (d) => `A long time has gone by, and you have spent it beside ${d.whom}. At first it looked at you. Then it looked past you. Now it looks at whatever you are looking at.`,
    (d) => `You have done nothing beside ${d.whom} for so long that it counts as an acquaintance.`,
  ] },
  jilted: { bad: true, many: 'times that somebody saw you sitting elsewhere', say: [
    (d) => `${String(d.old).replace(/^./, (c) => c.toUpperCase())} has seen you sitting beside ${d.whom}. It has said nothing. It was gone before the water was.`,
    (d) => `You had once sat like that beside ${d.old}. It remembers, and has gone to where nobody sits down.`,
  ] },
  'friend-crab': { say: [() => 'The crab follows you now, sideways, so that it could be a coincidence. Whatever you heap up has a hole in it before long, and the crab stands beside it as if you had asked.'] },
  'friend-heron': { say: [() => 'When you come with the spade now the heron stays where it is, and only lifts one foot, in case you would like to dig there. The smaller ones have noticed whose friend it is, and swim round.'] },
  'friend-folk': { say: [(d) => `${d.who} has put a second chair before the hut. It is not said for whom. In the evening they carry it in, and in the morning out again, and they have stopped asking what is new in the village.`] },
  'friend-swan': { say: [() => 'It was time to go south, and the swan has looked at the sky, and then at you, and has sat down again. It would like you to do something about the damp.'] },
  'friend-eel': { say: [() => 'The eel lies in water that would not cover a spoon, and is quite happy. It has a way of looking at you as if you had both got away with something.'] },
  'friend-beaver': { say: [() => 'The beaver builds wherever your hand was last now. It takes you for somebody who begins things and does not finish them, and does not hold it against you.'] },
  'friend-otter': { say: [() => 'The otter slides down the bank, and looks round to see whether you have seen it, and does it again, in case you have not. It has taken over from the water there.'] },
};
