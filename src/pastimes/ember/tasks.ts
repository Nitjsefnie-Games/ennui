import { hours, limit, MEASURED, nightsHad, often, share } from '../../core/tasks.ts';
import type { Ctx, TaleData, TaskSpec } from '../../core/types.ts';
import { sent } from './post.ts';
import type { Ember } from './rules.ts';

/** Matches in the box. The second time it is about what else lies in the drawer, and that is asked for under a number of its own. */
const [BOX, DRAWER] = [12, 4];
/** Cuts and spoons of tallow. A wick that is never cut eats twice as much: whoever cuts at every bit of smoke makes 125 cuts, whoever never does takes 170 to 210 spoons, and by a card that waits until it is long it comes to 80 and 115 to 155. */
const [CUTS, SPOONS] = [90, 165];
const again = (d: TaleData) => Number(d.n) !== BOX;
const PLACE = { p: 'ember' } as const;
const lit = { ...PLACE, key: 'lit', op: 'is', v: 'lit' } as const;
const out = { ...lit, v: 'out' } as const;
const isLeft = (ctx: Ctx, ...what: string[]): boolean => what.every((x) => ctx.world<readonly string[]>('left', []).includes(x));
const had = (ctx: Ctx, name: string): number => ctx.world<Readonly<Record<string, number>>>('had', {})[name] ?? 0;
/** Strokes of a clock. One each winter are ten of a night, or sixteen where nothing has folded yet, and one every twenty minutes 23. A card that asks for the marks on the door frame can say ten, twelve or fifteen, and not thirteen, so it takes two that share them. */
const STRIKES = 13;
/** The next time each of them has to last, for the best part of a minute at least: by a timer of five minutes for all thirteen it is light for 865. Whoever waits like that each time that it goes out has it light for 670 to 780, and whoever leaves it out for each winter 750. */
const AWAKE = 820;
/** How many habits may have to do with it, and spoons of tallow. Five are what everybody has. Whoever leaves the scissors out has four, and takes 160 to 200 spoons, since a long wick eats for two; with one habit that does something else as well it is 98 to 132. */
const [HANDS, FED] = [4, 145];
/** It goes out twice for a short time and then for a long one, over and over: every third time for so much of the night, light for so much, and so many times. Whoever makes all of them long has 140 to 230 and light for 350 to 590, and no more than 16 of them. Whoever goes by the winters has 150 to 170 of the first, or not enough light. */
const [LONG, BETWEEN, KNOCKS] = [190, 530, 15];
/** Thieves with a place at the wick, and dogs no larger than a thumb, each as it is asked for now and as it was before (`limit`). By a card for each that asks nothing it is 5 to 15 and 7 to 16, since every other time the dish is too empty and the flame too tall; by whoever sees to that first 20 to 26 and 16 to 23, and by whoever keeps the dish full and the wick short all night 12 to 24 and 12 to 25. */
const [SUPPERS, THUMBS] = [[12, 15], [13, 14]] as const;
/** Matches of a night without a hand. Without anything in its place a plain candle takes 185 to 200, with a moth in the door or a night made for the fox 150 to 175, and with both 115 to 157. One of beeswax lies down for most draughts, and takes 74 to 124, 91 to 137 with the moth alone, and 59 to 96 with both. The other two kinds mind it too little, or too much, for there to be anything to find out. */
const BARE = { '': 160, same: 160, bees: 85 } as const;
/** With felt under the door nothing gets in that one of beeswax would not lie down for: then nobody needs a hand, and nothing would have to be found out. */
const bare = (s: Ember): number | undefined => (s.kind === 'bees' && sent(s, 'felt') ? undefined : (BARE as Partial<Record<Ember['kind'], number>>)[s.kind]);

/** Nights that those on the wall ask for. */
export const tasks: Readonly<Record<string, TaskSpec<Ember>>> = {
  /** It goes dark some ninety times a night by the habits that everybody has, and all but a dozen of those are the doing of the hand that is to keep it lit. */
  box: {
    times: 2,
    asks: (s, done, ctx) => (ctx.folded && s.kind === '' && ctx.habits.some((h) => h.on && h.dos.some((d) => d.p === 'ember' && d.key === 'shield')) ? { n: done ? DRAWER : BOX } : undefined),
    called: (d) => (again(d) ? 'a night on what there is in the drawer' : 'a night on twelve matches'),
    say: (d) => (again(d)
      ? 'It is about the matches again. They were very pleased, and somebody has asked what else there is in that drawer. There are the scissors. Each time they snap, everybody on the wall ducks. And there is the tallow, and that was somebody. So it is twelve matches as before, and not so much snapping, and not so much of whoever it was.'
      : 'They have looked into your box, those on the wall. There are twelve matches in it, and whoever made them has been dead for some time. They would like it to be light when they get up. They have not said how, only that they can count to twelve.'),
    needs: (d) => [
      { say: 'matches, twelve at most', of: 'deed', name: 'ember.light', most: BOX },
      { say: 'a light in the morning', of: 'morning', so: lit },
      ...(again(d) ? [
        { say: `cuts with the scissors, ${CUTS} at most`, of: 'deed' as const, name: 'ember.trim', most: CUTS },
        { say: `times that it is fed, ${SPOONS} at most`, of: 'deed' as const, name: 'ember.feed', most: SPOONS },
      ] : []),
    ],
    well: (d) => (again(d)
      ? 'It was light when they got up, and hardly anybody had ducked. They have put everything back into the drawer, in the right order, and have shut it, and have opened it once more, to look.'
      : 'It was light when they got up, and there was something left in the box. Somebody on the wall has counted it twice, and then held up twelve fingers, for the others at the back.'),
    amiss: [
      (_, came) => `They had said twelve matches. After the twelfth they began to burn the box, and then the drawer. ${came} times it was light again, and nobody down there has closed an eye.`,
      () => 'Nobody has wasted a single match. It was dark when they got up, and they have admired how full the box is, by feel.',
      (_, came) => `Snap, went the scissors, ${came} times, and each time they have all ducked. In the morning they came out of their doors bent over, and have stayed like that, to be on the safe side.`,
      (_, came) => `It was wonderfully quiet, and the wick has grown up to the ceiling, and has eaten for two. ${came} spoons of tallow. They have asked who that was, all of it.`,
    ],
    stays: (times) => ({ p: 'ember', say: times > 1 ? 'There is a drawer below the sill, with a box of matches in it, and scissors, and a spoon. On the wall somebody opens it now and then, and shuts it again, for the sound.' : 'On the sill lies a box with matches in it that were not needed. Nobody on the wall has ever touched it. They only count it, in the evening.' }),
  },
  /** The only thing that puts it out by the habits’ own doing and by nobody else’s are the scissors, so there can be exactly so many, and something has to count them. */
  thirteen: {
    times: 2,
    asks: (_, done, ctx) => (ctx.folded && nightsHad(ctx) >= (done ? 6 : 2) && isLeft(ctx, 'chalk', ...(done ? ['egg'] : [])) ? { n: STRIKES, ...(done && { long: 1 }) } : undefined),
    called: (d) => (d.long ? 'a night on which it strikes thirteen, and each of them can be heard' : 'a night on which it strikes thirteen'),
    say: (d) => (d.long
      ? 'It is about the clock. It has struck thirteen, they all agree on that. But some say that they have only seen somebody blink. You are so quick with the match. A stroke has to be let ring: one sits up, one says “listen”, one looks for the slippers, and then it may be light again. So it is thirteen, as before, and each of them for about as long as an egg takes. And no longer than that, or somebody goes to bed.'
      : 'They have no clock down there. They have you: when the candle goes out it has struck, and when it is light again they say how late it is. Now one of them has heard of a clock that struck thirteen, and that nothing was the same after that. They would like to see. Only the scissors count. A draught has no idea what time it is.'),
    needs: (d) => [
      { say: 'scissors put it out, thirteen times, no more', of: 'tale', name: 'ember.snipped', least: STRIKES, most: STRIKES },
      ...(d.long ? [{ say: 'dark for a while, thirteen times at least', of: 'tale' as const, name: 'ember.night', least: STRIKES }] : []),
      { say: `light, ${hours(d.long ? AWAKE : 800)}`, of: 'time', so: [lit], least: d.long ? AWAKE : 800 },
      { say: 'a light in the morning', of: 'morning', so: lit },
    ],
    well: (d) => (d.long
      ? 'It has struck thirteen, and they have heard every one of them to the end. Between the seventh and the eighth somebody has finished a sock. In the morning they were all wide awake, and had their slippers on, and nowhere to go.'
      : 'It has struck thirteen. They have all stood in the street in their nightshirts and waited for whatever comes after that. It was breakfast.'),
    amiss: [
      (_, n) => (n === 0 ? 'It has not struck once. They have sat up all night with their hats on, and nobody knows how late it is.'
        : n === STRIKES - 1 ? 'It has struck twelve. Everybody has waited for one more, and so has whoever counts, who has looked for the number on the door frame and has not found it.'
        : n < STRIKES ? `It has struck ${n}. That is a time like any other, and they have gone to bed by it.` : `It has struck ${n}. At thirteen they held their breath. At fourteen somebody said that it only had a cough, and after that nobody has kept count, on either side of the wall.`),
      (d, n) => (d.long ? `It has ${n === 0 ? 'never stayed dark for as long as one needs' : `stayed dark ${often(n)} for as long as one needs`} to say “listen”. ${n === 0 ? 'They have' : 'All the other times they have'} got as far as “lis”.` : `It struck thirteen, and took its time over each. It was light for ${share(n)} of a hundred hours, and nobody can say of the others whether that was the clock.`),
      (d, n) => (d.long ? `They have heard each of them, and then they have heard the dark. It was light for ${share(n)} of a hundred hours, and somebody has said that this is no clock, this is a night.` : `It has struck thirteen, and in the morning it was dark. They are standing in the street, and would like to know whether this is it.`),
      () => 'It has struck thirteen, and in the morning it was dark. They are standing in the street, and would like to know whether this is it.',
    ],
    stays: (times) => ({ p: 'ember', say: times > 1 ? 'Over a door on the wall there is a clock with thirteen hours on it. By now somebody stands beside it with a pan and a spoon, and looks at you, and waits.' : 'Over a door on the wall somebody has painted a clock. It has thirteen hours on it and no hands, since for that they have you.' }),
  },
  /** Whatever a habit does it can do together with something else, and what comes to the same hour can go on the same habit. */
  four: {
    asks: (s, _, ctx) => (ctx.folded && s.kind === '' && had(ctx, 'ember.box') > 0 && nightsHad(ctx) >= 3 && ctx.habits.filter((h) => h.on && h.dos.some((d) => d.p === 'ember')).length > HANDS ? { n: HANDS } : undefined),
    called: () => 'a night that a child can learn by heart',
    say: () => 'There is a child on the wall who would like to know how you do it, with the light. They have begun to explain: when this is so you do that, and when that is so you do this. By then there were five of them, and more behind those, and the child can count to four. So they would like a night on which no more than four of your habits have anything to do with the candle. The rest is as before: twelve matches, and no more tallow than it takes, since that was somebody.',
    needs: () => [
      { say: 'habits at the candle, four at most', of: 'hands', p: 'ember', most: HANDS },
      { say: 'matches, twelve at most', of: 'deed', name: 'ember.light', most: BOX },
      { say: `times that it is fed, ${FED} at most`, of: 'deed', name: 'ember.feed', most: FED },
      { say: 'a light in the morning', of: 'morning', so: lit },
    ],
    well: () => 'The child knows it by heart. It has said it to all of them, and to the hens. Then it has asked what happens if one leaves out the third one, and since then everybody has had something to do at home.',
    amiss: [
      (_, n) => `There were ${n} of them. The child has got as far as the fourth, and has asked whether that was the end. They have said yes. It has not believed them.`,
      (_, n) => `The child has learnt all of it, and has counted along. It took ${n} matches. It knows now what comes after twelve, and that nobody had wanted it to.`,
      (_, n) => `It was simple, and it has eaten ${n} spoons of tallow. The child has asked who that was. They have given it something to do.`,
      () => 'The child has said it all without a mistake, and it was dark. It thinks that this belongs to it.',
    ],
    stays: () => ({ p: 'ember', say: 'On the wall a child plays candle. It stands quite still with its arms up. The others have to be the draught, and it is always the smallest who has to be you.' }),
  },
  /** Whoever comes to the light is somebody to be got rid of, and here they are not. A thief wants more in the dish than there mostly is, and the small dog a lower flame. */
  guests: {
    asks: (s, _, ctx) => (ctx.folded && nightsHad(ctx) >= 4 && 'thief' in s.guests.ends && 'fox' in s.guests.ends ? { n: 0, ...MEASURED } : undefined),
    called: () => 'a night on which you have company',
    say: () => 'It is about those who come to your candle at night. Down there they have made a list of what can become of one here. A thief can be taken out by its ear. A fox can be shown a dog as tall as three houses. They would like you to have them in for once, as other people do: a place at the wick for every thief, and for the fox the small dog. It is so fond of that one.',
    needs: (d) => [
      { say: `thieves at the wick, ${limit(d, SUPPERS)} at least`, of: 'tale', name: 'ember.joined', least: limit(d, SUPPERS) },
      { say: `small dogs for the fox, ${limit(d, THUMBS)} at least`, of: 'tale', name: 'ember.thumb', least: limit(d, THUMBS) },
      { say: 'a light in the morning', of: 'morning', so: lit },
    ],
    well: () => 'They have all been. The thieves have eaten, and have given light for it. The fox has sat before the small dog, and neither of them has said a word all evening. There is a feather on the sill. It is meant kindly.',
    amiss: [
      (_, n) => n === 0 ? 'No thief has had a place at the wick all night, and that is what they talk about on the way home.' : `${n} of the thieves have had their supper. The others had to go again, or there was not enough in the dish for two, and then they have taken all of it, and the light as well.`,
      (_, n) => `The fox has seen the small dog ${n === 0 ? 'not once' : often(n)}. ${n === 0 ? 'It has asked after it at the door, and there was nobody, or there was something with teeth.' : 'All the other times it has waited for it, and the flame was so tall that something else came round the corner, or nobody had a hand free.'}`,
      () => 'They have all been, and in the morning it was dark. One of them must have put it out on the way home, so as not to wake you.',
    ],
    stays: () => ({ p: 'ember', say: 'On the wall the fox has a chair of its own by now, at the end, where it is darkest. Nobody else sits down on it. The hens say that it is only polite.' }),
  },
  /** Something has to know how often it was by now, something else how long it is to be, and a third thing when it is time for the next one. */
  knock: {
    asks: (_, __, ctx) => (ctx.folded && nightsHad(ctx) >= 5 && isLeft(ctx, 'chalk', 'egg') && had(ctx, 'hamlet.stars') > 0 ? { n: 0 } : undefined),
    called: () => 'a night on which it goes out short, short, and long',
    say: () => 'From down there one can see another light, a very long way off. You cannot, they say: you sit too close to your own. It goes out for as long as an egg takes, and once more for as long as an egg takes, and then for as long as four of them, and then it begins again from the beginning. It has been doing that for as long as anybody can remember. They think that it is a question. They would like yours to do the same, all night, with enough light in between that one knows where the one ends and the next one begins. It would be rude not to say anything.',
    needs: () => [
      { say: `each third dark is long, ${hours(LONG)}`, of: 'time', every: 3, so: [out], least: LONG },
      { say: `light, ${hours(BETWEEN)}`, of: 'time', so: [lit], least: BETWEEN },
      { say: 'dark for a while, fifteen times at least', of: 'tale', name: 'ember.night', least: KNOCKS },
    ],
    well: () => 'Short, short, long, all night. Towards the morning the other light stayed on. It stayed on for so long that they were afraid for it. Then it went out: short, short, short, long. They have written that down, and nobody knows what it means, but it is about something else.',
    amiss: [
      (_, n) => (n < 5 ? 'It has not gone out for long at any third time. The other light has gone on asking, patiently, as one does with somebody who is reading.' : `Of every third time it was dark for ${share(n)} of a hundred hours. They were all much the same, or the long one came now after one and now after three. Over there it was quiet for a while. Then it has asked again, more slowly.`),
      (_, n) => `It was light for ${share(n)} of a hundred hours, and in the others it was dark, short, or long, nobody could say where the one ended. That is not an answer, they say. That is mumbling.`,
      (_, n) => (n === 0 ? 'It has not gone out for as long as one needs to see it. It was a very bright silence.' : `It went out for a while ${often(n)}, all night. Whoever was watching over there had gone to get something to eat in between.`),
    ],
    stays: () => ({ p: 'ember', say: 'When the candle goes out there is another light in the window, a very long way off. It goes out as well then: short, short, and long. It may only be polite.' }),
  },
  /** What everybody’s first habit does is what is not wanted, and the moth and the fox are good for something: each keeps the doors shut for a while. */
  hand: {
    asks: (s, _, ctx) => { const n = bare(s); return ctx.folded && n !== undefined && nightsHad(ctx) >= 6 && 'moth' in s.guests.ends && 'fox' in s.guests.ends && ctx.habits.some((h) => h.on && h.dos.some((d) => d.p === 'ember' && d.key === 'shield')) ? { n } : undefined; },
    called: () => 'a night without your hand',
    say: () => 'It is about your hand. On the wall it is as large as the village. It comes a hundred times in a night, and each time they hold on to something. They know that it means well. They would like to be without it for one night. As for the draughts, they have asked whether you do not know anybody who could stand in the door.',
    needs: ({ n }) => [
      { say: 'a hand held round it, never', of: 'deed', name: 'ember.shield', most: 0 },
      { say: `matches, ${n} at most`, of: 'deed', name: 'ember.light', most: Number(n) },
      { say: 'a light in the morning', of: 'morning', so: lit },
    ],
    well: () => 'No hand has come. For the first half of the night they looked up now and then. Later on somebody has waved, to see whether it was still there. It was only dark up there, and quite friendly.',
    amiss: [
      (_, n) => `It came ${often(n)}. They had just let go of everything.`,
      (_, n) => `No hand has come, and everything else has. It took ${n} matches. In the end they have all held up their own, side by side, and that was nearly as large as yours, and it was as if you had never been away.`,
      () => 'No hand has come, and in the morning it was dark. One of them has gone along the wall, feeling for yours.',
    ],
    stays: () => ({ p: 'ember', say: 'Behind the houses somebody has drawn round a hand, in chalk, as high as the roofs, so as not to forget how large it is. There is room in it for a bench.' }),
  },
};
