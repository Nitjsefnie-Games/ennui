import type { Ctx, DeedSpec, TaleSpec } from '../../core/types.ts';
import { busyElsewhere, savesForTwo } from '../gifts.ts';
import { freshly, type Kind } from './kinds.ts';
import type { Ember } from './rules.ts';

/**
 * How a candle ends. Nobody has ever let one: it takes as much ennui as there is candle to sit there and do nothing. Whoever has seen it pours the next one, and says what
 * kind it is going to be. That is said once in a life, and it burns by other rules from then on.
 */
export interface End {
  /** Seconds of company: until it is thought of, and then since the next one was poured. */
  sat: number;
  /** Seconds of company since anything else that takes a great deal was settled, and then since it was thought of. */
  rest: number;
  /** When it was thought of, or 0. */
  open: number;
  /** There is a scratch in it: somebody has said that they will watch it, and what it takes from there is put by. */
  put: boolean;
  /** What all of it takes, once there is a scratch, and how many parts of it have been watched. */
  takes: number;
  told: number;
  /** When somebody last watched, or poured the next one. */
  at: number;
}

const LEAST = 45;
export const MOST = 60;
/** The dish at its fullest. */
const FULL = 1000;
/** Seconds of company before anybody thinks of it, and for how long it lets other such things be settled first. */
const FROM = 3900;
/** Whoever has finished this in a life before begins so much further on. */
export const AHEAD = 900;
export const POLITE = 1500;
const PAUSE = 480;
/** Seconds without anybody about after which there is no company. */
export const COMPANY = 60;
/** For so long after the last of it somebody is taken to be watching still. */
const WATCHING = 150;
/** Seconds of company after which there is something to be seen of the next one. */
const AFTER = 600;

export const noEnd = (sat = 0): End => ({ sat, rest: 0, open: 0, put: false, takes: 0, told: 0, at: 0 });
/** Somebody who was here before anybody could think of it does not wait for long. */
export const lateEnd = (now: number): End => noEnd(Math.min(now, FROM - PAUSE));

interface Part {
  /** How much of it is left. */
  left: string;
  say: string;
  /** What somebody does who has seen so much of it. */
  yes: string;
}
export const WATCHED: readonly Part[] = [
  { left: 'It is as tall as it has always been.', yes: 'Do nothing', say: 'You take your hands away. It waits for them, out of habit. A drop runs down the side, and nobody catches it. Behind you one of your habits clears its throat, and is not asked.' },
  { left: 'Three quarters of it are left.', yes: 'Do nothing', say: 'The wick gets long and smokes, and you let it. Something in your hand moves by itself, as if there were scissors in it. You take hold of that hand with the other one.' },
  { left: 'Half of it is left.', yes: 'Go on doing nothing', say: 'On the wall the roofs have begun to grow. They grow as the candle gets shorter, and nobody down there has ever seen that. Somebody is holding on to their chair, in case.' },
  { left: 'There is less of it than you thought.', yes: 'Nothing', say: 'They have all moved their chairs closer. Somebody says that it is always like this in autumn. Nobody can remember that, and they all agree.' },
  { left: 'A finger’s width is left.', yes: 'Still nothing', say: 'The shadows have reached the ceiling, and bend. It goes faster than you had thought, and then slower. You notice that you have been breathing very quietly, so that it will not have been you.' },
  { left: 'There is a wick, and a puddle.', yes: 'Keep still', say: 'It lies down in what is left of it, and is blue, and very small. It goes out. It had not gone out. On the wall a whole village is holding its hands round nothing at all, to keep the draught off.' },
  { left: 'It is dark.', yes: 'Pour the next one', say: 'It ends without a sound. There must be some smoke, and nobody can see it. You had expected something. You go on sitting there for a while, in case that was not it.' },
];
export const PARTS = WATCHED.length;

/** Whether it can be watched, or has been, and the next one is not poured yet. */
export const ending = (s: Ember): boolean => s.end.open > 0 && s.kind === '';
/** Whether anybody else had better not ask for such a thing now. Whoever will not settle this for so long, and has not said that they will, is asked all the same. */
export const asks = (s: Ember): boolean => ending(s) && !s.end.put && s.end.rest < POLITE;
/** How far off it is that somebody thinks of it, of a thousand: at the end it is only a matter of what else has to be settled first. */
export const nearing = ({ end }: Ember): number => Math.min(1000, Math.floor((end.sat * 1000) / FROM));
/** Seconds of company until somebody thinks of it, if nothing else that takes as much comes between. */
export const thoughtIn = ({ end }: Ember): number => Math.max(FROM - end.sat, PAUSE - end.rest);
/** What all of it takes: as much as there is candle, up to the scratch if there is one. */
export const whole = ({ end, wax }: Ember): number => (end.put ? end.takes : LEAST + Math.floor((Math.min(FULL, wax) * (MOST - LEAST)) / FULL));
/** How high up the scratch is, as a share of the tallest that it can be. */
export const scratch = ({ end }: Ember): number => (end.takes - LEAST) / (MOST - LEAST);
const upTo = (s: Ember, parts: number): number => Math.floor((whole(s) * parts) / PARTS);
/** What the next of it takes, and all that is still to come. */
export const share = (s: Ember): number => upTo(s, s.end.told + 1) - upTo(s, s.end.told);
export const rest = (s: Ember): number => whole(s) - upTo(s, s.end.told);
/** What no habit touches. */
export const kept = (s: Ember): number => (ending(s) && s.end.put ? rest(s) : 0);
/** Whether somebody sits there and does nothing, and every habit has been told. Nothing that takes time happens to it meanwhile. */
export const watching = (s: Ember, ctx: Pick<Ctx, 'looked' | 'now'>): boolean => ending(s) && s.end.told > 0 && ctx.looked && ctx.now - s.end.at < WATCHING;

/** One more beat with somebody there. */
export function company(s: Ember, ctx: Ctx, ticks: number) {
  const { end } = s;
  end.sat += ticks;
  if (s.kind !== '') {
    if (end.sat >= AFTER && ctx.first('rule', 'poured')) ctx.tell(`after-${s.kind}`, 12);
    return;
  }
  if (end.open > 0) end.rest += ticks;
  // It is watched from the wall as well, and so only once somebody has been seen there.
  if (end.open > 0 || !s.met.people) return;
  // Whoever is asked for something else, or saves for two things, is not asked for this.
  end.rest = busyElsewhere(ctx, 'ending') ? 0 : end.rest + ticks;
  if (savesForTwo(ctx, 'kept') || end.sat < FROM || (end.rest < PAUSE && end.sat < FROM + POLITE)) return;
  [end.open, end.rest] = [ctx.now, 0];
  ctx.tell(ctx.again > 0 ? 'end-again' : 'end', 14);
}

const KINDS: readonly { value: Exclude<Kind, ''>; say: string }[] = [
  { value: 'two', say: 'a candle with two wicks' }, { value: 'bees', say: 'a candle of beeswax' }, { value: 'thick', say: 'a thick candle' }, { value: 'same', say: 'the same candle again' },
];

const CANDLE = [{ value: 'end', say: 'it burn down to its end' }];
/** Mostly there is nothing to choose, and that is asked after everything that happens. */
const NONE: typeof CANDLE = [];
/** Whether there is anything here at all that is not there most of the time: whatever can be done only then asks for this first. */
export const unusual = (s: Ember): boolean => s.looking || s.guests.who !== '' || s.two !== null || ending(s);
export const endDeeds: Readonly<Record<string, DeedSpec<Ember>>> = {
  ...Object.fromEntries(([['scratch', 'say that you will watch {what}', true], ['rub', 'say that nobody is going to watch {what}', false]] as const).map(([key, words, put]): [string, DeedSpec<Ember>] => {
    const open = (s: Ember) => ending(s) && s.end.told === 0 && s.end.put !== put;
    return [key, {
      say: words, handOnly: true, light: true, needs: unusual,
      slots: [{ name: 'what', options: (s) => (open(s) ? CANDLE : NONE) }],
      can: (s, { what }) => open(s) && what === 'end',
      act(s, _, ctx) {
        s.end.takes = put ? whole(s) : 0;
        s.end.put = put;
        ctx.tell(put ? 'scratched' : 'rubbed', 9);
        return true;
      },
    }];
  })),
  watch: {
    say: 'watch {what}', handOnly: true, light: true, needs: unusual,
    costs: (s) => `${share(s)} ennui`,
    slots: [{ name: 'what', options: (s) => (ending(s) && s.end.told < PARTS ? CANDLE : NONE) }],
    // Nobody sits down who could not see it to the end.
    can: (s, { what }, ctx) => ending(s) && s.end.told < PARTS && what === 'end' && ctx.ennui >= (s.end.told === 0 ? rest(s) : share(s)),
    act(s, _, ctx) {
      const { end } = s;
      if (!end.put) Object.assign(end, { takes: whole(s), put: true });
      ctx.spend(share(s), 'to watch a candle and do nothing');
      end.told += 1;
      end.at = ctx.now;
      return true;
    },
  },
  pour: {
    say: 'pour {what}', handOnly: true, light: true, needs: unusual,
    slots: [{ name: 'what', options: (s) => (ending(s) && s.end.told >= PARTS ? KINDS : NONE) }],
    can: (s, { what }) => ending(s) && s.end.told >= PARTS && KINDS.some((x) => x.value === what),
    act(s, { what }, ctx) {
      const kind = what as Exclude<Kind, ''>;
      Object.assign(s, freshly(kind), { lit: true, wax: 700, wick: 300, shield: 0, stale: 0, steady: 0 });
      Object.assign(s.end, { put: false, sat: 0, at: ctx.now });
      if (kind === 'bees') ctx.first('sense', 'calm');
      if (kind === 'thick') ctx.first('sense', 'pool');
      ctx.tell(`poured-${kind}`, 16);
      if (kind !== 'same') ctx.tell('by-its-light', 9);
      return true;
    },
  },
};

export const endTales: Readonly<Record<string, TaleSpec<Ember>>> = {
  end: { so: ending, say: [() => 'Nobody has ever sat down to watch a candle burn to its end. There was always a hand, or a habit, or a draught, or something else to look at. You notice that you could not say how it goes, and that you have the time.'] },
  'end-again': { so: ending, say: [() => 'Nobody here has ever sat down to watch a candle burn to its end. You may have seen it yourself, in some other life. It is not the kind of thing that one could swear to.'] },
  scratched: { say: [() => 'You have scratched a mark into the candle, and said that from there on you will watch it. Your habits have looked at the mark, and then at each other.'] },
  rubbed: { say: [() => 'You have rubbed the mark out with your thumb. The candle has not said anything. It has been burning for longer than you have been putting it off.'] },
  'poured-two': { say: [() => 'You have poured one with two wicks. The flames lean away from each other, like two people on one bench. Each of them is sure that it is the candle.'] },
  'poured-bees': { say: [() => 'You have poured one of beeswax. It smells of a summer that nobody here has been to. Your habits stand round it with their hands behind their backs, and nobody knows for how long.'] },
  'poured-thick': { say: [() => 'You have poured a thick one. It has taken all the tallow that there was, and is looking round for more.'] },
  'poured-same': { say: [() => 'You have poured the same one again. Your habits have looked at it, and then at you, and have gone back to work. Nothing has been said.'] },
  'by-its-light': { say: [() => 'Whatever you go through again from now on when you cannot sleep, you go through by the light of the new one.'] },
  'after-two': { say: [() => 'Everybody on the wall has two shadows now. They have noticed. Each of them says that the other one is not theirs, and has only been following them.'] },
  'after-bees': { say: [() => 'There is a bee in the room. There is no window in the room. It has flown round the flame once, and has gone to tell the others that it was not worth it.'] },
  'after-thick': { say: [() => 'It is so bright on the wall now that they can see their own houses from outside. There was a silence. Then somebody went to get some paint.'] },
  'after-same': { say: [() => 'Somebody on the wall has stopped and looked up, for longer than usual. They know that it is not the same one. They are not going to say anything.'] },
  halved: { bad: true, many: 'times that one of the two wicks was blown out', say: [
    () => 'The draught took one of the two. It had a look at both of them first.',
    () => 'One of the two is out. The other burns as if it had seen this coming.',
    () => 'A draught has put one of them out, and left the other to explain.',
    () => 'One of them is out again. They had been arguing about which of them the draught was for.',
  ] },
  choked: { bad: true, many: 'times that there was air for only one', say: [
    () => 'Your hand was round both of them, and there was air for one.',
    () => 'Two flames breathe for two. In your hand one of them has stopped.',
  ] },
  clipped: { bad: true, many: 'times that you cut both wicks, and one was too short for it', say: [
    () => 'You cut both wicks, and one of them had only just begun.',
    () => 'One cut for two wicks. It was the right length for one of them.',
  ] },
  kindled: { say: [
    () => 'It leans over, and there are two of them again.',
    () => 'One has lit the other. Neither of them mentions it.',
  ] },
  flat: { many: 'draughts that it lay down for', say: [
    () => 'The flame lay down flat, and waited until it was over.',
    () => 'It lay down for a draught and got up again. It says that this is quicker.',
    () => 'Flat, and up again. It has become rather good at it.',
  ] },
  shy: { many: 'times that it was startled by a hand', say: [
    () => 'You put your hand round it, and it ducked. It had nearly forgotten that you were there.',
    () => 'It had only just stopped expecting something from you. Then there was a hand.',
    () => 'It is small again. Nobody had done anything to it for some time, and then somebody did.',
  ] },
  sunk: { bad: true, many: 'times that the wick went under', say: [
    () => 'There was less wick than there was puddle. The puddle has won.',
    () => 'It went under in what it had melted itself. Nobody can say that it was not warned. Nobody has warned it, either.',
    () => 'The wick was cut to below where the tallow stood. It was very tidy, for as long as it lasted.',
  ] },
  catches: { say: [
    () => 'The match takes. So does the wick, in its own time.',
    () => 'It is burning again, or is thinking about it.',
  ] },
};
