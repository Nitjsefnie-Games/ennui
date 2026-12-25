import type { Ctx } from '../../core/types.ts';
import { asked } from './bucket.ts';
import { lieDown, offers } from './fallow.ts';
import { asksFor, givers, KIN, minds, waning } from './lend.ts';
import { age, answers, CRAFT_SAY, crafts, faster, hamlet, HUNGERED, LAPSES, SORRY, span, starves, NUMBER, YEAR, type Hamlet, type Person } from './rules.ts';
import { remedies, type Remedy } from './short.ts';

/** Something to say to what is asked, and what anybody there could guess would come of it. Without a deed it is the page that goes on asking. */
export type Answer = Remedy;

/** No word runs out while nobody is there to keep it. */
export const WAITS = ', not counting those when you are away.';
/** What is to be guessed about whoever is told to go without. */
const FASTING = `After ${NUMBER[HUNGERED]} days of it nobody is ever quite full again.`;
/** What comes of a word that is not kept. */
export const BROKEN = `If you break it, nobody asks again for ${NUMBER[SORRY / YEAR]} years.`;

const plain = (key: string, say: string, guess: string, cost?: string): Answer => ({ key, args: {}, say, guess, ...(cost && { cost }) });
/** What a word takes, until when, and what is lost with it. */
const owes = (p: Person): string => `About ${span(p)} ennui, within ${YEAR} days of their death. Broken, nobody asks for ${NUMBER[SORRY / YEAR]} years.`;
/** None of these asks for more than the state. */
const can = (s: Hamlet, key: string) => hamlet.deeds[key]!.can(s, {}, {} as Ctx);
/** What can be left for what is on the post, what could come of it, and what did, once that is known. */
const GIFTS = {
  grain: ['leave ten sacks', 'Whoever is out there eats. Somebody might rather eat here.', 'Somebody came for that, and stayed. There would be one more of them.'],
  wood: ['leave ten armfuls', 'It must be cold out there. They seem to have a garden.', 'There was good black earth for that. The Field would be the better for it.'],
  goat: ['leave the goat', 'For one night. It is felt that they would give it back.', 'It came back fed, and with some grain in its coat.'],
} as const;

/** What somebody is to somebody else, for whoever does not know the family. */
const tie = (p: Person, q: Person): string => (q.love === p.id ? `Goes home with ${p.name}` : q.parents.includes(p.id) ? `A child of ${p.name}’s` : p.parents.includes(q.id) ? `${p.name} is their child` : q.parents.some((x) => p.parents.includes(x)) ? `Grew up with ${p.name}` : `Is nothing to ${p.name}`);
/** Whoever has the player's word can be told that it is nothing, and what that comes to stands under it. */
export const unsay = (s: Hamlet, p: Person): Answer[] => (p.id === s.word.who && s.word.given ? [{ key: 'release', args: { of: `p${p.id}` }, say: 'take your word back', guess: `It costs nothing, and cannot be said again. Nobody asks for your word for ${YEAR} days after that.`, cost: `It cannot be said again. Nobody asks for your word for ${YEAR} days.` }] : []);
/** What can be done for somebody who has not long left: whose days they could have, with what that comes to, and your word, or taking it back beside the days. */
export function lastDays(s: Hamlet, p: Person): Answer[] {
  if (!waning(s, p)) return [];
  const who = `p${p.id}`;
  const knows = (q: Person) => { const all = crafts(q.knows); return all.length === 0 ? 'knows nothing' : `knows ${CRAFT_SAY[all[0]!]}${all.length > 1 ? ', and more' : ''}`; };
  const days = givers(s, p).map((q): Answer => { const foe = minds(s, q, p); return { key: 'lend', args: { who, of: `p${q.id}` }, say: `twelve of ${q.name}’s days`, guess: `${asksFor(p, q)} ennui. ${tie(p, q)}, is ${age(s, q)} days old, and ${knows(q)}.${foe ? ` ${foe.name} would not forgive ${p.name} that.` : ''}`, cost: `${asksFor(p, q)} ennui.${asksFor(p, q) === KIN ? ` ${tie(p, q)}.` : ''}${q.knows === 0 ? '' : ` ${knows(q).replace('k', 'K')}.`}${foe ? ` ${foe.name} would not forgive that.` : ''}` }; });
  return [
    ...days, ...(days.length > 0 ? unsay(s, p) : []),
    ...(hamlet.deeds.offer!.can(s, { who }, { habit: 0, subject: '' } as Ctx) ? [{ key: 'offer', args: { who }, say: 'offer them your word', guess: `Nobody has asked for it. It takes about ${span(p)} ennui, also in winter, within ${YEAR} days of their death${WAITS} ${BROKEN}`, cost: owes(p) }] : []),
  ];
}

/** What they wait to be told by whoever is there. `at` is the place that somebody has asked about, which may have a question of its own, and `busy` whoever is putting somebody somewhere and needs the places for it. What they have asked is answered where it can be read, and that is not said over somebody in hand, nor over a place. */
export function questions(s: Hamlet, at: string | undefined, light: number, bleak: number, busy = false): Answer[] {
  if (at === 'edge' && s.thing) return (['grain', 'wood', 'goat'] as const).filter((x) => can(s, `leave-${x}`))
    .map((x) => plain(`leave-${x}`, GIFTS[x][0], s.gave === x ? 'It is what was left the last time, and nobody wants the same twice.' : GIFTS[x][s.told[`leave-${x}`]?.[0] ? 2 : 1], s.gave === x ? 'It was left the last time.' : x === 'goat' ? 'For one night.' : undefined));
  const short = at === undefined ? [] : remedies(s, at, light, bleak);
  const chosen = (): Answer => { const told = faster(s); return { key: '', args: {}, say: told ? `${told.name} goes without` : 'somebody you choose', guess: told?.trait === 'goat' ? 'It has that in writing.' : FASTING, ...(told?.trait !== 'goat' && { cost: FASTING }), ...(told && { on: true as const }) }; };
  if (short.length > 0) return !short.some((x) => x.args.who === '@oldest') ? short : [...short, chosen()];
  if (at === 'field' && offers(s)) return [lieDown(s, light)];
  // Four answers are as many as there is room for.
  const heard = at === undefined && !busy;
  if (s.choice === LAPSES) return !heard ? [] : answers(s).map(({ key, say, guess, cost }) => plain(key, say, guess, cost));
  const who = asked(s) ? s.people.find((p) => p.id === s.word.who) : undefined;
  // One thing at a time: its answers stand under what is asked, and nothing else does.
  const asks = s.choice !== '' ? (heard ? answers(s) : []).map(({ key, say, guess, cost }) => plain(key, say, guess, cost)) : [
    ...(who && heard ? [plain('promise', 'give them your word', `It takes about ${span(who)} ennui, also in winter, within ${YEAR} days of their death${WAITS} ${BROKEN}`, owes(who))] : []),
  ];
  // Who goes without is asked where everybody sees it, before whatever waits for as long as anybody likes.
  if (asks.length === 0 && heard && starves(s, light, bleak)) return [...remedies(s, 'field', light, bleak).filter((x) => x.key === 'without'), chosen()];
  if (asks.length > 0) return asks;
  // Whoever has come back does not stay for long, and what there is to see does. Both answers to them are about the same one.
  if (can(s, 'see') && !can(s, 'nod')) return [plain('see', 'see what it is', 'They will not say beforehand. They would like you to look.')];
  return [
    ...(can(s, 'let') ? [plain('let', 'let them walk past the post', 'There is nothing out there that anybody knows of. They know that as well.')] : []),
    ...(can(s, 'nod') ? [plain('nod', 'nod to the one who came back', 'Whoever has been seen by you holds out for some days longer, it is said.')] : []),
  ];
}
