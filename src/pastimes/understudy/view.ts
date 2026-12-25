import './view.css';
import { passes } from '../../core/habits.ts';
import { isDone } from '../../core/lives.ts';
import type { Life, Lived } from '../../core/types.ts';
import { beyond } from '../../ui/beyond.ts';
import { h, reduced } from '../../ui/dom.ts';
import type { View } from '../../ui/view.ts';
import type { Mark, Op } from './curtain.ts';
import { changesOf, readingOf, together, wallWith, waysOf, type Way } from './deal.ts';
import { chainOf, clock, DRAUGHT, inTenths, sayChain, tenths, valueSaid, WENT } from './chain.ts';
import { asked, blame, burns, does, draughts, effect, glance, holds, idle, live, LONG, longest, outs, PASSING, READ, SPAN, STEP, withWay, type Blame, type Card, type Evening, type Idle } from './hour.ts';
import { actsOf, momentOf } from './goes.ts';
import { legend } from './legend.ts';
import { lines, stopsOf, type Line } from './lines.ts';
import { against, answersOf, asItWent, BEFORE, ENOUGH_OF_IT, fitsAll, ownWall, refuses } from './own.ts';
import { backsOf, doorOf, isFirstHere, isUntouched, keepable, nameOn, UNREAD, wallTonight, type Understudy } from './rules.ts';
import { pencilOf, sayPencil } from './pencil.ts';
import { ASKED, left as questionsLeft, type Question } from './self.ts';
import { doesOf, doings, FOLK, GLUE, isPlain, nameOf, pageOf, PAGES_OF, parts, PLAIN, priceOf, rings as ringsOf, shortOf, YOU, type Sat } from './sitters.ts';
import { aboutOf, foxAt, GREYS, hopeless, inTheWay, saySpot, spotIn, spotOf, toTurn, turnedBy, type Spot } from './spot.ts';
import { isSharp, lookAt, paint, type Ring } from './strip.ts';
import { fooledWith, sayGrey, sayKind, sayNoUse, sayPage, SENSE, wentBy, type Use } from './words.ts';

const state = (life: Life) => life.pastimes.understudy!.s as Understudy;
const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
const times = (n: number) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`);
/** On a strip that is lower than so many pixels no dot can be told from another. On a wide one they lie further apart. */
const lowest = (width: number) => (width < 500 ? 40 : 30);
/** What an evening is called where its name has to do in the place of its picture. */
const shortly = (name: string) => name.replace(/^In your own book: (.)/, (_, x: string) => x.toUpperCase()).replace(/, .*| of theirs$/, '').replace(/^(\d+) evenings ago$/, '$1 ago').replace(/^(An evening|Another one|A third one) from before$/, (_, x: string) => ({ 'An evening': 'Before', 'Another one': 'Before 2', 'A third one': 'Before 3' })[x]!).replace(/^(An|Another|A third) old page$/, (_, x: string) => ({ An: 'An old page', Another: 'Old page 2', 'A third': 'Old page 3' })[x]!).replace(/^From behind the clock$/, 'The clock').replace(/^The same evening by your cards$/, 'Yours');
type Sense = (typeof READ)[number];
type Part = Sense | 'when';
/** What is changed about a card, part by part. Nobody does it at all where the *when* is `none`. */
type Changes = Readonly<Partial<Record<Part, string>>>;
/** Another “when”, in a word: the card above it says all of it. */
const WHENS: Readonly<Record<string, string>> = { draught: 'a draught', door: 'at the door', smoke: 'it smokes', low: 'tallow low', brim: 'brimming', dark: 'dark' };
/** The same for a voice that reads out many of them. */
const NAMED: Readonly<Record<Sense, string>> = { wick: 'wick', wax: 'tallow', stale: 'air', force: 'draught' };
const short = (key: Sense, v: number) => (key === 'force' ? DRAUGHT[v]!.slice(2) || 'none' : key === 'stale' ? String(v) : tenths(v));
const minutes = (seconds: number) => { const n = Math.max(1, Math.round(seconds / 60)); return n === 1 ? 'a minute' : `${n} minutes`; };
const read = (night: Lived, key: string, t: number) => night.seen![`ember.${key}`]![lookAt(t)] as number;
/** Who came, in few words: two of them fit on a strip. */
const CAME: Readonly<Record<string, string>> = { gale: 'a gale', blow: 'somebody blows', tallow: 'more tallow', matches: 'matches lent' };
/** What was done on a page, and what is by the player's cards. */
const DONE: Readonly<Record<string, [there: string, here: string, would: string]>> = {
  light: ['a match was struck', 'a match is struck', 'a match would have been struck'], feed: ['it was fed', 'it is fed', 'it would have been fed'],
  shield: ['a hand went up', 'a hand goes up', 'a hand would have gone up'], trim: ['the wick was trimmed', 'the wick is trimmed', 'the wick would have been trimmed'],
};
const WHOSE = 'Next door they have your candle, and these cards of yours see to it.';
const HOW = `${WHOSE} Change one, so that it goes dark and they do not know why.`;
const DRAW = 'A ring for each time they ask this card, the big ones tonight. Draw a curtain over some of them: there it says no.';
/** The same with the card that has just been found: that one nobody tries, so there is tonight and nothing else. */
const HOW_IN_HAND = `${WHOSE} Now do to one of them what they did to yours. The card you kept is in their own hand, so they hang it up without trying it.`;
const DRAW_IN_HAND = 'A ring for each time they ask this card. Draw a curtain over some of them: there it says no.';
const RULE = 'They try a card on every evening in their book first. If it goes out once more there, or is dark for half a minute longer, they have found you out.';

/** One strip: an evening, whose wall it was lived with, and what was on it then. */
interface Strip {
  id: string;
  name: string;
  e: Evening;
  wall: Card[];
  habits?: Card[];
  /** When the card that is open was done there without being asked. */
  odd?: number[];
  /** The minute it is about, for as long as nobody has pressed another. */
  mark?: number;
  /** Nobody has shown it to the player. */
  unread?: boolean;
  /** What it is, beside its name, for whoever may be here for the first time. */
  is?: string;
  /** Another card hangs there, and what comes of it on that evening nobody has said yet: only its `noes` matter there, or `all` that it does. */
  shut?: 'noes' | 'all';
  /** Where the fox sits on it: see `spot.ts`. */
  spot?: Spot | undefined;
  looks?: boolean;
}

/** By so many evenings on which somebody has been at their cards it has been said who that is. */
const KNOWN_BY = 7;
/** On how much of their book they try a card in their own hand, by how often it has fooled them lately. */
const DOUBTED = ['nothing', 'the last evening', 'the last two evenings', 'every evening'] as const;

/** Whether a card has been opened here since the page was. A friend's save does not say that its player is another one. */
let hasOpened = false;
/** Whether anything has been done here since then. Until that is so whoever is in the middle of a story is shown the easier half of it, and told what the rings are. */
let hasDone = false;

/** What has been tried on an evening, each thing once, whatever numbers it was tried with, and which pages of their book lie open for that. It is still so when somebody has been on another page meanwhile. */
const vain = new Map<string, Set<string>>();
const lain = new Map<string, number[]>();

/** What is said of it where nothing waits here any more. */
const OVER = 'Nothing next door is waiting for you, except whoever lives there.';

export const understudyView: View = {
  ownControls: true,
  describe(life) {
    const s = state(life);
    return isFirstHere(s) && !s.own!.done ? 'An evening as it went over here, and your own cards.' : s.end === 3 ? 'The empty wall next door, and one card.'
      : s.slipped ? 'What came of it.' : s.tonight?.goal.kind === 'whose' ? 'The evening as it went next door, the evenings in their book, and the cards on their wall.' : s.tonight ? 'The evening that is coming next door, the evenings in their book, and the cards on their wall.' : 'It is still light next door.';
  },
  now(life) {
    const s = state(life);
    return s.own && !s.own.done ? 'It went out over here, and which of your own cards somebody had been at waits for you.' : s.end === 3 ? 'Next door the wall is empty, but for one card.'
      : s.slipped ? 'It is over next door for tonight, and you have not said yet that you have seen it.' : s.tonight?.goal.kind === 'whose' ? 'It is dark next door, it was not you, and they want to hear from you which card it was.' : s.tonight ? 'An evening is coming next door, and nobody has slipped a card in yet.' : 'It is still light next door.';
  },
  nothing: [
    'Nothing comes of it, on either side of the wall.',
    'Next door nobody has noticed.',
    'Next door somebody has stopped to listen. It was nothing.',
  ],
  over: OVER,
  left(life) {
    const s = state(life);
    if (s.own && !s.own.done) return 'Somebody has been at one of your own cards, and they have not said at which.';
    if (s.folk.sat) return s.folk.sat.who === YOU && s.folk.sat.open === 0 ? 'The last pages of their book are glued together, and nobody will say why.' : 'Somebody has sat with their candle, and nobody has written down who.';
    if (isDone(life, 'understudy')) return OVER;
    if (s.end > 0) return 'Something next door is done on purpose, and nobody has asked them about it.';
    return s.written > 0 ? 'They are writing cards of their own next door, and have not come to an end with it.' : 'They have your cards next door, and somebody ought to see how long that goes well.';
  },
  mount(stage, host) {
    /** The strip and the moment under the finger, and the card that is open. */
    /** The mark was moved by a key, which is exact where a finger is not. */
    let keyed = false;
    let [page, at, open] = ['', 0, 0];
    /** The evening that is drawn where there is no room to draw all of them, by the name of its strip. */
    let turned = '';
    /** The line that was touched last, and whether somebody is about to leave them alone tonight. */
    let [line, sure] = ['' as Sense | '', false];
    let changes: Changes = {};
    /** Whether the pages of others lie open, which of them, and whose, as they stand in the book. */
    let [reads, leaf, whose] = [false, 0, -1];
    /** Whether the player is looking at their own wall. */
    let mine = false;
    /** Why the last press came to nothing. */
    let refused = '';
    /** Whether what is drawn on the page is being explained. */
    let asks = false;
    /** Whether a card has been opened since somebody came to this page: whoever has not may be here for the first time. */
    let opened = false;
    const isNew = !hasOpened;
    /** Whether the page has begun with what waits on the player's own wall: only as it opens, or while there is nothing else on it. */
    let [begun, led] = [false, false];
    /** Since when tonight goes by before whoever is new here, by the clock of the page. It does so once, and a press ends it. */
    let going: { since: number; over: boolean; night: Lived } | undefined;
    /** What has gone from a card because something else on it was changed. */
    let gone = '';
    /** The card that was open last, and what was changed about each of them: it stays so until somebody takes it back. */
    let last = 0;
    /** By card: what is to be read on it that does something for tonight. It is worked out card by card, since a phone takes a while over it. */
    const useful = new Map<string, ReadonlySet<string>>();
    /** The same for what has been tried on a card and can do nothing. */
    const grey = new Map<string, ReadonlySet<string>>();
    let working = false;
    const left = new Map<string, Changes>();
    const cardOf = (s: Understudy, id: number) => (mine ? `mine ${s.here.held + s.here.past} ${id}` : reads ? `page ${s.folk.found.length} ${id}` : `${s.evenings} ${s.folk.by} ${id}`);
    /** Opens a card as it was left, and leaves the one that is open. */
    const turnTo = (s: Understudy, id: number) => { [open, changes] = [id, left.get(cardOf(s, id)) ?? {}]; [last, line] = [id > 0 ? id : last, '']; };
    const change = (s: Understudy, to: Changes) => { changes = to; if (Object.keys(to).length > 0) left.set(cardOf(s, open), to); else left.delete(cardOf(s, open)); };
    const isChanged = (s: Understudy, id: number) => left.has(cardOf(s, id)) && 'You have changed it.';
    /** What there is to know of a card, below what stands on it. A voice makes a pause between the two. */
    const noted = (...all: (string | false)[]) => { const said = all.filter(Boolean).join(' '); return said && h('small', {}, h('span', { class: 'unseen' }, '. '), said); };
    const spots = new Map<string, Spot | undefined>();
    /** The question that has just been chosen. */
    let took: Question | undefined;
    /** On which very thing the fox has come, or whatever else there is for having tried so much, and what that is: it is said once. */
    let [newsOn, news] = ['', ''];
    const triedOn = (of: string): ReadonlySet<string> => vain.get(of) ?? new Set();
    const foxOf = (s: Understudy) => ((s.told.whose ?? 0) < KNOWN_BY ? 'Something with two ears' : 'The fox');
    /** Without its number, or a curtain that is drawn on would take the news along. */
    const onCard = () => JSON.stringify([open, Object.values(changes).map((key) => aboutOf(open, key))]);
    function tried(of: string, what: string) {
      const all = vain.get(of) ?? new Set();
      const was = all.size;
      vain.set(of, all.add(what));
      const now = all.size;
      const is = foxAt(now) !== foxAt(was) ? foxAt(now) : now > GREYS && was <= GREYS ? 'greys' : '';
      if (is) [newsOn, news] = [onCard(), is];
    }
    /** Where the fox sits on an evening on which so much has been tried. */
    const foxOn = (of: string, by: string, find: () => Spot | undefined): Pick<Strip, 'spot' | 'looks'> => {
      const does = foxAt(triedOn(of).size);
      if (does === 'away') return {};
      const id = `${of} ${by}`;
      if (!spots.has(id)) spots.set(id, find());
      return { spot: spots.get(id), looks: does === 'looks' };
    };
    const newsOf = (s: Understudy, spot: Spot | undefined, page = -1, isGrey = false): string => (newsOn !== onCard() ? ''
      : news === 'sits' && spot ? `${foxOf(s)} has come in, and has sat down on ${spot.page === undefined ? 'the picture' : 'a page of their book'}.`
      : news === 'looks' && spot ? `${foxOf(s)} has begun to look at something.`
      : news === 'turns' && page >= 0 ? `${foxOf(s)} has turned over a page: ${lower(ago(s, s.book[page]!))} lies open.`
      : news === 'greys' && isGrey ? 'What you have tried here and will not do with any number is grey now.' : '');
    /** By what an evening is known while things are tried on it. */
    const evening_ = (s: Understudy) => `${s.evenings} ${s.folk.by} ${s.tonight!.seed}`;
    /** All there was to read at the ring that was pressed. */
    let pressed: (Record<Sense, number> & { at: number; where: string }) | undefined;
    let drawn = '';
    const again = () => { drawn = ''; };
    const reset = () => { asks = false; took = undefined; turned = ''; [refused, leaf, whose] = ['', 0, -1]; [page, at, open, changes, gone, line, sure] = ['', 0, 0, {}, '', '', false]; again(); };
    /** To the player's own wall. */
    const goHome = () => { reset(); [reads, mine] = [false, true]; };
    const wish = h('p', { class: 'wish' });
    const pencil = h('p', { class: 'pencil', role: 'status', hidden: true });
    pencil.innerHTML = '<svg viewBox="0 0 30 30" width="26" height="26" aria-hidden="true"><path d="M2 28h26" stroke="currentColor" stroke-dasharray="3 2"/><g><path d="m4 27 2-7 5 5z" fill="#2b2030"/><path d="m6 20 14-14 5 5-14 14z" fill="#ffb83d" stroke="#2b2030"/></g></svg><span></span>';
    const book = h('button', { class: 'sheaf', 'data-want': 'glue page', hidden: true, onclick: () => { reset(); [reads, mine] = [true, false]; } });
    const home = h('button', { class: 'sheaf own', 'data-asks': '', hidden: true, onclick: () => goHome() }, 'Your wall', h('small', {}, 'somebody was here'));
    const strips = h('div', { class: 'eves' });
    /** What each of them is called, for a screen on which only one can be drawn. */
    const names = h('div', { class: 'by-name', role: 'group', 'aria-label': 'Which evening is drawn' });
    const now = h('p', { class: 'reads', 'aria-live': 'polite' });
    const what = h('button', { class: 'what', 'aria-label': 'What the marks mean', onclick: () => { asks = !asks; again(); } }, '?');
    const meant = h('div', { class: 'meant', hidden: true, 'data-still': true });
    const wall = h('div', { class: 'papered' });
    /** Where the cards and the evening do not both fit, the cards go on below. */
    const hung = beyond(wall, () => wall.querySelectorAll('.pinned, .none, .guests'));
    let edits = () => {};
    /** What a card that is open does with a curtain: whoever draws it says where that is. */
    let hang: (part: Part, key: string) => void = () => {};
    const four = lines((k, key) => { [refused, gone, page] = ['', '', '']; hang(k, key); again(); }, (why) => { refused = why; again(); }, (k) => { line = k; again(); });
    const whens = h('div', { class: 'whens', role: 'group', 'aria-label': 'What it should wait for' });
    const said = h('div', { class: 'after', role: 'status' });
    const go = h('button', { class: 'go', hidden: true });
    const leave = h('button', { class: 'leave', hidden: true });
    const leaves = h('div', { class: 'leaves' });
    const pen = h('button', { class: 'pen', hidden: true });
    const root = h('div', { class: 'nextdoor' }, h('div', { class: 'noted' }, wish, pencil, home, book), names, strips, h('div', { class: 'told' }, now, what), meant, said, hung.el, four.el, whens, h('div', { class: 'acts' }, leave, leaves, pen, go));
    stage.append(root);
    // Not before the press is over: what is drawn anew under a finger does not get it.
    root.addEventListener('click', () => { if (going && !going.over) { going.over = true; again(); } }, true);

    const life = () => host.life();
    const deed = (key: string, args?: Record<string, string>) => { hasDone = true; host.deed(key, args); };
    const say = (...x: Parameters<NonNullable<ReturnType<typeof host.beside>>['say']>) => host.beside()!.say(...x);
    const button = (label: string, act: () => void, more: Record<string, unknown> = {}) => h('button', { 'data-key': label, ...more, onclick: () => { [refused, gone] = ['', '']; act(); again(); } }, label);
    /** One that can do nothing just now says why when it is pressed. */
    const unless = (why: string | false, label: string, act: () => void, more: Record<string, unknown> = {}) => button(label, () => { if (why) refused = why; else act(); }, { ...more, ...(why && { 'aria-disabled': 'true' }) });
    /** The two at the lower edge stay where they are, and change what they do. */
    const set = (one: HTMLButtonElement, label: string, act: () => void, why: string | false = false, small = '') => {
      one.hidden = false;
      one.classList.remove('easier');
      one.replaceChildren(label, ...(small ? [h('small', {}, small)] : []));
      one.setAttribute('aria-disabled', String(!!why));
      one.onclick = () => { [refused, gone] = [why || '', '']; if (!why) act(); again(); };
    };
    /** Of several that are only old each has a name of its own. */
    const nth = (all: readonly Evening[], e: Evening, say: string) => `${['An', 'Another', 'A third'][all.indexOf(e)] ?? 'An'} ${say}`;
    const FROM_BEFORE = ['An evening from before', 'Another one from before', 'A third one from before'];
    /** The same of the player's own book, in which what was before anybody came has no date. */
    const inBook = (s: Understudy, book: readonly Evening[], e: Evening) => (e.n < BEFORE ? FROM_BEFORE[book.filter((y) => y.n < BEFORE).indexOf(e)] ?? FROM_BEFORE[0]! : ago(s, e));
    const ago = (s: Understudy, e: Evening) => { if (e.n === UNREAD) return 'From behind the clock'; if (e.n < 0 && s.folk.by) return nth(s.book.filter((x) => x.n < 0 && x.n !== UNREAD), e, 'old page'); const n = s.evenings - e.n; return n === 0 ? 'Tonight' : n === 1 ? 'Yesterday' : `${n} evenings ago`; };
    const lower = (x: string) => x[0]!.toLowerCase() + x.slice(1);
    const who = (e: Evening) => e.sent.map((v) => `${CAME[v.what]} at ${clock(v.at)}`).join(', ');
    const cardSaid = (c: Card) => [say(c.when), ...c.ifs.map((x) => say(x)), c.dos.map((d) => say(d)).join(' and ')].join(', ');

    /** How long somebody takes to go by. */
    const spanSaid = (t: number) => `${clock(t)} to ${clock(t + PASSING)}`;
    const wanted = ({ goal: { kind, at: t, to } }: Evening): string => ({
      dark: 'Have it dark next door for two minutes tonight, whenever you like.',
      seen: `Somebody passes from ${spanSaid(t)}. Have their candle go out in that time.`,
      stay: `Somebody sits across the yard from ${clock(t)} to ${clock(to)}. Have it dark all that time.`,
      two: `Two pass. Have it dark for the one from ${spanSaid(t)}, and burning for the one from ${spanSaid(to)}.`,
      burn: `Somebody passes from ${spanSaid(t)}, and it would be out. Have it burn for them, just this once.`,
      both: 'Have it dark for two minutes. One card will hardly do it tonight. You may change two.',
      reach: 'Have it dark for two minutes. Only one of the cards is within reach.',
      page: 'Have it dark for two minutes. There is a page in their book that nobody has shown you.',
      whose: 'It is dark next door, and it was not you. Which card has somebody been at?',
    })[kind];

    /** What happened at the card that gave way. It need not be the one that was changed (`changed`, which is `whose`), so it is called by what it does. */
    function words(on: readonly Card[], b: Blame, changed: readonly number[], whose: string): string {
      const [id, card] = b.finger.split('.').map(Number) as [number, number];
      const c = on.find((x) => x.id === id);
      const t = clock(b.at);
      switch (b.why) {
        case 'refused': return `At ${t} ${lower(say(c!.when)).replace(/^when /, '')}, and ${SENSE[b.key!]} is ${valueSaid(b.key!, b.saw as number)}. ${nameOn(on, id, changed, whose)} says: ${say(c!.ifs[card - 1]!)}.`;
        case 'early': return `At ${t} the hand went up, and was gone when the draught arrived.`;
        case 'full': return `At ${t} there was a hand round it already, and it let go too soon.`;
        case 'air': return `By ${t} there was no air left in the hand.`;
        case 'empty': return `At ${t} a match was struck over an empty dish.`;
        case 'lent': return `At ${t} it was out, and there was no match in the house.`;
        case 'drown': return `At ${t} there was more tallow in the dish than a flame can stand in.`;
        case 'out': return `At ${t} it went out.`;
        case 'late': return `At ${t} it was fed, and that was not enough.`;
        case 'nobody': return `At ${t} ${lower(say({ p: 'ember', key: b.key! })).replace(/^when /, '')}, and nobody does anything.`;
      }
    }

    /** What there is to say of how it came to that. In `brief` what only follows from the card that gave way is left out: what is to be chosen needs the room. */
    const came = (was: Lived, night: Lived, wall: readonly Card[], on: readonly Card[], changed: readonly number[], why: readonly Blame[], whose: string, brief: boolean): string[] => {
      const x = chainOf(was, night, wall, on, changed, why);
      return x ? sayChain(on, night, x, changed, whose, say) : why.slice(0, brief ? 1 : 2).map((b) => words(on, b, changed, whose));
    };

    /** What kept a change from coming to anything. */
    function because({ why, n }: Idle): string {
      switch (why) {
        case 'flame': return `the flame is strong enough for ${DRAUGHT[n!]}`;
        case 'hand': return 'there is a hand round it all the same';
        case 'dark': return 'it is out by then';
        case 'lent': return 'there is no match to strike';
        case 'same': return 'it goes out all the same';
        case 'over': return 'the evening is over before the draught arrives';
        case 'fed': return `the tallow lasts until it is fed at ${clock(n!)}`;
        case 'unfed': return 'the tallow lasts without it';
        case 'smoke': return `it smokes${n === undefined ? '' : ` until ${clock(n)}`}, and only eats faster`;
        case 'air': return 'the air in the hand lasts';
        case 'room': return 'the dish has room for it';
        case 'wick': return 'there is wick enough';
        case undefined: return '';
      }
    }

    /** What the changed card does to an evening when that is not what is wanted, and what keeps it from doing more. */
    function preview(e: Evening, was: Lived, night: Lived, h: Card, next: Card): string {
      const did = effect(was, night);
      if (does(e.goal, did)) return '';
      const [a, b] = did.spans.toSorted((p, q) => q[1] - q[0] - (p[1] - p[0]))[0] ?? [0, 0];
      const [out] = did.outs;
      const { kind, at: when, to } = e.goal;
      if (kind === 'burn') return `It is ${did.lit.length === 0 ? 'no lighter for that' : `light from ${clock(did.lit[0]![0])}`}, and out at ${clock(when)} all the same.`;
      if (b > a) return `Dark from ${clock(a)} to ${clock(b)}${longest(did) * STEP < 120 && !['seen', 'two'].includes(kind) ? '. That is not long enough.' : kind === 'seen' ? `, and burning at ${clock(when)}.` : '. That is not what is wanted.'}`;
      if (out !== undefined) return `It goes out at ${clock(out)}${WENT[night.wrongs.find((t) => t.at - night.from === out)!.kind] ?? ''}, and a match is struck at once. ${kind === 'seen' ? 'Nobody is passing then.' : kind === 'both' ? 'The match is another card.' : 'A match mends everything.'}`;
      const all = idle(was, night, h, next);
      const [first, second] = all;
      if (!first) return h.when.key === next.when.key ? 'It never says no tonight. Nothing would come of it.' : 'Nothing is any different with it tonight.';
      const reasons = all.map(because);
      // Where they are not the same, what counts is the last before somebody has passed.
      const i = to === 0 ? 0 : Math.max(0, all.findLastIndex((x) => x.at < to));
      const reason = reasons[i] && `: ${reasons.every((x) => x === reasons[i]) ? '' : `at ${clock(all[i]!.at)} `}${reasons[i]}`;
      const times = `at ${clock(first.at)}${!second ? '' : all.length > 2 ? ' and after that' : ` and at ${clock(second.at)}`}`;
      return `It ${{ no: 'says no', left: 'does nothing', more: 'does something more' }[first.how]} ${times}, and nothing comes of it${reason}.`;
    }

    /** Where an evening of theirs would show a card up, if it would. */
    function shows(was: Lived, night: Lived): string | undefined {
      if (holds(was, night)) return undefined;
      const { spans, outs: gone } = effect(was, night);
      const [a, b] = spans.toSorted((p, q) => q[1] - q[0] - (p[1] - p[0]))[0] ?? [0, 0];
      return b - a >= LONG * STEP ? `dark from ${clock(a)} to ${clock(b)}` : `goes out at ${clock(gone[0]!)}`;
    }

    /** Where the strips would be too low to be read one of them is drawn, and the others are their names, each with how many noes there are on it. The last that was pressed, by its name or in its picture, is the one. */
    function fold() {
      const all = [...strips.children] as HTMLElement[];
      root.classList.remove('folded-eves', 'scant');
      for (const el of all) el.classList.remove('turned');
      const low = all.length > 1 && all.some((el) => { const { clientHeight, clientWidth } = el.querySelector('canvas')!; return clientWidth > 0 && clientHeight < lowest(clientWidth); });
      root.classList.toggle('folded-eves', low);
      if (low) byName(all);
      root.classList.toggle('scant', all.length > 0 && root.scrollHeight > root.clientHeight + 1);
      hung.look();
    }
    function byName(all: readonly HTMLElement[]) {
      // With a card on their wall tonight is only drawn as it would be with that.
      const of = all.filter((_, i) => i > 0 || !all[1]!.classList.contains('mine'));
      if (page) turned = page;
      const now = of.find((el) => el.dataset.id === turned) ?? of[0]!;
      now.classList.add('turned');
      const held = [...names.children].indexOf(document.activeElement!);
      // One alone has nothing to be chosen from.
      names.replaceChildren(...(of.length < 2 ? [] : of).map((el) => h('button', { class: ['found', 'asks', 'older', 'sat-on'].filter((x) => el.classList.contains(x)).join(' '), 'aria-pressed': String(el === now), 'aria-label': `${el.querySelector('b')!.textContent}${el.dataset.noes === '0' ? '' : `, no ${times(Number(el.dataset.noes))}`}${el.querySelector('.shown')!.textContent && `, ${el.querySelector('.shown')!.textContent!.trim()}`}${el.querySelector('.sits')!.textContent && `, ${el.querySelector('.sits')!.textContent!.trim()}`}`, onclick: () => { [turned, page] = [el.dataset.id!, '']; again(); } },
        shortly(el.querySelector('b')!.textContent!), (el.dataset.noes !== '0' || el.classList.contains('asks')) && h('i', {}, `${el.dataset.noes === '0' ? '' : el.dataset.noes}${el.classList.contains('asks') ? '?' : ''}`))));
      if (held >= 0) (names.children[held] as HTMLElement | undefined)?.focus({ preventScroll: true });
    }

    /** Lays the strips out and draws them. `about` is the habit whose rings are shown, and `sense` what is written at each. */
    function lay(s: Understudy, list: Strip[], about: (x: Strip) => Card | undefined, sense: Sense | undefined, no: (x: Strip, saw: Record<string, number>) => boolean | 'would' | undefined) {
      const beside = host.beside()!;
      const print = JSON.stringify([s.evenings, list.map(({ id, name, e, is }) => [id, name, e.seed, e.sent, is])]);
      if (strips.dataset.of !== print) {
        strips.dataset.of = print;
        strips.replaceChildren(...list.map((x, i) => {
          const canvas = h('canvas', { tabindex: '0', role: 'img', 'aria-label': `${x.name}. Arrow keys read it.` });
          const point = (ev: PointerEvent) => {
            const box = canvas.getBoundingClientRect();
            [keyed, refused] = [false, ''];
            [page, at] = [x.id, Math.max(STEP, Math.min(SPAN - STEP, Math.round((((ev.clientX - box.left) / box.width) * SPAN) / STEP) * STEP))];
            again();
          };
          canvas.addEventListener('pointerdown', point);
          canvas.addEventListener('pointermove', (ev) => { if (ev.buttons) point(ev); });
          canvas.addEventListener('keydown', (ev) => {
            const by = { ArrowLeft: -STEP, ArrowRight: STEP, PageUp: -60, PageDown: 60 }[ev.key];
            if (!by) return;
            ev.preventDefault();
            [keyed, refused] = [true, ''];
            [page, at] = [x.id, Math.max(STEP, Math.min(SPAN - STEP, (page === x.id ? at : 0) + by))];
            again();
          });
          return h('div', { 'data-id': x.id, class: `eve${i === 0 ? ' tonight' : ''}${x.id === 'mine' || x.id === 'is' ? ' mine' : ''}${x.id.startsWith('book') ? ' older' : ''}` }, h('span', {}, h('b', {}, x.name), x.is ? h('i', {}, ` ${x.is}`) : '', h('em', { class: 'shown' }), h('small', { class: 'sits' }), (x.habits && list[0]!.id !== 'tonight') || !who(x.e) ? '' : ` ${who(x.e)}`), canvas, h('p', { class: 'unseen' }));
        }));
      }
      let told = '';
      pressed = undefined;
      list.forEach((x, i) => {
        const night = live(beside, x.e, x.wall, x.habits);
        const card = about(x);
        const rings = card ? asked(night, card).map((d): Ring & { saw: typeof d } => { const is = no(x, d as unknown as Record<string, number>); return { at: d.at, saw: d, no: is === true, ...(is === 'would' && { would: true }), ...(is === undefined && { idle: true }), ...(sense && { say: short(sense, d[sense]) }) }; }) : [];
        // Only a no has its number: what a card said yes to is not what matters.
        for (const r of rings) if (!r.no) delete r.say;
        const all: Ring[] = [...rings, ...(x.odd ?? []).map((t): Ring => ({ at: t, no: false, odd: true }))];
        let cursor = x.mark;
        if (page === x.id && x.unread) told = 'Nobody has shown you this one. What one hears through the wall is when there was a draught, and who came.';
        else if (page === x.id && at > 0) {
          const near = rings.toSorted((a, b) => Math.abs(a.at - at) - Math.abs(b.at - at))[0];
          const snap = near && Math.abs(near.at - at) <= (keyed ? STEP / 2 : 60) ? near : undefined;
          cursor = snap?.at ?? at;
          pressed = snap && { ...snap.saw, where: `${x.name}, ${clock(cursor)}` };
          // Whoever comes finds things as they were just before.
          const t = cursor - STEP * (x.e.sent.some((v) => v.at === cursor) ? 2 : 1);
          const v = snap?.saw ?? { wick: read(night, 'wick', t), wax: read(night, 'wax', t), stale: read(night, 'stale', t), force: read(night, 'force', t) };
          const out = !burns(night, cursor, cursor + STEP);
          const comes = draughts(night).find((d) => Math.abs(d.at - cursor!) <= 20);
          const there = [comes && `${DRAUGHT[comes.force]} arrives`, read(night, 'hand', t) as unknown === 'up' && 'a hand is round the flame', read(night, 'lent', t) as unknown === 'lent' && 'no match in the house'].filter(Boolean).map((q) => `. ${cap(String(q))}`).join('');
          told = `${x.name}, ${clock(cursor)}${snap ? `, ${lower(say(card!.when))}` : ''}: wick ${inTenths(v.wick)}, tallow ${inTenths(v.wax)}, air ${v.stale} old, last draught ${DRAUGHT[v.force] || 'none'}${out ? ', out' : ''}${there}`;
        }
        const box = strips.children[i] as HTMLElement;
        const found = x.id.startsWith('book') && x.habits && !x.unread ? shows(live(beside, x.e, x.wall), night) : undefined;
        // Of a page that nobody has read nobody knows that much.
        const noes = x.unread ? 0 : rings.filter((d) => d.no || d.would).length;
        const page_ = x.id.startsWith('book') && (x.habits || x.shut) ? sayPage({ found, shut: x.unread ? 'all' : x.shut, noes, times: times(noes) }) : undefined;
        box.querySelector('.shown')!.textContent = page_?.say ? ` ${page_.say}` : '';
        box.classList.toggle('found', !!found);
        box.classList.toggle('asks', !!page_?.asks);
        box.classList.toggle('sat-on', !!x.spot);
        box.dataset.noes = String(noes);
        box.querySelector('.sits')!.textContent = x.spot ? ` ${saySpot(x.spot, foxOf(s), clock(x.spot.at), !!x.looks)}` : '';
        paint(box.querySelector('canvas')!, night, x.e, all, cursor, i === 0 || x.id === 'mine', { spot: x.spot, looks: !!x.looks, shown: found ? effect(live(beside, x.e, x.wall), night) : undefined, unread: x.unread });
        if (x.unread) { box.querySelector('.unseen')!.textContent = 'Nobody has shown you this one.'; return; }
        const gone = outs(night);
        box.querySelector('.unseen')!.textContent = `${gone.length === 0 ? 'It never goes out.' : `It goes out at ${gone.map(clock).join(', ')}.`} ${all.map((r) => `${clock(r.at)}: ${r.odd ? 'done, and not asked' : r.say ?? ('saw' in r ? READ.map((k) => `${NAMED[k]} ${short(k, (r.saw as Record<Sense, number>)[k])}`).join(', ') : 'asked')}${r.no ? ', no' : r.would ? ', it would have said no' : r.idle ? ', it could not' : ''}`).join('. ')}`;
      });
      return told;
    }

    /** One card with its four lines, and what it could wait for instead. `known` says what is in the way of a change, `marks` what there is to see, `use` what of it does anything tonight, and `pick` changes a part of it, or takes that back. */
    function editor(chosen: Card, ways: readonly Way[], now: Card, known: (w: Way) => string | false, marks: { of: readonly Omit<Mark, 'v'>[]; saw: readonly Record<Sense, number>[]; lanes: number }, use: ReadonlySet<string> | undefined, pick: (part: Part, key: string) => void, more: HTMLElement[] = []) {
      hang = pick;
      edits();
      const lineOf = (k: Sense): Line => {
        const stops = stopsOf(chosen, k, ways, known);
        const hangs = (op: Op) => stops[op].find((x) => x.key !== '' && x.key === changes[k])?.key ?? '';
        const cut = now.ifs.find((c) => c.key === k);
        return {
          marks: marks.of.map((m, i) => ({ ...m, v: marks.saw[i]![k] })), stops, hangs: { atLeast: hangs('atLeast'), under: hangs('under') },
          says: cut ? say(cut) : '', pale: !!use && !use.has(k), read: pressed ? short(k, pressed[k]) : '',
        };
      };
      /** What the card asks already can be struck out where it stands, and the same press has it back. */
      const struck = (c: Card['ifs'][number], i: number) => {
        const is = now.ifs.find((x) => x.key === c.key);
        const drop = ways.find((w) => w.card === i + 1 && w.key.startsWith('-'));
        const words = !is ? h('s', {}, say(c)) : JSON.stringify(is) === JSON.stringify(c) ? h('span', {}, say(is)) : h('mark', {}, say(is));
        return drop ? h('button', { class: 'asks', 'data-key': `if${i}`, 'aria-label': `${is ? 'Strike out' : 'Put back'}: ${say(c)}`, onclick: () => { const why = is && known(drop); [refused, gone, page] = [why || '', '', '']; if (!why) pick(c.key as Part, is ? drop.key : ''); again(); } }, words) : words;
      };
      const moved = READ.find((k) => changes[k]?.includes('.'));
      wall.replaceChildren(h('div', { class: 'pinned open' }, h('p', {}, h(now.when.key === chosen.when.key ? 'span' : 'mark', {}, say(now.when)), ', ', ...chosen.ifs.flatMap((c, i) => [struck(c, i), ', ']), ...now.ifs.filter((c) => !chosen.ifs.some((x) => x.key === c.key)).flatMap((c) => [h('mark', {}, say(c)), ', ']), now.dos.map((d) => say(d)).join(' and ')),
        ...(moved ? [button('−', () => four.nudge(moved, -1), { class: 'step', 'data-key': 'less', 'aria-label': 'less' }), button('+', () => four.nudge(moved, 1), { class: 'step', 'data-key': 'more', 'aria-label': 'more' })] : [])));
      const mine = ways.find((w) => w.card === 0 && w.key === changes.when);
      // What is chosen already is taken back by the same press.
      whens.replaceChildren(...ways.filter((w) => w.card === 0).map((w) => unless(known(w), WHENS[w.draft.when.key] ?? lower(say(w.draft.when)), () => pick('when', w === mine ? '' : w.key), { 'aria-label': say(w.draft.when), 'aria-pressed': String(w === mine), ...(use && !use.has(w.key) && { class: 'pale', 'aria-description': 'It is of no use tonight' }) })), ...more);
      four.draw(Object.fromEntries(READ.map((k) => [k, lineOf(k)])) as Record<Sense, Line>, marks.lanes);
    }
    /** What a card saw on each of these evenings, for its lines. */
    function saw(list: readonly Strip[], card: Card, no: (x: Strip, saw: Record<string, number>) => boolean | undefined) {
      const beside = host.beside()!;
      const all = list.flatMap((x, lane) => (x.unread ? [] : asked(live(beside, x.e, x.wall, x.habits), card).map((d) => ({ lane, d, is: no(x, d as unknown as Record<string, number>), lit: page === x.id && !!pressed && pressed.at === d.at }))));
      return { of: all.map(({ lane, is, lit }) => ({ lane, no: !!is, lit, ...(is === undefined && { idle: true as const }) })), saw: all.map(({ d }) => d), lanes: list.length };
    }

    /** What is changed on their wall tonight: on the card that is open, or on two of them where it takes two. */
    const tries = (s: Understudy, both: boolean): { id: number; key: string }[] => s.wall.flatMap(({ id }) => {
      const [key] = id === open ? Object.values(changes) : both ? Object.values(left.get(cardOf(s, id)) ?? {}) : [];
      return key ? [{ id, key }] : [];
    });
    /** By what it is remembered: the evening, the wall, on how much of their book a card would be tried, and what has been tried on this one, or is changed on the others where it takes two. */
    const usedBy = (s: Understudy, tonight: Evening, c: Card): string => JSON.stringify([tonight, s.unread, s.pens, s.doubt, s.wall, c.id, tonight.goal.kind === 'both' ? tries(s, true).filter((x) => x.id !== c.id) : [...triedFor(s, c)]]);
    /** What has been tried on a card, once that is enough to be told what of it can never do. What goes with a second card is another matter. */
    const triedFor = (s: Understudy, c: Card): ReadonlySet<string> => { const all = triedOn(evening_(s)); return new Set(all.size > GREYS && s.tonight!.goal.kind !== 'both' ? [...all].filter((x) => x.startsWith(`${c.id} `)) : []); };
    /** Which of that does nothing with whatever number: on tonight, or on an evening of theirs that the player knows. */
    const vainOn = (s: Understudy, tonight: Evening, c: Card): ReadonlySet<string> => {
      const id = usedBy(s, tonight, c);
      const all = grey.get(id) ?? hopeless(host.beside()!, tonight, inTheWay(s), s.wall, c, triedFor(s, c));
      if (grey.size > 60) grey.clear();
      grey.set(id, all);
      return all;
    };
    /** What is to be read on a card that does something for tonight. Where it takes two, that is what puts it out at all, and then what goes with the one that has been changed. */
    function use(s: Understudy, tonight: Evening, c: Card): ReadonlySet<string> {
      const { goal } = tonight;
      if (goal.only !== undefined && goal.only !== c.id) return new Set();
      const others = goal.kind === 'both' ? tries(s, true).filter((x) => x.id !== c.id) : [];
      const id = usedBy(s, tonight, c);
      const has = useful.get(id);
      if (has) return has;
      const beside = host.beside()!;
      const was = live(beside, tonight, s.wall);
      const base = others.reduce<Card[]>((on, x) => wallWith(beside, tonight, on, x.id, x.key) ?? on, s.wall);
      const from = live(beside, tonight, s.wall, base);
      const vain_ = vainOn(s, tonight, c);
      const all = new Set(waysOf(beside, tonight, s.wall, c).filter((w) => {
        if (s.known.some((k) => k.id === c.id && k.kind === w.kind) || (w.card === 0 && isFirst(s)) || vain_.has(aboutOf(c.id, w.key))) return false;
        const did = effect(was, glance(beside, tonight, s.wall, withWay(base, c.id, w.draft), from, base));
        return does(goal, did) || (goal.kind === 'both' && others.length === 0 && did.outs.length > 0);
      }).map((w) => (w.card === 0 ? w.key : readingOf(w.key, c))));
      if (useful.size > 60) useful.clear();
      useful.set(id, all);
      return all;
    }

    /** On the very first evening there is a number that stands out, and nobody is asked to look at more than the lines on which it does. */
    const isFirst = (s: Understudy) => s.evenings === 0 && s.tonight!.goal.kind === 'dark' && s.open.some((a) => !a.key.includes('>'));
    /** Tonight goes by, or stands where it has been pressed: the candle on its strip, and on the wall the card that is at it. `fresh` is right after the page was drawn. */
    function goBy(s: Understudy, ms: number, fresh: boolean) {
      const home = root.dataset.is === 'mine' && isFirstHere(s) ? s.own! : undefined;
      if (!home && (root.dataset.is !== 'before' || s.tonight!.goal.kind === 'whose')) return;
      const canvas = strips.querySelector<HTMLCanvasElement>('.tonight canvas');
      if (!canvas?.clientWidth || !isSharp(canvas)) return;
      if (!isNew || s.end > 0) return;
      const e = home?.e ?? s.tonight!;
      const lived = () => (home ? live(host.beside()!, e, home.wall, asItWent(host.beside()!, home)) : live(host.beside()!, e, s.wall));
      if (!opened) going ??= { since: ms, over: false, night: lived() };
      if (going && page) going.over = true;
      const goes = !!going && !going.over;
      if (!goes && !(fresh && page === 'tonight')) return;
      const night = goes ? going!.night : lived();
      const acts = actsOf(night);
      const now = goes ? momentOf(acts, Math.max(0, ms - going!.since), reduced()) : { t: at, h: acts.findLast((x) => x.at <= at && x.at > at - 30)?.h ?? 0, done: true };
      if (!now) going!.over = true;
      paint(canvas, night, e, [], goes ? undefined : at, true, { goes: now, mist: goes });
      for (const el of wall.querySelectorAll<HTMLElement>('.pinned')) el.classList.toggle('at-it', el.dataset.key === `card${now?.h}`);
    }

    /** The evening that is coming next door, and one card of theirs. */
    function before(s: Understudy, tonight: Evening) {
      const beside = host.beside()!;
      const { kind, only } = tonight.goal;
      const [both, whose] = [kind === 'both', kind === 'whose'];
      /** The first evening goes to the card in their hand, which they do not try: their book has nothing to say to it, and is not there yet. */
      const inHand_ = s.evenings === 0 && s.pens > 0 && s.doubt === 0 && kind === 'dark';
      const chosen = s.wall.find((c) => c.id === open);
      const ways = chosen && !whose ? waysOf(beside, tonight, s.wall, chosen) : [];
      const mine = tries(s, both);
      const habits = whose ? wallWith(beside, tonight, s.wall, s.open[0]!.id, s.open[0]!.key)! : mine.length > 0 ? mine.reduce<Card[]>((on, x) => wallWith(beside, tonight, on, x.id, x.key) ?? on, s.wall) : undefined;
      const known = (w: Way) => s.known.some((k) => k.id === open && k.kind === w.kind);
      const guest = s.folk.by && nameOf(s.folk.found.find((f) => f.who === s.folk.by)!);
      const idle = host.life().habits.some((x) => { const call = x.calls.at(-1); return x.on && x.when.p === 'understudy' && x.when.key === 'evening' && x.dos.some((d) => d.key === 'slip' || d.key === 'point') && !!call && call.at >= s.asked && call.card > x.ifs.length; });
      const name = guest ? `Tonight, with ${guest}` : 'Tonight';
      const mineToo = !whose && habits;
      const of = evening_(s);
      const lies = lain.get(of) ?? [];
      /** What comes of a card on an evening of their book is seen on those that lie open. Of the others there is only what the card would have said. */
      const isShown = (i: number) => s.peeks > 0 || s.shown.includes(i) || lies.includes(i);
      const isUnread = (e: Evening) => s.unread && e.n === UNREAD;
      const [was, night] = [live(beside, tonight, s.wall), habits && live(beside, tonight, s.wall, habits)];
      const wrong = mineToo && night ? preview(tonight, was, night, chosen ?? s.wall.find((c) => c.id === mine[0]!.id)!, habits.find((c) => c.id === (chosen?.id ?? mine[0]!.id))!) : '';
      if (mineToo) for (const x of mine) tried(of, aboutOf(x.id, x.key));
      const fox = whose ? {} : foxOn(of, both ? mine.map((x) => x.id).join() : '', () => {
        const [a] = s.none ? s.open : s.open.toSorted((x, y) => x.nays - y.nays);
        return a && (s.none ? spotIn(beside, s.book, tonight, s.wall, a.id, a.key) : spotOf(beside, tonight, s.wall, a.id, a.key, mine.map((x) => x.id)));
      });
      if (!whose && !inHand_ && turnedBy(triedOn(of).size) > lies.length) {
        const next = toTurn(s, isShown, (e) => !!habits && !holds(live(beside, e, s.wall), live(beside, e, s.wall, habits)), fox.spot?.page);
        if (next !== undefined) {
          lies.push(next);
          lain.set(of, lies);
          [newsOn, news] = [onCard(), 'turns'];
        }
      }
      /** Whether more than its noes is another matter on their evenings. */
      const isOther = mine.some((x) => !x.key.startsWith('0'));
      const list: Strip[] = [{ id: 'tonight', name, e: tonight, wall: s.wall, ...(fox.spot?.page === undefined && fox), ...(whose && { habits: habits! }), ...(isNew && s.end === 0 && { is: 'next door' }) }, ...(mineToo ? [{ id: 'mine', name: `Tonight, with your card${mine.length > 1 ? 's' : ''}`, e: tonight, wall: s.wall, habits, ...(fox.spot?.page === undefined && fox) }] : []),
        ...(inHand_ ? [] : s.book).map((e, i): Strip => ({ id: `book${i}`, name: ago(s, e), e, wall: s.wall, ...(mineToo && (isShown(i) ? { habits } : { shut: isOther ? 'all' as const : 'noes' as const })), ...(fox.spot?.page === i && fox), ...(isUnread(e) && { unread: true }), ...(isNew && s.end === 0 && i === s.book.length - 1 && { is: 'in their book: they try cards on it' }) })).reverse()];
      const card = (x: Strip) => (whose ? s.wall : x.habits ?? (x.id === 'tonight' ? undefined : habits) ?? x.wall).find((c) => c.id === open);
      const no = (x: Strip, d: Record<string, number>) => !whose && !card(x)!.ifs.every((c) => passes(c, d[c.key]!));
      wish.textContent = wanted(tonight);
      const told = lay(s, list, card, undefined, no);
      const found = mineToo && !inHand_ ? s.book.flatMap((e, i) => { const is = isUnread(e) || !isShown(i) ? undefined : shows(live(beside, e, s.wall), live(beside, e, s.wall, habits)); return is ? [`${ago(s, e)} would show it: it would have ${is.replace(/^dark/, 'been dark').replace(/^goes/, 'gone')}.`] : []; }) : [];
      /** What there is to be thought about: how often it would say no on the evenings of which they see first what comes of it. */
      const unseen = () => {
        const changed = mine.map((x) => habits!.find((c) => c.id === x.id)!);
        if (changed.some((c) => { const was = s.wall.find((x) => x.id === c.id)!; return c.when.key !== was.when.key || c.ifs.length < was.ifs.length; })) return '. On their evenings it does something else as well, and whether that shows they find out first.';
        const theirs = s.unread ? 'the evenings that you know' : 'their evenings';
        const noes = s.book.flatMap((e) => (isUnread(e) ? [] : changed.map((c) => { const was = s.wall.find((x) => x.id === c.id)!; return asked(live(beside, e, s.wall), c).filter((saw) => refuses(c, saw) && !refuses(was, saw)).length; }))).reduce((a, b) => a + b, 0);
        return noes === 0 ? `, and on ${theirs} it never says no.` : `. On ${theirs} it says no ${noes === 1 ? 'once' : noes === 2 ? 'twice' : `${noes} times`} as well. They try it there first: if it goes out for that on any of them, you are found out.`;
      };
      const tricks = (id: number) => s.known.filter((k) => k.id === id).map((k) => k.kind);
      /** What is refused, and what about the same thing is not. */
      const knownSaid = (w: Way) => {
        const about = (x: Way) => readingOf(x.key, chosen!);
        const free = [...new Set(ways.filter((x) => !known(x) && about(x) === about(w)).map((x) => sayKind(x.kind)))];
        const others = [...new Set(ways.filter((x) => !known(x) && about(x) !== 'when' && about(x) !== about(w) && uses!.has(about(x))).map((x) => SENSE[about(x)]))];
        return `They know that one: this card has fooled them ${fooledWith([w.kind])}. ${free.length > 0 && about(w) !== 'when' ? `${cap(free.join(', or '))}: that would be news to them.` : others.length > 0 ? `There is something about ${others.join(' and ')} that they do not know.` : ways.some((x) => x.card === 0 && !known(x) && uses!.has(x.key)) ? 'It could wait for something else.' : 'It will have to be another card.'}`;
      };
      const uses = chosen && !whose ? use(s, tonight, chosen) : undefined;
      const vain_ = chosen && !whose ? vainOn(s, tonight, chosen) : undefined;
      /** What hangs there will not do with any other number either, and whether another one would if it were not for their book. */
      const about = mine.filter(({ id, key }) => id === open && key.includes('.')).map(({ id, key }) => aboutOf(id, key)).find((x) => vain_?.has(x));
      const isVain = about !== undefined;
      const nor = () => (!isVain ? '' : wrong && hopeless(beside, tonight, [], s.wall, chosen!, new Set([about])).size === 0 ? ' It does with another number, and then one of their evenings shows it.' : ' Nor will it do with any other number.');
      const own = mine.some((x) => x.id === open);
      const pale = uses ? READ.filter((k) => !uses.has(k)).length : 0;
      const use_: Use = { pale, where: both && mine.length > 0 && !own ? 'beside' : both ? 'out' : 'tonight', known: tricks(open).length > 0, tried: !!vain_?.size };
      const nothing = uses && line && !uses.has(line) && !changes[line];
      const comes = () => (wrong || found.at(-1) ? `${wrong || found.at(-1)}${nor()}` : inHand_ ? 'That does it tonight, and nobody will try it first.' : isVain ? 'That does it tonight. But whatever number stands there, one of their evenings shows it.' : `That does it tonight${s.book.every((e, i) => isShown(i) || isUnread(e)) ? `, and no evening ${s.unread ? 'that you know' : 'of theirs'} shows it.` : unseen()}`);
      const fresh = newsOf(s, fox.spot, lies.at(-1), !!vain_?.size);
      // On the second of two cards what is grey there comes before what the first one does.
      const text = refused ? refused : mine.length > 0 && !told && (!chosen || own || (pale === 0 && !nothing)) ? comes()
        : told || (chosen && whose ? 'A ring for each time this card is asked. What was done then is in the picture.' : nothing ? sayNoUse(`Whatever this card asks about ${SENSE[line as Sense]}, it`, use_)
        : chosen ? uses!.size === 0 ? sayNoUse('Whatever this card asks, it', use_) : sayGrey(mine.length > 0 ? comes() : inHand_ ? DRAW_IN_HAND : use_.known && hasDone ? `This card has fooled them already, ${fooledWith(tricks(open))}. They know that.` : DRAW, use_)
        : idle ? 'Your habit has looked through tonight, and seen nothing of the kind it looks for.' : whose ? 'One of them did not do tonight what stands on it. Press a card to see when it was asked.' : s.fresh > 0 && (opened || !isNew) ? 'With the new card on their wall, the evenings in their book go otherwise, too.' : inHand_ ? HOW_IN_HAND : opened ? RULE : both || kind === 'burn' ? WHOSE : HOW);
      now.replaceChildren(gone && `${gone} `, text, fresh && ` ${fresh}`, ...(told && told !== text ? [h('span', { class: 'unseen' }, ` ${told}`)] : []));
      said.replaceChildren();
      if (s.folk.by === YOU && chosen && !whose && !sure) {
        const is = pencilOf(s, beside, mine, open);
        pencil.hidden = false;
        pencil.dataset.is = is;
        pencil.lastElementChild!.textContent = sayPencil(is, open);
      }
      if (sure) {
        wish.textContent = 'Leave them alone tonight?';
        now.textContent = 'If one of the cards would have done it, you are told which. The evening is over either way.';
        wall.replaceChildren();
        set(leave, '‹ Not yet', () => { sure = false; });
        return set(go, 'Leave them alone', () => { deed('leave'); reset(); });
      }
      if (!chosen) {
        wall.replaceChildren(...s.wall.map((c) => {
          const all = tricks(c.id);
          const far = only !== undefined && only !== c.id;
          const id = usedBy(s, tonight, c);
          // One card in each frame: the page answers meanwhile.
          if (!whose && !far && !useful.has(id) && !working) { working = true; use(s, tonight, c); }
          const none = !whose && !far && useful.get(id)?.size === 0;
          return h('button', { 'data-key': `card${c.id}`, class: `pinned${s.wrote.includes(c.id) ? ' theirs' : ''}${s.fresh === c.id ? ' new' : ''}${far || none ? ' idly' : ''}${c.ifs.length > 1 ? ' wordy' : ''}`, onclick: () => { [refused, gone, opened, hasOpened] = ['', '', true, true]; if (far) refused = 'That one is out of reach tonight: they are sitting under it.'; else turnTo(s, c.id); again(); } },
            `${say(c.when)}, `, ...c.ifs.map((q) => h('em', {}, `${say(q)}, `)), c.dos.map((d) => say(d)).join(' and '), noted(far ? 'Out of reach.' : none ? 'Not tonight.' : all.length > 0 && !whose && `They know ${all.length === 1 ? 'a trick' : `${all.length} tricks`}.`, !whose && isChanged(s, c.id)));
        }));
        // Once no card is left it is the first thing there, or on a low screen it would be out of sight.
        if (s.evenings > 2 || s.none) wall[wall.querySelector('.pinned:not(.idly)') ? 'append' : 'prepend'](button('Nothing for tonight', () => { sure = true; }, { class: 'none' }));
        if (!both || mine.length < 2) {
          [leave.hidden, go.hidden] = [true, true];
          // Whoever begins in the middle, with somebody else's story perhaps, has the easier half of it within reach.
          const door = doorOf(s);
          if (!hasDone && s.evenings > 0 && mine.length === 0 && door && door !== 'stuck') set(go, 'First find a card that they changed', () => { if (door === 'shut') host.deed('invite'); goHome(); }, false, 'on your own wall, and easier');
          go.classList.add('easier');
          return;
        }
      } else if (whose) {
        wall.replaceChildren(h('div', { class: 'pinned open' }, cardSaid(chosen)));
        set(leave, '‹ Their wall', () => { page = ''; turnTo(s, 0); });
        return set(go, 'It was this one', () => { deed('point', { card: String(open) }); reset(); });
      } else {
        const now = habits?.find((c) => c.id === open) ?? chosen;
        editor(chosen, ways, now, (w) => known(w) && knownSaid(w), saw(list.filter((x) => x.id !== 'tonight' || !mineToo), now, no), uses, (part, key) => {
          // Only one thing may be another one tonight, so what was changed before that is as it was, and that is said.
          const [other] = (Object.keys(changes) as Part[]).filter((x) => x !== part);
          const before = [...left.keys()].filter((k) => s.wall.some((c) => c.id !== open && cardOf(s, c.id) === k));
          if (other) gone = `They would notice two things on it, so ${other === 'when' ? 'it waits for the same as ever again' : `about ${SENSE[other]} the card is as it was again`}.`;
          else if (both && key && before.length > 1) { left.delete(before[0]!); gone = 'Three they would notice, so the first one is as it was again.'; }
          change(s, key ? { [part]: key } : {});
        });
        if (isFirst(s)) whens.hidden = true;
      }
      if (chosen) set(leave, '‹ Their wall', () => { page = ''; turnTo(s, 0); });
      else leave.hidden = true;
      const [first, second] = mine;
      if (inHand_) return set(go, 'Slip it in', () => { deed('forge', { habit: String(first!.id), way: first!.key }); reset(); }, mine.length === 0 ? 'First draw a curtain over one of the lines.' : wrong && `That is not it yet. ${wrong}`, 'in their own hand');
      set(go, first && second ? 'Slip them in' : 'Slip it in', () => { deed('slip', { habit: String(first!.id), way: second ? `${first!.key}+${second.id}:${second.key}` : first!.key }); reset(); },
        mine.length === 0 ? `First draw a curtain over one of the lines${isFirst(s) ? '' : ', or have the card wait for something else'}.` : wrong && `That is not it yet. ${wrong}`, found.length > 0 && !wrong ? 'and be found out' : '');
      if (s.pens === 0 || mine.length === 0 || wrong) return;
      pen.hidden = false;
      // It counts like the other key, and says so.
      pen.replaceChildren(second ? 'Slip them in, in their hand' : 'Slip it in, in their hand', h('small', {}, `${s.pens === 1 ? 'your only such card' : `one of your ${s.pens} such cards`}. They will ${s.doubt > 0 ? `try it on ${DOUBTED[Math.min(s.doubt, s.book.length)]}` : 'not try it'}`));
      pen.onclick = () => { deed('forge', { habit: String(first!.id), way: second ? `${first!.key}+${second.id}:${second.key}` : first!.key }); reset(); };
    }

    /** What there is to be had for having thought of something: one of the questions that they put to a card over there, for any card at home. */
    function questions(s: Understudy): HTMLElement[] {
      const owed = s.brought?.owed ?? 0;
      const card = (q: Question) => say({ p: 'understudy', key: q, op: q === 'next' ? 'is' : 'atLeast', v: { noes: 1, since: 5, next: 'nothing' }[q] });
      if (owed === 0) return took ? [h('p', { class: 'asked' }, `Yours: “${card(took)}”. It is among the “if”s for every habit, on every page.`)] : [];
      return [h('p', { class: 'asked' }, `Take home ${owed > 1 ? owed : 'one'} of the questions that they ask:`),
        ...questionsLeft(s.brought).map((q) => h('button', { class: 'pinned theirs', 'data-key': `ask ${q}`, onclick: () => { took = q; host.deed('bring', { question: q }); again(); } }, ASKED[q][0], h('small', {}, ASKED[q][1])))];
    }

    /** What came of it. */
    function after(s: Understudy, tonight: Evening) {
      const beside = host.beside()!;
      const done = s.slipped!;
      const on = done.page >= 0 ? s.book[done.page]! : tonight;
      // Whoever has been found out has learnt that it was not that, and it counts for two.
      if (done.end === 'caught') for (const x of [aboutOf(done.id, done.key), `back ${s.backs}`]) tried(evening_(s), x);
      const goOn = (say: string) => {
        wall.replaceChildren(...questions(s));
        leave.hidden = true;
        set(go, say, () => { host.deed('on'); reset(); });
      };
      if (done.key === '') {
        wish.textContent = 'You were right.';
        now.textContent = lay(s, [{ id: 'was', name: `${ago(s, on)}, as it was`, e: on, wall: s.wall }], () => undefined, undefined, () => false);
        said.replaceChildren(h('p', {}, 'There was nothing for tonight.'));
        return goOn('Go on');
      }
      const with_ = wallWith(beside, on, s.wall, done.id, done.key)!;
      const { kind } = tonight.goal;
      const whose = kind === 'whose';
      const mine = done.end === 'caught' || done.end === 'dark';
      wish.textContent = whose ? done.end === 'right' ? 'It was that one.' : done.not === undefined ? 'You said nothing.' : 'It was another one.' : done.end === 'caught' ? 'They found it.' : done.end === 'right' ? 'You were right.' : done.end === 'dark' ? 'It worked.' : 'There was something.';
      const sense = READ.find((k) => done.key.slice(1).startsWith(k));
      const [was, night] = [live(beside, on, s.wall), live(beside, on, s.wall, with_)];
      now.textContent = lay(s, [{ id: 'was', name: `${ago(s, on)}, as it ${whose ? 'would have been' : 'was'}`, e: on, wall: s.wall }, { id: 'is', name: whose ? 'Tonight, as it went' : `${ago(s, on)}, with ${mine ? 'your' : 'that'} card${done.key.includes('+') ? 's' : ''}`, e: on, wall: s.wall, habits: with_ }],
        (x) => (x.habits ?? x.wall).find((c) => c.id === done.id), sense, (x, saw) => !!x.habits && !with_.find((c) => c.id === done.id)!.ifs.every((c) => passes(c, saw[c.key]!)));
      const line = (x: string, strong = false) => h('p', {}, strong ? h('b', {}, x) : x);
      const changed = changesOf(done.id, done.key).map((c) => c.id);
      const why = came(was, night, s.wall, with_, changed, done.why, mine ? 'Your' : 'That', (s.brought?.owed ?? 0) > 0).map((x) => line(x));
      const cards = (on_: readonly Card[], id: number, key: string) => changesOf(id, key).map((x) => `“${cardSaid(on_.find((c) => c.id === x.id)!)}”`).join(' and ');
      const card = cards(with_, done.id, done.key);
      const [a, b] = [outs(was).length, outs(night).length];
      const found = `${ago(s, on).replace(/^From/, 'On the page from').replace(/^(An|Another|A third) /, (x) => `On ${lower(x)}`)} ${b > a ? `it ${a === 0 ? 'never went out' : `went out ${times(a)}`}. With this card it goes out ${times(b)}.` : 'it was not dark for nearly so long.'}`;
      const over = done.end !== 'caught' || s.backs >= backsOf(s);
      const more = done.end === 'caught' ? s.book.filter((e, i) => i !== done.page && e.n !== UNREAD && !holds(live(beside, e, s.wall), live(beside, e, s.wall, wallWith(beside, e, s.wall, done.id, done.key)!))) : [];
      const others = `${more.length === 0 ? `No other evening ${s.book.some((e, i) => i !== done.page && e.n === UNREAD) ? 'that you know' : 'of theirs'} had anything against it.` : `${more.map((e, i) => (i > 0 ? lower(ago(s, e)) : ago(s, e))).join(' and ')} would have shown it as well.`}${over || s.peeks > 0 ? '' : ' This one lies open now, and shows what comes of a card before they do.'}`;
      const best = s.open[0];
      const chooses = (s.brought?.owed ?? 0) > 0;
      /** What the same card could have asked about the same thing without being seen on that evening: the nearest to it, and one that does it tonight before any other. */
      const unnoticed = (): string => {
        const h = s.wall.find((c) => c.id === done.id)!;
        const ways = waysOf(beside, tonight, s.wall, h);
        const is = ways.find((w) => w.key === done.key);
        if (!is || is.card === 0 || !done.key.includes('.')) return '';
        const n = (w: Way) => Number(w.key.split('.')[2]);
        const as = (w: Way) => withWay(s.wall, h.id, w.draft);
        const all = ways.filter((w) => w.kind === is.kind && w !== is && holds(was, live(beside, on, s.wall, as(w)))).sort((x, y) => Math.abs(n(x) - n(is)) - Math.abs(n(y) - n(is)));
        const does_ = all.find((w) => does(tonight.goal, effect(live(beside, tonight, s.wall), live(beside, tonight, s.wall, as(w)))));
        const w = does_ ?? all[0];
        const asks = (x: Way) => say(x.draft.ifs[is.card > 0 ? is.card - 1 : x.draft.ifs.length - 1]!);
        return w ? `“${cap(asks(w))}” would have gone unnoticed on that evening, ${does_ ? 'and it would do for tonight' : 'but it would do nothing for tonight'}.` : `No other number would have got past that evening: it has to be something else than ${sayKind(is.kind)}.`;
      };
      said.replaceChildren(...{
        caught: () => [line(found, true), ...why, ...(s.book.length > 1 ? [line(others)] : []), ...(!over && unnoticed() ? [line(unnoticed())] : []),
          ...(!over ? [] : [line(s.none ? 'There was nothing for tonight.' : `This would have done it: ${cards(wallWith(beside, tonight, s.wall, best!.id, best!.key)!, best!.id, best!.key)}.`)])],
        dark: () => [line(kind === 'seen' ? `It went out while somebody passed, from ${spanSaid(tonight.goal.at)}.` : kind === 'burn' ? `It burnt while somebody passed, from ${spanSaid(tonight.goal.at)}.` : `Dark for ${minutes(done.long)}.`, true), ...(kind === 'burn' ? [] : why), ...(kind === 'burn' ? [] : [line(done.key.includes('+') ? 'They will never make out which of the two it was, and so they know no trick the more.' : 'They will know that trick on this card, for as long as it hangs there.')]),
          ...(done.hand && s.evenings === 0 ? [line('Nobody tried it, since it was in their own hand. What is in yours they try first, on every evening in their book.')] : done.hand ? [line(`They do not trust that hand any more: tomorrow they would try a card in it on ${DOUBTED[s.doubt]} in their book.`)] : [])],
        right: () => whose ? [line(`Somebody had made this of it: ${card}.`, true), ...why] : [line(`Whatever would have done it tonight, they would have found. ${card}, for one: ${lower(found)}`)],
        wrong: () => whose ? [line(`Somebody had made this of another one: ${card}.`, true), ...why] : [line(`${card} would have done it.`)],
        left: () => [],
      }[done.end]().slice(0, chooses ? 1 + why.length : undefined));
      if (done.due && !chooses) said.append(line(s.writing ? 'Next door somebody is looking for a pencil.' : 'Next door somebody has been writing.'));
      if (done.end === 'dark' && !chooses && s.folk.sat && s.folk.sat.open < PAGES_OF) said.append(line('While they looked for the matches you turned down a corner of their book: the next page is free, whatever is on it.'));
      goOn(over ? 'Go on' : 'Try another card');
    }

    /** They leave a hole themselves, and nobody has to do anything. */
    function hole(s: Understudy, tonight: Evening) {
      const beside = host.beside()!;
      const habits = wallTonight(s, beside);
      const c = habits.find((x) => x.id === s.hole!.id)!;
      wish.textContent = `Somebody passes from ${spanSaid(tonight.goal.at)}. It is going to be dark, and you have not done anything.`;
      now.textContent = lay(s, [{ id: 'tonight', name: 'Tonight', e: tonight, wall: s.wall, habits }], () => c, READ.find((k) => s.hole!.key.slice(1).startsWith(k)), (_, saw) => !c.ifs.every((x) => passes(x, saw[x.key]!)));
      said.replaceChildren(h('p', {}, s.slipped ? 'Nobody next door struck a match. They were waiting for it.' : 'This one they have hung up themselves:'));
      wall.replaceChildren(h('div', { class: 'pinned yours' }, cardSaid(c)));
      leave.hidden = true;
      set(go, s.slipped ? 'Go on' : 'Watch it get dark', () => { host.deed(s.slipped ? 'on' : 'leave'); reset(); });
    }

    /** Nobody looks after anything. */
    function empty(s: Understudy, tonight: Evening) {
      wish.textContent = 'Nobody looks after anything tonight.';
      now.textContent = lay(s, [{ id: 'tonight', name: 'Tonight', e: tonight, wall: s.wall, habits: [] }], () => undefined, undefined, () => false);
      said.replaceChildren();
      wall.replaceChildren(...s.wall.map(() => h('div', { class: 'patch' })), h('div', { class: 'pinned theirs' }, 'When somebody comes over, strike a match'));
      leave.hidden = true;
      set(go, 'Go over', () => { host.deed('over'); reset(); });
    }

    /** The player has been over there. */
    function met(s: Understudy) {
      wish.textContent = 'They are bored, too.';
      strips.replaceChildren();
      strips.dataset.of = '';
      now.textContent = '';
      const line = (x: string) => h('p', {}, x);
      said.replaceChildren(line('There is a chair, a candle, a book, and your handwriting on everything that is not theirs.'), line('“It never went out by itself any more,” they say. “I waited for your cards. When you were slow about it I hung one up myself.”'),
        line('You say that you will keep it up, then. They say that they will, too. “And there is something in the book that I cannot make out,” they say.'), ...(s.gift ? [line('They have looked at your wall as well. There is a card they would put there:')] : []));
      wall.replaceChildren(...(s.gift ? [h('div', { class: 'pinned theirs' }, cardSaid(s.gift))] : []));
      const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
      const has = !!s.gift && host.life().habits.some((x) => same([x.when, x.ifs, x.dos], [s.gift!.when, s.gift!.ifs, s.gift!.dos]));
      if (has) said.append(line('It hangs on your wall now.'));
      const draft = s.gift && { name: '', when: s.gift.when, ifs: s.gift.ifs, dos: s.gift.dos };
      set(leave, 'Write it down', () => { if (draft) host.write?.(draft); });
      leave.hidden = !draft || !host.write || has;
      set(go, 'Go home', () => { host.deed('on'); reset(); });
    }

    /** The cards in their own hand that the player has, by what they had written on them. */
    const inHand = (s: Understudy) => Array.from({ length: s.pens }, (_, i) => s.fronts[i - (s.pens - s.fronts.length)]).map((c) => h('div', { class: 'pinned theirs' }, c ? cardSaid(c) : 'A card of theirs', h('small', {}, 'In their own hand. The back is empty.')));
    /** The player's own wall while there is nothing to be found out on it: what they have of theirs, what is in their own book, and when somebody is coming. */
    function quiet(s: Understudy) {
      const door = doorOf(s);
      const n = s.here.held;
      wish.textContent = door === 'shut' ? 'Nobody has been at your wall since.' : 'The door is open.';
      now.textContent = refused || lay(s, s.mine.toReversed().map((e, i): Strip => ({ id: `kept${i}`, name: `In your own book: ${lower(inBook(s, s.mine, e))}`, e, wall: s.wall })), () => undefined, undefined, () => false)
        || (door === 'shut' ? 'Leave the door open, and they come over as soon as they have thought of something for one of your cards.'
          : door === 'stuck' ? 'They can think of nothing for your cards as they are. They try again tomorrow evening.' : 'They have your cards before them, and are thinking. That is seldom more than a minute, also while you play next door. Once they have been here a red sheet says so.');
      said.replaceChildren(h('p', {}, n === 0 ? 'You have not found out yet what they did here.' : `You have found out ${n === 1 ? 'one of the cards' : `${n} of the cards`} that they changed here.${s.pens > 0 ? ' These you have kept. Open a card next door, change it, and slip it in “in their hand”: they hang it up without trying it on their book, the first time. After that they look twice, until some evenings have gone by.' : ' Each leaves you a card in their own hand, and you have used them all.'}`));
      wall.replaceChildren(...inHand(s));
      set(leave, '‹ Next door', () => { reset(); mine = false; });
      if (door === 'shut') set(go, 'Leave the door open', () => { host.deed('invite'); });
      else go.hidden = true;
    }
    /** The player's own wall, and the evening on which one of the cards said something else. */
    function atHome(s: Understudy) {
      const beside = host.beside()!;
      const own = s.own!;
      const { e, wall: cards } = own;
      const went = asItWent(beside, own);
      const [was, night] = [live(beside, e, cards), live(beside, e, cards, went)];
      const { spans, outs: out } = effect(was, night);
      const [a, b] = spans.toSorted((p, q) => q[1] - q[0] - (p[1] - p[0]))[0] ?? [0, 0];
      const dark = b - a >= LONG * STEP ? `was dark from ${clock(a)} to ${clock(b)}` : `went out at ${clock(out[0]!)}`;
      const when = (x: Evening) => inBook(s, own.book, x);
      const thatOne = e.n < BEFORE ? 'That evening' : ago(s, e);
      /** Before the first evening next door there is that one evening and nothing beside it, until an answer goes wrong by another. And whoever has done nothing here yet is told what the rings are. */
      const first = isFirstHere(s);
      const learns = first || !hasDone;
      const away = () => { if (!first) set(leave, '‹ Next door', () => { reset(); mine = false; }); else leave.hidden = true; };
      if (own.done) {
        const c = went.find((x) => x.id === own.id)!;
        wish.textContent = own.done === 'found' ? 'You found it.' : 'They have told you.';
        now.textContent = lay(s, [{ id: 'is', name: `${thatOne}, as it went over here`, e, wall: cards, habits: went }, { id: 'was', name: 'By your own cards', e, wall: cards }], (x) => (x.habits ?? x.wall).find((q) => q.id === own.id), READ.find((k) => own.key.slice(1).startsWith(k)), (x, saw) => !!x.habits && refuses(c, saw));
        const line = (x: string, strong = false) => h('p', {}, strong ? h('b', {}, x) : x);
        /** What is to be chosen comes before what can be read the next time as well. */
        const chooses = (s.brought?.owed ?? 0) > 0;
        said.replaceChildren(line(`They had written “${cardSaid(c)}”.`, true), ...came(was, night, cards, went, [own.id], blame(was, night, went), 'That', chooses).map((x) => line(x)), ...(own.yours ? [line('They have that from you.')] : []),
          ...(own.done === 'found' && !chooses ? [line(`${s.pens < 3 ? 'You may keep the card. It is in their own hand: whatever you write on the back of it' : 'You have three cards now that are in their own hand, and a fourth they would miss. Whatever you write on the back of one'} they will hang up next door without trying it first${s.doubt > 0 ? `, once they have forgotten the last one. As things stand they would try it on ${DOUBTED[s.doubt]}` : ''}.`)] : []),
          ...(first || chooses ? [] : [line(own.kept ? 'An evening has gone into your own book. Whatever they try next has to get past it.' : 'If you keep that evening in your own book, whatever they try next has to get past it.')]));
        wall.replaceChildren(...(s.brought?.owed || took ? questions(s) : own.done === 'found' ? inHand(s) : []));
        if (first || own.kept || keepable(s)[0] === undefined) leave.hidden = true;
        else set(leave, 'Keep that evening', () => { host.deed('keep', { which: '0' }); });
        return set(go, first ? 'Now next door' : 'Go on', () => { host.deed('close'); reset(); mine = false; });
      }
      const chosen = cards.find((c) => c.id === open);
      wish.textContent = chosen ? `It ${dark} over here. Did something else stand on this one?` : first ? `Somebody from next door has been at one of your cards. It ${dark}, and by what you wrote it would have burnt. Which card was it?` : `It ${dark} over here, and by your own cards it would have burnt. Which of them had they been at?`;
      const last = own.wrong;
      const key = Object.values(changes)[0];
      const isLast = !!last && last.id === open && last.key === key;
      const ways = chosen ? waysOf(beside, e, cards, chosen) : [];
      const guess = chosen && key ? wallWith(beside, e, cards, chosen.id, key) : undefined;
      const card = guess?.find((c) => c.id === open) ?? chosen;
      const no = isLast && guess ? against(beside, own, guess) : undefined;
      const rings = chosen ? answersOf(night, chosen) : [];
      const of = `mine ${s.here.held + s.here.past} ${e.seed}`;
      if (guess) tried(of, aboutOf(open, key!));
      const odd = chosen ? night.calls.filter((c) => c.h === chosen.id && c.did.length > 0 && !rings.some((q) => q.at === c.at - night.from && !q.own)).map((c) => c.at - night.from) : [];
      const fox = foxOn(of, '', () => spotOf(beside, e, cards, own.id, own.key));
      const list: Strip[] = [{ id: 'tonight', name: `${thatOne}, as it went over here`, e, wall: cards, habits: went, odd, ...fox },
        ...own.book.flatMap((x, i): Strip[] => (first && !(no?.how === 'book' && no.page === i) ? [] : [{ id: `book${i}`, name: when(x), e: x, wall: cards, ...(no?.how === 'book' && no.page === i && { habits: guess! }) }]))];
      const ring = (x: Strip, saw: Record<string, number>): boolean | 'would' | undefined => {
        // Nobody was at the card on any older evening. What it would have said there is another matter than that it did not answer.
        if (x.id !== 'tonight') return refuses(chosen!, saw) ? undefined : refuses(card!, saw) && 'would';
        const q = rings.find((y) => y.at === saw.at);
        return q?.did === undefined ? undefined : !q.did;
      };
      const told = lay(s, list, () => chosen, undefined, ring);
      if (sure) {
        wish.textContent = 'Have them tell you?';
        now.textContent = 'Then you know it, and they take the card back with them.';
        wall.replaceChildren();
        set(leave, '‹ Not yet', () => { sure = false; });
        return set(go, 'Have it told', () => { host.deed('told'); reset(); });
      }
      if (!chosen) {
        now.textContent = refused || told || `These are your own cards, as you wrote them${first ? ', and that evening one of them said something else' : ''}. Press one to see whether it did that evening what stands on it.`;
        said.replaceChildren();
        wall.replaceChildren(...cards.map((c) => { const hand = own.hands.includes(c.id); return h('button', { 'data-key': `card${c.id}`, class: `pinned${hand ? ' idly' : ''}${c.ifs.length > 1 ? ' wordy' : ''}`, onclick: () => { [refused, gone, page] = ['', '', '']; if (hand) refused = 'There is no card of yours for that. It was your own hand, and nobody has been at that.'; else turnTo(s, c.id); again(); } },
          cardSaid(c), noted(hand && 'Your own hand.', isChanged(s, c.id))); }));
        away();
        return set(go, 'Let them tell you', () => { sure = true; });
      }
      const [red] = rings.filter((q) => q.did === false);
      const reds = rings.filter((q) => q.did === false);
      const fits = (c: Card) => fitsAll(rings, c);
      const says = (x: Evening, how: Lived) => asked(how, chosen).filter((saw) => !refuses(chosen, saw) && refuses(card!, saw)).map((saw) => (x === e ? clock(saw.at) : ''));
      const tries = () => {
        const at_ = (all: readonly string[]) => (all.length === 0 ? 'never' : `at ${all.slice(0, 4).join(', ')}${all.length > 4 ? ' and after that' : ''}`);
        if (card!.when.key !== chosen.when.key) return `If that was on it, it was asked ${at_(asked(night, card!).map((x) => clock(x.at)))} that evening. If something was done just then, that was it.`;
        if (card!.ifs.length < chosen.ifs.length) return `If that was on it, it said yes ${at_(asked(night, card!).filter((x) => refuses(chosen, x) && !refuses(card!, x)).map((x) => clock(x.at)))} as well. If something was done just then, that was it.`;
        const no_ = says(e, night);
        const older = first ? 0 : own.book.flatMap((x) => says(x, live(beside, x, cards))).length;
        const before = first ? '' : older === 0 ? ' On the older evenings it would never have said no.' : ` On the older evenings it would have said no ${times(older)}. That speaks against it only if it would have gone out for that.`;
        if (fits(card!)) return `That fits: it said no ${at_(no_)}, and those are the times at which it did not answer.${before}`;
        return `If that was on it, it said no ${no_.length === 0 ? 'at no time that evening' : at_(no_)}. ${reds.length > 0 ? `It did not answer ${at_(reds.map((q) => clock(q.at)))}` : 'It answered each time that it had to'}.${before}`;
      };
      const wrong = no && (no.how === 'book' ? `It was not that. ${own.book[no.page]!.n < BEFORE ? `On ${lower(when(own.book[no.page]!))}` : when(own.book[no.page]!)} it would have ${shows(live(beside, own.book[no.page]!, cards), live(beside, own.book[no.page]!, cards, guess!))!.replace(/^dark/, 'been dark').replace(/^goes/, 'gone')} with that on it, and you saw nothing of the kind.`
        : `It was not that. At ${clock(no.at)} ${no.theirs ? `${DONE[no.does]![0]}, and with that on it nobody would have` : `nobody did anything, and with that on it ${DONE[no.does]![2]}`}.`);
      now.textContent = [refused || wrong || told || (key ? tries() : red ? `At ${clock(red.at)} it was asked, and by what you wrote it would have answered. It did not.${learns && ways.some((w) => w.card !== 0 && fits({ ...w.draft, id: open })) ? ' Draw a curtain over every red ring of that evening and over none of its white ones: under it the card says no.' : ''}${odd.length > 0 ? ' A triangle is where it answered, and nobody had asked.' : ''}` : odd.length > 0 ? 'A triangle is where it answered, and by what you wrote it would not have.' : 'Each time it did what stands on it, so it was another one.'), newsOf(s, fox.spot)].filter(Boolean).join(' ');
      said.replaceChildren();
      const pages_ = first ? own.book.filter((_, i) => list.some((x) => x.id === `book${i}`)) : own.book;
      const lanes = [{ of: rings.map((q) => ({ lane: 0, no: q.did === false, ...(q.did === undefined && { idle: true as const }), lit: page === 'tonight' && pressed?.at === q.at })), saw: rings.map((q) => q.saw) },
        ...pages_.map((x, i) => { const d = asked(live(beside, x, cards), chosen); return { of: d.map((saw) => ({ lane: i + 1, no: false, would: !refuses(chosen, saw) && refuses(card!, saw), ...(refuses(chosen, saw) && { idle: true as const }), lit: page === `book${own.book.indexOf(x)}` && pressed?.at === saw.at })), saw: d }; })];
      editor(chosen, ways, card!, () => false, { of: lanes.flatMap((x) => x.of), saw: lanes.flatMap((x) => x.saw), lanes: lanes.length }, undefined, (part, to) => { [page, refused] = ['', '']; change(s, to ? { [part]: to } : {}); });
      // What stood on the first of them was drawn with a curtain.
      if (first && own.key.includes('.')) whens.hidden = true;
      set(leave, '‹ Your cards', () => { page = ''; turnTo(s, 0); });
      set(go, 'That was on it', () => { page = ''; deed('find', { card: String(open), way: key! }); }, !key ? 'First draw a curtain over what it did not answer, or have the card wait for something else.' : isLast && wrong!);
    }
    /** The pages of those who have sat there: one of them beside the same evening by the player's cards, or by what somebody went and that they can be asked over. */
    function pages(s: Understudy) {
      const beside = host.beside()!;
      const { folk } = s;
      const { sat } = folk;
      if (whose >= folk.found.length || (whose < 0 && !sat)) whose = sat ? -1 : folk.found.length - 1;
      const names = h('div', { class: 'guests', role: 'group', 'aria-label': 'Who has sat there' },
        ...folk.found.map((f, i) => button(shortOf(f), () => { [whose, page] = [i, '']; turnTo(s, 0); }, { 'data-key': `sat${i}`, 'aria-label': nameOf(f), 'aria-pressed': String(i === whose) })),
        ...(sat ? [button('?', () => { [whose, page] = [-1, '']; turnTo(s, 0); }, { 'data-key': 'sat', 'aria-label': 'Nobody knows yet', 'aria-pressed': String(whose < 0) })] : []),
        ...Array.from({ length: FOLK - folk.found.length - (sat ? 1 : 0) }, () => h('span', { 'aria-hidden': 'true' }, '·')));
      const away = () => set(leave, '‹ Tonight', () => { reset(); reads = false; });
      const found = folk.found[whose];
      if (found) {
        const [e] = found.pages as [Evening];
        const here = folk.by === found.who;
        const cards = here ? s.wall : found.wall;
        wish.textContent = wentBy(found.who, nameOf(found), isPlain(found.wall));
        const told = lay(s, [{ id: `of${whose}`, name: 'One of the pages', e, wall: found.wall }], () => undefined, undefined, () => false);
        const home = here && found.who === YOU && cards.some((c) => s.wrote.includes(c.id));
        now.textContent = refused || told || (home ? 'They have written something for your wall. Press it to have it at home.' : here ? 'These cards hang next door at present. Any of the others can be asked over instead.' : found.who === YOU ? 'Hang them up next door, and find out what is wrong with them. What they write after a dark evening can hang at home.' : 'Whoever is asked over sits with the candle next door, by their own cards, until somebody else is asked.');
        wall.replaceChildren(names, ...cards.map((c) => (home && s.wrote.includes(c.id) && host.write ? h('button', { class: 'pinned theirs', 'data-key': `card${c.id}`, onclick: () => host.write!({ name: '', when: c.when, ifs: c.ifs, dos: c.dos }) }, cardSaid(c)) : h('div', { class: 'pinned' }, cardSaid(c)))));
        away();
        const to = here ? 'them' : found.who;
        return set(go, here ? 'Give them back their candle' : found.who === YOU ? 'Hang up your own cards' : `Ask ${found.name || 'them'} over`, () => { host.deed('ask', { who: to }); reset(); reads = false; });
      }
      if (!sat || sat.pages.length < PAGES_OF) {
        wish.textContent = 'There are more pages in somebody else’s hand.';
        strips.replaceChildren();
        strips.dataset.of = '';
        now.textContent = 'They are still looking for them.';
        wall.replaceChildren(names);
        go.hidden = true;
        return away();
      }
      const price = priceOf(sat);
      const little = life().ennui < price && `It takes ${price} ennui${sat.open > 0 ? ', in case the page goes otherwise' : ''}, and you have ${life().ennui}.`;
      if (sat.open === 0) {
        wish.textContent = 'The last pages are glued together.';
        strips.replaceChildren();
        strips.dataset.of = '';
        now.textContent = refused || `They say that there is nothing on them. It would take a kettle, and an evening of holding a book over the steam: ${GLUE} ennui.`;
        wall.replaceChildren(names);
        away();
        return set(go, 'Loosen them', () => { host.deed('turn'); }, little, `${GLUE} ennui`);
      }
      written(s, sat, names, little, away, beside);
    }

    /** Pages of somebody who is not known yet, and the cards that the player writes for them. */
    function written(s: Understudy, sat: Sat, names: HTMLElement, little: string | false, away: () => void, beside: NonNullable<ReturnType<typeof host.beside>>) {
      leaf = Math.min(leaf, sat.open - 1);
      const e = sat.pages[leaf]!;
      const mine = sat.mine.find((c) => c.id === open);
      const ways = mine ? waysOf(beside, e, sat.mine, mine) : [];
      const nobody = changes.when === 'none';
      const chosen = ways.filter((w) => Object.values(changes).includes(w.key));
      const habits = nobody ? sat.mine.filter((c) => c !== mine) : mine ? withWay(sat.mine, open, together(mine, chosen)) : sat.mine;
      const card = habits.find((c) => c.id === open) ?? mine;
      const there = pageOf(beside, e, sat);
      const part = parts(there, pageOf(beside, e, sat, habits));
      const does = card ? doesOf(card) : '';
      const seen = card ? ringsOf(there, card.when.key, does) : [];
      const odd = does ? doings(there).filter((d) => d.does === does && !seen.some((q) => q.at === d.at)).map((d) => d.at) : [];
      const list: Strip[] = [{ id: 'page', name: `Page ${leaf + 1}`, e, wall: sat.wall, odd, ...(part && { mark: part.at }) }, { id: 'mine', name: 'The same evening by your cards', e, wall: sat.wall, habits, ...(part && { mark: part.at }) }];
      wish.textContent = s.folk.found.length > 0 ? 'Somebody else sat here. By what did they go?' : 'On these evenings somebody from the village sat with their candle. Write the cards by which they went.';
      const told = lay(s, list, () => card, undefined, (x, saw) => {
        const it = seen.find((q) => q.at === saw.at);
        return x.habits ? (it?.did === undefined && it ? undefined : nobody || !card!.ifs.every((c) => passes(c, saw[c.key]!))) : it?.did === undefined ? undefined : !it.did;
      });
      const all = sat.pages.slice(0, sat.open).map((x) => !parts(pageOf(beside, x, sat), pageOf(beside, x, sat, habits)));
      now.textContent = refused || (pressed || (told && page) ? told : part ? `They part at ${clock(part.at)}: ${part.theirs ? `there ${DONE[part.does]![0]}, and not by your cards` : `by your cards ${DONE[part.does]![1]}, and there nobody did`}.${odd.length > 0 ? ' A triangle is where they did it and this card was not asked.' : ''}`
        : all.every(Boolean) ? 'It goes by your cards from beginning to end.' : 'This one goes by your cards. Another one does not.');
      said.replaceChildren();
      leaves.replaceChildren(...sat.pages.map((_, i) => (i < sat.open ? button(`${i + 1}`, () => { [leaf, page] = [i, '']; }, { 'data-key': `leaf${i}`, class: all[i] ? 'good' : 'bad', 'aria-label': `Page ${i + 1}, ${all[i] ? 'goes by your cards' : 'does not go by your cards'}`, 'aria-pressed': String(i === leaf) }) : h('span', { 'aria-hidden': 'true' }, '·'))));
      if (!mine) {
        wall.replaceChildren(names, ...PLAIN.map((c) => {
          const has = sat.mine.find((x) => x.id === c.id);
          return h('button', { 'data-key': `card${c.id}`, class: `pinned${has ? '' : ' bare'}`, onclick: () => { [last, refused, page] = [c.id, '', '']; if (has) turnTo(s, c.id); else host.deed('guess', { card: String(c.id), way: 'plain' }); again(); } }, has ? cardSaid(has) : `Nobody does anything here. Anybody would ${say(c.dos[0]!)}.`, has ? noted(isChanged(s, c.id)) : '');
        }));
        away();
        // All of them are open: what is missing is on the cards.
        if (sat.open === PAGES_OF) return go.hidden = true;
        const free = s.folk.free > 0;
        return set(go, 'Turn a page', () => { leaf = sat.open; page = ''; host.deed('turn'); }, !free && little, free ? 'free this time' : `${priceOf(sat)} ennui${all.every(Boolean) ? ' if it differs' : ''}`);
      }
      // Of each page that lies open what this card saw, the one that is being looked at first: white where it was done, and red where it was not.
      const open_ = [leaf, ...sat.pages.map((_, i) => i).filter((i) => i !== leaf && i < sat.open)];
      const all_ = open_.flatMap((i, lane) => ringsOf(pageOf(beside, sat.pages[i]!, sat), card!.when.key, does).map((r) => ({ lane, no: r.did === false, ...(r.did === undefined && { idle: true as const }), lit: lane === 0 && !!page && pressed?.at === r.at, saw: r.saw as Record<Sense, number> })));
      const pick = (part: Part, key: string) => {
        // Whoever changes anything about it has somebody do it again.
        const others = Object.entries(changes).filter(([k, x]) => k !== part && x !== 'none');
        change(s, { ...Object.fromEntries(others), ...(key && { [part]: key }) });
      };
      editor(mine, ways, card!, () => false, { of: all_, saw: all_.map((x) => x.saw), lanes: open_.length }, undefined, pick, [button('nobody', () => pick('when', nobody ? '' : 'none'), { 'aria-label': 'Nobody does it', 'aria-pressed': String(nobody) })]);
      if (nobody) wall.querySelector('.open')!.replaceChildren(h('mark', {}, `Nobody does it: ${say(mine.dos[0]!)}.`));
      set(leave, '‹ Cards', () => { page = ''; turnTo(s, 0); });
      set(go, 'Write it down', () => {
        const all = nobody ? 'none' : chosen.map((w) => w.key).join(' ');
        host.deed('guess', { card: String(open), way: all });
        if (JSON.stringify(state(life()).folk.sat?.mine) === JSON.stringify(sat.mine)) return;
        change(s, {});
        page = '';
        turnTo(s, 0);
      }, !nobody && chosen.length === 0 && 'First draw a curtain over one of the lines, or have the card wait for something else.');
    }

    function waiting(s: Understudy) {
      strips.replaceChildren();
      strips.dataset.of = '';
      // Whoever has been here before is known over there, and nobody comes to look first.
      const home = isUntouched(s) && s.theirs.length + s.known.length === 0 && (s.seeking?.tried ?? 0) <= ENOUGH_OF_IT ? s.seeking ?? ownWall(host.beside()!.live({ seconds: 1 })?.habits ?? []) : undefined;
      const comes = !!home && home.hands.length < home.wall.length;
      const cards = comes ? home.wall : s.wall;
      wish.textContent = comes ? 'Somebody has moved in next door, and is over here to look at your cards.' : 'It is still light.';
      now.textContent = comes ? 'They have your candle over there, and your handwriting.' : `${s.writing ? 'Next door somebody is writing.' : 'Nobody has gone to bed yet.'} That is seldom more than a minute, also while you are on another page. ${s.folk.sat?.open ? 'There are pages to be read meanwhile.' : 'These are the cards that see to their candle.'}`;
      said.replaceChildren();
      wall.replaceChildren(...cards.map((c) => h('div', { class: `pinned${!comes && s.wrote.includes(c.id) ? ' theirs' : ''}` }, cardSaid(c))));
      [leave.hidden, go.hidden] = [true, true];
    }

    return {
      draw(life, ms) {
        const s = state(life);
        if (!host.beside()) return;
        const print = () => JSON.stringify([s.evenings, s.slipped, s.unread, s.tonight, s.own, s.pens, s.peeks, s.shown, s.brought, mine, s.wall, s.end, !!s.writing, page, turned, at, open, line, sure, asks, doorOf(s), !!s.seeking, s.fronts.length, reads, leaf, whose, changes, gone, refused, s.folk, life.ennui, life.habits.length, life.habits.map((x) => (x.when.p === 'understudy' ? x.calls.at(-1)?.at : 0)), strips.clientWidth, strips.clientHeight]);
        if (print() === drawn) return goBy(s, ms, false);
        working = false;
        let editing = false;
        edits = () => { editing = true; four.el.hidden = whens.hidden = false; };
        const held = root.contains(document.activeElement) ? (document.activeElement as HTMLElement) : undefined;
        if (!s.own && !doorOf(s)) mine = false;
        if (isNew && !opened && s.own && !s.own.done && (!begun || !s.tonight) && !led) mine = led = true;
        begun = true;
        // Whoever was looking at an evening that has gone into the drawer finds what there is instead.
        const read = reads && s.folk.begun;
        pen.hidden = pencil.hidden = true;
        root.dataset.is = mine ? (!s.own ? 'mine quiet' : s.own.done ? 'over' : sure ? 'sure' : open > 0 ? 'mine writing' : 'mine') : read ? (open > 0 ? 'pages writing' : 'pages') : !s.tonight ? 'waiting' : s.end === 3 ? 'empty' : s.hole ? 'hole' : s.slipped ? 'over' : sure ? 'sure' : open > 0 ? s.tonight.goal.kind === 'whose' ? 'looking' : 'writing' : 'before';
        book.hidden = mine || read || !s.folk.begun || open > 0;
        home.hidden = mine || read || !doorOf(s) || open > 0;
        home.classList.toggle('waits', doorOf(s) === 'open');
        // Nothing asks there while nobody has been there.
        home.toggleAttribute('data-asks', doorOf(s) === 'open');
        home.lastElementChild!.textContent = s.own ? (s.own.done ? 'what it was' : 'somebody was here') : s.due ? 'the door is open' : s.pens > 0 ? (s.pens === 1 ? 'a card' : `${s.pens} cards`) : 'nobody there';
        const by = s.folk.found.find((f) => f.who === s.folk.by);
        // Once all of them are known there is nothing to be read, and still somebody to be asked.
        book.replaceChildren(...(s.folk.found.length === FOLK ? ['Ask over', h('small', {}, `it is ${by ? shortOf(by).toLowerCase() === 'you' ? 'you' : shortOf(by) : 'them'} now`)] : ['Pages', h('small', {}, `${s.folk.found.length} of ${FOLK}`)]));
        leaves.hidden = mine || !read || open > 0 || whose >= 0 || !s.folk.sat?.open;
        if (mine && !s.own) quiet(s);
        else if (mine) atHome(s);
        else if (read) pages(s);
        else if (!s.tonight) waiting(s);
        else if (s.end === 3) empty(s, s.tonight);
        else if (s.slipped?.id === 0) met(s);
        else if (s.hole) hole(s, s.tonight);
        else if (s.slipped) after(s, s.tonight);
        else before(s, s.tonight);
        if (!editing) four.el.hidden = whens.hidden = true;
        // What the marks mean can be asked wherever there is a picture.
        const pictures = strips.childElementCount > 0;
        asks &&= pictures;
        what.hidden = !pictures;
        what.setAttribute('aria-expanded', String(asks));
        root.classList.toggle('asking', asks);
        meant.hidden = !asks;
        if (asks) {
          const odd = mine || (read && open > 0);
          meant.replaceChildren(legend(['strip', 'passes', ...(open > 0 || (s.slipped && !mine) ? [mine ? 'here' as const : 'card' as const] : []), ...(editing ? ['lines' as const] : []), ...(editing && root.dataset.is === 'writing' ? ['pale' as const] : []), ...(odd ? ['odd' as const] : [])]), button('Close', () => { asks = false; }));
        }
        // Whoever goes by the keyboard stays where they were, or as near to it as there is something to press.
        if (held && (!held.isConnected || held.hidden || held.matches(':disabled'))) {
          const key = held.dataset.key ?? `card${last}`;
          const all = [...root.querySelectorAll<HTMLButtonElement>('button:not(:disabled, [hidden])')];
          (all.find((x) => x.dataset.key === key) ?? all.find((x) => x.dataset.key === (key === 'more' ? 'less' : 'more')) ?? (go.hidden ? all[0] : go))?.focus({ preventScroll: true });
        }
        fold();
        // Only once the strips are there do they have a width.
        drawn = !working && [...strips.querySelectorAll('canvas')].every(isSharp) && (!editing || four.isSharp()) ? print() : '';
        goBy(s, ms, true);
      },
      destroy() { root.remove(); },
    };
  },
};
