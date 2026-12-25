import type { TaleSpec } from '../../core/types.ts';
import { READ } from './hour.ts';
import type { Understudy } from './rules.ts';

export const SENSE: Readonly<Record<string, string>> = { wick: 'the wick', wax: 'the tallow', stale: 'the air in the hand', force: 'the draught' };
export const PEN = { under: 'under', atLeast: 'at least' } as const;
/** What was changed about a card, by its `kind` (see `Way`): “the wick under”, “without the draught”. */
export function sayKind(kind: string): string {
  const [, key, op] = kind.split(/[.>-]/) as [string, string, keyof typeof PEN | undefined];
  return kind.includes('>') ? 'another “when”' : op ? `${SENSE[key]} ${PEN[op]}` : `without ${SENSE[key]}`;
}
/** With what a card has fooled them, all of it. What was taken off a card has its own word for that. */
export const fooledWith = (kinds: readonly string[]): string => kinds.map(sayKind).map((x) => (x.startsWith('without') ? x : `with ${x}`)).join(', ').replace(/, ([^,]*)$/, ' and $1');

/** Of how many lines of a card nothing is of use, by what it would have to be good for: for tonight, to put it out at all where that takes two cards, or beside the other one once that has been changed. A line is grey as well where they know the trick, and in the end where it has been tried for nothing. */
export interface Use { pale: number; where: 'tonight' | 'out' | 'beside'; known: boolean; tried?: boolean }
const NO_USE: Readonly<Record<Use['where'], string>> = { tonight: 'is of no use tonight', out: 'does not put it out at all', beside: 'is of no use beside your other card' };
export const sayNoUse = (what: string, { where, known, tried }: Use): string => `${what} ${NO_USE[where]}${known ? ', or they know it' : ''}${tried ? ', or you have tried it' : ''}.`;
/** What cannot be chosen says why, before anybody has touched it. */
export const sayGrey = (say: string, use: Use): string => (use.pale === 0 ? say : use.pale === READ.length ? `${sayNoUse('The lines are grey: whatever this card asks, it', use)} It could wait for something else.` : `${say} ${sayNoUse('What is grey', use)}`);

/**
 * What stands beside an evening of their book with another card on their wall. `found` is what would show it up, `noes` how often the card would say no there, and `shut` a page of which they find out first what comes of it:
 * of its noes only, or of `all` that the card does. That nothing is red there is no answer, so it says that it has none.
 */
export function sayPage({ found, shut, noes, times }: { found?: string | undefined; shut?: 'noes' | 'all' | undefined; noes: number; times: string }): { say: string; asks: boolean } {
  if (found) return { say: found, asks: false };
  const asks = shut === 'all' || (shut === 'noes' && noes > 0);
  return { asks, say: asks ? `${noes > 0 ? `no ${times}, and ` : ''}what comes of it they find out first` : noes > 0 ? `no ${times}, and nothing comes of it` : '' };
}

/** What there is to say of somebody, once it is known by what they went. */
const WENT: Readonly<Record<string, string>> = {
  stubborn: 'A sigh has never been worth getting up for.',
  tells: 'Against a gale there is nothing one can do but tell people about it.',
  hungry: 'With every fright the candle got something to eat, and so, one supposes, did somebody else.',
  gentle: 'Nothing was cut on any of those evenings, and a hand went round it only while it was small.',
  thrifty: 'A dish is full until it is empty, and most of a wick is still good.',
  afraid: 'The hand came each time as soon as it had gone out. One does what one can, afterwards.',
  sings: 'One needs both hands for a song, until the dish gets low.',
  counts: 'Everything there has a number on it, and none of them is round.',
  restless: 'Most of it was seen to from the door, and the wick in passing.',
  why: 'The hand went round the smoke, to see what it would do.',
};
export const wentBy = (temper: string, who: string, plain = false): string => (temper === 'you' ? plain ? 'There is nothing odd about these, and that is what is odd. They are yours. You have had a book about them for weeks, and they have had one about you.' : 'It takes you longer than it should to see whose evenings these are. You have had a book about them for weeks. They have had one about you.' : `It was ${who}. ${WENT[temper] ?? ''}`);

/** What waits over here can still be found out, and marks the page for as long as nobody has been there. */
const WAITS = { stays: (s: Understudy) => !!s.own && !s.own.done, help: (s: Understudy) => (s.own && !s.own.done ? '' : undefined) };

/** What is said next door, in the order in which it is said. After the last line it begins again, with the one at `from`: what comes before that is a story, and is told once. */
const inTurn = (lines: readonly string[], from = 0) => [(d: Readonly<Record<string, string | number>>) => {
  const n = Math.max(1, Number(d.n ?? 1)) - 1;
  return lines[n < lines.length ? n : from + ((n - lines.length) % (lines.length - from))]!;
}];

export const tales: Readonly<Record<string, TaleSpec<Understudy>>> = {
  begin: { say: [({ over }) => `Somebody has moved in next door. They have your candle, your habits and your handwriting, and it goes well. ${over ? 'They have been over here to look at how you do it.' : 'Nobody has slipped a card in yet.'}`] },
  'begin-again': { say: [() => 'Next door they have moved in again. This time they have heard about you: they know what everybody asks a card first, and they have hung up one that you do not know.'] },
  kept: { say: [() => 'They have moved in next door again, and brought their own cards. There is a chair by the window. It is turned towards yours.'] },
  caught: {
    bad: true,
    many: 'cards given back',
    say: inTurn([
      'It comes back under your door. Underneath it says, in your own hand: “Yours, I think.”',
      'It comes back under your door, folded very small.',
      'Your card is back. They have corrected the spelling.',
      'It comes back with the evening pinned to it. They have ringed the minute.',
      'They slip it back, and wait on the other side to hear whether you read it.',
      'Your card comes back. Under it: “Nearly.”',
      'It is back before you are at your chair. They were standing at the door.',
      'Your card, and a clean one with it, in case you want to try again.',
      'It comes back. They have underlined nothing, and that is meant kindly.',
      'Your card is back, and smells of their supper.',
      'It comes back so quickly that it is still warm.',
      'Next door they read it out, one word at a time, and then it comes back under the door.',
    ]),
  },
  dark: {
    many: 'dark evenings next door',
    say: inTurn([
      'It is dark next door. They had tried it. It was fine on every evening they had.',
      'Next door somebody says, in the dark, that it had always worked.',
      'Somebody walks into a chair next door, and apologises to it.',
      'It is dark next door. They are reading your card with a match, and then without.',
      'You hear them go through the evenings in their book, aloud, one after the other. Then again from the front.',
      'It is dark next door, and quiet, and then somebody laughs once. You know that laugh.',
      'It is dark next door. They say what you would have said.',
      'It goes dark next door, and somebody claps, twice, slowly.',
      'It is dark next door. They have put the chair out of the way beforehand.',
      'It is dark next door. They say “ah”, as one does when it is a good one.',
      'It is dark next door. They strike a match to look for the matches.',
      'Next door something falls, and is told in the dark that it does not matter.',
      'It is dark next door. They hum, so that nobody thinks anything of it.',
      'It goes dark next door. “There,” somebody says, as if it had been on a list.',
      'It is dark next door. They have sat down on the floor to wait for it, where there is nothing to walk into.',
      'It is dark next door, and somebody counts under their breath, to see how long it takes you to laugh.',
    ]),
  },
  seen: {
    many: 'evenings on which somebody passed and saw it',
    say: inTurn([
      'It went out just as somebody passed. They stopped, looked up at the window, and wrote something down.',
      'It went out as somebody passed. Next door they are explaining it through the window, with their hands.',
      'It went out under their eyes. “It never does that,” somebody says next door, and it is nearly true.',
      'It went out just then. Whoever was passing has gone home to tell somebody.',
      'It went out just then. Next door they draw the curtain, a little late.',
      'It went out as somebody looked in. They have waved at the window, in case.',
      'It went out in front of somebody. Next door they come to the window, and look at the moon as if that had been the idea.',
      'Somebody passed, and it went out. They walked back ten steps and passed again, and it burnt, and now they do not know what to say at home.',
      'It went out just then, and whoever was passing has taken off their hat.',
      'It went out under their eyes. Next door somebody says that it was meant to.',
    ]),
  },
  right: { many: 'evenings on which you were right to leave them alone', say: inTurn([
    'You leave them alone tonight. They sleep very well, and so do you, which is new.',
    'Nothing for tonight. You both sit up for a while, in case.',
    'There was nothing to be done tonight, and you have done it.',
    'You leave them alone. Next door somebody waits up for a card, and gets a whole night of light for it.',
    'Nothing for tonight. It is an odd feeling, to have been thought of beforehand by oneself.',
  ]) },
  wrong: { many: 'evenings on which you left them alone', say: inTurn([
    'You leave them alone tonight. It would have been a good night for it.',
    'You let it be. Next door it burns as if it knew.',
    'Nothing comes from you tonight. They had put the matches where one finds them in the dark, for nothing.',
    'You let it be, and they have noticed. They ask through the wall whether you are well.',
  ]) },
  over: { many: 'evenings with two cards given back', say: inTurn([
    'That was the second one tonight. You go to bed, and next door it burns until morning.',
    'Both cards are back. They have used a paper clip.',
    'The second one comes back with the first. They have kept them together, like gloves.',
    'Twice is enough, says a note with the second one. It is your own handwriting, and you believe it.',
  ]) },
  'did-stay': { many: 'evenings on which somebody sat before a dark window', say: inTurn([
    'Whoever sat across the yard has got up in the dark, and has walked into the pump. One hears them apologise to it.',
    'They had sat down to look at a window, and had a wall for it. They say that it was restful.',
    'It was dark for all of it. Whoever sat there has gone home and told them that nobody lives here any more.',
    'It was dark for as long as they sat there. They have knocked, to ask whether anybody has died. Nobody has, and it is awkward all the same.',
  ]) },
  'did-two': { many: 'evenings on which two saw two things', say: inTurn([
    'The first one saw a dark window, and the second a light one. They stand at the corner now, and each is sorry for the other.',
    '“Dark,” says the first. “Light,” says the second. They will not be going for a walk together again.',
    'The second one has come back to look, and so has the first. It burns, and both of them feel that they have won.',
    'One saw it dark, and one saw it burn. Next door they have said yes to both.',
  ]) },
  'did-burn': { many: 'good turns that nobody has noticed', say: inTurn([
    'It burnt when somebody passed. Next door they took the credit for it, and they may have it.',
    'It was alight just then, and nobody knows that it need not have been. It is an odd thing to lie awake over.',
    'Somebody passed, and said how light it always is here. Next door nobody has contradicted them.',
    'You have done them a good turn, and there is nobody whom you could tell.',
  ]) },
  'did-both': { many: 'evenings that took two cards', say: inTurn([
    'It is dark next door, and each of the two cards says that it was the other one.',
    'It is dark next door. They took down one of the two, and it burnt. They put it back and took down the other, and it burnt. They have gone to bed.',
    'Two cards, and neither of them did it. They have begun to look at the wallpaper.',
    'It is dark next door. They hold the two cards side by side, and then one behind the other, against a match.',
  ]) },
  'did-reach': { many: 'evenings with a single card within reach', say: inTurn([
    'It was done from the door, over their shoulder. They had been watching all the others.',
    'They sat before their cards all evening, so that nobody should touch them. It was the one they had their back to.',
    'It is dark next door. They have moved the chair under that one now, which leaves the others.',
  ]) },
  'did-page': { many: 'evenings with a page that you had not read', say: inTurn([
    'It is dark next door. They had thought that the page from behind the clock would do it. They have put it back there.',
    'They had an evening that you did not know of, and it has not helped them. They are looking behind the other furniture.',
    'It is dark next door. “You never saw that page,” they say. No, you say.',
  ]) },
  whose: { many: 'evenings on which somebody else had been there', say: inTurn([
    'It is dark next door, and you have not been near it. They put the card down in front of you all the same, and wait.',
    'It is dark next door again, and again it was not you. There is a little earth on the pin.',
    'Somebody has been at their wall in the night. The card has been taken by one corner, and is damp there.',
    'It is dark next door, and there is a red hair on one of the pins. They hold it against your head, and let you go.',
    'It has happened again. This time a hen is missing as well, and nobody has suspected you of the hen.',
    'Somebody has been at their cards. On the wall between your house and theirs there are four small prints, and then none.',
    'It is dark next door. The fox sits on the wall outside, who likes it dark, and looks at neither of you.',
    'The fox has been at their cards. They know it, and you know it, and still somebody has to find out which.',
    'It is dark next door, and the fox has learnt to put the pin back. It has not learnt to read, one hopes.',
    'The fox has been there again. It left an egg this time, and they do not know what to make of that.',
  ], 7) },
  'whose-right': { many: 'cards that you knew at once', say: inTurn([
    '“That one,” you say, and it is. They look at it, and then for rather longer at you.',
    'It was that one. They write it out again, and you are given a biscuit.',
    'You point at it through the window. They nod as one does to a doctor.',
    'It is the right one. They straighten it, and say that they had wondered.',
    'It was that one. “You would know,” they say.',
    'That one. They have stopped asking how you can tell.',
  ]) },
  'whose-wrong': { many: 'cards that you suspected wrongly', say: inTurn([
    'It was another one. They let you finish, and then they find it themselves.',
    'It was not that one. It hangs there looking innocent, and is.',
    'It was another one. They had hoped that you would know, which is worse than being suspected.',
    'It was another one. Next door they write down that you did not know, too.',
  ]) },
  wrote: {
    stays: (s) => s.wall.some((x) => s.wrote.includes(x.id)),
    many: 'cards of their own',
    say: inTurn([
      'They have been writing half the night. In the morning there is a card on their wall that is not yours.',
      'They have written another one. Everything next door goes a little better with it, and they have you to thank.',
      'One of your cards is gone from their wall, and there is one of theirs. The wallpaper is lighter where yours was.',
      'They have hung up another card of their own. There is not much left over there that you would know.',
      'There is another card of theirs on the wall. It is shorter than you would have made it, and it does.',
      'They have hung up one of their own again, and stand before it with their hands behind their back.',
      'A new card of theirs. They have tried it with the window open as well.',
    ]),
  },
  passer: { say: [() => 'Somebody is going to pass tonight. A match can mend the dark. It cannot mend having been seen.'] },
  sitter: { say: [() => 'Somebody is going to sit down across the yard tonight, and look at their window for a while.'] },
  pair: { say: [() => 'Two are going to pass tonight. The second one has been told by the first, and will not believe it.'] },
  company: { say: [() => 'Somebody is going to pass tonight, and next door it would be out just then. One does not like to see that happen to one’s own handwriting.'] },
  both: { say: [() => 'Whatever one card lets go tonight, another one mends. It takes two to get anything done next door, as it does anywhere.'] },
  reach: { say: [() => 'They have moved the chair to the wall tonight, and sit there under their cards. Only one can be reached from the door.'] },
  unread: { say: [() => 'A page has turned up behind the clock next door. It is one of their evenings, and nobody has shown it to you.'] },
  borrowed: { say: [() => 'Somebody is going to borrow their matches tonight. They lend them gladly. So would you.'] },
  loose: { many: 'pages out of their book', say: inTurn([
    'A page has come out of their book. It is lying in the yard, and says that it was a quiet evening.',
    'One evening is missing from their book. They have not missed it yet.',
    'A page of their book has gone to light the stove. They say that nothing happened on it.',
    'Their book is a page thinner. Somebody has folded a boat.',
    'They have lent out a page of their book, and do not remember to whom.',
  ]) },
  veiled: { say: [() => 'They have noticed that you read their evenings with them, and have moved the lamp. You can still see what each of those evenings was. What a card would have made of it they find out first.'] },
  doubted: { many: 'cards in their own hand that they did not believe', say: inTurn([
    'Your card comes back. It is in their own hand, and they have tried it all the same. “I never make my k like that,” they have written under it.',
    'Your card comes back, and it was in their hand. They have begun to ask everybody next door for a sample, and there is only the one of them.',
    'It comes back, in their hand, with a second line under it in their hand: “This was not me.” It is not clear which of the two is meant.',
  ]) },
  forged: { many: 'cards in their own hand', say: inTurn([
    'It is dark next door. The card is in their own hand, and nobody there has written it. They are looking at the hand.',
    'It is dark next door. They remember writing it, they say, and that is the worst of it.',
    'It is dark next door. They have found one of their own cards at fault, and are being very kind to it.',
    'It is dark next door. They have written their name twice, and held the two side by side.',
  ]) },
  called: { ...WAITS, many: 'visits while you were out', say: [() => 'Somebody has been over here while you were out. Nothing is missing. They have read your cards, and put them back a little straighter.', () => 'They came over while you were away, and looked at your wall for as long as one looks at a wall when nobody is in.'] },
  waited: { many: 'nights on which they sat up for you', say: [() => 'Next door they have sat up for you. It has burnt all this time, and nobody has enjoyed it.', () => 'Nothing has gone out next door while you were away. They mention it.', () => 'You have been missed next door. They would not put it like that.'] },
  reading: { many: 'nights on which they read it all again', say: [() => 'The book next door has lain open all this time at the evening you left. They have read it twice, and turned down the corner.', () => 'Next door they have gone through that evening again without you, with a finger on the page.'] },
  here: { ...WAITS, say: [({ first }) => `${first ? 'It has gone out over here' : 'Over here it has gone out as well'}, and you had changed nothing. For one evening something else stood on one of your own cards. It hangs there as you wrote it now, a little straighter than before.`] },
  'here-past': {
    ...WAITS,
    bad: true,
    many: 'dark evenings over here',
    say: inTurn([
      'It has gone out over here. It was fine on every evening you had kept.',
      'You have sat in the dark for a while, and it had always worked. All of your cards hang there as if nothing had been.',
      'It went out over here. Through the wall you heard them move a chair out of the way, for you.',
      'It went out, and you walked into your own chair. They heard it. One of your cards is still warm.',
      'It has been dark over here. Next door somebody said “ah”, and you know whom they have that from.',
      'It has gone out over here. There is a thumb on one of your cards that is not yours, and it has been wiped off all the others.',
      'It went out over here. By your own cards it could not have, and they are all there.',
    ]),
  },
  'here-told': { many: 'cards that they told you about', say: inTurn([
    'They tell you which it was, and show you how one holds the pencil. It is how you hold it.',
    'They tell you. They had been looking forward to not telling you.',
    'They say it through the wall, one word at a time, and then ask whether you would have found it.',
    'They tell you, and take the card back with them. It had come out rather well, they say.',
  ]) },
  'here-held': {
    many: 'cards of theirs that you found',
    say: inTurn([
      'You have it. You write it out as they had it, and push it under their door.',
      'You hand it back over the wall without a word. “Nearly,” you write on it.',
      'You know your own cards. “That one,” you say, and what stood on it, and next door somebody puts down a pencil.',
      'You say it through the wall, to the letter. Next door somebody says a word that you use as well.',
      'It is one of theirs, and you have the evening for it. You pin the two together, and push them back.',
      '“How,” they have written under it. You write the evening under that.',
      'You have found it. The ink was yours: they had borrowed it.',
      'You read it out to them as if it still hung there. They had cut a new pen for it.',
      'You have known that card for years, and for one evening it was somebody else. One notices.',
      'It goes back over the wall with your answer. They have drawn something under it by the morning. It is not flattering, and quite like you.',
    ]),
  },
  question: { say: [({ n }) => [
    '“How often have you said no by now?” Your cards look at each other. Nobody at home had ever asked them that.',
    '“When did you last do anything?” It is a rude question. Every one of your cards has an answer to it.',
    '“And the one before you, what has that one done?” Your cards look along the row. It is going to be another kind of wall.',
  ][Number(n)]!] },
  hole: { stays: (s) => s.end === 1 && s.slipped === null, say: [() => 'You have not slipped anything in, and it is going to be dark next door. The card that does it is one of yours. They have hung it up themselves.'] },
  'hole-again': { say: [() => 'The same card, and the same minute. Nobody overlooks the same thing twice. You should know: you have watched them for weeks.'] },
  left: { say: [() => 'It was dark at that minute, and somebody stood at the window, and looked over here.'] },
  empty: { stays: (s) => s.end === 3, say: [() => 'Tonight nobody looks after anything next door. The cards are down. The wallpaper shows where each of them was. One has been left hanging.'] },
  sat: { stays: (s) => !!s.folk.sat && s.folk.found.length === 0, say: [() => 'Some pages of their book are not in their hand. On evenings when they could not be bothered, somebody from the village sat with the candle. Nobody has written down who.'] },
  'sat-next': { many: 'pages in somebody else’s hand', say: [() => 'More pages in a hand that is not theirs, and it is another hand.', () => 'They have found some more pages, behind the clock. Somebody else has sat there.', () => 'Pages have been under the leg of their table. It wobbles now, and one can read by what somebody went.'] },
  glued: { stays: (s) => s.folk.sat?.who === 'you' && s.folk.sat.open === 0, say: [() => 'The last pages of their book are glued together. They look the other way when you ask about it.'] },
  'page-good': { many: 'pages that went by your cards', say: [() => 'The next page goes by your cards. It was not written for that.', () => 'Another page, and nothing on it that you had not said.'] },
  'page-bad': { many: 'pages that did not go by your cards', say: [() => 'The next page does not go by your cards. Somebody has sat there and thought something else.', () => 'It went by all of them but this one. There is always a page like that.'] },
  found: { say: [(d) => wentBy(String(d.temper), String(d.who), 'plain' in d)] },
  asked: { many: 'evenings for somebody else', say: [({ who }) => `Next door it is ${who} who sits with the candle now. Nobody has warned them about you.`, ({ who }) => `Next door they have asked ${who} over, and have gone to bed. It is the first time in years that they do it before you.`] },
  'asked-you': { many: 'evenings by your own cards', say: [() => 'Tonight your own cards hang next door, and you may slip something in. They watch how you do it, with a pencil.'] },
  weary: { many: 'times that somebody next door would have liked to be relieved', so: (s) => s.folk.weary === true, say: [({ who, you }) => (who
    ? `${String(who).replace(/^./, (x) => x.toUpperCase())} asks through the wall whether anybody else could be asked over for a while. ${you ? 'You, for one, by your own cards: there is said to be something wrong with them.' : 'There is supper at home.'}`
    : you ? 'They would like to have an evening off, they say through the wall, and to see how you do it. Your own cards could hang there for once.' : 'They would like to have an evening off, they say through the wall. Anybody who has sat there before could be asked over.')] },
  back: { many: 'evenings with nobody over', say: [() => 'They have their candle back, and straighten it.'] },
  met: { say: [() => 'You go over. A match is struck before you have found the chair. They are bored, too. They have been ever since it stopped going out by itself.'] },
};
