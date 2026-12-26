import type { Meeting } from '../meet.ts';
import { sayLaw } from './law.ts';
import type { Statute } from './rules.ts';
import { storyOf } from './sides.ts';
import { WANTS } from './wants.ts';

/** Whom somebody meets here who knows nobody. */

/** Two who want something of each other, and nobody is on either side. */
function two(s: Statute): Meeting[] {
  const q = s.sides.open;
  if (!q || q.mine !== '') return [];
  return (['a', 'b'] as const).map((x): Meeting => {
    const [me, them] = [q[x].who, q[x === 'a' ? 'b' : 'a'].who];
    return {
      w: 2, who: [q.a.who, q.b.who], say: `${q.a.who} ${storyOf(q, 'a').wants}, and ${q.b.who} ${storyOf(q, 'b').wants}. They live next door to each other, and only one of them can have it.`,
      does: { say: `Be on ${me}’s side`, deeds: [{ key: 'side', args: { who: x } }] },
      then: `${me} has nodded at you, once, and ${them} has seen it. From now on what ${me} is waiting for is a matter of what your words leave open.`,
    };
  });
}
/** Somebody who wants something that is not theirs, and the line that is between them and it. */
function next(s: Statute): Meeting[] {
  const p = s.last.cast.find((x) => WANTS[x.want] && !x.for);
  const [law] = s.laws;
  if (!p || !law) return [];
  return [{
    w: 1, who: [p.name], say: `${p.name} ${WANTS[p.want]!.say}. On the board it says: “${sayLaw(law)}.” They will keep to that, to the letter, and ${p.name} has begun to look at the letters.`,
    does: { say: 'Let it be morning, and see', deeds: [{ key: 'morning' }] },
    came: (now) => ((now as Statute).day > s.day ? { well: true, say: `It is another day, and what everybody has made of the board stands below it. Press ${p.name}, and somebody reads the law to them, word by word, up to the one that they got past.` } : undefined),
  }];
}
export const met = (s: Statute): Meeting[] => [...two(s), ...next(s)];
