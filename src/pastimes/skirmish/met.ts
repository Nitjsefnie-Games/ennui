import type { Meeting } from '../meet.ts';
import { foes } from './supper.ts';
import { against, type Skirmish } from './rules.ts';
import { BANNER_SAY } from './words.ts';

/** Whom somebody meets here who knows nobody. */

/** Those who are at the edge of the light, or would be there at once if somebody showed them one. */
export function met(s: Skirmish): Meeting[] {
  if (s.phase === 'fight') return [];
  const [there, line] = [s.phase === 'edge', s.people.filter((p, i) => s.line[i]?.on && p.trait !== 'goat').map((p) => p.name)];
  const in_ = foes(s).filter((c) => c.past && !c.past.far && !against(s, c.past));
  const who = line.slice(0, 2);
  const stands = who.length === 0 ? 'Nobody stands before it.' : `${who.length < line.length ? `${who.join(', ')} and ${line.length - who.length} more` : who.join(' and ')} ${line.length === 1 ? 'stands' : 'stand'} before it, each with one thing to do and no idea whether it is enough.`;
  const say = there ? `Somebody is standing at the edge of the light, with ${BANNER_SAY[s.banner]} on a banner, and has come for the candle.` : `Out there in the dark somebody would like your candle to go out${in_.length > 0 ? `, and as things stand those with ${BANNER_SAY[in_[0]!.banner]} would manage it` : ''}.`;
  return [{
    w: there ? 3 : 2, who, say: `${say} ${stands}`,
    does: there ? { say: 'Let them come', deeds: [{ key: 'come' }] } : { say: 'Show them a light', deeds: [{ key: 'call' }] },
    came(now) {
      const t = now as Skirmish;
      if (t.raids <= s.raids || t.phase !== 'quiet') return undefined;
      return { well: true, say: t.recent[0] ? 'They have gone home, and have said good night. The candle is burning. They will have thought of something by the next time, and so could you.' : 'They have got as far as the candle. Nothing is lost by that: it can all be gone through again, up to the one word that was wrong, and that word can be another one.' };
    },
  }];
}
