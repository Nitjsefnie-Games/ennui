import type { Ctx, TaleData, TaleSpec } from '../../core/types.ts';
import { GOODS, QUALITY_SAY, type Kind, type Quality } from './goods.ts';
import { awake } from './nap.ts';
import type { Bazaar } from './rules.ts';
import { isLike } from './signs.ts';
import { tell } from './tongue.ts';

/**
 * Something that somebody has left here for somebody else. It is nobody's to swap. It wants to have something of a kind beside it on the table, or nothing of a kind, for a minute in all,
 * while everything else goes on: then it is fetched. What lies under the table it does not see.
 */
export interface Parcel {
  key: string;
  from: string;
  /** The second thing that it is particular about, for whoever has kept all of them once: that of another one. */
  also: string;
  /** Beats for which it has lacked nothing, and whether it does at this moment. */
  well: number;
  calm: boolean;
}
export interface Parcels {
  now: Parcel | null;
  /** How often each of them has been fetched. */
  kept: Record<string, number>;
  /** Seconds of somebody looking until the next one, unless they have been elsewhere meanwhile. */
  rest: number;
}
export const noParcels = (): Parcels => ({ now: null, kept: {}, rest: 0 });
const times = ({ kept }: Parcels, key: string): number => kept[key] ?? 0;
/** How many have been fetched in all. */
export const fetched = ({ kept }: Parcels): number => Object.values(kept).reduce((a, b) => a + b, 0);

type How = 'with' | 'without';
/** What it is particular about, as `with-warm` or `without-loud`: a card names it like that. */
type Need = `${How}-${Quality}`;
interface What {
  say: string;
  needs: readonly Need[];
  left(who: string): string;
  /** What it does for as long as it lacks that. */
  misses: string;
  fetched(who: string, gift: string): string;
}
const cap = (x: string) => x.replace(/^./, (c) => c.toUpperCase());
const PARCELS: Readonly<Record<string, What>> = {
  uncle: {
    say: 'somebody’s uncle, asleep', needs: ['without-loud'],
    left: (who) => `${who} has leant an uncle against your table. He is asleep, and will be fetched. On the label it says that he cannot bear anything loud, and that he is not to be swapped.`,
    misses: 'He is frowning in his sleep.',
    fetched: (who, gift) => `${who} has come for the uncle. He had just woken up by himself, and has asked who won. They told him, and he has shaken your hand. They leave ${gift}, for the quiet.`,
  },
  scarf: {
    say: 'something round, in a scarf', needs: ['with-warm'],
    left: (who) => `${who} has left something round here, in a scarf, for somebody who will come by. It is to be kept warm. They did not say what it was, and have gone away rather fast.`,
    misses: 'It is cold. One can hear it knock, from the inside.',
    fetched: (who, gift) => `${who} has undone the scarf. It was an egg, until just now. Something very small has looked at all of you, and has decided on ${who}. They leave ${gift}, and walk slowly, so that it can keep up.`,
  },
  shadow: {
    say: 'a shadow, folded in four', needs: ['with-bright'],
    left: (who) => `${who} has left a shadow here, folded in four, until it is called for. It is only there for as long as something bright lies beside it, they say, so somebody should see to that.`,
    misses: 'One has to take its word for it that it is there.',
    fetched: (who, gift) => `${who} has put on the shadow. It is a little long in the leg, and does everything slightly too late. They have walked up and down in it, and leave ${gift}.`,
  },
  temper: {
    say: 'a pot with somebody’s temper in it', needs: ['without-sharp'],
    left: (who) => `${who} has put down a pot with a lid on it. It is their brother’s temper. He is not to have it back before Thursday, and it must not lie beside anything sharp.`,
    misses: 'The lid has begun to rattle.',
    fetched: (who, gift) => `${who} has lifted the lid, to see whether it was all there. You have been called nine things, and two of them were new to you. They say that this is all of it, and leave ${gift}.`,
  },
  whisper: {
    say: 'a whisper', needs: ['with-holds'],
    left: (who) => `${who} has left a whisper on the table, for somebody. There is nothing round it. It ought to lie beside something that holds things, or it will get about.`,
    misses: 'Two people on the road know the first half of it already.',
    fetched: (who, gift) => `${who} has held it to their ear, and has gone red, and then pale, and then home. They have left ${gift}, because you had not listened. You had listened.`,
  },
  winter: {
    say: 'a piece of last winter', needs: ['without-warm'],
    left: (who) => `${who} has left a piece of last winter here, in brown paper, for somebody who had missed it. It is not to lie beside anything warm.`,
    misses: 'It is getting smaller, and sounds like a gutter.',
    fetched: (who, gift) => `${who} has undone the paper, and it has snowed on your table for as long as it takes to say so. The rest they carry home in their hat. They leave ${gift}, slightly wet.`,
  },
  mood: {
    say: 'a good mood, in a paper bag', needs: ['with-sweet'],
    left: (who) => `${who} has left a good mood here, in a paper bag. It is for their sister, who does not know yet. It goes off unless something sweet lies beside it.`,
    misses: 'It has begun to say that it is fine.',
    fetched: (who, gift) => `${who} has taken the bag to their sister. She has opened it at the bend, and one could hear her from here. They have come all the way back to leave ${gift}.`,
  },
  appetite: {
    say: 'an appetite, on a string', needs: ['without-food'],
    left: (who) => `${who} has tied an appetite to a leg of the table. It cannot come along to where they are going. There ought to be nothing to eat within its reach, they say, and it reaches far.`,
    misses: 'It has got as far as the tablecloth.',
    fetched: (who, gift) => `${who} has taken the appetite home on its string. It has behaved, but for one corner of the cloth. They leave ${gift}, and are looking forward to supper as they have not done for days.`,
  },
  stone: {
    say: 'a stone, shy', needs: ['with-alive'],
    left: (who) => `${who} has left a stone here, until somebody fetches it. It is shy. They would be glad if there were something alive about, so that it gets used to that.`,
    misses: 'It says nothing. That is how one can tell.',
    fetched: (who, gift) => `${who} has fetched the stone, and finds it quite changed. It used not to look at anybody. They leave ${gift}, and ask how you did it.`,
  },
  trunk: {
    say: 'a trunk that is homesick', needs: ['with-old'],
    left: (who) => `${who} has left a trunk here that is homesick. Nobody knows what for. It is easier for it, they say, beside something old.`,
    misses: 'It has turned its lock to the wall. There is no wall.',
    fetched: (who, gift) => `${who} has opened the trunk, and there was a whole front garden in it, with a gate. They have gone in, and have shut the gate behind them. After a while an arm has come out with ${gift}.`,
  },
  cloud: {
    say: 'a very small cloud', needs: ['with-soft'],
    left: (who) => `${who} has left a very small cloud here, on a string. It is tired, and will be fetched. It would like to have something soft to lie on.`,
    misses: 'It hovers, and one can see that it does so with the last of its strength.',
    fetched: (who, gift) => `${who} has got the cloud, and leads it by the string. It has rained on them once before the bend, and they have turned round and waved. They leave ${gift}. It is from both of them.`,
  },
  yours: {
    say: 'a parcel with your name on it', needs: ['with-warm', 'without-loud'],
    left: (who) => `${who} has left a parcel here, and this time there is a name on it. Nobody has used that name for a long time. It is yours. It is to be kept warm, and quiet, like all the others, and only then to be opened.`,
    misses: 'It is not ready. You do not know how you know that.',
    fetched: () => 'Nobody comes for it. You undo the string yourself. There is a coat in it, and you count the buttons twice, since you have never seen that before: they are all there. It fits. You had forgotten that you have shoulders.',
  },
};
/** This one is for the player, and once in a life. */
export const YOURS = 'yours';
/** These are only left with whoever has kept a table in a life before, and before all others. */
const LATER: readonly string[] = ['whisper', 'appetite', 'trunk', 'cloud'];
const KEYS = Object.keys(PARCELS).filter((key) => key !== YOURS && !LATER.includes(key));
/** Beats that it takes, seconds until the next one is left, and minutes of the road before the first. */
const WELL = 15;
const REST = 300;
const FROM = 22;
/** There is room for so many beside the table, those who sit there among them. */
const SEATS = 3;
/** Beats after which habits hear once more that it lacks something. */
const AGAIN = 20;

export const whatOf = ({ key }: Pick<Parcel, 'key'>): What => PARCELS[key]!;
export const needsOf = ({ key, also }: Pick<Parcel, 'key' | 'also'>): readonly Need[] => [...PARCELS[key]!.needs, ...(also ? PARCELS[also]!.needs : [])];
const parts = (need: string): [How, Quality] => need.split('-') as [How, Quality];
/** Those things on the table that are like that. Whether they say so over the table is enough for what wants to have it, and nothing to what cannot bear it: an egg makes no noise because of a sign. */
const alike = (s: Bazaar, need: Need): Kind[] => { const [how, q] = parts(need); return s.table.flatMap((t) => (t && (how === 'with' ? isLike(s, t.kind, q) : GOODS[t.kind].is.includes(q)) ? [t.kind] : [])); };
/** Whether it lacks this at the moment. */
export const lacks = (s: Bazaar, need: Need): boolean => (alike(s, need).length > 0) !== (parts(need)[0] === 'with');
/** What is wrong for it at this moment, the first of it if there is more. */
export const wrong = (s: Bazaar): Need | undefined => s.parcels.now ? needsOf(s.parcels.now).find((need) => lacks(s, need)) : undefined;
/** What lies there that it cannot bear. */
export const disturbs = (s: Bazaar): Kind[] => [...new Set(s.parcels.now ? needsOf(s.parcels.now).flatMap((need) => (parts(need)[0] === 'without' ? alike(s, need) : [])) : [])];
/** Whether it could not bear this, and has nothing like that beside it yet. */
export const disturbedBy = (s: Bazaar, kind: Kind): boolean => !!s.parcels.now && needsOf(s.parcels.now).some((need) => { const [how, q] = parts(need); return how === 'without' && GOODS[kind].is.includes(q) && !lacks(s, need); });
/** Whether this is the only thing on the table of a kind that it wants to have beside it. */
export function leansOn(s: Bazaar, place: number): boolean {
  const kind = s.table[place]?.kind;
  return !!s.parcels.now && kind !== undefined && needsOf(s.parcels.now).some((need) => { const [how, q] = parts(need); return how === 'with' && isLike(s, kind, q) && alike(s, need).length === 1; });
}
/** Whoever has had theirs in a life before is told something else of it. */
const again = (key: string, ctx: Ctx): string => (key === YOURS && ctx.again > 0 ? '-again' : '');
/** How far it is, of so many dots. */
export const DOTS = 5;
export const dots = ({ well }: Parcel): number => Math.floor((well * DOTS) / WELL);
/** What it is particular about, for whoever reads the label. */
export const sayNeeds = (x: Pick<Parcel, 'key' | 'also'>): string => needsOf(x).map((need) => { const [how, q] = parts(need); return how === 'with' ? QUALITY_SAY[q] : `nothing ${QUALITY_SAY[q].replace('something ', '')}`; }).join(' and ');

/** What a card can ask: what is wrong for it, of all that anything here was ever particular about. */
export const CONTENT = 'nothing';
const NONE = 'none';
export const readWrong = (s: Bazaar): string => (s.parcels.now ? wrong(s) ?? CONTENT : NONE);
export function sayWrong(value: string): string {
  if (value === CONTENT || value === NONE) return value === NONE ? 'not there' : 'content';
  const [how, q] = parts(value);
  return `${how === 'with' ? 'without' : 'beside'} ${QUALITY_SAY[q]}`;
}
export const metNeeds = ({ parcels: { now, kept } }: Bazaar): Need[] => [...new Set([...Object.keys(kept), ...(now ? [now.key] : [])].flatMap((key) => PARCELS[key]!.needs))];

/** What is left next: one that nobody has kept yet, then the one for the player, and from then on whichever has been here least often, with a second thing to it. What lacks something as the table is comes first. */
function next(s: Bazaar, ctx: Ctx): Pick<Parcel, 'key' | 'also'> {
  const { parcels } = s;
  const some = (keys: string[]) => { const open = keys.filter((key) => PARCELS[key]!.needs.some((need) => lacks(s, need))); const all = open.length > 0 ? open : keys; return all[ctx.roll(97, all.length)]!; };
  const rest = ctx.again > 0 ? [...LATER, ...KEYS] : KEYS;
  const least = Math.min(...rest.map((key) => times(parcels, key)));
  const later = LATER.filter((key) => ctx.again > 0 && times(parcels, key) === 0);
  if (later.length > 0) return { key: some(later), also: '' };
  if (least > 0 && times(parcels, YOURS) === 0) return { key: YOURS, also: '' };
  const key = some(rest.filter((x) => times(parcels, x) === least));
  const q = parts(PARCELS[key]!.needs[0]!)[1];
  return { key, also: least === 0 ? '' : some(rest.filter((x) => !PARCELS[x]!.needs.some((need) => parts(need)[1] === q))) };
}

/**
 * So many seconds have gone by. `back`: somebody has come back to the table, and something was left meanwhile. `somebody` is a name for whoever leaves it or fetches it,
 * and `thanks` has them put down something good, and says what.
 */
export function minds(s: Bazaar, ctx: Ctx, seconds: number, back: boolean, somebody: () => string, thanks: (who: string, own?: Kind) => string) {
  const { parcels } = s;
  const { now } = parcels;
  if (!now) {
    if (!s.eyes || ((parcels.rest -= seconds) > 0 && !back) || !(ctx.folded || s.seen >= FROM * 15) || s.sitters.length + Number(!!awake(s)) >= SEATS) return;
    const it: Parcel = { ...next(s, ctx), from: somebody(), well: 0, calm: false };
    parcels.now = it;
    const tale = it.key + again(it.key, ctx);
    const first = ctx.first('rule', `left-${tale}`);
    ctx.first('sense', 'wrong');
    if (it.also === '') tell(s, ctx, `left-${tale}`, first ? 12 : 9, { who: it.from });
    else tell(s, ctx, 'left-again', 6, { who: it.from, what: whatOf(it).say, needs: sayNeeds(it) });
    if (wrong(s)) ctx.signal('uneasy');
    return;
  }
  if (wrong(s)) {
    if (now.calm || s.n % AGAIN === 0) ctx.signal('uneasy');
    now.calm = false;
    return;
  }
  now.calm = true;
  now.well += 1;
  if (now.well < WELL) return;
  const { key } = now;
  Object.assign(parcels, { now: null, rest: REST });
  parcels.kept[key] = times(parcels, key) + 1;
  s.word += (1000 - s.word) >> 3;
  const first = ctx.first('rule', `kept-${key}${again(key, ctx)}`);
  // Whoever has looked after it wants to know who has come for it: the first time that stands there until it has been read.
  // The coat is in it until there is room for a coat.
  const who = key === YOURS ? 'The parcel' : somebody();
  const gift = thanks(who, key === YOURS ? 'coat' : undefined);
  if (now.also === '') tell(s, ctx, `fetched-${key}${again(key, ctx)}`, first ? 16 : 12, { who, gift });
  else tell(s, ctx, 'fetched-again', 12, { who, what: whatOf(now).say, gift });
}

const line = (say: (d: TaleData) => string): Pick<TaleSpec, 'say'> => ({ say: [say] });
export const parcelTales: Readonly<Record<string, TaleSpec<Bazaar>>> = {
  ...Object.fromEntries(Object.keys(PARCELS).flatMap((key) => [[`left-${key}`, line((d) => PARCELS[key]!.left(String(d.who)))], [`fetched-${key}`, line((d) => PARCELS[key]!.fetched(String(d.who), String(d.gift)))]])),
  'left-yours-again': line((d) => `${d.who} has left a parcel here, and the name on it is yours. They had to ask for you in several lives, they say. It is to be kept warm, and quiet, and it is lighter than the last one.`),
  'fetched-yours-again': line(() => 'You undo the string. It is the same coat. Somebody has worn it in the meantime, and has turned up the sleeves, and there is a button missing. You know where that is. You put the coat on, and look at the road through the buttonhole for a while.'),
  'left-again': { many: 'things left here for somebody', say: [
    (d) => `${d.who} has left something here, until it is fetched: ${d.what}. This one is particular. It wants ${d.needs}.`,
    (d) => `There is something beside your table that was not there before: ${d.what}. ${d.who} says that it is no trouble at all. It wants ${d.needs}.`,
    (d) => `“Only until somebody comes,” ${d.who} has said, and was gone. It is ${d.what}, and on the label it says: ${d.needs}.`,
    (d) => `${cap(String(d.what))}. ${d.who} has heard that things are looked after here, and has written down what this one wants: ${d.needs}.`,
  ] },
  'fetched-again': { many: 'things that were fetched again', say: [
    (d) => `${d.who} has come for it, ${d.what}, and can find nothing to complain of, and has tried. They leave ${d.gift}.`,
    (d) => `It has been fetched, ${d.what}. It looked round once. ${d.who} has left ${d.gift}.`,
    (d) => `${d.who} has signed for it: ${d.what}, in good order. With that comes ${d.gift}.`,
    (d) => `“Was it any trouble?” ${d.who} asks. It was ${d.what}. You say that it was not. They leave ${d.gift}, and do not believe you.`,
  ] },
};
/** How many different ones there are, for whoever tests that all of them can be kept. */
export const PARCEL_KEYS: Readonly<Record<'first' | 'later', readonly string[]>> = { first: KEYS, later: LATER };
