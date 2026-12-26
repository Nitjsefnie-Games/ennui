import type { Meeting } from '../meet.ts';
import type { Understudy } from './rules.ts';

/** Whom somebody meets here who knows nobody. */

/** So many of the things that would do it tonight are worth a look. */
const FEW = 3;
/** Those next door, who see to a candle by cards that somebody else has written. */
export function met(s: Understudy): Meeting[] {
  const next = 'Next door somebody sits with the candle that was yours once, and with your cards, and it has never gone out.';
  const all = !s.tonight || s.none || s.slipped || s.hole ? [] : s.open.slice(0, FEW).map((a): Meeting => ({
    w: 2, who: [], say: `${next} One other word on one of those, and it would tonight, and nobody there would know why.`,
    does: { say: 'Slip that card in', deeds: [{ key: 'slip', args: { way: a.key, habit: String(a.id) } }] },
    came: (now, told) => { const { slipped } = now as Understudy; const tale = told.find((t) => t.kind === 'dark'); return slipped ? { well: slipped.end === 'dark', ...(tale ? { tale } : { say: 'It is dark next door. They are looking at the wick, and at the tallow, and at each other.' }) } : undefined; },
  }));
  return [...all, {
    w: 1, who: [], say: `${next} For once they would like to try that the other way round, on your wall.`,
    does: { say: 'Leave the door open for them', deeds: [{ key: 'invite' }] },
    then: 'They have been, and have wiped their feet. Something else has stood on one of your own cards for an evening, and it is for you to find out on which.',
  }, {
    w: 1, who: [], say: `${next} It is the last evening on which nobody has done anything about it, or the first.`,
    does: { say: 'Leave them alone tonight', deeds: [{ key: 'leave' }] },
  }, {
    w: 1, who: [], say: `${next} Or it had not, until just now.`, does: { say: 'See what came of it', deeds: [{ key: 'on' }] },
  }];
}
