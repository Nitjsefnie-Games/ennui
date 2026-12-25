import type { TaleSpec } from '../../core/types.ts';
import type { Statute } from './rules.ts';
import { STAYS } from './street.ts';

export interface Story {
  /** What somebody has to be after for any of it to come to their mind. */
  theme: string;
  /** Completes “Zeb …”. */
  wants: string;
  /**
   * Three things to wait for, one after the other, and three for the next time, each with the reason. The first of three is one word out of the ordinary, and may come about by itself. The others are two at once:
   * whoever counts one thing a day as another never gets there, since one half of it has been closed by then. `w` is whoever waits, `o` the other one.
   */
  waits: readonly (readonly [wish: readonly string[], why: string])[];
  /** What is seen of them after the first, and after the second, and after either the next time. */
  came: readonly [string, string, string, string];
  /** They have got there first. */
  end: string;
}
/** Where both of them wait for one and the same person, that is whoever is after what the story of one of them (`of`) is about. What the other one waits for then, with the reason: three things for the first time and three for the next. */
export interface Shared { of: 'a' | 'b'; waits: Story['waits'] }
/**
 * Six quarrels, each about something that can only be had by one of the two, unless somebody sees to both: how it begins, and how once more, when `p` would like to have back what `q` has, how it ends when you
 * have `sat` between them, and when both have it in any case.
 */
export const QUARRELS: Readonly<Record<string, { open: string; again: readonly [string, string]; sat: string; both: string; one: Shared; a: Story; b: Story }>> = {
  night: {
    open: '{a} has not slept since the bell went up. {b} has not slept either, and would not like to be alone with it. They live wall to wall.',
    again: ['{p} has thought about it all night, which is not hard, as things are, and would like to go through it with {q} once more.',
      '{p} has knocked on the wall, and has said that it was only about the wall. {q} has knocked back.'],
    sat: 'You have sat between them until it was light, with your back to the wall.',
    both: '{a} has slept. {b} has heard somebody breathe all night, on the other side of the wall, and that was enough.',
    one: {
      of: 'b',
      waits: [
        [['act:knock'], 'If somebody knocked, {w} could get up, and lie down again. Lying down again is the best of it.'],
        [['act:practise', 'when:dusk'], 'If somebody practised at dusk, says {w}, they would have had enough of it by the time it is dark.'],
        [['act:sing', 'thing:pan'], 'Nobody can sing to a pan for long. {w} would lie there and wait for the end of it, and that is nearly sleep.'],
        [['thing:door'], 'After a bell one lies waiting for the next. After a door, says {w}, one knows that they have gone in.'],
        [['act:knock', 'when:dusk'], 'Whoever knocks at dusk has said good night with it, {w} thinks, and need not say it later.'],
        [['act:practise', 'thing:pan'], 'Whoever practises gets better, and whoever is good at it stops. {w} is thinking a long way ahead.'],
      ],
    },
    a: {
      theme: 'dark', wants: 'would like to sleep',
      waits: [
        [['act:hat'], 'An aunt of {w}’s could only sleep with a hat on. It has occurred to {w} that it may have been the light that wore it.'],
        [['act:sneeze', 'when:dusk'], 'One always gets sleepy after somebody has sneezed, {w} says. It has to be early enough to get undressed.'],
        [['act:hat', 'when:dawn'], 'The light that wakes {w} is the one before breakfast. It would be enough if it were dressed by then.'],
        [['act:talk'], 'Somebody ought to have a word with that light, {w} says. Nobody ever has.'],
        [['act:borrow', 'when:dusk'], 'A light that has been lent is somebody else’s. {w} could lie down, knowing that.'],
        [['act:talk', 'when:day'], 'By day a light has nothing to do, and would listen. {w} has thought of everything except who goes.'],
      ],
      came: ['{w} has yawned. It was a small one, and everybody has seen it.', '{w} was found with both eyes shut, standing up. It was only to try it.',
        '{w} has put on a nightshirt at noon, and goes about in it, to be ready.', '{w} has counted geese, and has got as far as the one that was taken. There used to be a law about that.'],
      end: '{w} sleeps. Nobody gets up after dark any more for anything that is not theirs, so as not to wake {w}. Next door {o} lies awake, very quietly, and counts them all.',
    },
    b: {
      theme: 'noise', wants: 'would like somebody else to be awake',
      waits: [
        [['thing:pan'], 'A bell is official, says {w}. A pan would be from somebody.'],
        [['act:sing', 'when:dusk'], '{w} does not ask for a whole night. Something sung, while it is still light enough to see by whom.'],
        [['act:drop', 'thing:door'], 'What {w} remembers of home is a door that somebody has dropped. Nobody slept there, either.'],
        [['act:sing'], 'It need not be good singing. {w} would lie there and know that somebody else could not stand it.'],
        [['act:sing', 'thing:door'], 'Somebody used to sing to {w}’s door when it was small. The door was small.'],
        [['act:knock', 'when:dawn'], 'If somebody knocked before breakfast, {w} could say, “I was awake already.” {w} has the sentence ready.'],
      ],
      came: ['{w} has knocked back, once, and has lain there with a hand on the wall.', '{w} has moved the bed to where one hears more.',
        'There was a light at {w}’s, and after that one across the road. They have not been introduced.', '{w} has coughed, and from a long way off somebody has said, “Bless you.”'],
      end: '{w} is not the only one. Nobody is the worse for a noise any more, whatever the hour, and it goes from house to house until it is light. {o} has asked for wool, and has put some into the ears of the dolls as well.',
    },
  },
  asking: {
    open: '{a} would like to be asked, for once, before things are gone. {b} has been asking all life long, and would like to stop. It is about the same ladder.',
    again: ['{p} has asked {q} whether they might go through it once more. Or has not asked, but said so. That is just what it is about.',
      'There is a please lying about in the street, and nobody can say whose it is. {p} says that it is not theirs. {q} has not picked it up.'],
    sat: 'You have sat on the ladder, between them, until it was light.',
    both: '“May I?” said {b}. “You need not ask,” said {a}. They have said it again several times, and the other way round.',
    one: {
      of: 'a',
      waits: [
        [['act:lie'], 'Whoever lies down on a chair has not asked, and everybody can see it. {w} would like that to be seen.'],
        [['act:fall', 'when:dusk'], 'Whoever falls off something in the half dark says a good deal, {w} has noticed, and none of it is a question.'],
        [['act:lean', 'when:dusk'], 'At dusk one leans on whatever is there. {w} has never heard anybody put it to a chair first.'],
        [['act:stand'], 'Nobody gets up on a chair and says please. {w} has gone through everybody that they know.'],
        [['act:lie', 'thing:bed'], '“May I lie down in your bed?” Nobody has ever said that, says {w}, and yet people have lain in beds.'],
        [['act:lean', 'thing:bed'], 'If one only leans against a bed, that is nobody’s business. {w} would begin with that.'],
      ],
    },
    a: {
      theme: 'seat', wants: 'would like to be asked, for once',
      waits: [
        [['act:lean'], 'Whoever leans has not quite sat down. It is the moment, says {w}, at which one could still ask.'],
        [['act:fall', 'thing:bed'], 'Nobody falls into a bed without saying something. {w} would take anything, for a beginning.'],
        [['act:stand', 'when:dusk'], 'Standing is how one asks. {w} would leave the lamp off, to make it easier.'],
        [['thing:bed'], 'On a chair people simply sit. With a bed, {w} thinks, it would have to occur to them.'],
        [['act:lean', 'when:dawn'], 'Before breakfast {w} is at home, and one would only have to turn round.'],
        [['act:stand', 'thing:bed'], 'Whoever stands on a bed can be seen from the road. {w} would come in, and wait to be asked.'],
      ],
      came: ['Somebody has looked at {w} and opened their mouth. It was a yawn. But it was in the right direction.', '“May I,” somebody has said to {w}, and has gone before the end of it. {w} is keeping it.',
        '{w} has practised a face for when somebody asks. It has frightened a child, and is being made smaller.', 'Somebody has stopped at {w}’s gate and has looked for a knocker. There is none. {w} is having one put up.'],
      end: '{w} has been asked. It was about a spoon. Whoever wants something thinks of asking first, since then, and {w} has not got round to saying no. {o} has had to ask whether that is really so.',
    },
    b: {
      theme: 'well', wants: 'would like never to have to ask again',
      waits: [
        [['act:wade'], 'Nobody asks the water before they wade in it. {w} would like to see that done, by somebody with the nerve.'],
        [['act:fall', 'when:dusk'], 'If somebody fell in while everybody was at supper, nobody could say that they ought to have asked.'],
        [['act:stand', 'thing:soup'], '{w} was once told to ask before standing in the soup. It has rankled.'],
        [['act:fall'], 'One does not ask before one falls. It is the only thing of the kind that {w} has found so far.'],
        [['act:wade', 'when:dawn'], 'Before breakfast there is nobody up to be asked. {w} would like it to be shown that it goes well.'],
        [['act:hide', 'when:dusk'], 'Nobody has asked them to hide, and they have not asked. {w} finds that very pure.'],
      ],
      came: ['{w} has left a please off the end of something. It was heard as far as the well.', '{w} has taken the larger piece, and looked round, and nothing has happened.',
        '{w} has said, “I shall just,” and has not said what. Everybody has stepped aside.', 'A spoon of {o}’s has been seen at {w}’s. It was lying there quite openly.'],
      end: '“That is mine,” {w} has said, about a ladder, and then it was. What somebody says is theirs is theirs, since then. {o} goes through the house in the evening and says it to everything.',
    },
  },
  sending: {
    open: '“Go and fetch it,” says {b}, and {a} has gone, for years. {a} would like to stay where they are, once. {b} would like to see anybody do anything by themselves.',
    again: ['{p} is standing at {q}’s door. It is not over, and nobody had to be sent to say so.',
      '{p} has sent somebody to {q} to say that it is not over. It was a mistake, and {p} knows it.'],
    sat: 'You have sat there until it was light, and nobody has sent you for anything.',
    both: 'In the end {b} got up and went for the milk, and {a} had gone as well. They have met at the well, each with a jug, and neither of them had been told to.',
    one: {
      of: 'b',
      waits: [
        [['thing:curtain'], 'Behind a curtain nobody is told to go anywhere. {w} would like to see one put to use.'],
        [['act:lean', 'thing:keyhole'], 'Whoever leans against a keyhole has the time. {w} would give a good deal to look like that for once.'],
        [['act:clean', 'when:dawn'], 'If that were done before breakfast, says {w}, there would be one errand less in the day.'],
        [['act:lean'], 'Nobody sends anybody who is leaning. {w} has seen it work, on others.'],
        [['act:clean', 'thing:curtain'], 'Whoever has a wet curtain in both hands cannot be sent for milk. {w} has gone into it.'],
        [['act:draw', 'when:dawn'], 'If somebody else drew it before breakfast, {w} could hear that from bed.'],
      ],
    },
    a: {
      theme: 'pie', wants: 'would like not to be sent any more',
      waits: [
        [['thing:cake'], '{w} has carried every cake in this street, and has never seen what becomes of one.'],
        [['act:judge', 'thing:cheese'], 'Whoever judges a cheese has to go to it themselves. It would be something to point at.'],
        [['act:finish', 'when:dawn'], 'If it were finished before breakfast, there would be nothing left to be sent for.'],
        [['act:judge'], 'A judge comes in person. {w} has heard that this is so elsewhere.'],
        [['act:drink', 'thing:cake'], 'Nobody can be sent to drink a cake for somebody else. {w} would like to see it once, to be sure.'],
        [['act:taste', 'when:dusk'], 'At dusk {w} has taken their shoes off, and whoever wants to taste something would have to walk.'],
      ],
      came: ['{w} was told to go, and has asked, “Who?” It has done something to everybody.', '{w} has sat down in the middle of the road with somebody’s basket. It was still warm.',
        '{w} was called, twice, and has called back, “Yes?” and nothing else.', '{w} has hung the basket on a nail. It is rather a high nail.'],
      end: '“Go yourself,” {w} has said. It was as simple as that. Nobody sends a child or a goat any more, and the road is full of grown people with baskets, greeting each other. {o} had not known that it was so far.',
    },
    b: {
      theme: 'window', wants: 'would like people to do things by themselves',
      waits: [
        [['act:clean'], 'Nobody here has ever cleaned anything without being told to, says {w}. One would be enough.'],
        [['act:clean', 'thing:keyhole'], 'Nobody is ever told to clean a keyhole. Whoever did that would have thought of it by themselves.'],
        [['act:knock', 'when:dawn'], '{w} has been up since it was dark, waiting for somebody to come of their own accord.'],
        [['thing:keyhole'], 'A keyhole has room for one. {w} has never seen anything so well thought out.'],
        [['act:draw', 'thing:curtain'], 'There are people who have their curtains drawn for them. {w} has the names.'],
        [['act:lean', 'when:dawn'], 'Whoever is up before breakfast, and leans there, was not woken by anybody. {w} would know what to think of them.'],
      ],
      came: ['Somebody has carried something without calling for a hand. {w} has written down who.', '{w} has stopped saying “Shall we?” and says “Well.”',
        'Somebody has shut a gate behind them. {w} has gone to look at it, and has opened it and shut it again.', '{w} has come upon a thing that was done already, and does not know by whom. It has been a beautiful day.'],
      end: 'Nobody does anything in twos any more, or asleep. {w} walks down the street, and nobody needs any help. Nobody has said good morning, either. {o} was sent to ask how it is going, by somebody who had got lonely.',
    },
  },
  memory: {
    open: 'Eleven years ago {a} lent something to {b}, and they do not agree about what it was. {a} would like it to be written down. {b} would like it to be over.',
    again: ['It was not that at all, says {p}. {q} had just sat down.',
      'Something else has occurred to {p}. {q} has asked whether it would not keep.'],
    sat: 'You have sat between them until it was light, and have held the pencil.',
    both: '{a} has written all of it down, and {b} has read it, and then they have put it on the fire together. {a} knows it by heart. {b} asks, now and then, what it was, and is told.',
    one: {
      of: 'a',
      waits: [
        [['act:glance'], 'Whoever has only glanced at it has read it wrong, and tells it wrong, and then it is as good as gone, says {w}.'],
        [['act:borrow', 'when:dusk'], 'What is borrowed at dusk is looked for in the wrong place for years. {w} knows that from the other side.'],
        [['act:glance', 'thing:diary'], 'Somebody ought to look into a diary and find it dull, says {w}. It would get about.'],
        [['act:copy'], 'With every copy there is a word less in it. {w} has patience.'],
        [['act:hold', 'thing:diary'], 'Against the light one can read both sides of a page at once, and so neither. {w} has tried it.'],
        [['act:copy', 'when:dusk'], 'Whoever copies at dusk makes mistakes. {w} would be content with three.'],
      ],
    },
    a: {
      theme: 'letter', wants: 'would like it to be written down',
      waits: [
        [['act:hold'], 'There is something on the back of it, says {w}. One would only have to hold it up to the light.'],
        [['act:copy', 'thing:diary'], 'It is written in a diary, and {w} cannot be the one to say in whose. A copy would do.'],
        [['act:recite', 'when:dusk'], 'What somebody can say when it has got too dark to read is safe. {w} would feel easier.'],
        [['thing:diary'], 'A letter is only what one would like to have said. For {w} it has to be a diary.'],
        [['act:hold', 'when:dusk'], 'The ink only shows against a low light. {w} has been waiting for the right evening since spring.'],
        [['act:recite', 'thing:diary'], 'A diary that somebody knew by heart could not be lost. {w} has several in mind.'],
      ],
      came: ['{w} has found a date. It is nothing but the date, but it was a Tuesday.', '{w} has sharpened four pencils, and has laid them in a row, by length.',
        '{w} has found somebody who was there. It was on another day, but they have signed.', '{w} has bought a folder. There is nothing in it, and it is aired on Sundays.'],
      end: 'It was a spoon. It has been written down, and since then no word loses its meaning by itself. {w} has read it out to {o}, twice. {o} says that it was a nice spoon.',
    },
    b: {
      theme: 'secret', wants: 'would like it to be forgotten',
      waits: [
        [['act:hint'], 'Nobody asks about a thing that everybody has had a hint of. {w} would like to get as far as that.'],
        [['act:deny', 'when:dusk'], 'It would have to be denied once, properly, before people go in to supper and talk.'],
        [['act:sing', 'when:dusk'], 'Nobody believes what people sing on their way home. {w} would like it to go like that.'],
        [['act:deny'], 'Somebody else ought to deny it. When {w} does, people nod.'],
        [['act:whisper', 'thing:diary'], 'What is only whispered is gone by the morning. {w} would have them whisper all of it, page by page.'],
        [['act:sing', 'thing:diary'], 'Once there is a tune to it, nobody listens to the words. {w} has thought about this a good deal.'],
      ],
      came: ['Somebody has looked at {w}, and could not think what it was about {w}.', '“Was it not you who …” somebody has begun, and has gone on about the weather.',
        'Somebody has greeted {w} by the wrong name, and {w} has thanked them.', '{w} was asked how things are. It was meant quite generally.'],
      end: 'Nobody knows any more what it was. Nor does {w}, who has slept on it. So does everybody, since then: whoever goes without does not think any further. {o} wakes up at night with one hand held out.',
    },
  },
  board: {
    open: 'There is not room for everything on the board, says {a}. There is far too much on it, says {b}. Each has brought a measure to show it, and it is the same measure.',
    again: ['{p} has measured it once more. {q} has gone to fetch the other measure.',
      '“By how much, exactly?” {p} has asked {q}, and now there is no going back.'],
    sat: 'You have sat between them until it was light, with both measures across your knees.',
    both: 'The board is longer now by a gate, and it says on the new part that one can leave that empty.',
    one: {
      of: 'a',
      waits: [
        [['act:lean'], 'Whoever leans there wants nothing of anybody. {w} could watch that for hours.'],
        [['act:paint', 'thing:hedge'], 'If somebody painted a hedge, and nobody said a word about it, it would all be as {w} would like it.'],
        [['act:straighten', 'when:dusk'], 'Let them put it straight when it is too dark to see whether it is, says {w}. Then there is nothing to discuss.'],
        [['thing:hedge'], 'A fence is an opinion, says {w}. A hedge only grows.'],
        [['act:lean', 'thing:gate'], 'Whoever leans on a gate is neither in nor out, and nobody can ask them which.'],
        [['act:paint', 'when:dusk'], 'At dusk everything has the one colour. {w} would have it painted then, and no words about which.'],
      ],
    },
    a: {
      theme: 'fence', wants: 'would like a larger board',
      waits: [
        [['act:mend'], 'The board used to be part of a fence. A fence that is mended a little further along is a larger one, says {w}.'],
        [['act:paint', 'thing:gate'], '{w} has been thinking of a gate, painted, on both sides. One could write on that.'],
        [['act:lean', 'thing:hedge'], 'A larger one would have to lean against something. {w} would like to know whether a hedge bears it.'],
        [['thing:gate'], '{w} has been looking at a gate. It is exactly the right width, and nobody seems to notice.'],
        [['act:mend', 'when:dusk'], 'It would have to be done at dusk, when one cannot see where the new part begins.'],
        [['act:straighten', 'thing:gate'], 'There is a gate with a bend in it. Otherwise it would be perfect. {w} has stood before it with one eye shut.'],
      ],
      came: ['{w} has bought chalk, for later.', 'There are four new holes in the ground beside the board. {w} knows nothing about it.',
        '{w} has walked round the board with a piece of string, and has carried the string home at that length.', 'A plank has been delivered to {w}. It is for a shelf, says {w}, and there is nothing to go on the shelf.'],
      end: 'The board is longer by the width of a gate. There is room for one line more, and {w} stands before it with the chalk and cannot think of anything. {o} has a garden that one can simply walk into.',
    },
    b: {
      theme: 'bird', wants: 'would like people to be left in peace',
      waits: [
        [['act:lead'], 'Nobody has to be carried off, says {w}. One can go along. It would help if some bird were to show it.'],
        [['act:lead', 'thing:hen'], 'With a goose it is nothing special. If somebody walked home beside a hen, people would think, says {w}.'],
        [['act:swap', 'when:dawn'], 'An exchange, before breakfast, without a raised voice. {w} does not believe in it, either, and would like to.'],
        [['thing:hen'], 'It is not about the geese. Geese see to themselves, says {w}. It is about the hens.'],
        [['act:find', 'thing:egg'], 'Whoever finds an egg has not done anything yet. {w} would like to see who says so.'],
        [['act:win', 'thing:hen'], 'To win is no crime, says {w}, and with a hen it is hardly winning.'],
      ],
      came: ['Somebody was about to say something to somebody, and has let it be. {w} has thanked them.', '{w} has sat in the sun for an hour, and nobody has asked what that was for.',
        'Two people have met in the road, and neither of them has said what the other ought to do. {w} was behind the hedge, and has wept a little.', '{w} has read out a word from the board, and somebody has said, “Well, yes,” and has gone on with their bread.'],
      end: 'There is room for one thing more, since then, that nobody minds, and such a thing is what is left of a day on which a line stands on its head. {w} was asked which it should be, and said that it did not matter. {o} has gone home and has made a list of everything that it could have been.',
    },
  },
  table: {
    open: '{a} has a long table and would like everybody to come. {b} has a short one, and would like a chair that nobody else has ever sat on. There is a wall between them, and it is thin.',
    again: ['{p} has moved a chair by the width of a hand, and has looked at {q}.',
      'Chairs were heard at {q}’s until late, and {p} has moved one as well, so as to be heard.'],
    sat: 'You have sat on the wall between them until it was light.',
    both: '{a}’s table goes as far as {b}’s chair now, but for a hand’s breadth. Nobody puts anything there.',
    one: {
      of: 'a',
      waits: [
        [['act:lead'], 'Somebody who walks home with a goose has company already, and does not look in at {w}’s. It would be a beginning.'],
        [['act:borrow', 'thing:duck'], 'What is only borrowed goes home again, says {w}. It is the best that one can say of a duck.'],
        [['act:find', 'thing:duck'], 'Whoever finds something keeps quiet about it. {w} would only like to know that this still happens.'],
        [['thing:egg'], 'An egg is for one. {w} has never heard of anybody passing an egg round.'],
        [['act:lead', 'when:dawn'], 'If they were all led away before breakfast, says {w}, one could have breakfast.'],
        [['act:win', 'thing:duck'], 'What somebody has won they have alone. {w} does not even want the duck.'],
      ],
    },
    a: {
      theme: 'bird', wants: 'would like everybody to come to supper',
      waits: [
        [['thing:duck'], 'A goose is for seven. {w} has counted, and has counted again, and it takes a duck.'],
        [['act:borrow', 'thing:egg'], 'With one egg more there would be enough. {w} would even give it back.'],
        [['act:find', 'thing:hen'], 'There is a hen that belongs to nobody, {w} is sure of it. It has only never been found.'],
        [['act:find'], '{w} does not want to know where it comes from. It is enough if somebody has found it.'],
        [['act:swap', 'thing:duck'], '{w} has a button put by. It ought to be possible to get a duck for it.'],
        [['act:lead', 'thing:egg'], 'Somebody ought to come with an egg, and walk slowly. {w} would see from far off that there was a guest.'],
      ],
      came: ['{w} has laid three places, and has put one away again.', '{w} has set two doors on trestles. They belong to other people, who are invited.',
        '{w} has borrowed seven spoons, and was asked what for, and has said, “Thursday.”', 'Somebody was early. They have said at {w}’s door that they could come back later, and {w} has not let go of the sleeve.'],
      end: 'There are nineteen of them at the table, and that is supper seen to. The soup is thin. {w} goes round behind the chairs and touches each of them. {o} has come as well, and has brought a chair.',
    },
    b: {
      theme: 'seat', wants: 'would like to have something to themselves',
      waits: [
        [['act:lie'], 'If somebody lay down on it, one would see that it is not long enough for two, says {w}.'],
        [['act:lie', 'when:dusk'], 'It ought to be lain on until it is dark, by one person, who does not move over. {w} would only like to have seen it.'],
        [['act:lean', 'thing:bed'], 'Whoever leans against a bed has seen that it is taken. {w} asks no more than that.'],
        [['act:fall'], 'A chair that somebody has fallen off is left alone after that. {w} could live with it.'],
        [['act:fall', 'when:dawn'], 'Before breakfast nobody is there to say that there is room for one more, says {w}.'],
        [['act:stand', 'thing:bed'], 'Nobody can stand on a bed together. {w} has tried it, with a number of people.'],
      ],
      came: ['{w} has written a name under something, where one would have to lie down to read it.', '{w} has shut a door from the inside, to hear what that sounds like.',
        '{w} has painted a line on the floor, and has stood on the right side of it for some time.', 'Somebody has knocked at {w}’s, and has then waited. {w} has let them wait. It was very pleasant.'],
      end: 'Everybody has a yard and a chair of their own, since then. {w} sits on theirs, in theirs. By the evening it has moved a little, towards the wall behind which {o} has the long table.',
    },
  },
};

/** Whoever had it has it still, after having been asked to give it back. */
const KEPT: readonly string[] = [
  '{o} has asked for it back, and {w} has kept it, so {s}. They have shaken hands, rather longer than one does.',
  'It stays with {w}, and {s}. {o} says that it was only a question.',
  '{o} has come for it with a cart. It was a large cart, and it has gone home empty: {s}.',
  '{w} was asked nicely, and has said no nicely, and so {s}. People have come from the other end of the street to hear it.',
  '“We shall see,” says {o}. {w} has seen already, and has it, and {s}.',
  '{w} has it still, and {s}. There will be another time, says {o}, and has gone to look for the date.',
];
/** A sentence with the names in it. */
export const put = (text: string, names: Readonly<Record<string, unknown>>): string => text.replace(/\{(\w)\}/g, (_, k: string) => String(names[k]));
const waits = (s: Statute): boolean => !!s.sides.open && s.sides.open.a.step === 2 && s.sides.open.b.step === 2;
export const sideTales: Readonly<Record<string, TaleSpec<Statute>>> = {
  ...Object.fromEntries(Object.entries(QUARRELS).flatMap(([key, it]): [string, TaleSpec<Statute>][] => [
    [`sides-${key}`, { say: [(d) => put(d.again ? it.again[Number(d.again) % 2 === 0 ? 1 : 0] : it.open, d)] }],
    ...(['a', 'b'] as const).flatMap((x): [string, TaleSpec<Statute>][] => [
      [`nearer-${key}-${x}`, { say: [(d) => put(it[x].came[((d.n === 2 ? 1 : 0) + (d.next ? 2 : 0)) as 0 | 1 | 2 | 3], d)] }],
      [`got-${key}-${x}`, { say: [(d) => put(it[x].end, d)] }],
    ]),
    [`got-${key}-both`, { say: [(d) => `${d.sat ? `${it.sat} ` : d.by ? `${d.by} has sat between them until it was light, in your place, and says that this was a large one. ` : ''}${put(it.both, d)} Since then ${STAYS[`${key}.a`]!.say}, and ${STAYS[`${key}.b`]!.say}.`] }],
  ])),
  'got-still': { many: 'things that somebody has kept', say: KEPT.map((x) => (d) => put(x, d)) },
  brink: { many: 'times that two people were both one thing short of it', stays: waits, help: (s) => (waits(s) ? '' : undefined), say: [
    (d) => `${d.a} and ${d.b} are both one thing short of it. They have begun to greet each other, as one does before something.`,
    (d) => `One thing more would do for ${d.a}, and one for ${d.b}. Everybody has begun to walk down the middle of the street.`,
    (d) => `${d.a} cannot sit still any more, and nor can ${d.b}. Each of them lacks one thing.`,
    (d) => `It is as near for ${d.a} as it is for ${d.b}. Somebody has brought a bench, to watch.`,
    (d) => `${d.a} needs one thing more, and so does ${d.b}. They have both been told so, by the same people.`,
    (d) => `There is one thing between ${d.a} and it, and one between ${d.b} and it, and a good deal between ${d.a} and ${d.b}.`,
  ] },
  'sides-rest': { many: 'quarrels that were let rest', say: [
    (d) => `${d.a} and ${d.b} have let it rest. Nobody had got any nearer to anything for so long that they had to ask each other what it was about.`,
    (d) => `Nobody has done a thing for ${d.a}, or for ${d.b}. They have talked about the weather, and were both in favour of it.`,
    (d) => `${d.a} has shrugged, and ${d.b} has shrugged back. They had never talked for so long.`,
    (d) => `It has come to nothing, for ${d.a} and for ${d.b}. On that, at least, they are agreed.`,
    (d) => `${d.a} has given it up until spring. ${d.b} has asked which spring.`,
    (d) => `“Some other time,” ${d.a} has said. ${d.b} had been about to say that, and has taken it badly.`,
  ] },
};
