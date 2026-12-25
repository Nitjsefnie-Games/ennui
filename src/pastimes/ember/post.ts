import type { Ctx, DeedSpec, Life, SignalSpec, TaleSpec, Tick } from '../../core/types.ts';
import { busyElsewhere, savesForTwo } from '../gifts.ts';
import { isLost } from './box.ts';
import type { Ember } from './rules.ts';
import { tell } from './tongue.ts';

/**
 * Whoever wrote the letter that has lain in the box all this time writes again. To open both takes a great deal of ennui, once and for all lives. After that there is somebody who writes, and who brings the next time whatever they were
 * asked for. They have only gone to get matches.
 */
export type Errand = 'matches' | 'felt' | 'salt' | 'mirror';
export interface Post {
  /** Seconds of company when something was pushed under the door for the first time in this life, or -1, and those since anything else that takes a great deal was settled. */
  open: number;
  rest: number;
  /** Somebody has said that they will open it, and what it takes is put by. */
  put: boolean;
  /** It has been opened, in this life or in one before. */
  read: boolean;
  /** How many have come since, in all lives, and how many of them told of nothing but the matches. */
  n: number;
  far: number;
  /** What they have been asked for in the last answer, and when, or '' while a letter waits for one. */
  asked: Errand | '';
  when: Tick;
  /** What came with the last letter, and is there until the next. */
  has: Errand | '';
  /** Of those who bring tallow, whether the next one takes it that nobody is at home. */
  deaf: boolean;
}
export const noPost = (): Post => ({ open: -1, rest: 0, put: false, read: false, n: 0, far: 0, asked: '', when: 0, has: '', deaf: false });

/** What it takes to open them. */
export const OPENS = 90;
/** Seconds of company after the pouring of the next candle, and since anything else that takes a great deal was settled, before the first one comes, and for how long others wait with theirs after that. */
const [FROM, PAUSE, POLITE] = [900, 300, 900];
/** For so long the ink is wet. */
const DRIES = 420;
/** Seconds of company in a later life before they have found out where somebody lives now. */
const MOVED = 600;
/** Seconds from an answer to the next letter, for whoever is there by then. */
const WALK = 2700;
/** What a mirror adds to a flame. */
const SHINES = 100;

/** Whether there is a letter that nobody has opened. */
export const sealed = ({ post }: Ember): boolean => post.open >= 0 && !post.read;
/** Seconds of company until it is dry. */
export const driesIn = (s: Ember): number => Math.max(0, s.post.open + DRIES - s.said.company);
export const isWet = (s: Ember): boolean => driesIn(s) > 0;
/** Whether one waits for an answer. */
export const answerable = ({ post }: Ember): boolean => post.read && post.open >= 0 && post.asked === '';
export const pushes = (s: Ember): boolean => sealed(s) && !s.post.put && s.said.company - s.post.open < POLITE;
/** What no habit touches. */
export const stamped = (s: Ember): number => (sealed(s) && s.post.put ? OPENS : 0);
/** Whether there will be one, for all that is known. */
export const willCome = (s: Ember): boolean => s.post.open < 0 && !s.post.read && !isLost(s);
/** Seconds of company until it is there, if nothing else that takes as much comes between. */
export const comesIn = (s: Ember): number => Math.max(FROM - s.end.sat, PAUSE - s.post.rest);
export const sent = ({ post }: Ember, what: Errand): boolean => post.has === what;
/** What a mirror behind it does for a flame. */
export const doubled = (s: Ember, tall: number): number => (sent(s, 'mirror') ? Math.min(1000, tall + SHINES) : tall);
/** Whether whoever stands at the door with tallow goes home again. */
export function muffled(s: Ember): boolean {
  if (!sent(s, 'felt')) return false;
  s.post.deaf = !s.post.deaf;
  return s.post.deaf;
}

const LAST = 6;
/** The next one has come, with whatever they had been asked for. */
function arrives(s: Ember, ctx: Ctx) {
  const { post } = s;
  const [what, moved] = [post.asked, post.open < 0];
  Object.assign(post, { open: moved ? s.said.company : post.open, n: post.n + 1, has: what, asked: '' });
  if (moved) ctx.tell('letter-moved', 14);
  else if (what !== 'matches') tell(s, ctx, `letter-${what}`, 14);
  else if (++post.far <= LAST) ctx.tell(`letter-far-${post.far}`, 14);
  else tell(s, ctx, 'letter-on', 14);
  ctx.signal('letter');
}
/** One more beat with somebody there. */
export function delivers(s: Ember, ctx: Ctx, ticks: number): void {
  const { post } = s;
  if (post.read) {
    if (post.open < 0 ? s.said.company >= MOVED && s.met.people : post.asked !== '' && ctx.now - post.when >= WALK) arrives(s, ctx);
    return;
  }
  // The other letter lies in the box, or everybody knows by now what it said.
  if (post.open >= 0 || s.kind === '' || s.end.sat < FROM || s.box.open < 0 || isLost(s)) return;
  post.rest = busyElsewhere(ctx, 'ending') ? 0 : post.rest + ticks;
  if (savesForTwo(ctx, 'kept') || post.rest < PAUSE) return;
  post.open = s.said.company;
  ctx.tell('letter-comes', 14, s.box.burnt.includes('letter') ? { burnt: 1 } : {});
}

/** What can be asked for, as it is said and with what anybody could guess of it. */
export const ERRANDS: Readonly<Record<Errand, { say: string; note: string }>> = {
  matches: { say: 'Only the matches', note: 'They would have to go on to the next place for those. They would write how it was.' },
  felt: { say: 'Something for under the door', note: 'A strip of felt. No draught would be more than a gust. Every second one who brings tallow would knock, and hear nothing, and go home again.' },
  salt: { say: 'Salt, for the tallow', note: 'It would last twice as long. It would spit as well, and nobody comes to look at a light that spits: no moth, no thief and no fox.' },
  mirror: { say: 'A mirror', note: 'Behind the flame there would be another one, and more light. The draughts would see themselves in it, and come more often.' },
};
const ALL = Object.keys(ERRANDS) as Errand[];
const LETTER = [{ value: 'letter', say: 'the letter under the door' }];
const NONE: typeof LETTER = [];

/** What waits here for an answer, for whoever is elsewhere. */
export const waitsHere = (s: Ember) => (answerable(s) ? [{ key: `letter ${s.post.n}`, say: 'A letter has come', want: 'answer' }] : []);
export const postSignals: Readonly<Record<string, SignalSpec<Ember>>> = {
  letter: { say: 'a letter has come', once: true, quiet: true },
};
export const postDeeds: Readonly<Record<string, DeedSpec<Ember>>> = {
  ...Object.fromEntries(([['keep', 'say that you will open {what}', true], ['leave', 'say that nobody is going to open {what} yet', false]] as const).map(([key, say, put]): [string, DeedSpec<Ember>] => {
    const open = (s: Ember) => sealed(s) && s.post.put !== put;
    return [key, {
      say, handOnly: true, light: true, needs: sealed,
      slots: [{ name: 'what', options: (s) => (open(s) ? LETTER : NONE) }],
      can: (s, { what }) => open(s) && what === 'letter',
      act(s, _, ctx) {
        s.post.put = put;
        ctx.tell(put ? 'letter-kept' : 'letter-left', 9, !put && s.box.burnt.includes('letter') ? { burnt: 1 } : {});
        return true;
      },
    }];
  })),
  open: {
    say: 'open {what}', handOnly: true, light: true, needs: sealed,
    costs: () => `${OPENS} ennui`,
    slots: [{ name: 'what', options: (s) => (sealed(s) ? LETTER : NONE) }],
    can: (s, { what }, ctx) => sealed(s) && !isWet(s) && what === 'letter' && ctx.ennui >= OPENS,
    act(s, _, ctx) {
      ctx.spend(OPENS, 'to open a letter');
      Object.assign(s.post, { put: false, read: true });
      ctx.first('rule', 'letters');
      ctx.tell('letter-open', 16, s.box.burnt.includes('letter') ? { burnt: 1 } : {});
      ctx.signal('letter');
      return true;
    },
  },
  write: {
    say: 'write back: {what}', answers: 'letter', light: true, needs: (s) => s.post.read,
    chore: 'writing back', called: ({ what }) => { const it = ERRANDS[what as Errand]; return `write back${it ? `: ${it.say.toLowerCase()}` : ''}`; },
    slots: [{ name: 'what', options: (s, forHabit) => (forHabit || answerable(s) ? ALL.map((value) => ({ value, say: ERRANDS[value].say.toLowerCase() })) : []) }],
    fits: (_, { what }) => [`what=${what}`],
    can: (s, { what }) => answerable(s) && what! in ERRANDS,
    because: (s) => (s.post.read ? 'no letter was waiting for an answer' : 'nobody had written yet'),
    comes: () => ['letter-felt', 'letter-salt', 'letter-mirror', 'letter-on', ...Array.from({ length: LAST }, (_, i) => `letter-far-${i + 1}`)],
    act(s, { what }, ctx) {
      Object.assign(s.post, { asked: what, when: ctx.now });
      tell(s, ctx, 'written', 9);
      return true;
    },
  },
};
/** What somebody who writes takes along from one life to the next: that there is somebody to write to. */
export const letters = ({ post: { read, n, far } }: Ember) => (read ? [{ kind: 'thing' as const, key: 'letters', say: 'whoever writes to you', more: 'Whoever writes to you will find out where you live.', data: { n, far } }] : []);
export function takeLetters(s: Ember, data: unknown): void { Object.assign(s.post, { read: true, ...(data as Pick<Post, 'n' | 'far'>) }); }

/** What came of it overnight. */
export const byPost = (left: Life, life: Life): string => {
  const of = (x: Life) => (x.pastimes.ember!.s as Ember).post;
  return of(life).n > of(left).n || (of(life).asked !== '' && life.now - of(life).when >= WALK) ? 'There is a letter under your door, in a hand that you know.' : '';
};

const waits = { stays: answerable };
export const postTales: Readonly<Record<string, TaleSpec<Ember>>> = {
  'letter-comes': { stays: sealed, say: [(d) => (d.burnt
    ? 'Something has been pushed under your door. It is a letter, and you know that hand: you have burnt something in it. The ink is still wet.'
    : 'Something has been pushed under your door. It is a letter, in the same hand as the one in your box that you have never opened. The ink is still wet. One would have to read the old one first.')] },
  'letter-kept': { say: [() => 'You have put it on the table, against the candle, where you cannot help seeing it. You will open it. You have said so aloud.'] },
  'letter-left': { say: [(d) => (d.burnt ? 'You have laid it face down. You know how the last one ended that you did not open.' : 'You have laid it face down. That makes two that you have not opened.')] },
  'letter-open': { so: answerable, say: [(d) => (d.burnt
    ? 'You know what the old one said. Under that somebody has written, only just now: “They had none here. I am trying the next place. Do we need anything else?” There is room below it for an answer.'
    : 'The old one says: “I have only gone to get matches.” That is all of it, and it is three hundred years old. The new one says: “They had none here. I am trying the next place. Do we need anything else?” There is room below that for an answer.')] },
  written: { say: [
    () => 'The answer is back under the door. A moment later it was gone, and nobody had been on the stairs.',
    () => 'It is under the door, and then it is not. Nobody has thought of asking how they were.',
    () => 'The answer has been pushed back under the door, slowly, in case there was a hand on the other side.',
  ] },
  'letter-far-1': { ...waits, say: [() => 'A letter. “They do have matches here, but only for people who have a light already. I did not like to argue. I am trying the next place. Do we need anything else?”'] },
  'letter-far-2': { ...waits, say: [() => 'A letter, with sand in it. “I have asked for matches at the sea. They looked at me, and then at the sea. I am going on. Do we need anything else?”'] },
  'letter-far-3': { ...waits, say: [() => 'A letter. “I had them in my hand. I had come out without my purse. I would have had to go back for it, and you would have asked. Do we need anything else?”'] },
  'letter-far-4': { ...waits, say: [() => 'A letter, very crumpled. “I have got them. It is raining. I am trying the next place. Do we need anything else?”'] },
  'letter-far-5': { ...waits, say: [() => 'A letter. “From up here one can see a light, a long way off. It has not gone out all night. Somebody must be sitting up with it. I thought of asking them for matches. Do we need anything else?”'] },
  'letter-far-6': { ...waits, say: [() => 'A letter. It is not even folded. “I was at your door. I had my hand up to knock. Then I remembered that I still had not got the matches. Do we need anything else?”'] },
  'letter-on': { ...waits, say: [
    () => 'A letter. “They sell them singly here, and there was a queue. When it was my turn it was the last one, and there was somebody behind me with a child. Do we need anything else?”',
    () => 'A letter. “They have never heard of matches here. I have told them. They were very taken with it. They have gone to get some. Do we need anything else?”',
    () => 'A letter. “I had a box, a full one. I struck one to see the way, and then one to see how many were left. Do we need anything else?”',
    () => 'A letter. “Somebody here has a lighter. I did not know where to look. Do we need anything else?”',
    () => 'A letter. “I have asked the way to the next place, and they told me the way to yours. I said that I was not quite ready. Do we need anything else?”',
  ] },
  'letter-felt': { ...waits, say: [
    () => 'A letter, with a strip of felt round it. “No matches here. This goes under the door. I have tried it from the outside, and one cannot hear a thing. Do we need anything else?”',
    () => 'A strip of felt, with a letter pinned to it. “It is off a billiard table. They were not using that end. No matches. Do we need anything else?”',
  ] },
  'letter-salt': { ...waits, say: [
    () => 'A letter, and a twist of salt. “They had this instead. They said that it keeps things from going off. I said that it was the opposite I was after. Do we need anything else?”',
    () => 'A twist of salt, and a letter. “They have a whole sea of it here, and not one dry match. Do we need anything else?”',
  ] },
  'letter-mirror': { ...waits, say: [
    () => 'A letter, and a small mirror, wrapped in a sock. “I looked older in it than I had expected. You will not have changed. No matches. Do we need anything else?”',
    () => 'A mirror, and a letter. “Put it behind the candle. Then there are two of them, and one of them has nobody to look after it but you. Do we need anything else?”',
  ] },
  'letter-moved': { ...waits, say: [() => 'Something has been pushed under your door. “You have moved,” it says. “It took me a while to find out where. Do not get up. I still have not got the matches. Do we need anything else?”'] },
};
