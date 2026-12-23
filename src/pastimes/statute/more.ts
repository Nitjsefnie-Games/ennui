import type { TaleData } from '../../core/types.ts';
import { has, serial, when, type Telling } from '../tongue.ts';
import { cap } from './words.ts';

/** What more there is to say of a trick that is an old one by now, and of whoever was stopped and had meant no harm. */

type Say = (d: TaleData) => string;
const X = (d: TaleData): string => cap(String(d.x));
/** Not for the first time. */
const again = (say: Say): Telling => has('again', say);
/** The same in instalments. What has not been done before cannot be told as something that goes on. */
const goesOn = (...parts: readonly Say[]): Telling[] => serial(...parts).map((x) => {
  const { fits } = x;
  return Object.assign(x, { fits: ((d, before) => !!d.again && fits!(d, before)) satisfies Telling['fits'] });
});
/** Somebody has been sent, or has gone themselves: a child is a child, and a goat is a goat. */
const sent = (say: Say): Telling => when((d) => !!d.again && !d.self, say);
const self = (say: Say): Telling => when((d) => !!d.again && !!d.self, say);

/** `who` did it, to `x`, which is `of`’s. */
export const TRICKS: Readonly<Record<string, readonly Telling[]>> = {
  'act:borrow': goesOn(
    (d) => `${d.who} has borrowed ${d.x}, and has left a note that says when it will be back. The note is borrowed as well.`,
    (d) => `${X(d)} has been borrowed, by ${d.who}. There is a second list now, of what has been given back. It is a clean sheet of paper.`,
  ),
  'act:lead': goesOn(
    (d) => `${d.who} went for a walk, with some bread in one pocket. ${X(d)} had nothing else to do.`,
    (d) => `${X(d)} was waiting at the gate already when ${d.who} came by. Neither of them pretends any more that it is about the bread.`,
  ),
  'act:find': goesOn(
    (d) => `${d.who} has found ${d.x}, and has asked whether it was anybody’s. ${d.of} said yes. ${d.who} had meant anybody else.`,
    (d) => `${d.who} has a gift for finding things. They only have to be put down somewhere. Today it was ${d.x}.`,
  ),
  'act:swap': goesOn(
    (d) => `${d.of} has been given a button for ${d.it}, and has been told that it is a better one than the last.`,
    (d) => `${X(d)} has gone, and there is a button. ${d.of} has laid all of them out in the yard, and has scattered some grain.`,
  ),
  'act:win': goesOn(
    (d) => `${d.who} has won ${d.x}. ${d.of} had four aces, it turns out, and had not been told.`,
    (d) => `There has been another game, and ${d.of} has lost ${d.it} in it. ${d.of} has asked for the rules. ${d.who} is still writing them.`,
  ),
  'act:mind': goesOn(
    (d) => `There is nobody like ${d.who} for looking after things, and now it is ${d.x}. Nothing has ever been so well off, and so many of them.`,
    (d) => `${d.of} has come by to see ${d.it}, at ${d.who}’s. It was quite a nice visit. There are hours for it now.`,
  ),
  'act:save': goesOn(
    (d) => `${X(d)} is in safety now, with ${d.who}. So are all the others. It is getting crowded, in safety.`,
    (d) => `${d.who} heard somebody cry for help, and ran, and saved ${d.x}. ${d.of} says that the cry was ${d.who}’s.`,
  ),
  'act:taste': goesOn(
    (d) => `${d.who} says that one taste proves nothing, since ${d.x} might have been good only there.`,
    (d) => `${X(d)} has been tasted from the one end to the other. ${d.who} can say now that it was the same all the way through.`,
  ),
  'act:finish': goesOn(
    (d) => `There was hardly anything left of ${d.x}, ${d.who} says, by the time that ${d.who} had nearly finished it.`,
    (d) => `Somebody has to finish things, says ${d.who}. ${d.of} would have liked to begin with ${d.it}.`,
  ),
  'act:judge': goesOn(
    (d) => `There were two entries this time, ${d.x} and a spoon. The spoon came second.`,
    (d) => `${X(d)} has won. ${d.who}, who was the judge, has eaten the winner, as is the custom by now.`,
    (d) => `${d.of} has asked to be on the jury, and has brought ${d.it} along. They were told that the jury is full. ${d.who} is, by now.`,
  ),
  'act:drink': goesOn(
    (d) => `${d.who} drank ${d.x}, and says that one has to be quick, before it remembers what it is.`,
    (d) => `${X(d)} was had from a glass today. ${d.who} has raised it to ${d.of}.`,
  ),
  'act:knock': goesOn(
    (d) => `${d.who} has knocked at ${d.x}, so politely that it took half the night.`,
    (d) => `“Come in,” somebody has called at last. ${d.who} was still knocking, and had not thought about what one says then.`,
  ),
  'act:sing': goesOn(
    (d) => `By request, said ${d.who}, and sang to ${d.x}. The request was ${d.who}’s.`,
    (d) => `${d.who} sang to ${d.x}, and held the last note until somebody threw a shoe. They have kept the shoe, and the note.`,
  ),
  'act:drop': goesOn(
    (d) => `${d.who} has dropped ${d.x}, and has caught it, and was so surprised by that that it fell down again.`,
    (d) => `${X(d)} has slipped through ${d.who}’s fingers. There was butter on them. There had been bread, says ${d.who}, for the purpose.`,
  ),
  'act:practise': goesOn(
    (d) => `The concert has been put off, so that ${d.who} can practise ${d.x} for a little longer.`,
    (d) => `${d.who} can do nearly all of it by heart now, on ${d.x}. It is one note. It is the pauses that are difficult.`,
  ),
  'act:talk': goesOn(
    (d) => `${d.who} and ${d.x} have talked things over. It was mostly ${d.who}.`,
    (d) => `${d.who} had something else to say to ${d.x}, and has said it with a great deal of breath.`,
  ),
  'act:lie': goesOn(
    (d) => `${d.who} has lain down on ${d.x}, only to see what everything looks like from there. It looks much the same, and warmer.`,
    (d) => `There is a pillow on ${d.x} now. ${d.who} does not know whose it is, and lies on it so that it does not get lost.`,
  ),
  'act:lean': goesOn(
    (d) => `${d.who} was only leaning, and ${d.x} was only in the way.`,
    (d) => `One leans much better with both feet off the ground, ${d.who} has found. ${X(d)} has been told so.`,
  ),
  'act:stand': goesOn(
    (d) => `That is standing, says ${d.who}, about ${d.x}. It is done with both knees bent, as far as they go.`,
    (d) => `They have measured how high ${d.who} stands. It is about as high as ${d.x}, and then a hat.`,
  ),
  'act:fall': goesOn(
    (d) => `${d.who} has slipped. It happens at the same spot every time, and there is a cushion there by now.`,
    (d) => `${d.who} fell, at about the usual time. Several people had come to see it, and one had brought a chair.`,
  ),
  'act:glance': goesOn(
    (d) => `At a glance, says ${d.who}, ${d.x} is quite well written, up to the third page.`,
    (d) => `${d.who} glanced at ${d.x}, in passing. ${d.who} has been passing since noon.`,
  ),
  'act:hold': goesOn(
    (d) => `${d.who} held ${d.x} against the light. It shone through, and so did what ${d.of} thinks of ${d.who}.`,
    (d) => `${d.who} has held up ${d.x} the wrong way round, and has learnt that people are no kinder backwards.`,
  ),
  'act:copy': goesOn(
    (d) => `${d.who} has copied out ${d.x}, and has made it a little better in two places.`,
    (d) => `There are several copies of ${d.x} about. ${d.of} was asked which is the real one, and has pointed at one of ${d.who}’s.`,
  ),
  'act:recite': goesOn(
    (d) => `${d.who} has recited ${d.x}, with feeling. ${d.of} was moved, and then remembered whose it was.`,
    (d) => `${d.who} got stuck in the middle of ${d.x}, and has asked ${d.of} for a hint.`,
  ),
  'act:wade': goesOn((d) => `${d.who} has waded into ${d.x} as far as the shoulders, and out again. It was on the way.`),
  'act:hide': goesOn((d) => `${d.who} hid in ${d.x}, and nobody came to look. ${d.who} counted to a hundred, and then used the time.`),
  'act:sneeze': goesOn(
    (d) => `${d.who} felt it coming, and went over to ${d.x} with it.`,
    (d) => `It was the dust, says ${d.who}, who had brought some along, and had held it under ${d.x}.`,
  ),
  'act:hat': goesOn((d) => `${d.who} has put another hat on ${d.x}. The first one has a hole in it, as one could see, until then.`),
  'act:clean': goesOn((d) => `${d.who} is back with a cloth. ${X(d)} has got dirty again, exactly where one looks through.`),
  'act:draw': goesOn(
    (d) => `${d.who} has drawn ${d.x} once more, and has put in what they are having, and how much of it.`,
    (d) => `The drawing of ${d.x} is nearly finished, says ${d.who}. Only the soup keeps changing.`,
  ),
  'act:straighten': goesOn(
    (d) => `${d.who} has straightened ${d.x} again. It had bent back in the night, from habit.`,
    (d) => `${X(d)} is perfectly straight by now. ${d.who} goes on with it all the same, so as not to get out of practice.`,
  ),
  'act:mend': goesOn((d) => `${X(d)} was as good as new. ${d.who} has mended it all the same, one step further over.`),
  'act:paint': goesOn((d) => `${d.who} has given ${d.x} a second coat. Each coat comes to about a yard.`),
  'act:whisper': goesOn((d) => `It has only been whispered. ${d.who} had to whisper it quite loudly, for the ones at the back.`),
  'act:hint': goesOn((d) => `${d.who} has not said a word about ${d.x}. ${d.who} has only pointed.`),
  'act:deny': goesOn((d) => `${d.who} has denied ${d.x} once more. There were some who had missed it.`),
  'act:take': goesOn((d) => `${d.who} has taken ${d.x}, just like that. It looks quite old-fashioned by now.`),
  'thing:keyhole': goesOn((d) => `${d.who} knows four kitchens by now, all of them in the shape of a keyhole.`),
  'thing:curtain': goesOn((d) => `${d.who} kept so still behind the curtain that somebody drew it.`),
  'thing:hedge': goesOn((d) => `${d.of}’s hedge has been out again in the night. It stands one step further on, and is out of breath.`),
  'thing:gate': goesOn((d) => `${d.who} has moved the gate, and has then gone through it, to show that one still can.`),
  'thing:letter': [
    sent((d) => `It still says nothing about letters. ${d.who} has made sure of that, and has gone on to the second page of ${d.x}.`),
    self((d) => `There is no line about letters yet. ${d.who} has made sure of that, with ${d.x} between the teeth.`),
  ],
  'thing:candle': goesOn((d) => `The board does not mention candles, and after ${d.who} had been there it was too dark to say so.`),
  'thing:duck': goesOn(
    (d) => `${d.who} had asked it whether it was a goose. It was quite clear about that, for a duck.`,
    (d) => `${d.of} had taught the duck to walk like a goose, for its own good. ${d.who} was not fooled.`,
  ),
  'thing:hen': goesOn(
    (d) => `${d.who} has explained to ${d.of} what the difference is between a goose and a hen. ${d.of} used to have one of them.`,
    (d) => `The hens have heard that they are not on the board. ${d.who} was the one who told them.`,
  ),
  'thing:egg': goesOn(
    (d) => `An egg is not anything yet, says ${d.who}, and had two.`,
    (d) => `${d.who} went to look at ${d.of}’s eggs, and has looked at them until there were none.`,
  ),
  'thing:cake': goesOn(
    (d) => `It was round, and sweet, and had no lid. ${d.who} was able to prove all three, while it lasted.`,
    (d) => `${d.of} had put a lid on the cake. ${d.who} has taken it off, and there it was, a cake.`,
  ),
  'thing:cheese': goesOn((d) => `There are holes in ${d.x}, says ${d.who}, as there are in the law. There were.`),
  'thing:soup': goesOn((d) => `${d.who} has been at the soup. Nobody can say where it is now. That is the good thing about soup.`),
  'thing:pan': goesOn((d) => `${d.who} has gone over to the large pan. It says rather more than the small one did.`),
  'thing:door': goesOn((d) => `${d.who} and the door are on good terms by now. It waits until it is its turn, and then it creaks.`),
  'thing:bed': goesOn((d) => `${d.of} has moved over a little. It was either that or having to talk about it. ${d.who} says that it is a good bed.`),
  'thing:diary': goesOn(
    (d) => `${d.of} has begun to write more clearly, and to explain who everybody is. ${d.who} is glad of that.`,
    (d) => `${d.who} has got as far as today in ${d.of}’s diary, and is waiting.`,
  ),
  'who:two': goesOn((d) => `Two people did it, of whom ${d.who} was one. Both of them have been asked, and it was the other half.`),
  'who:child': [
    sent((d) => `“Who told you to?” they asked the child. It had ${d.x} under one arm, and pointed at ${d.who} with the other.`),
    sent((d) => `${d.who} has sent a child for ${d.x}, and then another one, to see what was keeping the first.`),
    sent((d) => `A child was seen with ${d.x}. ${d.who} was seen behind a tree, and says that one may stand behind a tree.`),
    sent((d) => `The child that had been sent for ${d.x} has sent a smaller child. ${d.who} says that it is getting hard to keep up.`),
    sent((d) => `The child has told ${d.who} what it costs by now, to go and see about ${d.x}. It has read the board as well, and knows what it is worth.`),
    self((d) => `${d.who} is a child, and the board is about grown people. It is the first thing about being seven that has turned out well.`),
    self((d) => `${d.who} has asked how long one goes on being a child. It is because of ${d.x}, and of how many more there might be.`),
    self((d) => `Nobody may, it says. ${d.who} has read it out to ${d.of}, with a full mouth, and has asked who that is.`),
  ],
  'who:asleep': [
    again((d) => `${d.who} walks about while asleep, and woke up with ${d.x}. It could have been anything, says ${d.who}.`),
    again((d) => `${d.who} was fast asleep, and has said so, without opening an eye.`),
    again((d) => `They tried to wake ${d.who}, on the way to ${d.x}. ${d.who} asked not to be, in a clear voice.`),
  ],
  'who:goat': [
    sent((d) => `It was the goat. It had a list with it, in ${d.who}’s writing, and has eaten the list.`),
    sent((d) => `The goat was seen near ${d.x}. It had been told to look as though it had thought of it by itself. ${d.who} had shown it how.`),
    self((d) => `The board is about people. The goat has seen to ${d.x}, and has then looked round for the people.`),
    self(() => 'It was the goat. Somebody has read the law to it. It listened to the end, and then ate the part about people.'),
  ],
  'when:dusk': goesOn((d) => `It was still light, says ${d.who}. One could see quite clearly how dark it was.`, (d) => `${d.who} came by between the day and the night, where nobody has written anything yet. It is only narrow, and ${d.who} went sideways.`),
  'when:dawn': goesOn((d) => `${d.who} gets up earlier every time, because of ${d.x}. Before long it is going to be the evening before.`),
  'when:night': goesOn((d) => `${d.who} has slept all day, so as to be up when it does not count. It was about ${d.x}.`),
  'when:day': goesOn((d) => `It was broad daylight. ${d.who} waved.`),
  'why:claim': [
    ...goesOn(
      (d) => `${d.of} has written a name on ${d.it}. ${d.who} has written another one over it, more neatly.`,
      (d) => `${d.who} now says “mine” to everything on the way, once in the morning, so as not to have to stop each time.`,
      (d) => `${d.of} has asked whether anything is still ${d.of}’s. ${d.who} has promised to go through it, when there is time.`,
    ),
    again((d) => `“Whose is that?” somebody asked, about ${d.x}, and ${d.who} was able to help.`),
    again((d) => `It is ${d.who}’s own, says ${d.who}, about ${d.x}. It has only been living at ${d.of}’s.`),
    again((d) => `${d.who} says to have known ${d.x} when it was that small. ${d.of} has begun to have doubts.`),
  ],
  'why:askit': [
    ...goesOn(
      (d) => `${d.who} has asked ${d.x}, and gave it plenty of time. Then ${d.who} thanked it.`,
      (d) => `${d.who} has put it to ${d.x} in such a way that it only had to say nothing.`,
      (d) => `${d.of} has begun to talk to ${d.it} as well, in the evenings. It is about ${d.who}, and it does not say anything about that either.`,
    ),
    again((d) => `“May I?” said ${d.who} to ${d.x}. It was so quiet that one could have heard a no.`),
    again((d) => `${d.who} has asked ${d.x} twice, out of politeness. The second time it said even less.`),
    again((d) => `${d.who} has asked ${d.x}. It has not refused anybody yet, and ${d.of} would like to have a word with it about that.`),
  ],
  'why:sleep': goesOn(
    (d) => `Between two and four in the morning ${d.of} says yes to everything, ${d.who} has found out, and has brought a list.`,
    (d) => `${d.who} had asked, and ${d.of} had turned over. That is the side for yes.`,
  ),
  'why:cough': [
    ...goesOn(
      (d) => `${d.who} is not well, and has been told by somebody that ${d.x} would help.`,
      (d) => `They have asked ${d.who} how long this has been going on. “Since the law,” said ${d.who}, and coughed.`,
    ),
    again((d) => `${d.who} had forgotten to cough, and has gone back to where it was, and has coughed.`),
    again((d) => `It is a dry cough today. ${d.who} would like it to be noted, with the time, and that it was before ${d.x}.`),
  ],
};

/** Of whoever wants this, beside what is said the first time. */
export const STOPPED: Readonly<Record<string, readonly [Say, Say]>> = {
  bird: [(d) => `${d.who} had even asked, and there was a yes. The law has been read out to both of them.`, (d) => `${d.who} would have had the goose for supper, with permission. There was the permission, and there was the goose, and there was the board.`],
  pie: [(d) => `Somebody had offered ${d.who} a piece of pie. It was a kind thought, and it is forbidden.`, (d) => `${d.who} was invited to a pie, and went, and stood outside with it, as one may not.`],
  noise: [(d) => `${d.who} rang once, by day, very softly, to see whether that would do. It would not.`, (d) => `${d.who} has been told that there is to be no noise. ${d.who} was only going to ask what the time was.`],
  seat: [(d) => `“Do sit down,” somebody said to ${d.who}. They have both looked at the board, and are both standing.`, (d) => `${d.who} has been offered a seat, and has had to refuse it. Now nobody sits there, and they all look at it.`],
  letter: [(d) => `${d.who} got a letter, and it was for ${d.who}. By the time that this had been settled it was dark.`, (d) => `Somebody wanted to read a letter out to ${d.who}, and has read out the board instead.`],
  well: [(d) => `${d.who} had gone somewhere else with the towel, so as not to be a nuisance. There is a law about somewhere else, too.`, (d) => `${d.who} stood before the water with a towel, and has gone home again with a dry towel.`],
  dark: [(d) => `${d.who} had knocked, and had asked whether they were still using the light. They were not. It had to stay on.`, (d) => `${d.who} has asked nicely about the light. Everybody agreed. It is still burning, and they are all sitting round it, sorry.`],
  window: [(d) => `${d.who} was asked in, to see what they were having. ${d.who} may not look. It smelt like soup.`, (d) => `They have waved to ${d.who} through the window. ${d.who} had to look the other way, and waved in that direction.`],
  fence: [(d) => `${d.who} and the neighbour had agreed about the fence, over a glass of something. They have had to disagree again, in front of witnesses.`, () => `The fence was to go half a yard to the left, and everybody was for it. It has stayed where it is, and is the only one who is pleased.`],
  secret: [(d) => `${d.who} had been asked for it, and had nodded, and had taken a deep breath. That is as far as it is allowed to go.`, (d) => `“You may tell me,” somebody has said to ${d.who}. “No,” said ${d.who}. “I may not.” It is the talk of the village, that there is something.`],
  kid: [(d) => `${d.who} had asked first, as one is told to when one is seven, and has been told what comes of that.`, (d) => `There was a piece left over, and it was for ${d.who}. Somebody went and read the law to a child.`],
  goat: [() => 'The goat had found something that nobody wanted, and may not have it. It has begun on somebody’s sleeve.', () => 'The goat has been stopped in the middle of a stone. It has kept its mouth open since, so that everybody can see how little there is in it.'],
  own: [(d) => `${d.who} went to fetch the goose in for the night, and was asked whose goose it was. It took so long that the goose has gone to bed by itself.`, (d) => `${d.who} has a goose, and may not take it. The goose may take ${d.who}, as far as anybody can see, and has.`],
  school: [(d) => `${d.who} was not allowed to ring, and has gone from door to door instead, and has said “ding”.`, () => 'There was no school today, as nobody could be told that there was. The teacher has gone through it all alone, and knew most of it.'],
  baby: [(d) => `${d.who} may not sing to the baby, and has told it so. The baby has replied.`, (d) => `${d.who} stood by the cradle and moved both lips. The baby is not that easily taken in.`],
  granny: [() => 'The egg for somebody who is ill has got as far as the board. It is there now, and is getting no fresher.', () => 'An egg was to be taken to somebody in bed. The one in bed has got up, and has come for it, and may not take it either.'],
  nap: [(d) => `${d.who} was found lying on the bench, with a hat over the face, and was read the law through the hat.`, (d) => `${d.who} has only sat on the ground beside the bench, and has put a hand on it. It is not the same.`],
  cook: [(d) => `${d.who} cooked, and could not say how it was. Everybody else could, and did.`, (d) => `${d.who} has made a soup by ear.`],
  mend: [(d) => `${d.who} has a hole in the roof, and somebody’s word for a ladder, and is not allowed to put the two together.`, (d) => `The ladder leans where it leaned. ${d.who} has asked for it every day, and gets it every day, up to the board.`],
  post: [(d) => `${d.who} has a bag full of letters, and has been told to put them down. They are lying in the road, in alphabetical order.`, (d) => `${d.who} went round without the letters today, and has told everybody that there is one for them.`],
  lost: [(d) => `${d.who} walked past the lost hen twice, looking the other way. The hen has begun to walk after ${d.who}, calling.`, (d) => `“Colder,” said ${d.who}, and “warmer”, and “very warm”, until somebody else had found the hen.`],
  bath: [(d) => `It is Saturday, and there is water in the trough, and ${d.who} has read out the law to all concerned. There were cheers.`, () => 'Nobody may be washed in the trough. The child has grown a shade darker, and is hard to tell from the evening.'],
  bed: [(d) => `${d.who} has slept on the floor, with one hand on the bed, so that it would not think anything.`, (d) => `${d.who} asked whether one may make the bed, at least. One may. ${d.who} has made it eleven times.`],
  wick: [(d) => `${d.who} went to bed with the light on, and with a sheet over the head, and could still tell that it was there.`, (d) => `${d.who} has sat up with the candle, as it may not be put out. They have run out of things to say to each other.`],
  view: [(d) => `${d.who} has hung a cloth before the window, so as not to look out of it by mistake, and has gone out twice to see what it looks like from there.`, (d) => `${d.who} sits with the back to the window, and asks everybody who comes in what there is to be seen.`],
  hedge: [(d) => `${d.who} has put the shears away again. The hedge had seen them, and has grown since, out of spite.`, (d) => `Birds have moved into ${d.who}’s hedge. They have been told that it is only until the law is changed, and have sent for the others.`],
  confess: [(d) => `${d.who} took somebody aside, and led them all the way round the shed, and could then only say that it was a fine evening.`, (d) => `${d.who} would like it to be known that there is something. More than that is not allowed.`],
  notes: [(d) => `${d.who} has written “see yesterday” in the diary, and may not.`, (d) => `${d.who} has asked the others what is in the diary. They all seemed to know.`],
};
