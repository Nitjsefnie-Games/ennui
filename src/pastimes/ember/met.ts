import type { Tale } from '../../core/types.ts';
import type { Meeting } from '../meet.ts';
import { playing, waits } from './hall.ts';
import type { Ember } from './rules.ts';
import { BELIEFS, isAsked } from './whys.ts';

/** Whom somebody meets here who knows nobody. */

/** What there is of it where a spoonful fits in, or a cut leaves something to burn. */
const [ROOM, LONG] = [520, 300];

/** Those on the wall, who have asked something, or have sat down. */
function wall(s: Ember): Meeting[] {
  if (!s.lit) return [];
  const asks = isAsked(s) && s.whys.asks !== '' ? BELIEFS[s.whys.asks] : undefined;
  return [
    ...(asks ? asks.ways.slice(0, 1).map((x): Meeting => ({
      w: 2, who: [], say: `Somebody small on the wall has put up a hand, as one does at school. ${asks.lead} Whatever they are told they will believe.`,
      does: { say: x.say, deeds: [{ key: 'explain', args: { how: x.value } }] },
      came: (_: unknown, told: readonly Tale[]) => { const tale = told.find((t) => t.kind === `told-${x.value}`); return tale && { well: true, tale }; },
    })) : []),
    ...(waits(s) && !playing(s) ? [{
      w: 2, who: [], say: 'They have put out chairs on the wall down there, and are sitting on them, and looking at your hands. Nobody has told them that nothing will come of it.',
      does: { say: 'Hold up your hands', deeds: [{ key: 'raise', args: { whom: 'them' } }] },
    }] : []),
  ];
}
/** The candle itself, which always lacks something, or will. */
function candle(s: Ember): Meeting[] {
  const one = (say: string, key: string, does: string, then: string): Meeting => ({ w: 1, who: [], say, does: { say: does, deeds: [{ key }] }, then, came: (now) => { const { lit, steady } = now as Ember; return lit ? (steady > 0 ? { well: true } : undefined) : { well: false }; } });
  if (!s.lit) return [one('It is dark, and everybody on the other pages is sitting there and waiting for it not to be.', 'light', 'Strike a match', 'There. Somebody a long way down has said “Oh”.')];
  return [
    ...(s.coming > 0 && s.shield === 0 ? [one('It is leaning over: there is a draught on its way, and everybody on the other pages sees by it.', 'shield', 'Cup a hand round it', 'It has straightened up behind your hand. The draught has been, and has found nobody at home.')] : []),
    ...(s.wax <= ROOM ? [one('Everybody on the other pages sees by it, and the dish is half empty. It would go on for a while, and then it would not.', 'feed', 'Feed it tallow', 'It has not said thank you. It burns, and they can see what they are doing, on all the other pages.')] : []),
    ...(s.wick >= LONG && (!s.two?.lit || s.two.wick >= LONG) ? [one('The wick is getting long, and it will smoke, and everybody on the other pages will wonder who has turned the evening down.', 'trim', 'Trim the wick', 'A snap, and it burns evenly. Down there something black has fallen behind the houses.')] : []),
  ];
}
export const met = (s: Ember): Meeting[] => [...wall(s), ...candle(s)];
