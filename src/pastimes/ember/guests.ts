import type { Ctx, DeedSpec, Option, SignalSpec, TaleData, TaleSpec } from '../../core/types.ts';
import { brings, hasWords } from './box.ts';
import { unusual } from './end.ts';
import { stirs } from './hall.ts';
import { disturbed, flame, longest, startle, WAYS as BURNING } from './kinds.ts';
import type { Ember } from './rules.ts';
import { sent } from './post.ts';
import { byThis, notes, tell } from './tongue.ts';
import { from, has, hears, is, type Telling, when } from '../tongue.ts';
import { stage } from './works.ts';

/**
 * What comes to the light now and then, once nobody has to sit beside it any more: a moth, a thief in the candle, and a fox on the wall. Each stays for some breaths and can be
 * answered in two ways. Both are good for something, and which is better depends on the air, on the tallow and on the flame.
 */
export type Guest = 'moth' | 'thief' | 'fox';
export interface Guests {
  /** Who is there, and for how many beats still. While nobody is, `next` counts down to the next. */
  who: Guest | '';
  left: number;
  next: number;
  /** Who was there last, and for each that has been met what became of it the last time. */
  was: Guest | '';
  ends: Partial<Record<Guest, string>>;
  /** Beats since one of them has gone. */
  since: number;
  /** How often running the fox has been shown a dog. */
  dogs: number;
  /** Beats for which nothing gets in by the door, and for which the hand is elsewhere, the flame has a thief beside it, there is a light in every window, and a hand is held before the flame. */
  held: number;
  busy: number;
  flare: number;
  windows: number;
  dim: number;
  /** A door has been left open: the next draught is worse by one. */
  ajar: boolean;
}
export const noGuests = (): Guests => ({ who: '', left: 0, next: 12, was: '', ends: {}, since: 999, dogs: 0, held: 0, busy: 0, flare: 0, windows: 0, dim: 0, ajar: false });

const ALL: readonly Guest[] = ['moth', 'thief', 'fox'];
/** Seconds of company before each of them can come for the first time. */
const FROM: Readonly<Record<Guest, number>> = { moth: 600, thief: 960, fox: 1320 };
/** Beats that they stay, and the least and most beats between two of them, which is a minute for somebody who is looking. */
const STAYS = 9;
const PAUSE = 16;
const MORE = 10;
/** Beats that whoever turns to this page has to themselves at least, and for which nobody asks again where nobody looks. */
const SETTLES = 5;
const LATER = 300;
/** So many times as long when nobody looks. */
const SELDOM = 2;

/** Beats that a moth in the crack of the door keeps the draughts out, and doors that have been shut. */
const CRACK = 50;
const SHUT = 34;
/** Beats that it takes to carry a moth to the door. */
const AWAY = 5;
const ROUND = 5;
/** What the thief takes for a place beside the wick, what there has to be in the dish for that, and for how many beats it burns there. */
const SUPPER = 450;
export const ENOUGH = 500;
const NOT_FOR_TWO = 'there was not enough in the dish for two';
const FLARE = 20;
const LEFT = 80;
/** What it takes with it in a beat when nobody does anything about it. */
export const STEALS = 25;
/** From this length on a wick burns better without its burnt end, and where it ends then. */
const BURNT = 800;
const NEAT = 500;
/** So tall a flame makes a large dog. The so-manieth running is seen through. */
export const TALL = 600;
export const SEEN_THROUGH = 6;
const LIT_WINDOWS = 44;
/** Beats for which it is night. */
const NIGHT = 3;
/** From this cold on it is the middle of winter. */
const WINTER = 600;
/** Under this a flame is no match for a moth. */
const SMALL = 450;

/** What there is of light beside the flame itself, or instead of it. */
export function shine({ flare, windows, dim }: Guests, tall: number): number {
  if (flare > 0) tall = Math.max(tall, Math.min(950, tall + 300));
  if (windows > 0) tall = Math.min(1000, tall + 160);
  return dim > 0 ? tall >> 2 : tall;
}

/** One more beat. Says how the flame has gone out over it, if it has. */
export function comes(s: Ember, ctx: Ctx): string | undefined {
  const g = s.guests;
  if (g.since < 999) g.since += 1;
  if (g.held > 0) g.held -= 1;
  if (g.busy > 0) g.busy -= 1;
  if (g.flare > 0) g.flare -= 1;
  if (g.windows > 0) g.windows -= 1;
  if (g.dim > 0) g.dim -= 1;
  if (g.who !== '') {
    if (!s.lit) goes(g, 'dark');
    else if (--g.left <= 0) return unanswered(s, ctx);
    return undefined;
  }
  if (--g.next > 0) {
    // For whoever comes to look nobody takes longer than for whoever has been looking all the time.
    if (g.next > PAUSE && ctx.looked) g.next = Math.min(g.next, Math.max(SETTLES, PAUSE + MORE - g.since));
    return undefined;
  }
  const who = s.lit && !s.looking ? whose(s, ctx) : undefined;
  // Before somebody who holds up their hands only a moth has anything to say.
  if (!who || (who !== 'moth' && s.hall.play?.hand)) {
    g.next = ctx.looked || g.was !== '' ? 4 : LATER;
    return undefined;
  }
  // That somebody has come is news for whoever is there, and nothing to be counted in the morning.
  if (hasWords(s, ctx)) brings(s, ctx);
  else if (hears(ctx)) tell(s, ctx, ctx.again > 0 ? `${who}-again` : who, 5, undefined, { ...around(s), last: g.ends[who] ?? '' });
  g.who = who;
  g.left = STAYS;
  g.ends[who] ??= '';
  if (who === 'moth') {
    ctx.first('sense', 'air');
    stirs(s, ctx, 'moth');
  }
  if (who === 'thief') ctx.first('sense', 'wax');
  ctx.signal(who);
  return undefined;
}

/** Whoever has never been here waits for somebody to look. */
function whose(s: Ember, ctx: Ctx): Guest | undefined {
  if (hasWords(s, ctx)) return 'moth';
  // Nobody comes to look at a light that spits.
  if (sent(s, 'salt')) return undefined;
  const { ends, was } = s.guests;
  let known = 0;
  while (known < ALL.length && ALL[known]! in ends) known++;
  if (known < ALL.length && ctx.looked && ctx.folded) {
    const next = ALL[known]!;
    if (s.kind !== '' || s.end.sat >= FROM[next]) return next;
  }
  if (known < 2) return ALL[known - 1];
  // Anybody but the last one.
  const i = ctx.roll(5, known - 1);
  return ALL[i >= ALL.indexOf(was as Guest) && was !== '' ? i + 1 : i];
}

function goes(g: Guests, how: string) {
  if (g.who === '') return;
  g.ends[g.who] = how;
  [g.was, g.who, g.left, g.since] = [g.who, '', 0, 0];
}
/** It has been seen to, and the next one takes its time. */
function done(s: Ember, ctx: Ctx, how: string) {
  goes(s.guests, how);
  s.guests.next = (PAUSE + ctx.roll(6, MORE)) * (ctx.looked ? 1 : SELDOM);
}

/** Nobody has done anything about it. */
function unanswered(s: Ember, ctx: Ctx): string | undefined {
  const { who } = s.guests;
  const so = notes(s, ctx) ? around(s) : undefined;
  done(s, ctx, 'let');
  if (who === 'moth') {
    // With nobody looking it does no harm: they could not have seen it coming.
    if (ctx.looked && flame(s) < SMALL) return 'singed';
    s.wick = Math.min(1000, s.wick + 150);
    if (so) tell(s, ctx, 'soot', 3, 'moth', so);
  } else if (who === 'thief') { if (so) tell(s, ctx, 'stolen', 3, 'thief', so); }
  else {
    s.guests.ajar = true;
    tell(s, ctx, 'hen', 4, 'fox', so);
  }
  return undefined;
}

/** What is so on the wall and in the room, for whoever tells of it. */
export function around(s: Ember): TaleData {
  const g = s.guests;
  const all: Record<string, unknown> = {
    slow: s.far, winter: s.cold >= WINTER, moving: s.coming > 0, full: s.wax >= 850, poor: s.wax < 300, two: !!s.two?.lit, bees: s.kind === 'bees', built: stage(s), windows: g.windows > 0, held: g.held > 0,
  };
  return Object.fromEntries(Object.entries(all).filter(([, x]) => x).map(([key, x]) => [key, x === true ? 1 : (x as string | number)]));
}

type Way = { value: string; say: string; /** What a hand sees is in the way of it. A habit looks only at what its cards ask for, and finds out. */ not?(s: Ember): string | undefined; act(s: Ember, ctx: Ctx, out: (how: string) => void): boolean };
const WAYS: Readonly<Record<Guest, readonly Way[]>> = {
  moth: [
    { value: 'catch', say: 'catch', act(s, ctx, out) {
      const so = notes(s, ctx) ? around(s) : undefined;
      [s.shield, s.stale, s.guests.busy] = [0, 0, AWAY];
      // Whoever opens the door to a draught lets it in.
      if (s.coming > 0) {
        s.coming = 0;
        s.guests.ends.moth = 'doorway';
        return out('doorway'), false;
      }
      s.guests.held = CRACK;
      tell(s, ctx, 'caught', 6, undefined, so);
      return true;
    } },
    { value: 'wave', say: 'wave away', act(s, ctx) {
      const so = notes(s, ctx) ? around(s) : undefined;
      s.shield = ROUND;
      // It goes with whatever was on its way.
      s.coming = 0;
      startle(s, ctx);
      tell(s, ctx, 'waved', 6, undefined, so);
      return true;
    } },
  ],
  thief: [
    { value: 'pick', say: 'pick out', act(s, ctx) {
      // A thick wick that is shorter than what has melted goes under.
      const cut = longest(s) >= Math.max(BURNT, BURNING[s.kind].long) && s.pool < NEAT - 50;
      const so = notes(s, ctx) ? { ...around(s), ...(cut && { cut: 1 }) } : undefined;
      disturbed(s);
      if (cut) for (const x of s.two ? [s, s.two] : [s]) x.wick = Math.min(x.wick, NEAT);
      tell(s, ctx, 'picked', 6, undefined, so);
      return true;
    } },
    { value: 'join', say: 'make room at the wick for', not: (s) => (s.wax < ENOUGH ? NOT_FOR_TWO : undefined), act(s, ctx, out) {
      const so = notes(s, ctx) ? around(s) : undefined;
      disturbed(s);
      const poor = s.wax < ENOUGH;
      const low = s.wax >= 300;
      // There is always enough left for a match.
      s.wax = Math.max(LEFT, s.wax - SUPPER);
      if (poor) return out('robbed'), false;
      s.guests.flare = FLARE;
      tell(s, ctx, 'joined', 6, undefined, so);
      if (low && s.wax < 300) ctx.signal('low');
      return true;
    } },
  ],
  fox: [
    { value: 'dog', say: 'a dog', act(s, ctx) {
      const g = s.guests;
      const small = flame(s) < TALL;
      g.dogs += 1;
      const so = notes(s, ctx) ? { ...around(s), dogs: g.dogs } : undefined;
      if (small || g.dogs >= SEEN_THROUGH) {
        g.ajar = true;
        if (small) g.ends.fox = 'small';
        tell(s, ctx, small ? 'thumb' : 'known', 7, undefined, so);
        return false;
      }
      g.windows = LIT_WINDOWS;
      tell(s, ctx, 'dog', 7, undefined, so);
      return true;
    } },
    { value: 'dark', say: 'the dark', act(s, ctx) {
      const so = notes(s, ctx) ? around(s) : undefined;
      Object.assign(s.guests, { held: Math.max(s.guests.held, SHUT), dim: NIGHT, windows: 0, dogs: 0 });
      tell(s, ctx, 'dusk', 7, undefined, so);
      return true;
    } },
  ],
};
const DEED: Readonly<Record<Guest, Pick<DeedSpec<Ember>, 'say' | 'chore' | 'about'> & { gone: string; name(way: Way): string }>> = {
  moth: { say: '{how} the moth', chore: 'seeing to moths', about: ['air', 'force'], gone: 'there was no moth', name: ({ value }) => (value === 'catch' ? 'catch the moth' : 'wave the moth away') },
  thief: { say: '{how} the thief', chore: 'dealing with thieves', about: ['wax', 'wick'], gone: 'there was no thief in the candle', name: ({ value }) => (value === 'pick' ? 'pick out the thief' : 'make room for the thief') },
  fox: { say: 'show the fox {how}', chore: 'showing things to the fox', about: ['flame'], gone: 'there was no fox on the wall', name: ({ say }) => `show the fox ${say}` },
};
const COMES: Readonly<Record<Guest, string>> = { moth: 'a moth comes to the light', thief: 'there is a thief in the candle', fox: 'a fox is on the wall' };
/** What comes of nobody answering them. */
const LEFT_ALONE: Readonly<Record<Guest, string>> = { moth: 'soot', thief: 'robbed', fox: 'hen' };
/** Nothing is wrong when nobody does anything about them, and there is no card for one that has not been here in this life. */
export const guestSignals: Readonly<Record<string, SignalSpec<Ember>>> = Object.fromEntries(ALL.map((who) => [who, { say: COMES[who], quiet: true as const, shows: [LEFT_ALONE[who]], now: (s: Ember) => (who in s.guests.ends ? COMES[who] : undefined) }]));
/** Mostly nobody is there, and that is asked after everything that happens. */
const NONE: readonly Option[] = [];
/** `out` puts the candle out in this way. */
export const guestDeeds = (out: (s: Ember, ctx: Ctx, how: string) => void): Readonly<Record<string, DeedSpec<Ember>>> => Object.fromEntries(ALL.map((who): [string, DeedSpec<Ember>] => {
  const { say, chore, about, gone, name } = DEED[who];
  const ways = WAYS[who];
  const options = ways.map(({ value, say: words }) => ({ value, say: words }));
  return [who, {
    say, chore: chore!, about: about!, answers: who,
    // They come now and then, and not every few seconds.
    tires: 2, needs: unusual,
    slots: [{ name: 'how', options: (s, forHabit) => (forHabit ? options : s.guests.who === who ? options.filter((_, i) => !ways[i]!.not?.(s)) : NONE) }],
    called: ({ how }) => { const way = ways.find((x) => x.value === how); return way ? name(way) : ''; },
    can: (s, { how }, ctx) => s.lit && s.guests.who === who && ways.some((x) => x.value === how && !(ctx.habit === 0 && x.not?.(s))),
    because: (s, { how }) => (!s.lit ? 'the candle was out' : s.guests.who !== who ? gone : ways.find((x) => x.value === how)?.not?.(s) ?? gone),
    act(s, { how }, ctx) {
      byThis(s, ctx);
      const way = ways.find((x) => x.value === how)!;
      done(s, ctx, way.value);
      return way.act(s, ctx, (x) => out(s, ctx, x));
    },
  }];
}));

const last = (how: string, say: Telling): Telling => is('last', how, say);
/** For as long as they are at this with what they put up. */
export const works = (least: number, most: number, say: Telling): Telling => when(({ built }) => Number(built ?? 0) >= least && Number(built ?? 0) <= most, say);

export const guestTales: Readonly<Record<string, TaleSpec<Ember>>> = {
  // They come to whoever has had a candle before as to an old address.
  'moth-again': { many: 'moths', say: [
    () => 'A moth has come in, and has flown to the candle without looking round. Somebody has told it the way.',
    () => 'There is a moth. It goes round the flame the other way than they used to, and thinks that you do not notice.',
    () => 'A moth sits down on your sleeve first, as if it had to report to somebody.',
    last('catch', () => 'The moth flies to the door, to see who has the place, and only then to the light.'),
    last('wave', () => 'The moth has waited until your hand was down again.'),
    last('let', () => 'Here comes a moth. They must have a very bad opinion of this candle by now, or a very good one.'),
  ] },
  'thief-again': { many: 'thieves in the candle', say: [
    () => 'There is a thief in the candle. You know its kind, and it knows yours, and it goes about it slowly.',
    () => 'A crumb of the wick has gone its own way again. It has the same walk as all of them.',
    () => 'Down the side of the candle something glows that had no business there in any life so far.',
    last('join', () => 'A thief has gone into the candle, and holds out something that looks like a letter of recommendation.'),
    last('pick', () => 'A thief again. This one has rubbed itself with tallow, so as to be harder to hold.'),
  ] },
  'fox-again': { many: 'visits of the fox', say: [
    () => 'The fox is on the wall. It has got a little grey round the ears since the last wall.',
    () => 'Somebody goes along the wall who knows where the hens are in every village.',
    () => 'The fox has sat down where the light is best, and looks at your hands.',
    last('dog', () => 'The fox has come back, and has brought a stick, in case it is a real one.'),
    last('small', () => 'The fox lies on its back at the end of the wall. It wants to see the small dog again.'),
    last('dark', () => 'The fox has come with its eyes shut, to be used to it already.'),
  ] },
  moth: { many: 'moths', say: [
    () => 'There is a moth. It has come a long way for this, and now that it is here it cannot find the way in.',
    () => 'A moth goes round the flame, as if somebody had told it to wait outside.',
    () => 'Something soft has flown against your cheek, said nothing, and gone on to the candle.',
    last('let', () => 'Another moth. It has heard about the light from the last one, who had left out how it ended.'),
    last('catch', () => 'This moth has looked at the door first, and at who is sitting in it. Then it has come to the candle all the same.'),
    last('doorway', () => 'It is the moth from the door. It has come to see whether you have learnt anything.'),
    last('wave', () => 'It is the moth that you have waved away, or one who has been told about you.'),
    has('winter', () => 'A moth, in the middle of winter. Somebody must have kept it in a drawer.'),
    has('two', () => 'The moth flies from the one flame to the other, and cannot make up its mind which of them is the real one.'),
    works(3, 5, () => 'On the wall a moth is as large as the village. Somebody has gone up the ladder to have a word with it.'),
    from(8, () => 'You could not say any more how many moths that makes. They could not, either.'),
  ] },
  caught: { many: 'moths in the crack of the door', say: [
    () => 'You carry it to the door in your hand. It fits into the crack that the draughts come in by, and stays there with its wings spread.',
    () => 'It beats against your hand all the way to the door, very softly, and sits down in the crack as if it had been looking for that.',
    () => 'One more for the door. It turns round twice, like a dog, and stops up the draught.',
    from(4, () => 'There is a row of small grey shapes along the door by now. Whatever wants to come in has to read all of it first.'),
  ] },
  doorway: { bad: true, many: 'times that you went to the door just as a draught came in by it', say: [
    () => 'You were at the door with a moth in your hand when the draught arrived. It has thanked you for opening. It is dark.',
    () => 'The air was moving already, and you have opened the door to it on account of a moth. It has gone straight to the candle.',
    () => 'Two of them wanted to use the door. The moth is back in the room, and so is the dark.',
  ] },
  waved: { many: 'moths that were sent away', say: [
    () => 'You wave it away, and the hand stays there, round the flame, and has forgotten what else it was going to do.',
    () => 'Off it goes. It is going to say that it had only wanted to look.',
    () => 'It has understood you, and sits on the ceiling now, with its back to the light.',
    has('moving', () => 'You wave, the moth goes, and the draught that was on its way goes along with it. Nobody can say which of them took the other.'),
  ] },
  soot: { better: 'fewer', many: 'moths that found the way in', say: [
    () => 'The moth has found the way in. The wick is a little longer for it.',
    () => 'It flew straight into the light. It had always said that it would.',
    () => 'There was a small sound, like somebody turning over a page. There is no moth any more.',
  ] },
  singed: { bad: true, many: 'moths that took the light with them', say: [
    () => 'The moth went in, and there was more moth than flame.',
    () => 'It had wanted the light so much that now there is none.',
    () => 'You had a small flame and a large moth. You have neither now.',
  ] },
  thief: { many: 'thieves in the candle', say: [
    () => 'There is a thief in the candle: a crumb of the wick, that burns its own way down the side. They take the tallow, and leave the light.',
    () => 'A thief again. It has gone in on the side on which you were not looking.',
    () => 'Something is glowing in the tallow beside the wick, and keeps very still while you look at it.',
    has('full', () => 'A thief is in the candle. With a dish as full as that it was a matter of time.'),
    has('poor', () => 'The thief in the candle has seen how little there is left, and seems to be thinking of putting something back.'),
    last('join', () => 'Here is the next thief. Word has got round that there are places at the wick.'),
    last('pick', () => 'This thief has grown up with the story of how you took the last one out by its ear.'),
    last('let', () => 'A thief is at the candle. It has not even brought a sack, since the last one told it that nobody minds.'),
  ] },
  picked: { many: 'thieves who were taken out', say: [
    () => 'You have it between two fingers. It goes on glowing on the edge of the dish for a while, out of principle.',
    () => 'Out it comes. Your fingers smell of supper.',
    has('cut', () => 'You take the thief out, and the burnt end of the wick comes along to give evidence.'),
    has('cut', () => 'It has been taken out, and has named somebody: the wick is a good deal shorter now, and burns better.'),
  ] },
  joined: { many: 'thieves with a place at the wick', say: [
    () => 'You push it up to the wick, where there is room for one more. It burns like somebody who has never been asked to, and eats like that as well.',
    () => 'It is honest work now. It has not been so bright in here for a long time, and you can watch the dish go down.',
    () => 'There are two of them at the wick, and each is trying to be the better flame. It will not last, and neither will the tallow.',
    has('full', () => 'There was too much in the dish, and now somebody eats it and gives light for it. Nobody has ever put it to them like that.'),
  ] },
  stolen: { many: 'thieves who got away', say: [
    () => 'The thief has got down the side with what it could carry. There is a groove where it went.',
    () => 'It has reached the dish and is gone. The candle has not mentioned it.',
    from(4, () => 'So many have gone down that side by now that there are steps.'),
  ] },
  robbed: { bad: true, many: 'thieves who took everything', say: [
    () => 'There was not enough in the dish for two. The thief has taken the rest, and the light as well.',
    () => 'The dish was half empty, and you have asked a thief to supper.',
    () => 'It ate, it shone, it was over. Somebody might have looked into the dish first.',
  ] },
  fox: { many: 'visits of the fox', say: [
    () => 'Something is standing at the end of the wall, beside the last house. It has ears. Nothing in this room has ears like that.',
    () => 'Along the wall somebody goes very slowly, as one goes past a kitchen. It is the fox.',
    () => 'The hens on the wall have all stopped talking at once. There is a fox.',
    last('let', () => 'It is the fox. It has come to say that the last one was very good.'),
    last('dog', () => 'The fox is back. It has put one ear round the corner first, and then the other.'),
    last('small', () => 'The fox is looking for that little dog. It seems to have brought it something.'),
    last('dark', () => 'The fox has come early. The last time it was suddenly night, and it has taken that personally.'),
    works(3, 5, () => 'The fox sits down before what they are putting up, and looks at it for a long time. It is the only one there who seems to know what it is.'),
    works(6, 7, () => 'The fox has walked once round what they have put up, and has sniffed at it. It does not smell of hens.'),
  ] },
  dog: { many: 'dogs on the wall', say: [
    () => 'You hold up your hand, and there is a dog on the wall, as tall as three houses. The fox has remembered something. There is a light in every window.',
    () => 'It only has one ear, because of your thumb. It is enough. The fox is gone, and they have lit whatever they have, to see it better.',
    () => 'The dog opens its mouth. In here nobody hears anything, and down there the windows light up from one end to the other.',
    from(3, () => 'They have given the dog a name, and have put out a bowl for it. The fox has seen how large the bowl is.'),
    has('two', () => 'With two flames it is two dogs. The fox has left in both directions.'),
  ] },
  thumb: { bad: true, many: 'dogs that were too small', say: [
    () => 'It was meant to be a dog. By so low a flame it was more of a thumb. The fox has taken a hen, and left the door open.',
    () => 'A very small dog. The fox has let it sniff at its paw. There is a hen missing, and nobody has shut the door.',
    () => 'You hold up your hand, and the flame is too low to make much of it. The hens have put more hope in you than that.',
  ] },
  known: { stale: true, bad: true, many: 'dogs that the fox has seen through', say: [
    () => 'The fox has sat down before your dog, and has waited for it to blink. It has seen that dog too often. There is a hen missing, and a door is open.',
    () => 'The fox has walked through your dog. It might be as well to think of something else for once.',
    () => 'It is the same dog as always, with the same ear. The fox has nodded to it, and has gone on to the hens.',
  ] },
  dusk: { many: 'nights that you made with one hand', say: [
    () => 'You hold your hand before the flame, and it is night on the wall. They have all bolted their doors. The fox stands in the street, and so will the next draught.',
    () => 'It gets dark down there, all at once. They know what one does then. You can hear the bolts, one after the other.',
    () => 'Night, for as long as you can hold up your arm. After that the doors stay shut. Somebody in there is counting the hens.',
    has('windows', () => 'You put out all their windows with one hand. The doors shut by themselves.'),
  ] },
  hen: { better: 'fewer', many: 'hens that went with the fox', say: [
    () => 'The fox has gone, and so has a hen. It has left the door open, for the next time.',
    () => 'There is a hen less on the wall, and a door that nobody has shut. The draught knows that door.',
    from(4, () => 'One more hen. Where they get them from nobody down there can say, and the fox has never asked.'),
  ] },
  barred: { many: 'draughts that did not get in', say: [
    () => 'There was to be a draught. It has got as far as the door.',
    () => 'Something has tried the handle, and has gone to see whether there is another house.',
  ] },
};
