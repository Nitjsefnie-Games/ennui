import { withDraft, type Night } from '../core/again.ts';
import { quoted, sayTale } from '../core/chronicle.ts';
import { always, BLANK_COST, fray, type Game } from '../core/game.ts';
import { cardsHeld, cardsIn, hasGap, isLeave, leaves, MIND, mind, MOST_CARDS, nameOf, NATURAL, natureCost, OPS, placeOf, priceOf, refusal, roomFor, titleOf, UNNAMED, waitsLike, type Price } from '../core/habits.ts';
import { canLookAhead, isForetold } from '../core/evening.ts';
import type { Call, DoCard, Habit, HabitDraft, IfCard, Life, Op, Option as Offered, Value, WhenCard } from '../core/types.ts';
import { possible, variants } from '../core/vary.ts';
import { BY_HAND, nightOf, panel, sayVain } from './again.ts';
import { ahead, howOf, looksLike, ofWhen } from './ahead.ts';
import { alikeTo, isWhole, sayPoints, triesOf, type Alike, type Wanted } from './bench.ts';
import { liveClosely } from './cause.ts';
import { h, isSeen, reword } from './dom.ts';
import { isDear, sayLeft } from './ennui.ts';
import { canLet, duel, NO_ROOM, rivalOf, rivals } from './family.ts';
import { ASLEEP, AT_THE_DOOR, foretold, foretoldAlone, sayWake, type Answers } from './foretold.ts';
import { find } from './find.ts';
import { giversIn, onlyOnes, sayGivers, sayOnly } from './inname.ts';
import { hurdle, inVain, sayHurdle, sayInVain } from './invain.ts';
import { isHeard, sees as seesTold } from './heard.ts';
import { hasMany, keepIt } from './kept.ts';
import { byOccasion, FIRST, handsIn, isCrowd, isKnown, isLatest, latestOf, quietLots, sayCause, sayMore, sayHand, sayLatest, sayOwn, sayYielded, shortLots, tellLot, theFew, theHands, undoesHands, wants, wishLots, wornLots, type Hand, type Lot, type Thing } from './many.ts';
import { findRests, heapDoor, heapsOf, sayCount, restsIn, UNKNOWN, type Heap, type HeapDoor } from './heaps.ts';
import { forgetJust, laysNow, wokeNow } from './justnow.ts';
import { inOrder, inSorts, metOnly, namedOn, nearOf, nobodyIs, type Bearing, type Choice } from './lists.ts';
import { askedBefore, changedAt, Looking, matterOf, momentOf, placeOfMatter, sayMatter, sayOutcome, sayTried, sayWhich, search, slowly, type Held, type How, type Matter, type Search, type Wording } from './moment.ts';
import { byHand, byOthers, doesIt, sayAnother, sayHands, sayNone, sayThere, type ByHand } from './elsewhere.ts';
import { meaning } from './meaning.ts';
import { nobodySees, oneNight } from './nobody.ts';
import { hasSlept, moveOn, notThen, takes, tonight, twinOf } from './odds.ts';
import { payLine, saysLeft } from './pays.ts';
import type { Session } from './session.ts';
import type { Begun } from '../core/save.ts';
import { sayAgainst } from './spoilt.ts';
import { sayOtherwise } from './since.ts';
import { before, childOf } from '../twists/children.ts';
import { athome, callers, crowd, sayLeaves, type Past } from '../twists/past.ts';
import { keeps, nextTo, nudgedSo, sitting } from '../twists/nudge.ts';
import { CAT, catOf, under } from '../twists/cat.ts';
import { grievance, waiting } from '../twists/thanks.ts';
import { turnOf, wasted } from '../twists/turns.ts';
import { asleep, saysSomething, spared } from './together.ts';
import { BELOW, BUDGET, inFrames, OPENED } from './frames.ts';
import { allJudged, complainedOf, complaintOf, crossed, harms, ifWithout, isAnyDue, isAstray, isBad, judgeAll, judgedSoFar, judgeOne, knownWithout, REDO, sayAll, sayForWish, sayNumber, sayTakes, sayTrying, sayVerdict, verdictOf, weightOf, type Verdict } from './verdict.ts';
import { wishing } from './wish.ts';
import { lostCards, sayIdle, sayLost, sayNow } from './why.ts';
import { capital, listed, nameIn, sayChoice, sayDo, sayIf, sayTime, saySeen, sayValue, sayWhen, sayWord, sinceThen } from './words.ts';
import { lookThrough, whole } from './whole.ts';
import { readingTime } from './worked.ts';
import { goThrough, sayAsked, times, type Book } from './worth.ts';

const OFTEN = ['hardly ever', 'now and then', 'about half the time', 'most of the time', 'nearly every time'];
/** A share of 1024, in words that differ for any two shares that make a card worn. */
const often = (share: number) => OFTEN[Math.floor((share + 130) / 256)]!;

/** What there is to say about how a card has answered. */
function record({ ifs, wear }: Pick<Habit, 'ifs'> & Partial<Habit>, at: number): string {
  const w = wear?.[at - 1];
  if (!w || !wear) return '';
  const only = always(w);
  const worn = fray({ ifs, wear }, at - 1);
  if (only === undefined)
    return worn > 0 ? `${at > ifs.length ? 'did some good' : 'said yes'} ${often(w.base)} when you wrote it, and ${often(w.now)} these days` : '';
  if (at > ifs.length) return only ? '' : 'has never done any good';
  return only ? 'has never once said no' : 'has never once said yes';
}

/** Which card of a habit answers otherwise than when it was written, the one that has moved the most: how often by now, and how often then. Nothing where none does. */
export function sayWorn(game: Game, life: Life, habit: Habit): string {
  const { ifs, dos, wear } = habit;
  const off = (i: number) => (fray(habit, i) > 0 ? Math.abs(wear[i]!.now - wear[i]!.base) : 0);
  const i = wear.reduce((a, _, b) => (off(b) > off(a) ? b : a), 0);
  if (!wear[i] || off(i) === 0) return '';
  const [now, then] = [often(wear[i].now), often(wear[i].base)];
  const card = `“${capital(sayCard(game, life, habit, i + 1))}”`;
  return i < ifs.length ? `${ifs.length > 1 ? card : 'What it asks'} is so ${now} these days, and was ${then}` : `${dos.length > 1 ? card : 'It'} does some good ${now} these days, and did ${then}`;
}

/** One card of a habit, as words. */
export function sayCard(game: Game, life: Life, habit: Pick<Habit, 'when' | 'ifs' | 'dos'>, at: number): string {
  if (at === 0) return sayWhen(game, habit.when, life);
  const check = habit.ifs[at - 1];
  if (check) return sayIf(game, check, life);
  const deed = habit.dos[at - habit.ifs.length - 1];
  return deed ? sayDo(game, deed, life.pastimes[deed.p]?.s) : '';
}

/** What a card takes of ennui, for whoever has it before them: nobody should have to pay for it to know. Where the number is said `elsewhere` on the same sheet only what else there is to it stands here. */
function sayCost(game: Game, life: Life, c: DoCard, elsewhere = false): HTMLElement | false {
  const s = life.pastimes[c.p]?.s;
  const costs = s !== undefined && game.pastimes.get(c.p)?.deeds[c.key]?.costs?.(s, c.args, game.look(life, c.p));
  const rest = elsewhere && costs ? costs.replace(/^(?:about |up to )?\d+(?: to \d+)? ennui/, 'ennui') : costs;
  return !!rest && rest !== 'ennui' && h('small', { class: 'costs' }, `It takes ${rest}.`);
}

export const kindOf = (habit: Pick<Habit, 'ifs'>, at: number): string => (at === 0 ? 'when' : at <= habit.ifs.length ? 'if' : 'do');

/** A habit as cards to read. `mark` puts a finger on one of them. */
export function cards(game: Game, life: Life, habit: Pick<Habit, 'when' | 'ifs' | 'dos'> & Partial<Habit>, mark = -1): HTMLElement {
  const lost = lostCards(game, life, habit);
  return h('ol', { class: 'cards' }, ...Array.from({ length: cardsIn(habit) }, (_, at) => {
    const worn = habit.wear?.[at - 1] ? fray({ ifs: habit.ifs, wear: habit.wear }, at - 1) : 0;
    const said = record(habit, at);
    const deed = habit.dos[at - habit.ifs.length - 1];
    return h('li', { class: `card ${kindOf(habit, at)} worn${worn}${at === mark ? ' marked' : ''}` }, sayCard(game, life, habit, at), !!deed && sayCost(game, life, deed),
      lost.includes(at) && h('small', { class: 'lost' }, 'what this is about is not there now'), said !== '' && h('small', {}, said));
  }));
}

/** Who left be what a habit was called for, itself perhaps, and for how long. */
function sayBy(game: Game, life: Life, h: Pick<Habit, 'id'>, { by, at, back }: Call): string {
  const who = by === h.id ? 'it' : (([x]) => (x ? `“${nameIn(game, life, x)}”` : 'a habit since forgotten'))(life.habits.filter((x) => x.id === by));
  if (!back) return `${who} left it be before its turn came`;
  return `${who} ${life.here > at ? 'had left it be until somebody was back' : 'has left it be until somebody is back'}`;
}

/** Whether a habit has just done something that somebody would wonder about: what it was to do came to nothing, or went wrong. In a word what that was. */
export function oddly(game: Game, life: Life, x: Habit): string | undefined {
  const last = x.calls.at(-1);
  if (!x.on || x.nature || !last || life.now - last.at > WONDERS) return undefined;
  if (life.lately.some((t) => t.h === x.id && life.now - t.at <= WONDERS && game.pastimes.get(t.p)?.tales[t.kind]?.bad)) return 'something went wrong just now';
  return last.card > x.ifs.length && !last.asked && last.by === undefined ? 'nothing came of it just now' : undefined;
}
/** What went wrong after a habit had done as it was told, before it was called again. It names whoever it happened to, which the habit itself does not know. */
export function cameOf(game: Game, life: Life, x: Pick<Habit, 'id' | 'calls'>, { at }: Call): string | undefined {
  const next = x.calls.find((c) => c.at > at)?.at ?? Infinity;
  const tale = life.lately.find((t) => t.h === x.id && t.at >= at && t.at < next && game.pastimes.get(t.p)?.tales[t.kind]?.bad);
  return tale && sayTale(tale, game.pastimes);
}
/** Seconds for which somebody wonders. */
const WONDERS = 90;

/** Of one that has not done anything. It may have before it was rewritten, and what it is worth goes by nights like this one. */
export function sayNotYet({ left }: Pick<Session, 'left'>, { id, heard, made, before }: Pick<Habit, 'id' | 'heard' | 'made' | 'before'>, v?: Pick<Verdict, 'acts'>): string {
  const [was, { did = 0, nights = 1 } = {}] = [left?.habits.find((x) => x.id === id), v?.acts];
  return `${heard === 0 ? 'Not called yet' : 'Has not done anything yet'}${sinceThen({ before: before ?? (was && was.made < made ? was.done : undefined) })}${did > 0 ? `. On a night like this one it does something ${times(Math.max(1, Math.round(did / nights)))}` : ''}`;
}
/** The last times it was called, and what became of each. `reason` says why it did no good at a moment, if anybody was listening. */
export function why(game: Game, life: Life, habit: Habit, reason: (at: number) => string | undefined, asked: () => void = () => {}): HTMLDetailsElement {
  const because = (call: Call) => (call.asked ? `It was asked out of turn. ${became(call)}` : became(call));
  const became = (call: Call) => {
    const { at, card, saw } = call;
    const wrong = card === 0 && call.by === undefined && cameOf(game, life, habit, call);
    if (wrong) return `It did as it was told, and this came of it: ${quoted(`“${wrong}”`)}`;
    if (call.by !== undefined) return `${capital(sayBy(game, life, habit, call))}.`;
    if (card === 0) return 'It did as it was told.';
    const check = habit.ifs[card - 1];
    if (!check) {
      const why = reason(at) ?? (lostCards(game, life, habit).includes(card) ? 'What that is about is not there now.' : undefined);
      // Nobody was there to see what was in its way: what is in it now is all that can be said of that.
      return why ? `It tried to ${sayCard(game, life, habit, card)}. ${why}` : `It tried to ${sayCard(game, life, habit, card)}, and nothing came of it. ${sayNow(game, life, habit, habit.dos[card - habit.ifs.length - 1]!)}`.trimEnd();
    }
    if (saw === undefined) return 'It let that pass.';
    const text = `${sayWord(game, 'senses', check, life) ?? 'something'} was ${saySeen(game, { ...check, v: saw })}. It let that pass.`;
    return capital(text);
  };
  const list = h('ul', { class: 'why' });
  // What an absence was like is worked out while somebody reads, and so it is asked when they want to know.
  const el = h('details', { ontoggle: () => {
    if (el.open) asked();
    const lines: { at: number; n: number; say: string }[] = [];
    for (const call of [...habit.calls].reverse()) {
      const say = because(call);
      const same = lines.find((x) => x.say === say);
      if (same) same.n += 1;
      else lines.push({ at: call.at, n: 1, say });
    }
    list.replaceChildren(...lines.map(({ at, n, say }) =>
      h('li', {}, h('span', { class: 'note' }, `${sayTime(life.now - at)} ago${n > 1 ? `, and ${n === 2 ? 'once' : `${n - 1} times`} before that` : ''}. `), say)));
  } }, h('summary', {}, 'Ask it why'), list);
  return el;
}

type Word = 'signal' | 'sense' | 'deed';
type Reader = Pick<Session, 'life' | 'read'>;

/** Whether a word was met since the player last looked through them. To who never has, all are alike. */
const isNew = ({ read, life }: Reader, kind: Word, at: { p: string; key: string }): boolean =>
  read !== undefined && life.firsts[`${kind}:${at.p}.${at.key}`]! > read;

const sayDeed = (game: Game, { p, key }: { p: string; key: string }): string =>
  game.pastimes.get(p)!.deeds[key]!.say.replace(/( ?\{\w+\})+/g, ' …');

/** Whether a word goes with what is on the other cards: a deed with what it answers, and a sense with the deed that it is about. */
export function isAbout(game: Pick<Game, 'pastimes'>, { when, dos }: Pick<HabitDraft, 'when' | 'dos'>, kind: Word, { p, key }: { p: string; key: string }): boolean {
  const deed = (at: { p: string; key: string }) => game.pastimes.get(at.p)?.deeds[at.key];
  return kind === 'deed' ? p === when.p && deed({ p, key })?.answers === when.key
    : dos.some((d) => d.p === p && (kind === 'signal' ? deed(d)?.answers === key : !!deed(d)?.about?.includes(key)));
}

/** What a word goes by beside what it says, for whoever looks for it: what it measures, or what is counted for it, since that is what the page speaks of (“days without bread”). */
export function goesBy(game: Pick<Game, 'pastimes'>, kind: Word, { p, key }: { p: string; key: string }): string | undefined {
  const spec = game.pastimes.get(p);
  return kind === 'sense' ? spec?.senses[key]?.means : kind === 'signal' ? listed((spec?.signals[key]?.shows ?? []).flatMap((x) => spec!.tales[x]?.many ?? [])) || undefined : undefined;
}

/** The words for habits that the player has not looked through yet, those of `own` first. */
export function newWords(game: Game, session: Reader, own: string): string[] {
  const { life } = session;
  const fresh = (kind: Word, all: { p: string; key: string }[]) => all.filter((x) => isNew(session, kind, x));
  return [
    ...fresh('signal', audible(game, life, own)).map((x) => `when ${sayWord(game, 'signals', x, life)}`),
    ...fresh('sense', sensible(game, life, own)).map((x) => `if ${sayWord(game, 'senses', x, life)}`),
    ...fresh('deed', handless(game, life, own)).map((x) => sayDeed(game, x)),
  ];
}

/** The habit a player has open to read. The others are folded up, so that nobody rewrites the one beside the one they mean. */
let unfolded: number | undefined;
/** The one whose cards they have just been at. It is in sight when they come back, and folded up: the first key to rewrite one belongs to whichever they open next. */
let left: number | undefined;
/** Whoever comes to the page anew has none of them open. */
export const foldUp = (): void => {
  unfolded = left = undefined;
  sought = '';
  opened.clear();
  forgetJust();
};
/** What somebody is looking for among them. */
let sought = '';
/** What is laid out where there are many habits: the places, and what is folded up beside them. */
const opened = new Set<string>();
const [MORE, NOBODY, SHUT] = [' more', ' nobody', ' shut'];
const FEW = 4;
/** Milliseconds after which it is looked again what is in sight. */
const TICK = 1000;
/** So many new words are named, and the rest counted: they stand on the first screen. */
const SOME = 2;

/** So many are named of those who take turns, beginning with the next. */
const TURNS = 3;

/** Which habits wait for the same thing as this one, and that each of them is asked in its turn, unless one of them leaves it be. */
export function sayTurn(game: Game, life: Life, h: HabitDraft): string {
  // Its place is the one it will have once it is written, and one that rests keeps its own.
  const order = withDraft(life, h);
  const at = order.findIndex((x) => x.id === (h.id ?? life.nextHabit));
  const others = order.filter((x, i) => x.on && i !== at && waitsLike(x, h));
  const spec = game.pastimes.get(h.when.p)?.signals[h.when.key];
  /** It is over what it is about for as long as nobody is there. */
  const lasting = h.dos.some((d) => isLeave(d) && d.args.long === 'back') && !spec?.once;
  if (others.length === 0) return lasting ? 'With nobody there it is asked about the same thing once, and not again until somebody is back.' : leaves(h) ? 'Nothing else waits for this, so there is nobody for it to hold back.' : '';
  const now = turnOf(life, h, order);
  // One after the other, as they are asked, and a long list only from the next one on.
  if (now) {
    const all = order.filter((x) => x.on && waitsLike(x, h));
    if (all.length < 2) return '';
    const from = all.findIndex((x) => x.id === now.id);
    const next = [...all.slice(from), ...all.slice(0, from)].slice(0, TURNS).map((x) => (x.id === (h.id ?? life.nextHabit) ? 'this one' : `“${nameIn(game, life, x)}”`));
    return `${all.length} of them take turns. Next: ${next.join(', then ')}${all.length > TURNS ? ', and so on' : ''}.${lasting ? ' With nobody there, whoever waits for this is asked about the same thing once, and not again until somebody is back.' : ''}`;
  }
  const names = (of: Habit[]) => {
    const [last, ...rest] = [...new Set(of.map((x) => `“${nameIn(game, life, x)}”`))].slice(0, 3).reverse();
    return of.length > 3 ? `${of.length} others` : rest.length > 0 ? `${rest.reverse().join(', ')} and ${last}` : last!;
  };
  const before = others.filter((x) => order.indexOf(x) < at);
  const after = others.filter((x) => order.indexOf(x) > at);
  const turn = [before.length > 0 && `after ${names(before)}`, after.length > 0 && `before ${names(after)}`].filter(Boolean).join(' and ');
  const spoil = before.filter(leaves);
  return [`It is asked ${turn}.`,
    spoil.length > 0 && `When ${names(spoil)} ${spoil.length > 1 ? 'leave' : 'leaves'} it be, it is not asked at all.`,
    leaves(h) ? (lasting ? 'With nobody there, whoever waits for this is asked about the same thing once, and not again until somebody is back.' : after.length > 0 ? 'When it leaves it be, nobody after it is asked.' : 'Nobody comes after it, so there is nobody for it to hold back.')
      : spoil.length === 0 && `Where they disagree, ${after.length > 0 ? names(after.slice(-1)) : 'it'} has the last word.`].filter(Boolean).join(' ');
}

/** How often a habit has been nudged, and whom it nudges. */
function sayNudge(game: Game, life: Life, habit: Habit, often: number): string {
  const next = nextTo(life, habit);
  return [often > 0 && `It has been nudged ${often === 1 ? 'once' : `${often} times`}.`,
    next ? `When it has done something, it nudges “${nameIn(game, life, next)}”.` : keeps(habit) || leaves(habit) ? 'It nudges nobody.' : 'There is nobody below it to nudge.',
    next && sitting(life, habit) && 'Just now they are sitting down, and nobody here nudges anybody.'].filter(Boolean).join(' ');
}

/** Where a habit is given another turn among those that wait for the same thing. It matters once one of them can leave things be, or where only one of them is asked. */
function turns(game: Game, life: Life, habit: Habit, move: (before: number) => void): HTMLElement | false {
  const others = life.habits.filter((x) => x !== habit && waitsLike(x, habit));
  if (!(`deed:${MIND}.leave` in life.firsts || life.pastimes.turns) || habit.nature || others.length === 0) return false;
  const at = others.filter((x) => life.habits.indexOf(x) < life.habits.indexOf(habit)).length;
  const el = h('select', { 'aria-label': 'When it has its turn', onchange: () => move(others[Number(el.value)]?.id ?? 0) },
    ...['first', ...others.map((x) => `after “${nameIn(game, life, x)}”`)].map((say, i) => h('option', { value: String(i), selected: i === at }, say)));
  return h('label', { class: 'turn note' }, 'Ask it ', whole(el));
}

/** Milliseconds after which the page is put in order again while it goes through them. */
const AGAIN = 400;
/** So many are named of those that did harm. */
const HARM = 3;

/** What stands on the page of habits and is no habit: a night that somebody asks for, and whether there is still something to do for it, and whatever else leads somewhere from there, all of it in one line. */
export interface Around {
  asked?: HTMLElement | undefined;
  open?: boolean;
  ways?: readonly HTMLElement[];
}
/** `own` is the pastime the player is looking at: what does something there comes first. With a `thing` it is only of those that have a hand in it. Of many the few that want something of the player come first, and below them stand all others by their place. */
export function habitList(game: Game, session: Session, own: string, redraw: () => void, edit: (h: HabitDraft, mark?: number, as?: HabitDraft) => void, several: (these?: readonly number[]) => void, thing?: Thing, { asked: night, open = false, ways: some = [] }: Around = {}): HTMLElement {
  const { life } = session;
  /** Leads from one of them to cards, and folds it up. */
  const leave = (x: Habit, to: () => void) => () => { [unfolded, left] = [undefined, x.id]; to(); };
  /** The one that they come back from. It is that once, until another one is opened. */
  let from = left;
  left = undefined;
  const tell = (habit: Habit) => {
    if (habit.heard === 0) return habit.calls.length > 0 ? `It has not been asked for anything yet${sinceThen(habit)}: ${sayBy(game, life, habit, habit.calls.at(-1)!)}.` : `Nothing has asked it for anything yet${sinceThen(habit)}.`;
    const last = habit.calls.findLast((c) => c.by === undefined);
    const newest = habit.calls.at(-1)!;
    const stopped = newest.by !== undefined ? ` The last time, ${sayBy(game, life, habit, newest)}.` : !last || last.card === 0 ? '' : ` The last time, the marked card ${last.card <= habit.ifs.length ? 'stopped it' : 'did no good'}.`;
    const spent = life.spent.findLast((x) => x.by === habit.id);
    return `Called ${times(habit.heard)}${sinceThen(habit)}, acted ${habit.done === 0 ? 'never' : times(habit.done)}.${spent ? ` ${sayTime(life.now - spent.at)} ago it took ${spent.n} ennui ${spent.what}.` : ''}${last ? ` Last called ${sayTime(life.now - last.at)} ago.` : ''}${stopped}`;
  };
  /** What a habit does that was kept and has nowhere to do it yet. */
  const away = (habit: Habit) => {
    const name = (life.pastimes.past?.s as Past | undefined)?.lent[habit.id];
    const signal = name && sayWord(game, 'signals', { p: name.split('.')[0]!, key: name.split('.')[1]! }, life);
    return signal ? `Kept from the life before. Nothing here is what it knows, so it helps out when ${signal}.` : 'Kept from the life before. Nothing here is what it knows.';
  };
  /** Its cards in one line, without the one it is named after, unless that is one of several things it does, and what is odd about it. How often it has acted is told once it is opened, but that it never has is news. */
  const brief = (habit: Habit) => {
    if (!athome(life, habit)) return [away(habit)];
    // What its name says already is not said again. Of several things that it does all are told, in their order.
    const [name, first] = [nameIn(game, life, habit).toLowerCase(), habit.ifs.length + 1];
    // A name that nobody chose says all of a deed on which every choice is made already, and of any other how it begins.
    const [only] = habit.dos.length === 1 ? habit.dos : [];
    const isNamed = !!only && !!game.pastimes.get(only.p)?.deeds[only.key]?.called && Object.values(only.args).every((v) => !v.startsWith('@')) && titleOf(game.pastimes, habit) === nameOf(game.pastimes, habit);
    const begins = `${name.replace(/, (?:when|if) .*$/, '')} `;
    const news = (at: number) => {
      const say = sayCard(game, life, habit, at).replace(/^When /, 'when ');
      if (at < first || !only) return at >= first || !name.includes(say.replace(/[“”‘]/g, '').toLowerCase()) ? say : '';
      return isNamed || name.includes(say.replace(/[“”‘]/g, '').toLowerCase()) ? '' : say.toLowerCase().startsWith(begins) ? say.slice(begins.length) : say;
    };
    const said = Array.from({ length: cardsIn(habit) }, (_, at) => news(at)).filter(Boolean);
    const worn = habit.on && !habit.nature ? sayWorn(game, life, habit) : '';
    const more = (habit.done === 0 && !habit.nature && !inVain(life, habit, session) ? `. ${sayNotYet(session, habit, verdictOf(game, session, habit))}` : '') + (nudgedSo(life, habit)?.last === 'ended' ? '. The last row ended here' : '') + (childOf(life, habit) ? '. It has a child' : '') + (sayTakes(game, life, habit) && `. ${sayTakes(game, life, habit)}`) + (!habit.on ? (many ? '' : '. Resting') : habit.nature ? '. Second nature: it takes no room' : worn && `. ${worn}`);
    if (!many) return [(capital(said.join(', ')) + more).replace(/^\. /, '')];
    // Where all of them wait for the same thing that is said once, above them.
    const [when, rest] = [capital(news(0)), said.filter((x) => !x.startsWith('when '))];
    const tail = (rest.join(', ') + more).replace(/^\. /, '');
    return [when && h('span', { class: 'waits' }, `${when}${rest.length > 0 ? ', ' : more ? '. ' : '.'}`), tail && `${when || rest.length === 0 ? tail : capital(tail)}.`, habit.on ? '' : h('span', { class: 'rests' }, ' Resting.')];
  };
  const places = [...new Set([own, ...life.deal, ...life.habits.map(placeOf)])]
    .map((p) => ({ p, all: life.habits.filter((x) => placeOf(x) === p) })).filter((x) => x.all.length > 0);
  const [few, single] = [life.habits.length <= FEW, life.habits.length === 1];
  const many = hasMany(session);
  const words = newWords(game, session, own);
  const natures = life.habits.filter((x) => x.nature).length;
  // Nobody needs to make room while there is some.
  const cramped = cardsHeld(life) + MOST_CARDS > mind(life);
  const canBe = (x: Habit) => x.on && !x.nature && x.done >= NATURAL && (natures > 0 || cramped);
  const say = (habit: Habit, on: boolean) => () => {
    session.send({ do: 'nature', id: habit.id, on });
    redraw();
  };
  /** One that rests has the place of one that is awake. */
  const instead = (x: Habit, other: Habit) => {
    session.send({ do: 'rest', id: x.id, on: false });
    session.send({ do: 'rest', id: other.id, on: true });
    redraw();
  };
  const act = (p: string, key: string, args: Record<string, string> = {}) => () => {
    session.send({ do: 'deed', p, key, args });
    redraw();
  };
  /** Moves a habit up or down among those of its place. */
  const move = (habit: Habit, by: 1 | -1) => () => {
    const all = life.habits.filter((x) => placeOf(x) === placeOf(habit));
    const at = all.indexOf(habit);
    if (all[at + by]) session.send({ do: 'turn', id: habit.id, before: all[by < 0 ? at - 1 : at + 2]?.id ?? 0 });
    redraw();
  };
  /** Where habits nudge each other, a whole place can be told to stop it for a while. */
  const calm = (p: string) => !!life.pastimes.nudge && game.offers(life, (x, key) => x === 'nudge' && key === 'calm').some((o) => o.args.where === `@${p}`)
    && h('div', { class: 'row' }, h('button', { onclick: act('nudge', 'calm', { where: `@${p}` }) }, 'Have them keep their elbows in'));
  /** What is known of those who are at the door is found out before anything else: somebody is about to answer them. */
  const asked: Generator<void, void>[] = [];
  const beside = (x: HabitDraft, answers: Answers) => { const it = foretold(game, session, x, answers); if (it) asked.push(it.work); return it?.el; };
  const ways = some.length > 0 && h('div', { class: 'ways' }, ...some);
  const visitors = callers(life).map((c, i) => h('article', { class: 'caller' },
    h('p', {}, `“${titleOf(game.pastimes, c.draft, life)}” is at the door.${c.done > 0 ? ` You had it do this ${times(c.done)}, in the life before.` : ''}${i === 0 ? ` ${sayLeaves(life)}` : ''}`),
    cards(game, life, c.draft, c.silent ? -1 : c.card),
    c.card >= 0 && h('p', { class: 'note' }, c.silent ? 'One of these is not what it was.' : 'The marked card is not what it was.'),
    beside(c.draft, AT_THE_DOOR),
    c.gift !== undefined && h('p', { class: 'note' }, `It brings ${c.gift} ennui along.`),
    h('div', { class: 'row' },
      h('button', { class: 'main', disabled: cardsHeld(life) + roomFor(life, c.draft) > mind(life), onclick: act('past', i === 0 ? 'in' : 'other') }, 'Let it in'),
      c.instead !== undefined && life.habits.some((x) => x.id === c.instead && x.on) && h('button', { onclick: act('past', 'swap') }, `In the place of “${nameIn(game, life, life.habits.find((x) => x.id === c.instead)!)}”`),
      i === 0 && h('button', { onclick: act('past', 'away') }, callers(life).length > 1 ? 'Send them both away' : 'Send it away'),
      cardsHeld(life) + roomFor(life, c.draft) > mind(life) && h('span', { class: 'note' }, 'There is no room for it.'))));
  const old = crowd(life);
  const sad = waiting(life);
  /** That is known better once it is known what each does on nights like this one. */
  const isLost = (x: Habit) => x.on && athome(life, x) && isAstray(game, session, x);
  const astray = life.habits.filter(isLost);
  /** What is known of a habit by now, where it is told. */
  const rows = new Map<number, { row: HTMLDetailsElement; line: HTMLElement; more: HTMLElement; last: HTMLElement; kin: HTMLElement }>();
  const so = h('p', {});
  // Whoever has several to spare wants to know what comes of leaving them all out.
  /** On a first evening nobody knows before they have come upon the nights to come. */
  const judges = !thing && isForetold(life) && life.habits.some((x) => x.on);
  /** What nobody sees to is found out last of all: what is wrong with habits that there are comes before it. */
  const nobody = !thing && canLookAhead(session) ? nobodySees(game, session, (draft) => edit(draft), (x) => { session.wake([x]); wokeNow(game, session, [x]); redraw(); }, (el) => many && helps(el), many) : undefined;
  if (judges) moveOn(game, session);
  /** That it is another evening since a moment ago. */
  const turned = h('div', {}, judges && ofWhen(session));
  const gone = h('section', { class: 'weighed' }, judges && wishing(game, session, () => { foldUp(); redraw(); }), so, turned, spared(session).length > 1 && h('div', { class: 'row' }, h('button', { onclick: () => several() }, 'Leave out several at once')));
  gone.hidden = !judges;
  /** What is to be done about each of many stands with it, so there only what is wanted is left to be said of all of them. */
  const ofAll = () => (!many ? sayAll(game, session) : allJudged(game, session) ? sayForWish(game, session) : '');
  if (judges) so.textContent = ofAll();
  const visit = (id: number) => {
    if (many && !thing && sought !== '') look('');
    const { row } = rows.get(id)!;
    for (let door = row.closest<HTMLDetailsElement>('.by-place'); door; door = door.parentElement!.closest<HTMLDetailsElement>('.by-place')) door.open = true;
    row.open = true;
    row.scrollIntoView({ block: 'start' });
    row.querySelector('summary')!.focus({ preventScroll: true });
  };
  /** What stands on the first screen: the few things that want something of the player, or that they might like to do, each by a name of its own. */
  const first = h('section', { class: 'first-calls', 'aria-label': 'What there is to do' });
  const lifted = new Map<string, HTMLElement>();
  const [waits, later] = [h('p', { class: 'note', role: 'status' }), h('div', {})];
  /** Puts something there, if there is room still. */
  const lifts = (key: string, el: HTMLElement): boolean => {
    if (lifted.has(key)) return true;
    if (lifted.size >= FIRST) return false;
    lifted.set(key, el);
    waits.before(el);
    return true;
  };
  /** Those that are only praised. */
  const isPraise = (key: string): boolean => best.some((x) => key === `h${x.id}`);
  /** What the page can help with has its place in front, before any that is only praised. */
  const helps = (el: HTMLElement): boolean => {
    const praised = [...lifted.keys()].filter(isPraise);
    if (praised.length > 0 && !lifted.has('nobody') && !reading()) {
      for (const key of praised) { lifted.get(key)!.remove(); lifted.delete(key); }
      lifts('nobody', el);
      stand = undefined;
      arrange();
    }
    if (!lifts('nobody', el)) return false;
    waits.textContent = '';
    return true;
  };
  /** Whether it is known what a habit could be written for. For that a place is kept from a night that is lent already, and wants nothing more. */
  let searched = !nobody;
  const nightFits = () => lifted.size < FIRST - (open || searched ? 0 : 1);
  if (many) {
    first.append(waits);
    if (night && open) lifts('asked', night);
  }
  /** Where each nudges the one below it, all of a place stay together in their order, and those that stand out are only named. */
  const chained = !!life.pastimes.nudge;
  /** Rows under each other: whoever waits for the same thing as others stands with them, and what that is is said once. Those that rest stand after all others, or a place of thirty would begin with them. */
  const laidOut = (all: readonly Habit[], first: readonly Habit[] = []): HTMLElement[] => {
    const { alone, groups } = byOccasion(all.filter((x) => !first.includes(x)));
    const together = groups.flat();
    for (const x of all) rows.get(x.id)!.row.classList.toggle('same-occasion', together.includes(x));
    return [...[...first, ...alone.toSorted((a, b) => Number(b.on) - Number(a.on))].map((x) => rows.get(x.id)!.row), ...groups.flatMap((lot) => [h('h4', {}, sayWhen(game, lot[0]!.when, life)), ...lot.map((x) => rows.get(x.id)!.row)])];
  };
  /** Those of a place that do the same thing, each such heap a line that opens and that says which of them nights are no worse without. */
  const heaps = new Map<string, { p: string; heap: Heap; door: HeapDoor }>();
  const heapOf = (p: string, heap: Heap): HeapDoor => {
    const key = `${p} ${heap.key}`;
    const door = heaps.get(key)?.door ?? heapDoor(game, session, {
      rows: (all) => (chained ? all.map((x) => h('button', { class: 'named-one', onclick: () => visit(x.id) }, nameIn(game, life, x))) : laidOut(all)),
      rests: (all) => { laysNow(game, session, all); redraw(); },
      several: (all) => several(all.map((x) => x.id)),
      wakes: (all) => { session.wake(all); wokeNow(game, session, all); redraw(); },
    });
    if (!heaps.has(key)) {
      stays(`heap ${key}`, door.el).addEventListener('toggle', () => { tellHeaps(); if (door.el.open) tryHeaps(OPENED); });
      stays(`heap ${key} rests`, door.resting);
    }
    heaps.set(key, { p, heap, door });
    return door;
  };
  /** Says of each heap what is known of it by now, and nothing where there are no nights to go by. Nothing changes places while somebody reads, and what they have found stays where they found it. */
  function tellHeaps() {
    for (const { heap, door } of heaps.values()) if (door.tell(judges ? restsIn(game, session, heap, verdict) : UNKNOWN) && !reading() && sought === '') door.lay(heap);
    for (const { p } of places) doors.get(p)!.more.textContent = [...heaps.values()].some((x) => x.p === p && x.door.spares()) ? 'some could rest' : '';
  }
  /** Which of a heap could rest is tried once it is known what each of them does: of those in sight at once, and of all others when nobody waits for anything. */
  function* restsOfHeaps(seen: boolean): Generator<void, void> {
    // The one that somebody has opened comes before those beside it.
    const due = () => [...heaps.values()].sort((a, b) => Number(b.door.el.open) - Number(a.door.el.open)).find(({ heap, door }) => (!seen || isSeen(door.el)) && heap.all.every((x) => !x.on || verdict(x)) && !restsIn(game, session, heap, verdict).over);
    for (let one = due(); one; one = due()) yield* findRests(game, session, one.heap, verdict, tellHeaps);
  }
  const heaping = new Set<boolean>();
  function tryHeaps(weight: number, seen = true) {
    if (heaping.has(seen) || !judges || heaps.size === 0) return;
    heaping.add(seen);
    inFrames((function* (): Generator<void, void> { try { yield* restsOfHeaps(seen); } finally { heaping.delete(seen); } })(), alive, weight);
  }
  /** Several with which the same is wrong, each such lot with one press for all of them. Those that a place has something to say about come first of all. */
  const aloud = h('div', {});
  /** Those that rest and would help with what is wanted, if they were woken. */
  const woken = h('section', { class: 'asleep' });
  let shown: readonly Lot[] = [];
  /** A lot that stands on the first screen takes a line or two there, and opens. */
  const isFirst = ({ key }: Lot) => lifted.has(`lot ${key}`);
  const lots = new Map<string, { first: boolean; el: HTMLDetailsElement; say: HTMLElement; does: HTMLElement; tells: HTMLElement; only: HTMLElement; spare: HTMLButtonElement; rest: HTMLButtonElement; choose: HTMLButtonElement; row: HTMLElement; read: HTMLDetailsElement; of: Lot }>();
  /** Those of several without whom nothing is left undone. */
  const others = (all: readonly Habit[]) => { const only = onlyOnes(life, all).flat(); return all.filter((x) => !only.includes(x)); };
  /** What is the matter and what is to be done about it are one line, which opens. Where the rows of the page have a place of their own, only their names are there, and lead to them. */
  const lotOf = (of: Lot) => {
    const [say, does, tells, rest, choose, read] = [h('span', {}), h('small', {}), h('p', {}), h('button', { class: 'main' }), h('button', {}, 'Leave out some of them'), h('details', { class: 'by-place' }, h('summary', {}, 'Read them'))];
    // Whose work nobody else does is said before the press, and one press does without them.
    const [only, spare] = [h('p', { class: 'in-your-name' }), h('button', {})];
    const row = h('div', { class: 'row' }, rest, spare, choose);
    const write = !!of.write && h('div', { class: 'row' }, h('button', { onclick: () => edit(mine.of.write!) }, 'Write one about that'));
    const mine = { first: isFirst(of), say, does, tells, only, spare, rest, choose, row, read, of, el: h('details', { class: `by-place lot${isFirst(of) ? ' first-lot' : ''}` }, h('summary', {}, h('span', {}, say, does)), tells, only, row, read, write) };
    rest.addEventListener('click', () => { laysNow(game, session, mine.of.all); redraw(); });
    spare.addEventListener('click', () => { laysNow(game, session, others(mine.of.all)); redraw(); });
    choose.addEventListener('click', () => several(mine.of.all.map((x) => x.id)));
    return mine;
  };
  /** What is to be done about several at once is tried on them together, whenever another lot has come to be shown. */
  const untried = () => shown.find(({ all }) => all.length > 1 && !knownWithout(game, session, all));
  let trying = false;
  function tryLots() {
    if (trying || !judges || !untried()) return;
    trying = true;
    inFrames((function* (): Generator<void, void> {
      for (let lot = untried(); lot; lot = untried()) {
        yield* ifWithout(game, session, lot.all);
        tellAll();
      }
      trying = false;
      // There is a button that waits for it.
    })(), alive, OPENED);
  }
  function tellLots(now: readonly Lot[]) {
    const moved = now !== shown;
    shown = now;
    if (moved) {
      for (const [key, { el, first: was }] of lots) if (!now.some((x) => x.key === key && isFirst(x) === was)) { el.remove(); lots.delete(key); }
      for (const of of now) {
        const lot = lots.get(of.key) ?? lotOf(of);
        lots.set(of.key, lot);
        lot.of = of;
        const those = [...of.all, ...of.good, ...of.also ?? []];
        const inside = many && !chained && !of.named;
        for (const el of lot.read.querySelectorAll('.named-one')) el.remove();
        lot.read.append(...those.map((x) => (inside ? rows.get(x.id)!.row : h('button', { class: 'named-one', onclick: () => visit(x.id) }, nameIn(game, life, x), of.does?.has(x.id) ? ' ' : '', of.does?.has(x.id) && h('small', {}, of.does.get(x.id)!)))));
        for (const x of those) if (inside) rows.get(x.id)!.row.classList.remove('same-occasion');
        if (inside && those.some((x) => x.id === (unfolded ?? from))) lot.el.open = lot.read.open = true;
        if (isFirst(of)) { lifted.get(`lot ${of.key}`)!.replaceWith(lot.el); lifted.set(`lot ${of.key}`, lot.el); }
        else if (of.loud) aloud.append(lot.el);
        else folds.append(lot.el);
      }
    }
    for (const { say, does, tells, only, spare, rest: all, choose, row, of } of lots.values()) {
      const without = knownWithout(game, session, of.all);
      const said = tellLot(game, life, of, without);
      say.textContent = said.say;
      does.textContent = said.does;
      reword(tells, said.more);
      tells.hidden = tells.textContent === '';
      all.textContent = `Let ${of.all.length === 2 ? 'both' : `all ${of.all.length}`} rest`;
      all.disabled = !without;
      const free = others(of.all);
      only.textContent = harms(without) ? '' : sayOnly(game, life, onlyOnes(life, of.all));
      only.hidden = of.all.length < 2 || only.textContent === '';
      spare.hidden = only.hidden || free.length === 0;
      spare.textContent = `Let ${free.length === 1 ? 'the other one' : `the other ${free.length}`} rest`;
      // What does harm all together is not offered, but some of them may do without.
      all.hidden = harms(without);
      // Where it costs a good deal elsewhere to leave all of them out, some of them are to be found that can be spared.
      const some = harms(without) || (!!without?.wish && without.odds.better < 0);
      choose.classList.toggle('main', some);
      // The one after which nothing is left undone is lit.
      all.classList.toggle('main', !some && spare.hidden);
      spare.classList.toggle('main', !some && !spare.hidden);
      row.hidden = of.all.length < 2;
    }
    tryLots();
  }
  /** What one that wants an answer is waiting for. */
  const asksFor = (x: Habit) => (sad.includes(x) ? 'It waits to be thanked. ' : undone?.by === x.id ? `This evening it ${undone.say}, after your own hand had been at that. ` : '');
  /** What one of them has last undone of what the player's own hand had done this evening. */
  const undone = undoesHands(session);
  /** Those that stand out, once that is known. */
  let stand: readonly Habit[] | undefined;
  /** Those that do the most good: they stand in front where nothing else wants to, and else come first in their place. */
  let best: readonly Habit[] = [];
  /** Whether all of them was known when the page was last put in order, and whether it has been put in order at all. */
  let [knew, laid] = [false, false];
  const reading = () => [...rows.values()].some(({ row }) => row.open || row.contains(document.activeElement));
  /** Puts the child of a habit beside it, with how the last absence would have gone its way, if it was there. */
  const akin = (id: number, now?: Book) => {
    const x = life.habits.find((y) => y.id === id)!;
    const child = rivalOf(session, x);
    if (child) rows.get(id)!.kin.replaceChildren(duel(game, session, child, now, redraw));
  };
  const verdict = (x: Habit) => verdictOf(game, session, x);
  /** What the night that somebody works at would come to without one of them, or with other words on it, where the page advises that and it is worse: the advice goes by all places together, and that night by one thing. */
  const costs = new Map<number, { of: string; say: string }>();
  /** For which advice, in which evening. */
  const costOf = ({ word, way }: Verdict): string => JSON.stringify([word, way?.draft, tonight(game, session).now]);
  function* weighs(): Generator<void, void> {
    for (const x of life.habits) {
      const v = verdict(x);
      if (!v || costs.get(x.id)?.of === costOf(v)) continue;
      costs.set(x.id, { of: costOf(v), say: yield* sayAgainst(session, x, v) });
      if (costs.get(x.id)!.say) judged(x);
    }
  }
  /** What has changed since another number was told of one that has been opened. */
  const since = new Map<number, string>();
  /** Says what is to be said of a habit, in the list and where it is opened. */
  const judged = (x: Habit) => {
    const [at, v] = [rows.get(x.id), verdict(x)];
    const blamed = at && !v?.word ? complainedOf(game, session, x) : '';
    if (blamed) return at!.line.replaceChildren(quoted(blamed));
    if (!at || !v) return;
    if (x.done === 0) at.row.querySelector('.its-cards')!.replaceChildren(...brief(x));
    const but = costs.get(x.id)?.of === costOf(v) ? costs.get(x.id)!.say : '';
    at.row.classList.toggle('good', v.word === 'leave' && weightOf(v) > 0);
    at.row.classList.toggle('harm', isBad(v));
    if (astray.includes(x) && !isLost(x)) {
      astray.splice(astray.indexOf(x), 1);
      at.row.querySelector('summary .lost')?.remove();
    }
    // One that says itself what is wrong with it has said all there is to say.
    if (v.word === 'redo' && (astray.includes(x) || inVain(life, x, session))) return at.line.replaceChildren(REDO);
    // Of one of many that nothing is to be done about the number says enough, but for the best of them. Of any other it is only said where there is something to say.
    const full = (many ? !stand?.includes(x) && !best.includes(x) : !saysSomething(game, v) && !v.undone) ? '' : `${stand?.includes(x) && !chained ? asksFor(x) : ''}${sayVerdict(game, life, x, v, 0, shown.some(({ loud, all, good, named }) => loud && !named && (all.includes(x) || good.includes(x))))}${but && ` ${but}`}`;
    // What is wanted is named by what comes of it, right after that.
    const say = v.wish ? full.replace(/(Keep it|Let it rest), for [^.]*\./, '$1.') : full;
    const much = (beside: string) => { const number = sayNumber(game, x, v, beside !== ''); if (!number || (v.wish && beside)) return ''; const el = h('b', { class: 'worth-number' }, number); looksLike(el, howOf(v)); return el; };
    at.line.replaceChildren(much(say), say);
    const twin = v.way && !v.way.child ? twinOf(life, v.way.draft) : undefined;
    const number = much(sayVerdict(game, life, x, v, 2));
    const made = h('p', { class: 'made-of', hidden: at.more.querySelector<HTMLElement>('.made-of')?.hidden ?? true }, sayPoints(game, v.odds, v.wish));
    const more = h('div', {}, h('p', {}, number && h('button', { class: 'points', 'aria-label': 'What this number is', onclick: () => { made.hidden = !made.hidden; } }, number), `${sayVerdict(game, life, x, v, 2)}${but && ` ${but}`} ${since.get(x.id) ?? ''}`.trimEnd()), number && made, h('p', { class: 'in-your-name' }, sayGivers(game, life, twin ? giversIn(game, life, [twin]) : [])), v.way ? h('div', { class: 'row' }, v.way.child ? h('button', { class: 'main', disabled: !canLet(game, life, x.id), onclick: act('children', 'let', { which: `h${x.id}` }) }, 'Let it have its way') : twin ? h('button', { class: 'main', disabled: cardsHeld(life) - roomFor(life, x) + roomFor(life, twin) > mind(life), onclick: () => instead(x, twin) }, 'Wake that one in its place') : h('button', { class: 'main', onclick: leave(x, () => edit(x, v.way!.at, v.way!.draft)) }, 'Try it like that'), v.way.child && !canLet(game, life, x.id) && h('span', { class: 'note' }, NO_ROOM)) : '',
      crossed(v).length > 0 ? h('div', { class: 'row' }, ...crossed(v).flatMap((id) => { const other = life.habits.find((y) => y.id === id); return other ? [h('button', { onclick: () => visit(id) }, `Go to “${nameIn(game, life, other)}”`)] : []; })) : '');
    // Whoever is about to press something there finds it where it was.
    if (at.row.open && more.innerHTML === at.more.innerHTML) return;
    const held = at.more.contains(document.activeElement) ? document.activeElement!.textContent : undefined;
    at.more.replaceChildren(...more.childNodes);
    if (held !== undefined) [...at.more.querySelectorAll('button')].find((y) => y.textContent === held)?.focus({ preventScroll: true });
  };
  /** What was asked of it in the last night, for whoever opens it. */
  const lastNight = (x: Habit, book?: Book) => {
    const [then, a] = [book?.habits.find((y) => y.id === x.id && y.on), book?.asked.get(x.id)];
    if (then && a) rows.get(x.id)!.last.textContent = `${nightOf(session.night()!).replace(/^./, (c) => c.toUpperCase())}${x.made >= session.night()!.to ? ', as it was then' : ''}: ${sayAsked(game, life, then, a, book!.why).replace(/^./, (c) => c.toLowerCase())}`;
  };
  /** What there is to be seen of one that is opened is of as many nights as over its cards, also where fewer said that it matters little. */
  const inFull = (x: Habit) => {
    // One that rests says what it would be if it were woken.
    if (!x.on && judges && !thing) return void (rows.get(x.id)!.more.childElementCount === 0 && rows.get(x.id)!.more.append(foretoldAlone(game, session, x, ASLEEP, (v) => { const key = rows.get(x.id)!.row.querySelector('.wake'); if (key) key.textContent = sayWake(v); }, OPENED) || ''));
    if (!judges || !x.on || !allJudged(game, session)) return;
    inFrames((function* (): Generator<void, void> {
      const { odds, wish } = yield* judgeOne(game, session, life.habits, x);
      judged(x);
      if (since.has(x.id) && !verdict(x)?.before) return;
      since.set(x.id, yield* sayOtherwise(game, session, x, { ...odds, wish }));
      judged(x);
    })(), alive, OPENED);
  };
  /** Only what somebody has before their eyes is asked again as soon as its number is not of now. */
  const sees = (x: Habit): boolean => isSeen(rows.get(x.id)?.row);
  /** One of them is known better since all of them were last told of, and when that was. */
  let [news, told] = [false, 0];
  const tellAll = () => {
    [news, told] = [false, performance.now()];
    reword(so, ofAll());
    if (many) arrange();
    else if (allJudged(game, session)) tellLots([...wishLots(game, session, []), ...shortLots(game, session), ...wornLots(game, session, verdict)]);
  };
  /** One of them is known, or is asked again just now, or all of them are known. */
  const heard = (x?: Habit) => {
    for (const y of x ? [x] : life.habits) judged(y);
    // To put the page in order takes as long as to judge one of them, so that is not done for each.
    if (x) news = true;
    else tellAll();
  };
  /** Once all is known somebody may stay here, and a village goes on. A number that is not of now looks like that, and is asked again as soon as somebody sees it. */
  const watch = () => {
    if (!judges) return;
    let busy = false;
    const old = new Map(life.habits.map((x) => [x.id, howOf(verdict(x) ?? {})]));
    const at = setInterval(() => {
      if (!alive()) return clearInterval(at);
      if (document.hidden) return;
      if (!busy) moveOn(game, session);
      const when = ofWhen(session);
      if ((when ? when.textContent : '') !== turned.textContent) turned.replaceChildren(when || '');
      if (busy) return;
      for (const x of life.habits) {
        const how = howOf(verdict(x) ?? {});
        if (how !== old.get(x.id)) judged(x);
        old.set(x.id, how);
      }
      // Another evening has other nights, also for what could rest.
      if (!isAnyDue(game, session, sees)) return tryHeaps(BELOW);
      busy = true;
      inFrames((function* (): Generator<void, void> { yield* judgeAll(game, session, heard, own, sees); yield* weighs(); })(), alive, OPENED, { each: (_, over) => { if (news && performance.now() - told >= AGAIN) tellAll(); if (over) busy = false; } });
    }, 1000);
  };
  const hands = h('div', { class: 'by-place' });
  const alive = () => (thing ? hands : gone).isConnected;
  const book = goThrough(game, session, alive, (now) => {
    // Who did something to it is known once the absence has been lived again.
    if (thing) tellHands(thing);
    // Whichever is opened later hears of it then.
    for (const x of life.habits) if (rows.get(x.id)?.row.open) { lastNight(x, now); akin(x.id, now); }
  }, { ways: rivals(session).filter((r) => !r.parent) });
  inFrames((function* (): Generator<void, void> {
    // Whoever is at the door comes first.
    for (const one of asked) yield* one;
    if (judges) yield* judgeAll(game, session, heard, own, sees);
    if (judges) {
      yield* weighs();
      yield* liveClosely(game, session);
      tellAll();
      // Also while somebody looks for one, when nothing is laid out anew.
      tryHeaps(BELOW, false);
    }
    if (nobody) yield* nobody.work;
    searched = true;
    if (many) arrange();
  })(), alive, BUDGET, { each: (_, over) => { if (news && performance.now() - told >= AGAIN) tellAll(); if (over) watch(); } });
  /** One habit, to be opened. */
  const rowOf = (habit: Habit): HTMLDetailsElement => {
    const so = habit.on && athome(life, habit) ? nudgedSo(life, habit) : undefined;
    const [line, more, last, kin] = [h('small', { class: 'worth' }), h('div', { class: 'to-do' }), h('p', { class: 'note' }), h('div', {})];
    const row: HTMLDetailsElement = h('details', {
      class: `habit${from === habit.id ? ' was-at' : ''}${habit.on ? '' : ' resting'}${so && nextTo(life, habit) ? ` nudges${so.last === 'moved' ? ' went' : ''}` : ''}`, open: single || unfolded === habit.id, name: 'habit',
      ontoggle: () => {
        if (row.open) [unfolded, from] = [habit.id, undefined];
        else if (unfolded === habit.id) unfolded = undefined;
        if (row.open) lastNight(habit, book);
        if (row.open) inFull(habit);
        if (row.open) akin(habit.id, book);
        else if (many) arrange();
      },
    },
    h('summary', {}, h('span', {}, nameIn(game, life, habit), ' ', h('small', { class: 'its-cards' }, ...brief(habit)), ' ', under(life) === habit && h('small', { class: 'lost' }, 'The cat lies on it, and it does not get up.'), astray.includes(habit) ? h('small', { class: 'lost' }, sayLost(game, life, habit))
      : inVain(life, habit, session) && h('small', { class: 'lost' }, `${capital(sayInVain(session, habit))}.`, h('span', { class: 'hurdle' }, ` ${sayHurdle(game, session, habit)}`)), line)),
    more,
    athome(life, habit) ? cards(game, life, habit, (inVain(life, habit, session) ? hurdle(habit) : habit.calls.at(-1)?.card) || -1) : h('p', {}, away(habit)),
    // What is to be done with it is in reach of its cards, and what it has done comes after that.
    habit.nature ? h('div', { class: 'row' }, habit.on ? h('button', { onclick: say(habit, false) }, 'Break the habit')
      : h('button', { onclick: () => { session.send({ do: 'rest', id: habit.id, on: true }); redraw(); } }, 'Wake it')) : h('div', { class: 'row' },
      h('button', { onclick: leave(habit, () => edit(habit, habit.calls.at(-1)?.card || -1)) }, session.begun.some((x) => x.draft.id === habit.id) ? 'Go on rewriting it' : 'Rewrite it'),
      h('button', { onclick: leave(habit, () => edit({ name: nameOf(game.pastimes, habit), when: habit.when, ifs: habit.ifs, dos: habit.dos })) }, 'Copy'),
      h('button', {
        class: habit.on ? '' : 'wake',
        onclick: () => {
          if (habit.on) laysNow(game, session, [habit]);
          else { session.wake([habit]); wokeNow(game, session, [habit]); }
          redraw();
        },
        disabled: !habit.on && cardsHeld(life) + roomFor(life, habit) > mind(life),
      }, habit.on ? 'Let it rest' : 'Wake it'),
      h('button', {
        onclick: (e: Event) => {
          const button = e.currentTarget as HTMLElement;
          if (button.dataset.sure) {
            session.send({ do: 'forget', id: habit.id });
            redraw();
          }
          button.dataset.sure = 'yes';
          button.textContent = 'Really forget it';
        },
      }, 'Forget it')),
    last,
    h('p', { class: 'note' }, habit.on ? [tell(habit), sayTurn(game, life, habit), wasted(life, habit) > 0 && `${wasted(life, habit)} of its turns came to nothing.`].filter(Boolean).join(' ') : 'Resting.'),
    habit.on && turns(game, life, habit, (before) => { session.send({ do: 'turn', id: habit.id, before }); redraw(); }),
    sad.includes(habit) && h('div', { class: 'row' }, h('button', { class: 'main', onclick: act('thanks', 'thank', { whom: `h${habit.id}` }) }, sad.length > 1 ? 'Thank it and nobody else' : 'Say thank you'),
      h('span', { class: 'note' }, `Until somebody does, it lets ${grievance(life, habit).offended ? 'four of five' : 'two of three'} things pass.${sad.length > 1 ? ' The others who wait for it will notice.' : ''}`)),
    habit.on && !!catOf(life)?.at && h('div', { class: 'row' }, h('button', { onclick: under(life) === habit ? act(CAT, 'lift') : act(CAT, 'lay', { whom: `h${habit.id}` }) }, under(life) === habit ? 'Lift the cat down' : 'Put the cat on it'),
      h('span', { class: 'note' }, under(life) === habit ? 'Nobody gets up who has a cat on them.' : 'It does nothing then for ten minutes, or until the cat is lifted down.')),
    so && h('div', { class: 'row' },
      h('span', { class: 'note' }, sayNudge(game, life, habit, so.often)),
      h('button', { onclick: act('nudge', 'poke', { whom: `h${habit.id}` }) }, 'Nudge it'),
      !habit.nature && h('button', { onclick: move(habit, -1) }, 'Move it up'), !habit.nature && h('button', { onclick: move(habit, 1) }, 'Move it down')),
    before(life, habit) && h('div', { class: 'row' }, h('button', { onclick: act('children', 'home', { which: `h${habit.id}` }) }, `Have “${nameIn(game, life, before(life, habit)!)}” back`),
      h('span', { class: 'note' }, 'That is how you had written it.')),
    kin,
    habit.on && habit.calls.some((c) => c.card > 0 || c.by !== undefined) && why(game, life, habit, (at) => session.why.at(habit.id, at) ?? book?.why.at(habit.id, at), () => session.knows('why')),
    canBe(habit) && h('div', { class: 'row' },
      h('button', { disabled: life.ennui < natureCost(life), onclick: say(habit, true) }, `Make it second nature (${natureCost(life)} ennui)`),
      h('span', { class: 'note' }, 'You stop noticing it, so it takes no room, and nobody can change what they do not notice.')));
    rows.set(habit.id, { row, line, more, last, kin });
    akin(habit.id, book);
    judged(habit);
    if (row.open) lastNight(habit, book);
    return row;
  };
  /** Whoever has a hand in a thing, by what they wait for, with whose word is the last. Of many a few are seen at once. */
  function tellHands(of: Thing) {
    if ([...rows.values()].some(({ row }) => row.open || row.contains(document.activeElement))) return;
    const found = handsIn(game, session, of);
    // Whoever has done nothing here is no answer to whose doing it was.
    const [all, idle] = [found.filter((y) => y.did || y.yielded), found.filter((y) => !y.did && !y.yielded)];
    const [latest, few] = [latestOf(all), theHands(all, (x) => Math.abs(verdict(x)?.odds.by ?? 0))];
    const cause = game.pastimes.get(of.p)!.whose?.(session.life.pastimes[of.p]!.s, of.what);
    const [so, own] = [cause && sayCause(session, cause, latest), sayOwn(session, of, cause)];
    const named = (x: Habit) => h('button', { class: 'who-did', onclick: () => (rows.has(x.id) ? visit(x.id) : edit(x)) }, `“${nameIn(game, life, x)}”`);
    const word = ({ x }: Hand) => {
      const asked = life.habits.filter((y) => y.on && waitsLike(x, y));
      if (asked.length < 2 || turnOf(life, x) || found.findLast((y) => y.still && waitsLike(x, y.x))?.x !== x) return '';
      const after = asked.length - 1 - asked.indexOf(x);
      return after === 0 ? 'It has the last word.' : `${after} more ${after === 1 ? 'is' : 'are'} asked after it, about something else.`;
    };
    const lots = (those: readonly Hand[]) => those.flatMap((y, i) => {
      const row = rowOf(y.x);
      row.classList.add('same-occasion');
      row.querySelector('summary > span')!.append(' ', h('small', { class: `did-here${y === latest ? ' latest' : ''}` }, sayHand(session, y.x, y.did)), ' ', y.yielded ? h('small', { class: 'did-here' }, sayYielded(session, y.yielded)) : '', ' ', h('small', { class: 'last-word' }, word(y)));
      return [i === 0 || !waitsLike(y.x, those[i - 1]!.x) ? h('h4', {}, sayWhen(game, y.x.when, life)) : '', row];
    });
    /** Those who wait for the same stand together, in the order of the first of them. */
    const sorted = (those: readonly Hand[]) => those.flatMap((y, i) => (those.findIndex((z) => waitsLike(y.x, z.x)) === i ? those.filter((z) => waitsLike(y.x, z.x)) : []));
    const others = all.filter((y) => !few.includes(y));
    const [wasOpen, idleOpen] = ['others', 'idle'].map((x) => !!hands.querySelector(`details.${x}[open]`));
    const rest = others.length > 0 && h('details', { class: 'by-place others', open: wasOpen }, h('summary', {}, `${others.length} more have a hand in it`), ...lots(sorted(others)));
    const could = idle.length > 0 && h('details', { class: 'by-place idle', open: idleOpen }, h('summary', {}, `${idle.length === 1 ? 'One' : idle.length} would do something here if ${idle.length === 1 ? 'it' : 'they'} were called now`), ...lots(sorted(idle)));
    hands.replaceChildren(
      ...(so ? [h('p', {}, so.before, so.h && named(so.h), so.after)] : []),
      ...(cause && isLatest(cause, latest) ? [own && h('p', {}, own)].filter((x) => x !== '') : [h('p', {}, own, own && ' ', sayLatest(session, latest), latest && isKnown(session) && named(latest.x))]),
      ...lots(sorted(few)), rest || '', could || '');
  }
  if (thing) {
    tellHands(thing);
    return hands;
  }
  const [standOut, folds] = [h('section', { 'aria-label': 'What wants something of you' }), h('div', { class: 'folded-up' })];
  // That there is a child is worth no look: it is brought up where its way is the better one, and that is something to do.
  const asks = (x: Habit) => astray.includes(x) || inVain(life, x, session) || sad.includes(x) || complainedOf(game, session, x) !== '';
  /** Something that is folded up, and stays as somebody has left it. */
  const stays = <T extends HTMLElement>(key: string, el: T): T => {
    if (el instanceof HTMLDetailsElement) { el.open = opened.has(key); el.addEventListener('toggle', () => { if (el.open) opened.add(key); else opened.delete(key); }); }
    return el;
  };
  const doors = new Map(places.map(({ p }) => {
    const [n, more] = [h('small', {}), h('small', { class: 'does' })];
    // Those of the page that somebody comes from are what they are looking for, unless there are too many to look through.
    const door: HTMLDetailsElement = h('details', { class: 'by-place', open: opened.has(p) || (p === own && !opened.has(`${p}${SHUT}`) && !isCrowd(life)), ontoggle: () => { opened.delete(door.open ? `${p}${SHUT}` : p); opened.add(door.open ? p : `${p}${SHUT}`); if (door.open) tryHeaps(OPENED); } }, h('summary', {}, h('span', {}, game.pastimes.get(p)?.name ?? '', ' ', n, more)));
    return [p, { door, n, more }] as const;
  }));
  /** Whatever else wants something of the player than what stands on the first screen. */
  const further = stays(MORE, h('details', { class: 'by-place' }, h('summary', {}), aloud, standOut));
  if (nobody) stays(NOBODY, nobody.el);
  const apart = (x: Habit) => shown.some(({ all, good, named }) => !named && (all.includes(x) || good.includes(x)));
  const names = new Map<number, { el: HTMLElement; say: HTMLElement }>();
  const nameOnly = (x: Habit) => {
    const say = h('small', {});
    const el = h('button', { class: 'named-one', onclick: () => visit(x.id) }, nameIn(game, life, x), ' ', say);
    names.set(x.id, { el, say });
    return el;
  };
  const sayWants = (x: Habit) => (astray.includes(x) ? `${sayLost(game, life, x)} ` : inVain(life, x, session) ? `${capital(sayInVain(session, x))}. ` : asksFor(x));
  /** What had been read when this page was laid out: whatever somebody reads on it stays before them. */
  const then: Pick<Session, 'life' | 'said'> = { life, said: session.said };
  /** Whether all that one wants is that somebody hears what its place says of it, and they have. */
  const isRead = (x: Habit): boolean => {
    const tale = complaintOf(game, session, x);
    return !!tale && isHeard(then, x, tale) && !astray.includes(x) && !inVain(life, x, session) && !sad.includes(x) && undone?.by !== x.id && !['rest', 'change'].includes(verdict(x)?.word ?? '');
  };
  /** What stands on the first screen of that is read there, whatever the page is still finding out. */
  const reads = () => {
    const at = setInterval(() => { if (!alive()) clearInterval(at); else if (!document.hidden) readsOn(); }, TICK);
  };
  const readsOn = () => {
    for (const [key, el] of lifted) {
      const lot = shown.find((x) => key === `lot ${x.key}` && !x.named);
      const those = (lot ? lot.all : life.habits.filter((x) => key === `h${x.id}`)).flatMap((x) => { const tale = complaintOf(game, session, x); return tale ? [{ x, tale }] : []; });
      if (!isSeen(el)) continue;
      const long = readingTime(el.querySelector('summary')?.textContent?.length ?? 0, false);
      for (const { x, tale } of those) seesTold(session, x, tale, TICK, long);
    }
  };
  /** Puts those that want something where they are seen at once, and all others in their place. Nothing moves while somebody reads one of them. */
  function arrange() {
    // Those that have a hand in one thing are laid out by `tellHands`, and there is nothing else on that page. Whoever looks for one has those that they have found, and each of them is in one place only.
    if (thing || sought !== '') return;
    const known = allJudged(game, session);
    const worn = known ? wornLots(game, session, verdict) : [];
    const few = theFew(session, verdict, asks).filter((x) => !worn.some(({ all, good }) => all.includes(x) || good.includes(x)));
    const next = few.filter((x) => wants(x, verdict, asks) || undone?.by === x.id);
    const finest = few.filter((x) => !next.includes(x));
    const quiet = chained || !known ? [] : life.habits.filter((x) => x.on && !few.includes(x) && !worn.some(({ all, good }) => all.includes(x) || good.includes(x)));
    // That some do nothing just now is no matter while there is room for them.
    const found = [...(known ? [...wishLots(game, session, worn.flatMap(({ all }) => all)), ...shortLots(game, session)] : []), ...worn, ...quietLots(game, session, quiet, verdict).filter(({ key }) => key !== 'idle' || cramped)].filter(({ all, also = [] }) => all.length + also.length > 0);
    const other = (a: readonly Habit[], b: readonly Habit[]) => a.length !== b.length || a.some((x, i) => x !== b[i]);
    const moves = !stand || (!reading() && (known !== knew || other(next, stand) || other(finest, best) || found.length !== shown.length || found.some(({ key, all, good }, i) => key !== shown[i]!.key || other(all, shown[i]!.all) || other(good, shown[i]!.good))));
    if (moves) {
      [stand, best, knew] = [next, finest, known];
      const row = (x: Habit) => (chained ? names.get(x.id)?.el ?? nameOnly(x) : rows.get(x.id)!.row);
      const lifting = (all: readonly Habit[]) => all.map((x) => ({ key: `h${x.id}`, el: () => row(x) }));
      const loud = (all: readonly Lot[]) => all.map((x) => ({ key: `lot ${x.key}`, el: () => h('div', {}) }));
      const lots = found.filter((x) => x.loud);
      const calls = [...lifting(stand.filter((x) => !isRead(x))), ...loud(lots.filter((x) => x.named || !x.all.every(isRead)))];
      // What stands there already stays for as long as it wants something, so that nothing changes places under a finger.
      // A night that is asked for has its place before theirs, once all of it is known.
      const praised = calls.length === 0 && (known || !judges) ? lifting(best) : [];
      for (const [key, el] of lifted) if (/^(h|lot )/.test(key) && ![...calls, ...praised].some((x) => x.key === key)) { lifted.delete(key); el.remove(); }
      for (const { key, el } of calls) if (!lifted.has(key) && lifted.size < FIRST) lifts(key, el());
      if (night && known && nightFits()) lifts('asked', night);
      for (const { key, el } of praised) lifts(key, el());
      for (const x of [...stand, ...best]) rows.get(x.id)!.row.classList.remove('same-occasion');
      standOut.replaceChildren(...stand.filter((x) => !lifted.has(`h${x.id}`)).map(row));
      const more = [...stand.map((x) => `h${x.id}`), ...lots.map((x) => `lot ${x.key}`)].filter((key) => !lifted.has(key)).length;
      further.hidden = more === 0;
      further.firstElementChild!.textContent = sayMore(more);
    }
    // Whoever has seen to that reads how it stands where nothing else wants them.
    if (night && !lifted.has('asked') && (known || !judges)) { if (nightFits()) lifts('asked', night); else if (!later.contains(night)) later.append(night); }
    const [far, awake] = [judgedSoFar(game, session), life.habits.filter((x) => x.on).length];
    const more = stand!.length > 0 ? 'whatever else' : 'whatever';
    // The best want nothing.
    const isCalm = [...lifted.keys()].every(isPraise) && further.hidden;
    reword(waits, !judges || (known && !isCalm) ? '' : known ? 'Nothing here wants anything of you.' : far < awake ? `The page goes through nights like this one, for ${more} wants something of you: ${far} of ${awake} habits.` : sayTrying(game, session));
    tellLots(moves ? found : shown);
    // Whoever has come to stand out, or does no longer, says more or less for it.
    if (moves) for (const x of life.habits) judged(x);
    for (const x of [...stand!, ...best]) {
      const [name, { row, line }] = [names.get(x.id), rows.get(x.id)!];
      name?.el.classList.toggle('harm', row.classList.contains('harm'));
      if (name) name.say.textContent = sayWants(x) + line.textContent!;
    }
    if (!moves) return tellHeaps();
    for (const { p, all } of places) {
      const [{ door, n }, others] = [doors.get(p)!, chained ? all : all.filter((x) => !stand!.includes(x) && !lifted.has(`h${x.id}`) && !apart(x))];
      door.hidden = others.length === 0;
      n.textContent = sayCount(others);
      for (const el of door.querySelectorAll('h4')) el.remove();
      const { heaps: mine, alone: single } = heapsOf(game, life, others);
      for (const [key, x] of heaps) if (x.p === p && !mine.some((y) => `${p} ${y.key}` === key)) { x.door.el.remove(); heaps.delete(key); }
      door.append(...mine.map((heap) => { const it = heapOf(p, heap); it.lay(heap); return it.el; }));
      door.append(...(chained ? others.map((x) => rows.get(x.id)!.row) : laidOut(single, best.filter((x) => single.includes(x)))));
      // Whoever has just laid one to rest still has it before them, and so has whoever comes back from its cards.
      const mineIs = (x: Habit) => x.id === unfolded || (!laid && x.id === from);
      if (others.some(mineIs)) door.open = true;
      for (const { all } of mine) for (const x of all) if (mineIs(x) && !chained) for (let up = rows.get(x.id)!.row.parentElement!.closest<HTMLDetailsElement>('details'); up && up !== door; up = up.parentElement!.closest('details')) up.open = true;
    }
    laid = true;
    tellHeaps();
    // A heap can have others in it than before. Those that nobody looks at come after what nobody sees to.
    if (known) { tryHeaps(OPENED); tryHeaps(BELOW, false); }
  }
  const [hits, found, marks] = [h('div', { class: 'by-place' }), h('p', { class: 'note', role: 'status' }), new Set<HTMLElement>()];
  const field = h('input', { type: 'search', 'aria-label': 'Find a habit', placeholder: 'Find one: a word, a place, a name', oninput: () => look(field.value) });
  /** Those that somebody looks for stand below the field, and all else is put away meanwhile. With nothing in it all of it is as it was. */
  function look(text: string) {
    sought = text.trim();
    if (field.value.trim() !== sought) field.value = text;
    for (const el of marks) el.remove();
    marks.clear();
    page.classList.toggle('finding', sought !== '');
    if (sought === '') {
      // Whatever stood on the first screen and has been found is back in its place there.
      for (const el of lifted.values()) waits.before(el);
      hits.replaceChildren();
      found.textContent = '';
      stand = undefined;
      return arrange();
    }
    const all = find(game, session, sought);
    found.textContent = all.length === 0 ? 'Nothing here goes by that.' : `${all.length} of ${life.habits.length}.${all.every((y) => y.did) ? ' What each of them did stands last.' : ''}`;
    hits.replaceChildren(...all.map(({ x, did }) => {
      const { row } = rows.get(x.id)!;
      row.classList.remove('same-occasion');
      if (did) {
        const note = h('small', { class: 'did-here latest' }, did);
        marks.add(note);
        row.querySelector('summary > span')!.append(' ', note);
      }
      return row;
    }));
  }
  if (many) {
    for (const x of life.habits) rowOf(x);
    arrange();
    folds.prepend(...places.flatMap(({ p }) => [calm(p) || '', doors.get(p)!.door]));
    reads();
  }
  if (judges) tellAll();
  const awake = life.habits.filter((x) => x.on).length;
  const notes = [h('p', { class: 'note' }, `${awake === 1 ? 'Your habit takes' : `Your ${awake} habits take`} ${cardsHeld(life)} of the ${mind(life)} cards that you can keep in mind.${awake < life.habits.length ? ` ${life.habits.length - awake} more ${life.habits.length - awake === 1 ? 'is' : 'are'} at rest.` : ''}`)];
  const quote = (some: readonly string[]) => some.map((x) => `“${x}”`).join(', ');
  const page = h('div', { class: 'all-habits' });
  /** What they were writing when they closed the page over it: the last of it, and all that is older behind a line of its own. */
  const [last, ...older] = (thing ? [] : session.begun).map((x) => {
    const [old, { when, dos }] = [life.habits.find((y) => y.id === x.draft.id), x.draft];
    const said = Array.from({ length: cardsIn(x.draft) }, (_, at) => (at === 0 && when.key === '' ? '…' : sayCard(game, life, x.draft, at)));
    return h('button', { class: 'wide begun', onclick: () => edit(old ?? x.from) }, old ? `Go on rewriting “${nameIn(game, life, old)}”` : 'Go on with what you were writing', h('small', {}, capital([...said, ...(dos.length === 0 ? ['…'] : ['.'])].join(', ').replace(/, \.$/, '.'))));
  }).reverse();
  const begun = last ? [last, ...(older.length > 0 ? [h('details', { class: 'by-place' }, h('summary', {}, `${older.length} older`), ...older)] : [])] : [];
  // Whoever has seen the dot on the button comes for the new words. Those that are only counted stand among the last in the list of words.
  const said = words.length > 0 ? `New words for it: ${quote(words.slice(0, SOME))}${words.length > SOME ? `, and ${words.length - SOME} more` : ''}.` : many ? '' : `Trying it out is free. To keep it takes ${BLANK_COST} ennui, or less where it does something that you are tired of.`;
  const anew = life.habits.length > 0 && h('button', { class: 'wide', onclick: () => edit(blank(own)) }, 'Write one from nothing', said && h('small', {}, said));
  if (many) first.append(...[...begun, anew, ways].filter((x) => x !== false));
  const rest = asleep(game, session, (all) => { wokeNow(game, session, all); redraw(); }, many ? woken : undefined);
  page.append(...[
    old.length > 0 && h('section', { class: 'caller' }, h('p', {}, old.length > 1 ? 'One of them can stay, exactly as it was.' : 'It can stay, exactly as it was.', ` ${sayLeaves(life)}`), ...old.map((x) => h('article', {},
      cards(game, life, x),
      beside({ name: x.name, when: x.when, ifs: x.ifs, dos: x.dos }, AT_THE_DOOR),
      h('div', { class: 'row' }, h('button', { disabled: cardsHeld(life) + roomFor(life, x) > mind(life), onclick: act('past', 'take', { which: `h${x.id}` }) }, 'This one'),
        h('span', { class: 'note' }, x.done === 0 ? 'You never had it do this.' : `You had it do this ${times(x.done)}.`))))),
    ...visitors,
    ...(many ? [first, further, woken, nobody?.el, h('section', { class: 'find-one' }, field, found, hits), folds, rest, later]
      : [night, ways, rest, aloud,
        !few && astray.length > 0 && h('div', { class: 'astray' }, ...astray.slice(0, HARM).map((x) => h('button', { onclick: () => visit(x.id) }, sayLost(game, life, x, `“${nameIn(game, life, x)}”`))),
          astray.length > HARM && h('p', { class: 'note' }, `And ${astray.length - HARM} more like that.`)),
        life.habits.length === 0 && h('p', {}, 'You have no habits yet. Do something until you are sick of it.'),
        ...places.flatMap(({ p, all }) => [places.length > 1 && h('h3', {}, game.pastimes.get(p)?.name ?? ''), calm(p), ...all.map(rowOf)]), nobody?.el, ...begun, anew]),
    gone, ...notes,
  ].filter((x): x is HTMLElement => !!x));
  if (many && sought !== '') look(sought);
  return page;
}

/** What of a kind has been met, in that order, but the words of the pastime it is wanted for come first. */
const metOf = (life: Life, kind: string, own: string): { p: string; key: string }[] =>
  Object.keys(life.firsts).filter((k) => k.startsWith(kind + ':')).map((k) => {
    const name = k.slice(kind.length + 1);
    const dot = name.indexOf('.');
    return { p: name.slice(0, dot), key: name.slice(dot + 1) };
  })
    // What is known from another life waits for the pastime it belongs to.
    .filter((x) => life.pastimes[x.p] || x.p === MIND).sort((a, b) => Number(b.p === own) - Number(a.p === own));

function firstDo(game: Game, life: Life, at: { p: string; key: string }, when: WhenCard): DoCard {
  const deed = game.pastimes.get(at.p)!.deeds[at.key]!;
  const args: Record<string, string> = {};
  for (const slot of deed.slots ?? []) args[slot.name] = slot.options(life.pastimes[at.p]?.s, true)[0]?.value ?? '';
  return { ...at, args: { ...args, ...deed.starts?.(when.p === at.p ? when.key : undefined) } };
}

function firstIf(game: Game, life: Life, at: { p: string; key: string }): IfCard {
  const sense = game.pastimes.get(at.p)!.senses[at.key]!;
  if (sense.steps) return { ...at, op: 'atLeast', v: sense.steps[Math.floor(sense.steps.length / 2)]! };
  return { ...at, op: 'is', v: sense.options?.(life.pastimes[at.p]!.s)[0]?.value ?? '' };
}

/** Of more choices than so many the page makes none for anybody. */
const PLAIN = 2;
/** A deed as it comes onto a card. What stood there stays wherever this one has it as well, and of what the page would have to make up nothing is there until somebody has chosen it: one player looked for a word, and another one stood on the card without anybody having said so. */
export function openDo(game: Game, life: Life, at: { p: string; key: string }, when: WhenCard, was?: DoCard): DoCard {
  const [{ args }, deed] = [firstDo(game, life, at, when), game.pastimes.get(at.p)!.deeds[at.key]!];
  const starts = deed.starts?.(when.p === at.p ? when.key : undefined) ?? {};
  return { ...at, args: Object.fromEntries((deed.slots ?? []).map(({ name, options }) => {
    const [all, old] = [options(life.pastimes[at.p]?.s, true), was?.p === at.p ? was.args[name] : undefined];
    const first = args[name] ?? '';
    return [name, old !== undefined && all.some((o) => o.value === old) ? old : name in starts || first.startsWith('@') || all.length < PLAIN ? first : ''];
  })) };
}
/** The same of what is asked: a number begins in the middle, and a word is chosen. */
function openIf(game: Game, life: Life, at: { p: string; key: string }): IfCard {
  const [c, { options }] = [firstIf(game, life, at), game.pastimes.get(at.p)!.senses[at.key]!];
  const all = typeof c.v === 'string' ? options?.(life.pastimes[at.p]!.s) ?? [] : [];
  return all.length > PLAIN && !all.some((o) => o.value === '') ? { ...c, v: '' } : c;
}

const handless = (game: Game, life: Life, own: string) =>
  metOf(life, 'deed', own).filter((d) => {
    const deed = game.pastimes.get(d.p)!.deeds[d.key]!;
    return !deed.handOnly && (deed.slots ?? []).every((x) => x.options(life.pastimes[d.p]?.s, true).length > 0);
  });
/** Whether there is such a thing in this life at present, as far as its pastime says. */
const isThere = (life: Life, p: string, now?: (s: unknown) => string | undefined) => !now || now(life.pastimes[p]!.s) !== undefined;
const audible = (game: Game, life: Life, own: string) =>
  metOf(life, 'signal', own).filter((x) => isThere(life, x.p, game.pastimes.get(x.p)!.signals[x.key]!.now));
/** The senses there is something to hold against. */
const sensible = (game: Game, life: Life, own: string) =>
  metOf(life, 'sense', own).filter((x) => {
    const sense = game.pastimes.get(x.p)!.senses[x.key]!;
    return isThere(life, x.p, sense.now) && (!!sense.steps || (sense.options?.(life.pastimes[x.p]!.s).length ?? 0) > 0);
  });

/** One that is written from nothing, on the page of `own`: nothing stands on it but what it waits for, where that is known. The page chooses no card for anybody. */
export const blank = (own: string, when: WhenCard = { p: own, key: '' }): HabitDraft => ({ name: UNNAMED, when, ifs: [], dos: [] });

/** The deed a signal asks for, if it asks for any the player knows. With `any`, one that it does not ask for will do. */
export function answerTo(game: Game, life: Life, when: WhenCard, any: boolean): HabitDraft | undefined {
  // What only a hand can answer is no habit's fault.
  if (Object.values(game.pastimes.get(when.p)!.deeds).some((d) => d.answers === when.key && d.handOnly)) return undefined;
  const known = handless(game, life, when.p).filter((d) => d.p === when.p);
  const deed = known.find((d) => game.pastimes.get(d.p)!.deeds[d.key]!.answers === when.key) ?? (any ? known[0] : undefined);
  if (!deed) return undefined;
  const dos = [firstDo(game, life, deed, when)];
  return { name: nameOf(game.pastimes, { when, dos }), when, ifs: [], dos };
}

/** What somebody begins with who is to write about something that is lacking: when it is so, and nothing about what to do. */
export const beginning = (life: Life, when: WhenCard | undefined): { write?: HabitDraft } =>
  (when && `signal:${when.p}.${when.key}` in life.firsts ? { write: blank(when.p, when) } : {});

/** The plainest habit for a signal with each deed of its place that the player knows, whatever that is meant for. */
export const allFor = (game: Game, life: Life, when: WhenCard): HabitDraft[] => handless(game, life, when.p).filter((d) => d.p === when.p)
  .map((d) => { const dos = [firstDo(game, life, d, when)]; return { name: nameOf(game.pastimes, { when, dos }), when, ifs: [], dos }; });

/** A habit in force that does the same as this one would, and waits for something else. */
export const doesElsewhere = (life: Life, { when, dos }: Pick<HabitDraft, 'when' | 'dos'>): Habit | undefined =>
  life.habits.find((x) => x.on && !(x.when.p === when.p && x.when.key === when.key) && dos.every((d) => x.dos.some((y) => JSON.stringify(y) === JSON.stringify(d))));

/** Whether an absence can be, and has been, lived again. A break in the first evening is not worth it, and the first night is still to be found. */
export const canLookBack = (session: Session): boolean => 'rule:mind.again' in session.life.firsts && session.night() !== undefined && hasSlept(session.life);

/** Whether one of its cards looks for somebody or something that may not be there. */
const seeks = (h: Pick<HabitDraft, 'dos'>): boolean => h.dos.length > 1 && h.dos.some((d) => Object.values(d.args).some((v) => v.startsWith('@')));

/** Nobody waits for longer than this for something to be looked for, in milliseconds of work, which on a phone is most of the time there is. */
const PATIENCE = 6000;

const COUNTED = ' What you have changed in these minutes is counted in from their beginning.';

/** Letters that somebody can give a name of their own. What a habit is called by itself can be longer. */
const NAME = 60;

/** A habit that does what a hand could have done, for whoever finds out when. It says whom and what as a habit can. */
export function asHabit(game: Game, life: Life, { card, fits }: Pick<ByHand, 'card' | 'fits'>): HabitDraft {
  const { args } = firstDo(game, life, card, { p: '', key: '' });
  const s = life.pastimes[card.p]?.s;
  for (const { name, options } of game.pastimes.get(card.p)!.deeds[card.key]!.slots ?? []) {
    const can = options(s, true).map((o) => o.value);
    const say = [...fits.filter((f) => f.startsWith(`${name}=`)).map((f) => f.slice(name.length + 1)), card.args[name]!].find((v) => can.includes(v));
    if (say !== undefined) (args as Record<string, string>)[name] = say;
  }
  const dos = [{ ...card, args }];
  return { name: nameOf(game.pastimes, { when: { p: card.p, key: '' }, dos }), when: { p: card.p, key: '' }, ifs: [], dos };
}

/** Every way of writing a habit with one other word, or with one more card. Those with another word on the card that `first` names come first. */
export function otherWords(game: Game, life: Life, h: HabitDraft, first: number): Wording[] {
  const all: Wording[] = variants(game.pastimes, life, h).filter(({ card }) => card >= 0 || cardsIn(h) < MOST_CARDS);
  const had = new Set(all.map((x) => JSON.stringify(x.draft)));
  const other = (card: number, draft: HabitDraft) => { if (possible(draft) && had.size < had.add(JSON.stringify(draft)).size) all.push({ card, draft }); };
  h.ifs.forEach((c, i) => {
    const sense = game.pastimes.get(c.p)?.senses[c.key];
    if (!sense || !life.pastimes[c.p]) return;
    const values: readonly Value[] = sense.steps ?? (sense.options?.(life.pastimes[c.p]!.s) ?? []).map((o) => o.value);
    for (const op of (sense.steps ? ['atLeast', 'under'] : ['is', 'isNot']) as Op[]) for (const v of values)
      if (op !== c.op || v !== c.v) other(i + 1, { ...h, ifs: h.ifs.with(i, { ...c, op, v }) });
  });
  h.dos.forEach((c, i) => {
    for (const d of handless(game, life, c.p)) if (d.p === c.p && d.key !== c.key) other(h.ifs.length + i + 1, { ...h, dos: h.dos.with(i, firstDo(game, life, d, h.when)) });
  });
  return all.sort((a, b) => Number(b.card === first) - Number(a.card === first));
}

/** Where each card of the one stood on the other, by the card itself, or -1 for one that is new: whoever goes on with a draft may have thrown some away. */
export const placesOn = (from: Pick<HabitDraft, 'when' | 'ifs' | 'dos'>, draft: Pick<HabitDraft, 'when' | 'ifs' | 'dos'>): number[] => {
  const [old, now] = [from, draft].map(({ when, ifs, dos }) => [when, ...ifs, ...dos].map((c) => JSON.stringify(c))) as [string[], string[]];
  return now.map((c, i) => old.findIndex((x, at) => x === c && now.slice(0, i).filter((y) => y === c).length === old.slice(0, at).filter((y) => y === c).length));
};
/** Whether there is anything on it that was not there as they began: another card, or another name. */
export const isChanged = (game: Pick<Game, 'pastimes'>, begins: HabitDraft, now: HabitDraft): boolean =>
  JSON.stringify([begins.when, begins.ifs, begins.dos]) !== JSON.stringify([now.when, now.ifs, now.dos]) || titleOf(game.pastimes, begins) !== titleOf(game.pastimes, now);

/** The words of a habit, and nothing of what it has done. */
const plainOf = ({ id, name, when, ifs, dos }: HabitDraft): HabitDraft => ({ ...(id !== undefined && { id }), name, when, ifs, dos });

/** What a habit is to be had for that is nobody's yet. */
export interface Offer {
  /** Pays for it as it stands by then, unless it says something else. Says whether it could. */
  take(as: HabitDraft): boolean;
  /** What the button says that takes it, where that is not to pay for it. */
  say?: string;
  /** It takes no ennui, and no room in the mind: it goes on a slate. */
  roomless?: true;
  /** What has been on it is listed there once it has been tried, so it is not kept apart for whoever closes the sheet over the cards. */
  listed?: true;
  /** The player has written it, and it has only been put down meanwhile: nothing on it came with it. */
  own?: true;
  /** The other thing that can be done with it as it stands, for one's own that is only tried in other words otherwise. Says whether it could. */
  or?: { say: string; take(as: HabitDraft): boolean };
}
/** What a habit takes as it stands on its cards, where that is another number than it was, or than anybody would think. `was` is what it took before any word on it was changed. */
export function sayPrice(game: Game, life: Life, draft: HabitDraft, was?: Price): string {
  const price = priceOf(life, game.pastimes, draft);
  const said = (by: string) => `“${sayDeed(game, { p: by.slice(0, by.indexOf('.')), key: by.slice(by.indexOf('.') + 1) })}”`;
  const paid = life.habits.find((x) => x.id === draft.id)?.paid;
  if (paid) return price.n > 0 ? `It was only ${paid.n} for ${listed(paid.by.map(said))}, which it does not do any more. To have it like this is ${price.n} more${life.ennui < price.n ? `, and you have ${life.ennui}` : ''}.` : '';
  if (draft.id !== undefined || price.by === was?.by) return '';
  return price.by ? `Only ${price.n}, since you are tired of ${said(price.by)}.` : `It was only ${was!.n} for ${said(was!.by!)}, which is on no card any more.`;
}
/** How much of that is missing, for whoever is still trying words on it. */
export const sayShort = ({ ennui }: Pick<Life, 'ennui'>, cost: number): string => (ennui < cost ? `It takes ${cost} ennui, and you have ${ennui}.` : '');

/** Where else the cards lead: to a thing on a page, and to the nights that somebody asks for, where it is those that are worked at. With `false` no word can be tried in a list: these cards stand beside others that are tried with them. */
export interface Leads {
  show?(p: string, what: string): void;
  wanted?: Wanted | false;
}
/** That there is hardly room for another habit, beside how many there are: two cards are the least that one takes. Of a small mind and of a large one alike it is so once a sixth of it is left. */
export const sayRoom = (held: number, mind: number): string => (mind - held < 2 ? ', full' : 6 * (mind - held) <= mind && held + MOST_CARDS > mind ? ', nearly full' : '');
/** Where a habit is rewritten: every word on a card that can change is a choice. `about` is something that has just gone wrong, to be asked about first,
 * `other` goes on with another habit about the same, `as` is what somebody wants to try on it, which is theirs once they say so and not before, `offer` says what one that is nobody's yet is to be had for, if not for what any takes that is written from nothing, `begun` is how far they had got with it before, and `beside` puts it as it stands beside others that are tried together with it. */
export function editor(game: Game, session: Session, from: HabitDraft & Partial<Habit>, mark: number, close: (saved: boolean) => void, about?: Matter, other?: (h: HabitDraft & Partial<Habit>, matter?: Matter) => void,
  { take, say, roomless, listed, own: isOwn, or }: Offer = { take: (habit) => { const offer = as ?? (from.id === undefined ? from : undefined); return session.send({ do: 'write', habit, ...(offer && { offer }) }); } }, as?: HabitDraft, begun?: Begun, beside?: (draft: HabitDraft) => void, { show, wanted }: Leads = {}): HTMLElement {
  /** What stands there before anybody has changed anything. */
  const begins: HabitDraft = {
    ...(from.id !== undefined && { id: from.id }), name: from.name, when: from.when, ifs: from.ifs, dos: from.dos,
    ...(as && { when: as.when, ifs: as.ifs, dos: as.dos, name: titleOf(game.pastimes, from) === nameOf(game.pastimes, from) ? nameOf(game.pastimes, as) : from.name }),
  };
  const draft = structuredClone(begun?.draft ?? begins);
  /** They go on with what they had begun, and may have come to see what there is. */
  const isAgain = begun !== undefined;
  /** What it took before any word on it was changed. */
  const first = priceOf(session.life, game.pastimes, from);
  const box = h('div', { class: 'editor' });
  const canAsk = canLookBack(session);
  /** What has just gone wrong with it, and whether it is that which is asked about, or the last absence. */
  const trouble = about ?? matterOf(game, session, from);
  const asked = trouble && from.id !== undefined ? askedBefore(session, trouble, from) : undefined;
  const matter = asked?.matter ?? trouble;
  let asking = about !== undefined;
  // One that rests would have made it no other night.
  const night = (canAsk || matter) && from.on !== false ? panel(game, session, true) : undefined;
  /** Why the last night has nothing to say of it: there was no such place yet. */
  const tooNew = () => notThen(game, session, draft);
  /** What it is worth on nights to come stands over its cards, once anybody can know. */
  const pays = payLine(game, session);
  const eve = from.on !== false && (canAsk || canLookAhead(session) || isForetold(session.life)) ? ahead(game, session, other, (x) => { change(() => Object.assign(draft, structuredClone({ when: x.when, ifs: x.ifs, dos: x.dos }))); draw('when'); }, listed ? undefined : show) : undefined;
  /** The last night, once more, is a story behind a press. One that has not been gone through again yet has its own time to be found. */
  const once = canAsk && night ? h('details', { class: 'once-more', ontoggle: () => {
    if (!once?.open) return;
    tell();
    // It opens at the foot of the sheet, and what it says would be below it.
    once.scrollIntoView({ block: 'center' });
  } }, h('summary', {}, `${nightOf(session.night()!).replace(/^./, (c) => c.toUpperCase())}, once more`)) : undefined;
  /** Before there has been a night to go through again there is one like the next. */
  const like = !canAsk && eve && (canLookAhead(session) || isForetold(session.life)) ? oneNight(game, session) : undefined;
  const tell = () => {
    const { life } = session;
    if (asking || !once?.open) return;
    // Whatever else has been changed since that night, and what was lent for it, is none of this one's doing. As long as nothing is changed on it, it is held against the same night without it.
    if (isPlain()) night!.live({ habits: life.habits, before: life.habits.filter((x) => x.id !== from.id), names: ['without it', 'with it'], p: placeOf(draft) });
    else night!.live({ habits: withDraft(life, structuredClone(draft)), before: life.habits, p: placeOf(draft) });
  };
  const topic = h('div', { class: 'topic' });
  /** What is said while nothing has been changed. One that is written from nothing is a change as it stands. */
  let told = '';
  /** The minutes as they are with what was changed in them, once that is known and makes a difference, and what is said of it with every answer. */
  let [asNow, counted]: [Night | undefined, string] = [undefined, ''];
  const cardsOf = ({ when, ifs, dos }: HabitDraft) => JSON.stringify([when, ifs, dos]);
  /** Whether nobody has said yet what it waits for, or what it does. */
  const isOpen = () => !isWhole(game, session.life, draft);
  /** The pages whose words have stood on any of its cards. */
  const pages = new Set<string>();
  /** What is on the cards is there for whoever closes the sheet over it and comes back. What has been on a slate is there already, among all that has been tried. */
  const keepsDraft = () => {
    if (listed) return;
    const old = begun;
    begun = isChanged(game, begins, draft) ? { draft: structuredClone(draft), from: structuredClone(plainOf(from)), ...(as && { as: plainOf(as) }) } : undefined;
    session.writes(old, begun);
  };
  /** What a hand could have done, once it is known. While nothing is changed the minutes are drawn with that. */
  let hand: ByHand | undefined;
  const isPlain = () => from.id !== undefined && cardsOf(draft) === cardsOf(from);
  // Cards move about while they are rewritten, so what is known of one is kept by the card and not by its place.
  const all = [draft.when, ...draft.ifs, ...draft.dos];
  const stood = placesOn(from, draft);
  let marked: object | undefined = all[isAgain && mark >= 0 ? stood.indexOf(mark) : mark];
  // What is known of a card is known of it as it was.
  const notes = new Map<object, string>(as ? [] : all.map((c, i) => [c, record(from, stood[i]!)]));
  /** One that does the same, and asks something else before it does. */
  const kin = h('p', { class: 'kin note', role: 'status' });
  /** That they have it already, with the way there. What stands on these cards is kept for whoever goes and looks. One that rests is had for nothing. */
  const sayAlike = ({ x, same, say }: Alike): (string | HTMLElement)[] => {
    const wakes = same && !x.on && from.id === undefined && !roomless;
    const room = cardsHeld(session.life) + roomFor(session.life, x) <= mind(session.life);
    return [quoted(say), ' ', wakes && room ? h('button', { class: 'who-did', onclick: () => { session.wake([x]); wokeNow(game, session, [x]); done(false); } }, 'Wake it')
      // What is on a slate is kept once it has been tried, and nobody is led away from it before that.
      : other && !listed ? h('button', { class: 'who-did', onclick: () => other(x) }, 'Go to it') : ''];
  };
  /** What another word on a card would have come to is said on that card, for as long as no other card is changed. */
  const hints = all.map(() => h('small', { class: 'hint' }));
  const oneMore = h('p', { class: 'note' });
  /** What the search has found so far. */
  let cards: Search['cards'] = new Map();
  /** Where to go on from what is said, where no other word on it would have done. */
  const further = h('div', { class: 'row further' });
  const hint = (at: number) => asking && from.id !== undefined && (isPlain() || changedAt(from, draft) === at) && (at < 0 ? oneMore : hints[at]!);
  /** Says on a card which other word on it would have done. */
  function sayHint(at: number) {
    const [found, el] = [cards.get(at), at < 0 ? oneMore : hints[at]];
    if (!found || !el || !matter) return;
    const said = quoted(sayWhich(game, matter, from, at, found, (h, i) => sayCard(game, session.life, h, i)));
    // Under a finger nothing is put anew that has not changed.
    if (el.textContent !== said) el.textContent = said;
  }
  /** Of one that is nobody's yet: the cards that it came with and that nobody has looked at since. Whoever keeps it for what they have changed would pay for these as well. */
  const asCame = new Set<object>(from.id === undefined && !isOwn ? all.filter((_, i) => stood[i]! >= 0) : []);
  /** Said beside the button that pays for them: on a phone the cards may be further up. */
  const unread = h('span', { class: 'unread' });
  const countLeft = () => {
    const those = [draft.when, ...draft.ifs, ...draft.dos];
    // Under a finger a card only changes its look, and nothing moves.
    box.querySelectorAll('.cards > .card').forEach((el, i) => el.classList.toggle('as-it-came', !!those[i] && isLeft(those[i])));
    // Only an if can be thrown away, and only that is said: whatever else it came with it needs.
    const left = draft.ifs.flatMap((c, i) => (isLeft(c) ? [`“${capital(sayCard(game, session.life, draft, i + 1))}”`] : []));
    unread.textContent = left.length === 0 ? '' : quoted(`${left[0]}${left.length > 1 ? ` and ${left.length - 1} more` : ''} ${left.length > 1 ? 'stay' : 'stays'} on it, unless you throw ${left.length > 1 ? 'them' : 'it'} away.`);
  };
  /** Whoever has not touched any of them has the offer before them as it was, and nothing on it is to be told from the rest. */
  const isLeft = (c: object) => asCame.has(c) && (began || cardsOf(draft) !== cardsOf(from));
  let began = false;
  /** The card on which somebody has chosen last what it asks about: they want to know what that is. */
  let chosen: IfCard | undefined;
  const looks = (kind: string, c: object) => ({ class: `card ${kind}${marked === c ? ' marked' : ''}${isLeft(c) ? ' as-it-came' : ''}`, onfocusin: (e: Event) => { if ((e.target as HTMLElement).tagName === 'SELECT' && asCame.delete(c)) { began = true; countLeft(); } } });
  /** What an if that came with it says of itself: whoever has copied a habit has written that card, and whoever goes on with something has had it before them. */
  const sayCame = (c: object) => (session.life.habits.some((x) => x.ifs.some((y) => JSON.stringify(y) === JSON.stringify(c))) ? 'you have that on another habit as well' : `it came with this one${isAgain ? '' : ', and you have not looked at it'}`);
  const note = (c: object) => [!!notes.get(c) && h('small', {}, notes.get(c)), isLeft(c) && 'op' in c && h('small', { class: 'left-over' }, sayCame(c))];

  /** The pastime it does something in. */
  const own = () => placeOf(draft);
  /** Changes the cards. A name nobody chose goes with the cards it was taken from. */
  const change = (how: () => void) => {
    const plain = titleOf(game.pastimes, draft) === nameOf(game.pastimes, draft);
    how();
    if (plain) draft.name = nameOf(game.pastimes, draft);
  };
  const bearing = (kind: Word): Bearing => {
    const nobody = new Map(kind === 'sense' ? Object.keys(session.life.pastimes).map((p) => [p, nobodyIs(game.pastimes.get(p)!, session.life.pastimes[p]!.s)]) : []);
    return {
      own: own(), also: pages, places: session.life.deal, name: (p) => game.pastimes.get(p)!.name, about: (v) => isAbout(game, draft, kind, split(v)),
      nobody: (v) => !!nobody.get(split(v).p)?.has(split(v).key),
    };
  };
  /** Another card is chosen from the list of all that could stand on it, and is there once that has been said. `add` says where it stands. */
  const another = (called: string, kind: Word, all: readonly { p: string; key: string }[], say: (c: { p: string; key: string }) => string, add: (c: { p: string; key: string }) => string) => (e: MouseEvent) => {
    const met = (v: string) => session.life.firsts[`${kind}:${v}`] ?? -1;
    lookThrough(called, inOrder(all.map((c) => [name(c), say(c), met(name(c)), goesBy(game, kind, c)] as const), bearing(kind)), '', e.detail === 0, (v) => { if (v !== undefined) { let at = ''; change(() => { at = add(split(v)); }); draw(at); } });
  };
  /** `at` finds the same choice again once the cards have been laid out anew. */
  const choose = (at: string, label: string, value: string, given: [string, string][], set: (d: HabitDraft, v: string) => void, kind?: Word, said = value, sorts?: { label: string; of: readonly Offered[] }[], then: () => void = () => {}) => {
    // What the card says is always among them, also when this life has not come across it.
    const options = given.some(([v]) => v === value) ? given : [[value, said] as [string, string], ...given];
    const option = ([v, say, met, more]: Choice) => h('option', { value: v, selected: v === value, 'data-met': met, 'data-more': more }, say);
    const to = kind && bearing(kind);
    const all = kind && inOrder(options.map(([v, say]): Choice => [v, say, session.life.firsts[`${kind}:${v}`], goesBy(game, kind, split(v))]), to!);
    // What is near comes first, and what is on the card whatever it is, and all else is looked for.
    const near = all && nearOf(all, to!);
    const far = all?.filter((g) => !near!.includes(g)).flatMap((g) => g.of) ?? [];
    const now = far.filter(([v]) => v === value);
    const groups: readonly { label: string; of: readonly Choice[] }[] = near ? [...(now.length > 0 ? [{ label: '', of: now }] : []), ...near] : sorts && given === options ? sorts.map(({ label: of, of: some }) => ({ label: of, of: some.map((o): Choice => [o.value, o.say]) })) : [{ label: '', of: options }];
    const el = h('select', { 'data-at': at, 'aria-label': label, onchange: () => { change(() => { set(draft, el.value); then(); }); draw(); } },
      ...groups.flatMap((g) => (g.label === '' || groups.length === 1 ? g.of.map(option) : [h('optgroup', { label: g.label }, ...g.of.map(option))])));
    // What a sense is asked for is no whole question yet, and there is nothing to try before anybody has slept over anything.
    const tries = eve && !asking && wanted !== false && kind !== 'sense' ? triesOf(game, session, draft, set, wanted) : undefined;
    return whole(el, far.length > now.length ? all : undefined, tries?.can(options.at(-1)?.[0] ?? '') ? tries : undefined);
  };
  const name = (c: { p: string; key: string }) => `${c.p}.${c.key}`;
  const split = (v: string) => ({ p: v.slice(0, v.indexOf('.')), key: v.slice(v.indexOf('.') + 1) });
  const drop = (list: unknown[], i: number) =>
    h('button', { class: 'drop', 'aria-label': 'Throw this card away', onclick: () => { change(() => list.splice(i, 1)); draw('add'); } }, '×');

  /** Moves a card among its like: dragged, with the arrow keys, or up by one when only pressed. */
  function grip(kind: string, list: unknown[], i: number) {
    if (list.length < 2) return false;
    const move = (to: number) => {
      if (to < 0 || to >= list.length) return;
      change(() => list.splice(to, 0, ...list.splice(i, 1)));
      draw(`${kind}${to}-grip`);
    };
    let start: number | undefined;
    let dragged = false;
    let at = i;
    const el = h('button', {
      class: 'grip', 'data-at': `${kind}${i}-grip`, 'aria-label': `Move this card, number ${i + 1} of ${list.length}. The arrow keys move it up and down.`,
      onclick: () => { if (!dragged) move(i === 0 ? list.length - 1 : i - 1); },
      onkeydown: (e: KeyboardEvent) => {
        if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
        e.preventDefault();
        move(e.key === 'ArrowUp' ? i - 1 : i + 1);
      },
      onpointerdown: (e: PointerEvent) => {
        el.setPointerCapture(e.pointerId);
        [start, dragged] = [e.clientY, false];
      },
      onpointermove: (e: PointerEvent) => {
        if (start === undefined || (!dragged && Math.abs(e.clientY - start) < 8)) return;
        dragged = true;
        const card = el.parentElement!;
        card.classList.add('held');
        // The others step aside: taking the held card itself out of the page would drop it.
        const middle = (other: Element) => other.getBoundingClientRect().top + other.getBoundingClientRect().height / 2;
        const [above, below] = [card.previousElementSibling, card.nextElementSibling];
        if (at > 0 && above && e.clientY < middle(above)) {
          card.after(above);
          at -= 1;
        } else if (at < list.length - 1 && below && e.clientY > middle(below)) {
          card.before(below);
          at += 1;
        }
      },
      onpointerup: () => {
        start = undefined;
        if (dragged) at === i ? draw(`${kind}${i}-grip`) : move(at);
      },
      onpointercancel: () => draw(),
    }, '⠿');
    return el;
  }

  function ifCard(c: IfCard, i: number) {
    const life = session.life;
    const sense = game.pastimes.get(c.p)!.senses[c.key]!;
    const ops: Op[] = sense.steps ? ['atLeast', 'under'] : ['is', 'isNot'];
    const values: [string, string][] = sense.steps
      ? sense.steps.map((v) => [String(v), sense.show?.(v) ?? String(v)])
      : (sense.options?.(life.pastimes[c.p]!.s) ?? []).map((o) => [o.value, o.say]);
    const asValue = (v: string): Value => (sense.steps ? Number(v) : v);
    return h('li', looks('if', c), grip('if', draft.ifs, i), 'if ',
      choose(`if${i}`, 'What to check', name(c), sensible(game, life, own()).map((s) => [name(s), sayWord(game, 'senses', s, life)!]),
        (d, v) => { d.ifs[i] = openIf(game, life, split(v)); }, 'sense', sayWord(game, 'senses', c, life), undefined, () => { chosen = draft.ifs[i]; }),
      choose(`if${i}-op`, 'How', c.op, ops.map((o) => [o, OPS[o]]), (d, v) => { d.ifs[i]!.op = v as Op; }, undefined, undefined, undefined, () => notes.delete(c)),
      choose(`if${i}-v`, 'Against what', String(c.v), values, (d, v) => { d.ifs[i]!.v = asValue(v); }, undefined, c.v === '' && hasGap(life, game.pastimes, { ifs: [c], dos: [] }) ? '…' : sayValue(game, c), undefined, () => notes.delete(c)),
      drop(draft.ifs, i), ...note(c), meaning(game, life, c, c === chosen), i < from.ifs.length && hint(i + 1));
  }

  function doCard(c: DoCard, i: number) {
    const life = session.life;
    const deed = game.pastimes.get(c.p)!.deeds[c.key]!;
    return h('li', looks('do', c), grip('do', draft.dos, i), 'then ',
      choose(`do${i}`, 'What to do', name(c),
        handless(game, life, own()).map((d) => [name(d), sayDeed(game, d)]),
        (d, v) => { d.dos[i] = openDo(game, life, split(v), d.when, c); }, 'deed', sayDeed(game, c)),
      ...(deed.slots ?? []).map((slot) => ({ slot, all: metOnly(slot.options(life.pastimes[c.p]?.s, true), game.pastimes.get(c.p)!.senses, (key) => `sense:${c.p}.${key}` in life.firsts, c.args[slot.name]) })).map(({ slot, all }) => choose(`do${i}-${slot.name}`, slot.name, c.args[slot.name] ?? '',
        all.map((o) => [o.value, o.say]),
        (d, v) => { d.dos[i] = { ...c, args: { ...c.args, [slot.name]: v } }; }, undefined, c.args[slot.name] ? sayChoice(game, c, slot.name, life.pastimes[c.p]?.s) : all.length > 0 ? '…' : 'nothing to choose',
        inSorts(all, firstDo(game, life, c, draft.when).args[slot.name] ?? '', namedOn(draft, c)))),
      draft.dos.length > 1 && drop(draft.dos, i), sayCost(game, life, c, !isOpen()), ...note(c), i < from.dos.length && hint(draft.ifs.length + i + 1));
  }

  /** Whether it is one that somebody is writing themselves and has not come back to only to let it go. */
  const isLater = () => from.id === undefined && !listed && isChanged(game, begins, draft) && (!isAgain || cardsOf(draft) !== cameAs);
  const cameAs = cardsOf(draft);

  /** Nobody pays for what the page knows to come to nothing without being asked once. */
  function isSure({ currentTarget }: Event, takes: number): boolean {
    const [button, wording] = [currentTarget as HTMLElement, cardsOf(draft)];
    const twice = !!twinOf(session.life, draft)?.on;
    if (takes === 0 || button.dataset.sure === wording || !(twice || eve?.isVain())) return true;
    button.dataset.sure = wording;
    button.textContent = `${twice ? 'You have that already. Have it twice' : 'It never does anything. Have it all the same'} (${takes} ennui)?`;
    return false;
  }

  /** It has been kept, or let go: there is nothing to come back to. Whoever only puts aside what they have written themselves finds it again. */
  function done(saved: boolean, later = false): void {
    if (!listed && !later) session.writes(begun);
    close(saved);
  }

  function draw(at = (document.activeElement as HTMLElement | null)?.dataset?.at) {
    const { life } = session;
    for (const { p } of [draft.when, ...draft.ifs, ...draft.dos]) pages.add(p);
    const no = draft.when.key === '' || draft.dos.length === 0 ? `It does not know ${draft.when.key !== '' ? 'what to do' : draft.dos.length > 0 ? 'when' : 'when, or what to do'} yet.` : hasGap(life, game.pastimes, draft) ? 'There is something to choose on one of its cards yet.' : refusal(life, game.pastimes, draft, roomless && 0) ?? '';
    const cost = roomless ? 0 : priceOf(life, game.pastimes, draft).n;
    const short = sayShort(life, cost);
    // What changes one's own from there on is no trial, and takes what it takes.
    const real = or ? priceOf(life, game.pastimes, draft).n : 0;
    const taking = !isOpen() && takes(game, life, draft.dos).any;
    const notReal = or && !isOpen() ? sayShort(life, real) || (refusal(life, game.pastimes, draft) ?? '') : '';
    const dear = roomless && !or ? '' : sayPrice(game, life, draft, first);
    const idle = no ? '' : sayIdle(game, life, draft);
    const full = cardsIn(draft) >= MOST_CARDS;
    // As many lines as the name takes, and it is one name all the same.
    const grow = () => { field.style.height = 'auto'; field.style.height = `${field.scrollHeight + field.offsetHeight - field.clientHeight}px`; };
    const field = h('textarea', { rows: 1, maxlength: NAME, onkeydown: (e: KeyboardEvent) => { if (e.key === 'Enter') e.preventDefault(); }, oninput: () => { draft.name = field.value.replace(/\s+/g, ' '); grow(); keepsDraft(); } });
    field.value = titleOf(game.pastimes, draft, life);
    const anotherDo = another('What to do', 'deed', handless(game, life, own()), (c) => sayDeed(game, c), (c) => `do${draft.dos.push(openDo(game, life, c, draft.when)) - 1}`);
    countLeft();
    box.replaceChildren(
      // Before anything else, and in sight whatever is changed below it.
      asking ? h('section', { class: 'last-night', 'aria-label': 'The last few minutes' }, topic, night!.sum) : eve && !isOpen() ? eve.el : '',
      night && matter && !asking ? topic : '',
      asking && isPlain() ? further : '',
      isAgain && begun ? h('p', { class: 'note' }, `This is how far you had got.${from.id === undefined ? '' : ' It still goes on as it was.'}`) : '',
      h('ol', { class: 'cards' },
        h('li', looks('when', draft.when), 'When ',
          choose('when', 'What to wait for', name(draft.when),
            audible(game, life, own()).map((s) => [name(s), sayWord(game, 'signals', s, life)!]),
            (d, v) => { d.when = split(v); }, 'signal', draft.when.key === '' ? '…' : sayWord(game, 'signals', draft.when, life)), ...note(draft.when), hint(0)),
        ...draft.ifs.map(ifCard),
        ...draft.dos.map(doCard),
        draft.dos.length === 0 && h('li', { class: 'card do' }, 'then ', h('button', { class: 'open-card', 'data-at': 'add-do', 'aria-label': 'What to do', onclick: anotherDo }, '…'))),
      h('div', { class: 'row' },
        h('button', { 'data-at': 'add', disabled: full, onclick: another('What to check', 'sense', sensible(game, life, own()), (c) => sayWord(game, 'senses', c, life)!, (c) => `if${draft.ifs.push((chosen = openIf(game, life, c))) - 1}`) }, '+ if'),
        draft.dos.length > 0 && h('button', { 'data-at': 'add-do', disabled: full, onclick: anotherDo }, '+ then'),
        // Nobody can know what comes of several before there are nights to try them on.
        beside && eve && !asking && h('button', { disabled: isOpen() || refusal(life, game.pastimes, draft, 0) !== undefined, onclick: () => { session.writes(begun); beside(structuredClone(draft)); } }, '+ another habit')),
      kin, !asking && eve && !isOpen() ? eve.lead : '',
      hint(-1) || '',
      h('p', { class: 'note', role: 'status' }, no || `${short || `${cardsIn(draft)} cards.${draft.id === undefined ? ' It is not yours yet, and trying it out is free.' : ''}${isDear(cost, life.ennui) && !saysLeft(game, life, draft) ? ` ${sayLeft(cost, life.ennui)}` : ''}`}${or && draft.id !== undefined ? ' Yours goes on as it was while you only try.' : ''}${from.on === false ? ' It is resting, and does nothing until you wake it.' : ''} ${sayTurn(game, life, draft)}${seeks(draft) ? ' A card that finds nobody and nothing is passed over, and what comes after it is done all the same.' : ''}`),
      idle && h('p', { class: 'idle', role: 'status' }, idle),
      h('label', { class: 'named' }, 'What you call it', field),
      asking ? night!.el : '',
      asking || isOpen() ? '' : once ?? like?.el ?? '',
      // What it takes each time is in sight for as long as the button is that keeps it, and matters more than why that is no more.
      h('div', { class: 'row foot' }, taking ? pays.el : dear && h('span', { class: 'unread', role: 'status' }, dear), !!notReal && !no && h('span', { class: 'unread', role: 'status' }, `${or!.say}? ${notReal}`), unread,
        h('button', {
          class: 'main', disabled: no !== '' || short !== '',
          onclick: (e: Event) => { if (isSure(e, cost) && take(draft)) done(true); },
        }, say ?? (draft.id === undefined || cost > 0 ? `So be it (${cost} ennui)` : 'So be it')),
        !!or && h('button', { disabled: isOpen() || notReal !== '', onclick: (e: Event) => { if (isSure(e, real) && or.take(draft)) done(true); } }, `${or.say}${real > 0 ? ` (${real} ennui)` : ''}`),
        h('button', { onclick: () => done(false, isLater()) }, from.id !== undefined ? 'Leave it as it was' : isLater() ? 'Not now' : isAgain ? 'Throw it away' : 'Never mind')));
    if (once && !asking) once.replaceChildren(once.firstElementChild!, ...[tooNew() ? h('p', {}, tooNew()) : '', night!.sum, night!.el, keepIt(session, draw) || '']);
    if (field.isConnected) grow();
    else requestAnimationFrame(grow);
    if (at) box.querySelector<HTMLElement>(`[data-at="${at}"]`)?.focus();
    keepsDraft();
    ask(life);
  }

  /** Tries it on the last absence, or on the last few minutes. */
  function ask(life: Life) {
    const habits = withDraft(life, structuredClone(draft));
    // As long as something is left open it is said how nights are without it: what was so of other cards is no answer to these.
    box.dispatchEvent(new CustomEvent('tries', { detail: isOpen() ? life.habits : habits }));
    // Where no answer stands over the cards there is no other place for it.
    const near = isOpen() || isPlain() ? undefined : alikeTo(game, life, draft);
    kin.replaceChildren(...(near && !(near.same && eve && !asking) ? sayAlike(near) : []));
    if (!asking) {
      const had = from.id === undefined ? undefined : life.habits.find((x) => x.id === from.id);
      // As long as nothing is changed it is the one that they have, with all that it has done. What stands on a slate for it is another one already.
      const same = !!had && cardsOf(draft) === cardsOf(had);
      const it = (same && had) || habits.find((x) => x.id === (draft.id ?? life.nextHabit))!;
      if (near?.same) eve?.tells(h('span', { class: 'have-already' }, ...sayAlike(near)));
      else if (!isOpen()) eve?.live(it, habits, !same, had);
      if (!isOpen()) like?.live(it, habits);
      // What is only tried is paid for by nobody.
      if (!isOpen()) pays.ask(it, habits, roomless ? 0 : priceOf(life, game.pastimes, draft).n);
      tell();
    }
    if (!matter || !night) return;
    const said = sayMatter(game, life, matter);
    topic.replaceChildren(h('p', {}, asking ? said : `Just now: ${said}`),
      asking && !eve ? '' : h('button', { onclick: () => turnTo(!asking) }, asking ? 'On other nights' : 'Ask about it'));
    if (!asking) return;
    if (!('rule:mind.lately' in life.firsts)) session.send({ do: 'lookBack', lately: true });
    const { stretch, tale } = matter;
    const shown = isPlain() ? hand : undefined;
    night.live({
      habits, p: placeOfMatter(matter), names: ['as it was', shown ? BY_HAND : 'like this'],
      stretch: shown ? { ...stretch, hands: [...stretch.hands, { input: { do: 'deed', ...shown.card }, after: tale!.at - stretch.left.now - shown.before }] } : stretch, ...(tale && { mark: (tale.at - stretch.left.now) / (stretch.to - stretch.left.now) }),
      says: (was, now, why) => {
        if (isPlain()) return told;
        if (isOpen()) return 'Nothing calls it yet.';
        return sayOutcome(game, life, was, now, matter, asNow, sayVain(game, life, was, now, draft.id ?? life.nextHabit, momentOf(was, now, matter), new Map(life.habits.map((x) => [x.id, nameIn(game, life, x)])), why)) + counted;
      },
      then: (_, __, was) => look(was),
    });
  }
  function turnTo(minutes: boolean) {
    asking = minutes;
    draw();
  }

  let looked = false;
  /** Goes through the other words there are for a habit that did it, once. */
  function look(was: Night) {
    if (looked || !matter || !asked) return;
    looked = true;
    const { life } = session;
    const as = structuredClone(from) as Habit;
    const words = otherWords(game, life, { id: as.id, name: as.name, when: as.when, ifs: as.ifs, dos: as.dos }, matter.tale?.card ?? mark);
    const [alive, busy, put] = [() => box.isConnected, () => night!.busy(), (x: HabitDraft) => withDraft(life, x)];
    const tell = (said: string) => {
      if (isPlain() && asking && said !== told) night!.say(said);
      told = said;
    };
    const goOn = (x: HabitDraft & Partial<Habit>) => () => other?.(x, matter);
    /** What a cure is held against, once it is known. */
    let held: Held = { was, now: was };
    /** Whoever does not want to leave it at what has been tried has the rest of the words tried as well, and can stop that. */
    const rest = h('button', { onclick: () => { if (asked.looking!.how === 'goes') asked.looking!.stop(); else goLooking(true); } });
    /** The other habits, once somebody wants to know. */
    const others = h('button', { onclick: () => {
      others.disabled = true;
      rest.remove();
      tell('You go through your other habits.');
      const clock = { ms: 0 };
      slowly(byOthers(game, matter, held, life.habits, as.id, (x) => otherWords(game, life, x, 0), put, () => clock.ms > PATIENCE), alive, busy, (found, over) => {
        if (!over) return;
        tell(sayAnother(game, matter, (x) => nameIn(game, life, x), found) + counted);
        const which = found.rests ?? found.worded;
        if (which && other && !which.nature) others.replaceWith(h('button', { onclick: goOn(which) }, `Rewrite “${nameIn(game, life, which)}”`));
        else others.remove();
        if (asked.looking!.how === 'stopped') further.append(rest);
      }, clock);
    } }, 'What about another habit?');
    const offerOthers = () => { if (!others.disabled) further.append(others); };
    /** No other word on it would have done: then a hand might have, up to some moment. */
    const elsewhere = (tried: Search) => {
      const { now } = tried;
      if (!matter.tale) return offerOthers();
      tell(`${sayNone(game, matter, tried)} The page looks for what a hand could have done.`);
      const clock = { ms: 0 };
      slowly(byHand(game, matter, held, life.habits, as.id, () => clock.ms > PATIENCE), alive, busy, (found, over) => {
        if (!over) return;
        // One that a habit can do as well, as somebody would have it.
        const made = found.hand && other && handless(game, life, found.hand.card.p).some((d) => d.p === found.hand!.card.p && d.key === found.hand!.card.key) ? asHabit(game, life, found.hand) : undefined;
        const there = made && doesIt(life, made.dos[0]!);
        tell(sayHands(game, matter, tried, found, !!made) + counted);
        if (there) {
          further.append(h('p', { class: 'note' }, sayThere(game, life, matter, now, there, (x) => nameIn(game, life, x))));
          if (!there.nature && there.id !== as.id) further.append(h('button', { onclick: goOn(there) }, `Rewrite “${nameIn(game, life, there)}”`));
        } else if (made && found.hand) {
          further.append(h('button', { onclick: goOn(made) }, `Have a habit ${sayDo(game, made.dos[0]!, life.pastimes[found.hand.card.p]?.s)}`));
        }
        hand = found.hand;
        if (hand && asking && isPlain()) ask(life);
        offerOthers();
      }, clock);
    };
    let before: How | undefined;
    const heard = (found: Search, how: How, far: number) => {
      const seen = found.since?.how === 'gone';
      if (found.now) held = { was, now: found.now };
      if (found.now && found.counted) [counted, asNow] = [COUNTED, found.now];
      tell(sayTried(game, matter, found, how, far) + ((how === 'over' || how === 'stopped') && !seen ? counted : ''));
      if (how !== before) {
        if (how === 'goes') others.remove();
        if (how === 'over' || how === 'looks') rest.remove();
        else {
          const n = found.of - found.tried;
          rest.textContent = how === 'goes' ? 'That will do' : n === 1 ? 'Try the last word as well' : `Try the other ${n} words as well`;
          // It stays where it is under a finger, and is still what a keyboard is on.
          if (rest.parentNode !== further) further.prepend(rest);
        }
        if (how === 'stopped' && found.cards.size === 0) offerOthers();
        if (how === 'over' && found.cards.size === 0 && !seen) elsewhere(found);
      }
      before = how;
      // Only what is put on a card: whoever has a list open keeps it.
      cards = found.cards;
      for (const at of cards.keys()) sayHint(at);
    };
    asked.looking ??= new Looking(search(game, matter, was, life.habits, as.id, words, put));
    const goLooking = (all = false) => asked.looking!.on(alive, busy, heard, all);
    goLooking();
  }
  draw();
  return box;
}
