import type { Chosen, Ctx, DeedSpec, TaleSpec } from '../../core/types.ts';
import { keptElsewhere } from '../gifts.ts';
import { GOODS, QUALITIES, QUALITY_SAY, type Kind, type Quality, type Want } from './goods.ts';
import type { Bazaar } from './rules.ts';
import { like } from './signs.ts';
import { tell } from './tongue.ts';

/**
 * A story about something that lies there, told until it is believed: a jar of mud is something to eat from then on, for everybody. It is told on, and not as it was, and in the end somebody comes a long way for exactly
 * that. One is believed at a time.
 */
export interface Fame {
  kind: Kind;
  as: Quality;
  /** What else is meant by now, by those who have only heard of it. */
  also: Kind | '';
  /** For how many seconds it has gone round, and how far it has got: told, told wrong, and come for. */
  age: number;
  step: 0 | 1 | 2;
}
/** What it takes to talk for so long. */
export const TALE = 25;
const [ROUND, COMES] = [240, 660];
/** So many beats of the road before anybody would listen. */
const FROM = 120;
/** So many come for it one after the other. */
const PILGRIMS = 4;

export const believed = ({ fame }: Pick<Bazaar, 'fame'>, kind: Kind, want: Want): boolean => fame !== null && fame.as === want && (fame.kind === kind || fame.also === kind);
const ready = (s: Bazaar): boolean => s.past.listens !== undefined;
const TOO_MUCH: readonly Kind[] = ['goat'];
const tellable = (s: Bazaar, kind: string, as: string): boolean => kind in GOODS && !TOO_MUCH.includes(kind as Kind) && QUALITIES.includes(as as Quality) && s.table.some((t) => t?.kind === kind) && !GOODS[kind as Kind].is.includes(as as Quality) && !believed(s, kind as Kind, as as Quality) && !s.signs.up.includes(`is-${as}`);

/** Who is waiting for something like that, by name. */
const waiting = (s: Bazaar, as: Quality): string[] => [...s.sitters.filter((x) => x.wants.includes(as)), ...s.guests.filter((g) => g.want === as)].map((x) => x.name.replace(/^The /, 'the '));
/** Up to three that would be worth telling just now, each about another thing and to another end: what somebody there is waiting for comes first, and what is good for nothing yet. */
export function themes(s: Bazaar): { kind: Kind; as: Quality }[] {
  const wanted = QUALITIES.filter((q) => waiting(s, q).length > 0);
  const all: { kind: Kind; as: Quality }[] = [];
  const kinds = [...new Set(s.table.flatMap((t) => (t ? [t.kind] : [])))].sort((a, b) => GOODS[a].is.length - GOODS[b].is.length);
  for (const [i, kind] of kinds.entries()) {
    const could = QUALITIES.filter((as) => tellable(s, kind, as) && !all.some((x) => x.as === as));
    const as = could.find((q) => wanted.includes(q)) ?? could[(i * 3 + s.swaps) % Math.max(1, could.length)];
    if (as) all.push({ kind, as });
  }
  return all.sort((a, b) => Number(wanted.includes(b.as)) - Number(wanted.includes(a.as))).slice(0, 3);
}
/** What it is to be, in a sentence, and what it has been so far. */
export const sayTheme = (kind: Kind, as: Quality): string => `${GOODS[kind].say} ${kind === 'flowers' ? 'are' : 'is'} ${like(as)}`;
export function sayUse(s: Bazaar, kind: Kind, as: Quality): string {
  const [so, who] = [GOODS[kind].is.map(like), waiting(s, as)];
  return `So far ${kind === 'flowers' ? 'they are' : 'it is'} ${so.length === 0 ? 'good for nothing' : so.length === 1 ? so[0] : `${so.slice(0, -1).join(', ')} and ${so.at(-1)}`}.${who.length > 0 ? ` ${who.join(' and ').replace(/^./, (c) => c.toUpperCase())} would take ${kind === 'flowers' ? 'them' : 'it'} for that at once.` : ''}`;
}

/** One more beat of the road. `there`: somebody is about, and hears what comes of it. */
export function goesRound(s: Bazaar, ctx: Ctx, seconds: number, there: boolean): void {
  if (!there) return;
  if (!ready(s) && s.seen >= FROM && s.swaps > 8) {
    s.past.listens = s.seen;
    tell(s, ctx, 'listens', 12);
  }
  const { fame } = s;
  if (!fame || fame.step === 2) return;
  fame.age += seconds;
  if (fame.step === 0 && fame.age >= ROUND) {
    fame.step = 1;
    const others = s.met.filter((k) => k !== fame.kind && !TOO_MUCH.includes(k) && !GOODS[k].is.includes(fame.as));
    fame.also = others[ctx.roll(120, Math.max(1, others.length))] ?? '';
    s.asked = '';
    if (fame.also) tell(s, ctx, 'story-round', 14, { what: GOODS[fame.kind].say, also: GOODS[fame.also].say, is: like(fame.as) });
  } else if (fame.step === 1 && fame.age >= COMES && s.fads === 0) {
    fame.step = 2;
    [s.fad, s.fads] = [fame.kind, PILGRIMS];
    tell(s, ctx, 'story-comes', 14, { what: GOODS[fame.kind].say });
  }
}

/** For whoever wants to know what is behind something. */
export const famous = ({ fame }: Bazaar): Chosen<Bazaar>[] => (fame ? [{
  key: 'story', say: `your story about ${GOODS[fame.kind].say}`, does: `Everybody takes ${GOODS[fame.kind].say}${fame.also ? ` and ${GOODS[fame.also].say}` : ''} for ${QUALITY_SAY[fame.as]}.`, at: '', without(s) { s.fame = null; },
}] : []);

export const storyDeeds = (again: (s: Bazaar, ctx: Ctx) => void): Readonly<Record<string, DeedSpec<Bazaar>>> => ({
  talk: {
    say: 'tell a story in which {what} is {as}', chore: 'telling stories', answers: 'fashion', light: true, needs: ready,
    called: ({ what = '', as = '' }) => `tell a story about ${GOODS[what as Kind]?.say ?? 'something'}, ${like(as as Quality)}`,
    slots: [
      { name: 'what', options: (s, forHabit) => (ready(s) ? (forHabit ? s.met : themes(s).map((x) => x.kind)).filter((k) => !TOO_MUCH.includes(k)).map((k) => ({ value: k, say: GOODS[k].say })) : []) },
      { name: 'as', options: (s) => (ready(s) ? QUALITIES.map((q) => ({ value: q, say: like(q) })) : []) },
    ],
    costs: () => `${TALE} ennui`,
    can: (s, { what = '', as = '' }, ctx) => ready(s) && ctx.ennui >= TALE + (ctx.habit === 0 ? 0 : keptElsewhere(ctx)) && tellable(s, what, as),
    because: (s, { what = '', as = '' }, ctx) => (!ready(s) ? 'nobody would have listened yet' : !s.table.some((t) => t?.kind === what) ? `you did not have ${GOODS[what as Kind]?.say ?? 'that'} on the table`
      : !tellable(s, what, as) ? 'everybody took it for that already' : ctx.ennui < TALE ? `it takes ${TALE} ennui to tell it to its end, and there was less than that` : 'what there was had been put by'),
    touches: (_, { what = '', as = '' }) => [{ what, say: `told everybody that it was ${like(as as Quality)}` }],
    comes: () => ['story-round', 'story-comes'],
    act(s, { what, as }, ctx) {
      const old = s.fame;
      s.fame = { kind: what as Kind, as: as as Quality, also: '', age: 0, step: 0 };
      ctx.spend(TALE, `to tell a story in which ${GOODS[what as Kind].say} is ${like(as as Quality)}`);
      ctx.first('rule', 'story');
      tell(s, ctx, `story-${as}`, 10, { what: GOODS[what as Kind].say, ...(old && old.kind !== what && { old: GOODS[old.kind].say }) });
      // Whoever stands or sits there has listened, and is asked about once more.
      s.asked = '';
      again(s, ctx);
      return true;
    },
  },
});

/** Each ends in what they make of the story before. */
const told = (say: (x: string) => string) => (d: Readonly<Record<string, string | number>>): string => `${say(String(d.what))}${d.old ? ` Nobody has asked about ${d.old} any more.` : ''}`;
export const storyTales: Readonly<Record<string, TaleSpec<Bazaar>>> = {
  listens: { say: [() => 'Somebody has asked what is so special about all this. You could have said the truth. It has occurred to you that nobody here is in a hurry, that you have a great deal of time, and that a thing is mostly what people have heard about it.'] },
  'story-bright': { say: [told((x) => `You have told them of a lighthouse in which they hung up ${x} when the lamp was broken, and of nine years without a wreck. By the end of it some of them are shading their eyes.`)] },
  'story-old': { say: [told((x) => `You have told them about the first king there ever was, and what he sat on. It was ${x}. They have taken a step back from it, and somebody has taken off his hat.`)] },
  'story-food': { say: [told((x) => `You have told them about the long winter, and how a whole village lived on ${x}, and how there was some over. Somebody swallows.`)] },
  'story-soft': { say: [told((x) => `You have told them how somebody fell off a church, and onto ${x}, and slept until Sunday. They have all pressed it with one finger, and nodded.`)] },
  'story-warm': { say: [told((x) => `You have told them about a night in the snow, with nothing but ${x} to hold on to. Two of them have asked whether they might put their hands on it for a moment.`)] },
  'story-loud': { say: [told((x) => `You have told them what one could hear in the valley whenever somebody dropped ${x}. Since then they walk past it on tiptoe.`)] },
  'story-sharp': { say: [told((x) => `You have told them of a barber who used nothing but ${x}. It took a long time. They are holding their chins.`)] },
  'story-sweet': { say: [told((x) => `You have told them of a child who would have nothing on her bread but ${x}. She grew very old, and never smiled with her mouth open. They have all licked their lips.`)] },
  'story-holds': { say: [told((x) => `You have told them of somebody who carried a whole house across the hills in ${x}, in three journeys. They have looked inside it. One of them has called something into it, and waited.`)] },
  'story-alive': { say: [told((x) => `You have told them that you once left ${x} here overnight, and that in the morning it was over there. Nobody says anything. Somebody has said good evening to it.`)] },
  'story-round': { many: 'stories that came back otherwise', say: [
    (d) => `Your story has come back up the road, with somebody who did not know that it was yours. In theirs it is ${d.also}. They told it well. So now ${d.also} is ${d.is} too, and there is nothing to be done about it.`,
    (d) => `“No, no,” says somebody at the table, “it was ${d.also}.” They have had it from a cousin, who was there. Since then ${d.also} is ${d.is} as well as ${d.what}, and you are the one who had it wrong.`,
    (d) => `They tell it in the town now. There is a horse in it, and a wedding, and it is about ${d.also}. That it is ${d.is} is the only thing left that you had said.`,
  ] },
  'story-comes': { many: 'things that somebody came a long way for', say: [
    (d) => `Somebody has walked for three days because of your story. They want ${d.what}, and nothing else, and there are more of them at the bend. They have brought twice as much as it is worth, and their mother.`,
    (d) => `There is a queue. It is for ${d.what}. Nobody in it knows whom the story is from, but they have all agreed that whoever it was must have been a good deal taller.`,
    (d) => `Four people have come for ${d.what}, from four different places, and each of them is the first to have heard of it.`,
  ] },
};
