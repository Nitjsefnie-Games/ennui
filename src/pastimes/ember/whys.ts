import type { Chosen, Ctx, DeedSpec, Habit, Life, TaleData, TaleSpec } from '../../core/types.ts';
import { hears } from '../tongue.ts';
import { justOpened } from './box.ts';
import { ending } from './end.ts';
import type { Ember } from './rules.ts';
import { tell } from './tongue.ts';

/**
 * Those on the wall see what is done to the candle, and never why. Now and then one of them asks what a habit of the player's is for. Whatever they are told they believe for as long as the life lasts, and from then on they do something
 * about it each time that it is done, by a habit or by a hand. So it matters what the player's own habits do, and how often. Where a habit waits for something else later on, they notice, and ask once more.
 */
export type Seen = 'shield' | 'trim' | 'feed' | 'light';
interface Belief {
  value: string;
  say: string;
  /** What would come of it. */
  note: string;
  /** What it is, for a sentence about what else is behind something. */
  does: string;
  act?(s: Ember): void;
}
export interface Whys {
  /** What somebody has asked about and has not been told yet, and whether it has been said on the page. */
  asks: Seen | '';
  said: boolean;
  /** Seconds of company when they were last told something, and how often they have been. */
  at: number;
  n: number;
  /** What they believe of each, and what the habits that did it waited for then. */
  told: Partial<Record<Seen, { is: string; when: string }>>;
  /** Tallow that they have put aside. */
  aside: number;
  /** What they have done something about last, and for how many beats still it is to be seen. */
  last: Seen | '';
  moves: number;
}
export const noWhys = (): Whys => ({ asks: '', said: false, at: 0, n: 0, told: {}, aside: 0, last: '', moves: 0 });

/** Seconds of company before the first of them asks, and between an answer and the next one. */
const [FROM, REST] = [840, 600];
/** Beats for which one sees them do something about it. */
const MOVES = 3;
/** Beats for which they keep their doors shut, their stoves lit, their windows blinking and the stairs free, and longer until the next one comes to the light. */
const [SHUT, STOVES, BLINKS, FREE, AWAY] = [18, 3, 12, 5, 5];
/** What a fire in every stove takes out of the dish. */
const FIRES = 30;
/** Where a dish that gets emptier is called low: once, and once more. */
const LOWS = [300, 120] as const;
/** What they press out of the end of a wick, what they put aside of each spoon, how much of that there can be, and how little of it is no use. */
const [PRESSED, SPARED, STORE, CRUMB] = [50, 50, 500, 100];
/** How long a wick is that burns well at once. */
const TALL = 320;

const lights = (n: number) => (s: Ember) => { s.guests.windows = Math.max(s.guests.windows, n); };
export const BELIEFS: Readonly<Record<Seen, { what: string; lead: string; ways: readonly Belief[] }>> = {
  shield: {
    what: 'your hand', lead: '“It comes out of the dark, and is as large as all of us together. Then it goes again. What is it for?”',
    ways: [
      { value: 'draught', say: 'Tell them about the draught', does: 'Each time that a hand goes round the flame they shut their doors.', act: (s) => { s.guests.held = Math.max(s.guests.held, SHUT); },
        note: 'They would shut their doors each time. The next draught would be a size smaller, and a sigh would not get in at all.' },
      { value: 'cold', say: 'Say that it is warming itself', does: 'Each time that a hand goes round the flame they light their stoves with a little of the tallow, and there is light in every window.', act: (s) => { lights(STOVES)(s); s.wax = Math.min(s.wax, Math.max(CRUMB, s.wax - FIRES)); },
        note: 'They would light their stoves each time, so as to help. There would be light in every window, and each time a little of your tallow would go into it.' },
      { value: 'waves', say: 'Say that it is waving', does: 'Each time that a hand goes round the flame they all wave back, and whoever is on the way to the light comes later.', act: (s) => { if (s.guests.who === '') s.guests.next += AWAY; },
        note: 'They would wave back, all of them, each time. Moths, thieves and the fox would see that there is company already, and come less often.' },
    ],
  },
  trim: {
    what: 'the scissors', lead: '“There is a snap up there, and then something black falls down behind the houses. What are we to do with it?”',
    ways: [
      { value: 'wick', say: 'Say that it is the end of the wick', does: 'Each time that the wick is cut they press the tallow out of what falls down, and bring it back.', act: (s) => { s.wax = Math.max(s.wax, Math.min(1000, s.wax + PRESSED)); },
        note: 'They would pick it up, press out what is in it and bring that back: a tenth of a spoon each time. They are like that.' },
      { value: 'clock', say: 'Say that it strikes the hour', does: 'Each time that the wick is cut they go in, and the next draught, unless it is on its way already, has to wait until somebody opens the door.', act: (s) => { if (s.coming === 0) s.lull += FREE; },
        note: 'They would go home by it. With nobody on the stairs the next draught would have to wait until somebody opens the door for it, unless it is on its way already.' },
      { value: 'claps', say: 'Say that somebody is clapping', does: 'Each time that the wick is cut they bow.',
        note: 'They would bow. Nothing else would come of it.' },
    ],
  },
  feed: {
    what: 'the tallow', lead: '“Something white runs down, and is warm, and nobody has ordered it. What does one do with that?”',
    ways: [
      { value: 'supper', say: 'Say that it is supper', does: 'What would run over they eat, and half of the dish with it.',
        note: 'If there were ever too much of it they would eat what runs over, and half of the dish as well, and the light would stay. They would never say that they were full.' },
      { value: 'who', say: 'Tell them who it was', does: 'Of the tallow they put a little aside each time, up to half a dish, and bring it once the dish is empty.', act: (s) => { const n = Math.min(SPARED, STORE - s.whys.aside); s.whys.aside += n; s.wax -= n; },
        note: 'They would take their hats off, each time, and put a little aside, until they have half a dish of it. If your dish were ever empty they would bring you all of that.' },
    ],
  },
  light: {
    what: 'the dark', lead: '“It is gone, and we bump into each other. And then it is there again. How is that done?”',
    ways: [
      { value: 'match', say: 'Show them the match', does: 'Each time that a match is struck they blow at it from below, and the flame is taller from the start.', act: (s) => { s.wick = TALL; },
        note: 'They would all help, and blow at it from below. It would be taller from the start, unless it is of beeswax, and there would be less time until the wick smokes.' },
      { value: 'blink', say: 'Say that you have blinked', does: 'Each time that a match is struck they blink back, with every window that they have.', act: lights(BLINKS),
        note: 'They would blink back, with every window that they have. For a while after each match there would be more light than usual.' },
    ],
  },
};
const ORDER = Object.keys(BELIEFS) as Seen[];

const doing = (habits: readonly Habit[], what: Seen): Habit[] => habits.filter((h) => h.on && h.dos.some((d) => d.p === 'ember' && d.key === what));
const waitsFor = (habits: readonly Habit[], what: Seen): string => [...new Set(doing(habits, what).map((h) => `${h.when.p}.${h.when.key}`))].sort().join(' ');
const believes = ({ whys }: Ember, what: Seen, is: string): boolean => whys.told[what]?.is === is;
/** What there is to be asked: first what nobody has asked about yet, and then what is done at other times than when they were told. */
function next({ whys }: Ember, habits: readonly Habit[]): Seen | '' {
  const done = ORDER.filter((x) => doing(habits, x).length > 0);
  return done.find((x) => !whys.told[x]) ?? done.find((x) => whys.told[x]!.when !== waitsFor(habits, x)) ?? '';
}
/** One more beat with somebody there. */
export function wonders(s: Ember, ctx: Ctx): void {
  const { whys } = s;
  if (whys.asks === '') {
    if (!ctx.folded || !s.met.people || ending(s) || s.said.company < (whys.n === 0 ? FROM : whys.at + REST) || justOpened(s)) return;
    [whys.asks, whys.said] = [next(s, ctx.habits), false];
    return;
  }
  if (whys.said || !ctx.looked || !s.lit || s.guests.who !== '' || !hears(ctx)) return;
  // It may have been laid to rest since.
  if (doing(ctx.habits, whys.asks).length === 0) return void (whys.asks = '');
  whys.said = true;
  ctx.tell(whys.told[whys.asks] ? 'why-changed' : `why-${whys.asks}`, 9, { ...(whys.told[whys.asks] && { what: BELIEFS[whys.asks].what }), ...(ctx.again > 0 && { again: 1 }) });
}
/** Whether somebody waits to be told. */
export const isAsked = (s: Ember): boolean => s.whys.asks !== '' && !ending(s);

/** Something has been done to the candle that they believe something of. */
export function minds(s: Ember, ctx: Ctx, what: Seen): void {
  const { whys } = s;
  // Mostly nobody has been told anything, and that is asked at everything that is done to it.
  const told = whys.n > 0 && whys.told[what];
  if (!told) return;
  const before = s.wax;
  BELIEFS[what].ways.find((x) => x.value === told.is)!.act?.(s);
  if (LOWS.some((x) => before >= x && s.wax < x)) ctx.signal('low');
  [whys.last, whys.moves] = [what, MOVES];
  if (ctx.looked) tell(s, ctx, `minds-${told.is}`, 3);
}
/** Whether they eat what runs over, and there is a light still. */
export function eats(s: Ember, ctx: Ctx): boolean {
  if (!s.lit || !believes(s, 'feed', 'supper')) return false;
  s.wax = 500;
  tell(s, ctx, 'ate', 5);
  return true;
}
/** Whether they have something for a dish that is empty. */
export function brings(s: Ember, ctx: Ctx): boolean {
  if (s.whys.aside < CRUMB) return false;
  [s.wax, s.whys.aside] = [s.whys.aside, 0];
  tell(s, ctx, 'spared', 5);
  return true;
}
/** What they are doing just now, for whoever draws them. */
export const gesture = ({ whys }: Ember): string => (whys.moves > 0 && whys.last !== '' ? whys.told[whys.last]?.is ?? '' : '');

/** What somebody reads who is about to tell them. `says` names what a habit waits for. */
export function asking(s: Ember, life: Pick<Life, 'habits'>, says: (key: string) => string | undefined) {
  const what = s.whys.asks as Seen;
  const { lead, what: thing, ways } = BELIEFS[what];
  const [h] = doing(life.habits, what).sort((a, b) => b.done - a.done);
  const when = h?.when.p === 'ember' ? says(h.when.key) : 'something happens that has nothing to do with candles';
  const why = !h ? 'You could not say any more why you do that.' : `You know what it is: “${h.name}”, a habit of yours${when && !h.name.includes(when) ? `, for when ${when}` : ''}.${h.done > 1 ? ` It has done so ${h.done} times.` : ''}${h.ifs.length > 0 ? ' There is an if on it as well, and you would not know how to put that to them.' : ''}`;
  const was = s.whys.told[what];
  return {
    want: 'why', deed: 'explain', first: true as const, say: `Somebody on the wall asks about ${thing}`, note: was ? 'something about that has changed' : 'they will believe whatever you say',
    lead: `${lead} ${why} ${was ? 'They have kept a list, and by that list it is not as it used to be. Now they are not so sure any more of what you have told them.' : 'Whatever you say, they will go by it from now on.'}`,
    choices: ways.map((x) => ({ args: { how: x.value }, say: x.say, note: `${x.note}${was?.is === x.value ? ' That is what they believe now.' : ''}` })),
  };
}
export const wondersHere = (s: Ember) => (isAsked(s) ? [{ key: `why ${s.whys.n}`, say: 'Somebody on the wall asks why', want: 'why' }] : []);
/** What they believe, for whoever looks for what is behind a night. */
export const believed = ({ whys }: Ember): Chosen<Ember>[] => ORDER.flatMap((what) => {
  const way = whys.told[what] && BELIEFS[what].ways.find((x) => x.value === whys.told[what]!.is);
  return way ? [{ key: `why-${what}`, say: `what they believe about ${BELIEFS[what].what}`, does: way.does, at: '', without: (s: Ember) => { delete s.whys.told[what]; } }] : [];
});

const NONE: { value: string; say: string }[] = [];
const OPTIONS = Object.fromEntries(ORDER.map((x) => [x, BELIEFS[x].ways.map(({ value, say }) => ({ value, say: `“${say}”` }))]));
export const whyDeeds: Readonly<Record<string, DeedSpec<Ember>>> = {
  explain: {
    say: 'tell those on the wall: {how}', handOnly: true, light: true, needs: isAsked,
    slots: [{ name: 'how', options: (s) => (isAsked(s) ? OPTIONS[s.whys.asks]! : NONE) }],
    can: (s, { how }) => isAsked(s) && BELIEFS[s.whys.asks as Seen].ways.some((x) => x.value === how),
    act(s, { how }, ctx) {
      const { whys } = s;
      const what = whys.asks as Seen;
      whys.told = { ...whys.told, [what]: { is: how!, when: waitsFor(ctx.habits, what) } };
      Object.assign(whys, { asks: '', said: false, at: s.said.company, n: whys.n + 1 });
      ctx.first('rule', `told-${how}`);
      ctx.tell(`told-${how}`, 10);
      return true;
    },
  },
};

/** In a later life it is not the first wall on which somebody asks. */
const asks = (first: string, later: string) => (d: TaleData) => (d.again ? later : first);
const on: Pick<TaleSpec<Ember>, 'so'> = { so: isAsked };
export const whyTales: Readonly<Record<string, TaleSpec<Ember>>> = {
  'why-shield': { ...on, say: [asks('Somebody on the wall has put up a hand, as one does at school. It is about yours.', 'On this wall as well somebody has put up a hand. It is about yours. It always is, to begin with.')] },
  'why-trim': { ...on, say: [asks('Somebody on the wall has put up a hand. With the other one they are holding on to their hat. It is about the scissors.', 'Somebody has put up a hand, and holds on to their hat. You could tell them by now what comes next. It is about the scissors.')] },
  'why-feed': { ...on, say: [asks('Somebody stands on the wall under an umbrella, and has put up a hand. It is about the tallow.', 'There is that umbrella again, or its granddaughter, and a hand is up beside it. It is about the tallow.')] },
  'why-light': { ...on, say: [asks('Somebody on the wall has put up a hand. They have a bump on their forehead, and a question about the dark.', 'Somebody has put up a hand. They had been told that there would be bumps. It is about the dark.')] },
  'why-changed': { ...on, say: [(d) => `Somebody on the wall has put up a hand again. It is about ${d.what}: they have kept a list, and it is not as it was when you told them.`] },
  'told-draught': { say: [() => '“So that is what it is,” they say, and look at their doors. Somebody has gone home to see whether theirs can be shut at all.'] },
  'told-cold': { say: [() => '“We have a stove,” somebody says at once. It turns out that all of them have one, and that nobody had liked to bring it up.'] },
  'told-waves': { say: [() => 'They look at each other. Then somebody waves, with two fingers, to begin with. It has been coming for so long, and nobody had ever said hello.'] },
  'told-wick': { say: [() => 'They turn it over with a foot. “There is something in that yet,” says somebody who has never thrown anything away.'] },
  'told-clock': { say: [() => '“And how late is it, then?” They have looked at each other, and have agreed that it was late.'] },
  'told-claps': { say: [() => 'They ask what for. You say, for all of it. It is quiet for a moment. Then the first of them bows.'] },
  'told-supper': { say: [() => 'They have fetched bowls. Who is going to wash up was asked at once, and has been put off.'] },
  'told-who': { say: [() => 'Nobody said anything for a while. Then somebody asked whether you still knew the name. You did.'] },
  'told-match': { say: [() => 'You hold one up. It is taller than any of them. “Can we help?” somebody asks, and has already taken a deep breath.'] },
  'told-blink': { say: [() => '“So do we,” they say. One can hear how relieved they are. They had thought that it was something with the eyes.'] },
  'minds-draught': { say: [() => 'Your hand goes up, and all along the street one hears the doors.', () => 'They have seen your hand, and have shut their doors. Somebody had to run for it, and there is a shoe in the street.'] },
  'minds-cold': { say: [() => 'Your hand is out there in the cold, and they have all put another log on.', () => 'There is light in every window, and somebody is holding a very small glove up to you.'] },
  'minds-waves': { say: [() => 'There is your hand, and they are all at their doors and wave.', () => 'They have waved back. The smallest has to be held up for it.'] },
  'minds-wick': { say: [() => 'Somebody carries the black end round behind the houses, and comes back with a drop of tallow.', () => 'Two of them bring you what was in the wick. They would like that to be written down somewhere.'] },
  'minds-clock': { say: [() => 'Snap. “That late,” says somebody down there, and takes in the washing.', () => 'It has struck, and they go in. The hens have understood it as well by now.'] },
  'minds-claps': { say: [() => 'Snap, and all of them bow, to the left, since that is where it always comes from.', () => 'Somebody has bowed too early, and pretends to be looking for something.'] },
  'minds-supper': { say: [() => 'They have seen the spoon, and have tied on their napkins.', () => 'There is tallow again. Somebody says that it was better the last time.'] },
  'minds-who': { say: [() => 'They have all taken their hats off, for as long as it runs down.', () => 'Somebody has put a little of the tallow under a plate, without looking at anybody.'] },
  'minds-match': { say: [() => 'They have all blown at once. It stands there as if it had never been out.', () => 'Somebody has blown too hard, and has been given a look.'] },
  'minds-blink': { say: [() => 'It is light, and they blink back, from one end of the street to the other.', () => 'They have blinked back. One of them only ever manages it with both windows.'] },
  ate: { many: 'times that they ate what ran over', say: [() => 'It ran over, and they were there with their bowls. Half of the dish is gone, and nobody has said whether it was good.', () => 'What was too much is gone, and so is a good deal of what was not. The light has not noticed.'] },
  spared: { many: 'times that they brought what they had put aside', say: [() => 'The dish was empty. Then somebody came out with a plate, and somebody else with another. They had put it aside for that.', () => 'That was the last of it, and then it was not: they have brought what they had. They still have their hats in their hands.'] },
};
