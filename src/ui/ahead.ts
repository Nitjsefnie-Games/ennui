import { quoted } from '../core/chronicle.ts';
import type { Game } from '../core/game.ts';
import { lastNight } from '../core/evening.ts';
import { placeOf } from '../core/habits.ts';
import { OTHERS, type Odds } from '../core/odds.ts';
import type { Habit, HabitDraft, Life } from '../core/types.ts';
import { points, sayFor } from './again.ts';
import { sayThatNight } from './blame.ts';
import { brief } from './brief.ts';
import { h, reword } from './dom.ts';
import { sayCard } from './habits.ts';
import { asks, leadFrom, type Lead } from './nobody.ts';
import { asTold, differenceOf, hasSlept, justNow, knownOdds, moveOn, nightAhead, nightsSoFar, oddsBetween, othersLike, purposeSoFar, sayHeldUp, sayOccasion, sayUntried, takes, sayTurned, tonight, twinOf, type Eve } from './odds.ts';
import { countedBy, helps, isApart, isCounted, isOfDays, listOf, nameSubject, sayPurpose, subjectsOf, timesOf, type Counted, type Purpose, type Subject } from './purpose.ts';
import type { Session } from './session.ts';
import { sayOtherwise } from './since.ts';
import { inFrames, OPENED } from './frames.ts';
import { ageIn, doesHarm, isAtLoss, isBad, isSameCards, judgeOne, judgeWhole, numberOf, sayInFull, sayNeither, sayNoWish, saySure, sayFactsOf, sayUndoes, sayUndone, sayVerdict, EITHER, side, verdictOf, wordFor, type Verdict, type Way } from './verdict.ts';
import { saySoon, soonOf, type Soon } from './soon.ts';
import { sayTells, tellsOf } from './tells.ts';
import { sayTry } from './tries.ts';
import { isSameAsWish, sayInstead, sayMuch, subjectOf, wishBetween, type Wished } from './wish.ts';
import { capital, nameIn, sayWord } from './words.ts';
import { bookOf } from './worth.ts';

const FOUND = 'You are not in bed yet, and lie awake already over nights like this one.';
const PLAIN = 'You could lie awake over nights like this one. With one other word on a card they might be others.';
/** What makes somebody go to bed. It is said so many times. */
const HOOK = 'Which of them tonight will be, nobody finds out by sitting here.';
const TWICE = 2;

/** The number of something that is tried on nights to come, in a place of its own beside what is said of it. Where there is none it takes no room. */
export function figure(): { el: HTMLElement; draw(number: string, bad?: boolean, how?: How): void } {
  const el = h('b', { class: 'figure', 'aria-hidden': 'true' });
  return { el, draw(number, bad = number.startsWith('−'), how) {
    el.hidden = number === '';
    el.textContent = number;
    el.classList.toggle('harm', bad);
    looksLike(el, how);
  } };
}
/** How a number looks that is not of now, or that is being found out. */
export type How = 'old' | 'asked' | undefined;
export const looksLike = (el: HTMLElement, how: How): void => { el.classList.toggle('old', how !== undefined); el.classList.toggle('asked', how === 'asked'); };
export const howOf = ({ age }: Pick<Verdict, 'age'>): How => (!age ? undefined : age.asked ? 'asked' : 'old');
/** What stands in the place of a number that nobody knows yet. */
const NONE = '…';
/** The number for whoever cannot see it. */
export const spoken = (number: string): HTMLElement | '' => (number ? h('span', { class: 'unseen' }, `${number.replace('−', 'minus ').replace('+', 'plus ')}. `) : '');

/** How a word does beside the one that somebody had. `had` is the number that stands beside the habit in the list, if it has one, and `more` by how much its own number is larger than that one: the two are of other nights, and where they do not say the same nobody is told to believe one of them. `apart` are two numbers that somebody reads there all the same, the one with these words and the one before: whether one of them is the better one is what they want to know. */
export function sayBefore(change: Odds, had: string, more?: number, apart?: readonly [string, string]): string {
  const was = had && ` (${had})`;
  if (change.torn) return `Some nights are better than as you had it${was}, and some worse.`;
  // It is about the whole night, whatever has become of the one thing that the habit is for.
  return change.better === 0 || (more !== undefined && Math.sign(more) !== change.better) ? `All in all it is no better and no worse than as you had it${apart ? `: ${apart[0]}, and ${apart[1]} before, is no more than chance` : was}.` : `Most nights are ${change.better > 0 ? 'better' : 'worse'} like that than as you had it${was}.`;
}
/** The same where the one thing that it is for has clearly become better by these words (`good`), or worse, and nights as a whole have not: what makes up for it is named, or somebody believes one of the two and wonders about the other. */
export function sayEven(had: string, others: readonly string[], good: boolean): string {
  const was = had && ` (${had})`;
  const [other] = others;
  return `All in all it comes to much the same as you had it${was}: ${other ? `${other} ${good ? 'takes that back' : 'makes up for that'}` : 'that weighs little beside the rest of the night'}.`;
}
const often = (n: number): string => (n === 0 ? 'none' : String(n));
/** Its number, as it is read. */
const worthIn = ({ better, by }: Odds): number => (better === 0 ? 0 : better * points(by));

/** What the nights with other words are called, and those with the words that somebody has. */
const LIKE = ['like this', 'as you had it'] as const;
/** In a few words what all of it comes to for one that is not theirs yet, after what it was written for. Of what is wanted there is a sentence that says it, and of what speaks for it against the nights nobody says that all in all it helps. */
export function sayHelping(game: Game, v: Verdict, isTheirs = false, asBefore = false): string {
  const way = side(game, v);
  if (v.wish || way === 0) return '';
  if (way < 0) return `It ${v.word === undefined ? 'seems to do' : 'does'} harm.`;
  const [does, before] = [!!v.purpose && helps(game, v.purpose) > 0, asBefore ? ', as much as before' : ''];
  if (v.odds.better > 0) return `${does ? 'It' : 'All in all it'} helps${saySure(v)}${before}.`;
  if (!does) return '';
  // Beside their own words it is said in any case what nights come to.
  return `It helps with that${before}.${isTheirs || v.odds.better < 0 ? '' : ` ${v.odds.torn ? EITHER : 'All in all most nights come to the same.'}`}`;
}
/** Finds out what comes of a habit as it is written among `habits`, and of these words in the place of those it has now (`had`), and says it: as soon as something is known, and again once it is known what is to be done. */
export function* judgeWords(game: Game, session: Session, habits: readonly Habit[], it: Habit, had: Habit | undefined, tell: (v: Verdict, say: string, more: string) => void): Generator<void, Verdict> {
  const { life } = session;
  const [eve, seconds] = [tonight(game, session), nightAhead(session)];
  const worth = yield* judgeOne(game, session, habits, it);
  const [was, now]: [Eve, Eve] = [{ life: eve, habits: life.habits }, { life: eve, habits }];
  const change = asTold(life, yield* oddsBetween(game, seconds, was, now));
  const known = had && !ageIn(game, session, had) ? verdictOf(game, session, had) : undefined;
  const before = had && (known ?? (yield* judgeOne(game, session, life.habits, had)));
  /** What becomes of what it is for with these words, and not with those that they had. */
  const other = before && purposeSoFar(game, seconds, was, now, it);
  /** What becomes of what is wanted most: that is said before anything else. */
  const wished = before && (yield* wishBetween(game, session, was, now));
  const more = before ? worthIn(worth.odds) - worthIn(before.odds) : 0;
  /** What it is for goes one way with these words, and the nights or its number do not go with it: then it is said what makes up for that. */
  const goes = other ? helps(game, other) : 0;
  const evens = goes !== 0 && !change.torn && (change.better === 0 || (change.better === goes && Math.sign(more) === -goes));
  const number = before ? numberOf(game, { ...before, wish: undefined }) : '';
  /** Two numbers for the same thing that are apart, and mean nothing by it. */
  const mine = numberOf(game, { ...worth, word: 'leave', wish: undefined });
  const apart = mine && number && mine !== number ? [mine, number] as const : undefined;
  const than = !before ? '' : evens ? sayEven(number, sayFor(game, differenceOf(seconds, was, now), -goes, placeOf(it)), goes > 0) : change.torn && (other?.differs || wished) ? '' : sayBefore(change, number, more, apart);
  const untried = worth.idle ? yield* sayUntried(game, session, seconds, { life: justNow(game, session), habits }, it) : '';
  /** What else is otherwise than with the words that they had: that is what somebody has changed them for. */
  const but = [...(other ? countedBy(other) : []), ...(session.wish ? countedBy(subjectOf(session.wish)) : [])];
  const changed = had && sayTells(game, life, tellsOf(game, life, nightsSoFar(seconds, was, now), it.id, but), LIKE);
  /** Nights are the same as with their own words, and so is the number beside it. */
  const isEven = change.better === 0 && !change.torn && mine === number;
  /** What is wanted is counted by the same as what it is for, and by more nights: then it is told once. */
  const isWanted = !!wished && !!other && isSameAsWish(wished, countedBy(other));
  const join = (...all: (string | false | undefined)[]): string => all.filter(Boolean).join(' ');
  const say = (all: Verdict) => {
    const { tells: _, unmet: __, ...bare } = all;
    const v: Verdict = changed ? bare : all;
    const way = side(game, v);
    // One that is not kept yet is told neither to stay nor to rest, but what is wrong with it is said all the same.
    if (v.word === 'redo') return tell(v, join(sayVerdict(game, life, it, v, 2, other, false, wished), changed, than), '');
    const more = join(sayUndone(game, life, it.id, v, true), sayUndoes(game, life, v), !wished && sayNoWish(game, v));
    if (untried) return tell(v, join(other?.differs && !isWanted && v.purpose && sayPurpose(game, life, v.purpose, other), wished && sayInstead(game, wished), untried, changed, change.better !== 0 && than), more);
    if (way === 0 && !wished && !v.purpose?.differs) {
      // With other words than they had there are two things that it could be better than, and one sentence for both.
      const isSame = isEven && !!before && side(game, before) === 0;
      const both = isSame ? 'as you had it, or without it' : undefined;
      return tell(v, join(sayNeither(game, life, it, v, other, both), changed, !both && than), more);
    }
    // What helps like that as it did before is told so in the same breath.
    const asBefore = isEven && !!before && way > 0 && !evens && !wished && side(game, before) > 0;
    const helping = sayHelping(game, v, !!before, asBefore);
    const facts = sayFactsOf(game, life, it, isWanted && !v.wish ? { ...v, purpose: undefined } : v, helping, other, wished);
    // Of what nobody counts, what is otherwise than with their own words is the nearest thing to it.
    const inOrder = helping && facts.startsWith(helping) ? [changed, facts] : [facts, changed];
    tell(v, join(wished && !v.wish && sayInstead(game, wished), ...inOrder, !asBefore && than, sayOccasion(game, life, it, v)), more);
  };
  if (doesHarm(worth)) say({ ...worth, word: undefined });
  const v = yield* judgeWhole(game, session, habits, it);
  say(v);
  return v;
}

/** What there is to say of it before there is an answer: what it is written for, as that is without it (`was`), and how far that is another thing with it on the nights that are known. Of what nobody counts, how often it comes up. */
export function sayAtOnce(game: Game, life: Life, seconds: number, was: Eve, now: Eve, it: Pick<Habit, 'when' | 'dos'>, than: string): string {
  const [[x], both, known] = [subjectsOf(game, it) as [Subject], nightsSoFar(seconds, was, now), nightsSoFar(seconds, was, was).map(([night]) => night)];
  const mean = (all: readonly number[]) => Math.round(all.reduce((sum, n) => sum + n, 0) / all.length);
  if (!isCounted(x)) return known.length === 0 ? '' : `“${capital(sayWord(game, 'signals', it.when, life) ?? 'something')}”: ${often(mean(known.map(({ signals }) => signals[`${it.when.p}.${it.when.key}`] ?? 0)))} a night.`.replace('none a night', 'not once in a night');
  const [name, last] = [nameSubject(game, life, x), lastNight(life)];
  const of = (all: readonly Counted[]) => mean(all.map((night) => timesOf(game, x, night)));
  const nights = both.length > 0 ? both.flat() : known;
  if (nights.length > 0 && nights.every((night) => timesOf(game, x, night) === 0)) return `${name}: none so far.`;
  if (both.length > 0) return `${name}: ${listOf(x, [[of(both.map(([, b]) => b)), than === WITHOUT ? 'with it' : LIKE[0]], [of(both.map(([a]) => a)), than]])}, so far.`;
  if (known.length > 0) return `${name}: ${listOf(x, [[of(known), than]])}.`;
  return last && x.shows ? `${name}: ${often(x.shows.reduce((n, key) => n + (last.counts[`${x.of.p}.${key}`] ?? 0), 0))} last night.` : '';
}
const WITHOUT = 'without it';

/** A wording that has been tried, with the habits that it was tried among. */
export interface Tried {
  draft: HabitDraft;
  habits: readonly Habit[];
}
/** Whether what the second is written for goes better like that than with the first (1), or worse (-1), or, where that is the same, whether nights do. Both have been tried, so nothing is lived for it. Where it need not be so on every night (`leans`) the numbers of what it is for say it. */
export function warmer(game: Game, session: Session, eve: Life, was: Tried, now: Tried, leans = false): -1 | 0 | 1 {
  const [seconds, a, b]: [number, Eve, Eve] = [nightAhead(session), { life: eve, habits: was.habits }, { life: eve, habits: now.habits }];
  const purpose = purposeSoFar(game, seconds, a, b, now.draft);
  const odds = knownOdds(seconds, a, b);
  return (purpose && helps(game, leans ? { ...purpose, differs: purpose.now !== purpose.was } : purpose)) || (odds ? asTold(session.life, odds).better : 0);
}
/** “Warmer. At the Wood, and not at the Field.” It is about their own idea, and never says what else there would be. `x` is what the second is written for, with it and with the first: where nights do not agree on two numbers that are apart, those are told, and nobody who has read them is told that they are the same. Where only the rest of the night says which way it goes, that is said. */
export function sayWarmer(game: Game, life: Life, was: HabitDraft, now: HabitDraft, way: -1 | 0 | 1, x?: Purpose): string {
  const unsure = !!x && isCounted(x) && !x.differs && isApart(x);
  if (way === 0) return unsure ? `${capital(listOf(x, [[x.now, 'like this'], [x.was, 'before']]))}. That may be chance.` : 'Neither warmer nor colder than before.';
  return `${way > 0 ? 'Warmer' : 'Colder'}${unsure ? ', all in all' : ''}. ${sayTry(game, life, { drafts: [now], struck: [] }, [{ drafts: [was], struck: [] }])}.`;
}

/** What else there is to be had of a wording of which little comes: another one that has been tried, or nothing to be said of it. */
export interface Other {
  say: string;
  way?: Way;
}
/** Whether another word on it does good on most nights, where little comes of these: which card that is on, or that it is not a matter of words. Whoever has read ten times that little hangs on it has something to go by, and the word itself for a press. */
export function* otherWord(game: Game, session: Session, habits: readonly Habit[], it: Habit, v: Verdict): Generator<void, Other> {
  const { life } = session;
  if (othersLike(game, life, it).length === 0) return { say: '' };
  const { way, by = 0 } = yield* wordFor(game, session, habits, it, v);
  // That nothing was found is no help to anybody, and what is known of it stands there already.
  return way ? sayOther(game, life, it, { way, by }) : { say: '' };
}
/** That it would do better with another word, and on which card. */
function sayOther(game: Game, life: Life, it: Habit, { way, by, gains }: { way: Way; by: number; gains?: Wished | undefined }): Other {
  // What is done for a wish is counted by that, and nights may be none the better for it.
  const better = gains ? `there would be ${sayMuch(game, gains)}` : `most nights would be better, by ${points(by)}`;
  const twin = twinOf(life, way.draft);
  // Nobody is shown how to write what they have already.
  if (twin) return { say: `With “${nameIn(game, life, twin)}” in its place, which rests, ${better}.` };
  const more = way.at < 0 && way.draft.ifs.at(-1);
  const card = `“${sayCard(game, life, it, way.at)}”`;
  return { way, say: `${more ? `With one more card on it, about ${sayWord(game, 'senses', more, life) ?? 'something'}` : way.draft.ifs.length < it.ifs.length ? `Without ${card}` : `With something else in the place of ${card}`}, ${better}.` };
}

/** Whether it is known of a habit that it is called and never does anything, neither at night nor in the `next` minutes. One that only takes more ennui than there is would do something. */
export const isVain = (game: Game, life: Life, { dos }: Pick<Habit, 'dos'>, { idle, asked }: Pick<Verdict, 'idle' | 'asked'>, next: readonly Soon[]): boolean => idle && !!asked && next.length === 0 && takes(game, life, dos).n <= life.ennui;

export interface Ahead {
  el: HTMLElement;
  /** What it would do next, what else there is to say of it, and what is the matter, for whoever has had a few wordings turned down. It has its place below the cards. */
  lead: HTMLElement;
  /** Tries a habit on the nights to come as it is written among `habits`, or shows what is known of it where nothing has been `changed`. `had` is what the player has of it. */
  live(it: Habit, habits: readonly Habit[], changed: boolean, had?: Habit): void;
  /** Whether it is known by now that it is called and never does anything, neither at night nor in the next minutes. */
  isVain(): boolean;
}

/** That it has only just become another evening, where somebody could wonder about the numbers. */
export function ofWhen(session: Session): HTMLElement | false {
  const say = sayTurned(session);
  return say !== '' && h('p', { class: 'of-when' }, say);
}

/** The night to come over the cards. Whatever stands here is what stands beside the habit in the list. `go` begins another habit, for whoever is led to something else, and `put` puts another way to write this one on its cards. */
export function ahead(game: Game, session: Session, go?: (draft: HabitDraft) => void, put?: (draft: HabitDraft) => void): Ahead {
  const much = figure();
  const said = h('p', { role: 'status' });
  /** That there is no answer yet, and how far it is. Nobody has to hear each step of that. */
  const waits = h('span', { class: 'not-known', 'aria-live': 'off' });
  const when = h('div', {});
  const lead = h('div', { class: 'what-is-wrong', role: 'status' });
  const leadTo = (x: Lead | undefined) => {
    if (!x || lead.dataset.say === x.say) return;
    lead.dataset.say = x.say;
    lead.replaceChildren(h('p', {}, x.say), x.write && go ? h('button', { onclick: () => go(x.write!) }, 'Write about that') : '');
  };
  /** What it would do in the next minutes, whatever nights come to: somebody they know, and not a number. */
  const soon = h('p', { class: 'soon', role: 'status' });
  const further = h('p', {});
  const more = h('details', { class: 'ahead-more', hidden: true }, h('summary', {}, 'What else there is to it'), further);
  /** Whether these words are warmer than the last that were tried, and the way back to the warmest. */
  const warmth = h('div', { class: 'warmth', role: 'status' });
  const el = h('section', { class: 'last-night ahead', 'aria-label': 'Nights to come' }, much.el, brief(said), warmth);
  // Whatever stands over the cards while they are changed is short, so that a word and its number are in sight together. The rest stands below them.
  const others = h('div', { class: 'other-words' });
  const below = h('div', { class: 'ahead-below' }, soon, others, more, lead, when);
  const found = () => 'rule:mind.ahead' in session.life.firsts || 'rule:mind.ahead' in session.life.known;
  const tries = h('p', { class: 'note' }, 'The page tries other words on it.');
  let turn = 0;
  let vain = false;
  let ready = true;
  let last: Parameters<Ahead['live']> | undefined;
  /** The evening that all of it here has been asked of. */
  let asked: Life | undefined;
  let watch: number | undefined;
  /** What has been tried on these cards in this evening: the last of it, and the warmest. */
  let tried: { eve: Life; last: Tried; best: Tried } | undefined;
  const isSame = (a: Tried, b: Tried) => isSameCards(a.draft, b.draft);
  /** Holds these words against those before them. */
  function warms(it: Habit, habits: readonly Habit[], had?: Habit): void {
    const { life } = session;
    const [eve, now]: [Life, Tried] = [asked!, { draft: it, habits }];
    // Their own words are the first to be beaten.
    if (tried?.eve !== eve) tried = { eve, last: now, best: had ? { draft: had, habits: life.habits } : now };
    const { last, best } = tried;
    const goes = (was: Tried, leans = false) => (isSame(was, now) ? 0 : warmer(game, session, eve, was, now, leans));
    // The best of them by its numbers is kept in mind, and offered only once these are plainly colder.
    const isBest = goes(best, true) > 0;
    tried = { eve, last: now, best: isBest ? now : best };
    warmth.replaceChildren(...(isSame(last, now) ? [] : [h('span', {}, quoted(sayWarmer(game, life, last.draft, it, goes(last), purposeSoFar(game, nightAhead(session), { life: eve, habits: last.habits }, { life: eve, habits }, it))))]),
      ...(!isBest && goes(best) < 0 && put ? [h('button', { class: 'who-did', onclick: () => put(best.draft) }, 'Back to the warmest')] : []));
  }
  /** What stands here is asked again by itself once it is another evening. */
  function looks(): void {
    if (!el.isConnected) watch = void clearInterval(watch);
    else if (!document.hidden && ready && last && (moveOn(game, session) || tonight(game, session) !== asked)) live(last, true);
  }
  /** `again`: the same words are asked of another evening, and what was said of them stands until that is known. */
  function live([it, habits, changed, had]: Parameters<Ahead['live']>, again = false) {
    const mine = ++turn;
    last = [it, habits, changed, had];
    const alive = () => mine === turn && el.isConnected;
    const tell = (v: Verdict | undefined, ...all: (string | false | undefined)[]) => {
      waits.remove();
      const number = v ? numberOf(game, v) : '';
      much.draw(number, !!v && isBad(v), v && howOf(v));
      said.replaceChildren(spoken(number), quoted(all.filter(Boolean).join(' ')));
    };
    const tellMore = (...all: (string | false | undefined)[]) => {
      further.textContent = quoted(all.filter(Boolean).join(' '));
      more.hidden = further.textContent === '';
    };
    // Whoever has had no night yet finds it with the first word that they change.
    const first = !found();
    if (!again) {
      vain = false;
      tellMore();
      soon.textContent = '';
      if (first && !changed && !hasSlept(session.life)) return tell(undefined, session.life.past.length > 0 && PLAIN);
      if (changed && !('rule:mind.ahead' in session.life.firsts)) session.send({ do: 'lookBack', ahead: true });
      others.replaceChildren();
      warmth.replaceChildren();
      moveOn(game, session);
    }
    asked = tonight(game, session);
    ready = false;
    watch ??= window.setInterval(looks, 1000);
    when.replaceChildren(ofWhen(session) || '');
    const old = changed ? undefined : verdictOf(game, session, it);
    // What somebody had is what other words are held against, and nights without it are where there was nothing.
    const [was, now]: [Eve, Eve] = [{ life: asked, habits: changed ? session.life.habits : habits.filter((x) => x.id !== it.id) }, { life: asked, habits }];
    const than = changed && had ? LIKE[1] : WITHOUT;
    const waiting = () => { const n = nightsSoFar(nightAhead(session), was, now).length; return `${sayAtOnce(game, session.life, nightAhead(session), was, now, it, than)} The page tries it on ${OTHERS} nights${n > 0 ? `: ${n} done` : ''}.`.trim(); };
    if (old && (old.age || !again)) {
      const { age } = old;
      tell({ ...old, age: age && { ...age, asked: true } }, sayInFull(game, session.life, it, old, 2)[0]);
    } else if (again) {
      looksLike(much.el, 'asked');
      said.prepend(waits);
      waits.textContent = 'From a moment ago. It is asked again just now. ';
    } else {
      tell(undefined);
      much.draw(NONE, false, 'asked');
      said.append(...(first && changed ? [`${FOUND} `] : []), waits);
      waits.textContent = waiting();
    }
    inFrames((function* (): Generator<void, void> {
      const { life } = session;
      const next = yield* soonOf(game, session, habits, it.id);
      soon.textContent = quoted(saySoon(next));
      soon.classList.toggle('none', next.length === 0);
      if (!changed) {
        const found = yield* judgeWhole(game, session, habits, it, (worth) => { if (!old && verdictOf(game, session, it)?.word === undefined) tell(worth, sayVerdict(game, life, it, worth)); });
        // The word is the one that the list has for it, where it has one.
        const known = verdictOf(game, session, it);
        const v = known?.word ? { ...found, ...known } : found;
        const [main, rest] = sayInFull(game, life, it, v, 2);
        tell(v, main);
        tellMore(rest);
        const since = yield* sayOtherwise(game, session, it, { ...v.odds, wish: v.wish });
        const that = sayThatNight(game, session, bookOf(session)?.proofs, it);
        if (since || that) tell(v, main, since, that);
        if (side(game, v) === 0 && isAtLoss(it, v)) tellMore(rest, yield* sayHeldUp(game, life, nightAhead(session), { life: justNow(game, session), habits }, it.id));
        return;
      }
      const hooks = !first && (session.said.ahead ?? 0) < TWICE;
      let [rest, warmed] = ['', false];
      const v = yield* judgeWords(game, session, habits, it, had, (v, say, more) => {
        rest = more;
        vain = isVain(game, life, it, v, next);
        tell(v, first && FOUND, say, hooks && v.odds.better > 0 && HOOK);
        tellMore(more);
        // What nothing calls is neither.
        if (!warmed && !v.idle) warms(it, habits, had);
        warmed = true;
      });
      if (!v.idle && side(game, v) === 0 && isAtLoss(it, v)) tellMore(rest = `${rest} ${yield* sayHeldUp(game, life, nightAhead(session), { life: tonight(game, session), habits }, it.id)}`.trim());
      if (hooks && v.odds.better > 0) session.saying('ahead');
      if (side(game, v) <= 0) {
        // Whoever has tried something may read what the page would do.
        asks(game, session, it.when);
        leadTo(yield* leadFrom(game, session, it));
      }
      const hint = ({ say, way }: Other) => { if (say) others.append(h('p', { class: 'note' }, say, ' ', way && put && h('button', { onclick: () => put(way.draft) }, 'Show me'))); };
      if (v.word === 'change' && v.way) hint(sayOther(game, life, it, { way: v.way, by: v.by ?? 0, gains: v.gains }));
      // What no night can say is no matter of words.
      if (v.odds.better === 0 && v.word === 'leave' && !v.idle && side(game, v) === 0 && !v.tells?.length && !v.purpose?.differs && !(v.purpose && isOfDays(life, v.purpose))) {
        others.replaceChildren(tries);
        const other = yield* otherWord(game, session, habits, it, v);
        tries.remove();
        hint(other);
      }
    })(), alive, OPENED, { each: (_, over) => { ready ||= over; if (waits.isConnected && !again) reword(waits, waiting()); } });
  }
  return { el, lead: below, live: (...all) => live(all), isVain: () => vain };
}
/** What the numbers are of. It is said once, at the foot of the page of habits. */
export const SCALE = 'Better by 100: a whole place at its best, and not at its worst.';
