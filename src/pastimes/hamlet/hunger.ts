import type { Chosen, TaleSpec } from '../../core/types.ts';
import { settled, spring, type Hamlet } from './rules.ts';
import { cap } from './tales.ts';
import { from, has, when } from './tongue.ts';

/**
 * That there is nothing to eat comes again, and is another question each time. The first time it is who goes without. The second time somebody remembers what lies under the floor, and the third time
 * they would like to know why. Whatever they are told then they live by. Whoever has understood it needs none of that: a year without it, and it is over.
 */
export interface Hunger {
  /** How many times it has come to that with somebody there, and the day of the last. */
  times: number;
  last: number;
  /** What they are going to ask as soon as nothing else waits. */
  due: '' | 'seed' | 'why';
  /** What they have been told it comes from, and how many times it had come to that by then. */
  why: Why | '';
  told: number;
  /** Since which day they have lived by it, and whether it has been said what came of that. */
  since: number;
  weighed: boolean;
  /** The days on which the Field gives so many tenths of what it would, for the seed that was eaten, or was not. */
  sown: { from: number; till: number; of: number };
  /** Days since anybody went without, and the last day on which there was no bread at all. */
  fed: number;
  bare: number;
  /** That it will hardly last the winter has been so in an autumn with somebody there, who has the word for it. */
  foreseen: boolean;
  /** The day on which the goat last went to see to it. */
  goat: number;
}
export type Why = 'mouths' | 'hands' | 'winter' | 'goat';
export const noHunger = (): Hunger => ({ times: 0, last: -99, due: '', why: '', told: 0, since: 0, weighed: true, sown: { from: 0, till: 0, of: 10 }, fed: 0, bare: -99, foreseen: false, goat: -99 });

/** What they were told, as they repeat it. */
const SAID: Record<Why, string> = { mouths: 'there were too many of them', hands: 'too few of them dug', winter: 'it was the winter', goat: 'it was the goat' };
export const saidWhy = (why: Why | ''): string => (why === '' ? '' : SAID[why]);

/** What living by it does, whether or not that is good for them. */
const DOES: Record<Why, string> = {
  mouths: 'Nobody has a child, unless a bowl is over for it.', hands: 'Each spring as many as can be spared go to the Field by themselves, and are missed wherever they were.',
  winter: 'They spend it in bed, on half the bread, and nobody learns anything there.', goat: 'It goes to the post for sacks whenever the grain runs low, and does nothing else meanwhile.',
};
/** What a player has told them that they live by, for whoever wants to know what is behind something. */
export const livedBy = ({ hunger: { why }, without }: Pick<Hamlet, 'hunger' | 'without'>): Chosen<Hamlet>[] => [
  ...(why === '' ? [] : [{ key: `why-${why}`, say: `what you told them, that ${SAID[why]}`, does: DOES[why], at: '', without: (s: Hamlet) => { s.hunger.why = ''; } }]),
  ...(without.who === 'all' && without.hand ? [{ key: 'thin', say: 'what you told them, that everybody goes without a little', does: 'Each of them gets a day older for every day of it, and nobody has a child meanwhile.', at: 'field', without: (s: Hamlet) => { Object.assign(s.without, { who: '', hand: false, till: 0 }); } }] : []),
];

export const hungerTales: Readonly<Record<string, TaleSpec<Hamlet>>> = {
  seed: { so: (s) => s.choice === 'seed', say: [
    (d) => `There is no grain again, and ${d.who} remembers the last time. ${d.who} also remembers what is under the floor of the barn. It has gone very quiet. Everybody had known about the seed, and nobody had wanted to be the one.`,
    (d) => `The barn is empty, and they are all standing in it. ${d.who} stamps on the floor, once, and it sounds of seed down there. They look at you.`,
  ] },
  'seed-eat': { say: [
    () => 'They have eaten the seed. It was good bread, everybody has said so, several times. Nobody has said what is going to come up in the Field now.',
    () => 'The boards are up, and there has been bread. Somebody has swept the hollow out afterwards, very thoroughly, and has eaten what was on the broom.',
  ] },
  'seed-keep': { say: [
    (d) => `They have put the floor back over the seed, and ${d.who} has moved the bed on top of it. ${d.who} lies there at night and can hear it, they say.`,
    (d) => `The seed stays where it is. ${d.who} has nailed the board down, with more nails than there are in the rest of the barn, and has given you the hammer.`,
  ] },
  'seed-gone': { say: [() => 'They have sown what there was. The rows are twice as far apart as they were last year. It looks as if the Field were being polite.', () => 'One can count what has come up in the Field, and somebody has. They say hello to each of them.'] },
  'seed-came': { say: [() => 'The seed has come up, all of it, closer together than anybody can remember. They have gone out before breakfast to look at it, in place of breakfast.', () => 'What had lain under the floor stands in the Field now, and is taller than whoever wanted to eat it. They go past it without looking up.'] },
  why: { so: (s) => s.choice === 'why', many: 'times that you were asked why', say: [
    (d) => `There is no grain. It is not the first time, and not the second. ${d.who} has asked the light why. It is a fair question, and they have all put down their spoons.`,
    when((d, { nth }) => nth > 1 && !d.was, (d) => `There is no grain, and they had put it to you before, why that is. ${d.who} does not want to press you. ${d.who} has only sat down where you cannot help seeing them.`),
    has('was', (d) => `There is no grain, and you had told them that ${d.was}. They have lived by that. ${d.who} would like to put the question again, and to put it more slowly.`),
    when((d, { nth }) => nth === 1 && d.temper === 'why', (d) => `“Why,” says ${d.who}. ${d.who} says it all day, and nobody has looked up for years. Now there is no grain for the third time, and they have all looked up. So it is for you.`),
  ] },
  'why-unsaid': { many: 'times that you did not know either', say: [
    () => 'You have not said why. They had thought that you would know. They are going on as before, only more quietly.',
    () => 'Nobody has heard anything from you about the grain. It is taken to mean that you are thinking about it.',
  ] },
  'why-mouths': { say: [
    (d) => `“There are too many of you,” you said. They looked round, each of them, to see who was meant. From now on nobody has a child unless a bowl is over for it, or it is in the cradle already. ${d.young ? `${d.young} has asked whether that was about ${d.young}.` : 'The bowls have been counted, and put away.'}`,
  ] },
  'why-hands': { say: [
    () => '“Too few of you dig,” you said. They had thought that somebody else was there. Whenever the snow goes, as many as can be spared are going to pick up a spade by themselves, and will not ask you first.',
  ] },
  'why-winter': { say: [
    () => '“It is the winter,” you said. They have thought about that, and have gone to bed. From now on they get up again when it is over. One eats half as much, lying down.',
  ] },
  'why-goat': { say: [
    () => '“It is the goat,” you said. The goat did not deny it. From now on, whenever the grain runs low, it is sent out to the post to see to it. It has been told that it knows what it did.',
  ] },
  'why-went': { so: (s) => spring(s), many: 'springs in which they went to the Field by themselves', say: [
    (d) => `The snow has gone, and ${d.n} of them ${d.n === 'one' ? 'has' : 'have'} gone to the Field without being told. ${d.from ? `At ${d.from} the door is still open.` : `${d.n === 'one' ? 'The spade had stood' : 'They had put the spades'} by the bed.`}`,
    (d) => `They have counted the empty bowls, and ${d.n} ${d.n === 'one' ? 'has' : 'have'} gone to the Field over it. You had said so once. They have not needed to hear it again.`,
    from(3, (d) => `${cap(d.n)} to the Field, by themselves, as in every spring. It has become a sort of holiday, with work in it.`),
  ] },
  'why-bed': { many: 'winters spent in bed', say: [
    () => 'It is snowing. They have shut the doors, blown on the fire, and gone to bed. They will be up again when there is something to be up for.',
    () => 'Snow. Everybody has wished everybody a good night, and has meant six days.',
    from(3, () => 'They have gone to bed for the winter. Somebody has left you a note, that you need not stay up for them.'),
  ] },
  'why-errand': { many: 'times the goat went to see to it', say: [
    () => 'The grain is low, and it is the goat’s fault, so the goat has gone to the post. It is back, and has grain in its coat, and looks like somebody who has been right.',
    () => 'The goat was sent out over the grain. It came back in the morning with some of it, and would not say whose.',
    from(3, () => 'The goat has gone to the post before anybody had told it. The grain was low. It has begun to keep an eye on that.'),
  ] },
  'why-worth': { many: 'times that they went over what you had said', say: [
    (d) => `It is a year since you said that ${d.was}, and ${d.who} has gone over it. ${d.so}`,
    (d) => `They have lived for a year by what you said. ${d.so} ${d.who} thought that you might like to know.`,
  ] },
  fed: { many: 'times that nobody had gone without for a year', say: [
    (d) => `It has been a whole year, with a winter in it, and nobody has gone without. ${d.who} noticed it first, and did not like to say so. They have taken the stone out of the soup and put it on the Hill, with a date on.`,
    (d) => `${d.who} has been through the whole year with a finger, and has found no day on which somebody had nothing. The stone for the soup is lying on the Hill beside the last one. There is room for more.`,
    (d) => `There has been bread since last spring. ${d.who} says it quite softly, so that the barn does not hear it.`,
    (d) => `A winter, and all of them have come out of it as fat as they went in. ${d.who} finds that suspicious, and has counted the sacks again. They are all there.`,
    (d) => `They have used the stone for the soup to hold a door open, all year long. Now ${d.who} has asked what it used to be for, and has been told, and has put it on the Hill.`,
  ] },
  bare: { bad: true, many: 'days without bread', say: [() => 'There was no bread today. They have sat down to it all the same.'] },
  choosy: { many: 'times that they were too well off to dig', help: () => '', stays: (s) => settled(s), say: [
    (d) => `Nobody has been hungry for a year, and it turns out that they had only been polite. ${d.a} would rather be at ${d.at} than in the Field. ${d.b} would rather be at ${d.to}. The others are thinking about it.`,
    (d) => `There is bread, and one can talk about other things again. ${d.a} talks about ${d.at}, in the Field, leaning on the spade, and ${d.b} about ${d.to}.`,
    from(3, (d) => `It is a good year once more, and so nobody wants to have had anything to do with it. ${d.a} has asked for ${d.at}, and ${d.b} for ${d.to}.`),
  ] },
  fewer: { many: 'times that there were a good many fewer of them', help: () => '', bad: true, say: [
    (d) => `They have counted themselves, and there are ${d.n}. In ${d.year} there were ${d.most}. Nobody had said anything. It was never more than one at a time.`,
    (d) => `There are ${d.n} of them round the table, and it was made for ${d.most}. They have all moved up to one end of it, so that it does not show.`,
    has('bowls', (d) => `There were ${d.most} of them, in ${d.year}, and there are ${d.n}. They still put out all the bowls, and fill ${String(d.bowls).toLowerCase()}.`),
  ] },
  thinly: { many: 'people sent to where there was room, and not to where there was bread to be made', say: [
    (d) => `${d.who} was sent to ${d.at}, since that was the emptiest place. That was well said, as long as there were fewer places. There are ${d.places} now, and one of them makes the bread. They miss ${d.who} in the Field.`,
    (d) => `The emptiest place was ${d.at}, so ${d.who} is there. The emptiest place of all is a bowl, says somebody, and is told to keep out of it.`,
    (d) => `${d.who} has gone to ${d.at}, where there was most room. There is most room wherever nobody needs anybody.`,
    (d) => `Each of the ${d.places} places has its turn, and it was the turn of ${d.at}, and of ${d.who}. The Field has to wait like everybody else. So have those who eat.`,
    (d) => `“Where nobody is,” ${d.who} was told, and so ${d.who} is at ${d.at}. In the Field there are some already. They are not enough, but they are some.`,
    (d) => `Somebody has counted the heads at all ${d.places} places, and there are fewest at ${d.at}, so ${d.who} has gone there. Nobody has counted the bowls.`,
  ] },
};
