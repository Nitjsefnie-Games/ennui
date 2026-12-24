import type { TaleData, TaleSpec } from '../../core/types.ts';
import { from, has, serial, when } from '../tongue.ts';
import { IDEAS } from './ideas.ts';
import { sayIt, sayOut, the, type Idea, type Made, type Thing, type Word } from './tongue.ts';

/** What is told of the words that there were none for. */

const cap = (x: string): string => x.charAt(0).toUpperCase() + x.slice(1);
const idea = (d: TaleData): string => IDEAS[String(d.w)]?.tells ?? 'So there is a word for that.';
const W = (d: TaleData): string => cap(d.w ? sayIt(d.w as Word) : 'somebody');
const by = (d: TaleData): string => (d.by ? the(d.by as Thing) : d.early ? 'somebody behind the wall' : 'somebody down there');
const By = (d: TaleData): string => cap(by(d));

/** For what there is no word, how they come to ask, and what is said when there is one. The easiest first. What nobody does is asked for behind the wall as well, before anybody has been below the floor. */
export const WANTS: readonly (readonly [w: Made | Idea, asks: string, right: (d: TaleData) => string])[] = [
  ['sleep+sing', 'They have cut “sleep” for years, down there, and it has never said anything about the noise. There is no word for “snore”.', (d) => `${By(d)} does it once for them, and everybody is awake. It goes into the stone at once.`],
  ['fire*water', 'Something is on the boil back there, and the lid goes up and down, and nobody is under it. There is no word for “steam”.', idea],
  ['rise+fall', 'Something small has come to the edge of the crack, gone up, come down, and gone up. They would like to put that on a stone, and there is no word for “hop”.', (d) => `${By(d)} goes up, comes down, and looks round as if it had been somewhere.`],
  ['come+go', '“Come” they have, and “go”. For somebody who has meant both from the beginning there is nothing. How does one say “visit”?', (d) => `${By(d)} has been, has looked at everything, and is off. That was a nice one, they say.`],
  ['not*sleep', 'Somebody small has been told to sleep, and does not, and it cannot be said what they are doing instead. There is no word for “wake”.', idea],
  ['sing+shrink', 'Whatever they call out down there comes back to them, a little less of it each time. They have asked it what it is called. There is no word for “echo”.', (d) => `${By(d)} sings it, and there is less and less of it, and the last bit is theirs.`],
  ['grow+shrink', 'It is so quiet down there that one hears it, in and out. Somebody has looked for the word, and there is none for “breathe”.', (d) => `${By(d)} gets larger, and then smaller. They have done it along without noticing, and now they notice.`],
  ['bird*stone', 'The bird has sat on something for days, and it looks like a stone, and is no stone. There is no word for “egg”.', idea],
  ['shrink+go', 'The other chisel was there a moment ago. It has not gone, they say, one would have seen that. There is no word for “vanish”.', (d) => `There was ${by(d)}, and there is not. They have cut that one rather small.`],
  ['rise+sleep', 'They want to know what birds do at night. “Sleep” does not say where. There is no word for “roost”.', (d) => `${By(d)} is up there with its eyes shut. So that is where.`],
  ['wind*door', 'It has gone cold in there, and somebody asks where from. It comes in where it is almost shut. There is no word for “draught”.', idea],
  ['fall+rise', 'They have let go of something, and it has not stayed down. There is no word for “bounce”.', (d) => `${By(d)} has come down, and has not left it at that.`],
  ['rise+sing', 'Every morning somebody up here gets up and says so, and they can hear it down there. There is no word for “crow”.', (d) => `${By(d)} gets up, and lets it be known. They had thought that it would be longer.`],
  ['cat*me', 'You have sat down, and now you cannot get up. They have heard you say so. There is no word for “lap”.', idea],
  ['fall+grow', 'Something has come down through the crack that was no larger than a crumb, and by now it is. There is no word for “sprout”.', (d) => `${By(d)} comes down, and there is more of it. They have put the crumb in a pot.`],
  ['sing+sing', 'Somebody small has been asking for the same thing all evening. There is no word for that, they say, and there ought to be. “Nag.”', (d) => `${By(d)} sings it, and sings it. They had understood it the first time, and that is just the point.`],
  ['many*fire', 'Somebody has put their head out at night, and has seen a great many of them, a long way up. There is no word for “stars”.', idea],
  ['go+come', 'They have a word for those who leave, and one for those who arrive. That it could be the same person had not occurred to anybody. There is none for “return”.', (d) => `${By(d)} goes, and there it is again, as good as new. They have read that one to each other twice.`],
  ['grow+sing', 'One of them has cut a very long line, once, and still talks about it. There is no word for “boast”, and so nobody can say anything.', (d) => `${By(d)} has made itself large, and tells everybody. Down there somebody has become very quiet.`],
  ['fire*shrink', 'They know what a fire is, and this is hardly one. It stands on a saucer. There is no word for “candle”.', idea],
  ['fall+sleep', 'It is a way of lying down, they say, only that one does not mean to. There is no word for “faint”.', (d) => `${By(d)} comes down, and lies there. They have sent up something to put under its head.`],
  ['sing+fall', 'Somebody does it each time they pick up the chisel. It is not much of a song, and it goes downwards. There is no word for “sigh”.', (d) => `${By(d)} does it, and one can hear it go down, all the way to the chisel.`],
  ['water*moon', 'The water comes and goes, and they have worked out whom it goes by. There is no word for “tide”.', idea],
  ['come+grow', 'They have seen a shadow come towards them along the wall, and it was their own. There is no word for what it did. “Loom.”', (d) => `${By(d)} comes, and goes on coming. They have moved the lamp.`],
  ['shrink+fall', 'They had a piece of ice down there, once, and nobody believes them. There is no word for “melt”.', (d) => `There is less of ${by(d)}, and it is lower. Now somebody will have to believe them.`],
  ['me*me', 'They have wanted to know what it is that you have so much of. There is no word for “boredom”. They had thought that you would have one.', idea],
  ['rise+shrink', 'They have asked what that is, up there, that is so small. It is not small, you say. There is no word for “soar”.', (d) => `${By(d)} goes up until there is hardly any of it. For a long time they look at the place where they suppose the sky to be.`],
  ['fall+go', 'There is a puddle down there, and in the puddle there was a chisel. There is no word for “sink”.', (d) => `${By(d)} goes down, and that is the last of it. They keep a minute’s silence, for the chisel.`],
  ['come*door', 'Three times, and then it is quiet. Nobody has dared to look. There is no word for “knock”.', idea],
  ['sing+sleep', 'Somebody small will not go to bed. There used to be a way of doing it, with a tune, and there is no word for “lull”.', (d) => `${By(d)} hums it, and is gone before the end. Down there it has worked as well, only on the wrong one.`],
  ['sleep+come', 'One of them has turned up at the wall at night, with a chisel in one hand and both eyes shut. It is a very good line. There is no word for “sleepwalk”.', (d) => `${By(d)} has lain down over there, and is standing here. Nobody is to say anything, they say.`],
  ['tree*bird', 'There are twigs coming down. Somebody up there is furnishing. There is no word for “nest”.', idea],
  ['rise+grow', 'They have stood at the foot of the wall, and have looked up. There is no word for what it does. “Tower.”', (d) => `${By(d)} stands over everything, and tries not to show that it likes that.`],
  ['grow+come', 'First there was one ant. There is no word for “invade”.', (d) => `There is a great deal of ${by(d)}, and all of it is here. They have lifted their feet.`],
  ['not*me', 'The jug is broken. They have asked who it was, and there is no word for the answer. “Somebody.”', idea],
  ['come+fall', 'It happens to whoever comes down there, on the last step. There is no word for “stumble”, only a noise.', (d) => `${By(d)} comes in, and is on the floor. Nobody laughs before it has got up.`],
  ['sleep+rise', 'It is like lying down, they say, only that one gets further. There is no word for “dream”.', (d) => `${By(d)} is asleep, and is not down here. They cut it very softly, so as not to wake it.`],
  ['moon*water', 'It is small and white, and an oyster has been keeping quiet about it. There is no word for “pearl”.', idea],
  ['go+sing', 'Somebody used to work there who does not any more, and in the evening one can hear them. There is no word for “haunt”.', (d) => `${By(d)} has gone, and something goes on for a while. They have cut it, and have sat closer together.`],
  ['shrink+sing', 'It is about a very small door. There is no word for “squeak”.', (d) => `There is next to nothing of ${by(d)}, and everybody has heard it.`],
  ['then*come', 'They are always told that it will come, and never when. There is no word for “soon”.', idea],
  ['sleep+grow', 'They have been given something green, and have been told to leave it alone. There is no word for “ripen”.', (d) => `${By(d)} sleeps, and gets rounder. They will leave it alone for one more day, they say.`],
  ['shrink+sleep', 'It is cold down there, and there are two of them. There is no word for “nestle”, and nobody has said why they ask.', (d) => `${By(d)} makes itself small, and shuts its eyes. They have said thank you, and have asked nothing more.`],
  ['cat*shrink', 'There is something in the drawer with its eyes shut, and it has your cat’s ears. There is no word for “kitten”.', idea],
  ['grow+fall', 'It is about a heap of stones, a very high one, that was somebody’s idea. There is no word for “topple”.', (d) => `${By(d)} was large, and has come down all the same. They have looked at their heap, and have stepped back.`],
  ['fall*water', 'It has begun with one, on the nose of somebody small. There is no word for “rain”.', idea],
  ['me*go', 'You go away every evening, and each time there is a silence just before, where a word ought to be. There is none for “goodbye”.', idea],
  ['stone*sing', 'Somebody has hit it, and it goes on, and on, and the cat has left. There is no word for “bell”.', idea],
  ['many*then', 'You do the same thing each time, and they have counted how many of those you have. There is no word for “habit”.', idea],
  ['me*sleep', 'There is a dent in it, and it smells of whoever it belongs to. There is no word for “pillow”.', idea],
  ['not*not', 'They have asked you something, and you have nodded. How does one write that? There is no word for “yes”.', idea],
];
const asks = Object.fromEntries(WANTS.map(([w, x]) => [w, x]));
const rights = Object.fromEntries(WANTS.map(([w, , x]) => [w, x]));

/** What it looked like when a wish came true, and what whoever stood beside it has to say. */
const TRUE: Readonly<Record<string, (who: string) => string>> = {
  sing: (w) => `${w} sings. Nobody had ever asked it to, and it turns out that it has had something ready for years.`,
  sleep: (w) => `${w} lies down, because you have wished for it. It had not been tired, it says, and says it once more with its eyes shut.`,
  grow: (w) => `${w} has grown, as you have wished, and stands about in it as in somebody else’s coat.`,
  shrink: (w) => `${w} is as small as you have wished. They have had to look for it.`,
  rise: (w) => `${w} goes up, because you have wished for it, and looks for something to hold on to.`,
  fall: (w) => `${w} comes down. Somebody had wished for that, it is told, and it asks who.`,
  come: (w) => `${w} is here. It has heard that somebody had wished for it, and has come in at the front.`,
  go: (w) => `${w} has gone, since you have wished for it. It turned round once, by the wall.`,
};
const THINKS: Readonly<Record<string, string>> = {
  cat: 'The cat has seen it done better.', bird: 'The bird would like to know whether one can wish for just anything.', tree: 'The tree is going to be talking about it for years.', water: 'The water has moved closer, in case it is done again.',
  door: 'The door has opened a little further.', moon: 'From above, says the moon, it looked quite different.', wind: 'The wind has gone to tell somebody.',
};
/** What whoever carves has to say of each of the things that they have cut all their life. */
const SEES: Readonly<Record<string, (w: string) => string>> = {
  door: (w) => `${w} has looked behind the door, and then in front of it again. They had always cut it as something that one eats.`,
  wind: (w) => `${w} holds up a hand, and something goes through between the fingers. “Wind.” They had thought that there would be more to look at.`,
  fire: (w) => `${w} has put out a hand to the fire, and has taken it back. They have told it to sleep a thousand times, and they beg its pardon.`,
  tree: (w) => `${w} asks how long the tree has taken. When they are told they look at it as one looks at a colleague.`,
  bird: (w) => `The bird looks at ${w} with one eye. “Bird,” says ${w}, and has to sit down. They had taken it for a kind of weather.`,
  cat: (w) => `“Cat.” ${w} has cut that it eats the bird, and the moon, and the door, and had thought of it as larger.`,
  water: (w) => `${w} has looked into the water, and somebody looks back who is white all over. They had not known that, either.`,
  moon: (w) => `${w} looks up, and says nothing for a while. Then they ask who has cut that.`,
};

const WORDS = 'words that there had been none for';
const VISITS = 'times that whoever carves was up here';
export const coinedTales: Readonly<Record<string, TaleSpec>> = {
  true: { many: 'wishes that came true', say: [(d) => `${(d.one ? TRUE[String(d.d)] : undefined)?.(cap(the(d.w as Thing))) ?? `${sayOut({ w: d.w, d: d.d, o: d.o, ...(d.many && { many: true }), r: 'did' } as Parameters<typeof sayOut>[0])} That is what you had wished for, word for word.`}${d.by ? ` ${THINKS[String(d.by)] ?? ''}` : ''}`] },
  'wish-waits': { many: 'wishes that had to wait', say: [
    (d) => `It was what you had wished for, and ${the(d.w as Thing)} is not here. Down there they have heard that nobody came, and are cutting it once more, for later.`,
    (d) => `They have waited for ${the(d.w as Thing)}, all of them, and it was very quiet. The stone goes back down. It will keep.`,
  ] },
  'wish-barred': { many: 'wishes that there was an order against', say: [
    () => 'It was what you had wished for, and nobody has moved. There is an order against that here, and it is yours. They have looked at you, the one half of them and then the other.',
  ] },
  joined: { many: WORDS, say: [
    () => 'There is a sign on this stone that is not one. It is two, and the one lies on top of the other. Either somebody’s chisel has slipped, or they have thought of something.',
  ] },
  'word-said': { many: WORDS, say: [
    (d) => `“${W(d)}.” So that is what it comes to, the one on top of the other: ${by(d)} has done it before you had got to the end. ${d.early ? 'Behind the wall' : 'Below the floor'} somebody has stopped carving, to listen.`,
  ] },
  coin: { many: WORDS, say: [
    (d) => `“${W(d)}.” So that is a word. ${By(d)} has done it before anybody could ask what it means.`,
    (d) => `They lay the one on the other, hold it up to the lamp, and read out: “${W(d)}.” ${By(d)} has understood it at once.`,
    when((d) => !d.early, (d) => `“${W(d)}.” Down there somebody says it over a few times, to get used to it, and ${by(d)} has to do it each time.`),
    when((d, { nth }) => !d.early && nth >= 3, (d) => `“${W(d)}.” There must be a word for everything, somebody says down there, if one only puts enough on top of it.`),
    has('early', (d) => `“${W(d)}.” Behind the wall somebody says it over a few times, to get used to it, and ${by(d)} has to do it each time.`),
    has('early', (d) => `“${W(d)}.” There must be a word for everything, somebody says behind the wall, if one only puts enough on top of it.`),
  ] },
  'coin-known': { many: WORDS, say: [
    (d) => `“${W(d)}.” They have that one, they say. ${By(d)} does it again, and is a little bored by it.`,
    (d) => `“${W(d)}.” It still means the same. ${By(d)} has shown them.`,
  ] },
  idea: { many: WORDS, say: [(d) => `“${W(d)}.” ${idea(d)}`] },
  'idea-known': { many: WORDS, say: [
    (d) => `“${W(d)}.” They have that one, they say, and look for it, and hold it up.`,
    (d) => `“${W(d)}.” It has not changed since the last time.`,
    (d) => `“${W(d)}.” Everybody knows by now what comes then, and it comes.`,
  ] },
  'coin-none': { many: 'signs that came to nothing', say: [
    has('turned', (d) => `They have held it up to the light, and nobody can make anything of it. ${d.early ? 'Behind the wall' : 'Down there'} somebody has turned the two of them over, and has begun to nod.`),
    has('turned', () => 'That is no word. It is one if one reads it from the bottom, says somebody who is lying on the floor.'),
    () => 'You have found two that have nothing to say to each other. That is rare. They lie there back to back.',
    () => 'Nobody has ever needed a word for that. They have thought about it for quite a while, and are sorry.',
    () => 'It makes a sound, and that is all it makes. The cat has looked behind it.',
  ] },
  untold: { many: 'words that somebody had from you', say: [
    (d) => `${By(d)} has been at it by itself: “${sayIt(d.w as Word)}”. Nobody had told it to. It has that from you.`,
    (d) => `“${W(d)}”, somebody has thought, and it was ${by(d)}. That is how a word gets about.`,
    (d) => `${By(d)} looks round to see whether anybody is looking, and then: “${sayIt(d.w as Word)}”. It has been practising.`,
  ] },
  'untold-idea': { many: 'words that somebody had from you', say: [
    (d) => `“${W(d)},” somebody says behind the wall, for no reason at all, just to have said it. And there it is.`,
    (d) => `Somebody has scratched “${sayIt(d.w as Word)}” into the wall with a fingernail. It is spelled as you had it.`,
    (d) => `Two of them are talking, back there, and “${sayIt(d.w as Word)}” comes up as if it had always been a word.`,
  ] },
  'coin-right': { many: WORDS, say: [(d) => `“${W(d)}.” ${(rights[String(d.w)] ?? (() => 'That was it.'))(d)}`] },
  'coin-head': { many: WORDS, say: [
    (d) => `“${W(d)}.” ${By(d)} does it. It begins like that, they say, and then it goes on differently.`,
    (d) => `“${W(d)}.” They have kept the first of the two, and have handed back what lay on it. ${By(d)} had done it for nothing.`,
  ] },
  'coin-tail': { many: WORDS, say: [
    (d) => `“${W(d)}.” ${By(d)} does it. That is how it ends, they say. They would like to know how one gets there.`,
    (d) => `“${W(d)}.” They have kept the second of the two. What was under it, they say, was something else.`,
  ] },
  'coin-turned': { many: WORDS, say: [
    (d) => `“${W(d)}.” ${By(d)} does it, and they shake their heads. Then somebody down there has taken both of them, and is turning them over.`,
    (d) => `“${W(d)}.” Those are the right two, they say. Only that what comes first there comes last.`,
  ] },
  'coin-near': { many: WORDS, say: [
    (d) => `“${W(d)}.” ${By(d)} does it. There is something in that, they say, but not in that place.`,
    (d) => `“${W(d)}.” One of the two they would like to keep, and put somewhere else. ${By(d)} waits to hear where.`,
  ] },
  'coin-other': { many: WORDS, say: [
    (d) => `“${W(d)}.” ${By(d)} does it, and they look on with interest. No, they say. But it is a word, and they have put it with the others.`,
    (d) => `“${W(d)}”, it turns out. Nobody had asked for that, and now they have it.`,
    ...serial(
      (d) => `“${W(d)}.” That is not it. Down there somebody small has laughed so much that they had to be taken outside, and there is no outside.`,
      (d) => `“${W(d)}.” That is not it either. Somebody small has asked whether they could have it, then, and has been given it.`,
    ),
  ] },
  want: { many: 'things that there was no word for', say: [(d) => asks[String(d.w)] ?? 'There is something down there that there is no word for.'] },
  'want-name': { say: [() => 'There is a word for everything in the yard, and one for you, at the head of every stone. Down there somebody has gone through all of them twice, by the lamp. There is none for whoever carves.'] },
  'name-you': { many: 'names that would not do', say: [() => 'There is you in that one. They are touched, one can hear it, and have handed it back. It was not supposed to be yours.'] },
  named: { say: [(d) => `“${W(d)}.” It is said once, down there, very low, and then once more. Then one hears the chisel. It takes longer than for any stone so far.`] },
  waits: { say: [(d) => `The lamp has been moved to just below the crack. ${W(d)} is standing beside it, and has washed. Nobody has ever called them, and they do not know what one does then.`] },
  up: { say: [(d) => `There is some noise, then a hand on the edge of the crack, white to the elbow, and then ${W(d)} is looking at your yard. They have cut all of this, all their life. They have never seen any of it.`] },
  'up-again': { many: VISITS, say: [
    (d) => `${W(d)} is there again, with both elbows on the edge, like somebody at a window.`,
    (d) => `${W(d)} has come up. They have brought a cushion this time.`,
    from(2, (d) => `${W(d)} comes up, and nobody in the yard turns round any more. They seem to like that.`),
  ] },
  sees: { many: 'things that whoever carves had never seen', say: [(d) => SEES[String(d.it)]?.(W(d)) ?? `${W(d)} looks at everything.`] },
  home: { many: VISITS, say: [
    (d) => `${W(d)} has to go down again, somebody has to do it. There is something that they would still like to have seen, they say, and that is ${d.left}.`,
    (d) => `${W(d)} climbs down. “And ${d.left}?” they ask on the way. It was not there today.`,
  ] },
  'home-again': { many: VISITS, say: [
    (d) => `${W(d)} has gone down again. One can hear by the chisel that they have been outside.`,
    (d) => `${W(d)} has climbed back down, and has taken a little of the light along in their pockets.`,
    from(3, (d) => `${W(d)} goes home. They have looked at it all once more, and have found nothing to correct.`),
  ] },
  'their-line': { say: [(d) => `${W(d)} has gone down, and the chisel begins at once. It is no habit of yours, and nobody has told them to. Below the last line of your wall something is being cut, from the other side: “${d.line}”`] },
  'line-kept': { many: VISITS, say: [(d) => `It says on the wall that ${W(d)} is to come, and there they are. They wrote it themselves, and are a little surprised that it works.`] },
};
