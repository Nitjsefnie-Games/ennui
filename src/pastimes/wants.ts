// Their parts need the rules that they belong to, which begin here.
import './index.ts';
import { awake, left } from './bazaar/nap.ts';
import type { Bazaar } from './bazaar/rules.ts';
import { costs as nextRound } from './bazaar/sale.ts';
import { drying } from './bazaar/signs.ts';
import { TALE, themes } from './bazaar/story.ts';
import { chalked, chiselled, DEAREST } from './cipher/chisel.ts';
import { HOLDS, scratches } from './cipher/latch.ts';
import type { Cipher } from './cipher/rules.ts';
import { burning, keeps } from './ember/box.ts';
import { ending, PARTS as CANDLE, rest as candle } from './ember/end.ts';
import { driesIn, isWet, OPENS, sealed, willCome } from './ember/post.ts';
import type { Ember } from './ember/rules.ts';
import { AFTERNOON, unsat } from './hamlet/bench.ts';
import { matters, PARTS as BUCKET, rest as bucket } from './hamlet/bucket.ts';
import { candidates, countedIn, isCounting, nameless, naming, willAsk } from './hamlet/named.ts';
import { asksFor, givers, waning } from './hamlet/lend.ts';
import { crafts, keeping, price as telling, promised, tellable, type Hamlet } from './hamlet/rules.ts';
import { listeners, telling as lifeStory } from './skirmish/bore.ts';
import type { Skirmish } from './skirmish/rules.ts';
import { laid, thought, whole as supper } from './skirmish/supper.ts';
import { coins, wordPrice } from './statute/coined.ts';
import { stakeOf, useful } from './statute/dare.ts';
import { heads, price as upending, tempts } from './statute/head.ts';
import { HOURS, ready, rest as day } from './statute/keeping.ts';
import type { Statute } from './statute/rules.ts';
import { brink, settling } from './statute/sides.ts';
import { shy, STILL } from './tide/friend.ts';
import { wants as tired, whole as sea } from './tide/off.ts';
import type { Tide } from './tide/rules.ts';
import type { Understudy } from './understudy/rules.ts';
import { GLUE, PAGES_OF, priceOf, YOU } from './understudy/sitters.ts';

/** Something that ennui can be used up for in a pastime, beside habits, as it stands at this moment. */
export interface Want {
  /** Tells it from everything else there. Whatever opens on the page what can be done about it is marked with it (`data-want`). */
  key: string;
  /** Whom or what on the page it is about, by its name in `DeedSpec.touches`, where nothing can be done about it yet but to look: the way there leads to that. */
  at?: string;
  /** What it takes, and the most where that depends on what is chosen. */
  n: number;
  most?: number;
  /** What it is, for whoever has begun with it or has said that they will, and of what comes again for whoever has seen it before. Without it nobody is told more than that there is something. */
  say?: string;
  /** Of what somebody has begun with: when it will be paid for, or until when, in a sentence. */
  due?: string;
  /** The deeds by which it can have been promised, where a habit can do that: whoever hears of that can go from there and keep it, or take it back. */
  by?: readonly string[];
  /** It comes again and again, and does not have to be saved for. */
  small?: true;
}
/** What there is, and whether something large is still to come of which nobody there has spoken yet. */
export interface Wants {
  all: Want[];
  soon: boolean;
}
/** What anything large takes that is still to come, wherever it is. */
export const LARGE = [40, 120] as const;

/** One that is only named once somebody knows what it is. */
const one = (key: string, n: number, say: string, known: boolean): Want => ({ key, n, ...(known && { say }) });

/** How long something takes yet, for whoever would do it at once. */
export const minutes = (seconds: number): string => { const n = Math.max(1, Math.ceil(seconds / 60)); return `${n} minute${n === 1 ? '' : 's'}`; };
const days = (n: number): string => (n > 1 ? `${n} days` : 'a day');
/** When somebody who has the player's word is to be told about: once they are dead, and then until a certain day. */
function wordDue(s: Hamlet): string {
  const p = s.people.find((x) => x.id === s.word.who);
  if (!p) return `${days(s.word.till - s.day)} ${s.word.till - s.day > 1 ? 'are' : 'is'} left for it`;
  return p.till > s.day ? `${p.name} is alive, and may be for ${days(p.till - s.day)} yet.` : `${p.name} is alive still.`;
}
const WANTS: { readonly [id: string]: (s: never) => Wants } = {
  ember: (s: Ember) => ({ soon: s.end.open === 0 || (s.kind !== '' && willCome(s)), all: [
    ...(ending(s) && s.end.told < CANDLE ? [one('end', candle(s), 'the end of the candle', s.end.put)] : []),
    ...(sealed(s) ? [{ ...one('letter', OPENS, 'to open the letter under the door', true), ...(isWet(s) && { due: `The ink is wet for ${minutes(driesIn(s))} yet.` }) }] : []),
    ...(keeps(s).length > 0 ? [one('box', burning(s.box), 'to part with something that you have kept in a box, and to see what that changes here', true)] : []),
  ] }),
  hamlet(s: Hamlet) {
    const [word, m, costs] = [promised(s), s.bucket, tellable(s).map((d) => telling(s, d))];
    // Of all who have not long left whoever knows most, by whom it could cost least.
    const [old] = s.people.filter((p) => waning(s, p) && givers(s, p).length > 0).sort((a, b) => crafts(b.knows).length - crafts(a.knows).length);
    const days = old ? givers(s, old).map((q) => asksFor(old, q)) : [];
    const days_ = nameless(s) ? candidates(s).map(naming) : [];
    return { soon: m.open === 0 || willAsk(s), all: [
      ...(unsat(s) ? [one('bench', AFTERNOON, 'to sit on a bench for an afternoon', true)] : []),
      ...(days_.length > 0 ? [{ ...one('day', Math.min(...days_), 'to give a day of the year to somebody who is dead', true), most: Math.max(...days_), ...(isCounting(s) && { due: `They are counting the days once more, for ${minutes(countedIn(s))} yet.` }) }] : []),
      ...(matters(s) && m.told < BUCKET ? [one('bucket', bucket(s), 'the matter of the bucket', m.put)] : []),
      ...(word ? [{ ...one('word', keeping(s), `your word to ${word.name}`, true), by: ['promise', 'offer'], ...(!s.dead.some((d) => d.id === s.word.who) && { at: `p${s.word.who}` }), due: wordDue(s) }] : []),
      ...(old ? [{ key: 'days', n: Math.min(...days), most: Math.max(...days), at: `p${old.id}`, say: `twelve more days for ${old.name}, who has not long left. They would be somebody else’s`, small: true as const }] : []),
      ...(s.asks.ever && costs.length > 0 ? [{ key: 'dead', n: Math.min(...costs), most: Math.max(...costs), say: 'somebody can be told about one of the dead', small: true as const }] : []),
    ] };
  },
  bazaar(s: Bazaar) {
    const nap = awake(s);
    return { soon: s.nap === null, all: [
      ...(nap ? [one('nap', left(nap), `${nap.name}, who cannot sleep`, nap.put)] : []),
      ...(s.sale ? [{ ...one('stool', nextRound(s.sale), 'a stool beside the table, and more each time that you stay', s.sales.held > 0 || s.sale.round > 0), small: true as const }] : []),
      ...(s.past.listens !== undefined && themes(s).length > 0 ? [{ key: 'story', n: TALE, say: 'a story about something on your table, told until everybody takes it for something else', small: true as const }] : []),
      ...(s.signs.wet ? [{ key: 'paint', n: drying(s.signs), say: 'wet paint over the table, which somebody has to watch until it is dry', small: true as const }] : []),
    ] };
  },
  tide: (s: Tide) => ({ soon: s.off.open === 0, all: [
    ...(tired(s) && !s.off.begun ? [one('sea', sea(s), 'a day off for the sea', s.off.put)] : []),
    ...(shy(s).length > 0 && !s.friend ? [one('friend', STILL, 'to sit still beside somebody on the shore until they stay whatever happens', true)] : []),
  ] }),
  skirmish: (s: Skirmish) => ({ soon: s.supper.open === 0, all: [
    ...(thought(s) && !laid(s) ? [one('table', supper(s), 'a table for all of them', s.supper.put)] : []),
    ...(listeners(s).length > 0 ? [{ key: 'bore', n: lifeStory(s), say: 'to tell one of theirs about your life until they do not get up any more', small: true as const }] : []),
  ] }),
  statute(s: Statute) {
    const costs = tempts(s) ? heads(s).map((l) => upending(s, l)) : [];
    return { soon: s.keep.open === 0, all: [
      ...(ready(s) && s.keep.told < HOURS ? [one('day', day(s), 'a day by your own laws', s.keep.put || s.keep.told > 0)] : []),
      ...(s.sides.open && (s.sides.open.put || brink(s)) ? [one('sides', settling(s), `to sit between ${s.sides.open.a.who} and ${s.sides.open.b.who}${brink(s) ? '' : ', once both are nearly there'}`, true)] : []),
      ...(s.dares.open && !s.dares.open.on && useful(s) ? [{ key: 'stake', n: stakeOf(s), say: `to have something on it that ${s.dares.open.who} does not get past you`, small: true as const }] : []),
      ...(coins(s).length > 0 ? [one('word', wordPrice(s), 'a word for the board that only somebody there has', true)] : []),
      ...(costs.length > 0 ? [{ ...one('head', Math.min(...costs), 'a line can be stood on its head', s.head.at > 0), most: Math.max(...costs), small: true as const }] : []),
    ] };
  },
  cipher: (s: Cipher) => ({ soon: s.cut.open === 0 || (!!s.own && s.latch.open < 0 && !s.latch.out), all: [
    ...(chiselled(s) ? [one('line', chalked(s) || DEAREST, 'a line of your own on the wall', s.cut.put)] : []),
    ...(scratches(s) ? [{ ...one('cat', HOLDS, 'to hold the door for the cat', true), ...(!s.latch.hinged && { due: 'It has no hinges yet.' }) }] : []),
  ] }),
  understudy({ folk: { sat, found } }: Understudy) {
    const last = sat?.who === YOU;
    return { soon: !last && !found.some((f) => f.who === YOU), all: [
      ...(last && sat.open === 0 && sat.pages.length === PAGES_OF ? [one('glue', GLUE, 'the last pages', false)] : []),
      ...(sat && sat.open > 0 && sat.open < PAGES_OF ? [{ key: 'page', n: priceOf(sat), say: 'a page that does not go by your cards', small: true as const }] : []),
    ] };
  },
};
/** What there is to want in a pastime that is open. */
export const wantsOf = (id: string, s: unknown): Wants => WANTS[id]?.(s as never) ?? { all: [], soon: false };
