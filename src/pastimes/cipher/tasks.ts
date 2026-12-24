import { hours, nightsHad, often, share } from '../../core/tasks.ts';
import type { TaleData, TaskSpec, Told } from '../../core/types.ts';
import type { Coin } from './coined.ts';
import type { Cipher } from './rules.ts';
import { partsOf } from './tongue.ts';

/** A word for each season, and for how much of it that was the last that was heard, of 250. By whatever comes every few minutes it is 145 to 230, by the first snow and the thaw all of it, and by the week before winter 210. Nothing says that it is summer. */
const YEAR: readonly (readonly [season: string, word: string, w: Coin])[] = [['spring', 'nest', 'tree*bird'], ['summer', 'sun', 'fire*moon'], ['autumn', 'leaf', 'wind*tree'], ['winter', 'ice', 'stone*water']];
const QUARTER = 140;
/** There are 40 seasons in a night. Whoever says it each time that they are called has said it 130 to 200 times. */
const LAID = 60;
const STORY: readonly Coin[] = ['cat*shrink', 'grow*water', 'water*cat'];
const DRY: Coin = 'water*not';
/** How often it is told by the draughts is 23 to 32 times, by whatever comes with a stone once, and by the smoke 3 to 8 times. In turn it is 19 to 32 times with chalk, and 4 to 16 by luck. */
const [TOLD, TURNS] = [12, 16];
/** The last word of the story sends the cat out. By one who calls it back it is there for 21 hours, since nobody listens to the same for the 25th time, and by a word that brings it along in the same breath for 49 and more. */
const CAT = 400;
const [RING, WIDE] = [4, 6];
/** Of the 50 to 100 words that are heard in a night by the draughts. */
const STEPS = 40;
/** Some of the words put a fire out, and so do some of the habits that there are. */
const LIGHT = 800;
/** Words that somebody has found before anybody thinks of having them dance. */
const MANY = 20;

/** Whether these are riddles that can be asked for by now. */
const canFind = (s: Cipher, words: readonly Coin[]): boolean => s.coined.step === 2 && words.every((w) => partsOf(w).every((x) => s.words.includes(x)));
const dry = (d: TaleData): boolean => String(d.words).includes(DRY);
const wide = (d: TaleData): boolean => Number(d.n) === WIDE;
const cipher = (key: string, op: 'is' | 'isNot', v: string) => ({ p: 'cipher', key, op, v }) as const;
/** How long one of the words of the year was the last one, and what they did when it was not. */
const known = (n: number, when: string, word: string, never: string, else_: string): string => (n < 5 ? `In ${when} nobody has said “${word}”. ${never}` : `In ${when} “${word}” was the last that they had heard for ${share(n)} of the 25 hours that there are of that in a hundred. In the others ${else_}`);

/** Why nothing (or, where there was nobody to do them, no more than `n`) came of the words of a night, where that is no matter of their order: fewer were said than it takes (`few`), and the yard says one by itself now and then, the others came in the same breath as the first, or nobody was there. */
function lost(told: Told, n: number, few: number): 'silent' | 'nobody' | 'breath' | undefined {
  const [heard, drowned, nobody] = [told('cipher.word-heard'), told('cipher.word-drowned'), told('cipher.word-nobody')];
  return n === 0 && heard + drowned + nobody < few ? 'silent' : n === 0 && drowned > heard ? 'breath' : nobody > heard ? 'nobody' : undefined;
}

/** Nights that those behind the wall ask for. They hear every word that is made of two, and each is a riddle that a hand has solved, or solves for this. */
export const tasks: Readonly<Record<string, TaskSpec<Cipher>>> = {
  /** Two of the seasons say that they are there, one says so a week too soon, and one says nothing. */
  year: {
    asks: (s) => (canFind(s, YEAR.map(([, , w]) => w)) ? { words: YEAR.map(([, , w]) => w).join(' ') } : undefined),
    called: () => 'a night on which they know what time of year it is',
    say: () => 'They have no window, behind the wall. One of them wears a scarf all year, to be on the safe side. They would like to be told what it is out there, by one of the words that are made of two: “nest” in spring, “sun” in summer, “leaf” in autumn, and “ice” in winter. Once is enough, and then they would like to be left in peace with it. If there is one among them that you have not found yet, it is the next riddle that they ask you, in Cipher.',
    needs: () => [
      ...YEAR.map(([season, word, w]) => ({ say: `“${word}” the last word in ${season}, ${hours(QUARTER, 25)}`, of: 'time' as const, so: [{ p: 'hamlet', key: 'season', op: 'is' as const, v: season }, cipher('word', 'is', w)], least: QUARTER })),
      { say: `times that a habit lays one sign on another, ${LAID} at most`, of: 'deed', name: 'cipher.lay', most: LAID },
    ],
    well: () => 'They have known it each time. At “nest” the scarf came off, at “sun” somebody lay down beside the chisel with a handkerchief over their face, at “leaf” they have all sighed, and at “ice” the scarf went on again. After ten years of that they have asked whether anything else happens out there.',
    amiss: [
      (_, n) => known(n, 'spring', 'nest', 'The scarf has stayed on. It has moths by now, and they are the only ones in there who know what time of year it is.', 'the scarf went on and off, and somebody has a cold.'),
      (_, n) => known(n, 'summer', 'sun', 'They have sat round a candle with their mittens on, and have told each other that it is bound to come.', 'they sat there with their mittens on, and it was the best day of the year.'),
      (_, n) => known(n, 'autumn', 'leaf', 'And they had borrowed a rake.', 'they lay there to get brown, and it has rained on them, through the slot.'),
      (_, n) => known(n, 'winter', 'ice', 'One of them has gone for a swim. One could hear it, once.', 'one of them has gone for a swim, and has had to be knocked loose.'),
      (_, n) => `They have been told ${n} times. “We know,” they have called back, in the end all of them together. They had known it for hours.`,
    ],
    stays: () => ({ p: 'cipher', say: 'Beside the slot there is a nail, and on some days a scarf hangs on it. Then it is warm in there, or they think so.' }),
  },
  /** Each word has to know which one was before it. The last of them sends the cat out, and whoever only calls it back is not listened to for long. */
  story: {
    times: 2,
    asks: (s, done) => { const words = [...STORY, ...(done ? [DRY] : [])]; return canFind(s, words) ? { words: words.join(' '), n: done ? TURNS : TOLD } : undefined; },
    called: (d) => (dry(d) ? 'a night with a story that ends well every other time' : 'a night with a story'),
    say: (d) => (dry(d)
      ? 'It is about the kitten. The small one knows the story by heart, and has begun to lie awake over it. In the end the kitten is wet, each time, and nobody does anything about it. So there is to be a towel: “kitten”, “puddle”, “insult”, and the next time “kitten”, “puddle”, “towel”, and then the one again, and then the other, always in turn. Only towels would be no good either. That would be no story, says the small one, that would be advice. And the cat is to be there, as before.'
      : 'Somebody small, behind the wall, does not sleep without a story, and it has to be the one with the kitten. It has three words: “kitten”, “puddle”, “insult”. One has to wait after each until it has been pictured, and after the last one it goes “again”, and begins from the beginning. Yesterday whoever tells it fell asleep at the puddle, and was woken up for that. They ask whether you have somebody who could do it. The cat ought to be in the yard, so that one can point at it.'),
    needs: (d) => [
      { say: dry(d) ? 'times that the one end comes after the other, sixteen at least' : 'times that it is told to the end, twelve at least', of: 'tale', name: 'cipher.heard', least: Number(d.n) },
      { say: `a cat in the yard, ${hours(CAT)}`, of: 'time', so: [cipher('cat', 'isNot', 'gone')], least: CAT },
    ],
    well: (d) => (dry(d)
      ? 'Wet, and dry, and wet, and dry. At each puddle the small one has pulled the blanket up to its nose, although it knew. In the morning it has said that it was never about the kitten. Nobody has asked any further.'
      : '“Kitten,” it went, and “puddle”, and “insult”, and “again”. The cat sat there, and at each “insult” it has looked round for whoever was meant. Towards the morning nobody said “again” any more. They have all held their breath, and nobody wanted to be the first to be glad.'),
    amiss: [
      (d, n, told) => (lost(told, n, STORY.length) === 'silent' ? 'Nobody has told it. The small one lay there with its eyes open, and each of them has waited for one of the others to begin.'
        : lost(told, n, STORY.length) === 'breath' ? 'It was told in one breath, each time. They have heard “kitten”, and before anybody had a kitten before them all the rest was over. The small one has said “again”, but not as one says it when one has liked something.'
        : dry(d)
        ? n === 0 ? 'Not once has the one end come after the other. The kitten was wet all night, or it was dry all night, and the small one would like to speak to whoever is telling this.' : `The one end has come after the other ${often(n)}. In between it was the same one twice running, and then somebody small has sat up, and has asked whether anybody in here can count to two.`
        : n === 0 ? 'It was not told to the end once. The small one has got up, and has explained it to all of them: first the kitten, and then one waits. Then the puddle, and one waits. And only after that may anybody be offended.' : `It was told to the end ${often(n)}. After that they had to think of something themselves, and have tried it with a hen. It was not the same.`),
      (_, n) => `The cat was there for ${share(n)} of a hundred hours. At the first “insult” it has got up and left, as anybody would. After that they have pointed at the place where it had been.`,
    ],
    stays: (times) => ({ p: 'cipher', say: times > 1 ? 'Low down on the wall somebody has scratched a kitten and a puddle, and beside them there is a very small towel, on a nail, at the height of a kitten.' : 'Low down on the wall somebody has scratched a kitten and a puddle. They have pressed so hard at the puddle that one can see through.' }),
  },
  /** Which words these are is up to whoever has found them. What they do in the yard comes along. */
  ring: {
    times: 2,
    asks: (s, done, ctx) => (s.coined.tried.length >= MANY && nightsHad(ctx) >= 1 ? { n: done ? WIDE : RING } : undefined),
    called: (d) => `a night on which ${wide(d) ? 'six' : 'four'} words dance in a ring`,
    say: (d) => (wide(d)
      ? 'It is about the dance. All those have complained who had to sit and watch. So it is to be six of them this time, in one ring: each holds on to the one before it, and none of them comes round again before the other five have. And a fire, as before. Nobody has said what happened when it was out for a moment.'
      : 'They have noticed something about your words. Each of them is made of two signs, and so it has two hands. “Nest” ends with the bird, and “egg” begins with it, and so the one can hold on to the other. They would like to see four of them dance in a ring, all night: each holds on to the one before it, and the first one to the last, and none comes round again before the other three have. Which four is your affair. Only one at a time, or somebody gets trodden on. And there should be a fire. In the dark one never knows whose hand it is.'),
    needs: (d) => [
      { say: `steps hand in hand, with no word twice among the last ${wide(d) ? 'six' : 'four'}, forty at least`, of: 'tale', name: 'cipher.heard', least: STEPS },
      { say: `a fire that is awake, ${hours(LIGHT)}`, of: 'time', so: [cipher('fire', 'isNot', 'gone'), cipher('fire', 'isNot', 'asleep')], least: LIGHT },
    ],
    well: (d) => (wide(d)
      ? 'There were six of them, and it went round like a wheel. Whoever carves has beaten time. In the morning they were all back on their stones, very straight, and out of breath, and two of them stood the wrong way round.'
      : 'They have danced until it was light, with one hand in front and one behind, and nobody was left over. Since then those four will not stand apart on any stone. They say that it is because of the draught.'),
    amiss: [
      (d, n, told) => (lost(told, n, Number(d.n)) === 'nobody' ? `${n === 0 ? 'Nobody has danced. It' : `It was ${n === 1 ? 'one step' : `${n} steps`}, all in all. Then it`} was the turn of a word that somebody in the yard has to do, and there was nobody left in the yard. The others have kept its place until the morning.`
        : lost(told, n, Number(d.n)) === 'silent' ? 'There was hardly a word all night, so nobody has danced. They had pushed the benches against the wall, and in the morning they have pushed them back.'
        : lost(told, n, Number(d.n)) === 'breath' ? 'Each time they have all jumped up in the same breath, and only the first of them was seen. That is no ring, somebody said from under it, that is a heap.'
        : n === 0 ? 'Nobody has danced. They have all stood along the wall with one hand out, and somebody said that it is always like that at first. It was like that until the morning.' : `It was ${n === 1 ? 'one step' : `${n} steps`}, all in all. Then somebody has let go, or has come round again too soon, and each time the whole ring has said that it was not them.`),
      (_, n) => `There was a fire for ${share(n)} of a hundred hours. In the others they have danced in the dark, and now two of them are engaged who had both meant somebody else.`,
    ],
    stays: (times) => ({ p: 'cipher', say: times > 1 ? 'Before the wall the floor is worn down in a ring, and there is a wider one round it. In the middle lies a shoe. No sign has feet, and nobody has asked for it back.' : 'Before the wall the floor is worn down in a ring. It is not a large one. Four could just do it, if they know each other.' }),
  },
};
