import type { Ctx, DeedSpec, TaleData, TaleSpec } from '../../core/types.ts';
import { busyElsewhere, savesForTwo } from '../gifts.ts';
import type { Cipher } from './rules.ts';
import { speak } from './voice.ts';
import { isJoined, isThing, parse, readAs, saySentence, shapeOf, the, wordOf, type Clause, type Sentence, type Sign, type Thing } from './tongue.ts';
import { isBody, lit } from './yard.ts';

/**
 * The eighth line. There has always been room for one more on the wall, and somebody who has only ever read cuts it, sign by sign, with nobody to tell them what it says. Whoever stands at its
 * head sees to it for the rest of the life, for as long as they are there and awake, and feels a little more important every time.
 */
export interface Cut {
  /** Seconds of company in which the chisel could have come, but for something else that was open. */
  sat: number;
  /** Seconds of company since anything else that takes a great deal was settled, then since the chisel came, and in the end since the line was cut. */
  rest: number;
  open: number;
  /** It has been said that it will be done, and what it can take is put by. */
  put: boolean;
  /** The place has been rubbed smooth, and what has been cut into it since, the head first. */
  smooth: boolean;
  row: Sign[];
  at: number;
}
export interface Own {
  row: Sign[];
  /** What it really says, and who really sees to it. */
  says: Sentence;
  keeper: Thing;
  /** How often it has been kept since whoever does it last grew over it. */
  n: number;
  /** Until when the player does not see to it, having been told to sleep, or having done it too often to notice. */
  till: number;
}

/** What it takes to smooth the place, and for each sign. */
const PLACE = 32;
export const EACH = 4;
/** So many signs there is room for after the head, and so many it has to have. */
export const ROOM = 6;
export const DEAREST = PLACE + EACH * (ROOM + 1);
/** Seconds of company in which nothing else is asked for before the chisel comes, and for which others wait with theirs after that. */
const PAUSE = 240;
const POLITE = 1500;
const AFTER = 600;
/** So often somebody keeps it before they have grown by it. */
const PROUD = 5;
/** So often the player does before they no longer notice, and seconds of that, and of a sleep. */
const DULL = 12;
const DULLED = 600;
export const DOZE = 180;

export const noCut = (): Cut => ({ sat: 0, rest: 0, open: 0, put: false, smooth: false, row: [], at: 0 });
/** Whether there is a chisel, and no line yet. */
export const chiselled = (s: Cipher): boolean => s.cut.open > 0 && !s.own;
export const asks = (s: Cipher): boolean => chiselled(s) && !s.cut.put && s.cut.rest < POLITE;
/** What no habit touches: all that it can still take. */
export const chalked = (s: Cipher): number => (chiselled(s) && s.cut.put ? (s.cut.smooth ? EACH * (ROOM + 1 - s.cut.row.length) : DEAREST) : 0);

/** Seconds of company until there is a chisel, if nothing else that takes as much comes between, or nothing where they do not know enough of the language yet. */
export const chiselIn = ({ cut }: Cipher): number | undefined => (cut.sat > 0 ? PAUSE - cut.rest : undefined);
/** Somebody is there for so many seconds more. `far` says whether they know enough of the language to write in it. */
export function sharpens(s: Cipher, ctx: Ctx, ticks: number, far: boolean) {
  const { cut } = s;
  const before = cut.rest;
  if (s.own || cut.open > 0) cut.rest += ticks;
  if (s.own) {
    if (before < AFTER && cut.rest >= AFTER && ctx.first('rule', 'line-after')) ctx.tell(ctx.again > 0 ? 'line-after-again' : 'line-after', 12);
    return;
  }
  if (cut.open > 0 || !far) return;
  cut.sat += ticks;
  // Whoever is asked for something else, or saves for two things, is not asked for this, and whoever will not settle something for long enough is asked all the same.
  cut.rest = busyElsewhere(ctx, 'carving') ? 0 : cut.rest + ticks;
  if (savesForTwo(ctx, 'chalked') || (cut.rest < PAUSE && cut.sat < POLITE)) return;
  Object.assign(cut, { open: ctx.now, rest: 0 });
  ctx.tell(ctx.again > 0 ? 'room-again' : 'room', 14);
}

/** How it stands with whoever is to see to the line. */
export type Office = 'on' | 'asleep' | 'gone' | 'large' | 'away';
export function office(s: Cipher, here: boolean, now = 0): Office {
  const w = s.own!.keeper;
  if (w === 'me') return now < s.own!.till ? 'asleep' : here ? 'on' : 'away';
  if (w === 'stone') return s.shelf.length > 0 ? 'on' : 'gone';
  if (!isBody(w)) return 'gone';
  const it = s.yard[w];
  return it.n === 0 ? 'gone' : !it.awake ? 'asleep' : it.big === 2 ? 'large' : 'on';
}
/** Whether it forbids something. Something that is only named or told to be done forbids nothing. */
export const lawsOf = (own: Own): Clause[] => (own.says.when ? [] : own.says.all.filter((c) => c.not));
/** What is to be done when a stone comes, where it does not say each time what. */
export const plainly = (own: Own): Clause[] => (own.says.when ? [] : own.says.all.filter((c) => !c.not && c.d !== ''));
const idle = (says: Sentence): boolean => !says.when && says.all.every((c) => c.d === '');

/** It has been kept once more. True when whoever does it has grown too large for that. */
export function keeps(s: Cipher, ctx: Ctx): boolean {
  const own = s.own!;
  speak(s, ctx, 'kept-line', s.told['kept-line'] ? 2 : 9, { w: own.keeper });
  s.told['kept-line'] = true;
  own.n += 1;
  if (own.keeper === 'me' && own.n >= DULL) {
    Object.assign(own, { n: 0, till: ctx.now + DULLED });
    ctx.first('failure', 'dulled');
    speak(s, ctx, 'dulled', 7);
  }
  if (!isBody(own.keeper) || own.n < PROUD) return false;
  own.n = 0;
  const it = s.yard[own.keeper];
  it.big = Math.min(2, it.big + 1);
  if (it.big < 2) return false;
  ctx.first('failure', 'grand');
  speak(s, ctx, 'grand', 7, { w: own.keeper });
  ctx.signal('grand', own.keeper);
  return true;
}

export const sayOffice = (s: Cipher, here: boolean, now = 0): string => {
  const { keeper, says } = s.own!;
  const who = the(keeper).replace(/^./, (x) => x.toUpperCase());
  if (idle(says)) return `${keeper === 'me' ? 'You see' : `${who} sees`} to it. There is nothing to see to.`;
  if (keeper === 'me') return office(s, here, now) === 'asleep' ? 'You are to see to it, and are not awake enough for that just now.' : 'You see to it yourself, for as long as you are there.';
  if (keeper === 'stone') return s.shelf.length > 0 ? 'The stones on the shelf see to it.' : 'The stones on the shelf are to see to it, and there are none.';
  return { on: `${who} sees to it.`, away: '', asleep: `${who} is to see to it, and is asleep.`, gone: `${who} is to see to it, and is not there.`, large: `${who} is to see to it, and has become too important for that.` }[office(s, here, now)];
};

/** Whoever has done it in another life is told of it in other words. */
const more = (ctx: Ctx): TaleData => (ctx.again > 0 ? { again: 1 } : {});

const LINE = [{ value: 'line', say: 'a line of your own' }];
export const cutDeeds: Readonly<Record<string, DeedSpec<Cipher>>> = {
  ...Object.fromEntries(([['mark', 'say that you will cut {what} into the wall', true], ['wipe', 'say that nobody is going to cut {what} yet', false]] as const).map(([key, say, put]): [string, DeedSpec<Cipher>] => {
    const open = (s: Cipher) => chiselled(s) && !s.cut.smooth && s.cut.put !== put;
    return [key, {
      say, handOnly: true, light: true,
      slots: [{ name: 'what', options: (s) => (open(s) ? LINE : []) }],
      can: (s, { what }) => open(s) && what === 'line',
      act(s, _, ctx) {
        s.cut.put = put;
        ctx.tell(put ? 'marked' : 'wiped', 9, more(ctx));
        return true;
      },
    }];
  })),
  smooth: {
    say: 'rub the place smooth for {what}', handOnly: true, light: true,
    costs: () => `${PLACE} ennui`,
    slots: [{ name: 'what', options: (s) => (chiselled(s) && !s.cut.smooth ? LINE : []) }],
    // Nobody begins who could not cut the longest line that there is room for.
    can: (s, { what }, ctx) => chiselled(s) && !s.cut.smooth && what === 'line' && ctx.ennui >= DEAREST,
    act(s, _, ctx) {
      ctx.spend(PLACE, 'to smooth a place on the wall');
      Object.assign(s.cut, { smooth: true, put: true, at: ctx.now });
      ctx.first('rule', 'smooth');
      ctx.tell('smoothed', 10, more(ctx));
      return true;
    },
  },
  cut: {
    say: 'cut {sign} into the wall', handOnly: true, light: true,
    costs: () => `${EACH} ennui`,
    slots: [{ name: 'sign', options: (s) => (chiselled(s) && s.cut.smooth && s.cut.row.length <= ROOM ? s.signs.map((x) => ({ value: x, say: shapeOf(x) })) : []) }],
    can: (s, { sign = '' }, ctx) => chiselled(s) && s.cut.smooth && s.cut.row.length <= ROOM && s.signs.includes(sign) && ctx.ennui >= EACH && lit(s.yard),
    act(s, { sign = '' }, ctx) {
      ctx.spend(EACH, 'to cut a sign into the wall');
      s.cut.row.push(sign);
      s.cut.at = ctx.now;
      if (s.cut.row.length === 1) ctx.first('rule', 'headed');
      return true;
    },
  },
  down: {
    say: 'put the chisel down after {what}', handOnly: true, light: true,
    slots: [{ name: 'what', options: (s) => (chiselled(s) && s.cut.row.length > 1 ? LINE : []) }],
    can: (s, { what }) => chiselled(s) && s.cut.row.length > 1 && what === 'line',
    act(s, _, ctx) {
      const [head, ...row] = s.cut.row as [Sign, ...Sign[]];
      const w = wordOf(s.tongue, head);
      const says = parse(row.map((x) => wordOf(s.tongue, x)!), s.tongue);
      // Whatever nobody is called is left to whoever has always done it.
      const keeper = isThing(w) && !isJoined(w) ? w : 'me';
      s.own = { row: s.cut.row, says, keeper, n: 0, till: 0 };
      // Whoever is given an office begins it as everybody does.
      if (isBody(keeper)) s.yard[keeper].big = Math.min(1, s.yard[keeper].big);
      Object.assign(s.cut, { put: false, rest: 0, at: ctx.now });
      const same = s.cut.row.every((x) => readAs(s.gloss, x) === wordOf(s.tongue, x));
      ctx.first('rule', `keeper-${keeper}`);
      ctx.first('sense', 'office');
      ctx.tell(idle(says) ? 'cut-idle' : !same ? 'cut-other' : says.stray.length > 0 ? 'cut-stray' : 'cut-line', 16, { line: saySentence(says), ...more(ctx) });
      ctx.tell(!isThing(w) ? 'sworn-nobody' : isBody(keeper) && s.yard[keeper].n === 0 ? 'sworn-absent' : `sworn-${keeper}`, 15, { w: keeper, ...more(ctx) });
      return same;
    },
  },
};

const said = (text: string, again = text): TaleSpec => ({ say: [(d) => (d.again ? again : text)] });
const open = (text: string): TaleSpec<Cipher> => ({ ...said(text), so: chiselled });
export const cutTales: Readonly<Record<string, TaleSpec<Cipher>>> = {
  room: open('Below the last line there is room for one more. It has always been there, at about the height at which you would write. A chisel comes through the slot, with the handle towards you.'),
  'room-again': open('A chisel comes through the slot, with the handle towards you. It is not a new one. Somebody has worn it down, just where you would hold it.'),
  marked: said('You have drawn a chalk line across the smooth part of the wall, to write on. It has become quiet behind it, as it does where somebody finds out that they are not the only one who writes.', 'You have drawn a chalk line across the smooth part of the wall. Your hand knew how long it had to be.'),
  wiped: said('You have wiped the chalk off with your sleeve. Behind the wall somebody has let out their breath.'),
  smoothed: said('You rub the place smooth. There was something there already, cut very lightly, and rubbed out by somebody with as much patience as you. You blow the dust away, and then you will never know.', 'You rub the place smooth. Before that you have looked whether there was anything there. There was. You have not read it, so as to be fair to it.'),
  'cut-line': { say: [(d) => `You put the chisel down and read it out. “${d.line}” ${d.again ? 'It is going to be here for longer than you are. There may be others like it, on other walls.' : 'So that is what it says. It is only now that you notice that you had been holding your breath.'}`] },
  'cut-stray': { say: [(d) => `You put the chisel down and read it out. “${d.line}” One sign is left over. ${d.again ? 'Somebody is going to stand here one day and wonder about it, and it is going to be you.' : 'It leans on nothing, and it is going to do that for a very long time.'}`] },
  'cut-other': { say: [(d) => (d.again ? `You put the chisel down and read it out, and the yard has read it as well. “${d.line}” You had something else in mind. The wall has this.` : `You put the chisel down and read it out, and look at what the yard makes of it. “${d.line}” That is not what you meant. It is very well cut.`)] },
  'cut-idle': said('You put the chisel down and read it out. Everybody waits for the rest of it. There is nothing in it that anybody could do. It is going to be there for a very long time.', 'You put the chisel down and read it out. It has a beginning. They all go on looking at you, politely.'),
  'sworn-cat': said('It is the cat that is to see to it. The cat has read it, and has not said that it will. It has sat down in front of it, so that nobody else can.', 'It is the cat that is to see to it. It has heard. It has shut one eye, so as to have the other one for that.'),
  'sworn-bird': said('It is the bird that is to see to it. It knows it by heart already, and says it over to itself, and to everybody.', 'It is the bird that is to see to it. It has asked whether there is a tune to it, and has then made one.'),
  'sworn-tree': said('It is the tree that is to see to it. It is not going anywhere, says the tree. It has never sounded so pleased about that.', 'It is the tree that is to see to it. It has begun to nod.'),
  'sworn-fire': said('It is the fire that is to see to it. It has read it by its own light, twice. It says that it can be relied on absolutely, for as long as it is burning.', 'It is the fire that is to see to it. It is all for it. It is usually all for things.'),
  'sworn-water': said('It is the water that is to see to it. The water has said yes at once. It says yes to everything, and then it looks for the lowest place.', 'It is the water that is to see to it. It has said the last word of it several times over, and lies very still.'),
  'sworn-wind': said('It is the wind that is to see to it. It has read it in passing, and is telling everybody. It is going to be seen to, and there is going to be a draught.', 'It is the wind that is to see to it. It had gone before you had finished, and has come back for the end.'),
  'sworn-door': said('It is the door that is to see to it. As long as it stands open, says the door. Up to now nobody has asked it for anything but to be shut.', 'It is the door that is to see to it. It has opened a little further, to have it read out again.'),
  'sworn-moon': said('It is the moon that is to see to it. It is used to people who look up and expect something.', 'It is the moon that is to see to it. It will be looking in, it says.'),
  'sworn-stone': said('It is the stones that are to see to it. As long as there is one on the shelf it will be done. They have never been in a hurry.', 'It is the stones that are to see to it, as long as one of them lies on the shelf. They have taken it as read.'),
  'sworn-me': said('It is addressed to you, like all the others. That makes eight. It will be seen to for as long as you are there to do it.', 'It is addressed to you. You had nodded before you knew it. It will be seen to for as long as you are there.'),
  'sworn-absent': { say: [(d) => (d.again ? `It is ${the(d.w as Thing)} that is to see to it. Somebody will have to tell it, once it is back.` : `It is ${the(d.w as Thing)} that is to see to it, and ${the(d.w as Thing)} is not here. They have all looked at the place where it would be. Nobody likes to say anything.`)] },
  'sworn-nobody': said('Nobody is called what stands at the head of it. They have all looked at one another, and then at you. So it is you who sees to it, as with the other seven.', 'Nobody is called what stands at the head of it. It is quiet for a moment, and then you hear yourself say that you will do it.'),
  'kept-line': { better: 'more', many: 'times that somebody kept the line on the wall', say: [
    (d) => (d.w === 'me' ? 'You have seen to it. It is on the wall, and you wrote it, and you did it before you had thought of either.' : `It is on the wall, and ${the(d.w as Thing)} has seen to it. It looks round to find out who has noticed.`),
    (d) => (d.w === 'me' ? 'You have seen to that. It says so on the wall.' : `Seen to, by ${the(d.w as Thing)}. It stood up for it.`),
  ] },
  grand: { bad: true, many: 'times that somebody was too important for the line on the wall', say: [
    (d) => `${cap(the(d.w as Thing))} has seen to so much by now that it no longer sees to anything. It is of the opinion that there ought to be somebody for that.`,
    (d) => `${cap(the(d.w as Thing))} has become too important to keep the line on the wall. It is very much in favour of its being kept.`,
  ] },
  dulled: { bad: true, many: 'times that you no longer noticed the line on the wall', say: [() => 'You have seen to it so often that you no longer notice when you do. So for a while you do not.'] },
  guarded: { say: [
    (d) => `Below the sixth line the wall looks smooth. It might not, by the moon alone. But the fire is not going out: it says on the wall that it is not to, in your hand, and ${d.w === 'me' ? 'you are' : `${the(d.w as Thing)} is`} seeing to that.`,
    (d) => `There is one line that you cannot read by this light, and one that sees to it that there is no other. The second one is yours. ${d.w === 'me' ? 'You are' : `${cap(the(d.w as Thing))} is`} wide awake.`,
  ] },
  'line-after': said('Somebody has asked, through the slot, who wrote the last line. It is not a complaint. They would only like to know how it comes to be in their hand.'),
  'line-after-again': said('Nobody behind the wall has asked who wrote the last line. In the night they have cut a small mark after it, as one does with things that have been checked.'),
};
function cap(x: string): string { return x.charAt(0).toUpperCase() + x.slice(1); }
