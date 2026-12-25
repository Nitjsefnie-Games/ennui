import { quoted } from '../core/chronicle.ts';
import type { Game } from '../core/game.ts';
import { lastNight } from '../core/evening.ts';
import { OTHERS } from '../core/odds.ts';
import type { Habit, HabitDraft, Life } from '../core/types.ts';
import { points } from './again.ts';
import { asTrial, brokenBy, notes, sayBroken, sayPoints, sayTaken } from './bench.ts';
import { sayThatNight } from './blame.ts';
import { brief } from './brief.ts';
import { h, reword } from './dom.ts';
import { sayCard } from './habits.ts';
import { asks, commonTo, leadFrom, type Lead } from './nobody.ts';
import { asTold, hasSlept, justNow, knownOdds, liveUndone, moveOn, nightAhead, nightsSoFar, othersLike, purposeSoFar, sayHeldUp, sayUntried, takes, sayTurned, tonight, twinOf, type Eve } from './odds.ts';
import { helps, isApart, isCounted, isOfDays, listOf, nameSubject, subjectsOf, timesOf, AS_IT_IS, WITH, type Purpose, type Subject } from './purpose.ts';
import type { Session } from './session.ts';
import type { Broken } from './sleeper.ts';
import { sayOtherwise } from './since.ts';
import { inFrames, OPENED } from './frames.ts';
import { doesHarm, isAtLoss, isBad, isSameCards, judgeOne, judgeWhole, NOTHING, numberOf, sayInFull, sayVerdict, side, verdictOf, wordFor, type Verdict, type Way, type Worth } from './verdict.ts';
import { heldAgainst, numberThan, sayThan, wayThan, type Between, type Than } from './than.ts';
import { saySoon, soonOf, type Soon } from './soon.ts';
import { UNMET } from './tells.ts';
import { sayTry } from './tries.ts';
import { isNews, notesNews, notesTry, triesAt } from './common.ts';
import { sayMuch, type Wished } from './wish.ts';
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

const often = (n: number): string => (n === 0 ? 'none' : String(n));
/** What is read of a draft: its number, and the one sentence that answers whether it is better than what somebody has. The rest is for whoever presses for it. */
export interface Answer extends Than {
  number: string;
  way: -1 | 0 | 1;
  bad: boolean;
  /** What the number is made of. */
  by: number;
  of: Pick<Between, 'odds' | 'wish'>;
  /** The sentence under a line that says how much there is of something as they have it, by what that is counted by: see `Left`. */
  under?(over: string): string;
}
/** Lives the nights that say what comes of a habit as it is written among `habits`, beside what somebody has now, which is `had` or no such habit. */
export function* weigh(game: Game, session: Session, habits: readonly Habit[], it: Habit, had: Habit | undefined): Generator<void, { worth: Worth; answer(v: Verdict): Answer }> {
  const { life } = session;
  const worth = yield* judgeOne(game, session, habits, it);
  const between = yield* heldAgainst(game, session, habits, it);
  const untried = worth.idle ? yield* sayUntried(game, session, nightAhead(session), { life: justNow(game, session), habits }, it) : '';
  return { worth, answer: (v) => {
    // Of one of which nothing is left, and of so little harm that the list says nothing of it, nights come to the same.
    const [none, little] = [!!v.undone && v.undone.times === v.undone.n, v.odds.better < 0 && !doesHarm(v)];
    const all: Between = had ? between : none ? { odds: NOTHING, minded: [], tells: [] } : { ...between, odds: little ? NOTHING : v.odds, wish: v.wish && between.wish };
    // The same thing to come is worth a word once: under one try after the other nobody read it any more.
    const b: Between = all.unmet && !isNews(session, all.unmet, it) ? { ...all, unmet: undefined } : all;
    const [way, than] = [wayThan(b), sayThan(game, life, it, v, b, untried, !!had)];
    // Behind “more”, where a list has nothing at all, it is not said to anybody yet.
    if (b.unmet && than.say.includes(UNMET)) notesNews(session, b.unmet, it);
    return { number: numberThan(game, b), way, bad: way < 0, by: b.wish ? b.wish.way * Math.abs(b.wish.by) : b.odds.by, of: b, ...than, under: (over) => sayThan(game, life, it, v, b, untried, !!had, over).say };
  } };
}
/** The same, said as soon as something is known, and again once it is known what is to be done. */
export function* judgeWords(game: Game, session: Session, habits: readonly Habit[], it: Habit, had: Habit | undefined, tell: (v: Verdict, answer: Answer) => void): Generator<void, Verdict> {
  const { worth, answer } = yield* weigh(game, session, habits, it, had);
  const say = (v: Verdict) => tell(v, answer(v));
  if (doesHarm(worth)) say({ ...worth, word: undefined });
  const v = yield* judgeWhole(game, session, habits, it);
  say(v);
  return v;
}

/** What there is to say of it before there is an answer: what it is written for, as that is on the nights that it is held against (`was`), as far as those are known. How it goes on one of them with it, and then on two, is another number each time, and nobody can do anything with it. Of what nobody counts, how often it comes up. */
export function sayAtOnce(game: Game, life: Life, seconds: number, was: Eve, it: Pick<Habit, 'when' | 'dos'>, than: string): string {
  const [[x], known] = [subjectsOf(game, it) as [Subject], nightsSoFar(seconds, was, was).map(([night]) => night)];
  const mean = (all: readonly number[]) => Math.round(all.reduce((sum, n) => sum + n, 0) / all.length);
  if (!isCounted(x)) return known.length === 0 ? '' : `“${capital(sayWord(game, 'signals', it.when, life) ?? 'something')}”: ${often(mean(known.map(({ signals }) => signals[`${it.when.p}.${it.when.key}`] ?? 0)))} a night.`.replace('none a night', 'not once in a night');
  const [name, last] = [nameSubject(game, life, x), lastNight(life)];
  if (known.length > 0) return `${name}: ${listOf(x, [[mean(known.map((night) => timesOf(game, x, night))), than]])}${known.length < OTHERS ? ', so far' : ''}.`;
  return last && x.shows ? `${name}: ${often(x.shows.reduce((n, key) => n + (last.counts[`${x.of.p}.${key}`] ?? 0), 0))} last night.` : '';
}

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
/** “Warmer. At the Wood, and not at the Field.” It is about their own idea, and never says what else there would be. `x` is what the second is written for, with it and with the first: how much of that there was a moment before is told where more than chance is between the two, without its name where the answer over it (`over`) begins with a count of the same: that is a line less over the cards. Where nights do not agree on two numbers that are apart there is nothing to say, neither that they are the same nor that they are not. Where only the rest of the night says which way it goes, that is said. */
export function sayWarmer(game: Game, life: Life, was: HabitDraft, now: HabitDraft, way: -1 | 0 | 1, x?: Purpose, over = ''): string {
  const unsure = !!x && isCounted(x) && !x.differs && isApart(x);
  const before = x && isCounted(x) && x.differs ? sayBefore(game, life, x, 'before') : '';
  if (way === 0) return unsure ? '' : before || 'Neither warmer nor colder than before.';
  const isOver = !!x && before !== '' && over.split(':')[0]!.toLowerCase().endsWith(nameSubject(game, life, x).toLowerCase());
  return `${way > 0 ? 'Warmer' : 'Colder'}${unsure ? ', all in all' : isOver ? `: ${often(x.was)} before` : ''}. ${sayTry(game, life, { drafts: [now], struck: [] }, [{ drafts: [was], struck: [] }])}.${before && !isOver ? ` ${before}` : ''}`;
}
/** “Days without bread: 191 before.” */
const sayBefore = (game: Game, life: Life, x: Purpose, when: string): string => `${nameSubject(game, life, x)}: ${often(x.was)} ${when}.`;
/** What was read of the last that was tried is of other nights once it is another evening: how much there was then of what these cards are for, where that is another number. */
export function sayAgo(game: Game, session: Session, was: { eve: Life; last: Tried }, eve: Life, { draft, habits }: Tried): string {
  const [then, now] = [{ life: was.eve, habits: was.last.habits }, { life: eve, habits }].map((x) => purposeSoFar(game, nightAhead(session), x, x, draft));
  const x = then && now && { ...now, was: then.now };
  return x && isCounted(x) && isApart(x) ? sayBefore(game, session.life, x, `${isSameCards(was.last.draft, draft) ? 'like this a while ago' : 'before'}, on other nights`) : '';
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
  /** Says this in the place of any night: they have it already, and there is nothing to find out. */
  tells(el: HTMLElement): void;
  /** Whether it is known by now that it is called and never does anything, neither at night nor in the next minutes. */
  isVain(): boolean;
}

/** That it has only just become another evening, where somebody could wonder about the numbers. */
export function ofWhen(session: Session): HTMLElement | false {
  const say = sayTurned(session);
  return say !== '' && h('p', { class: 'of-when' }, say);
}

/** The night to come over the cards. Whatever stands here is what stands beside the habit in the list. `go` begins another habit, for whoever is led to something else, and `put` puts another way to write this one on its cards, and `look` leads to a thing on a page. */
export function ahead(game: Game, session: Session, go?: (draft: HabitDraft) => void, put?: (draft: HabitDraft) => void, look?: (p: string, what: string) => void): Ahead {
  const much = figure();
  const said = h('p', { role: 'status' });
  /** What the number is made of, for whoever presses it. */
  const made = h('p', { class: 'made-of', role: 'status', hidden: true });
  const key = h('button', { class: 'points', 'aria-label': 'What this number is', 'aria-expanded': 'false', onclick: () => { made.hidden = !made.hidden; key.setAttribute('aria-expanded', String(!made.hidden)); } }, much.el);
  const tellMade = (say = '') => { made.textContent = say; key.disabled = say === ''; if (say === '') { made.hidden = true; key.setAttribute('aria-expanded', 'false'); } };
  tellMade();
  /** What it takes from whom, and the way to that. */
  const takes_ = h('p', { class: 'takes', role: 'status', hidden: true });
  const tellTakes = (x?: ReturnType<typeof sayBroken>) => {
    takes_.hidden = !x;
    takes_.replaceChildren(...(x ? [quoted(x.say), ...(x.p && look ? [' ', h('button', { class: 'who-did', onclick: () => look(x.p!, x.what!) }, 'Go there')] : [])] : []));
  };
  /** That there is no answer yet, and how far it is. Nobody has to hear each step of that. */
  const waits = h('span', { class: 'not-known', 'aria-live': 'off' });
  const when = h('div', {});
  const lead = h('div', { class: 'what-is-wrong', role: 'status' });
  const leadTo = (x: Lead | undefined) => {
    if (!x || lead.dataset.say === x.say) return;
    lead.dataset.say = x.say;
    lead.replaceChildren(h('p', {}, x.say), x.write && go ? h('button', { onclick: () => go(x.write!) }, 'Write about that') : '');
  };
  /** After several against one thing: what those have in common, for whoever asks. It stands over the cards, since nobody looks below them for a reason. */
  const common = h('div', { class: 'warmth in-common', role: 'status' });
  const offersCommon = (it: Pick<Habit, 'when' | 'dos'>, alive: () => boolean) => {
    // Whoever is reading it goes on reading, also once it is another evening.
    if (common.classList.contains('told')) return;
    const tries = triesAt(game, session, it);
    common.replaceChildren(...(!tries ? [] : [ h('button', { class: 'who-did', onclick: () => {
      common.textContent = 'The page tries the same elsewhere.';
      inFrames((function* (): Generator<void, void> {
        const { say, at } = yield* commonTo(game, session, tries);
        common.replaceChildren(h('span', {}, quoted(say)), ...(at && look ? [' ', h('button', { class: 'who-did', onclick: () => look(at.p, at.what) }, 'Go there')] : []));
        common.classList.add('told');
      })(), alive);
    } }, 'What do all of these have in common?')]));
  };
  /** What it would do in the next minutes, whatever nights come to: somebody they know, and not a number. */
  const soon = h('p', { class: 'soon', role: 'status' });
  /** All that is known beside the one sentence, behind one press. */
  const rest = h('p', { class: 'more' });
  /** Whether these words are warmer than the last that were tried, and the way back to the warmest. */
  const warmth = h('div', { class: 'warmth', role: 'status' });
  const el = h('section', { class: 'last-night ahead', 'aria-label': 'Nights to come' }, key, brief(said, rest), made, takes_, warmth, common);
  // Whatever stands over the cards while they are changed is short, so that a word and its number are in sight together. The rest stands below them.
  const others = h('div', { class: 'other-words' });
  const below = h('div', { class: 'ahead-below' }, soon, others, lead, when);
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
  function warms(it: Habit, habits: readonly Habit[], over: string, had?: Habit): void {
    const { life } = session;
    const [eve, now]: [Life, Tried] = [asked!, { draft: it, habits }];
    const ago = tried && tried.eve !== eve ? sayAgo(game, session, tried, eve, now) : '';
    // Their own words are the first to be beaten.
    if (tried?.eve !== eve) tried = { eve, last: now, best: had ? { draft: had, habits: life.habits } : now };
    const { last, best } = tried;
    const goes = (was: Tried, leans = false) => (isSame(was, now) ? 0 : warmer(game, session, eve, was, now, leans));
    // The best of them by its numbers is kept in mind, and offered only once these are plainly colder.
    const isBest = goes(best, true) > 0;
    tried = { eve, last: now, best: isBest ? now : best };
    const say = ago || (isSame(last, now) ? '' : sayWarmer(game, life, last.draft, it, goes(last), purposeSoFar(game, nightAhead(session), { life: eve, habits: last.habits }, { life: eve, habits }, it), over));
    warmth.replaceChildren(...(say ? [h('span', {}, quoted(say))] : []),
      ...(!isBest && goes(best) < 0 && put ? [h('button', { class: 'who-did', onclick: () => put(best.draft) }, 'Back to the warmest')] : []));
  }
  /** What stands here is asked again by itself once it is another evening. */
  function looks(): void {
    if (!el.isConnected) watch = void clearInterval(watch);
    // Whoever goes through a list tries all of its words on one evening.
    else if (!document.hidden && !document.querySelector('dialog.finder') && ready && last && (moveOn(game, session) || tonight(game, session) !== asked)) live(last, true);
  }
  /** `again`: the same words are asked of another evening, and what was said of them stands until that is known. */
  function live([it, habits, changed, had]: Parameters<Ahead['live']>, again = false) {
    const mine = ++turn;
    el.classList.remove('theirs');
    el.hidden = false;
    last = [it, habits, changed, had];
    const alive = () => mine === turn && el.isConnected;
    const say = (number: string, bad: boolean, how: How, ...all: (string | false | undefined)[]) => {
      waits.remove();
      much.draw(number, bad, how);
      said.replaceChildren(spoken(number), quoted(all.filter(Boolean).join(' ')));
    };
    const tell = (v: Verdict | undefined, ...all: (string | false | undefined)[]) => { tellMade(v && numberOf(game, v) ? sayPoints(game, v.odds, v.wish) : ''); say(v ? numberOf(game, v) : '', !!v && isBad(v), v && howOf(v), ...all); };
    const tellMore = (...all: (string | false | undefined)[]) => { rest.textContent = quoted(all.filter(Boolean).join(' ')); };
    // Whoever has had no night yet finds it with the first word that they change.
    const first = !found();
    if (!again) {
      vain = false;
      tellMore();
      soon.textContent = '';
      tellMade();
      tellTakes();
      if (first && !changed && !hasSlept(session.life)) {
        // Before there is anything to say nobody is shown an empty place for it.
        el.hidden = session.life.past.length === 0;
        return tell(undefined, !el.hidden && PLAIN);
      }
      if (changed && !('rule:mind.ahead' in session.life.firsts)) session.send({ do: 'lookBack', ahead: true });
      others.replaceChildren();
      warmth.replaceChildren();
      common.replaceChildren();
      common.classList.remove('told');
      moveOn(game, session);
    }
    asked = tonight(game, session);
    ready = false;
    watch ??= window.setInterval(looks, 1000);
    when.replaceChildren(ofWhen(session) || '');
    const old = changed ? undefined : verdictOf(game, session, it);
    // What somebody had is what other words are held against, and nights without it are where there was nothing.
    const [was, now]: [Eve, Eve] = [{ life: asked, habits: changed ? session.life.habits : habits.filter((x) => x.id !== it.id) }, { life: asked, habits }];
    const than = changed ? AS_IT_IS[1] : WITH[1];
    const waiting = () => { const n = nightsSoFar(nightAhead(session), was, now).length; return `${sayAtOnce(game, session.life, nightAhead(session), was, it, than)} The page tries it on ${OTHERS} nights${n > 0 ? `: ${n} done` : ''}.`.trim(); };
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
      // What the habit that they have breaks off is what other words are held against: that is the evening as it is.
      if (changed && had?.on) yield* liveUndone(game, nightAhead(session), was);
      const breaks = (): Broken | undefined => {
        const mine = brokenBy(game, session, habits, it.id);
        tellTakes(sayBroken(next, mine, changed && had?.on ? brokenBy(game, session, was.habits, had.id) ?? null : undefined));
        // The minutes to come are told once.
        if (next.some((x) => x.breaks)) soon.textContent = '';
        return mine;
      };
      if (!changed) {
        const found = yield* judgeWhole(game, session, habits, it, (worth) => { if (!old && verdictOf(game, session, it)?.word === undefined) tell(worth, sayVerdict(game, life, it, worth)); });
        // The word is the one that the list has for it, where it has one.
        const known = verdictOf(game, session, it);
        const v = known?.word ? { ...found, ...known } : found;
        const [main, more] = sayInFull(game, life, it, v, 2);
        tell(v, main);
        tellMore(more);
        yield* liveUndone(game, nightAhead(session), now);
        breaks();
        const since = yield* sayOtherwise(game, session, it, { ...v.odds, wish: v.wish });
        const that = sayThatNight(game, session, bookOf(session)?.proofs, it);
        if (since || that) tell(v, main, since, that);
        if (side(game, v) === 0 && isAtLoss(it, v)) tellMore(more, yield* sayHeldUp(game, life, nightAhead(session), { life: justNow(game, session), habits }, it.id));
        return;
      }
      const hooks = !first && (session.said.ahead ?? 0) < TWICE;
      let [known, warmed, hooked, isBetter] = ['', false, false, false];
      const v = yield* judgeWords(game, session, habits, it, had, (v, a) => {
        [known, isBetter] = [a.rest, a.way > 0];
        vain = isVain(game, life, it, v, next);
        hooked = hooks && !a.bad && a.number !== '';
        // Whatever is only there the first few times stands after the answer.
        say(a.number, a.bad, undefined, a.say, first && FOUND, hooked && HOOK);
        tellMade(a.number === '' ? '' : sayPoints(game, a.of.odds, a.of.wish));
        // What it takes from whom is known by the same nights, and stands there with the first answer.
        notes(game, session, it, { ...asTrial(a, v.idle), takes: sayTaken(breaks()) });
        tellMore(known);
        // What nothing calls is neither.
        if (!warmed && !v.idle) warms(it, habits, a.say, had);
        warmed = true;
      });
      if (!v.idle && side(game, v) === 0 && isAtLoss(it, v)) tellMore(known, yield* sayHeldUp(game, life, nightAhead(session), { life: tonight(game, session), habits }, it.id));
      if (hooked) session.saying('ahead');
      if (!v.idle || v.asked) notesTry(game, session, it, habits, isBetter);
      // Whoever has tried something may read what the page would do.
      if (side(game, v) <= 0) asks(game, session, it.when);
      offersCommon(it, alive);
      if (side(game, v) <= 0) leadTo(yield* leadFrom(game, session, it));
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
  return { el, lead: below, live: (...all) => live(all), isVain: () => vain, tells: (x) => {
    turn += 1;
    [last, vain, ready] = [undefined, false, true];
    el.classList.add('theirs');
    el.hidden = false;
    waits.remove();
    much.draw('');
    tellMade();
    tellTakes();
    rest.textContent = '';
    for (const y of [soon, others, warmth, common, lead, when]) y.replaceChildren();
    delete lead.dataset.say;
    said.replaceChildren(x);
  } };
}
