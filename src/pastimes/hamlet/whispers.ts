import { HOURS, type Beside, type Coat } from './coat.ts';
import type { Trait } from './rules.ts';

/**
 * What they say to whoever wears the coat, and which of it they say this time. Nobody says there what anybody has said on this day in it or on the last one: of each kind it is what was heard longest ago, and somebody
 * whose kind has nothing left says only what they think of the hand.
 */
export type Say = (n: string, x: string, it: string) => string;
/** What they say about whoever it is that moves them about, to somebody who is one of them. */
const ABOUT: readonly Say[] = [
  (n) => `“It means well,” says ${n}. Nobody had asked.`,
  (n) => `“Do you think that it sleeps?” asks ${n}, and points up with an elbow. “It has sat there for as long as anybody can remember. Nobody has ever seen it do anything else.”`,
  (n) => `“If it points at you, go,” says ${n}. “It is quicker. And it is always so pleased.”`,
  (n) => `“They say that it is bored,” says ${n}. “Up there, with a candle and a whole wall. We have a field.”`,
  (n) => `“You have to look busy,” ${n} tells you, without moving their lips. “It goes for whoever is only standing about.”`,
  (n) => `“It dropped somebody once,” says ${n}. “It picked them up again and looked round, to see whether anybody had noticed. We had all noticed.”`,
  (n) => `“One gets used to it,” says ${n}. “It has cold fingers.”`,
  (n) => `“It breathes,” says ${n}. “In summer one does not hear it. In winter one is glad of that.”`,
];
/** And once they have said that they know who it is. */
const TO_YOU: readonly Say[] = [
  (n) => `“I would never say it to its face,” says ${n}, to your face. “But it has got better at it.”`,
  (n) => `“It has walked about among us, they say, in a coat,” says ${n}, and picks a thread off your sleeve. “One would notice a thing like that.”`,
  (n) => `${n} says that it is a good sort, on the whole, rather loudly, and in the direction of your collar.`,
  (n) => `“If it were here,” says ${n}, “I would tell it to go to bed now and then.” There is a pause. “But it is not here.”`,
  (n) => `“Somebody ought to thank it for once,” says ${n}, and shakes your hand for rather a long time. “If one only knew where to find it.”`,
  (n) => `${n} asks what it is like, up there. “I mean, what do you suppose that it is like,” says ${n}.`,
];
/** What they say of themselves, and what of it is meant for nobody. */
const CONFIDES: Readonly<Record<Exclude<Beside['told'], 'temper'>, readonly Say[]>> = {
  goat: [(n) => `${n} looks at you for a long time. It takes your sleeve into its mouth, gently, and lets go of it again. It is not going to tell anybody.`,
    (n) => `${n} has smelt at your pockets, first the left one and then the right one, and has gone to stand in front of you, so that nobody can see your feet.`],
  soul: [
    (n) => `“It does not suit you,” says ${n}, without turning round. “I have not said anything. The others are enjoying it so much.”`,
    (n) => `“Back to front,” says ${n}, and goes on working. You turn the coat round. “No,” says ${n}. “It was right before.”`,
  ],
  small: [
    (n) => `“Are you the one from up there?” asks ${n}, who is small. Three people have a cough at the same time.`,
    (n) => `${n}, who is small, has put a hand into your sleeve to see where it ends. It has not come to the end yet.`,
    (n) => `${n} is small, and wants to know whether you have brought anything. You have brought a coat. ${n} has seen that.`,
    (n) => `“Mine is too large as well,” says ${n}, who is small, and shows you a sleeve. “One grows. You have to wait.”`,
    (n) => `${n}, who is small, has asked you to make the light go up and down. You say that you cannot do that from here. ${n} nods, and tells nobody, very loudly.`,
    (n) => `${n}, who is small, walks round you once. “It has a back,” says ${n} to the others.`,
  ],
  cross: [
    (n, x) => `“I have nothing against ${x},” says ${n}. “I have only stopped talking to ${x}, and I count what ${x} eats.”`,
    (n, x) => `“If ${x} came and said one word I would let it go,” says ${n}. “I have told everybody so. Except for ${x}.”`,
    (n, x, it) => `“It is about the ${it},” says ${n}. “${x} knows what was said. I have forgotten it. But ${x} knows.”`,
    (n, x) => `“I am waiting for ${x} to be sorry,” says ${n}. “I am a patient person. I could go on like this for ever.”`,
    (n, x) => `“You will not hear a bad word about ${x} from me,” says ${n}, and waits for you to ask.`,
    (n, x) => `“We greet each other,” says ${n}. “${x} greets me first, and then I have not seen it.”`,
  ],
  sulks: [
    (n) => `“I asked three times,” says ${n}, from below. “Then I sat down. One is heard up there, they say, if one sits for long enough.”`,
    (n) => `“I am not tired,” says ${n}, who is sitting on the ground. “I am an example.”`,
    (n) => `“Sit down, if you like,” says ${n}. “It is not comfortable. That is what it is for.”`,
    (n) => `“They all walk round me,” says ${n}, from the ground. “Nobody has ever walked round me before.”`,
    (n) => `“I would get up at once,” says ${n}, “if somebody came and asked why I am sitting here.” You ask. “Not you,” says ${n}.`,
    (n) => `${n} has been sitting there for so long that there is a dry place under them. They are rather proud of it.`,
  ],
  wish: [
    (n, x) => `“It is all right here,” says ${n}, and looks across to ${x} for a while. “It is all right.”`,
    (n, x) => `“I would have been good at ${x},” says ${n}. “Here I am only here.”`,
    (n, x) => `“Do not tell anybody,” says ${n}. “But when nobody is looking I face towards ${x}.”`,
    (n, x) => `“Have you ever been at ${x}?” asks ${n}. You have not. “No,” says ${n}. “One is not asked.”`,
    (n, x) => `“Every evening I walk home by way of ${x},” says ${n}. “It is not on the way. It is not on the way to anything.”`,
    (n, x) => `“Whoever is at ${x} complains about it,” says ${n}. “I would complain much better.”`,
  ],
  knows: [
    (n, x) => `${n} knows ${x}, and would tell anybody. “But they would have to ask,” says ${n}, “and they are all so busy.”`,
    (n, x) => `“I could explain ${x} to you,” says ${n}. You say that this would be nice. ${n} had not expected that, and has to think where it begins.`,
    (n, x) => `“Nobody thanks one for knowing ${x},” says ${n}. You thank them. “That is not how I meant it,” says ${n}, and is pleased until noon.`,
    (n, x) => `“Ask me something about ${x},” says ${n}. You cannot think of anything. “They never can,” says ${n}.`,
    (n, x) => `“I had to learn ${x} from somebody who mumbled,” says ${n}. “So there are two things in it that I have made up. Nobody has noticed which.”`,
    (n, x) => `${n} is saying something over, very quietly. It is ${x}, from the beginning. “So that it does not get out of practice,” says ${n}.`,
  ],
};
/** What whoever is the only one who knows something says of it. */
export const LAST_TO_KNOW = (n: string, x: string): string => `“When I am gone nobody will know ${x},” says ${n}. “I have mentioned it. They all said that it was a pity.”`;
/** What whoever has nothing of the kind to say says instead, by what they are like. */
const TEMPER: Readonly<Record<Trait, readonly Say[]>> = {
  looks: [(n) => `“There is somebody up there,” says ${n}. “I wave, now and then. It would be rude not to.”`,
    (n) => `“It has not waved back yet,” says ${n}. “I think that it has its hands full.”`],
  thrifty: [(n) => `“That is a good coat,” says ${n}, and feels the hem. “There are four coats in that.”`,
    (n) => `${n} has found a thread on you, and has wound it round a finger. “It would only have got lost,” says ${n}.`],
  counts: [(n, x) => `“With you that makes ${x},” says ${n}. “This morning it was one fewer. I am not saying anything. I only count.”`,
    (n) => `“Eleven steps from here to the doors,” says ${n}. “With that coat it will be twelve.”`],
  afraid: [(n) => `“You are not going back out there tonight?” asks ${n}. “I would leave a light on. I leave one on in any case.”`,
    (n) => `${n} would like to stand on the other side of you, if it is all the same. “In case something comes from over there,” says ${n}. Nothing has ever come from over there.`],
  hungry: [(n) => `“Are you going to finish that?” asks ${n}. You were not eating anything. “It was worth a try,” says ${n}.`,
    (n) => `“There is something in your pocket,” says ${n}. It is a button. ${n} would like to be sure of that.`],
  gentle: [(n) => `${n} does up the one button that you had forgotten. Nothing is said about it, by either of you.`,
    (n) => `${n} has moved a little to one side, so that you are out of the wind. A beetle was there first. It has been asked.`],
  sings: [(n) => `${n} is humming, and stops when you join in. “Nobody has ever known the second verse,” says ${n}. You have hummed the second verse.`,
    (n) => `“You have to come in on the third one,” says ${n}. You come in on the third one. It was the second. They have all been very kind about it.`],
  why: [(n) => `“Why is your sleeve burnt?” asks ${n}. “Why only the one? Why do you hold it like that? Why do you not say?”`,
    (n) => `“If you are from here, where do you sleep?” asks ${n}. “And if you do not sleep, what do you do all night? Does it not get dull?”`],
  tells: [(n) => `“I am not supposed to say this,” says ${n}, and says it. Half of it you had known. The other half was about you.`,
    (n) => `“You did not hear it from me,” says ${n}. You did. By the evening three others have told you as well, and it has got longer.`],
  restless: [(n) => `${n} was about to tell you something, and has had to see to something else. You have the first half of the sentence. It was going to be a good one.`,
    (n) => `${n} has shown you round, at a trot. It has taken as long as it takes to say so, and you have seen all of it, from behind.`],
  stubborn: [(n) => `“I stand here because I want to,” says ${n}. “It has had the same idea. That is a coincidence.”`,
    (n) => `“You are standing in my place,” says ${n}. You step aside. “Now you are standing beside it,” says ${n}, no more pleased than before.`],
  goat: [(n) => n],
};

/** What only one of them can say, about what the hand has done with them. */
export type Odd = 'hand' | 'rule' | 'paid' | 'bucket';
/** From this day in the coat on it is no secret any more: the evening before it they say so (the last of `EVENINGS` in `among.ts`). */
export const KNOWN = 4;
/** What of a kind there is to say: about the hand, and then about themselves. */
export const aboutHand = (n: number): readonly Say[] => (n >= KNOWN ? TO_YOU : ABOUT);
export const aboutThem = (told: Beside['told'], trait: Trait): readonly Say[] => (told === 'temper' ? TEMPER[trait] : CONFIDES[told]);

/** So many of each kind there were before anybody took note of what was said. On whoever knows who is in the coat it was one of two. */
const WERE = { goat: 1, small: 3, cross: 4, sulks: 2, wish: 4, knows: 3 } as const;
/** A coat from then: any of those may have been said on the last day in it. */
function before(n: number): Record<string, number> {
  if (n === 0) return {};
  const own = [...Object.entries(WERE), ...Object.keys(TEMPER).map((x) => [`temper-${x}`, 1] as const)].flatMap(([kind, all]) => Array.from({ length: all }, (_, i) => `${kind} ${i}`));
  const hand = [0, 1, 2].map((i) => `${n - 1 >= KNOWN ? 'you' : 'hand'} ${((n - 1) * HOURS + i) % aboutHand(n - 1).length}`);
  return Object.fromEntries([...own, ...hand, 'odd hand', 'odd rule', 'odd paid', 'odd bucket', `soul ${(n - 1) % 2}`, 'last'].map((x) => [x, n - 1]));
}
/** Which of it is said by somebody who could say this of themselves. `odd` is what only they can say of the hand, and `last` that they are the only one who knows something. */
export function chooses(coat: Coat, told: Beside['told'], trait: Trait, odd: Odd | undefined, last: boolean): Pick<Beside, 'about' | 'mine' | 'odd'> {
  const { n } = coat;
  const heard = (coat.heard ??= before(n));
  const isNew = (key: string) => (heard[key] ?? -2) < n - 1;
  const says = (key: string) => { heard[key] = n; };
  const pick = (kind: string, all: number): number => {
    const [best] = Array.from({ length: all }, (_, i) => i).filter((i) => isNew(`${kind} ${i}`)).sort((a, b) => (heard[`${kind} ${a}`] ?? -2) - (heard[`${kind} ${b}`] ?? -2));
    if (best === undefined) return -1;
    says(`${kind} ${best}`);
    return best;
  };
  const only = last && isNew('last');
  if (only) says('last');
  const mine = only ? 'last' : pick(told === 'temper' ? `temper-${trait}` : told, aboutThem(told, trait).length);
  // Whoever is that small, or a goat, or knows who is in the coat has no opinion of it as well.
  if (told === 'goat' || told === 'soul' || told === 'small') return { mine };
  const is = odd && n < KNOWN && isNew(`odd ${odd}`) ? odd : undefined;
  if (is) says(`odd ${is}`);
  return { mine, about: pick(n >= KNOWN ? 'you' : 'hand', aboutHand(n).length), ...(is && { odd: is }) };
}
