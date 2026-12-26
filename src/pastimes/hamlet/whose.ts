import type { Cause } from '../../core/types.ts';
import { DAY, PLACE_SAY, type Hamlet, type Person } from './rules.ts';

/** What moves somebody whom neither a hand nor a habit has moved: the first of spring, what they have been told about the bread, what is written on the stone, the way back from the Edge, the bench, a day with a name, what they would like themselves, the button that they have, and what has use for them somewhere else. `before` is whoever stood there already when nobody had written any of that down. */
export type Went = 'spring' | 'bread' | 'written' | 'edge' | 'bench' | 'day' | 'self' | 'away' | 'button' | 'before';

const SAYS: Record<Went, (at: string) => string> = {
  spring: (at) => `On the first of spring the whole village goes round one place, singing. That is how they came to ${at}, and nobody had sent them.`,
  bread: (at) => `They went to ${at} by themselves when the snow had gone, since you had told them that too few of them dig.`,
  written: (at) => `Nobody had told them anything, so they went to ${at}, as it was written on the stone by the doors.`,
  edge: (at) => (at === '' ? 'They have come back from the Edge, and nobody has put them anywhere since.' : `They have come back from the Edge, and stand at ${at} as they did before that.`),
  bench: (at) => `They are old, and went to ${at} by themselves, to sit down on the bench.`,
  day: (at) => `It was a day on which everybody goes where they would like to be, and so they went to ${at}.`,
  self: (at) => `They went to ${at} by themselves, and have not asked you.`,
  button: (at) => `One stands at ${at} with that button, and so they went there. No habit had sent them.`,
  before: (at) => `Who has put them at ${at}, or what, is not known any more.`,
  away: () => 'They were wanted somewhere else. That was neither your hand nor a habit.',
};
/** What has brought somebody to where they stand. */
export function whose({ people, day, dawn }: Pick<Hamlet, 'people' | 'day' | 'dawn'>, what: string): Cause | undefined {
  const p: Person | undefined = people.find((x) => `p${x.id}` === what);
  if (!p) return undefined;
  const at = p.at === '' ? '' : PLACE_SAY[p.at];
  if (p.went) return { say: SAYS[p.went](at) };
  if (at === '') return undefined;
  const say = `put them at ${at}`;
  // No day is shorter than this, and it was before the end of the one on which they came.
  return { by: p.by, say, ...(p.since < day && { until: dawn - (day - p.since - 1) * DAY }) };
}
