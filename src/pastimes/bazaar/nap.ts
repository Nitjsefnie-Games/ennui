import type { Ctx, DeedSpec, TaleSpec } from '../../core/types.ts';
import { busyElsewhere, keptElsewhere, savesForTwo } from '../gifts.ts';
import { GOODS, ROAD_SAY, sayWant, errand, type Road, type Want } from './goods.ts';
import type { Bazaar, Guest } from './rules.ts';
import { tell } from './tongue.ts';

/**
 * Somebody who cannot sleep, and wants nothing that lies on the table. They want to be bored. Whatever they have heard last they go on about in their sleep,
 * for as long as they are left lying.
 */
export interface Nap {
  id: number;
  name: string;
  road: Road;
  /** For how many nights they have been awake: as much ennui as that it takes. */
  nights: number;
  /** Somebody has said that they will see to it, and what it takes is put by. */
  put: boolean;
  /** What they have been told, in that order. */
  told: string[];
  /** What they went to sleep over, or '' while they are awake. */
  over: Dream | '';
  /** When they did. */
  at: number;
  /** Who comes next, and what whoever sits down next comes for, by the name of their errand, as far as either has been said aloud. */
  soon: Guest | null;
  bench: string;
}
export type Dream = 'stopped' | 'sat';

export const FEWEST = 40;
export const MOST_NIGHTS = 60;
/** Beats in which it becomes one night more, with somebody there. */
const NIGHT = 30;
/** Minutes of the road before they come, and beats for which they let something else be settled first. */
const FROM = 6;
const POLITE = 300;
const PAUSE = 40;

/** What there is to bore somebody with, two things at a time. The last two are what they dream of. */
export const TOPICS: readonly (readonly [Topic, Topic])[] = [
  [{ key: 'wick', say: 'How a wick is trimmed', then: 'You tell them how a wick is trimmed. Then you tell them how it was trimmed the time after that. They ask whether it was different. It was not.' },
    { key: 'rain', say: 'The rain', then: 'You tell them about the rain, in the order in which it fell. After the first autumn they stop drumming on the table.' }],
  [{ key: 'names', say: 'What people were called', then: 'You tell them what people were called. Two of them had the same name. You tell them how you told those two apart. One of their eyes is closed now. The other is being polite.' },
    { key: 'sacks', say: 'How many sacks there were', then: 'You count the sacks for them, as they stood in a middling year. At two hundred and six they ask what a middling year is. You go back to the beginning, so that they can see.' }],
  [{ key: 'chair', say: 'A chair you once had', then: 'You once had a chair. That is most of it. You tell them the rest as well. Their head has come down on the table, next to where a cake was, and you tell them about that.' },
    { key: 'stairs', say: 'Some stairs', then: 'There were nineteen stairs. You take them one at a time. On the eleventh something happened, a long while ago, and you are nearly sure that it was the eleventh. Their hat has slid over their face.' }],
  [{ key: 'stopped', say: 'Everybody who has stopped here', then: '' }, { key: 'sat', say: 'Everybody who has sat there', then: '' }],
];
interface Topic {
  key: string;
  say: string;
  /** What comes of telling them. */
  then: string;
}
const STEPS = TOPICS.length;
const DREAMS = [{ value: 'stopped', say: 'everybody who has stopped here' }, { value: 'sat', say: 'everybody who has sat there' }];
const TOPIC = new Map(TOPICS.flat().map((x) => [x.key, x]));
export const heard = (nap: Nap): string => TOPIC.get(nap.told.at(-1) ?? '')?.then ?? '';

export const awake = (s: Bazaar): Nap | undefined => (s.nap && s.nap.over === '' ? s.nap : undefined);
/** What the next thing they are told takes. */
export const costs = (nap: Nap): number => Math.floor((nap.nights * (nap.told.length + 1)) / STEPS) - Math.floor((nap.nights * nap.told.length) / STEPS);
export const left = (nap: Nap): number => nap.nights - Math.floor((nap.nights * nap.told.length) / STEPS);
export const enough = (nap: Nap, ennui: number): boolean => ennui >= (nap.told.length === 0 ? left(nap) : costs(nap));
/** What no habit touches. */
export const saving = (s: Bazaar): number => { const nap = awake(s); return nap?.put ? left(nap) : 0; };

/** What whoever has been foretold will want. */
export function foreseen({ nap }: Bazaar): readonly Want[] {
  if (!nap) return [];
  if (nap.over === 'stopped') return nap.soon ? [nap.soon.want] : [];
  return nap.over !== 'sat' || nap.bench === '' ? [] : wantsOf(nap.bench);
}
const wantsOf = (key: string): readonly Want[] => (key === 'pair' ? ['book', 'post'] : [key]).flatMap((k) => errand(k).wants);
/** What can be made out of it. */
export function mumble({ nap }: Bazaar): string {
  const all = nap?.over === 'stopped' ? nap.soon && [nap.soon.name, `from ${ROAD_SAY[nap.soon.road]}`, nap.soon.has === '' ? 'empty hands' : GOODS[nap.soon.has].say, ...(nap.soon.more ? [`and ${GOODS[nap.soon.more].say}`] : []), nap.soon.want === 'any' ? 'does not mind what' : `wants ${sayWant(nap.soon.want)}`]
    : nap?.bench ? [nap.bench === 'pair' ? 'the next two to sit down want' : 'the next one to sit down wants', ...wantsOf(nap.bench).map(sayWant)] : null;
  return all ? `… ${all.join(' … ')} …` : nap?.over === 'stopped' ? '… somebody who has been here before …' : '… nobody … nobody …';
}

/** Seconds of company until they come, if nothing else that takes as much comes between. A beat is four of them. */
export const comesIn = ({ seen }: Bazaar): number => 4 * (FROM * 15 - seen);
/** Whoever is there finds them sitting at the end of the table, once nothing else that takes as much is open. Whoever will not settle that for twenty minutes has both. */
export function comes(s: Bazaar, ctx: Ctx, there: boolean, somebody: () => { name: string; road: Road }) {
  const { nap } = s;
  if (nap) {
    if (there && nap.over === '' && nap.told.length === 0 && s.n % NIGHT === 0) nap.nights = Math.min(MOST_NIGHTS, nap.nights + 1);
    return;
  }
  // Nor in the very moment in which that was settled.
  if (!there || s.seen < FROM * 15 || s.n % PAUSE !== 0) return;
  s.past.yawn ??= s.n;
  if (savesForTwo(ctx, 'saving')) return;
  if (busyElsewhere(ctx, 'wakeful') && s.n - s.past.yawn < POLITE) return;
  s.nap = { id: s.next++, ...somebody(), nights: FEWEST, put: false, told: [], over: '', at: 0, soon: null, bench: '' };
  ctx.tell(ctx.again > 0 ? 'nap-again' : 'nap', 14, { who: s.nap.name });
  ctx.signal('wakeful');
}

const isAwake = (s: Bazaar): boolean => awake(s) !== undefined;
export const napDeeds: Readonly<Record<string, DeedSpec<Bazaar>>> = {
  ...Object.fromEntries(([['doze', 'say that you will bore {who}', true], ['late', 'say that it will be some other night for {who}', false]] as const).map(([key, words, put]): [string, DeedSpec<Bazaar>] => {
    const open = (s: Bazaar) => { const nap = awake(s); return nap && nap.told.length === 0 && nap.put !== put ? nap : undefined; };
    return [key, {
      say: words, handOnly: true, light: true, needs: isAwake,
      slots: [{ name: 'who', options: (s) => { const nap = open(s); return nap ? [{ value: `n${nap.id}`, say: nap.name }] : []; } }],
      can: (s, { who }) => who === `n${open(s)?.id}`,
      act(s, _, ctx) {
        s.nap!.put = put;
        ctx.tell(put ? 'nap-put' : 'nap-later', 9, { who: s.nap!.name });
        return true;
      },
    }];
  })),
  bore: {
    say: 'bore whoever cannot sleep with {what}', answers: 'wakeful', light: true, needs: (s, ctx) => { const nap = awake(s); return !!nap && enough(nap, ctx.ennui); },
    called: ({ what = '' }) => `bore them with ${DREAMS.find((x) => x.value === what)?.say ?? 'something'}`,
    costs: (s, _, ctx) => { const nap = awake(s); return `${nap ? (ctx.habit === 0 ? costs(nap) : left(nap)) : 'about 40'} ennui`; },
    // A habit does all of it in one go, and is only asked how it is to end.
    slots: [{ name: 'what', options: (s, forHabit) => (forHabit ? (s.past.asleep === undefined ? [] : DREAMS) : awake(s) ? TOPICS[s.nap!.told.length]!.map(({ key, say }) => ({ value: key, say })) : []) }],
    can: (s, { what }, ctx) => {
      const nap = awake(s);
      return !!nap && (ctx.habit === 0 ? TOPICS[nap.told.length]!.some((x) => x.key === what) && enough(nap, ctx.ennui) : DREAMS.some((x) => x.value === what) && ctx.ennui >= left(nap) + keptElsewhere(ctx, 'saving'));
    },
    because: (s, _, ctx) => { const nap = awake(s); return !nap ? 'nobody there was awake who wanted to sleep' : ctx.ennui < left(nap) ? `it takes ${left(nap)} ennui to bore ${nap.name} to sleep, and there was less than that` : 'what there was had been put by for something else'; },
    act(s, { what = '' }, ctx) {
      const nap = s.nap!;
      ctx.spend(ctx.habit === 0 ? costs(nap) : left(nap), `to bore ${nap.name}`);
      nap.told.push(what);
      nap.put = true;
      if (ctx.habit === 0 && nap.told.length < STEPS) return true;
      Object.assign(nap, { put: false, over: what, at: ctx.now, soon: null, bench: '' });
      s.past.asleep = s.seen;
      ctx.first('sense', 'soon');
      tell(s, ctx, `asleep-${what}`, 15, { who: nap.name });
      return true;
    },
  },
  rouse: {
    say: 'wake {who}', light: true, needs: (s) => s.nap !== null && s.nap.over !== '', called: () => 'wake whoever sleeps under the table',
    slots: [{ name: 'who', options: (s, forHabit) => (forHabit ? (s.past.asleep === undefined ? [] : [{ value: '@any', say: 'whoever sleeps under the table' }]) : s.nap && s.nap.over !== '' ? [{ value: `n${s.nap.id}`, say: s.nap.name }] : []) }],
    can: (s, { who }) => !!s.nap && s.nap.over !== '' && (who === '@any' || who === `n${s.nap.id}`),
    because: () => 'nobody was asleep under the table',
    act(s, _, ctx) {
      Object.assign(s.nap!, { over: '', told: [], nights: FEWEST, soon: null, bench: '' });
      tell(s, ctx, 'roused', 10, { who: s.nap!.name });
      ctx.signal('wakeful');
      return true;
    },
  },
};

export const napTales: Readonly<Record<string, TaleSpec<Bazaar>>> = {
  nap: { so: (s) => !!awake(s), say: [(d) => `${d.who} has sat down at the end of the table, and wants nothing that lies on it. They have not slept for forty nights. They have been told that nobody anywhere has seen as much of the same thing as you.`] },
  'nap-again': { so: (s) => !!awake(s), say: [(d) => `${d.who} has sat down at the end of the table, and has not slept for forty nights. They had a grandmother who once slept under a table by a road, and never better. They have been looking under tables since.`] },
  'nap-put': { say: [(d) => `You have said that you will bore them. ${d.who} has taken their boots off, and sits there as if something were about to begin.`] },
  'nap-later': { say: [(d) => `You have said that it will be some other night. ${d.who} says that they will be up.`] },
  'asleep-stopped': { many: 'people bored to sleep', say: [(d) => `You go through everybody who has stopped here, and what each of them put down. At the eleventh egg ${d.who} is under the table, asleep. They have gone on with it by themselves. They are saying who comes next.`] },
  'asleep-sat': { many: 'people bored to sleep over the bench', say: [(d) => `You go through everybody who has sat there, and what they had come for, and in what order they said it. ${d.who} is under the table, asleep, and has not stopped. They are saying what the next one will come for.`] },
  roused: { many: 'people woken for no good reason', say: [(d) => `You have woken ${d.who}. They look at you for some time. They were just about to find out how it ends.`, (d) => `${d.who} is awake again, and says that this makes forty nights, if one counts properly.`] },
};
