import type { Ctx, DeedSpec, SenseSpec, TaleData, TaleSpec } from '../../core/types.ts';
import { asked } from './bucket.ts';
import { crafts, find, folk, HELD, late, midway, PLACE_SAY, TRAIT_SAY, type Hamlet, type Person } from './rules.ts';
import type { Loss } from './since.ts';
import { cap } from './tales.ts';
import { ALONE, from, has, is, tell } from './tongue.ts';
import { isFresh, isThere } from './turn.ts';

/**
 * There are three buttons on the coat, each as large as a plate. Whoever is given one by hand can be told from the others, wherever they stand, what becomes of them is said first, and a habit has a word for them. When they die with somebody
 * there it comes back. With nobody there it goes on to somebody of theirs, so that it is found again in the morning, and so is whoever wears it. The page never says who should have one.
 */
export const BUTTONS = 3;
/** From so many of them on somebody is lost among the others. */
const MANY = 9;

/** `Person.button` is '' for whoever has it from a hand, and else the name of whom a hand had given it to. */
export const wears = (p: Pick<Person, 'button'>): boolean => p.button !== null;
export const buttoned = (s: Hamlet): Person[] => s.people.filter(wears);
/** How many are on the coat still. One can be with the one who comes back, wherever they are. */
export const onCoat = (s: Hamlet): number => BUTTONS - buttoned(s).length - Number(s.memory.button);
/** Whether anybody has seen that there are any, and whether a hand has ever given one away: then there is a word for it. */
export const seesButtons = (s: Hamlet): boolean => s.told.buttons !== undefined;
export const hasGiven = (s: Hamlet): boolean => s.told['button-given'] !== undefined;

/** One more day: somebody looks at the coat from close by, once there are many of them and nothing else is new. */
export function countsButtons(s: Hamlet, ctx: Ctx): void {
  if (seesButtons(s) || !s.coat || !isThere(ctx) || folk(s) < MANY || isFresh(s) || s.choice !== '' || s.waits !== '' || asked(s)) return;
  tell(s, ctx, 'buttons', 12);
}

/** Who has it after somebody who dies with nobody there: a child of theirs, the youngest, or whoever goes home with them, or whoever has stood beside them for longest. */
function heirOf(s: Hamlet, p: Person): { heir: Person; tie: string } | undefined {
  const all = s.people.filter((x) => x !== p && x.trait !== 'goat' && x.name !== s.soul && !wears(x));
  const kid = all.filter((x) => x.parents.includes(p.id)).sort((a, b) => b.born - a.born || a.id - b.id)[0];
  if (kid) return { heir: kid, tie: 'a child of theirs' };
  const love = all.find((x) => x.id === p.love);
  if (love) return { heir: love, tie: 'who went home with them' };
  const near = all.filter((x) => x.at === p.at && x.at !== '').sort((a, b) => a.since - b.since || a.id - b.id)[0] ?? all[0];
  return near && { heir: near, tie: near.at === p.at && p.at !== '' ? 'who stood beside them' : 'who was there' };
}
/** What becomes of the button of somebody who dies, asked while everybody is still where they were. With somebody there it is told of at length, and says whether that is all there is to tell of the death (`true`). */
export function buttonGoes(s: Hamlet, ctx: Ctx, p: Person, how: string, d: TaleData, keep: (told: { kind: string; d: TaleData; way?: number }) => void): boolean {
  const here = ctx.now - ctx.here <= ALONE;
  if (p.trait === 'goat') return false;
  if (p.name === s.soul) {
    s.memory.button = true;
    if (here) tell(s, ctx, 'button-soul', 12, { who: p.name });
    return false;
  }
  if (here) {
    if (how === 'died') tell(s, ctx, 'button-died', 16, { ...d, who: p.name });
    else tell(s, ctx, 'button-left', 12, { who: p.name, ...((how === 'strayed' || how === 'taken') && { away: 1 }) });
    return how === 'died';
  }
  const next = heirOf(s, p);
  if (!next) return false;
  const of = (next.heir.button = p.button || p.name);
  const told = tell(s, ctx, 'button-on', 12, { ...d, who: p.name, of, heir: next.heir.name, tie: next.tie, ...(p.button && { long: 1 }) });
  // Of each button it is only read where it is now, and of no two in the same words.
  s.yours = s.yours.filter((x) => x.kind !== 'button-on' || x.d.of !== of);
  const ways = s.yours.flatMap((x) => (x.kind === 'button-on' ? [x.way] : []));
  keep({ kind: 'button-on', d: told.d, way: [0, 1, 2].find((x) => !ways.includes(x))! });
  return false;
}

/** Those who had one when somebody last looked and are dead, and whoever has it now: in one sentence or two, however many they are. */
export function sayGone(s: Hamlet, gone: readonly { say: string; how?: string | undefined; chain: string }[], listed: (all: readonly string[]) => string): string {
  if (gone.length === 0) return '';
  const heirs = gone.flatMap(({ chain }) => s.people.find((p) => p.button === chain) ?? []);
  const died = gone.length === 1 && gone[0]!.how ? `${gone[0]!.say} has ${gone[0]!.how}` : `${listed(gone.map((x) => x.say))} ${gone.length > 1 ? 'have' : 'has'} died`;
  const now = heirs.length === 0 ? `, and the button${gone.length > 1 ? 's are' : ' is'} on the coat again.`
    : heirs.length === 1 ? `. ${midway(heirs[0]!)}, who ${TRAIT_SAY[heirs[0]!.trait]}, has the button now.` : `. ${listed(heirs.map(midway))} have the buttons now.`;
  return cap(died + now);
}
/** What there is to say of that on the page, until it has been read. */
export const lostButtons = (s: Hamlet, losses: readonly Loss[], listed: (all: readonly string[]) => string): string =>
  sayGone(s, losses.flatMap((x) => (x.chain === undefined ? [] : [{ say: late(s, { name: x.who, trait: x.trait }), how: x.how, chain: x.chain }])), listed);
/** What has become overnight of those who had one in the evening. */
export function buttonsBecame(was: Hamlet, s: Hamlet, listed: (all: readonly string[]) => string): string | undefined {
  const all = buttoned(was).filter((p) => p.name !== was.soul && p.trait !== 'goat');
  const [there, gone] = [all.flatMap((p) => find(s, p.id) ?? []), all.filter((p) => !find(s, p.id))];
  if (all.length === 0) return undefined;
  if (gone.length > 0) return sayGone(s, gone.map((p) => ({ say: late(s, p), chain: p.button || p.name })), listed);
  const [p] = there;
  const old = p && find(was, p.id)!;
  if (there.length === 1 && p && old) {
    const learnt = crafts(p.knows & ~old.knows).length;
    return `${p.name} still has the button${p.at !== old.at && p.at !== '' ? `, and is at ${PLACE_SAY[p.at]} now` : learnt > 0 ? ', and knows more than in the evening' : ''}.`;
  }
  return `${listed(there.map((x) => x.name))} still have their buttons.`;
}
/** What the card of whoever has one says of it. */
export const sayButton = (s: Hamlet, p: Person): string => (p.trait === 'goat' ? 'Has a button off the coat, somewhere inside.' : p.button ? `Has the button that ${late(s, { name: p.button })} had from you.` : 'Has a button off the coat.');

const said = (who = ''): number => (who.startsWith('p') ? Number(who.slice(1)) : 0);
export const buttonDeeds: Readonly<Record<string, DeedSpec<Hamlet>>> = {
  button: {
    say: 'give {who} a button off the coat', handOnly: true, light: true, needs: seesButtons,
    // It is among nothing that there is to do: the page has it with whoever is in hand, and proposes nobody.
    slots: [{ name: 'who', options: () => [] }],
    can: (s, { who }) => { const p = find(s, said(who)); return !!p && seesButtons(s) && !wears(p) && onCoat(s) > 0; },
    act(s, { who }, ctx) {
      const p = find(s, said(who))!;
      s.hand = ctx.now;
      p.button = '';
      ctx.first('sense', 'button');
      // A hand has no use for it: whomever it puts somewhere stays there anyway.
      ctx.first('deed', 'keep');
      tell(s, ctx, 'button-given', 9, { who: p.name, temper: p.trait, ...(p.name === s.soul && { soul: 1 }), ...(onCoat(s) === 0 && { last: 1 }) });
      return true;
    },
  },
  unbutton: {
    say: 'ask {who} for the button', handOnly: true, light: true, needs: hasGiven,
    slots: [{ name: 'who', options: () => [] }],
    can: (s, { who }) => { const p = find(s, said(who)); return !!p && wears(p); },
    act(s, { who }, ctx) {
      const p = find(s, said(who))!;
      s.hand = ctx.now;
      p.button = null;
      tell(s, ctx, 'button-back', 9, { who: p.name, temper: p.trait });
      return true;
    },
  },
  keep: {
    say: 'keep whoever has a button off the coat where they are', about: ['button'], needs: hasGiven,
    // Whomever a hand has put somewhere stays there for as long as this anyway.
    can: (s, _, ctx) => ctx.habit !== 0 && stays(s).length > 0,
    because: (s) => (buttoned(s).length === 0 ? 'nobody had a button off the coat' : buttoned(s).every((p) => p.at === '' || p.at === 'edge') ? 'whoever had a button off the coat did not stand anywhere' : 'whoever had a button off the coat was to stay there already'),
    touches: (s) => stays(s).map((p) => ({ what: `p${p.id}`, say: 'kept them where they were' })),
    act(s) {
      for (const p of stays(s)) p.held = s.day + HELD;
      return true;
    },
  },
};
/** Those who can be moved sooner than if they were told today to stay. */
const stays = (s: Hamlet): Person[] => s.people.filter((p) => wears(p) && p.at !== '' && p.at !== 'edge' && p.held < s.day + HELD);

const WHOM = ['the one it is about', 'not the one it is about'];
export const buttonSense: SenseSpec<Hamlet> = {
  say: 'somebody with a button off the coat',
  // Somebody who has just died is asked about as well.
  read: (s, ctx) => { const id = said(ctx.subject); return [...s.people, ...s.dead.filter((d) => d.button)].some((x) => x.id === id && x.button !== null) ? 'yes' : 'no'; },
  show: (v) => WHOM[v === 'yes' ? 0 : 1]!, options: () => ['yes', 'no'].map((value, i) => ({ value, say: WHOM[i]! })),
};

export const buttonTales: Readonly<Record<string, TaleSpec<Hamlet>>> = {
  buttons: { many: 'times that somebody counted the buttons on the coat', say: [() => 'Somebody has looked at the coat from close by. It has three buttons, each of them as large as a plate, and nobody has ever done it up. Whoever had one of those on would be easy to find, they say, also from up there.'] },
  'button-given': { many: 'buttons that you gave away', say: [
    (d) => `You have given ${d.who} a button off the coat. It is as large as a plate. ${d.who} has sewn it on in front, where one can see it from up there, and has asked nobody what it is for.`,
    (d) => `${d.who} has a button off the coat now. The others have looked at it from close by, then up at you, and then at their own.`,
    (d) => `There is a button on ${d.who} that used to be on the coat. “So that I am found again,” says ${d.who}. Nobody had explained it like that.`,
    (d) => `You have taken a button off the coat for ${d.who}. ${d.who} has stood up rather straight since, so that it hangs level.`,
    is('temper', 'counts', (d) => `${d.who} has a button off the coat. It has four holes. ${d.who} has been through them twice, to be sure.`),
    is('temper', 'thrifty', (d) => `You have given ${d.who} a button off the coat, and ${d.who} has put it away, since it is far too good. It took all of them to explain that this was not the idea.`),
    is('temper', 'hungry', (d) => `You have given ${d.who} a button off the coat. For one supper it was a plate. It is where it belongs now, and there is soup on it.`),
    is('temper', 'afraid', (d) => `${d.who} has a button off the coat, and sleeps with one hand on it. It does not shine in the dark. That is not what it is for, says ${d.who}.`),
    is('temper', 'tells', (d) => `${d.who} has a button off the coat, and has told everybody about it, one after the other. They could all see it.`),
    is('temper', 'why', (d) => `“Why me?” ${d.who} has asked, about the button. For once nobody has tried to think of an answer. They have all pointed upwards.`),
    is('temper', 'stubborn', (d) => `Nobody pins anything on ${d.who}, ${d.who} has always said. It is a button, they have said. One sews it.`),
    is('temper', 'goat', () => 'You have given the goat a button off the coat, and the goat has eaten it. So it has it.'),
    has('soul', (d) => `You have given ${d.who} a button off the coat. ${d.who} has turned it over, and has said that this had taken long enough.`),
    has('last', (d) => `That was the last button on the coat, and ${d.who} has it. Whoever wears the coat will have to hold it shut.`),
  ] },
  'button-back': { many: 'buttons that you asked for', say: [
    (d) => `The button is on the coat again. In front, where it was, ${d.who} is less faded than everywhere else.`,
    (d) => `${d.who} has given you the button back. It has been polished. It was like that, says ${d.who}.`,
    (d) => `You have asked ${d.who} for the button. ${d.who} had thought that one keeps a thing like that, and has cut the thread without saying anything.`,
    is('temper', 'goat', () => 'You have asked the goat for the button. Nobody wants to talk about how that was done. It has been washed.'),
  ] },
  'button-soul': { many: 'times that a button went along', say: [
    (d) => `${d.who} had one hand closed over the button, and nobody has been able to open it. So the button has gone along.`,
    (d) => `They have let ${d.who} keep the button. It is not as if one would never see it again, they say, and nobody looks at anybody.`,
    (d) => `Nobody has asked for the button this time. It was quite clear who would be bringing it back, and that this would be ${d.who}.`,
  ] },
  // All of these are said to somebody who is there, of somebody whom they had picked out themselves.
  'button-died': { many: 'people who died with a button off the coat', say: [
    (d) => `${d.who} has died ${d.at}, after ${d.days} days. All of them came about it, and stood below the light, and did not know how one begins. Then somebody held up the button.`,
    (d) => `${d.who} is dead, who ${d.trait}. The button had been sewn on with so much thread that it took them until it was dark. They have left some of the thread on it, in case you would like to have that.`,
    (d) => `They have found ${d.who} ${d.at}. One hand was over the button, as one keeps the wind off a candle. They waited for a while before they took it, to be polite.`,
    (d) => `It is over with ${d.who}, on day ${d.days}. Nobody down there had ever had to ask who that was, whom you were looking at. Now they look up and try to see where you are looking.`,
    from(3, (d) => `${d.who} has died ${d.at}. They know by now how it is done: one of them takes the button off, one of them holds the lamp, and one says to you what ${d.who} was like. ${d.who} ${d.trait}. You had known that.`),
    has('widow', (d) => `${d.who} has died ${d.at}, and it was ${d.widow} who has brought you the button. ${d.widow} had wanted to say something with it, and then said how many days it had been. It was ${d.days}.`),
    has('kid', (d) => `${d.who} is dead, after ${d.days} days. ${d.kid} has asked whether one gets to keep the button, and has been told that it goes back to you. ${d.kid} has thought about that, and has breathed on it, and rubbed it, and let it go.`),
    has('wise', (d) => `${d.who} has died, who knew a good deal, and ${d.trait}. Several of them had been going to ask something tomorrow. They have sewn the button back onto the coat instead, and each of them has done one stitch.`),
    has('winter', (d) => `${d.who} died ${d.at}, in the snow. One could see the button from the doors, and that is how they knew where to go. It is on the coat again, and has not got warm yet.`),
    has('alone', (d) => `${d.who} has died ${d.at}, where nobody else was. It was noticed because the button had not moved since noon. So it was good for something, they say. They say it several times.`),
  ] },
  'button-left': { many: 'buttons that came back by themselves', say: [
    (d) => `The button that ${d.who} had has been brought to you as well. Nobody knew whether one says something with it, so one of them has bowed.`,
    (d) => `Somebody has sewn the button of ${d.who} back onto the coat, and has taken longer over it than one needs for four holes.`,
    has('away', (d) => `In the morning the button lay on your sill, by itself, and it was wet. So ${d.who} had got as far as that.`),
    has('away', (d) => `There is still a button too few on the coat, they say, and there is not. Somebody has put it back in the night, and has gone again. It is not known whether that was ${d.who}.`),
  ] },
  'button-on': { many: 'buttons that went on to somebody else', say: [
    (d) => (d.long ? `The button that ${d.of} had from you has been through several hands since. The last were those of ${d.who}. ${d.heir} has it now, ${d.tie}, and knows whose it is.` : `${d.who} died ${d.at}, and nobody was there to give the button back to. ${d.heir} has it now, ${d.tie}, and knows whose it is.`),
    (d) => (d.long ? `${d.of} has died, and so has everybody who was given the button after that. It is on ${d.heir}, and each of them has said to the next where one has to stand so that you can see it.` : `${d.who} has died, and has left ${d.heir} the button, and has said where one has to stand so that you can see it.`),
    (d) => (d.long ? `${d.heir} has the button that was on ${d.of}. ${d.who} had it last. They have all kept it for you, and none of them has asked for how long.` : `The button is with ${d.heir}, ${d.tie}. ${d.who} had kept it for you, up to the last day, and it is still being kept.`),
  ] },
};
