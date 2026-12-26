import type { Ctx } from '../../core/types.ts';
import type { Meeting } from '../meet.ts';
import { carried, isLying, sayFor } from './post.ts';
import { afloat, NONE, ROOM, standing, wanting, ways, WHERE, type Kind, type Tide } from './rules.ts';
import { tales } from './tales.ts';
import { N, W } from './water.ts';

/** Whom somebody meets here who knows nobody. */

const NAME: Record<Kind, string> = { crab: 'The crab', heron: 'The heron', folk: 'Somebody', swan: 'The swan', eel: 'The eel', beaver: 'The beaver', otter: 'The otter' };
const at = (key: string, i: number) => ({ key, args: { at: `c${i}` } });

/** What has come ashore and waits for an answer. */
function ashore(s: Tide): Meeting[] {
  const say = tales[`odd-${s.choice}`]?.say[0];
  return !say ? [] : ways(s).map((x): Meeting => ({
    w: 3, who: [], say: say({ it: afloat(s) }), does: { say: x.say.charAt(0).toUpperCase() + x.say.slice(1), deeds: [{ key: x.key }] },
  }));
}
/** A letter that would get there. */
const letter = (s: Tide): Meeting[] => (!isLying(s) || carried(s).end !== 'there' ? [] : [{
  w: 2, who: [], say: `Somebody has left a letter by the spring, folded into a boat. ${sayFor(s)} As the river lies just now it would get there.`,
  does: { say: 'Let the letter go', deeds: [{ key: 'send' }] },
  came: (_, told) => { const tale = told.find((t) => /^p(ost|arcel)-/.test(t.kind)); return tale && { well: true, tale }; },
}]);
/** Somebody who cannot stay, or would come back, and a spadeful or two that would see to it. */
function misses(s: Tide, ctx: Ctx): Meeting[] {
  const dark = ctx.world('light', 700) < 150;
  const kind = wanting(s, dark);
  if (!kind) return [];
  const { at: i, say } = standing(s, kind, dark);
  if (i < 0) return [];
  const near = [i, i + W, i - W, i + 1, i - 1].filter((x) => x >= 0 && x < N);
  const here = !!s.folk[kind];
  return near.flatMap((x) => (['heap', 'dig'] as const).flatMap((key) => [1, 2].map((n): Meeting => ({
    w: 2, who: [], say: `${NAME[kind]} ${here ? 'lives here, and will not be able to stay' : 'has been here, and would come back'}. ${say}`,
    does: { say: `${key === 'dig' ? 'Dig' : 'Heap it up'} there${n > 1 ? ', twice' : ''}`, deeds: Array.from({ length: n }, () => at(key, x)) },
    then: 'The water has noticed, and is walking round it.',
    came(now) {
      const t = now as Tide;
      const is = standing(t, kind, dark);
      return t.folk[kind] && !here ? { well: true, say: `${NAME[kind]} is back, and stands there as if it had never been anywhere else.` } : is.say !== say && (is.at < 0 || /as it should be|what it came for/.test(is.say)) ? { well: true, say: `That was all. ${NAME[kind]} ${here ? 'has looked at it for a while, and stays' : 'will have heard of it by next low water'}.` } : undefined;
    },
  }))));
}
/** There is always the bar, where whatever the river brings lies down. */
function bar(s: Tide): Meeting[] {
  const i = WHERE['@bar']!.pick(s, NONE);
  if (i < 0) return [];
  const say = 'The river has come all the way from the hills, and just before the sea it does not get any further: it is putting down its own sand in its own way.';
  return s.bucket.length < ROOM ? [{ w: 1, who: [], say, does: { say: 'Dig it a way through', deeds: [at('dig', i)] }, then: 'It has found the gap, and is behaving as if it had been its own idea. The sand is in your bucket, and has to go somewhere.' }]
    : [{ w: 1, who: [], say: `${say} Your bucket is full.`, does: { say: 'Empty it, and dig a way through', deeds: [{ key: 'tip' }, at('dig', i)] }, then: 'It has found the gap, and is behaving as if it had been its own idea.' }];
}
export const met = (s: Tide, ctx: Ctx): Meeting[] => [...ashore(s), ...letter(s), ...misses(s, ctx), ...bar(s)];
