import { MIND, placeOf, titleOf } from './habits.ts';
import { mix } from './rand.ts';
import type { Habit, Keepsake, Life, Pastime, Twist } from './types.ts';

/** How much can be kept of a life in any case, and how much more by whoever has learnt it by heart. */
export const MEMORIES = 3;
const BY_HEART = 2;
/** For each of those so many moments are learnt. */
export const GOES = 4;
/** What the first takes, and by how much each takes more than the one before. */
const [GO, MORE] = [40, 10];
/** So many places have to have opened in a first life before there is anything in it that anybody would want to know by heart, or so many seconds have to have gone by: from then on there is always something to want. */
const [SEEN, LIVED] = [3, 1800];
/** The pastimes every life begins with, and how many follow them in a later one. */
const OPENING = 2;
const DEALT = 3;
/** So many pastimes are dealt because something of theirs was kept. The seed has the last word, unless something else goes along by itself. */
const CHOSEN = 2;
const TWISTS = 2;

/** Whether the player is through with a pastime: its crack has been followed, or they knew it and went on. */
export const isDone = (life: Life, id: string): boolean => !!(life.pastimes[id]?.folded || life.pastimes[id]?.left);

/** Nothing more will open in it. */
export const isOver = (life: Life): boolean => {
  const last = life.deal.at(-1);
  return last !== undefined && isDone(life, last);
};

/** How often anything has been gone through. */
export const gone = ({ learnt }: Pick<Life, 'learnt'>): number => Object.values(learnt).reduce((sum, { n }) => sum + n, 0);
/** How much can be kept of this one, as it stands. */
export const placesIn = (life: Life): number => MEMORIES + Math.floor(gone(life) / GOES);
/** What the next moment takes. Nothing where there is no more to be learnt, nor early in a first life. */
export const learning = (life: Life): number | undefined =>
  gone(life) >= BY_HEART * GOES || (life.no === 1 && life.now < LIVED && life.deal.filter((p) => life.pastimes[p]).length < SEEN) ? undefined : GO + MORE * gone(life);
/** What no habit uses up, beside what is put by in places: all of it, where the player has said so, or else what the next moment takes for whoever is in the middle of the four that make room for one thing more, and knows what that is. */
export const reserved = (life: Life): number => (life.shut ? life.ennui : gone(life) % GOES > 0 && (life.no > 1 || isOver(life)) ? (learning(life) ?? 0) : 0);
/** Seconds of company for which no habit uses up any ennui after an absence that is as long as this can be a break: whoever has only just come back has not read yet what there is. */
const [BACK, BREAK] = [180, 600];
export function isJustBack({ past, story, here, now }: Pick<Life, 'past' | 'story' | 'here' | 'now'>): boolean {
  const last = past.at(-1);
  // Whoever leaves begins another story as well, and is not there a moment later.
  return !!last && last.to - last.from >= BREAK && here >= now && now - story.from < BACK;
}
/** The same with this one gone through once more. It is the last of them from then on: several can be gone through in one moment. */
export function goneThrough({ learnt, now }: Pick<Life, 'learnt' | 'now'>, p: string): Life['learnt'] {
  const { [p]: was, ...others } = learnt;
  return { ...others, [p]: { n: (was?.n ?? 0) + 1, at: now } };
}

/** What each habit has to say when it is left behind. The first that is true of it. */
function parting(h: Habit, life: Life): string {
  const most = life.habits.every((x) => x.done <= h.done);
  if (h.done === 0) return `${h.before !== undefined ? 'It had not got used to its new words yet.' : h.heard > 0 ? 'It was asked, and never once got it done.' : 'It was never once asked.'} It has packed already.`;
  if (most) return `It did it ${h.done === 1 ? 'once' : `${h.done} times`}, and would like to know who is going to do it now.`;
  if (life.habits.every((x) => x.id >= h.id)) return 'It was the first. It remembers when you did it all yourself.';
  if (h.nature) return 'You had stopped noticing it. It had noticed that.';
  if (!h.on) return 'It was only resting.';
  if (h.done * 4 < h.heard) return 'It mostly let things pass. It lets this pass, too.';
  return ['It asks whether it was something on its cards.', 'It has left everything where you can find it.', 'It will hear that signal for years.', 'It says that you know where it lives.'][h.id % 4]!;
}

/** Everything that could be kept of a life: every habit, every word on their cards, and what each pastime and rule offers. */
export function keepable(life: Life, pastimes: ReadonlyMap<string, Pastime>): Keepsake[] {
  const words = new Map<string, number>();
  const count = (kind: string, c: { p: string; key: string }) => words.set(`${kind}:${c.p}.${c.key}`, (words.get(`${kind}:${c.p}.${c.key}`) ?? 0) + 1);
  for (const h of life.habits) {
    count('signal', h.when);
    for (const c of h.ifs) count('sense', c);
    for (const c of h.dos) count('deed', c);
  }
  const sayWord = (kind: string, p: string, key: string) => {
    const spec = pastimes.get(p);
    if (kind === 'signal') return `when ${spec?.signals[key]?.say ?? '…'}`;
    if (kind === 'sense') return `if ${spec?.senses[key]?.say ?? '…'} …`;
    return (spec?.deeds[key]?.say ?? '…').replace(/( ?\{\w+\})+/g, ' …');
  };
  return [
    ...life.habits.map((h): Keepsake => ({ kind: 'habit', p: placeOf(h), key: String(h.id), say: titleOf(pastimes, h, life), parting: parting(h, life) })),
    ...life.deal.filter((id) => life.pastimes[id]).flatMap((id) =>
      (pastimes.get(id)?.memories?.offer(life.pastimes[id]!.s) ?? []).map((m): Keepsake => ({ ...m, p: id }))),
    ...[...words].filter(([key]) => key.split(/[:.]/)[1] === MIND || (pastimes.get(key.split(/[:.]/)[1]!)?.no ?? 0) > 0).sort((a, b) => b[1] - a[1]).map(([key, n]): Keepsake => {
      const [kind, p, name] = key.split(/[:.]/) as [string, string, string];
      return { kind: 'word', p, key, say: sayWord(kind, p, name), more: n === 1 ? 'On one of your cards.' : `On ${n} of your cards.` };
    }),
    ...life.twists.slice(1).map((id): Keepsake => ({ kind: 'law', p: id, key: id, say: (pastimes.get(id) as Twist).rule, more: 'It was so for the whole of this life.' })),
  ];
}

/** What goes along whatever is chosen. */
export const goesAlong = (life: Life, pastimes: ReadonlyMap<string, Pastime>): Keepsake[] =>
  life.deal.filter((id) => life.pastimes[id]).flatMap((id) => (pastimes.get(id)?.memories?.along?.(life.pastimes[id]!.s) ?? []).map((m): Keepsake => ({ ...m, p: id })));

const bySeed = (seed: number, salt: number) => (a: { no: number }, b: { no: number }) => mix(seed, a.no, salt) - mix(seed, b.no, salt);

const poolOf = (list: readonly Pastime[]) => list.slice(OPENING).filter((p) => !p.last);
/** Of those that the seed deals, the one that has been gone through most, or last of two that have been as often. */
export function mostGone(list: readonly Pastime[], { learnt }: Pick<Life, 'learnt'>): Pastime | undefined {
  const pool = poolOf(list);
  return Object.keys(learnt).reduce<Pastime | undefined>((most, id) => { const p = pool.find((x) => x.id === id); return p && learnt[id]!.n >= (most ? learnt[most.id]!.n : 0) ? p : most; }, undefined);
}
/**
 * Of those that the seed deals, the ones that come again in any case: the one that has been gone through most, in the place of one for what is `kept` of it, those of which something is kept, the first of
 * it first, and any of which something goes `along` by itself. Of what else something is kept there is a chance, for as long as there is `room`.
 */
export function comesAgain(list: readonly Pastime[], old: Pick<Life, 'learnt'>, kept: readonly Keepsake[], along: readonly Keepsake[]): { sure: Pastime[]; others: Pastime[]; room: boolean } {
  const pool = poolOf(list);
  const of = (all: readonly Keepsake[]) => [...new Set(all.map((k) => k.p))].flatMap((id) => pool.find((p) => p.id === id) ?? []);
  const most = mostGone(list, old);
  // Nobody has chosen what goes along, so it takes the place of nothing that was.
  const first = [...new Set([...(most ? [most] : []), ...of(kept)])].slice(0, CHOSEN);
  const sure = [...new Set([...first, ...of(along)])].slice(0, DEALT);
  return { sure, others: of(kept).filter((p) => !sure.includes(p)), room: sure.length < DEALT };
}

/**
 * The pastimes of the next life, those that every later life ends with after three that the seed deals. What was never played comes first, and never are they the same three as the last time, once
 * there are more than three. Of all that was `kept` the first counts first.
 */
export function dealAfter(list: readonly Pastime[], seed: number, old: Life, kept: readonly Keepsake[], along: readonly Keepsake[] = []): string[] {
  const pool = poolOf(list);
  const last = old.deal.filter((id) => pool.some((p) => p.id === id));
  const chosen = comesAgain(list, old, kept, along).sure;
  const isNew = (p: Pastime) => Number(!!old.pastimes[p.id] || (old.finished[p.id] ?? 0) > 0);
  const rest = pool.filter((p) => !chosen.includes(p)).sort((a, b) => isNew(a) - isNew(b) || bySeed(seed, 2)(a, b));
  const next = [...chosen, ...rest];
  const three = next.slice(0, DEALT);
  // Unless something waits for each of them.
  if (next.length > DEALT && chosen.length < DEALT && three.every((p) => last.slice(-DEALT).includes(p.id))) three[DEALT - 1] = next[DEALT]!;
  // Where a person, a law or a thing is waited for comes first, or it would be long before it is felt.
  const waits = (p: Pastime) => Number(![...kept, ...along].some((k) => k.p === p.id && k.kind !== 'habit' && k.kind !== 'word'));
  three.sort((a, b) => waits(a) - waits(b) || bySeed(seed, 3)(a, b));
  if (three.length > 1 && three.map((p) => p.id).join() === last.join()) three.splice(-2, 2, three.at(-1)!, three.at(-2)!);
  return [...list.slice(0, OPENING), ...three, ...list.slice(OPENING).filter((p) => p.last)].map((p) => p.id);
}

/** The rules of the next life: what belongs to every later one, those that were kept, and two others, first those never met. Whoever takes along so much `more` than anybody can has one more for each. */
export function twistsAfter(twists: readonly Twist[], seed: number, old: Life, kept: readonly Keepsake[], more = 0): string[] {
  if (twists.length === 0) return [];
  const [always, ...all] = twists as [Twist, ...Twist[]];
  const stays = all.filter((t) => kept.some((k) => k.p === t.id));
  const met = (t: Twist) => (old.twists.includes(t.id) ? 2 : `pastime:${t.id}` in old.known ? 1 : 0);
  const others = all.filter((t) => !stays.includes(t)).sort((a, b) => met(a) - met(b) || bySeed(seed, 4)(a, b));
  const next = [...stays];
  const apart = (a: Twist, b: Twist) => a.apart === b.id || b.apart === a.id;
  for (const t of others) if (next.length < stays.length + TWISTS + more && !next.some((x) => apart(x, t))) next.push(t);
  // Where there are no others, they have to get on with each other.
  for (const t of others) if (next.length < stays.length + TWISTS && !next.includes(t)) next.push(t);
  return [always, ...next].map((t) => t.id);
}
