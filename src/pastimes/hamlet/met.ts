import type { Ctx, Tale } from '../../core/types.ts';
import type { Meeting } from '../meet.ts';
import { between, lonely, pair, SHY, sitting, ways } from './between.ts';
import { lettered, pace } from './craft.ts';
import { BIT, CRAFT_SAY, DAY, elsewhere, FINDINGS, learning, mayStand, PLACE_SAY, rooted, TEACH, TRAIT_SAY, type Craft, type Hamlet, type Person, type Place } from './rules.ts';

/** Whom somebody meets here who knows nobody. */

/** Nobody waits for more days than that to see what comes of it, and whoever has no more than so many is old. */
const [LONGEST, OLD] = [6, 14];
/** So many ways to hand something on are worth a look. */
const FEW = 6;
/** For how many days this one has to stand beside the other there until they know it: one learns things one after the other. */
function daysOf(s: Hamlet, teacher: Person, p: Person, at: Place, craft: Craft): number {
  let [n, knows] = [0, p.knows];
  const letters = lettered(s);
  while (!(knows & BIT[craft]) && n <= LONGEST) {
    const pupil: Person = { ...p, at, knows, lesson: 1, stone: '', meant: false };
    const lesson = learning({ ...s, people: s.people.map((x) => (x === p ? pupil : x === teacher ? { ...x, at } : x)) }, pupil);
    if (!lesson) return Infinity;
    const { taught, bit } = FINDINGS.find((f) => f.craft === lesson.what)!;
    n += Math.ceil(TEACH / pace(s, pupil, taught, letters));
    knows |= bit;
  }
  return n;
}
/** What whoever knows it begins with. */
const FIRST: Record<Craft, string> = {
  candles: 'First one burns one’s fingers', watching: 'One must not sit down, that is all of it', calendar: 'One counts, and if one has lost count one says that it was on purpose',
  graves: 'One walks slowly, and greets everybody', feasts: 'One begins with twice as much as there is', lullaby: 'It has nine verses, and nobody has ever needed the last one', letters: 'That one is an O. It is what one says when one sees the others',
  faith: 'The one up there wants us to stand somewhere, and nobody has found out why', road: 'One goes on until one cannot see one’s feet, and then one back',
};
const put = (p: Person, to: string) => ({ key: 'put', args: { who: `p${p.id}`, to } });

/** Somebody who is the only one to know something, those who are old first, with whoever could learn it soonest: rather a child, or somebody who has nothing to do. */
function heirs(s: Hamlet): Meeting[] {
  const all: { of: Person; p: Person; at: Place; craft: Craft; n: number; cost: number }[] = [];
  for (const { craft, bit } of FINDINGS) {
    const [of, other] = s.people.filter((p) => p.knows & bit);
    if (!of || other || of.at === 'edge' || elsewhere(s, of) || of.name === s.soul) continue;
    for (const at of s.open) {
      const moves = of.at !== at;
      if (at === 'edge' || at === 'hill' || (moves && (rooted(of) || !mayStand(s, of, at)))) continue;
      for (const p of s.people) {
        if (p === of || p.trait === 'goat' || p.name === s.soul || p.hate === of.id || of.hate === p.id || rooted(p) || p.ill > s.day || !mayStand(s, p, at) || p.till - s.day <= LONGEST + 2) continue;
        const n = daysOf(s, of, p, at, craft);
        if (n <= LONGEST) all.push({ of, p, at, craft, n, cost: (of.till - s.day > OLD ? 100 : 0) + n * 4 + Number(moves) * 2 + Number(p.at !== '') + Number(p.at === 'field') });
      }
    }
  }
  return all.sort((a, b) => a.cost - b.cost).slice(0, FEW).map(({ of, p, at, craft, n }): Meeting => {
    const what = CRAFT_SAY[craft];
    const [seconds, isOld] = [n * DAY, of.till - s.day <= OLD];
    return {
      w: isOld ? 3 : 2, who: [of.name, p.name],
      say: `${of.name} is the last who knows ${what}${isOld ? ', and has not long left' : '. One cough, and nobody does'}. Whoever stood beside them for long enough would know it too.`,
      does: { say: `Put ${p.name} beside ${of.name}`, deeds: [...(of.at === at ? [] : [put(of, at)]), put(p, at)] },
      then: `“${FIRST[craft]},” says ${of.name}. ${p.name} is nodding already. They will need ${n === 1 ? 'a day' : `${['', '', 'two', 'three', 'four', 'five', 'six'][n]} days`}, which is ${seconds <= 40 ? 'less than a minute' : seconds <= 70 ? 'about a minute' : 'two minutes'} where you are.`,
      came(now, told) {
        const { people } = now as Hamlet;
        const tale = told.find((t) => (t.kind === 'learnt' || t.kind === 'said-teach') && t.d.who === p.name && t.d.what === what);
        const [a, b] = [people.find((x) => x.id === of.id), people.find((x) => x.id === p.id)];
        if (tale || (b && b.knows & BIT[craft])) return { well: true, ...(tale && { tale }), say: a ? `So there are two of them now, and ${of.name} can go whenever they like. They have stayed for supper.` : `${of.name} has died since, and it is still there.` };
        const gone = !a ? of : !b ? p : undefined;
        const away = gone ? undefined : [a!, b!].find((x) => x.at !== at && x.at !== '' && mayStand(now as Hamlet, x, at));
        if (away) return { well: false, by: away.by, say: `${away.name} is at ${PLACE_SAY[away.at as Place]} now, and ${p.name} had not got to the end of it.`, does: { say: `Fetch ${away.name} back`, deeds: [put(away, at)] } };
        return gone && { well: false, say: `${gone.name} has died, and ${p.name} had ${p === gone ? 'nearly learnt it' : 'nearly got to the end of it'}. Nobody knows ${what} any more.` };
      },
    };
  });
}

/** Two who would take to each other and have not said so. */
function couple(s: Hamlet, ctx: Ctx): Meeting[] {
  const light = ctx.world('light', 700);
  const two = lonely(s, light) ?? pair(s);
  if (!two) return [];
  const [a, b] = two;
  const names = (t: Tale) => [t.d.a, t.d.b].includes(a.name) && [t.d.a, t.d.b].includes(b.name);
  return ways(s, a, b, light, ctx.ennui).filter(({ key }) => key === 'put' || (key === 'candle' && 2 * sitting(s) <= ctx.ennui)).sort((x, y) => Number(x.key === 'candle') - Number(y.key === 'candle')).map(({ key, args, say }): Meeting => ({
    w: 2, who: [a.name, b.name], say: key === 'candle' ? `${SHY[a.trait](a.name, b.name)} It would take a third one, for one evening, who holds the light and says nothing.` : between(s, a, b),
    does: { say: key === 'candle' ? `Hold the light for them (${sitting(s)} ennui)` : say.charAt(0).toUpperCase() + say.slice(1), deeds: [{ key, args }] },
    came: (_, told) => { const tale = told.find((t) => (t.kind === 'beside-love' || t.kind === 'candle') && names(t)); return tale && { well: true, tale }; },
  }));
}

/** Somebody who would rather be somewhere else, and there is always one. */
function elsewhereThan(s: Hamlet): Meeting[] {
  const all = s.people.filter((p) => p.trait !== 'goat' && p.name !== s.soul && p.wish !== p.at && p.wish !== 'edge' && !rooted(p) && mayStand(s, p, p.wish));
  const best = all.sort((a, b) => Number(b.at === '') - Number(a.at === '') || b.asked - a.asked || b.till - a.till)[0];
  return !best ? [] : [{
    w: 1, who: [best.name],
    say: `${best.name} ${TRAIT_SAY[best.trait]}, and ${best.at === '' ? 'has been waiting by the doors to be told where to go' : `is at ${PLACE_SAY[best.at]}`}. It would be ${PLACE_SAY[best.wish]}, if anybody asked. Nobody has.`,
    does: { say: `Put ${best.name} at ${PLACE_SAY[best.wish]}`, deeds: [put(best, best.wish)] },
    then: `${best.name} has gone to ${PLACE_SAY[best.wish]} at once, rather fast, in case you think better of it.`,
  }];
}
export const met = (s: Hamlet, ctx: Ctx): Meeting[] => [...heirs(s), ...couple(s, ctx), ...elsewhereThan(s)];
