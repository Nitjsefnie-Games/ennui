import type { TaleSpec } from '../../core/types.ts';
import { season, spring, YEAR, type Hamlet } from './rules.ts';
import { from, has, is, when } from './tongue.ts';

/**
 * There is one cradle, and it is winter, and nobody has anything to do. Whoever has it when the snow goes has a child who takes after them and knows one thing that they know, whatever is in the barn. So it is
 * one more to feed in spring, and one more of somebody: that is what there is to decide.
 */
export interface Cradle {
  made: boolean;
  /** Who has it, or 0. */
  who: number;
  /** It has stood about since the snow came, and nobody has been given it. */
  idle: boolean;
}
export const noCradle = (): Cradle => ({ made: false, who: 0, idle: false });
/** What stands beside whoever has it. */
export const CRADLE = '◡';

/** What is said of the end of a winter goes with that spring, and does not come again with the next. */
const lately = (s: Hamlet, day: unknown): boolean => spring(s) && (day === undefined || s.day - Number(day) < YEAR / 4);

export const cradleTales: Readonly<Record<string, TaleSpec<Hamlet>>> = {
  'cradle-made': { so: (s) => season(s.day) === 3 && s.cradle.who === 0, say: [
    (d) => `Nothing grows, and ${d.who} has had time on their hands, and has made a cradle. There is one of it. They are all standing round it, and each of them is looking at somebody else.`,
  ] },
  cradle: { many: 'winters with a cradle in the house', say: [
    (d) => `The cradle is at ${d.who}’s now. ${d.who} has put it by the stove, and then where one does not fall over it, and then by the stove.`,
    (d) => `They have carried the cradle over to ${d.who}. ${d.who} says that it is very well made, and has not stopped rocking it.`,
    (d) => `${d.who} has the cradle. The others have gone home, some of them quite quickly.`,
    has('with', (d) => `${d.who} had nobody to go home with, and has a cradle now. ${d.who} has carried it past ${d.with} twice. The second time ${d.with} held the door.`),
    has('with', (d) => `${d.who} has thanked them for the cradle, and asked what else one needs. They have all looked at ${d.with}.`),
    has('none', (d) => `${d.who} has the cradle, and nobody to go home with, and has looked round at everybody. Everybody has looked at the ceiling. It may stay empty.`),
    has('none', (d) => `They have carried the cradle over to ${d.who}, who lives alone, and who has asked whether anything else comes with it. Without that it is a box on rockers.`),
    has('full', (d) => `${d.who} has the cradle. There are ${d.full} of them, and that is all that there is room for. Somebody would have to go before the snow does. ${d.who} looks round, and then at the floor.`),
    is('temper', 'thrifty', (d) => `${d.who} has the cradle, and has looked underneath it for the label, and has kept the label.`),
    is('temper', 'counts', (d) => `The cradle is at ${d.who}’s. ${d.who} has measured it, and says that it holds one.`),
    is('temper', 'afraid', (d) => `${d.who} has the cradle, and has put a candle on each side of it, and one underneath.`),
    is('temper', 'hungry', (d) => `The cradle is at ${d.who}’s. For the time being there is bread in it, so that it does not get cold.`),
    is('temper', 'gentle', (d) => `${d.who} has the cradle, and has taken the edges off it, all of them. It is round now.`),
    is('temper', 'sings', (d) => `${d.who} has the cradle, and is singing to it. It is felt that this is for practice.`),
    is('temper', 'why', (d) => `“Why me,” said ${d.who}, when they came with the cradle. They had agreed beforehand to let somebody else answer that.`),
    is('temper', 'tells', (d) => `The cradle is at ${d.who}’s. That was to have stayed in the house for a while. It had got to the Wood before the cradle got to ${d.who}.`),
    is('temper', 'restless', (d) => `${d.who} has the cradle. It is the only thing that has ever moved about as much as ${d.who} does.`),
    is('temper', 'stubborn', (d) => `They wanted to show ${d.who} how one rocks a cradle. ${d.who} rocks it lengthwise.`),
  ] },
  'cradle-born': { so: (s, { who }) => s.people.some((p) => p.name === who && lately(s, p.born)), many: 'children who slept in the cradle', say: [
    (d) => `The snow has gone, and there is somebody in the cradle: ${d.who}. It is ${d.a} all over again, everybody says. ${d.b} says it as well, after a moment.`,
    (d) => `${d.who} was born with the first dripping of the roofs, at ${d.a}’s and ${d.b}’s, and ${d.trait}. One can tell already.`,
    has('what', (d) => `There is a child in the cradle, ${d.who}, and it knows ${d.what}. ${d.a} had talked about nothing else all winter, and had thought that nobody was listening.`),
    has('bare', (d) => `There is nothing in the barn, and there is ${d.who} in the cradle. ${d.a} and ${d.b} have been asked what they were thinking of. They were thinking of ${d.who}.`),
    from(3, (d) => `Somebody in the cradle again, and that means spring. It is ${d.who}, and after ${d.a}. They have begun to cut the winters into the side of it.`),
  ] },
  'cradle-none': { so: (s, { day }) => lately(s, day), many: 'springs with an empty cradle', say: [
    (d) => `The snow has gone. The cradle has been at ${d.who}’s all winter, and nobody came along for it. ${d.why ? `${d.why}. ` : ''}${d.who} has kept onions in it.`,
    (d) => `${d.who} has given the cradle back, dusted, with nobody in it.${d.why ? ` ${d.why}.` : ''} It was nice to have it about, ${d.who} says, and looks at the floor where it had stood.`,
    (d) => `Nobody has been in the cradle this winter. ${d.why ? `${d.why}. ` : ''}${d.who} has rocked it all the same, in the evenings, so as not to get out of the way of it.`,
    (d) => `${d.who} had the cradle until the snow went, and has brought it back with a very small mitten in it.${d.why ? ` ${d.why}.` : ''} Nobody has asked, and ${d.who} has taken the mitten out again.`,
  ] },
  'cradle-back': { so: (s, { day }) => s.cradle.who === 0 && (day === undefined || s.day - Number(day) < YEAR / 4), many: 'cradles that were carried back', say: [
    (d) => `${d.who} had the cradle. They have carried it back to the doors, past everybody, and put it down. It went on rocking for a while.`,
    (d) => `The cradle is by the doors again. Nobody wants to be the one who asks about it. It was ${d.who}’s.`,
  ] },
  'cradle-idle': { so: (s) => spring(s), many: 'springs in which there was firewood in the cradle', say: [
    () => 'The winter is over, and there is firewood in the cradle. Everybody had thought that somebody else would say something.',
    () => 'Nobody was given the cradle this winter. It has been used for standing on, to look out whether it was still snowing.',
    when((d) => !!d.goat, () => 'The goat has had the cradle all winter. Nobody gave it to the goat. Nobody has asked for it back either.'),
  ] },
};
