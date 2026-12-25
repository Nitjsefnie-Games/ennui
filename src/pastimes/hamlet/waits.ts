import type { Ctx, Waiting } from '../../core/types.ts';
import { asked } from './bucket.ts';
import { unseen } from './named.ts';
import { goIn, standing } from './pleas.ts';
import { DAY, hamlet, HASTE, patient, putBy, SLOW, starves, type Hamlet } from './rules.ts';

/** What the odd days are called by whoever is asked to decide about them. `who` is the one it is about. */
const ODD: Readonly<Record<string, (who: string) => string>> = {
  bees: () => 'Bees wait to hear from you', flood: () => 'A river is asking the way', stone: () => 'They have dug up a stone', theatre: () => 'They are playing you', twins: () => 'Two are exactly alike',
  choir: () => 'They all sing at night', beloved: (who) => `${who} would like it to stop`, statue: () => 'They have built you', seed: (who) => `${who} asks about the seed`, why: (who) => `${who} wants to know why`,
};

/** Who waits for an answer here. One thing is asked at a time, in the order in which `questions` has the answers to it, and a word that is owed stands beside that. */
export function waits(s: Hamlet, ctx: Ctx): Waiting[] {
  const long = ctx.folded ? DAY * SLOW : DAY;
  const until = (day: number): Pick<Waiting, 'left' | 'within'> => ({ left: day - s.day === 1 ? 'one day' : `${day - s.day} days`, within: (day - s.day) * long });
  const name = (id: number) => s.people.find((p) => p.id === id)?.name ?? 'Somebody';
  const asks = (): Waiting | undefined => {
    if (s.choice !== '') return { key: `${s.choice} ${s.until}`, say: ODD[s.choice]!(name(s.about)), ...until(Math.max(s.until, s.day + 1)) };
    if (asked(s)) return { key: `word ${s.word.who}`, say: `${name(s.word.who)} would like your word`, ...until(Math.max(s.word.till, s.day + 1)) };
    if (patient(s) > 0 && starves(s, ctx.world('light', 700), Math.floor(ctx.world('cold', 0) / 60))) return { key: 'without', say: 'Somebody has to go without', ...until(s.without.till) };
    if (s.waits !== '') return { key: `see ${s.waits} ${s.holder}`, say: s.holder ? `${name(s.holder)} has something to show` : 'Something waits to be seen' };
    return hamlet.deeds.let!.can(s, {}, ctx) ? { key: 'let', say: `${s.soul} has asked for the Edge` } : undefined;
  };
  // Nobody is told of a word that they cannot keep yet, before it is nearly too late.
  const of = s.word.given && s.word.till > s.day ? s.dead.find((d) => d.id === s.word.who) : undefined;
  const owed = of && (ctx.ennui >= putBy(s) || s.word.till - s.day <= HASTE);
  // They would like to be looked at, and would wait for that for as long as it takes.
  const day = unseen(s);
  const there = standing(s).length;
  const doors = there > 0 ? [{ key: `pleas ${s.pleas!.n}`, say: `${there > 1 ? 'Two are' : 'Somebody is'} at the doors`, want: 'pleas', left: `${Math.ceil(goIn(s) / 60)} min`, within: goIn(s) }] : [];
  return [...[asks() ?? []].flat(), ...doors, ...(day ? [{ key: `day ${day.on}`, say: `${day.who}’s day waits for you` }] : []), ...(owed ? [{ key: `owed ${of.id}`, say: `${of.name} has your word`, want: 'word', ...until(s.word.till) }] : [])];
}
