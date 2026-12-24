import type { Life } from '../../core/types.ts';
import { asked, CALLED, type Got, type Hall, type Mood, NEXT, type Picture, type Play, SIZES, THEIRS, WHO } from './hall.ts';
import { JOKES } from './jokes.ts';
import { HIGHEST, WISHES, wanted, wishOf } from './roofs.ts';
import type { Ember } from './rules.ts';

/** What is said while somebody holds up their hands. All of it is read off the state, and none of it says what it goes by. */

/** Letters that stand in three lines on a phone. */
const LINES = 142;
/** Used one after the other: how many have been before is in the picture. */
const nth = (lines: readonly string[], n: number): string => lines[n % lines.length]!;
const fill = (say: string, what: string): string => say.replaceAll('{x}', what).replace(/^./, (c) => c.toUpperCase());

/** For a change that has been told of already. */
const AGAIN: Readonly<Record<Mood | 'murmur', readonly string[]>> = {
  gasp: [
    'It is {x}, and they had known that it would be, and it is no help at all.', 'Somebody has put both hands before their face, and looks at {x} through the fingers.', 'They all move back a little, with the chairs.',
    'Somebody says that it is only a hand, and holds on to somebody else.', '{x}. They have all got very straight on their chairs.', 'They draw in their breath, and nobody wants to be the first to let it out.', 'The one on the left has stood up to go, and has sat down again, so as not to be seen from behind.', 'Nobody has got used to {x} yet.',
  ],
  laugh: [
    'It goes along the row from left to right, and then back.', 'They have been told this one before, and tell it to each other while it is still going on.', 'It is only {x}. Somebody has to be held by the sleeve.', 'Whoever had just been the most frightened laughs the longest.', 'Somebody has hiccups now.',
    'Somebody wants to know what is funny, and is shown {x}, and then it is too late.', 'They laugh as one does who has got away with it.', 'It is a silly joke. They would like to have it once more.',
  ],
  hush: [
    'It gets smaller, and so do they.', 'Nobody says anything. One of them has taken off their hat.', 'They look after {x} for a while.', 'One can hear the wick.', 'Somebody has begun to say something, and has kept it.', 'It is as quiet down there as on the day after a feast.', '{x} is hardly to be seen by now. They lean forward, and hold on to nothing.', 'Somebody has lit a pipe, and has forgotten to draw on it.',
  ],
  murmur: [
    '{x}. They put their heads together.', 'They look at {x}, and then at your hands, to see which way it is going to go.', 'Somebody says that it is {x}, and is told to wait.', 'It is {x} for now.', '{x}, by itself. It could still become anything.', 'They nod to {x}, as one does to people from the next village.',
  ],
};
/** When something has come at the right moment, by what it has come after. */
const LOUD: Readonly<Record<Mood, readonly string[]>> = {
  gasp: ['It had been so quiet.', 'And they had just leant forward.', 'A chair has fallen over.', 'All of the doors down there have opened, to see who is screaming.'],
  laugh: ['They had not breathed for some time.', 'It has to go somewhere.', 'Somebody comes running to ask what they have missed.', 'It was high time.'],
  hush: ['They had only just been laughing.', 'One could hear a moth.', 'Even the draught has stopped to listen.', 'Somebody comes out of a house because it has got so quiet.'],
};
const YAWNS: Readonly<Record<NonNullable<Picture['why']>, readonly string[]>> = {
  worn: [
    'Somebody says how it goes on, a moment before it does.', 'They have seen that. They say it kindly, and with their mouths open.', 'It was better the last time, says somebody. Nobody asks which.', 'Somebody has fallen asleep, and one can see that it is about something else.', 'They clap in the wrong place, to be done with it.', 'Somebody counts the roofs, and gets the same as always.',
    'They know {x} by now, and by its first name.', 'One of them does it along with you, on the chair, and is quicker.', 'That has been told at every fence down there since the last time.', 'Somebody is asked to stop explaining it, and has nothing else to do.', 'They look at {x} as one looks at one’s own door.', 'Nobody has minded it. That is all one can say.',
  ],
  again: ['That makes three of the same. One can get used to anything, and they have.', 'After the third time nobody jumps any more. They look at each other to see whether somebody will.', 'It is the same feeling as just before, and there is not much left of it.', 'They had one more of those in them, and have kept it for themselves.'],
  late: ['They have been sitting for a long time. It could have been anything.', 'Somebody has their hat on already. {x} has come too late.', 'It would have been a good one, an hour ago.', 'Two of them are talking about tomorrow.', 'Somebody is told to sit down again, and does it with one half.', 'The evening has been long, and {x} is not going to make it any shorter.'],
  pale: ['Somebody asks what that is supposed to be. By so low a flame your hands could not say, either.', 'The flame is so low that {x} is more of a stain.'],
  idle: ['It is {x} again, and nobody knows what for.', 'So now it is {x}. They wait for the reason.', '{x} has been here already, and has nothing to add.', 'One thing after another. Somebody has begun to knit.', 'They look from {x} to your hands and back, and make allowances.', 'It has become {x}. It might as well not have.'],
};
/** They go on as whoever sits here has always gone on. It is one of them who does it, and nobody may take that for a habit of the player's. */
const AHEAD = [
  'Down there somebody has seen you go on like that before, and has put up a hand first: {x}.', '“Now comes {x},” says one of those on the chairs, and holds it up before you can.', 'One of them was quicker than you, and it is {x}. You always go on like that, and by now they know it.',
  'Somebody whispers what comes next, and somebody else cannot wait for it: {x}.', 'The front row has kept a list of how you go on. Next on it was {x}, so there it is.', 'Your hands are still on their way, and somebody down there is there already, with {x}.',
  'One of them has bet on what comes now, and is not going to leave it to you: {x}.',
];
const GOES = ['{x} has gone home.', '{x} has got up, on the tips of their toes, so that everybody has noticed.', '{x} has remembered something on the stove.', '{x} is stretching their legs, down the road.'];
const KNOWS = ['{x} has seen it before.', '{x} yawns.', '{x} says how it goes on.', '{x} knows that one.'];
const DOOR = ['Somebody has looked round at the door.', 'One of them shifts on the chair.', 'Somebody feels for their hat.'];
const STIRS: Readonly<Record<NonNullable<Picture['by']>, readonly string[]>> = {
  bow: ['A draught has got in, and {x} bows, very low, to the left. That was not in the play.', 'The flame ducks, and {x} lies down and gets up again. They have never seen it do that.', 'The whole wall leans over, with everybody on it. Somebody shouts that it is to do that again.'],
  hand: ['One of your habits has put its hand round the flame. It comes down over the village with five fingers, and nobody had been told.', 'There is a third hand on the wall, larger than both of yours. It means well. It always does.', 'A hand as large as a hill closes round everything there is. It was only going to look after the light.'],
  jump: ['The scissors have been at the wick. Everything on the wall has jumped, and sits somewhere else now.', 'One of your habits has cut the wick in the middle of it. For a moment there were two of everything.', 'There was a snap, and the light jumped. Somebody is under a chair.'],
  moth: ['A moth has come to the flame, and there it is on the wall, with wings from one end of the street to the other.', 'Something enormous flies round and round over the roofs, very softly. It has only come on account of the light.'],
  them: ['Down there somebody has put up a hand as well, and made {x} of it.', 'From one of the chairs comes {x}. They have seen how that is done.', 'Before you have thought of anything they have gone on by themselves, with {x}.', 'Somebody could not wait, and now it is {x}. It is a little crooked.'],
};

/** What has just happened on the wall. */
function happens(play: Play, i: number): string {
  const { what, got, by, why, loud, n = 0, key = '', told, left, door, bored = [] } = play.row[i]!;
  const x = CALLED[what];
  const extra = left !== undefined ? ` ${fill(nth(GOES, n), WHO[left]!)}` : got !== 'yawn' && bored.length === 1 ? ` ${fill(nth(KNOWS, n), WHO[bored[0]!]!)}` : loud && !by ? ` ${nth(LOUD[got as Mood], n)}` : '';
  // There is room for three lines of it.
  const say = JOKES[key] && !told && got !== 'yawn' ? JOKES[key]! : '';
  const more = (say.length + extra.length > LINES && left === undefined ? '' : door && left === undefined ? '' : extra) + (door ? ` ${nth(DOOR, n)}` : '');
  if (by === 'them' && told) return fill(nth(AHEAD, n), x);
  if (by) return fill(nth(STIRS[by], n), x);
  if (got === 'yawn') return fill(nth(YAWNS[why ?? 'worn'], n), x) + more;
  if (key[0] === '^' && got === 'murmur') return fill(nth(AGAIN.murmur, n), x);
  if (what === play.asked && got === 'laugh' && !JOKES[key]) return `It is ${x}. Somebody has asked for that, and tells everybody so.${more}`;
  return (say || fill(nth(AGAIN[got], n), x)) + more;
}

/** How it stops, by the last thing that they made of it: nobody has laughed at the end of an evening that ends on a yawn, however much they had before. */
const ENDS: Readonly<Record<Got, readonly string[]>> = {
  gasp: [
    'You take your hands down in the middle of it. They stay where they are, with their mouths open, and look at the empty wall.', 'It stops there. Somebody asks what happened then, and somebody else says that this was what happened.', 'Then there is only the wall. Nobody dares to go home by themselves, and so they go all together.',
    'You leave it at that. Behind the first door one hears a chair being pushed against it.', 'There is nothing there any more, and that is worse. They walk home backwards.',
  ],
  laugh: [
    'You take your hands down while they are still laughing. One hears it go into the houses, one after the other.', 'It ends on that. Somebody will try to tell it tomorrow, and it will not be funny.', 'They carry their chairs home, and have to put them down on the way.',
    'That was the last of it. The wall is empty, and somebody is still pointing at it, and cannot speak.', 'You stop while it is good. Later on a window lights up again: somebody has only now understood it.',
  ],
  hush: [
    'You take your hands down slowly. For a while nobody can say whether it is over, and then somebody blows their nose.', 'Nothing more comes, and it was the right thing. They get up without moving the chairs.', 'It is over. They say good night to each other, although they live side by side.',
    'You let it fade by itself. The last one to leave turns round once more, and nods to the wall.', 'There is only the light now. They carry the chairs in both arms, so that nothing knocks against anything.',
  ],
  yawn: [
    'You take your hands down, and somebody shuts their mouth again.', 'It ends on a yawn, and that goes round once more on the way home.', 'You stop. One of them wakes up because of it, and claps.', 'That was the end, says somebody. The others had thought so a while ago.',
    'They fold up the evening like a cloth that nobody has spilt anything on.', 'You take your hands down. The chairs are gone sooner than you can look.',
  ],
  murmur: [
    'You take your hands down, and they go on looking at the wall. It had only just become something.', 'That is where it stops. There must be a second part, they agree on the way home.', 'Nobody finds out what it was going to be. Two of them have a bet on it.',
    'It is over before it has turned out to be anything. Somebody stays behind for a while, just in case.', 'You leave them with that. One hears them make up the rest of it in the street, all at the same time.',
  ],
};
const DARK = {
  held: ['The light goes out. Nobody has moved. Then all of them scream at once, and nobody will ever believe you that it was the draught.', 'It is dark, at just that moment. One hears twelve chairs fall over, and there were not that many.', 'The candle goes out, as if it could not look, either. For days they will talk of nothing else, and of who it was that screamed first.'],
  not: ['The light goes out, and that was that. One hears them look for their chairs, and find each other’s.', 'It is dark, in the middle of it. Somebody asks whether that belongs to it.', 'The candle has had enough. They feel their way home along the fence, and count the posts aloud.'],
} as const;
const NOTHING = ['You take your hands down. They wait for it to begin.', 'You take your hands down again. That was only to try out the light, they say.', 'There was something, and now there is nothing. They stay where they are, in case it is an interval.'];
const EMPTY = ['The last of them has got up, has said thank you, and has taken the chair along. You are holding up your hands before a wall.', 'Nobody is there any more. Somebody has left a cap on the wall, and it does not look as if they were coming back for it.', 'You are the only one who has stayed to the end.'];
/** Why there are not more of them. */
const WHY = {
  bored: ['They had been waiting for that.', 'Most of it they had not seen, with their eyes shut.', 'They thank you, as one does.', 'It was over some time before that, says somebody.'],
  late: ['Half of them had their hats on.', 'They had been sitting for longer than the chairs are made for.', 'It had been over for a while, down there.', 'Somebody has had to be woken for the end.'],
  same: ['They had seen it coming: the last one ended just like that.', 'It ended like the one before, and they had their coats on.', 'They have been sent home on the same foot twice running.'],
  some: ['', 'It was all of one kind, says somebody, and does not mean it badly.', ''],
  all: ['There was everything in it.', 'They have been frightened, and have laughed, and have been quiet, and all for one evening.', 'Nobody could say which part they liked best, and they go on about it until late.', 'It had a beginning and a middle, too.'],
} as const;
/** The same where there is something to be learnt from it: over which picture it had been worth most. */
const PEAK = ['It would have been a good one if it had ended over {x}.', 'They will talk of {x}, and not of what came after it.', 'Over {x} it had been nearly perfect, and then it went on.'];
/** What the lamps are good for. */
const GOOD = [['Your flame stands a little taller for it.', 'For as long as it burns your candle has it easier.'], ['Your flame stands a little taller for each of them.', 'For as long as they burn your candle has it easier.']] as const;
const LAMPS = ['Nobody has left a lamp in the window.', 'There is one lamp in a window.', 'There are two lamps in the windows.', 'In three windows there is a lamp.', 'They have left four lamps burning.', 'Five of the windows are bright.', 'There is hardly a dark window.', 'Every window down there has a lamp in it.'];

/** What has come of what somebody had asked for, and what stands on a roof since then. */
function left({ over }: Hall): string {
  const { roof, wish, row } = over!;
  const x = CALLED[row.at(-1)!.what];
  const by = roof !== undefined && wishOf(roof);
  if (by) return fill(`{x} has had an evening ${by.one}, and puts up ${x} on the roof.`, WHO[by.who]!);
  const asked = wish && WISHES.find((y) => y.who === wish.who);
  const no = asked ? fill(wish.came === 'poor' ? `It was one ${asked.one}, says ${WHO[wish.who]}, and not much of an evening.` : `{x} had wanted one ${asked.one}.`, WHO[wish.who]!) : '';
  return [no, roof === HIGHEST && `It was the best one so far: they put up ${x} on the highest roof.`].filter(Boolean).join(' ');
}
const NTH = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth'];
/** One picture of a row, so that it can be told from all the others: by what it was, or how near it was held as well, or by its place. */
export function apart(row: readonly Picture[], at: number): string {
  const { what, size } = row[at]!;
  const same = row.filter((x) => x.what === what);
  if (same.length === 1) return CALLED[what];
  const near = `${CALLED[what]} ${SIZES[size]!.say}`;
  return same.filter((x) => x.size === size).length === 1 ? near : `the ${NTH[at] ?? 'best'} picture, ${near}`;
}
/** Letters that a phone has room for when it is over. */
const ROOM = 290;
const MOST = 328;
/** How it has ended, and what has come of it. */
function ends(hall: Hall): string {
  const { how, mood, same, late, bored, lamps, had, peak, row, news, nth: n = hall.plays } = hall.over!;
  const { plays } = hall;
  const lit = lamps < hall.lamps ? 'No window is bright that was not so before.' : LAMPS[lamps]!;
  const good = lamps > 0 && lamps >= hall.lamps && nth(GOOD[lamps > 1 ? 1 : 0], plays);
  const came = left(hall);
  /** Where there is no room for all of it beside what is new, what the lamps are good for is left out first, and then what can be seen in the windows as well. */
  const room = Math.min(ROOM, MOST - (news ? NEWS[news].length : 0));
  const all = (first: string, why: string | false = false) => [[first, why, lit, good, came], [first, why, lit, came], [first, why, came]].map((x) => x.filter(Boolean).join(' ')).find((x, i) => i > 1 || x.length <= room)!;
  if (how === 'empty') return nth(EMPTY, n);
  if (how === 'dark') return all(nth(DARK[mood === 'gasp' && !bored ? 'held' : 'not'], n));
  if (mood === '') return `${nth(NOTHING, n)} ${lit}`;
  const why = peak !== undefined ? fill(nth(PEAK, plays), apart(row, peak)) : nth(WHY[bored ? 'bored' : late ? 'late' : same && row.at(-1)!.got === mood ? 'same' : had < 3 ? 'some' : 'all'], plays);
  // Where something has come of it, or not, that is told, and not what else could be said of it.
  return all(nth(ENDS[row.at(-1)!.got], n), (came === '' || peak !== undefined) && why);
}

/** What has been asked for, for whoever looks at the page or is about to hold up their hands. */
export const wishes = (s: Ember): string => {
  const wish = asked(s) || s.hall.theirs ? undefined : wanted(s.hall);
  return wish ? fill(`{x} would like one ${wish.one}`, WHO[wish.who]!) : '';
};
const HOW: Readonly<Record<Mood, string>> = { gasp: 'on a gasp', laugh: 'on a laugh', hush: 'so quietly that one could hear the wick' };
/** Whose house it is. */
export const lives = (i: number): string => { const wish = wishOf(i); return wish ? `The house of ${WHO[wish.who]}` : 'The highest house'; };
/** What there is to be seen of a house on the wall, for whoever presses it. */
export function house({ hall }: Ember, i: number): string {
  const { best, roofs } = hall;
  const [what, wish] = [roofs[i], wishOf(i)];
  if (!wish) return best && what ? `Nobody lives in the highest house. On its roof there is ${CALLED[what]}, which turns with the draught: that is what the best evening so far has ended with, ${SIZES[best.size]!.say}${best.mood ? `, and ${HOW[best.mood]}` : ''}. They say that it cannot get any better, and have left the ladder where it is.`
    : 'Nobody lives in the highest house. They say that its roof is being kept for something.';
  const who = WHO[wish.who]!;
  return what ? fill(`{x} lives here, and has had an evening ${wish.one}. What it ended with stands on the roof: ${CALLED[what]}. It turns when a draught comes, and people ask about it.`, who)
    : best ? fill(`{x} lives here, and would like an evening ${wish.one}. There is nothing on the roof yet.`, who) : fill(`{x} lives here.`, who);
}
const NUMBER = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'All seven'];
/** What the bright windows are there for, and for how long yet. */
export function windows({ hall: { lamps, burn } }: Ember): string {
  if (lamps === 0) return 'All of the windows are dark. After a good evening they leave a lamp there for you, and your flame stands taller for as long as it burns.';
  const soon = burn <= NEXT;
  return lamps === 1 ? `One window is bright since they were shown something. Your flame stands a little taller for it, for as long as it burns.${soon ? ' That will not be long now.' : ''}`
    : `${NUMBER[lamps]} windows are bright since they were shown something. Your flame stands a little taller for each of them, for as long as it burns.${soon ? ' They are about to go out, one after the other.' : ''}`;
}
export const NEWS: Readonly<Record<NonNullable<NonNullable<Hall['over']>['news']>, string>> = {
  chairs: 'They are going from door to door to borrow chairs. There were some down there who had nothing to sit on.',
  sign: 'They have begun to put something up between the roofs. It is only a board on two posts, and a sign beside it.',
  answer: 'As you take your hands down somebody on one of the chairs has got a hand up.',
  ask: 'They have turned a chair round, so that it faces them. Nobody sits down on it. They look at you.',
};

/** What there is to be read for whoever holds up their hands, or has just taken them down. */
export function says(s: Ember): string {
  const { play, over, seen } = s.hall;
  if (play) {
    if (play.row.length > 0) return happens(play, play.row.length - 1);
    // Whoever has never been there has seen nothing yet.
    const fresh = play.folk.filter(({ id }) => s.hall.visits[id]! < 2).map(({ id }) => WHO[id]!);
    const who = s.hall.plays === 0 ? 'They sit there, and look at your hands.' : fresh.length === play.folk.length ? 'None of them has ever been here before. They look at your hands.' : fresh.length === 0 ? 'All of them have been here before, and know your hands.' : `${fill(fresh.length < 3 ? fresh.join(' and ') : 'most of them', '')} ${fresh.length > 1 ? 'have' : 'has'} never been here before.`;
    return play.wish ? `${who} On the sign there is ${CALLED[play.wish]}.` : who;
  }
  if (!over) return seen ? 'You get up, and so do they, and for a moment nobody can say who has been to see whom. Then somebody down there holds up a hand, and waits. They would like to go on with this, by turns.' : '';
  return `${ends(s.hall)}${over.news ? ` ${NEWS[over.news]}` : ''}`;
}

/** Theirs, in seven parts. It is about somebody whom they have been watching for a long time. */
export function theirs(life: Life, seen: readonly Mood[]): { say: string; what: number } {
  const names = life.habits.filter((h) => h.on && h.dos.some((d) => d.p === 'ember')).map((h) => `“${h.name}”`);
  const [one, two] = [names[0] ?? '“Somebody ought to”', names[1] ?? '“Leave it to me”'];
  const many = life.habits.length;
  const last = seen.at(-1);
  const after = last === undefined ? '' : ({
    gasp: ['You have gasped. They look at each other, and are a little frightened of themselves.', 'You hold your breath. So does the hand on the wall.', 'You have moved back. They have seen it, and put that in.'],
    laugh: ['You have laughed. They wait until you have finished, which is more than you mostly do.', 'You laugh, and they do it once more, a little larger.', 'You have laughed at that. Somebody down there has gone red, one supposes.'],
    hush: ['You keep still. It is new for you, and they can tell.', 'You say nothing. They go on, more slowly.', 'You sit there and look. That is all they had wanted.'],
  } as const)[last][(seen.length - 1) % 3]!;
  const parts = [
    'It is dark on their wall, and then there is a candle, as large as life. Beside it sits somebody. They have got the shoulders right.',
    `Somebody holds up one hand, and puts it round the flame. Then the same somebody holds up another one, and trims the wick. They have names for the hands: one is called ${one}.`,
    `There is ${two} as well. There are more and more of them. They come out from behind the back, and one of them feeds the candle, and one blows on it, and one of them is only looking for the others.`,
    `Now it is ${many > 40 ? 'so many hands that nobody down there has been able to make them all, and they have used rakes' : 'a hand for everything'}. They light it, and put it out, and light it. Whoever sits in the middle has not moved for some time.`,
    'It is larger than the roofs, and it is bored. They have made that with one finger, very exactly: it is how the head is held.',
    'Then the one in the middle looks at both of their own hands, the first two, which have nothing to do. And holds them up. And on their wall, very small, on the wall behind that candle, there is a hen.',
    `${seen.includes('laugh') ? 'It has stopped being funny some time ago.' : 'Nobody has laughed so far.'} They take their hands down, one after the other. The wall is bright and empty, and in the middle of it there is still somebody, sitting on a chair, and nothing in this room is casting that.`,
  ];
  return { say: [after, parts[Math.min(seen.length, THEIRS - 1)]!].filter(Boolean).join(' '), what: seen.length };
}
