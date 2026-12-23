import type { TaleSpec } from '../../core/types.ts';
import type { Understudy } from './rules.ts';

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

/** What is said next door, in the order in which it is said. The last line stays. */
const inTurn = (lines: readonly string[]) => [(d: Readonly<Record<string, string | number>>) => lines[Math.min(lines.length, Number(d.n ?? 1)) - 1]!];

export const tales: Readonly<Record<string, TaleSpec<Understudy>>> = {
  begin: { say: [() => 'Somebody has moved in next door. They have your candle, your habits and your handwriting, and it goes well. Nobody has slipped a card in yet.'] },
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
    ]),
  },
  right: { many: 'evenings on which you were right to leave them alone', say: inTurn([
    'You leave them alone tonight. They sleep very well, and so do you, which is new.',
    'Nothing for tonight. You both sit up for a while, in case.',
  ]) },
  wrong: { many: 'evenings on which you left them alone', say: [() => 'You leave them alone tonight. It would have been a good night for it.', () => 'You let it be. Next door it burns as if it knew.'] },
  over: { many: 'evenings with two cards given back', say: [() => 'That was the second one tonight. You go to bed, and next door it burns until morning.', () => 'Both cards are back. They have used a paper clip.'] },
  wrote: {
    stays: (s) => s.wall.some((x) => s.wrote.includes(x.id)),
    many: 'cards of their own',
    say: inTurn([
      'They have been writing half the night. In the morning there is a card on their wall that is not yours.',
      'They have written another one. Everything next door goes a little better with it, and they have you to thank.',
      'One of your cards is gone from their wall, and there is one of theirs. The wallpaper is lighter where yours was.',
      'They have hung up another card of their own. There is not much left over there that you would know.',
    ]),
  },
  passer: { say: [() => 'Somebody is going to pass tonight. A match can mend the dark. It cannot mend having been seen.'] },
  sitter: { say: [() => 'Somebody is going to sit down across the yard tonight, and look at their window for a while.'] },
  pair: { say: [() => 'Two are going to pass tonight. The second one has been told by the first, and will not believe it.'] },
  borrowed: { say: [() => 'Somebody is going to borrow their matches tonight. They lend them gladly. So would you.'] },
  loose: { many: 'pages out of their book', say: [() => 'A page has come out of their book. It is lying in the yard, and says that it was a quiet evening.', () => 'One evening is missing from their book. They have not missed it yet.'] },
  called: { many: 'visits while you were out', say: [() => 'Somebody has been over here while you were out. Nothing is missing. They have read your cards, and put them back a little straighter.', () => 'They came over while you were away, and looked at your wall for as long as one looks at a wall when nobody is in.'] },
  waited: { many: 'nights on which they sat up for you', say: [() => 'Next door they have sat up for you. It has burnt all this time, and nobody has enjoyed it.', () => 'Nothing has gone out next door while you were away. They mention it.', () => 'You have been missed next door. They would not put it like that.'] },
  reading: { many: 'nights on which they read it all again', say: [() => 'The book next door has lain open all this time at the evening you left. They have read it twice, and turned down the corner.', () => 'Next door they have gone through that evening again without you, with a finger on the page.'] },
  here: { say: [() => 'There have been questions about your own wall. Somebody next door wants to know how you put your cards.'] },
  'here-past': {
    bad: true,
    many: 'dark evenings over here',
    say: inTurn([
      'It is dark over here. It was fine on every evening you had kept.',
      'You sit in the dark, and it had always worked.',
      'It is dark over here. Through the wall you hear them move a chair out of the way, for you.',
    ]),
  },
  'here-held': {
    many: 'cards found on your own wall',
    say: inTurn([
      'You find it before the evening does, and slip it back under their door.',
      'You hand it back over the wall without a word. “Nearly,” you write on it.',
      'It is on your wall for as long as it takes to read it. You keep a copy.',
    ]),
  },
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
  back: { many: 'evenings with nobody over', say: [() => 'They have their candle back, and straighten it.'] },
  met: { say: [() => 'You go over. A match is struck before you have found the chair. They are bored, too. They have been ever since it stopped going out by itself.'] },
};
