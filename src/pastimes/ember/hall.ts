import type { Ctx, DeedSpec, Option, SenseSpec, SignalSpec, TaleSpec } from '../../core/types.ts';
import { ending, POLITE } from './end.ts';
import { flame } from './kinds.ts';
import type { Ember } from './rules.ts';
import { allUp, came, noRoofs, putsUp, wanted, WISHES, type Best, type Came, type Roofs } from './roofs.ts';
import { byThis, tell } from './tongue.ts';
import { has, hears } from '../tongue.ts';

/**
 * Shadows made with hands, for those who sit on the wall and look at whoever sits here. A picture is what the hands make and how near the flame they are. One press changes one of the two, and
 * what that does to them goes by the change and not by the picture: what comes nearer, goes away, or turns into something that the last one would run from.
 */

export type Shape = 'dog' | 'hen' | 'fox' | 'goat' | 'goose' | 'boot' | 'boat' | 'crab' | 'helmet' | 'clerk' | 'cat' | 'moth' | 'hand';
/** As small as a thumb, as large as life, larger than the roofs. */
export type Size = 0 | 1 | 2;
export type Mood = 'gasp' | 'laugh' | 'hush';
/** What a change came to. A murmur is nothing yet: they look what it is going to be. */
export type Got = Mood | 'yawn' | 'murmur';
/** What the candle and those who look after it do to a picture, and what they put up a hand for themselves. */
export type Stir = 'bow' | 'hand' | 'jump' | 'moth' | 'them';
export interface Picture {
  what: Shape;
  size: Size;
  got: Got;
  loud?: true;
  /** Nobody has shown it: it has come by itself. */
  by?: Stir;
  /** Why somebody has yawned: they have seen it, or felt that twice already, or have sat for too long, or can see nothing, or it means nothing. */
  why?: 'worn' | 'again' | 'late' | 'pale' | 'idle';
  /** For whoever tells of it: the name of the change, whether that has been told of before, and how many of its like there have been. */
  key?: string;
  told?: true;
  n?: number;
  /** Who has yawned, whoever else has not, and who has come and gone over it. */
  bored?: number[];
  /** It was over this one that somebody first looked round at the door. */
  door?: true;
  came?: number;
  left?: number;
}
/** One of those who sit there: who it is, and how often they have yawned with nothing to make it good. */
export interface Guest { id: number; tired: number }
export interface Play {
  /** Nobody takes it out of the hand of whoever has begun it. Of one that habits look after it says whether they have done anything since they were last called. */
  hand: boolean;
  stirred: boolean;
  /** What comes to mind this time. */
  deal: Shape[];
  what: Shape | '';
  size: Size;
  /** Pictures so far, those that nobody has shown left out. */
  n: number;
  /** What they are feeling, whether the one before that was the same, and all that they have felt. */
  mood: Mood | '';
  twice: boolean;
  had: Mood[];
  /** Who sits there, in the order in which they have come. */
  folk: Guest[];
  /** What it has come to so far: one for each of them who has felt something, and two for whom it was a loud one. */
  much: number;
  /** For so many pictures they sit still tonight. Whoever is held sits still for longer, and after that only a loud one will do. */
  still: number;
  /** What stands on the sign between the roofs: somebody has asked for it. */
  wish: Shape | '';
  /** What had stood there, once it has come. */
  asked: Shape | '';
  /** Beats until somebody down there answers with a hand of their own, and how often they have. */
  reply: number;
  replies: number;
  row: Picture[];
  /** The picture in the row over which it was worth most to have ended it, and what it would have been worth. */
  peak?: { at: number; worth: number };
}
export type How = 'down' | 'empty' | 'dark';
export interface Hall {
  /** They have been seen to sit there and wait. */
  open: boolean;
  plays: number;
  /** Who has sat down for the next one, and how often each of the village has been there. */
  folk: number[];
  visits: number[];
  /** What the hands have made at some time, and in which play that was last at hand. */
  dealt: Partial<Record<Shape, number>>;
  /** Who has seen each change, and who has seen it more than once, a bit for each of the village, and when it was last to be seen: `at` counts plays and the time between them. */
  worn: Record<string, readonly [once: number, twice: number, at: number]>;
  /** What the hands know, as far as anybody has thought of it. */
  known: Shape[];
  /** How often each thing was followed by which: they have a habit of it by now. */
  after: Record<string, number>;
  /** How much they have made of all of it so far, which is how far the story is. */
  fame: number;
  /** They have asked somebody to sit down: how much of theirs has been seen, and what was made of each part. */
  theirs: Mood[] | null;
  seen: boolean;
  /** Beats for which nothing happens to the candle, since somebody sits there. */
  sat: number;
  /** Beats until they sit down again before nobody. */
  next: number;
  /** On what the last one ended. */
  ended: Mood | '';
  play: Play | null;
  /** What came of the last one, for as long as nobody has begun another. */
  over: { how: How; worth: number; lamps: number; news?: (typeof TELLS)[number]; folk: number[]; mood: Mood | ''; had: number; same: boolean; late: boolean; bored: boolean; row: Picture[]; peak?: number; roof?: number; wish?: { who: number; came: Came };
    /** How many evenings have ended like that before. A save from before that was counted does not say. */
    nth?: number } | null;
  /** How often each kind of thing has been said. */
  said: Partial<Record<Got | Stir | 'ahead' | NonNullable<Picture['why']> | `ends-${Got | 'none' | 'held' | 'dark' | 'empty'}`, number>>;
  /** Lamps that they have left in their windows, and for how many beats until one of them goes out. */
  lamps: number;
  burn: number;
  /** The best evening so far, and what stands on each of the roofs. */
  best: Best | null;
  roofs: Roofs;
}
/** Beats of an absence before they sit down for the first time, and then between two evenings. */
const FIRST = 360;
const EVENING = 1080;
/** How many live down there. */
export const VILLAGE = 12;
export const noHall = (): Hall => ({ open: false, plays: 0, folk: [0, 1, 2], visits: Array<number>(VILLAGE).fill(0), dealt: {}, worn: {}, known: [], after: {}, said: {}, fame: 0, theirs: null, seen: false, sat: 0, next: FIRST, ended: '', play: null, over: null, lamps: 0, burn: 0, ...noRoofs() });

/** Whom each of them would run from: whatever turns into one of these is a fright, and the other way round it is a joke. */
const RUNS: Readonly<Record<string, readonly Shape[]>> = {
  hen: ['fox', 'cat', 'helmet', 'boot'], goose: ['fox', 'cat', 'dog'], fox: ['dog', 'clerk', 'crab'], dog: ['crab', 'boot'], cat: ['dog', 'goose', 'boot'], goat: ['dog', 'helmet'],
  boot: ['goat', 'clerk'], clerk: ['goose', 'goat'], helmet: ['goose', 'crab'], boat: ['crab', 'helmet'], crab: ['boot', 'boat'], moth: ['cat', 'hen'],
};
/** What nobody wants to have any nearer. */
const DANGER: readonly Shape[] = ['dog', 'fox', 'boot', 'crab', 'helmet'];
export const dangerous = (what: Shape): boolean => DANGER.includes(what);
export const runsFrom = (what: Shape, from: Shape): boolean => !!RUNS[what]?.includes(from);

/** Each of them is loudest after this one. */
const AFTER: Readonly<Record<Mood, Mood>> = { gasp: 'hush', laugh: 'gasp', hush: 'laugh' };
/** The fewest pictures that they sit still for, and by how many it differs from one evening to the next. */
const STILL = 5;
const DIFFERS = 4;
/** So many pictures before that is over somebody looks at the door. */
const DOOR = 2;
export const restless = ({ n, still }: Play): 0 | 1 | 2 => (n >= still ? 2 : n >= still - DOOR ? 1 : 0);
/** From how much on there are more chairs, a sign, a hand that answers, and a chair for whoever sits here. */
const STAGES = [4, 12, 22, 34] as const;
export const stageOf = ({ fame }: Hall): number => STAGES.filter((x) => fame >= x).length;
const TELLS = ['chairs', 'sign', 'answer', 'ask'] as const;
const chairs = (hall: Hall): number => (stageOf(hall) > 0 ? 7 : 5);
const LEAST = 2;
/** So much later whoever has seen something more than once remembers it as once, and after twice that not at all. A play counts as so much time. */
const FORGETS = 1200;
const PLAY = 300;
/** What is told for the second time within this is told in other words: an hour, and the plays in it. */
const HOUR = 6000;
/** By so low a flame there is not much to be seen. */
const PALE = 330;
/** Beats for which all of the lamps burn, and between two of them that go out after that. */
const LAMPS = 360;
export const NEXT = 45;

const clock = (s: Ember): number => s.hall.plays * PLAY + s.said.company;
/** How often this one of them has seen that. */
const seen = (s: Ember, key: string, id: number): number => {
  const [once, twice, at] = s.hall.worn[key] ?? [0, 0, 0];
  const ago = clock(s) - at;
  return ago > 2 * FORGETS ? 0 : ((once >> id) & 1) + (ago > FORGETS ? 0 : (twice >> id) & 1);
};
/** Whether most of those who sit there have seen what a hand is about to do. */
export function stale(s: Ember, what: Shape, size: Size): boolean {
  const { play } = s.hall;
  if (!play || play.what === '' || (what === play.what && size === play.size)) return false;
  const { key } = change(play, what, size);
  return play.folk.filter(({ id }) => seen(s, key, id) > 0).length * 2 >= play.folk.length;
}

/** What a change is, by itself: its name, and what it would come to if nobody had ever seen it. */
export function change(play: Pick<Play, 'what' | 'size'>, what: Shape, size: Size): { key: string; got: Got } {
  if (play.what === '') return { key: `^${what}`, got: 'murmur' };
  if (what !== play.what) {
    const got = runsFrom(play.what, what) ? 'gasp' : runsFrom(what, play.what) ? 'laugh' : 'murmur';
    return { key: `${play.what}>${what}`, got };
  }
  if (size < play.size) return { key: `${what}-${size}`, got: 'hush' };
  return { key: `${what}+${size}`, got: dangerous(what) ? 'gasp' : size === 2 ? 'laugh' : 'murmur' };
}

interface Felt { got: Got; loud?: true; why?: Picture['why']; bored: number[]; feel: number; loudly: number }
/** What each of them makes of it just now, and so what all of them do. */
function felt(s: Ember, play: Play, key: string, got: Got, asked = false): Felt {
  if (got === 'murmur') return { got, bored: [], feel: 0, loudly: 0 };
  const same = play.mood === got;
  const pale = flame(s) < PALE;
  const level = 1 + Number(asked) + Number(play.mood === AFTER[got as Mood]) - Number(same && play.twice) - Number(restless(play) === 2) - Number(pale);
  const each = play.folk.map(({ id }) => level - seen(s, key, id));
  const [feel, loudly] = [1, 2].map((x) => each.filter((y) => y >= x).length) as [number, number];
  const it = { bored: play.folk.filter((_, i) => each[i]! < 1).map(({ id }) => id), feel, loudly };
  if (feel * 2 >= each.length) return { ...it, got, ...(loudly * 2 >= each.length && { loud: true as const }) };
  return { ...it, got: 'yawn', why: level > 0 ? 'worn' : pale ? 'pale' : restless(play) === 2 ? 'late' : same && play.twice ? 'again' : 'worn' };
}
function feels(play: Play, mood: Mood) {
  play.twice = play.mood === mood;
  play.mood = mood;
  if (!play.had.includes(mood)) play.had.push(mood);
}
/** The so-manieth of its like. */
const counts = (s: Ember, of: keyof Hall['said']): number => (s.hall.said[of] = (s.hall.said[of] ?? -1) + 1);
const wears = (s: Ember, key: string) => {
  let [once, twice, at] = s.hall.worn[key] ?? [0, 0, 0];
  if (clock(s) - at > 2 * FORGETS) once = 0;
  if (clock(s) - at > FORGETS) twice = 0;
  for (const { id } of s.hall.play!.folk) [once, twice] = [once | (1 << id), twice | (once & (1 << id))];
  s.hall.worn[key] = [once, twice, clock(s)];
};
/** Whoever has been there least often, and sits nowhere yet. */
function another({ visits }: Hall, ctx: Ctx, there: readonly number[]): number {
  let [best, least] = [-1, Infinity];
  for (let id = 0; id < VILLAGE; id++) {
    const much = visits[id]! * VILLAGE + ctx.roll(30 + id, VILLAGE);
    if (!there.includes(id) && much < least) [best, least] = [id, much];
  }
  return best;
}
/** Whoever is bored for the second time goes, one at a time, and what is loud brings somebody in. */
function moves(s: Ember, ctx: Ctx, picture: Picture, { bored, feel, loudly, loud }: Felt) {
  const { hall } = s;
  const play = hall.play!;
  play.much += feel + loudly;
  if (bored.length > 0) picture.bored = bored;
  for (const x of play.folk) x.tired = bored.includes(x.id) ? x.tired + 1 : loud ? 0 : Math.max(0, x.tired - 1);
  const goes = play.folk.reduce<Guest | undefined>((a, x) => (x.tired > 1 && x.tired > (a?.tired ?? 0) ? x : a), undefined);
  if (goes) {
    play.folk = play.folk.filter((x) => x !== goes);
    picture.left = goes.id;
  }
  if (!loud) return;
  play.still += 1;
  if (play.folk.length >= chairs(hall)) return;
  picture.came = another(hall, ctx, [...play.folk.map((x) => x.id), ...(goes ? [goes.id] : [])]);
  hall.visits[picture.came]! += 1;
  play.folk.push({ id: picture.came, tired: 0 });
}

/** Another picture. */
function turns(s: Ember, ctx: Ctx, what: Shape, size: Size) {
  const play = s.hall.play!;
  const { key, got: plain } = change(play, what, size);
  const known = play.row.some((x) => x.what === what && x.by !== 'moth');
  const asked = play.wish === what;
  if (play.what !== '' && what !== play.what && play.hand) { const then = `${play.what}>${what}`; s.hall.after[then] = (s.hall.after[then] ?? 0) + 1; }
  const idle = plain === 'murmur' && known && !asked && (what !== play.what || play.folk.every(({ id }) => seen(s, key, id) > 0));
  // A beginning is only a beginning, until all of them have seen it more than once.
  const old = key[0] === '^' && !asked && play.folk.every(({ id }) => seen(s, key, id) > 1);
  // What means nothing is worth a look once, and what somebody has asked for is never nothing.
  const it: Felt = idle || old ? { got: 'yawn', why: old ? 'worn' : 'idle', bored: play.folk.map(({ id }) => id), feel: 0, loudly: 0 } : felt(s, play, key, asked && plain === 'murmur' ? 'laugh' : plain, asked);
  const { got, loud = false, why } = it;
  // Within an hour nothing is told in the same words.
  const told = clock(s) - (s.hall.worn[key]?.[2] ?? -1e6) < HOUR;
  wears(s, key);
  if (!play.hand) s.hall.dealt[what] = s.hall.plays;
  // The longer they have had to wait for it, the more it is.
  if (asked) [play.much, play.asked, play.wish] = [play.much + Math.min(3, play.n >> 1) * play.folk.length, what, ''];
  Object.assign(play, { what, size, n: play.n + 1, reply: 0, stirred: true });
  const picture: Picture = { what, size, got, ...(loud && { loud }), ...(why && { why }), key, n: counts(s, why ?? got), ...(told && { told }) };
  play.row.push(picture);
  if (got === 'yawn') play.still -= 1;
  else if (got !== 'murmur') feels(play, got);
  if (restless(play) > 0 && !play.row.some((x) => x.door)) picture.door = true;
  moves(s, ctx, picture, it);
  peaks(s.hall, play);
  if (play.folk.length === 0) over(s, ctx, 'empty');
  else if (loud && play.hand && stageOf(s.hall) > 2 && play.replies < (s.hall.seen ? 3 : 1)) {
    play.reply = THINKS;
    ctx.signal('raised');
  }
}
/** Beats that somebody needs to get their own hand up. It is to be seen what it is going to be, and there is time to say that it had better not. */
const THINKS = 4;
/** More than they ever put up in one evening. */
const ENOUGH_OF_THEM = 9;
/** The candle does something in the middle of it, or somebody does something to the candle. Nobody is bored by that. */
export function stirs(s: Ember, ctx: Ctx, by: Stir): void {
  const { play } = s.hall;
  if (!play || play.what === '' || play.row.at(-1)?.by === by) return;
  const mood: Mood = by === 'bow' ? 'laugh' : 'gasp';
  const it = felt(s, play, `~${by}`, mood);
  if (it.got === 'yawn') return;
  wears(s, `~${by}`);
  feels(play, mood);
  const picture: Picture = { what: by === 'hand' ? 'hand' : by === 'moth' ? 'moth' : play.what, size: by === 'hand' || by === 'moth' ? 2 : play.size, got: it.got, by, n: counts(s, by), ...(it.loud && { loud: it.loud }) };
  play.row.push(picture);
  moves(s, ctx, picture, { ...it, bored: [] });
}

/** What they would show after this: whatever they have been shown after it most often, or else something that it would run from. */
export function habitual({ after, known }: Hall, what: Shape): Shape {
  let [best, most] = [RUNS[what]!.find((x) => known.includes(x)) ?? known.find((x) => x !== what)!, 0];
  for (const x of known) if ((after[`${what}>${x}`] ?? 0) > most) [best, most] = [x, after[`${what}>${x}`]!];
  return best;
}
/** What somebody down there is about to hold up, while there is still time. */
export const coming = ({ hall }: Ember): Shape | undefined => (hall.play?.hand && hall.play.reply > 0 ? habitual(hall, hall.play.what as Shape) : undefined);
/** What they would make of that. */
export const madeOf = (s: Ember, what: Shape): Got => { const play = s.hall.play!; const { key, got } = change(play, what, play.size); return felt(s, play, key, got).got; };
/** One of them holds up a hand as well. It goes on from there, and nobody yawns at their own. */
function replies(s: Ember, ctx: Ctx) {
  const play = s.hall.play!;
  const what = habitual(s.hall, play.what as Shape);
  const { key, got: plain } = change(play, what, play.size);
  const it = felt(s, play, key, plain);
  const got = it.got === 'yawn' ? 'murmur' : it.got;
  wears(s, key);
  play.replies += 1;
  const { after } = s.hall;
  const habit = (after[`${play.what}>${what}`] ?? 0) > 1;
  play.what = what;
  const picture: Picture = { what, size: play.size, got, by: 'them', n: counts(s, habit ? 'ahead' : 'them'), ...(habit && { told: true as const }), ...(it.loud && { loud: it.loud }) };
  play.row.push(picture);
  if (got === 'murmur') return;
  feels(play, got);
  moves(s, ctx, picture, { ...it, bored: [] });
}

/** What it is worth if it ends here and like this: all that they have felt, and whoever is there if they have felt all three. Nobody lights a lamp for an end that they have seen coming, or half as many. */
export function worth(hall: Hall, play: Play, how: How): number {
  if (how === 'empty') return 0;
  const all = play.much + (play.had.length === 3 ? 2 * play.folk.length : 0);
  const bored = play.row.at(-1)?.got === 'yawn';
  if (how === 'dark') return play.mood === 'gasp' && !bored ? all * 2 : all >> 1;
  return bored || restless(play) === 2 || play.mood === hall.ended ? all >> 1 : all;
}
/** It is remembered over which picture it would have been worth most. */
function peaks(hall: Hall, play: Play) {
  const much = worth(hall, play, 'down');
  if (much > (play.peak?.worth ?? 0)) play.peak = { at: play.row.length - 1, worth: much };
}
/** What it takes for each lamp: the first is soon lit, and the last seldom. */
const LIGHTS = [5, 12, 20, 29, 39, 50, 62] as const;
export const lamps = (much: number): number => LIGHTS.filter((x) => much >= x).length;

/** Those who live down there, by what one can see of them. */
export const WHO = ['the one with the tall hat', 'the one with the bun', 'the one with the hood', 'the child', 'the one with the beard', 'the tall one', 'the one with the plaits', 'the one with the pipe', 'the one with the feather', 'the round one', 'the one with the stick', 'the one with the scarf'] as const;
/** Whoever has seen it in a life before hears of it in other words. */
const news = (ctx: Ctx, kind: string, w: number) => ctx.tell(ctx.again > 0 ? `${kind}-again` : kind, w);
/** It is over, and this is what it was worth. */
export function over(s: Ember, ctx: Ctx, how: How) {
  const { hall } = s;
  const play = hall.play!;
  hall.play = null;
  if (play.n === 0) return;
  const same = play.mood !== '' && play.mood === hall.ended;
  const on = play.row.at(-1)!.got;
  const bored = on === 'yawn';
  const much = worth(hall, play, how);
  const lit = lamps(much);
  hall.plays += 1;
  // Of a few poor ones nothing is taken away that a good one has left.
  if (lit >= hall.lamps) [hall.lamps, hall.burn] = [lit, lit > 0 ? LAMPS : 0];
  // Those who were held come again, half of them, and there is always somebody who has only heard of it.
  const many = Math.max(LEAST, Math.min(chairs(hall), Math.floor((play.folk.length + 4) / 2)));
  hall.folk = play.folk.slice(-Math.min(many - 1, play.folk.length >> 1)).filter(() => play.folk.length > 1).map((x) => x.id);
  while (hall.folk.length < many) hall.folk.push(another(hall, ctx, hall.folk));
  if (!play.hand) {
    tell(s, ctx, how === 'empty' ? 'evening-empty' : bored ? 'evening-yawned' : how === 'dark' ? 'evening-dark' : lit > 1 ? 'evening' : 'evening-dull', 5, how === 'dark' ? undefined : 'sit', { what: CALLED[play.what as Shape], n: play.row.length });
    return;
  }
  // Whoever has yawned at it does not know how it ended.
  hall.ended = bored ? '' : play.mood;
  const wish = wanted(hall);
  const again = hall.best !== null;
  const roof = putsUp(hall, play, how, much, lit);
  // By the list of sentences that it is told in.
  const like = how === 'empty' ? how : how === 'dark' ? (play.mood === 'gasp' && !bored ? 'held' : 'dark') : play.mood === '' ? 'none' : on;
  hall.over = { how, worth: much, lamps: lit, folk: play.folk.map((x) => x.id), mood: play.mood, had: play.had.length, same, late: restless(play) === 2, bored, row: play.row, nth: counts(s, `ends-${like}`),
    ...(play.peak && lamps(play.peak.worth) > lit && { peak: play.peak.at }), ...(roof !== undefined && { roof }), ...(wish && { wish: { who: wish.who, came: came(wish, play, lit) } }) };
  // What a lamp is there for nobody can see.
  if (lit > 0 && ctx.first('rule', 'hall-lamp')) news(ctx, 'hall-lamp', 12);
  if (roof !== undefined) {
    const by = WISHES.find((x) => x.house === roof);
    ctx.first('rule', by ? `hall-roof-${roof}` : 'hall-best');
    tell(s, ctx, by ? 'roof' : 'best', 9, undefined, { what: CALLED[play.row.at(-1)!.what], ...(again && { again: 1 }), ...(by && { who: WHO[by.who]!, one: by.one }) });
    if (by && allUp(hall)) news(ctx, 'hall-roofs', 16);
  }
  const was = stageOf(hall);
  hall.fame += Math.max(Number(play.n > 2 && how !== 'empty'), lit);
  const is = stageOf(hall);
  if (is > was) {
    hall.over.news = TELLS[is - 1]!;
    ctx.first('rule', `hall-${TELLS[is - 1]}`);
    news(ctx, `hall-${TELLS[is - 1]}`, 12);
  } else if (roof === undefined && how !== 'empty') tell(s, ctx, 'shown', 4, undefined, { what: CALLED[play.row.at(-1)!.what], lamps: lit });
}

/** What the hands could make: what has been met on this page, and one or two things from each other place that is open. */
const FROM: readonly (readonly [gift: string, ...Shape[]])[] = [['deaths', 'goat'], ['word', 'goose', 'boot'], ['ground', 'boat', 'crab'], ['pressure', 'helmet'], ['order', 'clerk'], ['tongue', 'cat']];
export const known = (ctx: Pick<Ctx, 'world'>): Shape[] => ['dog', 'hen', 'fox', ...FROM.flatMap(([gift, ...shapes]) => (ctx.world<unknown>(gift, undefined) === undefined ? [] : shapes))] as Shape[];
/** Four of them come to mind: two that have not for longest, two others, and among them something to run from something else. */
function deal(s: Ember, ctx: Ctx): Shape[] {
  const { dealt, plays } = s.hall;
  const all = known(ctx).map((x, i) => ({ x, at: (dealt[x] ?? -9) * 100 + ctx.roll(20 + i, 100), lot: ctx.roll(50 + i, 1000) })).sort((a, b) => a.at - b.at);
  const some = [...all.slice(0, 2), ...all.slice(2).sort((a, b) => a.lot - b.lot)].map(({ x }) => x);
  const good = (of: readonly Shape[]) => of.some((a) => of.some((b) => runsFrom(a, b))) && of.some(dangerous) && of.some((x) => !dangerous(x));
  const rest = some.splice(4);
  for (const x of rest) { if (good(some)) break; some[3] = x; }
  for (const x of some) dealt[x] = plays;
  for (const x of MET) ctx.first('signal', x);
  for (const x of ['wall', 'pictures', 'chairs']) ctx.first('sense', x);
  s.hall.known = known(ctx);
  return some;
}
function begins(s: Ember, ctx: Ctx, hand: boolean): Play {
  const { hall } = s;
  const play: Play = { hand, stirred: false, deal: hand ? deal(s, ctx) : [], what: '', size: 1, n: 0, mood: '', twice: false, had: [], folk: hall.folk.map((id) => ({ id, tired: 0 })), much: 0, still: STILL + ctx.roll(19, DIFFERS), wish: '', asked: '', reply: 0, replies: 0, row: [] };
  for (const { id } of play.folk) hall.visits[id]! += 1;
  if (!hand) hall.known = known(ctx);
  else if (stageOf(hall) > 1) play.wish = play.deal[ctx.roll(17, play.deal.length)]!;
  // Once they have shown theirs, it is they who begin every other time.
  if (hand && hall.seen && ctx.roll(16, 2) === 0) {
    play.what = habitual(hall, play.deal[ctx.roll(15, play.deal.length)]!);
    play.size = ctx.roll(14, 3) as Size;
    if (play.wish === play.what) play.wish = '';
    play.row.push({ what: play.what, size: play.size, got: 'murmur', by: 'them', n: counts(s, 'them') });
  }
  hall.play = play;
  return play;
}

/** Whether they are there, and there is anything to be seen. */
export const waits = (s: Ember): boolean => s.hall.open && s.lit;
/** Asked of every deed here after everything that happens on the page. */
const isOpen = (s: Ember): boolean => s.hall.open;
export const playing = (s: Ember): boolean => s.hall.play !== null;
export const SIZES: readonly { value: string; say: string }[] = [{ value: 'thumb', say: 'as small as a thumb' }, { value: 'life', say: 'as large as life' }, { value: 'roofs', say: 'larger than the roofs' }];
const THEM = [{ value: 'them', say: 'those on the wall' }];
const NONE: readonly { value: string; say: string }[] = [];
export const CALLED: Readonly<Record<Shape, string>> = { dog: 'a dog', hen: 'a hen', fox: 'the fox', goat: 'the goat', goose: 'a goose', boot: 'a boot', boat: 'a boat', crab: 'a crab', helmet: 'a helmet', clerk: 'somebody with chalk', cat: 'a cat', moth: 'a moth', hand: 'a hand' };

const named: readonly Option[] = Object.entries(CALLED).map(([value, say]) => ({ value, say }));
/** What a habit can say instead of naming it. */
const SOME: readonly Option[] = [
  { value: '@scares', say: 'whatever the last one would run from' }, { value: '@runs', say: 'something that would run from the last one' }, { value: '@new', say: 'what they have not seen for longest' },
];
function meant({ play, known, dealt }: Hall, what: string): Shape | undefined {
  const last = play!.what as Shape;
  if (!what.startsWith('@')) return known.includes(what as Shape) ? (what as Shape) : undefined;
  let best: Shape | undefined;
  for (const x of known) if (x !== last && (what === '@new' || (what === '@runs' ? runsFrom(x, last) : runsFrom(last, x))) && (!best || (dealt[x] ?? -1) < (dealt[best] ?? -1))) best = x;
  return best;
}
/** Whether this is a play for whoever asks: nobody takes one out of a hand, and what nobody sees is for habits. */
const mine = (s: Ember, ctx: Ctx): boolean => s.hall.play !== null && s.hall.play.hand === (ctx.habit === 0);
const nobody = (s: Ember): string => (s.hall.play ? 'your own hands were up' : 'nobody on the wall was sitting there');
const NEAR = (how: string | undefined): number => SIZES.findIndex((x) => x.value === how);

export const hallDeeds: Readonly<Record<string, DeedSpec<Ember>>> = {
  raise: {
    say: 'hold up your hands for {whom}', handOnly: true, light: true, needs: isOpen,
    slots: [{ name: 'whom', options: (s) => (waits(s) && !playing(s) ? THEM : NONE) }],
    can: (s, { whom }) => waits(s) && !playing(s) && whom === 'them',
    act(s, _, ctx) {
      begins(s, ctx, true);
      s.hall.over = null;
      // One of them holds the door shut for a while.
      [s.coming, s.lull] = [0, Math.max(s.lull, 12)];
      return true;
    },
  },
  sit: {
    say: 'sit down before {whom}', handOnly: true, light: true, needs: isOpen,
    slots: [{ name: 'whom', options: (s) => (asked(s) ? THEM : NONE) }],
    can: (s, { whom }) => asked(s) && whom === 'them',
    act(s) {
      Object.assign(s.hall, { theirs: [], over: null, sat: SITS });
      return true;
    },
  },
  show: {
    say: 'show them {what}', chore: 'showing them things', light: true, needs: isOpen, called: ({ what }) => `show them ${[...SOME, ...named].find((x) => x.value === what)?.say ?? 'something'}`,
    slots: [{ name: 'what', options: (s, forHabit) => (forHabit ? [...SOME, ...named.filter((x) => s.hall.known.includes(x.value as Shape))] : s.hall.play?.hand ? named.filter((x) => s.hall.play!.deal.includes(x.value as Shape)) : NONE) }],
    can(s, { what }, ctx) {
      if (!mine(s, ctx)) return false;
      const it = ctx.habit === 0 ? (s.hall.play!.deal.includes(what as Shape) ? what : undefined) : meant(s.hall, what!);
      return it !== undefined && s.hall.play!.what !== it;
    },
    because(s, { what }, ctx) {
      if (!mine(s, ctx)) return nobody(s);
      if (s.hall.play!.what === '' && (what === '@runs' || what === '@scares')) return 'there was nothing on the wall yet';
      return meant(s.hall, what!) ? 'it was on the wall already' : what === '@runs' ? 'nothing that your hands know would run from that' : what === '@scares' ? 'your hands know nothing that it would run from' : 'your hands did not know how that goes';
    },
    act(s, { what }, ctx) {
      byThis(s, ctx);
      const n = s.hall.play!.row.length;
      turns(s, ctx, ctx.habit === 0 ? (what as Shape) : meant(s.hall, what!)!, s.hall.play!.size);
      return (s.hall.play ?? s.hall.over)?.row[n]?.got !== 'yawn';
    },
  },
  hold: {
    say: 'hold it {how}', chore: 'holding things nearer', light: true, needs: isOpen, called: ({ how }) => `hold it ${SIZES[NEAR(how)]?.say ?? 'nearer'}`,
    slots: [{ name: 'how', options: (s, forHabit) => (forHabit || s.hall.play?.hand ? SIZES : NONE) }],
    can: (s, { how }, ctx) => mine(s, ctx) && s.hall.play!.what !== '' && NEAR(how) >= 0 && NEAR(how) !== s.hall.play!.size,
    because: (s, _, ctx) => (!mine(s, ctx) ? nobody(s) : s.hall.play!.what === '' ? 'there was nothing on the wall yet' : 'it was as near as that already'),
    act(s, { how }, ctx) {
      byThis(s, ctx);
      const n = s.hall.play!.row.length;
      turns(s, ctx, s.hall.play!.what as Shape, NEAR(how) as Size);
      return (s.hall.play ?? s.hall.over)?.row[n]?.got !== 'yawn';
    },
  },
  /** It is the one thing that a habit can do while somebody's own hands are up. */
  wait: {
    say: 'have them keep their hands down', answers: 'raised', light: true, needs: isOpen,
    can: (s) => coming(s) !== undefined,
    because: () => 'nobody down there was about to hold up a hand',
    act(s, _, ctx) {
      byThis(s, ctx);
      const play = s.hall.play!;
      // They sit on them for the rest of the evening, which nobody does for long.
      Object.assign(play, { reply: 0, replies: ENOUGH_OF_THEM, still: play.still - 1 });
      return true;
    },
  },
  lower: {
    say: 'take the hands down', light: true, needs: isOpen,
    can: (s, _, ctx) => mine(s, ctx),
    because: (s) => nobody(s),
    act: (s, _, ctx) => (byThis(s, ctx), over(s, ctx, 'down'), true),
  },
  feel: {
    say: 'let them see that you {what}', handOnly: true, light: true, needs: isOpen,
    slots: [{ name: 'what', options: (s) => (s.hall.theirs ? FEELS : NONE) }],
    can: (s, { what }) => s.hall.theirs !== null && FEELS.some((x) => x.value === what),
    act(s, { what }, ctx) {
      s.hall.theirs!.push(what as Mood);
      s.hall.sat = SITS;
      if (s.hall.theirs!.length < THEIRS) return true;
      Object.assign(s.hall, { theirs: null, seen: true });
      ctx.first('rule', 'hall-seen');
      news(ctx, 'hall-seen', 16);
      return true;
    },
  },
};
/** Beats for which the candle waits while somebody looks at one of them. */
const SITS = 90;
/** Whether somebody sits there and looks, and every habit has been told. */
export function sitting({ hall }: Ember, ctx: Pick<Ctx, 'looked'>): boolean {
  if (hall.theirs === null || !ctx.looked || hall.sat <= 0) return false;
  hall.sat -= 1;
  return true;
}
/** How many parts there are of theirs, and what can be made of each. */
export const THEIRS = 7;
const FEELS: readonly Option[] = [{ value: 'gasp', say: 'gasp' }, { value: 'laugh', say: 'laugh' }, { value: 'hush', say: 'keep still' }];
/** They have asked whoever sits here to sit down, and have not shown it yet. */
export const asked = (s: Ember): boolean => s.lit && stageOf(s.hall) > 3 && !s.hall.seen && !s.hall.theirs && !playing(s);

/** Nothing is wrong when nobody does anything about them. */
export const hallSignals: Readonly<Record<string, SignalSpec<Ember>>> = {
  sit: { say: 'those on the wall have sat down', quiet: true, once: true, shows: ['evening'] },
  murmur: { say: 'they wonder what it is going to be', quiet: true, once: true, shows: ['evening'] },
  gasp: { say: 'they gasp', quiet: true, once: true, shows: ['evening'] },
  laugh: { say: 'they laugh', quiet: true, once: true, shows: ['evening'] },
  hush: { say: 'it gets quiet on the wall', quiet: true, once: true, shows: ['evening'] },
  yawn: { say: 'somebody on the wall yawns', quiet: true, once: true, shows: ['evening-yawned', 'evening-empty'] },
  // Only while somebody's own hands are up.
  raised: { say: 'somebody on the wall is about to put up a hand', quiet: true, once: true },
};
const THERE: readonly Option[] = [{ value: 'home', say: 'at home' }, { value: 'there', say: 'watching' }, { value: 'breath', say: 'holding their breath' }];
export const hallSenses: Readonly<Record<string, SenseSpec<Ember>>> = {
  wall: {
    say: 'everybody on the wall', read: ({ hall: { play } }) => (!play || play.n === 0 ? 'home' : play.mood === 'gasp' ? 'breath' : 'there'),
    options: () => THERE, show: (v) => THERE.find((x) => x.value === v)?.say ?? '',
  },
  pictures: { say: 'what they have seen tonight', read: ({ hall: { play } }) => play?.n ?? 0, steps: [2, 3, 4, 5, 6, 8], show: (v) => `${v} pictures` },
  chairs: { say: 'how many of them are there', read: ({ hall: { play } }) => play?.folk.length ?? 0, steps: [2, 3, 4, 5, 6, 7], show: (v) => `${v}` },
};
/** What of all that is there to be written on a card is met by whoever holds up their hands. */
const MET = ['sit', 'murmur', 'gasp', 'laugh', 'hush', 'yawn'] as const;

/** The lamps in the windows burn down, and go out one after the other. */
function burns(hall: Hall) {
  if (--hall.burn === 0 && --hall.lamps > 0) hall.burn = NEXT;
}
/** One more beat with somebody there. */
export function company(s: Ember, ctx: Ctx): void {
  const { hall } = s;
  if (!hall.open) {
    if (!s.met.people || !hears(ctx) || !(s.kind !== '' ? s.end.sat >= 240 : ending(s) && s.end.rest >= POLITE)) return;
    hall.open = true;
    ctx.first('rule', 'hall');
    news(ctx, 'hall', 14);
    return;
  }
  hall.next = FIRST;
  if (hall.burn > 0) burns(hall);
  const { play } = hall;
  if (!play) return;
  // Nobody shows them anything behind the back of whoever has come, and nobody keeps their arms up who has gone.
  if (!play.hand) hall.play = null;
  else if (!ctx.looked) over(s, ctx, 'down');
  else if (play.reply > 0 && --play.reply === 0) replies(s, ctx);
}
/** One more beat with nobody there. Mostly there is nothing to be asked. */
export function evening(s: Ember, ctx: Ctx): void {
  const { hall } = s;
  if (hall.burn > 0) burns(hall);
  const { play } = hall;
  if (play) {
    if (play.hand || !play.stirred) return play.n > 0 ? over(s, ctx, 'down') : void (hall.play = null);
    play.stirred = false;
    return ctx.signal(play.row.at(-1)!.got);
  }
  if (--hall.next > 0) return;
  hall.next = EVENING;
  if (!s.lit) return;
  begins(s, ctx, false);
  ctx.signal('sit');
}

export const hallTales: Readonly<Record<string, TaleSpec<Ember>>> = {
  hall: { say: [() => 'They have never taken the chairs in again. In the evening they sit there before the houses, and look at you. Not at the candle: at your hands, which have had nothing to do for a while.'] },
  'hall-lamp': { say: [() => 'Somebody down there has left a lamp in the window for you. They do that after a good evening, the more of them the better it was, and for as long as one burns your candle has it a little easier.'] },
  'hall-lamp-again': { say: [() => 'There is a lamp in a window down there. They thank you like that in this life as well, one for each who has had a good evening, and your candle has it a little easier for as long as they burn.'] },
  'hall-chairs': { say: [() => 'They have been from door to door down there, and have come back with chairs. Two of them are only stools, and one is somebody’s bed.'] },
  'hall-sign': { say: [() => 'There is a board on two posts now, between the roofs, with a curtain made of something that was a sail. Beside it hangs a sign. Somebody has drawn on it what they would like to see tonight.'] },
  'hall-answer': { say: [() => 'Somebody on one of the chairs has held up a hand of their own. It was very small, and it was a hen. They have all turned round to see who it was, and it was all of them.'] },
  'hall-ask': { say: [() => 'They have put a chair in the middle and have turned it round, so that it faces them. Nobody sits on it. They look at it, and then at you.'] },
  'hall-seen': { say: [() => 'You have seen a play about somebody with a candle and very many hands. It was not a comedy, although there was a lot of falling over. They would like to go on doing this, by turns.'] },
  'hall-again': { say: [() => 'They have brought their chairs out already, and have put them where one sees best. Somebody must have told them about your hands. It cannot have been anybody from here.'] },
  'hall-chairs-again': { say: [() => 'There are more chairs down there now, and some of them have a name on the back. None of these people has ever been here, and each of them has gone straight to theirs.'] },
  'hall-sign-again': { say: [() => 'They have put the board up between the roofs again, in the time in which others look for a hammer. The sign was in somebody’s cellar, they say, and still damp.'] },
  'hall-answer-again': { say: [() => 'A hand has gone up on one of the chairs. It is held just as you hold yours, with the thumb a little too far out, and that is not a thing that one can learn in one life.'] },
  'hall-ask-again': { say: [() => 'The chair in the middle has been turned round. They have dusted it, and nobody has asked you anything yet. You know what is played there. They know that you know, and are nervous all the same.'] },
  'hall-seen-again': { say: [() => 'It is the same play, about the same somebody. There were more hands in it this time, and one of them was waving. You could not say at whom, and you have waved back.'] },
  best: { many: 'evenings on the wall that were the best so far', say: [
    () => 'What the evening ended with stands on the highest roof now, and turns with the draught.',
    has('again', ({ what }) => `On the highest roof there is ${what} now. What stood there before is somebody’s doorstop.`),
    has('what', ({ what }) => `There is ${what} on the highest roof. Whoever was not there is told that one had to have been.`),
    has('again', () => 'They have put something new on the highest roof, and say that this one stays. They said so the last time.'),
  ] },
  roof: { many: 'evenings that somebody had asked for', say: [
    () => 'Somebody has had the evening that they had wished for, and is on the roof, asking whether it is straight.',
    has('who', ({ who, what }) => `One could hear a saw for a while, and now ${what} turns on the roof of ${who}.`),
    has('who', ({ who, what }) => `There is ${what} on one more of the roofs, and ${who} stands under it, and is not going in yet.`),
    has('who', ({ who, one, what }) => `One ${one}, at last. To prove it ${who} has put up ${what} on the roof.`),
  ] },
  'hall-roofs': { say: [() => 'There is something on each of the roofs down there now. When a draught comes in all of them turn, and for as long as it lasts they look the same way. It is not where the wind goes. It is towards you.'] },
  'hall-roofs-again': { say: [() => 'Something turns on every one of the roofs. They have not asked for anything else, and look after them when it rains. It does not rain there. They say that this only shows how well they are looked after.'] },
  shown: { many: 'times that you held something up for them', say: [
    () => 'You have held up your hands for them. When you take them down again you do not know for a moment where one puts them.',
    has('what', ({ what }) => `You held up your hands for them. The last of it was ${what}, and they have taken it home.`),
    has('what', ({ what }) => `They have been shown ${what}, among other things. One can hear them doing the voices.`),
    () => 'Your arms hurt a little, and down there somebody is telling it to those who had to stay at home.',
  ] },
  'lent-tallow': { many: 'times that those on the wall fed it', say: [
    () => 'The dish was nearly empty, and your hands were up. Somebody on one of the chairs has got up and seen to it. Nobody knows how, from there, and nobody has asked.',
    () => 'There is tallow in the dish again. It was not you, and it was no habit of yours. Down there somebody is getting back to their chair, and saying sorry to a whole row.',
    has('what', ({ what }) => `Somebody has fed the candle so that it goes on. They have used their own, and have not taken their eyes off ${what}.`),
  ] },
  evening: { better: 'more', many: 'evenings on the wall that ended well', say: [
    () => 'With nobody there to see it, your habits have held up their hands before the candle, and there are lamps in the windows.',
    () => 'Your habits have shown them something while you were away, and they have stayed to the end. Nobody has asked where you were.',
  ] },
  'evening-dull': { many: 'evenings on the wall that came to little', say: [
    () => 'Your habits have shown them something. Then they waited for it to become something else, and then they went home.',
    has('what', ({ what }) => `There was ${what} on the wall, for quite a while. They are polite people.`),
  ] },
  'evening-dark': { many: 'evenings on the wall that the dark cut short', say: [
    () => 'Your habits had their hands up when the light went out. Nobody can say how it would have ended, and several have tried.',
  ] },
  'evening-yawned': { stale: true, bad: true, many: 'evenings on the wall that bored them', say: [
    () => 'Your habits have shown them what they always show them. They have sat through it, and have looked at each other’s shoes.',
    has('what', ({ what }) => `At the end there was ${what} again. Somebody has asked to be woken when it is something else.`),
    has('what', ({ what }) => `They know ${what} by now, and all that comes before it. One of them has brought some peas to shell.`),
  ] },
  'evening-empty': { bad: true, many: 'evenings on the wall that nobody stayed for', say: [
    () => 'One after the other they have got up and carried their chairs home. Your habits have gone on until there was nobody left to stop.',
    has('what', ({ what }) => `Your habits have shown ${what} to a row of empty chairs.`),
  ] },
};
