import './view.css';
import { felt } from '../../core/habits.ts';
import { isDone } from '../../core/lives.ts';
import type { HabitDraft, Life } from '../../core/types.ts';
import { beyond, rowsOf } from '../../ui/beyond.ts';
import { h, reduced } from '../../ui/dom.ts';
import type { View } from '../../ui/view.ts';
import { minutes } from '../wants.ts';
import { asked as asksWord, matters, sideOf, STANDS, whole } from './bucket.ts';
import { BUTTONS, buttoned, buttonsBecame, onCoat, sayButton, sayStay, seesButtons, standsThere, taken as takenFrom, wears as hasButton } from './button.ts';
import { between, partner, single, ways, would } from './between.ts';
import { AFTERNOON, BENCH, benchChoices, unsat } from './bench.ts';
import { among, sayCoat } from './among.ts';
import { costs, hangs, isOn } from './coat.ts';
import { about as storyOf, isKnown, teller } from './ears.ts';
import { goIn, pleaChoices, priceOf, seenAt, standing } from './pleas.ts';
import { hung } from './hung.ts';
import { candidates, countedIn, dayChoices, dayOvernight, DEAREST, isCounting, LEAST, nameless, naming, onShow, sayDay, strung, WHO_IS_ON_IT } from './named.ts';
import { called, hearing, overnight, owing, PAIL } from './hearing.ts';
import { daysLeft, whyLost } from './craft.ts';
import { against, byHeart, goesOn, inTime, inTimeAlready } from './flow.ts';
import { saidWhy } from './hunger.ts';
import { leftAt, leftOnIt } from './left.ts';
import { befell, lately, takenAway } from './moved.ts';
import { writeNames } from './names.ts';
import { BROKEN, lastDays, questions, unsay, WAITS, type Answer } from './questions.ts';
import { lay, PAD, type Cell } from './rows.ts';
import { risks, sewnAway, shortAt, some, winterEats } from './short.ts';
import { bowlsAt, COUNTED, heads, isFewer, laid as bowlsSay, wears, without as unfed } from './table.ts';
import { because, inDays, mourned, shrunk, weigh } from './since.ts';
import { isNew, type Begins } from './turn.ts';
import { undoing } from './undo.ts';
import { goesOnLying, lies, offers, sayField } from './fallow.ts';
import { plight, sayPlight } from './plight.ts';
import { comesBack, sayBowls, sayRate, sayWent, sends, wanes } from './wanes.ts';
import { ASKS, BUTTON, goesWith, GROUND, HATES, lasts, LOVES, nears, signOf, type Said } from './signs.ts';
import { BLACK, DARK, paper, type Tone } from './paper.ts';
import {
  age, amiss, askerOf, backIn, bareAfter, became, cradles, CRAFT_SAY, crafts, DAY, daysOf, dearer, eldest, elsewhere, ending, faster, fewer, FINDINGS, folk, goatGone, goesShort, grown, HANDFUL, HELD, heardAll, isHeld, isTold, isSeen, itch, LAPSES, lacks, lasting, learning, listening, listens, lived, mayStand, MOST, news, NUMBER, late, outlook, passes, PATIENT, patient, PLACE_SAY, POST, price, READING, rocker, rooted, season, SLOW, SORRY, soilSay, span, spared, spelt, starves, stoneOf, stop, tellable, tellsEye, tooSmall, TRAIT_SAY, twinOf, WAITED, waitedFor, WALK, wanting, WAS, whyFull, whyNoCradle, whyNot, wise, WISH, wouldPass, YEAR, type Craft, type Dead, type Hamlet, type Person, type Place, type Trait,
} from './rules.ts';

const state = (life: Life) => life.pastimes.hamlet!.s as Hamlet;
const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'] as const;
const capital = (x: string) => x[0]!.toUpperCase() + x.slice(1);

/** Everyone stands in a box 44 by 60, feet on its lower edge. Holes let the light through. */
const ROBE = 'M22 24c-6 0-8 5-9 13L9 60h26l-4-23c-1-8-3-13-9-13z';
const HEAD = 'M22 10a7 7 0 1 0 .01 0z';
const FIGURE: Record<Trait, string> = {
  looks: `${ROBE}${HEAD}M29 30l8-7-7-11 3-2 9 13-10 11z`,
  thrifty: `${ROBE}${HEAD}M31 24c9-3 13 4 12 12s-8 9-13 5zM14 11h16l-3-5H17z`,
  counts: `${ROBE}${HEAD}M14 12h16v-2h-3V0H17v10h-3zM35 24h3v36h-3zM33 30h7v2h-7zM33 36h7v2h-7zM33 42h7v2h-7z`,
  afraid: `${ROBE}M22 5c-8 0-11 7-10 20h20c1-13-2-20-10-20zM4 36h8v2h-1v8H5v-8H4zM7 39v5h2v-5z`,
  hungry: `M22 24c-9 0-12 6-13 14L6 60h32l-3-22c-1-8-4-14-13-14z${HEAD}M13 12c0-6 4-8 9-8s9 2 9 8zM37 26h2v18h-2zM35 20h6v7h-6z`,
  gentle: `${ROBE}${HEAD}M13 34l-8-6 1-2 9 5zM4 14a4 4 0 1 0 .01 0zM4 22h2v10H4zM15 12c2-8 12-8 14 0l3 10h-4l-1-8H17l-1 8h-4z`,
  sings: `${ROBE}M22 9a7 7 0 1 0 6 11l-5-3 6-3a7 7 0 0 0-7-5zM14 12l15-4 6-9c-8 0-12 3-14 7l-7 3zM13 32L4 24l2-2 9 7z`,
  why: `${ROBE}${HEAD}M13 13h18L26 3c2-3 6-3 7 1 3-6-2-9-7-7-5 2-9 9-13 16z`,
  tells: `${ROBE}${HEAD}M8 13h28v-2h-7c0-5-3-7-7-7s-7 2-7 7H8zM30 28l7-6-5-4 2-2 8 6-10 9z`,
  restless: `M22 24c-6 0-8 5-9 12l-2 10L3 58l3 2 12-12 4-4 7 6 3 10h4l-3-13-3-11c-1-8-2-12-8-12z${HEAD}M37 14h2v46h-2zM30 28l8 4v3l-9-3z`,
  stubborn: `M10 24h24l3 36h-9l-4-14h-4l-4 14H7z${HEAD}M13 13h18V5H13z`,
  goat: 'M6 36c4-4 14-4 22-3l4-9 1-9 3 6 4 1 4 6-2 3-5 1-3 9 1 19h-3l-3-14H15l-2 14h-3l-1-14c-3-3-5-7-3-10zM33 15c-4-3-7-3-9-1 3 0 5 2 7 5zM39 31l-1 6-2-5z',
};

/** A button off the coat, as large as a plate, on whoever has one: before the chest, or in the goat. */
const round = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;
const holes = (x: number, y: number) => [-2.7, 2.7].flatMap((a) => [-2.7, 2.7].map((b) => round(x + a, y + b, 1.5))).join('');
const DISC = round(22, 41, 9) + holes(22, 41);
const IN_GOAT = round(21, 40, 7) + holes(21, 40);
const ON_ALL_FOURS = round(24, 49, 9) + holes(24, 49);
/** Somebody who is too small to be put anywhere yet: they go on all fours, whatever they are like. */
const CRAWLS = 'M39 36a7 7 0 1 0 .01 0zM31 43c-9-5-20-3-24 4l-4 10v3h9l3-6 9 1 4 5h9l-1-4-4-1-1-6z';
/** Places stand in a box 72 by 60. */
const HOUSE = 'M10 60V34L4 36 30 16l26 20-6-2v26zM25 44v8h9v-8z';
const LANDMARK: Record<Place | '', string> = {
  '': 'M4 60V42l-3 1 14-12 14 12-3-1v18zM11 46v6h6v-6zM30 60V34l-4 2 18-16 18 16-4-2v26zM40 42v8h8v-8z',
  field: [4, 13, 22, 31, 40, 49, 58].map((x, i) => `M${x} 60l2-${28 + (i % 3) * 5}c-4-3-4-8 1-13 5 5 5 10 1 13l0 ${28 + (i % 3) * 5}z`).join(''),
  wood: 'M16 60v-9H3l9-13H6l12-20 12 20h-6l9 13H20v9zM47 60V50H33l9-14h-6L49 8l13 28h-6l9 14H51v10z',
  chandlery: `${HOUSE}M41 26V10h7v22z`,
  watch: 'M20 60l5-34h-6V14h26v12h-6l5 34zM16 14L32 3l16 11zM27 18v5h10v-5zM29 40v7h6v-7z',
  hill: 'M0 60c8-14 22-20 36-20s28 6 36 20zM14 44V32c0-5 8-5 8 0v9zM32 39V26c0-6 9-6 9 0v13zM51 43V33c0-5 7-5 7 0v14z',
  school: 'M6 60V34h52v26zM2 34l30-14 30 14zM27 22V8l5-5 5 5v14zM30 10v6h4v-6zM12 42v8h8v-8zM28 42v8h8v-8zM44 42v8h8v-8z',
  shrine: 'M12 60V26C12 6 52 6 52 26v34h-9V30c0-10-22-10-22 0v30zM32 34c5 6 6 9 6 12 0 4-3 6-6 6s-6-2-6-6c0-3 1-6 6-12z',
  edge: 'M33 60l3-44 6 1-3 43zM31 22l16 2-1 5-16-2z',
};
/** The bench stands before whatever else there is, in the ink of those who sit on it. */
const SEAT = 'M40 60v-7h-2v-3h33v3h-2v7h-3v-7H43v7z';
const SNOWED = 'M0 60c6-7 14-9 22-6 8-6 20-6 27 0 8-3 17-1 23 6z';

/** The Edge before anybody has been there: the last of the ground. */
const LAST = 'M0 60c10-5 22-7 34-5 12 1 24 3 38 5z';

const ASKING = 30;
/** From so many pixels on the page is a desk, where there is room to say everything. */
const WIDE = 760;
/** Pixels that a rank has at most, and those that what is said below always has, however long it is. Only when nobody could be told apart any more does it give way as well. */
const HIGH = 118;
const TOLD = 68;
const LESS = 50;
/** So much further down than its letters a line is taken to reach, so that none is cut through at the foot of the window. */
const BELOW = 5;
/** On a phone what is said and what can be done under the picture have so many pixels between them, on a low screen and on a high one, and what happens over it as many as one or two lines take. The picture has all the rest, and is as high whatever is asked, said or offered. */
const [UNDER, UNDER_HIGH, OVER_LOW, OVER_HIGH, LOW] = [178, 206, 70, 99, 736];
/** What is said there has room for two lines at the least, and what is asked for three, also over all the rest that there is to do. */
const [TWO, THREE] = [40, 56];
/** Pixels of the picture that are always to be seen. */
const LEFT = 150;
/** What a place says while the bowls are out, as wide as it can get, so that nothing moves when it changes. */
const FILLS = ['20 bowls, then 20', '20, then 20'];
/** What is said of the Edge stands on a slip of its own, which is so much wider than its letters. */
const SLIP = 18;
/** What is on the stones needs room to be pressed, and what the bowls say is to be read whole. */
const STONES = 118;
/** So much more it is given where the picture has no use for it, and so much before anybody in the picture is drawn larger than `LARGE` pixels. */
const MORE = 44;
const [LINES, LARGE] = [24, 60];
/** Pixels beside the picture, and above it for the tallest hats. */
const SIDE = 8;
const ABOVE = 4;

function svg(box: string): [SVGSVGElement, SVGPathElement] {
  const el = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  el.setAttribute('viewBox', box);
  el.setAttribute('preserveAspectRatio', 'xMidYMax meet');
  el.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('fill-rule', 'evenodd');
  el.append(path);
  return [el, path];
}

/** The button on somebody, where they have one. */
function sewn(): SVGPathElement {
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('class', 'sewn');
  path.setAttribute('fill-rule', 'evenodd');
  return path;
}

/** Sets an attribute only when it changes, so that nothing is laid out for nothing. */
function put(el: Element, key: string, value: string) {
  if (el.getAttribute(key) !== value) el.setAttribute(key, value);
}
function write(el: Element, text: string) {
  if (el.textContent !== text) el.textContent = text;
}

/** So many things that somebody knows are named one by one. */
const MANY = 4;
/** What somebody knows. Of a great deal it is said what nobody else does, unless that is only what is `known` of them already: that is what goes with them. */
function knowing(s: Hamlet, p: Person, known?: Craft): string {
  const all = crafts(p.knows);
  if (all.length <= MANY) return `Knows ${all.map((c) => CRAFT_SAY[c]).join(', and ')}.`;
  const only = alone(s, p).map((c) => CRAFT_SAY[c]);
  if (known && only.length === 1) return `Knows ${NUMBER[all.length]} things.`;
  return `Knows ${NUMBER[all.length]} things${only.length === 0 ? ', and somebody else knows each of them' : only.length === all.length ? ', and nobody else knows any of them' : `. Nobody else knows ${some(only)}`}.`;
}
/** What nobody knows but them. */
const alone = (s: Hamlet, p: Person): Craft[] => crafts(p.knows).filter((c) => whoKnows(s, c).length === 1);
/** Each sentence once, whatever has said it: they come from many places, and two of those may know the same. */
function onceEach(all: readonly Said[]): Said[] {
  const said = new Set<string>();
  return all.flatMap((x) => { const says = x.says.split(/(?<=[.!?]”?) /).filter((y) => !said.has(y) && said.add(y)).join(' '); return says === '' ? [] : [{ ...x, says }]; });
}

/** The amount as a habit counts it, and what it means to so many people: from autumn on whether it lasts until the snow goes, and what is missing for that (`lasts`), or that there is none right after that (`gone`). Where there is little room (`brief`) the amount stands by itself: the place says of what. */
function enough(amount: number, what: 'grain' | 'wood', days: number, lasts: ReturnType<typeof lasting>, gone: boolean, brief = false): string {
  const unit = what === 'grain' ? 'sacks' : 'armfuls';
  const winter = !lasts ? '' : lasts.short > 0 ? `${lasts.short} short${brief ? '' : ' of the winter'}` : gone ? 'gone with the snow' : `${lasts.just ? 'just ' : ''}lasts the winter`;
  if (days < 1) return `no ${brief ? what : unit}${lasts?.short ? `, ${winter}` : ''}`;
  return `${Math.floor(amount / 10)}${brief ? '' : ` ${unit}`}, ${winter || (days < 2 ? 'for a day' : days < 12 ? `for ${Math.floor(days)} days` : 'plenty')}`;
}

/** Whether what a place is for is forgotten. There is always something to read on the Hill. */
const lostAt = (s: Hamlet, at: Place) => !(at === 'hill' && s.lost.length > 0) &&
  FINDINGS.some((f) => f.opens === at && at !== 'edge' && !s.people.some((p) => p.knows & f.bit));

/** What is out there past the Edge, or what has kept everybody from it, for as long as nobody has been as far as the post. */
const BEYOND = ['another light, some nights', 'too dark to go on', 'too far to stay awake', 'nobody knows how far', 'somebody is humming', ''];
const TRIED = [
  'This is as far as your light goes. There is another one out there.',
  'Whoever went to look for the other light could not see their own feet.',
  'Whoever went to look for the other light had a candle, and fell asleep on the way.',
  'Whoever went to look for the other light stayed awake, and could not say how far they had come.',
  'Whoever went to look for the other light heard somebody humming, and did not know the tune.',
];
/** What came of looking for the other light, up to now. */
function tried(s: Hamlet): string {
  const out = s.people.filter((p) => p.at === 'edge').map((p) => p.name);
  const tells = /^(way-|road$)/.test(s.waits) && s.people.find((p) => p.id === s.holder);
  const been = Object.keys(s.told).some((kind) => kind === 'met' || kind.startsWith('way-'));
  return `${TRIED[s.way]!}${out.length > 0 ? ` ${some(out)} ${out.length === 1 ? 'has' : 'have'} gone to look.` : tells ? ` ${tells.name} has been out there, and has something to show you.` : s.way === 0 && !been ? ' Nobody has gone to look.' : ''}`;
}
/** Who can deal with it: one of them, several, nobody, and nobody yet, where somebody is there who would come up with it. Their own card says what they are like, and this must not say that nobody is. */
const HAS = [
  ['has a candle', 'have a candle', 'Nobody has a candle to take along', (who: string) => `Nobody has a candle yet. ${who} throws nothing away, and would come up with one at the Wood.`],
  ['can stay awake', 'can stay awake', 'Nobody can stay awake', (who: string) => `${who} does not sleep for fear of the dark, and still has to learn to do it on purpose. That comes at the Wood, or in the Field.`],
  ['counts the days', 'count the days', 'Nobody counts the days', (who: string) => `${who} counts everything, and has not got to the days yet. That comes in the Field.`],
  ['knows a song for bad nights', 'know a song for bad nights', 'Nobody knows a song for bad nights', (who: string) => `${who} sings, and knows nothing for bad nights yet. That comes at the Watch.`],
] as const;

const listed = (all: readonly string[]) => (all.length < 2 ? all.join('') : `${all.slice(0, -1).join(', ')} and ${all.at(-1)}`);
const whoKnows = (s: Hamlet, craft: Craft) => s.people.filter((p) => crafts(p.knows).includes(craft));

/** Whoever cannot sit still does not fall asleep on the way either, and that is nothing that anybody could do at the Watch, or learn from them. */
const sleepless = (s: Hamlet) => s.people.filter((p) => grown(s, p) && p.trait === 'restless' && !crafts(p.knows).includes('watching')).map((p) => p.name);
const awake = (s: Hamlet): string => { const all = sleepless(s); return all.length === 0 ? '' : `${some(all)} cannot sit still, and ${all.length === 1 ? 'is' : 'are'} awake for that reason. It is not the same, and cannot be learnt.`; };

/** Who would get past what stopped the last who went. */
function goes(s: Hamlet): string {
  const last = stop(s);
  if (!last) return '';
  const all = s.people.filter((p) => grown(s, p) && p.trait !== 'goat' && passes(s, last, p)).map((p) => p.name);
  const [one, more, none, yet] = HAS[s.way - 1]!;
  const soon = wouldPass(s, last);
  // Two of these are not of one kind: some have learnt it, and some are only like that.
  const like = last.craft === 'watching' ? sleepless(s).filter((x) => all.includes(x)) : [];
  if (like.length > 0) return [all.length > like.length && `${some(all.filter((x) => !like.includes(x)))} ${all.length - like.length === 1 ? one : more}.`, `${some(like)} cannot sit still, and would not fall asleep on the way.`].filter(Boolean).join(' ');
  return all.length === 0 ? (soon ? yet(soon.name) : `${none}.`) : `${some(all)} ${all.length === 1 ? one : more}.`;
}

/** Whether the days are long: it has folded, and nobody is looking yet. */
const long = (life: Life) => life.pastimes.hamlet!.folded && life.at !== 'hamlet';

/** `brief` where two places share a row. */
function caption(s: Hamlet, at: Place, sky: readonly [number, number], brief = false): string {
  const there = s.people.filter((p) => p.at === at && !elsewhere(s, p));
  // Whoever would be missed by the eye is at the doors, and works here all the same.
  const word = there.length > 0 && there.every((p) => seenAt(s, p) !== at) ? `${listed(there.map((p) => p.name))} ${there.length > 1 ? 'are' : 'is'} at the doors` : '';
  return [outline(s, at, sky, brief), word].filter(Boolean).join('; ');
}
function outline(s: Hamlet, at: Place, [light, bleak]: readonly [number, number], brief: boolean): string {
  const n = Math.max(1, s.people.length);
  if (at === 'field') return `${enough(s.grain, 'grain', s.grain / (n * 10), lasting(s, 'grain', bleak, light), bareAfter(s, light), brief)}; ${lies(s) ? 'lies, ' : ''}${soilSay(s.soil)} soil`;
  if (at === 'wood') return enough(s.fuel, 'wood', s.fuel / (n * 7), lasting(s, 'fuel', bleak), false, brief);
  if (at === 'edge') return s.thing ? 'something on the post' : s.people.some((p) => p.at === at) ? (spared(s) ? 'gone to look' : 'nobody else can be spared') : BEYOND[s.way]!;
  if (at === 'hill' && s.lost.length > 0) return `${brief ? 'keeps' : 'remembers'} ${s.lost.length === 1 ? 'one thing' : `${s.lost.length} things`}`;
  if (lostAt(s, at)) return brief ? 'forgotten' : 'nobody knows how';
  return s.holy !== at ? '' : 'holy, some days';
}

/** What is on the stones: the last few who were put there, and how many there were before them. */
function names(s: Hamlet): string {
  if (s.dead.length === 0) return 'The dead, with their names on.';
  const older = s.deaths - s.dead.length;
  return `The dead, with their names on: ${s.dead.map((d) => d.name).join(', ')}${older > 0 ? `, and ${older} before them` : ''}.`;
}

/** What a place is good for, for whoever asks it with nobody in hand, and what the bucket does there. */
export const purpose = (life: Life, at: Place | ''): string => [use(life, at), at !== '' && state(life).bucket.at === at && STANDS[at], at !== '' && state(life).bench.at === at && BENCH].filter(Boolean).join(' ');
function use(life: Life, at: Place | ''): string {
  const s = state(life);
  if (at !== '' && lostAt(s, at)) return [at === 'hill' && names(s), `Nobody knows ${CRAFT_SAY[FINDINGS.find((f) => f.opens === at)!.craft]} any more.`, at === 'watch' && awake(s), s.open.includes('hill') && at !== 'hill' && 'It is on a stone on the Hill.', whyLost(s, FINDINGS.find((f) => f.opens === at)!.craft, life.habits)].filter(Boolean).join(' ');
  switch (at) {
    case '': return 'Children, and whoever has not been told what to do.';
    case 'field': return 'Grain, except in winter. Dug on every day it wears out. With grain to spare, couples have children.';
    case 'wood': return 'Wood for the winter. Without it they burn the chairs, and then get old quickly.';
    case 'chandlery': return 'Tallow for your candle. It is possible to send too much.';
    case 'watch': return 'While somebody stands here, nobody walks off when the sky goes out.';
    case 'hill': return `${names(s)} ${'rule:hamlet.recalled' in life.firsts && s.lost.length === 0 ? 'Whoever reads the stones for eight days works out something that was forgotten.' : ''}`.trim();
    case 'school': return 'What one person here knows, the others learn, twice as fast as anywhere else. Children may come early.';
    case 'shrine': return 'They decide here what is holy. Now and then two people make up.';
    case 'edge': return s.way < POST ? tried(s) : s.customs.includes('post') ? 'Whoever you put here goes out to ask, and is back in a few days with somebody.' : `A post. This is where the light stops.${life.pastimes.hamlet!.folded ? '' : ' The other one is still out there.'}${s.people.length < HANDFUL ? ` ${comesBack(s)}` : ''}`;
  }
}

/** What is on each stone, short enough to stand on it. */
const STONE: Record<Craft, string> = { candles: 'candles', watching: 'staying awake', calendar: 'when winter comes', feasts: 'feasts', graves: 'who lies where', lullaby: 'the song', letters: 'letters', faith: 'what you want', road: 'the road' };
/** Who would read a stone, or reads one, which, and how long that takes. `next` is what has been chosen for whoever is put there next. */
function reading(s: Hamlet, me: Person | undefined, next: Craft | undefined): string {
  const who = (me ? [me] : s.people).filter((p) => reads(s, p));
  const [long, left] = [`It takes ${NUMBER[READING]} days`, (p: Person) => (READING - p.lesson <= 1 ? 'one' : NUMBER[READING - p.lesson])];
  const others = next || me?.meant ? '' : ', for whoever has nothing else to learn from those who stand there';
  if (me) return me.at === 'hill' ? `${me.name} reads what is on this stone.${who.length > 0 ? ` There are ${left(me)} days to go. Another one is begun from the beginning.`.replace('are one days', 'is one day') : ` ${long}${others}.`}` : `On the Hill ${me.name} would read this one. ${long}${others}.`;
  return `${who.length > 0 ? `${who.slice(0, 2).map((p) => `${p.name} reads ${CRAFT_SAY[p.stone as Craft]}, and has ${left(p)} to go`).join('. ')}. ` : ''}Whoever is put here next reads this one. ${long}${others}.`;
}
/** Whether somebody is reading a stone: nobody does while there is anybody beside them to explain something. */
const reads = (s: Hamlet, p: Person) => p.at === 'hill' && p.trait !== 'goat' && s.lost.length > 0 && !!p.stone && p.lesson > 0 && p.hurt <= s.day && p.ill <= s.day && !learning(s, p);

/** Who knows what a place is for, who would get further than the last ones did, or how the soil does. */
export function knowers(s: Hamlet, at: Place | '', light: number): string {
  if (at === 'field') return `${winterEats(s, light)} ${sayField(s, light)}`.trim();
  if (at === 'edge') return goes(s);
  const craft = FINDINGS.find((f) => f.opens === at)?.craft;
  const all = craft ? whoKnows(s, craft).map((p) => p.name) : [];
  return craft && all.length > 0 ? `${some(all)} ${all.length === 1 ? 'knows' : 'know'} ${CRAFT_SAY[craft]}.` : '';
}

/** What there is to decide, for whoever looks up after the narrator has moved on, and what becomes of it if nobody says anything. */
function pending(s: Hamlet, brief = false): string {
  const [what, days] = [asking(s, brief), s.until - s.day];
  if (brief) return what && `${what} They wait ${days > 1 ? `${days} days` : 'until tomorrow'}.`;
  if (s.choice === LAPSES) return `${what} Say nothing ${days > 1 ? `for ${days} days` : 'until tomorrow'}, and they ask again the next time.`;
  if (s.choice === 'seed') return `${what} If you say nothing ${days > 1 ? `for ${days} days` : 'until tomorrow'}, it stays there.`;
  return what && `${what} If you say nothing, they settle it themselves ${days > 1 ? `in ${days} days` : 'tomorrow'}.`;
}
function asking(s: Hamlet, brief = false): string {
  const name = (id: number) => s.people.find((p) => p.id === id)?.name;
  switch (s.choice) {
    case 'bees': return `There are bees at ${PLACE_SAY[s.spot]}${season(s.day) === 3 ? ', in the snow' : ''}.`;
    case 'flood': return 'There is a river at the end of the Field, waiting to be told.';
    case 'stone': return `There is a stone with writing on it at ${PLACE_SAY[s.spot]}.`;
    case 'theatre': return 'They are playing you, in shadows, and it is nearly the end.';
    case 'twins': return `Nobody can tell ${name(s.pair[0]!) ?? 'one'} from ${name(s.pair[1]!) ?? 'the other'}.`;
    case 'choir': return 'They sing at night, all of them, on one note.';
    case 'beloved': return `Everybody is in love with ${name(s.about) ?? 'somebody who is no longer here'}.`;
    case 'statue': return 'There is a very large straw hand, upwind.';
    case 'seed': return `Under the floor of the barn lies the seed for the spring${name(s.about) ? `, says ${name(s.about)}` : ''}.`;
    case 'why': return `${name(s.about) ?? 'They'} ${name(s.about) ? 'has' : 'have'} asked you why there is never enough.${s.hunger.why === '' || brief ? '' : ` You had said that ${saidWhy(s.hunger.why)}.`}`;
  }
  return '';
}

/** It begins with there being none. */
const NONE = /^There is no grain\./;
const days = (n: number): string => (n > 1 ? `${n} days` : 'day');
const dayz = (n: number): string => (n > 1 ? `${NUMBER[n]} days` : 'one day more');
/** Who would like to have your word, and what becomes of it if nobody says anything. What it takes stands with the answer. */
function wanted(s: Hamlet): string {
  const [p, days] = [s.people.find((x) => x.id === s.word.who), s.word.till - s.day];
  return p && !s.word.given ? `${p.name} would like your word that somebody will be told about them, when it is over. If you say nothing, they stop asking ${days > 1 ? `in ${days} days` : 'tomorrow'}.` : '';
}
/** Who waits for something that they would wait for as long as it takes. */
function calling(s: Hamlet, answers: readonly Answer[]): string {
  const has = (key: string) => answers.some((x) => x.key === key);
  if (has('see')) return s.holder === 0 ? 'Something waits to be seen.' : `${s.people.find((p) => p.id === s.holder)?.name ?? 'Somebody'} has something to show you.`;
  return has('let') ? `${s.soul} has asked you for the Edge.` : has('nod') ? `${s.soul} is back, and would not mind being seen.` : '';
}
/** Who goes without if nobody says anything. What that would cost stands with the answers. */
const hungers = (s: Hamlet, p: Person | undefined, brief = false): string => (!p ? '' : brief ? (s.without.till === 0 || patient(s) > 0 ? `Who is to go without? They wait ${dayz(patient(s) || PATIENT)}, and then it is ${p.name}, who is the oldest.` : `${p.name} goes without, as the oldest. It can still be somebody else.`) : s.without.till === 0 || patient(s) > 0 ? `Somebody has to go without, and they wait ${dayz(patient(s) || PATIENT)} for you to say who. After that it is ${p.name}, who is the oldest, and a day of it is as long as five.`
  : `${s.without.ate ? 'The goat has eaten what you said' : 'Nobody has been named'}, so it is ${p.name} who goes without, as the oldest, and a day of it is as long as five. It can still be somebody else.`);
/** Who does, for whoever sees that there is no grain. */
const fasting = (s: Hamlet, light: number, bleak: number): string => (!goesShort(outlook(s, 'grain', light, bleak)) ? '' : s.without.who === 'all' ? ' They all go without, a little.' : s.without.hand || faster(s) ? ` ${(faster(s) ?? eldest(s))!.name} goes without.` : '');
/** What is to be done about a word while whoever has it is alive. */
const hasYours = (s: Hamlet, p: Person): string => `has your word, for the ${YEAR} days after their death${WAITS} It takes about ${span(p)} ennui${dearer(s)}. ${BROKEN}`;
/** What stands before it wherever something would be spent on somebody, or for them. */
const hurry = (s: Hamlet, p: Person | undefined): string => { const soon = p && nears(s, p); return soon ? ` ${p.name} ${soon}.` : ''; };
/** What is still to be done about a word that was given. */
function owed(s: Hamlet): string {
  if (!s.word.given) return '';
  const [d, left] = [s.dead.find((x) => x.id === s.word.who), s.word.till - s.day];
  if (d) return `You gave ${late(s, d)} your word, and nobody has been told yet. There ${left > 1 ? `are ${left} days` : 'is one day'} left for that${WAITS} ${BROKEN}`;
  const p = s.people.find((x) => x.id === s.word.who);
  return p ? `${p.name} ${hasYours(s, p)}` : '';
}
/** Who has asked about whom, if anybody has. */
function question(s: Hamlet): string {
  const [p, d] = [s.people.find((x) => x.id === s.asks.who), s.dead.find((x) => x.id === s.asks.of)];
  // Somebody asks nearly always, and that is to be seen on them as well.
  return owed(s) || owing(s) || (p && d ? `${p.name} has asked what ${late(s, d)} was like.${hurry(s, p)}` : '');
}
/** What the season makes of the price of telling of whoever is in hand (`of`), by name: whoever has just paid for somebody reads of nobody else being cheaper as though it were about that. Of whoever has the word that was given it is said with the price that it takes all of it, also in winter. */
export function sayEvenings(s: Hamlet, of?: Dead): string {
  const left = 24 - (s.day % 24);
  const promised = !!of && s.word.given && of.id === s.word.who;
  const half = `telling ${of ? `of ${of.name} ` : ''}takes half${of ? '' : ' as much'}.`;
  if (season(s.day) !== 3) return `The evenings are short.${promised ? '' : ` In winter ${half}`}`;
  return `The evenings are long${left === 1 ? ' today for the last time' : ` for ${left} more days`}${promised ? '.' : `: ${half}`}`;
}
/** What there is to tell of somebody, and who will hear it as well. */
export function was(s: Hamlet, d: Dead, p?: Person): string {
  const { widow, foe } = p ? listening(s, p, d) : {};
  const { alike, craft } = wanting(s, d, p);
  const now = alike.length > 0 ? `${some(alike.map((x) => x.name))} ${alike.length === 1 ? 'is' : 'are'} like that already, and two of a kind seldom get on.`
    : p?.trait === d.trait ? `Nobody but ${p!.name} is like that now.` : craft ? `Nobody is like that now, and it took somebody like that to come up with ${CRAFT_SAY[craft]}, which is forgotten.` : 'Nobody is like that now.';
  const passed = d.knows ? ` Whoever has heard it knows ${crafts(d.knows).length > MANY ? `all ${NUMBER[crafts(d.knows).length]} things that ${d.name} knew` : listed(crafts(d.knows).map((c) => CRAFT_SAY[c]))}.` : '';
  const word = s.word.given && d.id === s.word.who ? ` ${d.name} has your word: that is all of it, ${d.days ?? 0} ennui${dearer(s)}, also in winter, in the next ${days(s.word.till - s.day)}${WAITS}${passed} ${BROKEN}` : '';
  return `${d.name} ${WAS[d.trait!]}, for ${d.days} days${d.at === '' ? '' : `, and lay down at ${PLACE_SAY[d.at]}`}.${d.after ? ` That was since somebody was told about ${d.after}, and it was ${d.name}.` : ''}${(d.waited ?? 0) >= WAITED ? ` ${d.waited} more went by in waiting for you, and there is nothing to tell about those.` : ''}${widow ? ` ${widow.name} went home with ${d.name}, and will be listening.` : ''}${foe ? ` ${foe.name} could not stand ${d.name}, and will be listening${widow ? ' as well' : ''}.` : ''}${word || ` ${now}`}`;
}
/** So many mouths there is room for. */
const atMost = (): string => spelt(MOST);
/** Why somebody who has died is not among those there is something to tell of, for whoever looks for them there. */
function untellable(s: Hamlet, brief = false): string {
  const worn = s.deaths - s.dead.length;
  return `${s.memory.due > 0 ? ` It does not seem to be over with ${s.soul}, and nobody speaks of that yet.` : ''}${worn > 0 && !brief ? ` ${worn === 1 ? 'One other name has' : `${capital(spelt(worn))} other names have`} worn off the stones. The oldest goes first, and nobody for a year whom somebody has asked about.` : ''}`;
}
/** What nobody would know any more, once nobody is told about them. */
function lostWith(s: Hamlet, d: Dead): string {
  const all = crafts(d.knows ?? 0).filter((c) => whoKnows(s, c).length === 0).map((c) => CRAFT_SAY[c]);
  return all.length === 0 ? '' : ` Nobody but ${d.name} knew ${all.length > MANY ? `${NUMBER[all.length]} things` : listed(all)}, and that would be gone as well.`;
}
/** Whoever is told, and what is lost and gained by it. */
export const is = (s: Hamlet, p: Person, d?: Dead, brief = false): string => `${p.name} ${TRAIT_SAY[p.trait]}${s.people.some((x) => x !== p && x.trait === p.trait) ? '' : ', and nobody else is like that'}.`
  + (d && d.trait !== p.trait ? ` Would then take after ${d.name}${s.open.includes(WISH[d.trait!]) && WISH[d.trait!] !== p.wish ? `, and rather be at ${PLACE_SAY[WISH[d.trait!]]}` : ''}${d.id === s.word.who && s.word.given ? '' : `, and know no more than before${brief ? '' : ': only with your word does what somebody knew go along'}`}.` : '')
  + (d && news(p, d) && twinOf(s, p) && !heardAll(twinOf(s, p)!, d) ? ` That goes for ${p.name} alone: ${twinOf(s, p)!.name} will not have heard it.` : '');

/** What somebody would come up with if they stood in the right place. */
const ITCH: Record<Craft, string> = {
  candles: 'Saves string, and keeps thinking of all that fat going to waste at the Wood.',
  watching: 'Lies awake, and does not know how that is done. At the Wood or in the Field they would find out.',
  calendar: 'Has run out of spoons to count. The Field is full of things.',
  graves: 'Thinks about the dead behind the houses, whenever the way to the Field or the Wood leads past them.',
  feasts: 'Has opinions about dinner, and wants to tell them to the Field.',
  lullaby: 'Sings at noon, when nobody needs it. It is very quiet at the Watch at night.',
  letters: 'Wants to know why, and suspects that they know at the Chandlery, or on the Watch.',
  faith: 'Knows something about you, and would tell anyone on the Hill, or on the Watch.',
  road: 'Keeps looking at how far the Wood goes on.',
};

/** Whoever has seen through the card that moves them says so in one of these ways. */
const KNOWS = ['Knows what you are going to say next, and is not hurrying.', 'Hums while you are deciding. It is the song about you.', 'Was on the way there before you had thought of it, and has turned back.', 'Moves their lips along when they are told where to go.'];
/** What a child can be told to do. */
const childhood = (s: Hamlet, p: Person) => (tooSmall(s, p) ? 'a child, and does not leave the doors yet' : 'a child, and old enough for the School');
const YEARS = ['a child', 'young', 'grown', 'getting on', 'old'] as const;
/** Nobody of whom it is said that they have not long left is only grown. */
const years = (s: Hamlet, p: Person) => YEARS[!grown(s, p) ? 0 : Math.max(age(s, p) < 10 ? 1 : age(s, p) < 19 ? 2 : age(s, p) < 25 ? 3 : 4, lasts(s, p) ? 3 : 0)]!;

/** Whether any habit tells people where to stand. Until then nobody has to be told that it leaves somebody alone. */
const tells = (life: Life) => life.habits.some((x) => x.on && x.dos.some((d) => d.p === 'hamlet' && d.key === 'put'));
/** Whether any of them is about whoever has a button off the coat, and so may move those whom no other does. */
const picks = (life: Life) => life.habits.some((x) => x.on && (x.dos.some((d) => d.p === 'hamlet' && d.args.who === '@button') || x.ifs.some((c) => c.p === 'hamlet' && c.key === 'button')));
/** How often a button has been given away, and for how many times the key says in full what it is for. */
const [givenAway, FIRST_FEW] = [(s: Hamlet): number => s.told['button-given']?.[0] ?? 0, 3];
/** Milliseconds that somebody has for what is offered them before they have let it be. */
const READ_IN = 8000;
/** For how long yet no habit moves somebody whom a hand has put there. */
const staying = (s: Hamlet, p: Person) => (p.held - s.day > 5 ? 'for days yet' : p.held - s.day > 2 ? 'for some days yet' : p.held - s.day > 1 ? 'until the day after tomorrow' : 'until tomorrow');

/** Who somebody is, and whatever else there is to say of them: first what can be seen on them, with the sign that it is seen by. */
export function portrait(s: Hamlet, p: Person, told: boolean, sign: Said | undefined, about = false): [string, Said[]] {
  const stay = told && hasButton(p) ? sayStay(s, p, about) : '';
  const stays = stay ? [{ says: stay, ...(standsThere(p) && { mark: GROUND }) }] : told && isHeld(s, p) ? [{ mark: GROUND, says: amiss(s, p) ? `${p.kept ? 'You put them here yourself' : 'They are to be kept here'}. Over ${p.ill > s.day ? 'the cough' : `${s.people.find((q) => q.id === p.hate)?.name}, who is there as well`}, a habit that is about them may move them all the same.` : `${p.kept ? 'You put them here yourself, and' : 'They are to be kept here, and'} ${staying(s, p)} no habit moves them.` }] : [];
  if (p.trait === 'goat') return ['is a goat.', [{ says: 'It has views.' }, ...(hasButton(p) ? [{ mark: BUTTON, says: sayButton(s, p) }] : []), ...stays]];
  const name = (id: number) => s.people.find((q) => q.id === id)?.name;
  const [love, hate] = [name(p.love), name(p.hate)];
  const more: string[] = [];
  if (hasButton(p)) more.push(sayButton(s, p));
  if (p.trait === 'stubborn') more.push(rooted(p) ? 'Was moved once, and has decided that was plenty.' : 'Lets you move them once, and that is still to come.');
  if (p.hurt > s.day) more.push('Is lying down until it stops hurting.');
  if (wise(s) && isTold(p) && p.at !== '' && p.at !== 'edge') more.push(KNOWS[p.id % KNOWS.length]!);
  if (p.id === s.word.who && s.word.given) more.push(capital(hasYours(s, p)));
  const last = goesWith(s, p);
  /** The sign beside their head says it. */
  const signs = !!last && sign?.says === lasts(s, p);
  if (p.knows) more.push(knowing(s, p, signs ? last.craft : undefined));
  // How much time they have is what everything that is done for them hangs on, so it comes before what they are like at home.
  const soon = sign?.mark === '…' && /^(Has|Could|Should) /.test(sign.says) ? '' : nears(s, p);
  if (last && !signs) {
    // Where they know a great deal it has been said already that nobody else knows it.
    const all = crafts(p.knows).length > MANY && alone(s, p);
    if (all && !nears(s, p)) more.push('Has not long left.');
    more.push(all ? last.learnt(all.length > 1 ? CRAFT_SAY[last.craft] : 'it') : nears(s, p) ? `Nobody else knows ${CRAFT_SAY[last.craft]}. ${last.learnt('it')}` : lasts(s, p)!);
  }
  if (s.customs.includes('reckoning') && grown(s, p) && !nears(s, p)) more.push(`Has ${daysOf(s, p)} days left.`);
  const lesson = learning(s, p);
  if (lesson) more.push(`${lesson.done < 5 ? 'Has started to learn' : lesson.done < 9 ? 'Is halfway to knowing' : 'Nearly knows'} ${CRAFT_SAY[lesson.what]}, from ${lesson.from}: ${inDays(daysLeft(s, p, lesson.what))} yet.`);
  if (reads(s, p)) more.push(`${p.lesson < 4 ? 'Has begun to read, on a stone,' : p.lesson < 6 ? 'Is halfway down a stone, about' : 'Has nearly made out, on a stone,'} ${CRAFT_SAY[p.stone as Craft]}.`);
  if (love) more.push(`Goes home with ${love}.`);
  if (hate) more.push(`Cannot stand ${hate}.`);
  const side = matters(s) ? s.bucket.sides.find((x) => x.trait === p.trait) : undefined;
  if (side) more.push(side.name === p.name ? 'It is said that the matter of the bucket began with them.' : `Holds with ${side.name}, about the bucket.`);
  const party = sideOf(s, p);
  if (party) more.push(party === 'theirs' ? 'It is their bucket, and nobody hits them.' : 'Never asks you for another place.');
  const idea = itch(s, p);
  if (idea) more.push(idea.there ? 'Is on to something.' : ITCH[idea.craft]);
  if (p.at === 'edge') more.unshift(`${undoing(s) === p ? 'Has only just set out.' : 'Is out there, and nobody can be called back.'} ${backIn(s)}`);
  if (p.wish === 'edge') more.push('Is looking past the post at the Edge. Nobody goes there unless you let them.');
  else if (grown(s, p) && !rooted(p) && p.at !== p.wish && s.open.includes(p.wish)) more.push(`Would like ${PLACE_SAY[p.wish]}.`);
  const like = s.dead.find((d) => d.name === p.name && d.trait && d.id !== p.id);
  if (like && p.name !== s.soul) more.push(like.trait === p.trait ? `Is not the other ${p.name}. That one is dead, and ${WAS[like.trait!]} as well.` : `Is not the ${p.name} who ${WAS[like.trait!]}. That one is dead.`);
  // A day off somebody’s life is noticed by whoever counts along.
  if (s.grain < s.people.length * 10 && s.without.who !== 'all' && (faster(s) ?? eldest(s)) === p) more.push('Goes without whenever there is not enough, and a day of that is as long as five.');
  const waited = age(s, p) - lived(s, p);
  const due = waited > 0 && (waited >= WAITED || (s.dead[0]?.day !== undefined && s.day - s.dead[0].day < 2) || isSeen(s, p));
  if (waited >= WAITED) more.unshift(`Would have died ${waited} days ago, and has waited for you instead.`);
  else if (waited > 0 && s.dead[0]?.day !== undefined && s.day - s.dead[0].day < 2) more.unshift(`Should have died by now. ${s.dead[0].name} has gone first, and they do it one at a time.`);
  else if (waited > 0 && isSeen(s, p)) more.unshift('Should have died by now, and does not like to while you are looking.');
  // What the sign says may be the beginning of what is said in any case.
  const longer = sign && more.find((x) => x.startsWith(sign.says.replace(/\.$/, ',')));
  // The two of them are marked for as long as this one is in hand.
  const marks = new Map([[`Goes home with ${love}.`, LOVES], [`Cannot stand ${hate}.`, HATES], ...(hasButton(p) ? [[sayButton(s, p), BUTTON] as const] : [])]);
  return [`${TRAIT_SAY[p.trait]}. ${capital(grown(s, p) ? years(s, p) : childhood(s, p))}${soon && !due ? `, and ${soon}` : ''}.`,
    onceEach([...(sign ? [{ ...sign, says: longer ?? sign.says }] : []), ...stays, ...more.map((says): Said => ({ says, ...(marks.has(says) && { mark: marks.get(says)! }) }))])];
}

/** What can be seen on somebody at this moment. */
const signed = (life: Life, p: Person): Said | undefined => signOf(state(life), p, life.heard.find((x) => x.subject === `p${p.id}` && life.now - x.at < ASKING && x.key.startsWith('hamlet.') && x.key !== 'hamlet.died')?.key.slice(7));

function weather(s: Hamlet): string {
  const now = `${sayDay(s)}${SEASONS[season(s.day)]!}`;
  const till = 18 - (s.day % 24);
  if (till <= 0 || !s.people.some((p) => crafts(p.knows).includes('calendar'))) return `${now}.`;
  return `${now}. Snow in ${till === 1 ? 'a day' : `${till} days`}.`;
}

/** So many letters the morning has for all of that, and for how it stands there. */
const [ROOM, FEW_WORDS] = [180, 118];
/** What is said of it where nothing waits here any more. */
const OVER = 'Nobody here is waiting to show you anything, and they get by.';

export const hamletView: View = {
  describe(life) {
    const s = state(life);
    const at = (x: Place | '') => s.people.filter((p) => seenAt(s, p) === x && !elsewhere(s, p)).map((p) => p.name).join(', ');
    return [weather(s), pending(s) || wanted(s) || lately(s, long(life), some) || question(s), sayPlight(s), ending(s)?.say, ...s.open.filter((x) => at(x)).map((x) => `At ${PLACE_SAY[x]}: ${at(x)}.`), at('') && `Waiting: ${at('')}.`]
      .filter(Boolean).join(' ');
  },
  now(life) {
    const s = state(life);
    const [d, days, p] = [s.word.given && s.dead.find((x) => x.id === s.word.who), s.word.till - s.day, s.people.find((x) => x.id === s.word.who)];
    // Nothing has run out while nobody was there, and whoever had lain down over it would not have known.
    const waits = d ? `You gave ${s.people.some((x) => x.name === d.name) ? 'the late ' : ''}${d.name} your word, and it has waited for you: ${days > 1 ? `${days} days are left` : 'one day is left'}.` : asking(s) || (p && !s.word.given ? `${p.name} would like your word that somebody will be told about them.` : '') || owing(s);
    const short = lacks(s).map((x) => x.say);
    if (short.length > 0) return [waits, ...(waits ? short.slice(0, 1) : short)].filter(Boolean).join(' ');
    // There is room for one thing beside how many they are.
    const missing = !waits && !fewer(s) && lasting(s, 'grain')?.short;
    const [grain, fuel] = [s.grain, s.fuel].map((x) => Math.floor(x / 10)) as [number, number];
    const all = `${waits} ${waits ? 'They have' : folk(s) === 1 ? 'There is one of them, with' : `There are ${folk(s)} of them${fewer(s) ? `, and there were ${spelt(s.most.n)} not long ago` : ''}, with`} ${grain === 1 ? 'one sack' : `${grain || 'no'} sacks`}${missing ? `, ${missing} short of the winter,` : ''} and ${fuel === 1 ? 'one armful' : `${fuel || 'no'} armfuls`} of wood.`.trim();
    // Whoever waits comes before what there is in the barn, where there is no room for both.
    return waits && all.length > FEW_WORDS ? waits : all;
  },
  became(left, life, since) {
    const [s, heard] = [state(life), overnight(state(life), since)];
    const word = became(state(left), s, [...left.spent.filter((x) => x.at >= since), ...life.spent.filter((x) => x.at > left.now && x.by !== 0)]);
    // What was settled comes before a word, and what still waits after it.
    const other = matters(s) ? (word ?? heard) : (heard ?? word);
    // Whoever has waited comes before both.
    const waited = [waitedFor(state(left), s), goatGone(state(left), s)].filter(Boolean).join(' ') || undefined;
    // And whomever they had picked out before all of that.
    const picked = buttonsBecame(state(left), s, some);
    // Where there is no room for all of it, whoever has a word comes before the day that they have kept, and that before a bucket.
    const ways = [true, false].flatMap((full) => { const day = dayOvernight(state(left), s, full); return [[picked, waited, day, other], [picked, waited, day, word]]; }).concat([[picked, waited, word ?? other], [picked, word ?? other], [waited, word ?? other], [picked, waited], [picked ?? waited ?? word ?? other]]);
    const said = ways.map((x) => x.filter((y): y is string => !!y));
    return said.find((x) => x.join(' ').length <= ROOM) ?? said.at(-1);
  },
  kept: (life) => state(life).yours.map(({ at, kind, d, way, first }) => ({ at, p: 'hamlet', kind, d, ...(way !== undefined && { way }), ...(first && { first }) })),
  nothing: [
    'You have touched it, and nothing has come of it. Some of them have looked up.',
    'Nothing came of that. Somebody has nodded, to be polite.',
    'That was a press, and no more. They are waiting for the rest of it.',
  ],
  held: 'chosen already, and stays so until you choose another',
  decides(life) {
    const s = state(life);
    const counts = isCounting(s);
    const [two, p] = [pleaChoices(s), teller(s)];
    return [...(two.length > 0 ? [{
      want: 'pleas', deed: 'plea', first: true as const, fresh: isNew(life, 'pleas') ? 'the doors' : undefined, say: two.length > 1 ? 'Two are at the doors' : 'Somebody is at the doors', note: standing(s).map((x) => { const p = s.people.find((y) => y.id === x.who)!; return `${p.name}, for ${priceOf(x)} ennui`; }).join(', or '),
      lead: `${two.length > 1 ? 'Both of them want something, and they have agreed that only one of them is to have it' : 'The other one has gone home already'}. They stand there for ${minutes(goIn(s))} more. After a night it would be two others.`,
      choices: two,
    }] : []), ...(p ? [{
      // The first of them bores nobody, unless it is new and in the way.
      want: 'ears', deed: 'heed', once: true as const, fresh: isNew(life, 'ears') ? 'a long story' : undefined, say: `Listen to ${p.name}`, note: `about ${storyOf(p)}${felt(life, 'hamlet.heed') > 0 || !isKnown(p, (x) => x in life.firsts || x in life.known) ? ', and there is ennui in it' : ''}`,
      lead: '', choices: [{ args: { who: `p${p.id}` }, say: '', note: '' }],
    }] : []), ...(unsat(s) ? [{
      want: 'bench', deed: 'bench', fresh: isNew(life, 'bench') ? 'the bench' : undefined, say: 'Sit on the bench', note: `it stands wherever you say, for an afternoon and ${AFTERNOON} ennui`,
      lead: 'Two who cannot stand each other do not fall out where it stands: they sit down at either end of it. And whoever gets old goes there by themselves, for their last days, and explains things to whoever is about. It stays where you put it.',
      choices: benchChoices(s),
    }] : []), ...(nameless(s) && candidates(s).length > 0 ? [{
      want: 'day', deed: 'name', fresh: isNew(life, 'day') ? 'the day' : undefined, say: 'A day on which nothing is', note: s.calendar.put > life.ennui ? `you have ${life.ennui} of ${s.calendar.put} ennui for it` : counts ? 'they are counting once more, and then it is to have a name' : 'they would like to call it after somebody',
      lead: `All of them would hear all of it, for three ennui for each day that somebody had, ${LEAST} at least and ${DEAREST} at most. It is said once. From then on they do on that day of every year as that one did, and in the lives after this one they do it as well, and do not know why. ${WHO_IS_ON_IT}${counts ? ` They are still counting the days, and that takes ${minutes(countedIn(s))} more.` : ''}`,
      choices: dayChoices(s),
      put: s.calendar.put > 0 ? { deed: 'unmark', args: { what: 'day' }, say: 'Rub the cross out' } : { deed: 'mark', args: { what: 'day' }, say: `Put ${Math.min(...candidates(s).map(naming))} by, the least that it takes` },
    }] : [])];
  },
  over: OVER,
  left(life) {
    const s = state(life);
    if (isDone(life, 'hamlet')) return OVER;
    if (s.memory.granted >= 3) return 'Somebody here has asked you for something, and has not had an answer.';
    if (s.way >= POST) return 'They have been as far as the post, and that was not the end of it.';
    return s.open.includes('edge') ? 'There is another light out there, and nobody from here has been as far as that.' : 'They get by, and not everything that can happen to them has happened.';
  },

  mount(stage, host) {
    const canvas = h('canvas', { 'aria-hidden': 'true' });
    /** As high as the picture is, for a window that is lower. */
    const ground = h('i', { class: 'ground', 'aria-hidden': 'true' });
    const places = h('div', { class: 'places' }, ground);
    const who = h('div', { class: 'who' });
    // The places keep their room, whatever there is to say. What is too much for the rest of the page is written a little smaller, and what does not fit even so goes on below.
    /** Whoever is in hand is given a button off the coat with this, or is asked for it. It stands across from the cross, in room that is there anyway. */
    const sews = h('button', { class: 'sews', onclick: () => {
      const s = state(host.life());
      const p = s.people.find((x) => x.id === chosen);
      if (!p) return;
      if (!hasButton(p) && onCoat(s) === 0) return host.hinder('There is no button left on the coat. Whoever has one would have to give it back first.');
      host.deed(hasButton(p) ? 'unbutton' : 'button', { who: `p${p.id}` });
      update(host.life());
    } }, h('i', { 'aria-hidden': 'true' }), h('span', {}));
    /** Whatever has been opened can be put away again where it is read. */
    const shut = h('button', { class: 'shut', 'aria-label': 'Put this away', onclick: () => {
      [asked, bowls, sent, refused] = [undefined, false, '', ''];
      pick(0);
    } }, '×');
    const about = beyond(who, () => who.children, () => rowsOf(who).map((x) => ({ getBoundingClientRect: () => { const { left, top, width, height } = x.getBoundingClientRect(); return new DOMRect(left, top, width, height + BELOW); } })));
    const picture = beyond(places, () => places.querySelectorAll('.band:not([hidden])'), undefined, ['place', 'places']);
    picture.el.classList.add('picture');
    about.el.classList.add('about-them');
    const fitWho = () => {
      who.classList.remove('tight', 'close', 'only');
      about.el.style.height = '';
      stage.classList.remove('whole');
      // What says that there is more takes its room from the text, and is asked anew.
      for (const more of about.el.querySelectorAll<HTMLElement>('.over, .under')) more.hidden = true;
      const long = () => who.scrollHeight > who.clientHeight + 1;
      const least = [...who.querySelectorAll<HTMLElement>('.minor:not(.least)'), ...who.querySelectorAll<HTMLElement>('.least')];
      for (const x of least) x.hidden = false;
      // On a phone what matters least gives way before anything is written smaller.
      if (who.classList.contains('short')) while (least.length > 0 && long()) least.pop()!.hidden = true;
      who.classList.toggle('tight', long());
      // Where there is no room for all of it, all else is said once they have been answered.
      if (long() && who.querySelector('.asks')) {
        who.classList.add('only');
        who.classList.remove('tight');
        who.classList.toggle('tight', long());
      }
      // What somebody has asked for is read whole. What else there is to do waits for that, and its room is that of the text, so that nothing above it moves.
      const seen = picture.el.clientHeight;
      const hides = tallest > seen && onTop !== reads();
      if ((long() || hides) && wantsAll()) {
        stage.classList.add('whole');
        const room = picture.el.clientHeight + about.el.clientHeight;
        // With so much more room it need not be written as small.
        who.classList.remove('tight');
        // The lowest places come before the end of what is said, wherever they were out of sight.
        const least = hides ? Math.max(LESS, Math.min(room - seen, room - tallest)) : room - seen;
        about.el.style.height = `${least}px`;
        who.classList.toggle('tight', long());
        // Every place can be seen and pressed beside it, unless somebody has said that they would rather read on.
        about.el.style.height = `${Math.max(least, Math.min(who.scrollHeight + 2, room - (onTop === reads() ? LEFT : Math.max(LEFT, tallest))))}px`;
        // The lowest places may be under it now.
        show();
      }
      // A few pixels are found between the lines, where they would cut through the last one.
      const over = who.scrollHeight - who.clientHeight;
      who.classList.toggle('close', over > 1 && over <= 8);
      // What is still too much is left out where it can be, the last of it first, before anybody has to go on below.
      while (least.length > 0 && long()) {
        least.pop()!.hidden = true;
        about.look();
      }
      about.look();
    };
    /** What goes on below is read on over the picture, once somebody has pressed that it does, and given back to the picture in the same way. */
    const readsOn = (on: boolean) => (e: Event) => {
      if ((onTop === reads()) === on || !wantsAll() || !(e.target as Element).closest('.under')) return;
      e.stopPropagation();
      onTop = on ? reads() : '';
      fitWho();
    };
    about.el.addEventListener('click', readsOn(true), true);
    picture.el.addEventListener('click', readsOn(false), true);
    /** The evening: everybody there is, and everybody there is something to tell of. */
    const sitUp = h('button', { class: 'situp', 'data-want': 'word dead', onclick: () => evening(true) });
    const [dead, living, flame] = [h('div', { class: 'gone', role: 'group', 'aria-label': 'About whom' }), h('div', { class: 'round', role: 'group', 'aria-label': 'Whom you tell' }), h('i', { class: 'flame', 'aria-hidden': 'true' })];
    /** That whoever is about to be told something will not have it for long. */
    const hurries = h('p', { class: 'hurries', hidden: true });
    const [hour, spoken, before, tell, bed] = [h('p', { class: 'hour' }), h('p', {}), h('p', {}), h('button', { class: 'telling', onclick: () => told() }), h('button', { class: 'bed', onclick: () => (taking ? takes(false) : evening(false)) })];
    /** What was promised can be taken back where it is said whom that is about, and not before it has been said what that means. */
    const back = h('button', { class: 'bed', onclick: () => takes(true) }, 'Take your word back');
    const choice = h('div', { class: 'choice' }, tell, bed, back);
    /** All of it can be read, however much there is above it: what goes on below says so. */
    const said = h('div', { class: 'spoken', role: 'status' }, hurries, spoken, before);
    const says = beyond(said, () => rowsOf(said));
    const night = h('div', { class: 'evening', hidden: true, 'data-still': true }, hour, dead, flame, living, says.el, choice);
    /** The night on which they tell about the bucket. */
    const hears = h('button', { class: 'situp', 'data-want': 'bucket', onclick: () => hear(true, false) });
    const matter = hearing(host, (p) => {
      const [pic, path] = svg('0 0 44 60');
      put(path, 'd', FIGURE[p.trait]);
      return h('span', { class: `one${grown(state(host.life()), p) ? '' : ' small'}`, title: p.name }, pic as unknown as Node);
    }, () => hear(false));
    /** The day on which somebody is one of them. */
    const coat = h('button', { class: 'situp', 'data-want': 'coat', onclick: () => hear(true, true) });
    const outing = among(host, FIGURE, (d, looks) => {
      const [pic, path] = svg('0 0 44 60');
      put(path, 'd', d);
      put(pic, 'class', looks);
      return pic as unknown as Node;
    }, (id) => host.life().habits.find((x) => x.id === id)?.name, () => hear(false));
    /** What there is to say to whatever they are asking. */
    const replies = h('div', { class: 'answers', 'data-asks': true, role: 'group', 'aria-label': 'What you can say to that' });
    /** What anybody could guess about each of them is behind a press where there is little room, and what each takes or loses stands under it in any case. */
    const comes = h('button', { class: 'who-did comes', onclick: () => { guessed = !guessed; update(host.life()); comes.focus({ preventScroll: true }); } });
    let guessed = false;
    /** On a phone somebody may look through what else there is to do before they answer: then it still says what is asked, and one press brings the answers back. */
    const answers = h('button', { class: 'who-did', 'data-answers': true });
    const page = stage.closest('#game')!;
    let aside = false;
    const narrow = matchMedia('(max-width: 40rem)');
    /** Something out there wants something for something, and where that is said it can be answered. */
    const thing = h('button', { class: 'situp called', 'aria-label': 'What is on the post', onclick: () => { if (asked !== 'edge') ask('edge'); } }, 'The post');
    /** The one thing that there is to decide while nothing grows. */
    const cradle = h('button', { class: 'situp', onclick: () => {
      const s = state(host.life());
      const p = s.people.find((x) => x.id === chosen);
      if (p && rocker(s, p)) host.deed('cradle', { who: `p${p.id}` });
      // Whoever cannot have it is put down, and somebody else can be touched.
      const why = p && !rocker(s, p) ? whyNoCradle(s, p) : '';
      [naming, chosen, pail, asked, refused] = [why || !(p || naming) ? 'cradle' : false, 0, false, undefined, why];
      update(host.life());
    } });
    const count = h('button', { class: 'who-did count', onclick: () => { [bowls, chosen, asked, refused, naming] = [!bowls, 0, undefined, '', false]; update(host.life()); who.querySelector<HTMLElement>('.count')?.focus({ preventScroll: true }); } });
    /** What can be done for whoever is in hand and has not long left. It stays open until it has been answered, or somebody turns to something else. */
    const last_ = h('button', { class: 'situp called', 'data-want': 'days', onclick: () => {
      const on = naming !== 'days';
      [naming, asked, refused, bowls] = [on && 'days', undefined, '', false];
      update(host.life());
    } });
    // On a phone one of them stands there, and what is wanted now before what can be done on any day: see `Fold`.
    const nights = h('div', { class: 'nights', 'data-ways': true }, last_, cradle, thing, hears, coat, sitUp);
    /** What each of these is called for as long as nobody has ever done it. */
    const NEW: readonly (readonly [HTMLElement, Begins, string])[] = [
      [last_, 'days', 'the last days'], [cradle, 'cradle', 'the cradle'], [thing, 'post', 'the post'], [hears, 'bucket', 'the bucket'], [coat, 'coat', 'the coat'], [sitUp, 'evenings', 'the evenings'],
    ];
    stage.append(canvas, picture.el, about.el, replies, nights, night, matter.el, outing.el);
    const g = canvas.getContext('2d')!;
    let [w, hgt] = [0, 0];
    const fit = () => {
      // A canvas that is given its size again is empty until the next frame.
      if (w !== canvas.clientWidth || hgt !== canvas.clientHeight) {
        [w, hgt] = [canvas.clientWidth, canvas.clientHeight];
        [canvas.width, canvas.height] = [w, hgt];
      }
      // How much room there is goes by what is there when nobody reads.
      stage.classList.remove('whole');
      about.el.style.height = '';
      if (last) update(last);
      if (!about.el.hidden) fitWho();
    };
    const watcher = new ResizeObserver(fit);
    for (const x of [canvas, stage, replies, nights]) watcher.observe(x);

    // Whoever comes about somebody has them in hand, and whoever comes about a place has asked about that.
    const come = host.about ?? '';
    let chosen = /^p\d+$/.test(come) ? Number(come.slice(1)) : 0;
    /** The place that was asked about. */
    let asked: Place | '' | undefined = come in PLACE_SAY ? (come as Place) : undefined;
    /** Which stone whoever is put on the Hill next is to read, if somebody has said that. */
    let stone: Craft | undefined;
    /** Whether the next one who is touched is to go without, or whether it is asked who gets the cradle. */
    let naming: false | 'without' | 'cradle' | 'days' | 'two' | 'edge' = false;
    /** The two of whom it is asked what is between them, or one of them, and 0 until somebody is touched. */
    let two: [number, number] = [0, 0];
    const asksTwo = (a: number, b: number) => {
      [naming, two, chosen, asked, bowls, refused, sent] = ['two', [a, b], 0, undefined, false, '', ''];
      update(host.life());
      replies.querySelector('button')?.focus({ preventScroll: true });
    };
    /** Whether everybody has a bowl beside them, full or empty. It stays while somebody is put elsewhere, and that is how it is found out what fills them. */
    let bowls = false;
    /** Whether it is read as well what they were lost to, where there were a good many more of them. */
    let unfolded = false;
    /** Whether what is said may lie over the lowest places, and how high all of them are. */
    let [onTop, tallest] = ['', 0];
    /** What is being read, by what was pressed for it. */
    const reads = () => `${chosen} ${asked} ${bowls} ${pail} ${naming} ${two.join()}`;
    /** Whether they have been put out by themselves since this page is open: that is so once in a life. */
    let laidOut = false;
    /** Why whoever is in hand could not be put where they were to go, and who has just been sent somewhere by a button that says so. */
    let [refused, sent] = ['', ''];
    let last: Life | undefined;
    let light = 0.7;
    /** The light as it is drawn, on its way to what it is. */
    let lit = -1;
    let drawnAt = 0;
    const bands = new Map<Place | '', { row: HTMLElement; mark: HTMLButtonElement; path: SVGPathElement; seat: SVGPathElement; string: SVGPathElement; note: HTMLElement; folk: HTMLElement }>();
    const folk = new Map<number, HTMLButtonElement>();

    /** Whom the evening is about, and whether there is one. */
    let [subject, late] = [0, false];
    /** Whether somebody is about to take their word back. */
    let taking = false;
    /** Whether they are telling about the bucket or somebody is one of them in a coat (`worn`), and whether the bucket is what is in hand. */
    let [heard, worn, pail] = [false, false, false];
    /** Who was in hand before it, and is again after it, unless somebody was told: then it is they, who may want to be somewhere else now. */
    let held = 0;
    const seats = new Map<string, HTMLButtonElement>();
    /**
     * Who sits and stands where, from when they sit down until somebody has been told: whoever goes leaves a gap, and whoever is new is let in after that, so that
     * nobody moves under a finger. Both rows are as wide as what is in them, and one seat more would move all the others.
     */
    const rows: { d?: readonly number[]; p?: readonly number[] } = {};
    /** Everybody in a row in the place that they had. */
    function inPlace<T extends { id: number }>(row: 'd' | 'p', all: readonly T[], seated: (x: T) => HTMLButtonElement): HTMLButtonElement[] {
      return (rows[row] ??= all.map((x) => x.id)).flatMap((id) => {
        const [one, el] = [all.find((x) => x.id === id), seats.get(`${row}${id}`)];
        if (!one && el) {
          el.className = 'one left';
          put(el, 'aria-pressed', 'false');
        }
        // Whoever goes by keys stays where they are.
        if (el) put(el, 'aria-disabled', String(!one));
        return one ? seated(one) : (el ?? []);
      });
    }
    /** Lays both rows anew. */
    function laid() {
      delete rows.d;
      delete rows.p;
      seats.clear();
    }

    function evening(on: boolean) {
      naming = false;
      taking = false;
      const s = state(host.life());
      late = on;
      if (!on) chosen = held;
      else {
        held = chosen;
        const asker = askerOf(s);
        const all = tellable(s);
        const old = s.people.find((p) => p.id === chosen && listens(s, p));
        chosen = (old ?? asker ?? s.people.findLast((p) => listens(s, p)))?.id ?? 0;
        subject = (all.find((d) => d.id === s.asks.of && chosen === s.asks.who) ?? all.find((d) => s.word.given && d.id === s.word.who) ?? all.find((d) => s.people.some((p) => p.id === chosen && news(p, d))) ?? all[0])?.id ?? 0;
        laid();
      }
      asked = undefined;
      refused = '';
      update(host.life());
      (on ? tell : sitUp).focus({ preventScroll: true });
      if (on) seats.get(`p${chosen}`)?.scrollIntoView({ block: 'nearest' });
    }
    function hear(on: boolean, inCoat = worn) {
      naming = false;
      [heard, worn, chosen, pail, asked, refused] = [on, inCoat, 0, false, undefined, ''];
      update(host.life());
      const from = worn ? coat : hears;
      if (on) (worn ? outing : matter).focus();
      else if (!from.hidden) from.focus({ preventScroll: true });
    }
    function takes(on: boolean) {
      taking = on;
      update(host.life());
      // Whoever goes by keys finds the harmless one of the two.
      bed.focus({ preventScroll: true });
    }
    function told() {
      if (taking) {
        taking = false;
        host.deed('release', { of: `p${subject}` });
        return update(host.life());
      }
      if (tell.getAttribute('aria-disabled') === 'true') return host.hinder(tell.textContent!);
      held = chosen;
      host.deed('tell', { who: `p${chosen}`, of: `p${subject}` });
      laid();
      update(host.life());
    }
    /** One of those who are there in the evening, or are not. */
    function seat(key: string, name: string, trait: Trait, press: () => void): HTMLButtonElement {
      let el = seats.get(key);
      if (!el) {
        const [pic] = svg('0 0 44 60');
        pic.append(sewn());
        el = h('button', { class: 'one', onclick: () => { if (el!.getAttribute('aria-disabled') !== 'true') press(); else host.hinder('is not there any more'); } }, h('span', {}, name), h('small', {}));
        el.prepend(pic);
        seats.set(key, el);
      }
      put(el.querySelector('path')!, 'd', FIGURE[trait]);
      return el;
    }
    const fill = (row: HTMLElement, all: readonly HTMLElement[]) => {
      all.forEach((el, i) => { if (row.children[i] !== el) row.insertBefore(el, row.children[i] ?? null); });
      while (row.children.length > all.length) row.lastElementChild!.remove();
    };
    function drawEvening(s: Hamlet, ennui: number) {
      const folks = s.people.filter((p) => listens(s, p));
      const all = tellable(s);
      const me = folks.find((p) => p.id === chosen);
      const of = all.find((d) => d.id === subject);
      fill(dead, inPlace('d', all, (d) => {
        const el = seat(`d${d.id}`, d.name, d.trait!, () => { [subject, taking] = [d.id, false]; update(host.life()); });
        const word = s.word.given && d.id === s.word.who;
        put(el.querySelector('.sewn')!, 'd', d.button ? DISC : '');
        el.className = `one${d === of ? ' chosen' : ''}${word ? ' promised' : ''}`;
        put(el, 'data-want', word ? 'word' : '');
        write(el.lastElementChild!, String(price(s, d)));
        put(el, 'aria-pressed', String(d === of));
        put(el, 'aria-label', `${d.name}, who ${WAS[d.trait!]}${word ? ' and has your word' : ''}, ${price(s, d)} ennui`);
        return el;
      }));
      fill(living, inPlace('p', folks, (p) => {
        const el = seat(`p${p.id}`, p.name, p.trait, () => { [chosen, taking] = [p.id, false]; update(host.life()); });
        const tie = of && of.love === p.id ? ' loved' : of && of.hate === p.id ? ' hated' : '';
        el.className = `one${p === me ? ' chosen' : ''}${tie}${grown(s, p) ? '' : ' small'}`;
        put(el.querySelector('.sewn')!, 'd', hasButton(p) ? DISC : '');
        const soon = nears(s, p);
        if (p.id === s.asks.who) put(el, 'data-mark', ASKS);
        else if (soon) put(el, 'data-mark', '…');
        else el.removeAttribute('data-mark');
        put(el, 'aria-pressed', String(p === me));
        put(el, 'aria-label', `${p.name}, ${TRAIT_SAY[p.trait]}${hasButton(p) ? ', with a button off the coat' : ''}${p.id === s.asks.who ? ', who has asked' : ''}${soon && `, and ${soon}`}`);
        return el;
      }));
      const promised = !!of && s.word.given && of.id === s.word.who;
      write(hour, sayEvenings(s, of) + untellable(s, narrow.matches));
      taking &&= promised;
      write(bed, taking ? 'Keep it' : 'Good night');
      back.hidden = taking || !promised;
      // Under the finger that has asked about it lies what keeps it.
      choice.classList.toggle('word', promised);
      if (taking) {
        hurries.hidden = true;
        write(spoken, `You would take back what you said to ${of!.name}. It costs nothing, and cannot be said again.${lostWith(s, of!)}`);
        write(before, `Nobody asks for your word again for ${YEAR} days, and not for ${NUMBER[SORRY / YEAR]} years as they would if you only forgot it.`);
        put(tell, 'aria-disabled', 'false');
        return write(tell, 'Take it back');
      }
      write(spoken, of ? was(s, of, me) : 'There is nothing left of them but a name, if that.');
      write(before, me ? is(s, me, of, narrow.matches) : '');
      // Whoever pays for it has to know for how long it is.
      const soon = me && of && news(me, of) ? nears(s, me) : '';
      hurries.hidden = soon === '';
      write(hurries, soon && `${me!.name} ${soon}, and takes it along.`);
      const cost = of ? price(s, of) : 0;
      // It can be reached all the same, so that whoever goes by keys stays where they are.
      put(tell, 'aria-disabled', String(!me || !of || !news(me, of) || cost > ennui));
      write(tell, !me || !of ? 'Choose whom to tell, and of whom' : heardAll(me, of) ? `${me.name} has heard all of ${of.name}` : me.trait === of.trait ? `${me.name} is like that already` : cost > ennui ? `You are not bored enough (${cost} ennui)` : `Tell ${me.name} about ${of.name} (${cost} ennui)`);
    }

    const sky = () => [host.world('light', 700), Math.floor(host.world('cold', 0) / 60)] as const;
    let list: Answer[] = [];
    /** Whether it is whoever is in hand that has asked for something: then what they have asked is said with it. */
    const asksYou = (s: Hamlet, id: number) => s.choice === '' && !s.word.given && s.word.who === id;
    /** Whether nobody has been sent to the Edge yet: before the first time it is said that nobody can be called back from there. */
    const isFirst = () => !('sense:hamlet.at-edge' in host.life().firsts);
    /** Does what stands on the button, also where something else has just taken its place. */
    function reply({ key, args }: Answer) {
      refused = sent = '';
      if (key === 'two') return asksTwo(Number(args.who!.slice(1)), Number(args.with!.slice(1)));
      if (key === 'put' && args.to === 'edge' && naming !== 'edge' && isFirst()) {
        [chosen, naming, asked, bowls] = [Number(args.who!.slice(1)), 'edge', undefined, false];
        return update(host.life());
      }
      if (key === '') naming = naming ? false : 'without';
      else if (list.some((x) => x.on && x.key === key && x.args.who === args.who)) return host.hinder('It is so already.');
      else host.deed(key, args);
      if (naming === 'days' || naming === 'edge' || (naming === 'two' && key === 'put')) [naming, chosen] = [false, 0];
      if (key === 'candle') {
        const s = state(host.life());
        if (s.people.some((x) => `p${x.id}` === args.who && `p${x.love}` === args.with)) naming = false;
        else host.hinder('You are not bored enough for that.');
      }
      if (key === 'put') {
        const s = state(host.life());
        const p = s.people.find((x) => `p${x.id}` === args.who);
        const to = (args.to!.startsWith('@by-') ? s.people.find((x) => `@by-p${x.id}` === args.to)?.at : args.to) as Place;
        if (p?.at === to) sent = `${sayWent(p, to)} `;
        else host.hinder((refused = p ? whyNot(s, p, to) : 'They are not there any more.'));
      }
      update(host.life());
    }
    function drawAnswers(s: Hamlet) {
      list = late || heard ? [] : questions(s, asked, ...sky(), pail || bowls || (chosen !== 0 && !asksYou(s, chosen)));
      // Whoever has the player's word can be told that it is nothing. Where there is more to be done for them it stands with that, since no answer leaves room for the way there on a low screen.
      const it = chosen === 0 ? undefined : s.people.find((p) => p.id === chosen);
      if (it && last_.hidden && list.length === 0 && !late && !heard) list = unsay(s, it);
      // Whoever wants to know why they are getting fewer is told what would help.
      if (it && naming === 'days' && !late && !heard) list = lastDays(s, it);
      // Behind the bowls only what has no end to it is asked, and it stays asked.
      const ennui = host.life().ennui;
      const help = bowls && !late && !heard && chosen === 0 ? sends(s, light * 1000, ennui) : [];
      if (help.length > 0) list = help;
      if (naming === 'two' && !late && !heard) {
        const [a, b] = two.map((id) => s.people.find((p) => p.id === id));
        list = a && b ? ways(s, a, b, light * 1000, ennui) : [];
      }
      if (it && naming === 'edge') list = [{ key: 'put', args: { who: `p${it.id}`, to: 'edge' }, say: `send ${it.name} to the Edge`, guess: `Back in ${NUMBER[WALK]} days, ${it.at === '' ? 'by the doors' : `at ${PLACE_SAY[it.at]}`}.` }];
      const print = JSON.stringify(list.map((x) => [x.key, x.args, x.say]));
      if (replies.dataset.of !== print) {
        replies.dataset.of = print;
        guessed = false;
        const held = [...replies.children].indexOf(document.activeElement!);
        replies.replaceChildren(...list.map((x) => h('button', { 'data-key': x.key, onclick: () => reply(x) }, h('b'), h('small'))));
        if (held >= 0) (replies.querySelectorAll('button')[held] ?? replies.querySelector('button') ?? places.querySelector('button'))?.focus({ preventScroll: true });
      }
      replies.hidden = list.length === 0;
      replies.dataset.about = [s.until, s.word.who, ...list.map((x) => `${x.key} ${x.args.who ?? ''}`)].join();
      const brief = narrow.matches && list.some((x) => x.guess !== x.cost);
      comes.hidden = !brief || replies.hidden || aside;
      put(comes, 'aria-expanded', String(guessed));
      write(comes, guessed ? 'That is enough' : list.length === 1 ? 'What would come of it?' : 'What would come of each?');
      list.forEach((x, i) => {
        const el = replies.children[i]!;
        write(el.firstElementChild!, capital(x.say));
        write(el.lastElementChild!, brief && !guessed ? (x.cost ?? '') : x.guess);
        // Of those of which one is always so it is said which.
        if (list.some((y) => y.on || y.key === '')) put(el, 'aria-pressed', String(!!x.on || (x.key === '' && naming)));
      });
    }

    /** Whoever is pressed is in hand, and is put down by the same press once more: the next press on a place is about them. */
    const pick = (id: number, bucket = false) => {
      sent = '';
      if (naming === 'without' && id !== 0) {
        const s = state(host.life());
        const p = s.people.find((x) => x.id === id);
        refused = (p && whyFull(s, p)) ?? '';
        // It is asked until it has been answered: whoever has touched somebody who cannot reads why, and touches somebody else.
        if (refused) host.hinder(refused);
        else {
          naming = false;
          host.deed('without', { who: `p${id}` });
        }
        return update(host.life());
      }
      if (naming === 'cradle' && id !== 0) {
        const s = state(host.life());
        const p = s.people.find((x) => x.id === id)!;
        if (!rocker(s, p)) {
          host.hinder((refused = whyNoCradle(s, p)));
          return update(host.life());
        }
      }
      if (naming === 'two' && id !== 0) {
        two = id === two[0] ? [two[1], 0] : id === two[1] ? [two[0], 0] : two[0] === 0 ? [id, 0] : [two[0], id];
        return update(host.life());
      }
      naming = false;
      chosen = id === chosen ? 0 : id;
      pail = bucket;
      asked = undefined;
      refused = '';
      update(host.life());
    };
    /** Whether somebody has asked to read something: about a place, about somebody, or what the bowls say. */
    const wantsAll = () => chosen !== 0 || asked !== undefined || bowls || pail || naming !== false;
    /** Rolls the place that is asked about into sight, or whoever is in hand: the answers may have taken the room of the very place that they are about. */
    const show = () => {
      const at = asked ?? (last && state(last).people.find((p) => p.id === chosen)?.at);
      const row = at !== undefined && bands.get(at)?.row;
      if (row) places.scrollTop = Math.max(Math.min(places.scrollTop, row.offsetTop), row.offsetTop + row.offsetHeight - places.clientHeight);
    };
    /** What a place is for can be read also with somebody in hand. */
    const ask = (at: Place | '') => {
      sent = '';
      asked = asked === at ? undefined : at;
      naming = false;
      bowls = false;
      refused = '';
      update(host.life());
      show();
    };
    const send = (to: Place | '') => {
      const knew = naming === 'edge';
      naming = false;
      const s = state(host.life());
      if (pail) {
        if (to !== '' && to !== s.bucket.at) host.deed('carry', { to });
        return pick(0);
      }
      const p = s.people.find((x) => x.id === chosen);
      if (!p) return ask(to);
      if (to === p.at) return pick(0);
      if (to === '') return;
      asked = undefined;
      refused = '';
      if (to === 'edge' && !knew && mayStand(s, p, to) && isFirst()) {
        naming = 'edge';
        return update(host.life());
      }
      if (mayStand(s, p, to)) host.deed('put', { who: `p${p.id}`, to: to === 'hill' && stone ? `hill.${stone}` : to });
      const now = state(host.life());
      const after = now.people.find((x) => x.id === p.id);
      if (after && after.at !== to) refused = whyNot(now, after, to);
      else if (after && !mayStand(s, p, to)) refused = whyNot(s, p, to);
      else [chosen, stone] = [0, to === 'hill' ? undefined : stone];
      if (refused) host.hinder(refused);
      update(host.life());
    };
    /** Whoever goes by keys stays at the stone that they have chosen. */
    const toStone = () => who.querySelector<HTMLElement>('.graves [aria-pressed="true"]')?.focus({ preventScroll: true });
    /** What they would read there, or do, for whoever is in hand, with a stone for each thing that is forgotten. */
    const stones = (s: Hamlet, me: Person | undefined): HTMLElement => {
      const now = me?.at === 'hill' ? stoneOf(s, me) : (stone ?? stoneOf(s, me));
      return h('div', { class: 'graves', role: 'group', 'aria-label': 'What is on the stones' }, ...FINDINGS.map((f) => f.craft).filter((c) => s.lost.includes(c)).map((c) => h('button', { 'aria-pressed': String(c === now), 'aria-label': `Read ${CRAFT_SAY[c]}`, onclick: () => {
        if (c === now && (me?.at === 'hill' ? me.meant : stone)) return host.hinder('That is the stone that is read.');
        if (me?.at === 'hill') host.deed('put', { who: `p${me.id}`, to: `hill.${c}` });
        else stone = c;
        update(host.life());
        toStone();
      } }, STONE[c])));
    };
    /** Whether they would go there. */
    const welcome = (s: Hamlet, p: Person | undefined, to: Place | '') => !!p && to !== '' && mayStand(s, p, to) && !rooted(p);
    const drop = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (late) evening(false);
      else if (heard) hear(false);
      else if (chosen || pail || naming) pick(0);
      else if (bowls) count.click();
    };
    stage.addEventListener('keydown', drop);

    function band(at: Place | '') {
      const old = bands.get(at);
      if (old) return old;
      const [pic, path] = svg('0 0 72 60');
      const seat = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      seat.setAttribute('class', 'seat');
      const string = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      string.setAttribute('class', 'string');
      string.setAttribute('fill-rule', 'evenodd');
      pic.append(seat, string);
      const note = h('small');
      const mark = h('button', { class: 'place', onclick: (e: Event) => { e.stopPropagation(); send(at); } });
      mark.append(pic);
      const name = h('button', { class: 'about', 'aria-label': `What ${at === '' ? 'the doors are' : `${PLACE_SAY[at]} is`} for`, onclick: (e: Event) => { e.stopPropagation(); ask(at); } }, at === '' ? 'the doors' : PLACE_SAY[at]);
      const row = h('section', { class: 'band', 'data-at': at || 'doors', 'data-press': at === '' ? 'the doors' : PLACE_SAY[at], onclick: () => send(at) }, h('div', { class: 'site' }, mark, name));
      const list = h('div', { class: 'folk' });
      row.append(list, note);
      const made = { row, mark, path, seat, string, note, folk: list };
      bands.set(at, made);
      places.append(row);
      return made;
    }

    /** How wide something is in the size of its letters. */
    const widths = new Map<string, number>();
    function wide(text: string, how: 'bold' | 'italic' | 'italic bold'): number {
      const key = `${how} ${text}`;
      let n = widths.get(key);
      if (n === undefined) {
        // What is lacking stands there in bold, and nothing moves for it.
        g.font = `${how} 100px ${getComputedStyle(places).fontFamily}`;
        widths.set(key, (n = g.measureText(text).width / 100));
      }
      return n;
    }
    /** Writes the names under those who stand there. Whoever is in hand has theirs in bold, and it is as wide as that for everybody, so that nothing moves for it. */
    function writeAll(b: ReturnType<typeof band>, { per, ranks, each }: Cell) {
      const all = [...b.folk.children] as HTMLElement[];
      const rows = Array.from({ length: ranks }, (_, i) => all.slice(i * per, (i + 1) * per)).filter((x) => x.length > 0).map((rank) => ({ rank, ...writeNames(rank.map((el) => wide(el.textContent!, 'bold')), each, per * each) }));
      const [size, lines] = [Math.min(12, ...rows.map((x) => x.size)), Math.max(1, ...rows.map((x) => x.lines))];
      b.row.style.setProperty('--name', `${size}px`);
      b.row.style.setProperty('--lines', String(lines));
      for (const { rank, at } of rows) rank.forEach((el, i) => {
        el.style.setProperty('--shift', `${at[i]!.shift}px`);
        el.style.setProperty('--drop', `${Math.max(0, at[i]!.line) * (size + 0.5)}px`);
      });
    }
    /** Puts every place where it has room for all who stand there. True when anything has moved. What is said below has so much at the `least`. */
    let arranged = '';
    /** The room there is while nobody reads. */
    let ample = 0;
    /** How high the picture is on a phone, whatever else is on the page, and nothing where there is room for everything. */
    const steady = (): number | undefined => {
      const voice = stage.parentElement?.querySelector<HTMLElement>(':scope > .voice');
      if (!narrow.matches || !voice) return undefined;
      const low = innerHeight <= LOW;
      return stage.parentElement!.clientHeight - voice.offsetTop - (low ? OVER_LOW + UNDER : OVER_HIGH + UNDER_HIGH);
    };
    function arrange(s: Hamlet, shown: readonly (Place | '')[], crowd: (at: Place | '') => number, graves: boolean, bowls: boolean, least: number): boolean {
      if (!stage.classList.contains('whole')) ample = stage.clientHeight - replies.offsetHeight - nights.offsetHeight;
      const room = ample;
      const across = stage.clientWidth - 2 * SIDE;
      const desk = stage.clientWidth >= WIDE;
      const said = shown.map((at) => (at === '' ? [] : bowls && at !== 'edge' ? FILLS : [...new Set((desk ? [false] : [false, true]).map((brief) => caption(s, at, sky(), brief)))].filter((x) => x !== '')));
      const high = steady();
      const now = JSON.stringify([room, high, across, graves, least, shown.map((at, i) => [at, crowd(at), said[i]])]);
      if (now === arranged || across <= 0) return false;
      arranged = now;
      const rooms = shown.map((at, i) => ({
        site: Math.max(desk ? 78 : 54, Math.ceil(wide(at === '' ? 'the doors' : PLACE_SAY[at], 'italic') * 12) + 2), n: crowd(at), notes: said[i]!.map((x) => Math.ceil(wide(x, at === 'field' || at === 'wood' ? 'italic bold' : 'italic') * 11) + (at === 'edge' ? SLIP : 4)), ...(at === 'edge' && { alone: true as const }),
      }));
      const told = Math.max(least, TOLD);
      const large = high === undefined ? lay(rooms, across, room - told - LINES - ABOVE, HIGH) : undefined;
      const { cells, tall, height } = large && large.tall >= LARGE ? large : lay(rooms, across, (high === undefined ? room - told : Math.min(high, room - (least > THREE ? TWO : least))) - ABOVE, HIGH);
      // What the picture has no use for goes to the text, and what it lacks comes from there as far as that can be read. On a phone it is the text that takes what is left.
      const text = high !== undefined ? Math.max(least, room - Math.min(high, room - least)) : Math.max(least, LESS, Math.min(told + (graves ? 0 : MORE), Math.max(room - ABOVE - height, 0)));
      stage.style.setProperty('--told', `${text}px`);
      stage.style.setProperty('--high', `${tall}px`);
      stage.classList.toggle('low', tall < 58);
      // A little above the middle, and from the top where it has to be rolled.
      const from = ABOVE + Math.max(0, Math.floor((room - text - ABOVE - height) / 2));
      ground.style.height = `${from + height}px`;
      tallest = from + height;
      shown.forEach((at, i) => {
        const [b, x] = [band(at), cells[i]!];
        Object.assign(b.row.style, { left: `${SIDE + x.left}px`, top: `${from + x.top}px`, width: `${x.width}px`, height: `${x.height}px` });
        b.row.style.setProperty('--site', `${rooms[i]!.site}px`);
        b.row.style.setProperty('--each', `${x.each}px`);
        b.row.style.setProperty('--per', String(x.per));
        b.row.style.setProperty('--stand', `${rooms[i]!.site + (rooms[i]!.n > 0 ? PAD + x.per * x.each : 0)}px`);
        b.row.classList.toggle('above', x.above && x.note >= 0);
        b.row.style.setProperty('--ranks', String(x.ranks));
        write(b.note, said[i]![x.note] ?? '');
        cellOf.set(at, x);
      });
      show();
      picture.look();
      return true;
    }
    const cellOf = new Map<Place | '', Cell>();
    function fills(s: Hamlet, me: Person | undefined) {
      const shown = [...cellOf.keys()].filter((at): at is Place => at !== '' && at !== 'edge' && !band(at).row.hidden);
      const says = bowlsAt(s, me, me ? shown.filter((at) => me.at === at || welcome(s, me, at)) : shown, light * 1000);
      for (const at of shown) write(band(at).note, (says[at] ?? '').replace(/^\d+/, (n) => (cellOf.get(at)!.note === 0 ? `${n} ${n === '1' ? 'bowl' : 'bowls'}` : n)));
    }

    function figure(p: Person): HTMLButtonElement {
      const old = folk.get(p.id);
      if (old) return old;
      const [pic] = svg('0 0 44 60');
      pic.append(sewn());
      const el = h('button', { class: 'one', onclick: (e: Event) => {
        e.stopPropagation();
        const s = state(host.life());
        // Whoever wants something says so as soon as they are touched, and is in hand after that like anybody else.
        const [asks, tells] = naming !== false || pail || chosen === p.id ? [false, false] : [standing(s).some((x) => x.who === p.id), teller(s)?.id === p.id];
        pick(p.id);
        if (asks) host.decide?.('pleas');
        else if (tells) host.deed('heed', { who: `p${p.id}` });
      } });
      el.style.setProperty('--tall', String(0.92 + ((p.id * 7) % 5) * 0.03));
      el.style.setProperty('--late', `${-((p.id * 37) % 50) / 10}s`);
      el.append(pic, h('span', {}, p.name));
      folk.set(p.id, el);
      return el;
    }

    /** The bucket, which is put somewhere like anybody else. */
    const bucket = (() => {
      const [pic, path] = svg('0 0 44 60');
      put(path, 'd', PAIL);
      const el = h('button', { class: 'one pail', onclick: (e: Event) => { e.stopPropagation(); pick(0, !pail); } });
      el.append(pic, h('span', {}, 'bucket'));
      return el;
    })();

    /** What there is to say, and before it the sign that says the same in the picture. */
    const spelt = (all: readonly Said[]) => all.flatMap(({ mark, says, minor }, i) => [i > 0 ? ' ' : '', mark ? h('span', { class: 'signed' }, h('b', { class: mark === GROUND ? 'sign stands' : mark === BUTTON ? 'sign sewn' : 'sign', 'aria-hidden': 'true' }, mark === GROUND || mark === BUTTON ? '' : mark), '\u00a0') : '', minor ? h('span', { class: 'minor' }, says) : says]);

    function update(life: Life) {
      last = life;
      aside = page.classList.contains('aside');
      const s = state(life);
      if (stone && !s.lost.includes(stone)) stone = undefined;
      light = host.world('light', 700) / 1000;
      const me = s.people.find((p) => p.id === chosen);
      if (!me) chosen = 0;
      stage.classList.toggle('lanterns', s.customs.includes('lantern'));
      const focus = document.activeElement;
      late &&= tellable(s).length > 0;
      heard &&= worn ? hangs(s) || isOn(s) : matters(s);
      const yours = s.bucket.whose === 'yours';
      pail &&= yours;
      stage.classList.toggle('late', late || heard);
      [picture.el.hidden, about.el.hidden, night.hidden, matter.el.hidden, outing.el.hidden] = [late || heard, late || heard, !late, !heard || worn, !heard || !worn];
      if (heard) (worn ? outing : matter).update(s, life.ennui);
      // It is there from the first question on, whether or not anybody asks, so that nothing moves for it.
      sitUp.hidden = late || heard || !s.asks.ever || tellable(s).length === 0;
      // Whoever has been asked for their word is asked for nothing else meanwhile.
      hears.hidden = late || heard || !matters(s) || (asksWord(s) && !s.bucket.put);
      write(hears, called(s, life.ennui));
      // Whoever has only got up for a moment goes back to that before anything else.
      hears.classList.toggle('begun', s.bucket.told > 0);
      hears.classList.toggle('called', s.bucket.told > 0 || (s.bucket.put && life.ennui >= whole(s)));
      const free = cradles(s) && s.cradle.who === 0;
      if (naming === 'cradle' && !free) [naming, refused] = [false, ''];
      cradle.hidden = late || heard || !free;
      write(cradle, me && rocker(s, me) ? `The cradle for ${me.name}` : 'The cradle');
      cradle.classList.toggle('called', !me || rocker(s, me));
      const wanes_ = !late && !heard && !!me && lastDays(s, me).length > 0;
      if (naming === 'days' && !wanes_) naming = false;
      last_.hidden = !wanes_;
      write(last_, `For ${me?.name}’s last days`);
      put(last_, 'aria-pressed', String(naming === 'days'));
      hears.hidden ||= wanes_;
      // Whoever has somebody in hand means them, and there is room for no more than three.
      hears.hidden ||= !cradle.hidden && !!me;
      put(cradle, 'aria-pressed', String(naming === 'cradle'));
      // The day on which it goes may have been written down already.
      if (!laidOut && !late && !heard && ((s.laid > 0 && s.laid === s.day) || wears(s, host.world('light', 700)))) [bowls, laidOut] = [true, true];
      bowls &&= s.day >= COUNTED;
      const hungry = bowls ? unfed(s, host.world('light', 700)) : undefined;
      stage.classList.toggle('bowls', bowls);
      stage.classList.toggle('holds', !!me);
      thing.hidden = late || heard || !s.thing || asked === 'edge' || (wanes_ && !cradle.hidden);
      // There is room for no more than three, and it goes on hanging there.
      coat.hidden = late || heard || !(hangs(s) || isOn(s)) || !!me || [sitUp, hears, thing, last_, cradle].filter((x) => !x.hidden).length > 2;
      write(coat, sayCoat(s, life.ennui));
      coat.classList.toggle('begun', isOn(s));
      coat.classList.toggle('called', isOn(s) || life.ennui >= costs(s));
      for (const [el, name, called] of NEW) {
        el.dataset.name = called;
        el.dataset.new = isNew(life, name) ? name : '';
      }
      drawAnswers(s);
      stage.classList.toggle('asks', list.length > 0);
      const asker = askerOf(s);
      write(sitUp, `Sit up with ${(me && listens(s, me) ? me : asker)?.name ?? 'somebody'}`);
      // It is wanted now of whoever is bored enough for it.
      const whom = me ? undefined : tellable(s).find((d) => (s.word.given ? d.id === s.word.who : !!asker && d.id === s.asks.of));
      sitUp.classList.toggle('called', !!whom && life.ennui >= price(s, whom));
      if (late) {
        drawEvening(s, life.ennui);
        says.look();
      }

      const had = host.world<Readonly<Record<string, number>>>('had', {});
      put(bucket.querySelector('path')!, 'd', PAIL + leftOnIt(had));
      // The dark is at the bottom, whatever has been built since.
      const ruled = tells(life);
      const day = onShow(s);
      const rows = ['', ...s.open.filter((x) => x !== 'edge'), ...s.open.filter((x) => x === 'edge')] as (Place | '')[];
      const crowd = (at: Place | '') => s.people.filter((p) => seenAt(s, p) === at && !elsewhere(s, p)).length + Number(yours && s.bucket.at === at);
      if (naming === 'two') two = two.map((id) => (s.people.some((p) => p.id === id) ? id : 0)).sort((a, b) => Number(a === 0) - Number(b === 0)) as [number, number];
      const one2 = naming === 'two' ? s.people.find((p) => p.id === two[0]) : undefined;
      for (const at of rows) {
        const b = band(at);
        if (at === 'edge' && places.lastElementChild !== b.row) places.append(b.row);
        const there = s.people.filter((p) => seenAt(s, p) === at && !elsewhere(s, p)).sort((a, c) => a.since - c.since || a.id - c.id);
        put(b.path, 'd', `${at === 'field' && season(s.day) === 3 ? SNOWED : at === 'edge' && s.way < POST ? LAST : LANDMARK[at] + leftAt(at, had)}`);
        put(b.seat, 'd', at !== '' && s.bench.at === at ? SEAT : '');
        put(b.string, 'd', day && at !== 'edge' ? hung(day.trait, strung(s, day)) : '');
        const note = at === '' ? '' : caption(s, at, sky());
        const lasts = at === 'field' ? lasting(s, 'grain', sky()[1], sky()[0]) : at === 'wood' ? lasting(s, 'fuel', sky()[1]) : undefined;
        b.note.classList.toggle('short', !!lasts && (lasts.short > 0 || lasts.just || (at === 'field' && bareAfter(s, sky()[0]))));
        const [can, holds] = [pail ? at !== '' && at !== s.bucket.at : welcome(s, me, at), yours && s.bucket.at === at];
        b.row.hidden = at === '' && there.length === 0 && !holds;
        b.row.className = `band${can ? ' open' : ''}${at !== '' && lostAt(s, at) ? ' lost' : ''}${at === 'edge' && !life.pastimes.hamlet!.folded ? ' beyond' : ''}${b.row.classList.contains('above') ? ' above' : ''}`;
        put(b.mark, 'aria-disabled', String(!!me && !can && me.at !== at));
        put(b.mark, 'aria-label', pail && can ? `Put the bucket at ${PLACE_SAY[at as Place]}` : me?.at === at ? `Leave ${me.name} ${at === '' ? 'by the doors' : `at ${PLACE_SAY[at]}`}` : can ? `Put ${me!.name} at ${PLACE_SAY[at as Place]}` : at === '' ? 'By the doors' : `${capital(PLACE_SAY[at])}${note && `, ${note}`}${me ? `. ${whyNot(s, me, at)}` : ''}`);
        there.forEach((p, i) => {
          const el = figure(p);
          if (b.folk.children[i] !== el) b.folk.insertBefore(el, b.folk.children[i] ?? null);
          put(el.querySelector('.sewn')!, 'd', !hasButton(p) ? '' : p.trait === 'goat' ? IN_GOAT : tooSmall(s, p) ? ON_ALL_FOURS : DISC);
          // Whoever has been told about somebody has their hat from then on.
          put(el.querySelector('path')!, 'd', tooSmall(s, p) ? CRAWLS : FIGURE[day && p.trait !== 'goat' ? day.trait : p.trait]);
          const sign = signed(life, p);
          const wants = standing(s).some((x) => x.who === p.id) || p === teller(s);
          const waits = p.at === '' && !wants && grown(s, p) && p.trait !== 'goat';
          const shows = p.id === s.holder;
          const stays = ruled && isHeld(s, p);
          const tie = me && me !== p ? (me.love === p.id ? ' loved' : me.hate === p.id ? ' hated' : '') : '';
          const near = one2 && p !== one2 && single(s, p) ? (would(s, one2, p) ? ' takes' : ' shuns') : '';
          const cls = `one${p === me || (naming === 'two' && two.includes(p.id)) ? ' chosen' : ''}${tie}${near}${grown(s, p) || p.trait === 'goat' ? '' : tooSmall(s, p) ? ' small crawls' : ' small'}${age(s, p) > 24 ? ' bent' : ''}`
            + `${hasButton(p) ? ' picked' : ''}${p.hurt > s.day ? ' down' : ''}${p.sulks || (at === 'field' && lies(s)) ? ' sits' : ''}${waits || wants ? ' waits' : ''}${shows ? ' shows' : ''}${stays ? ' stays' : ''}${hungry?.has(p) ? ' unfed' : ''}${day?.by === p.id ? ' plays' : ''}`;
          if (stays) el.style.setProperty('--stays', String(standsThere(p) ? 1 : (p.held - s.day) / HELD));
          if (el.className !== cls) el.className = cls;
          if (sign) put(el, 'data-mark', sign.mark!);
          else el.removeAttribute('data-mark');
          put(el, 'aria-pressed', String(p === me || (naming === 'two' && two.includes(p.id))));
          put(el, 'aria-label', `${p.name}, ${TRAIT_SAY[p.trait]}${near === ' takes' ? `, and would take to ${one2!.name}` : near && `, and would not take to ${one2!.name}`}${grown(s, p) || p.trait === 'goat' ? '' : `, ${childhood(s, p)}`}${rooted(p) ? ', and was moved once' : ''}${wants ? `, ${sign!.says.replace(/^./, (x) => x.toLowerCase()).replace(/\.$/, '')}` : ''}${waits ? ', waiting to be told what to do' : ''}${shows ? ', with something to show you' : ''}${stays ? (p.kept ? ', where you have put them' : ', who is to be kept there') : ''}${hasButton(p) ? ', with a button off the coat' : ''}${day?.by === p.id ? `, dressed up as ${day.who} most of all` : ''}${hungry ? (hungry.has(p) ? ', whose bowl is empty' : ', whose bowl is filled') : ''}${sign && !waits && !shows ? `. ${sign.says}` : ''}`);
        });
        if (holds && b.folk.children[there.length] !== bucket) b.folk.insertBefore(bucket, b.folk.children[there.length] ?? null);
        while (b.folk.children.length > there.length + Number(holds)) b.folk.lastElementChild!.remove();
      }
      bucket.classList.toggle('chosen', pail);
      put(bucket, 'aria-pressed', String(pail));
      put(bucket, 'aria-label', `Your bucket, ${s.bucket.at === '' ? 'by the doors' : `at ${PLACE_SAY[s.bucket.at]}`}`);
      for (const id of folk.keys()) if (!s.people.some((p) => p.id === id)) folk.delete(id);
      if (focus instanceof HTMLElement && focus !== document.activeElement && focus.isConnected) focus.focus();

      /** What is between the two who are looked at, or who it could be for the one. */
      const asking2 = (s: Hamlet): readonly [string, string] => {
        const [a, b] = two.map((id) => s.people.find((p) => p.id === id));
        return !a ? ['Which two? Touch one of them, and then another.', ''] : b ? [between(s, a, b), 'Touch somebody else, and it is about those two.'] : [`Who is there for ${a.name}? Touch somebody.`, `Whoever has a ♡ would take to ${a.name}, and whoever has turned away would not.`];
      };
      /** What helps comes first, for as long as they are getting fewer. */
      const spoken = (s: Hamlet) => {
        const [why, now] = [because(s), light * 1000];
        if (!isFewer(s)) return [[why, bowlsSay(s, now)[0]].filter(Boolean).join(' '), [bowlsSay(s, now)[1], livedWith(s), mourned(s)].filter(Boolean).join(' ')] as const;
        // Whoever has pressed the line goes on from what it says, then why there are fewer, and the bowls. What else there is to it waits behind what became of the others.
        return [[plight(s, now)?.why, why, sayBowls(s, now)].filter(Boolean).join(' '), ''] as const;
      };
      const livedWith = (s: Hamlet) => (s.hunger.why === '' ? '' : `You had said that ${saidWhy(s.hunger.why)}. ${weigh(s, light * 1000)}`);
      // Where the Field is short, what habits do against each other there is what has to be known to get out of it, unless it is said already which of them had a hand in it.
      const known = asked === 'field' ? byHeart(s, life.habits, light * 1000) : undefined;
      const scarce = asked === undefined ? undefined : ((x): readonly [string, Said[]] | undefined => x && [x[0], [{ says: x[1] }, { says: sewnAway(s, asked!, light * 1000) }, ...(asked === 'field' && (host.harm.hidden || host.harm.dataset.what !== 'field') ? [{ says: against(s, life.habits), minor: true as const }] : [])].filter(({ says }) => says !== '')])(shortAt(s, asked, ...sky()));
      const withSent = ([x, y]: readonly [string, string | Said[]]) => [sent + x, y] as const;
      // More than two answers leave room for no more than the question. Whoever wants to know what would come of each has read that.
      const brief = narrow.matches && list.length > 2;
      const full = pending(s, brief) || wanted(s) || (asked === undefined && list.some((x) => x.key === 'without') ? hungers(s, starves(s, ...sky()), brief) : '');
      const open = narrow.matches && guessed ? full.replace(/(?<=[.?]) .*$/, '') : full;
      // Whoever has had their hand undone reads whose doing that was in the same place, by its name.
      const lost_ = (me || (open === '' && wanes(s) === undefined)) && !pail && !bowls && !naming && !refused && asked === undefined ? takenFrom(s) : undefined;
      const could = lost_ && (!me || lost_.p === me) ? lost_ : undefined;
      const kept = could && backTo(s, could, picks(life));
      const taken = open === '' && wanes(s) === undefined && !me && !pail && !bowls && !naming && asked === undefined ? (could ?? takenAway(s, long(life)).at(-1))?.p : undefined;
      const away = taken && host.habits(`p${taken.id}`, taken.name);
      const whoDid = (p: Person) => { const text = host.habits(`p${p.id}`, p.name)?.textContent; return text?.includes(' put them at ') ? text : undefined; };
      const news = (): Said[] | undefined => { const all = [...(could ? [{ what: 'away' as const, says: `${wasPut(could)}${away ? '' : ' A habit has moved them since.'}`, leads: true as const }] : []), ...befell(s, long(life), some, whoDid, !!away && !could, could?.p.name)]; return all.length === 0 ? undefined : all.map(({ what, says, leads }, i) => ({ says, ...(leads && { leads }), ...(could && i === 0 && { asks: true as const }), ...(what === 'moved' && { least: true as const }) })); };
      const [first, rest]: readonly [string, string | Said[]] = pail && asked === undefined ? [`Your bucket, ${s.bucket.at === '' ? 'by the doors' : `at ${PLACE_SAY[s.bucket.at]}`}.`, s.bucket.at === '' ? 'There is nothing in it. It does something else at each place.' : STANDS[s.bucket.at] ?? ''] : me && asked === undefined ? refused ? [refused, ''] : naming === 'edge' ? [`would be gone for ${NUMBER[WALK]} days.`, 'Once a day has gone by nobody can be called back from out there, whatever becomes of the rest. After that they stand where they stand now.'] : naming === 'days' ? list.some((x) => x.key === 'lend') ? narrow.matches ? [guessed ? 'has not long left.' : 'has not long left. Nobody here has any days over: whoever gives them twelve dies so much sooner.', ''] : ['has not long left. Nobody here has any days over, so they would have to be somebody’s: twelve, which is as long as it takes to teach somebody something.', 'Whoever gives them dies so much sooner.'] : ['has not long left, and there is nobody just now who would give them any days.', ''] : portrait(s, me, ruled, signed(life, me), picks(life)) : naming === 'two' ? asking2(s) : naming === 'cradle' ? [`${refused ? `${refused} ` : ''}Who would you like another one of?`, `Whoever has the cradle has a child in spring, who takes after them and knows one thing that they know, unless they have nobody by then, or there are ${atMost()} mouths, which is all that there is room for. ${s.people.length >= MOST ? 'So many there are now. ' : ''}It is one more to feed.`] : naming ? [`${refused ? `${refused} ` : ''}Who is to go without? Touch them.`, `${risks(s, ...sky())}${s.people.some((p) => p.trait === 'goat' && whyFull(s, p) === undefined) ? ' The goat would do it as well, until it gets hungry.' : ''}`] : asked !== undefined && refused ? [refused, ''] : asked !== undefined ? withSent(scarce ?? (asked === 'field' && offers(s) ? [knowers(s, asked, sky()[0]), purpose(life, asked)] : [purpose(life, asked), knowers(s, asked, sky()[0])])) : bowls ? spoken(s) : [weather(s), open || (wanes(s) === undefined ? news() ?? question(s) : mourned(s)) || (life.pastimes.hamlet!.folded && wanes(s) === undefined ? 'The days go by while you look. Otherwise they are long here now.' : '')];
      // Only somebody who can read, and who is there or could go there.
      const reader = me && me.trait !== 'goat' && s.lost.length > 0 && (me.at === 'hill' ? !learning(s, me) : welcome(s, me, 'hill')) ? me : undefined;
      // The first step out of it, for whoever asks where it is lacking.
      /** Where there is room for no other it is one of theirs that could say something else. */
      const instead = ({ id }: HabitDraft) => { const mine = life.habits.find((x) => x.id === id); return mine ? `“${mine.name}” takes people out of the Field, and could see to this instead.` : ''; };
      const begin = asked === 'field' && !refused && !naming && host.write ? (scarce && known?.h) ?? inTime(life, light * 1000) ?? goesOnLying(life) : undefined;
      const graves = asked === 'hill' && s.lost.length > 0 && (!me || !!reader);
      stage.classList.toggle('reads', graves);
      // The stones have the room of whatever else there is.
      nights.hidden = graves;
      // How it came that this one was forgotten, for whoever has chosen its stone and has nobody in hand.
      const went = graves && !me ? whyLost(s, stone ?? stoneOf(s, undefined)!, life.habits) : '';
      const stoned = asked === undefined && !refused && naming !== 'days' && reader && reader.at !== 'hill' ? (stone ?? stoneOf(s, me)) : undefined;
      const hands = pail && asked === undefined ? host.habits('bucket', 'the bucket') : asked && !naming ? host.habits(asked, PLACE_SAY[asked]) : me && asked === undefined && !refused ? host.habits(`p${me.id}`, me.name) : bowls && (!isFewer(s) || life.habits.some((x) => s.most.since.by[x.id])) ? host.habits('field', PLACE_SAY.field) : away;
      // Whoever is looked at says more than what is lacking, and what waits to be decided is said as well. The place itself says it whenever it is asked.
      const { hidden, dataset: { what, quiet } } = host.harm;
      const idle = asked === undefined && !me && !pail && !naming && !refused;
      // What a hand does is told apart from what a habit does.
      const on = bowls && idle && isFewer(s) && host.write ? goesOn(life, light * 1000) : undefined;
      const harm = !hidden && !naming && !bowls && (asked === undefined ? !me && !pail && quiet === undefined : asked === what);
      who.classList.toggle('lacks', harm);
      const apart = idle && !harm && !bowls && open === '';
      // Nobody dies while somebody is looking for whom to name.
      who.toggleAttribute('data-still', naming === 'without' || naming === 'days' || naming === 'two' || naming === 'edge');
      for (const [at, { note }] of bands) note.classList.toggle('lacking', !hidden && what === at);
      // What is short says so by itself, and leads to where it says what comes of it.
      const short = me || pail || bowls || asked !== undefined ? [] : lacks(s).filter((x) => x.key !== 'children' || !s.plight);
      // What somebody had a hand in stands by itself before that is said. Everything else that is lacking in one place is said in one go.
      const blamed = harm ? short.find((x) => x.say === host.harm.querySelector('b')?.textContent) : undefined;
      const lack = blamed ?? short[0];
      const others = short.filter((x) => x !== lack && x.what === lack!.what).map((x) => x.say);
      const lacking = lack && [`${lack.say}${lack.key === 'grain' ? fasting(s, ...sky()) : ''}`, ...(blamed ? [] : others)].join(' ');
      // What is about to be is said where nothing is lacking.
      const soon = me || pail || bowls || asked !== undefined || naming ? undefined : ending(s);
      // What they have asked comes before all else, or its answers would stand under something that nobody can read. Where somebody looks at something else it is only said that they wait.
      const asking = open !== '' && (idle && !bowls || (!!me && asked === undefined && asksYou(s, me.id)));
      const waits = !asking && naming === false && !graves && ((pending(s) || wanted(s)) !== '' || (bowls && !!starves(s, ...sky())));
      // Whoever is in hand hides what is asked about the bread, and it does not wait.
      const starving = me && !waits && asked === undefined && !refused && s.grain < s.people.length * 10 ? fasting(s, ...sky()).trim() || (!starves(s, ...sky()) ? '' : s.without.till === 0 || patient(s) > 0 ? `Who goes without? They wait ${dayz(patient(s) || PATIENT)} to hear.` : `${eldest(s)!.name} goes without.`) : '';
      const more = (typeof rest === 'string' ? [{ says: rest }] : rest).filter((x) => !asking || x.says !== open);
      // That they are getting fewer is said for as long as it goes on, with what they lack most and what there is to press for it, where nothing waits for an answer.
      const down = open === '' && idle && !bowls ? plight(s, light * 1000, life.ennui) : undefined;
      const ebbs = down?.heads;
      const named = !host.ebb.hidden && host.ebb.dataset.nobody === undefined;
      // Whose doing it is stands with the bowls: it is no second reason beside the one that weighs most.
      const fewerBowls = bowls && idle && isFewer(s);
      const whose = fewerBowls && named;
      // What they were lost to is behind it, for whoever wants to know.
      unfolded &&= bowls;
      const lost = fewerBowls ? [wanes(s) !== undefined && sayRate(wanes(s)!), shrunk(s, (id) => life.habits.find((h) => h.id === id)), bowlsSay(s, light * 1000, true)[1], livedWith(s), mourned(s)].filter(Boolean).join(' ') : undefined;
      // Whom the page would ask about first: where it is couples that they lack, or somebody in hand has nobody.
      const lone = down ? down.two : me && asked === undefined && !refused && naming === false && s.day >= YEAR && single(s, me) && partner(s, me) ? [me, partner(s, me)!] : undefined;
      // On a phone what is asked stands there by itself, and what else there is to say of the day waits for the answer.
      const alone = narrow.matches && idle && !bowls && list.length > 0;
      // Whoever reads what would come of each has the one line before them that they chose it for.
      const only = !comes.hidden && guessed;
      const say = `${me && seesButtons(s) ? `${hasButton(me)}${givenAway(s)}` : ''}${kept?.textContent ?? ''}${aside}${comes.hidden ? '' : comes.textContent}|${alone}|${lone?.map((p) => p.id)}|${naming === 'two' ? two : ''}|${undoing(s)?.id}|${ebbs}|${down?.why}|${down?.way?.say}|${whose ? host.ebb.textContent : ''}|${lost && unfolded}|${lost}|${apart}${went}|${asking}${waits}|${starving}|${idle && s.day >= COUNTED ? `${bowls} ${heads(s, open !== '')}` : ''}|${asked === undefined && !refused ? me?.name ?? '' : ''}|${first}|${open}|${more.map((x) => `${x.mark ?? ''}${x.says}`).join(' ')}|${asked ?? ''}|${hands ? hands.textContent : ''}|${harm}|${lacking ?? ''}|${begin && JSON.stringify(begin.dos)}${known?.say}${!!on}|${harm ? mourned(s) : ''}|${others.join()}|${soon?.say ?? ''}|${stoned ?? ''}|${graves ? `${s.lost.join()} ${me?.at === 'hill' ? stoneOf(s, me) : stone ?? ''} ${reading(s, me, stone)}` : ''}`;
      // Beside the sky it says how many they are, and leads to what that hangs on.
      const counts = idle && s.day >= COUNTED ? (bowls ? 'Put the bowls away.' : ebbs ?? `${heads(s, open !== '')}.${open === '' && isFewer(s) ? ' Why?' : ''}`) : '';
      const back = undoing(s);
      const undo = back && (idle ? !bowls : me === back && asked === undefined) ? back : undefined;
      // Until somebody has given one away it says what it is for.
      const sewn = me && asked === undefined && !naming && !refused && seesButtons(s) ? hasButton(me) : undefined;
      if (me && sewn !== undefined) {
        put(sews, 'aria-pressed', String(sewn));
        put(sews, 'aria-disabled', String(!sewn && onCoat(s) === 0));
        put(sews, 'aria-label', sewn ? `Ask ${me.name} for the button` : `Give ${me.name} a button off the coat. There ${onCoat(s) === 1 ? 'is one' : onCoat(s) === 0 ? 'is none' : `are ${NUMBER[onCoat(s)]}`} left`);
        write(sews.lastElementChild!, givenAway(s) < FIRST_FEW ? (sewn ? 'Ask for it back' : 'Give them a button off the coat') : sewn ? '' : 'A button');
      }
      let told = false;
      if (who.dataset.say !== say) {
        who.dataset.say = say;
        // How much room there is is asked anew: what was read before may have taken some of the picture.
        stage.classList.remove('whole');
        const about = soon?.of;
        const lacks = lack && h('button', { class: 'who-did lack', onclick: () => ask(lack.what as Place) }, lacking!);
        const next = about && h('button', { class: 'who-did', onclick: () => (typeof about === 'string' ? ask(about) : pick(about.id)) }, soon!.say);
        // Beside four answers there is room for how many they are, and for nothing else about that.
        if (counts) write(count, brief ? counts.replace(/,.*$/, '.') : counts);
        put(count, 'aria-pressed', String(bowls));
        count.classList.toggle('lack', down?.done === false);
        const between_ = lone && h('button', { class: 'who-did', 'data-want': 'candle', onclick: () => asksTwo(lone[0]!.id, lone[1]!.id) }, me ? 'Goes home alone. What about that?' : `What is between ${lone[0]!.name} and ${lone[1]!.name}?`);
        const matter = down ? [count, ` ${down.why} `, ...(down.way ? [h('button', { class: 'who-did', onclick: () => reply(down.way!) }, `${capital(down.way.say)}.`), ' '] : [])] : [];
        // Right after what is the matter, or a phone has it below the edge.
        const cut = begin && NONE.test(first) ? first.indexOf('.') + 1 : 0;
        const opens = !begin ? [first] : [first.slice(0, cut), ' ', h('button', { class: 'who-did', onclick: () => host.write!(begin) }, begin === known?.h ? `They know “${known!.h.name}” by heart.` : instead(begin) || (begin.dos[0]!.key === 'lie' ? 'A habit could let it lie.' : inTimeAlready(life) ? 'What you have for it comes to too little.' : 'Nothing of yours sees to it in time.')), ` ${begin === known?.h ? `${known!.say} ` : ''}${first.slice(cut).trim()}`];
        const goesBack = undo && h('button', { class: 'who-did', onclick: () => { host.deed('undo', { who: `p${undo.id}` }); update(host.life()); } }, `Put ${undo.name} back${undo.at === '' ? '' : ` from ${PLACE_SAY[undo.at]}`}.`);
        // Each thing has a line of its own, what matters most first, and what there is no room for is left out from the end.
        const lines = [lacks, next, goesBack].filter((x) => !!x).map((x) => h('p', {}, x)).concat(more.filter((x) => x.says !== '').map((x) => h('p', { class: `rest${x.asks ? '' : ' minor'}${x.least ? ' least' : ''}` }, ...spelt([x]), ...(x.leads && hands ? [' ', hands] : []), ...(x.asks && kept ? [' ', kept] : []))));
        // On a phone each has a line of its own as well where something is lacking or they are getting fewer. How many they are comes first, and the weather goes before anything else has to.
        const phone = narrow.matches && idle && !bowls && !alone;
        who.classList.toggle('rows', apart || phone);
        who.classList.toggle('short', phone);
        const line = (what: Node | string | null | undefined | false, how = 'minor') => (what ? [h('p', { class: how }, what)] : []);
        if (phone) who.replaceChildren(
          h('p', {}, ...(down ? matter : [first, counts ? ' ' : '', counts ? count : ''])), ...(harm ? [h('div', {}, lacks ?? '', host.harm)] : line(lacks, '')), ...line(others.length > 0 && lack && h('button', { class: 'who-did', onclick: () => ask(lack.what as Place) }, others.join(' '))),
          ...line(between_), ...line(next), ...line(goesBack), ...more.filter((x) => x.says !== '').map((x) => h('p', { class: `rest${x.asks ? '' : ' minor'}${x.least ? ' least' : ''}` }, ...spelt([x]), ...(x.leads && hands ? [' ', hands] : []), ...(x.asks && kept ? [' ', kept] : []))), ...(ebbs === undefined ? [] : line(first, 'rest minor least')));
        else if (alone) who.replaceChildren(...(asking ? [] : [h('p', {}, calling(s, list) || first, ...(lacks ?? next ?? counts ? [' ', lacks ?? next ?? count] : []))]));
        else if (harm) who.replaceChildren(asked === undefined ? (counts ? h('p', { class: 'much' }, ...(down ? matter : [count])) : '') : h('p', {}, ...opens, ' ', ...spelt(more)), h('div', {}, lacks ?? '', host.harm), others.length > 0 && lack ? h('p', {}, h('button', { class: 'who-did', onclick: () => ask(lack.what as Place) }, others.join(' '))) : '', asked === undefined ? h('p', { class: mourned(s) ? 'rest' : 'rest sky' }, mourned(s) || weather(s)) : '');
        else if (only) who.replaceChildren(h('p', {}, me ? h('b', {}, `${me.name} `) : '', bowls ? sayBowls(s, light * 1000) : first));
        // The stones come first, and those who lie under them are told of where there is room.
        else if (graves) who.replaceChildren(stones(s, me), h('p', {}, reading(s, me, stone)), ...(went ? [h('p', {}, went)] : []), ...(me ? [] : [h('p', { class: went ? 'rest minor' : 'rest' }, first, hands ? ' ' : '', hands)]));
        // Where it is read what the matter is, the weather is what there may be no room for.
        else who.replaceChildren(h('p', {}, ...matter, between_ && !me ? between_ : '', between_ && !me ? ' ' : '', me && asked === undefined && !refused ? h('b', {}, `${me.name} `) : '', ...opens, whose ? ' ' : '', whose ? host.ebb : '', starving ? ' ' : '', starving ? h('button', { class: 'who-did lack', onclick: () => ask('field') }, starving) : '', counts && !ebbs ? ' ' : '', counts && !ebbs ? count : '', ...(apart ? [] : [lacks ? ' ' : '', lacks, next ? ' ' : '', next, ' '])), ...(me && kept ? [h('p', { class: 'offer' }, `${wasPut(could!)} `, hands, hands ? ' ' : '', kept)] : []), ...(apart ? lines : fewerBowls ? [] : [h('p', { class: 'rest' }, ...spelt(more), more.some((x) => x.says !== '') && hands && !(me && kept) ? ' ' : '', me && kept ? '' : hands, stoned ? ' ' : '', stoned ? h('button', { class: 'who-did stone', onclick: () => { ask('hill'); toStone(); } }, `On the Hill they would read ${CRAFT_SAY[stoned]}.`) : '', between_ && me ? ' ' : '', between_ && me ? between_ : '')]));
        // How many they are stays with it: the bowls are what somebody may want to see before they answer.
        const heads_ = counts && !aside && !(narrow.matches && guessed) && (!alone || s.choice === 'seed' || s.choice === LAPSES || list.some((x) => x.key === 'without'));
        if (asking) who.prepend(h('p', { class: 'asks' }, open, heads_ ? ' ' : '', heads_ ? count : ''));
        if (lost && !only) who.append(h('p', { class: 'rest' }, h('button', { class: 'who-did lost-to', 'aria-expanded': String(unfolded), onclick: () => { unfolded = !unfolded; update(host.life()); who.querySelector<HTMLElement>('.lost-to')?.focus({ preventScroll: true }); } }, 'What became of the others?'), ...(unfolded ? [` ${lost}`, !named && !host.ebb.hidden ? ' ' : '', !named && !host.ebb.hidden ? host.ebb : '', hands ? ' ' : '', hands] : [])));
        if (on && !only) who.firstElementChild!.after(h('p', {}, h('button', { class: 'who-did', onclick: () => host.write!(on) }, instead(on) || 'A hand fills a bowl once. A habit would go on filling it.')));
        if (goesBack && !apart && !phone) who.lastElementChild!.append(' ', goesBack);
        // It belongs to what is asked, and stands at the end of that.
        if (!comes.hidden) (who.querySelector('.asks') ?? who.querySelector('p') ?? who).append(' ', comes);
        if (aside && list.length > 0) {
          write(answers, asking ? 'What you can say to that' : 'What can be done about it');
          (who.querySelector('.asks') ?? who.querySelector('p') ?? who).append(' ', answers);
        }
        if (waits) who.prepend(h('p', {}, h('button', { class: 'who-did lack', onclick: () => { [asked, bowls] = [undefined, false]; pick(0); } }, 'They are waiting for an answer.')));
        if (wantsAll()) who.prepend(shut);
        if (sewn !== undefined) who.prepend(sews);
        who.scrollTop = 0;
        told = true;
      }
      if (!late && !heard) {
        // The text may have been given more room, or less.
        if (arrange(s, rows.filter((at) => !band(at).row.hidden), crowd, graves, bowls, graves || (bowls && !only) ? STONES : aside ? THREE : TWO)) told = true;
        if (bowls) fills(s, me);
        for (const [at, x] of cellOf) if (!band(at).row.hidden) writeAll(band(at), x);
      }
      if (told) fitWho();
    }

    const wasPut = ({ p, from, beside }: NonNullable<ReturnType<typeof takenFrom>>) => (beside ? `You had put ${beside.name} beside ${p.name} at ${PLACE_SAY[from]}.` : `You had put ${p.name} at ${PLACE_SAY[from]}.`);
    /** Whoever a habit has taken away can be put back with one press, for good if there is a button for it, and what that does is said with it. */
    function backTo(s: Hamlet, { p, from, beside }: NonNullable<ReturnType<typeof takenFrom>>, about: boolean): HTMLElement {
      const all = buttoned(s);
      const free = onCoat(s) > 0;
      const press = h('button', { class: 'who-did sew-on', 'data-of': `p${p.id} ${p.since}`, onclick: () => {
        host.deed('put', { who: `p${p.id}`, to: beside ? `@by-p${beside.id}` : from });
        const now = state(host.life());
        const it = now.people.find((x) => x.id === p.id);
        if (it?.at !== from) return host.hinder(it ? whyNot(now, it, from) : 'They are not there any more.');
        if (free) host.deed('button', { who: `p${p.id}` });
        // What has come of it stands on them.
        if (chosen === p.id) update(host.life());
        else pick(p.id);
      } }, free ? `Put ${p.name} back, with a button off the coat.` : `Put ${p.name} back.`);
      return h('span', { class: 'offer' }, press, free ? ` No habit${about ? ' but one about whoever has a button' : ''} takes them from there then.`
        : ` That is for eight days. With a button it would be for good, but ${some(all.map((x) => x.name))} ${all.length === BUTTONS ? 'have all three' : `have two, and ${s.soul} has taken the third along`}.`);
    }
    /** What is offered there has been read once it has stood in sight for a while. */
    let [offer, stood] = ['', 0];
    function seesOffer(life: Life, ms: number) {
      const el = who.querySelector<HTMLElement>('.sew-on');
      const of = el?.dataset.of ?? '';
      if (of !== offer) [offer, stood] = [of, ms];
      if (!el || ms - stood < READ_IN) return;
      const [id, day] = of.split(' ');
      const s = state(life);
      const p = s.people.find((x) => `p${x.id}` === id && String(x.since) === day);
      if (!p || s.sewing?.who !== p.id || s.sewing.seen >= 0) return;
      const { left, top, width, height } = el.getClientRects()[0] ?? new DOMRect();
      if (el.contains(document.elementFromPoint(left + width / 2, top + height / 2))) host.deed('offered', { who: id! });
      else stood = ms;
    }

    /** Whoever is in hand does not die under the finger, and the village has to know who that is: also of somebody who was in hand when the player came back. */
    function keepsEye(life: Life) {
      const who = tellsEye(life, late || heard ? 0 : chosen);
      if (who !== undefined) host.deed('eye', { who: who === 0 ? '' : `p${who}` });
    }

    /** Snow, each flake where it would be at this moment. */
    function snow(t: number) {
      g.fillStyle = lit < DARK ? 'rgba(170, 180, 200, 0.35)' : 'rgba(255, 250, 238, 0.85)';
      for (let i = 0; i < 70; i++) {
        const y = ((i * 131 + t * (22 + (i % 5) * 6)) % (hgt + 20)) - 10;
        const x = (i * 89 + Math.sin(t * 0.6 + i) * 14 + w) % w;
        g.fillRect(x, y, 2 + (i % 2), 2 + (i % 2));
      }
    }

    return {
      draw(life, ms) {
        if (life !== last || aside !== page.classList.contains('aside')) update(life);
        keepsEye(life);
      seesOffer(life, ms);
        const t = reduced() ? 0 : ms / 1000;
        lit = lit < 0 ? light : lit + (light - lit) * (1 - Math.exp((-3 * Math.max(0, ms - drawnAt)) / 1000));
        drawnAt = ms;
        // The ink turns at the same moment as the paper, or there would be pale letters on pale paper in between.
        stage.classList.toggle('night', lit < DARK);
        stage.closest<HTMLElement>('#game')!.classList.toggle('dark', lit < DARK);
        const { tones, cover } = paper(lit, 1 + (t ? 0.015 * Math.sin(t * 7.3) + 0.012 * Math.sin(t * 12.1 + 1) : 0));
        const css = (tone: Tone) => `rgb(${tone.join(' ')})`;
        // The light goes across once a day, so that a long one can be seen to pass.
        const { next } = life.pastimes.hamlet!;
        const day = long(life) ? DAY * SLOW : DAY;
        const x = w * (0.8 - 0.6 * Math.max(0, Math.min(1, (next - life.now) / day)));
        const sheet = g.createRadialGradient(x, hgt * 0.42, 10, x, hgt * 0.42, Math.max(w, hgt) * 0.75);
        [0, 0.55, 1].forEach((at, i) => sheet.addColorStop(at, css(tones[i]!)));
        g.fillStyle = css(BLACK);
        g.fillRect(0, 0, w, hgt);
        g.fillStyle = sheet;
        g.globalAlpha = cover;
        g.fillRect(0, 0, w, hgt);
        g.globalAlpha = 1;
        if (season(state(life).day) === 3) snow(t);
      },
      destroy() {
        watcher.disconnect();
        stage.removeEventListener('keydown', drop);
        stage.classList.remove('night', 'lanterns', 'late', 'asks', 'reads', 'low', 'bowls', 'whole', 'holds');
        stage.closest<HTMLElement>('#game')!.classList.remove('dark');
      },
    };
  },
};
