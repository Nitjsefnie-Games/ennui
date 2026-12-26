import './style.css';
import { createGame, NAGGING } from '../core/game.ts';
import { MOVED, changes as changesOf, gain, judge, withDraft, type Night } from '../core/again.ts';
import { quoted, sayTale } from '../core/chronicle.ts';
import { cardsHeld, felt, forming, guess, habitCost, HEART, isLeave, livedWith, mind, nameOf, natural, natureCost, placeOf, priceOf, refusal, roomFor, titleOf, usual } from '../core/habits.ts';
import { canLookAhead, changed, lastNight, undoAll } from '../core/evening.ts';
import { ACT } from '../core/odds.ts';
import { isDone, isOver, placesIn } from '../core/lives.ts';
import type { Args, Habit, HabitDraft, Input, Life, Spent, Story, Tale } from '../core/types.ts';
import { pastimes } from '../pastimes/index.ts';
import { views } from '../pastimes/views.ts';
import { wantsOf } from '../pastimes/wants.ts';
import { rooms } from '../rooms.ts';
import { open as hasRoom, sitting, still } from '../still/rules.ts';
import { stillView } from '../still/view.ts';
import { isOpen, PAYS, RIGHT, rightOf } from '../twists/right.ts';
import { lentTonight, loanOf, staysIn, TASKS, tasksOf, wasLent } from '../twists/tasks.ts';
import { twists } from '../twists/index.ts';
import { coming } from '../twists/echo.ts';
import { heartOf, linesOf } from '../twists/heart.ts';
import { catKey, catSheet } from './cat.ts';
import { callers, crowd, sayLeaves } from '../twists/past.ts';
import { grievance, waiting as unthanked } from '../twists/thanks.ts';
import { nightOf, panel, points, sayChanges, nightsOf } from './again.ts';
import { isWhole, type Wanted } from './bench.ts';
import { ownHands } from './byhand.ts';
import { h, isBelow, isSeen, reword, watchKeys } from './dom.ts';
import { affordable, dearly, ennuiSheet, isDear, isEager, isEmpty, isGoal, news, NUMBERS, plenty, sayFelt, sayLeft } from './ennui.ts';
import { answerTo, asHabit, canLookBack, doesElsewhere, blank, cards, editor, foldUp, habitList, kindOf, newWords, oddly, sayCard, sayRoom, sayShort, why, type Offer as Price } from './habits.ts';
import { canLet, family, NO_ROOM } from './family.ts';
import { Fold } from './fold.ts';
import { forLife, sayChosen } from './forlife.ts';
import { ASLEEP, foretoldAlone, NOT_YET, sayWake, withIt } from './foretold.ts';
import { matterFor, matters, sayAsk, sayMatter, slowly, type Matter } from './moment.ts';
import { hurdle, inVain, sayHurdle, sayInVain, stoppedIn } from './invain.ts';
import { choosing } from './forget.ts';
import { knowsNames, sayMore, wondersAt } from './left.ts';
import { firstHelp, likeliest } from './quick.ts';
import { findBetter, firstIdea, sayFound, sayHelp, sayWeak, weakSpots, type Weak } from './nobody.ts';
import { called, Nothing, sayPressed } from './nothing.ts';
import { guilty, Harms, sayBrought, sayTaker, type Harm } from './harm.ts';
import { hasMany, keepIt, keepKey, keptNight } from './kept.ts';
import { handsIn, isKnown, sayHand as sayHandIn, type Thing } from './many.ts';
import { isStill, justNow } from './justnow.ts';
import { bestOf } from './older.ts';
import { ofTonight } from './promise.ts';
import { readyFor } from './ready.ts';
import { KNOWN, Session, type Lacks } from './session.ts';
import { forHabit, Offers, type Offer } from './offers.ts';
import { asksItself } from '../pastimes/tongue.ts';
import { AT_ONCE, atMost, enough, hasRead, isLate, isOver as isNoMore, isStale, Kept, LARGE, nextOf, Spoken, Stack, Standing, STORY } from './large.ts';
import { isOfMorning, lookingUp, Missed } from './missed.ts';
import { lateDoor, lateFold } from './late.ts';
import { bestFor, byTurn, ifWoken, borneOut, mostsOf, sayAllTheSame, sayAnswer, sayAtTop, sayBriefly, sayLastNight, sayMost, type Answer, type LastNight, type Most, type Tried } from './answer.ts';
import type { Became, Sheet } from '../core/save.ts';
import { between, handIn, headsOf, NOBODY, sayHand, sayHeads } from './heads.ts';
import { Ebbs, NAMED, sayBehind, sayNobody, sayTried, whoseEbb, type Behind } from './ebb.ts';
import { proofOf, sayLoan, sayProven, wantedBy, type Proof } from './blame.ts';
import { wholeRows } from './beyond.ts';
import { isSeenTo, sayDone } from './done.ts';
import { behindIt, didThere, doerOf, doerOfAll, isShared, knownDoer, lackedAt, sayDoerOf, sayNoDoer, sinceEvening, sinceWhen, type Doer } from './doer.ts';
import { foremost, inFront, occasionsOf, ofLack, sayBoth, sayDoer, sayKeeps, sayVainly, thatNight, type Outcome } from './foremost.ts';
import { Met } from './met.ts';
import { morning, sayName, scale, spending, tidings, wayIn } from './morning.ts';
import { Mine } from './own.ts';
import { own, Speaker } from './sound.ts';
import { before, forGood, isFound, nightsBefore, tellingOf, type Line } from '../twists/telling.ts';
import { foretoldOf, type How } from '../twists/foretold.ts';
import { spoilt } from './spoilt.ts';
import { goodShoes } from './shoes.ts';
import { Pair, type Over } from './pair.ts';
import { Nights, type Place } from './tasks.ts';
import { Tellers } from './telling.ts';
import type { Decision, Instance, View } from './view.ts';
import { together } from './together.ts';
import { sayFirst, sayFor } from './theirs.ts';
import { hastiest, leadOf } from './lead.ts';
import { giversIn, sayGivers, sayVow } from './inname.ts';
import { sayTook, sumOf, tookSheet, tookSince } from './took.ts';
import { Elsewhere, sayWaits, type Waits } from './waiting.ts';
import { introduced, sayNow } from './why.ts';
import { asNamed, capital, cut as cutTo, doneBy, listed, nameIn, sayAsOf, sayDo, sayIf, sayTime, sayTired, sayWhen, thePlace, withName } from './words.ts';
import { foresee, hasSlept, notThen, onceFor, sayCure, sayWaking, tryCures, type Cure } from './odds.ts';
import { payLine, saysLeft, tollLine } from './pays.ts';
import { isAgainst, sayWanted, subjectOf, wantedLast } from './wish.ts';
import { BELOW, inFrames, OPENED } from './frames.ts';
import { allJudged, crossed, isBad, isKnownToHarm, judgeAll, judgedSoFar, livesAhead, sayTrying, numberOf, sayVerdict, verdictOf } from './verdict.ts';
import { answersPress, EARNED, isSame, readingTime, turnOf, Unread } from './worked.ts';
import { bookOf, goThrough, sayAsked, sayEach, type Book } from './worth.ts';

const game = createGame(pastimes, twists, rooms);
const session = new Session(game);
session.foresee = (before, after) => foresee(game, session, before, after);
const speaker = new Speaker(game.pastimes);
const root = document.getElementById('game')!;

const stage = h('div', { class: 'stage' });
const picture = h('p', { class: 'unseen', id: 'picture' });
const voice = h('div', { class: 'voice', role: 'log', 'aria-live': 'polite', 'aria-label': 'What happens' });
const bar = h('div', { class: 'bar', role: 'group', 'aria-label': 'What you can do' });
const tabs = h('nav', { class: 'tabs', 'aria-label': 'Pastimes' });
const mood = h('button', { class: 'mood', 'aria-haspopup': 'dialog', onclick: () => showEnnui() }, '', h('small', { class: 'gain', hidden: true }));
const chronicleButton = h('button', { onclick: () => showStory() }, 'Chronicle');
const habitsButton = h('button', { onclick: () => { foldUp(); showHabits(); } }, 'Habits');
/** Whoever waits for an answer on another page, with how long yet. It has its place beside the number on every page, and leads there. */
const calling = h('button', { class: 'awaits', hidden: true, onclick: () => { const x = caller; if (x) { if (x.want === undefined) goTo(x.p, x.at); else leadTo(x.p, x.want); } } });
/** The cat, for whoever has let it out. */
const cat = catKey(() => open('The cat', catSheet(game, session.life, shown, (input) => { session.catchUp(); session.send(input); sheet.close(); refresh(); })));
const callsAloud = h('p', { class: 'unseen', role: 'status' });
const top = h('header', {}, tabs, cat.el, calling, callsAloud, mood,
  habitsButton,
  chronicleButton,
  speaker.button,
  h('button', { 'aria-label': 'Keep, move or end this life', onclick: () => showLife() }, '⋯'));
const sheet = h('dialog', { class: 'sheet' });
sheet.addEventListener('click', (e) => { if (e.target === sheet) sheet.close(); });
const keepsRows = wholeRows(sheet);
/** When the words for habits were last put before the player. They stay new for as long as the sheet is open. */
let looked: number | undefined;
sheet.addEventListener('close', () => {
  session.catchUp();
  if (performance.now() - openedAt > READ) calm = performance.now() + LOOKS;
  holds();
  session.read = looked ?? session.read;
  looked = undefined;
  refresh();
  // Whoever goes by keys is not left without a place when the offer they took is gone.
  if (byKeys && (document.activeElement === document.body || sheet.contains(document.activeElement))) elsewhere();
});
/** Whoever has read on a sheet for so many milliseconds finds the page as they had left it for so many more: no day begins, with all that it brings, before they have looked. */
const [READ, LOOKS] = [15_000, 5000];
let [openedAt, calm] = [0, 0];
/** Time stands still while a sheet is open and just after that, or the page shows something that is there to be read and says so. */
const holds = () => { session.held = sheet.open || met.isUp || performance.now() < calm || [...stage.querySelectorAll<HTMLElement>('[data-still]')].some((x) => x.checkVisibility()); };
watchKeys();
/** Whether what opened the sheet was reached with keys. */
let byKeys = false;
/** Where the focus goes when what had it is gone: to what stays there, if it is there yet. */
const elsewhere = () => (habitsButton.hidden ? bar.querySelector('button') : habitsButton)?.focus();
const offers = new Offers((body) => open('On offer', body), () => sheet.close(), elsewhere);
const mine = new Mine({
  game, session, shown: () => shown, open, close: () => sheet.close(), deed: (key, args, p = 'own') => {
    // Whoever has it back is not told any more that it is gone.
    if (key === 'back') {
      hush();
      waiting.splice(0, waiting.length, ...waiting.filter((t) => t.p !== 'own'));
    }
    doDeed(p, key, args ?? {});
  },
  edit: (draft, back) => edit(draft, -1, back), say: (text) => aloud(text, 1200 + text.length * 35),
});
const tellers = new Tellers({ game, session, open, shown: () => shown, say: (tale) => sayHere(tale), deed: (key, args) => doDeed('telling', key, args ?? {}) });
const nights = new Nights({ game, session, open, where, putBack, shown: () => shown, close: () => sheet.close(), describe: (p, life) => pages[p]!.describe(asNamed(game, life)), deed: (key, args = {}) => session.send({ do: 'deed', p: TASKS, key, args }), agrees: () => { sheet.close(); doDeed(TASKS, 'agree', {}); }, edit: (habit, back, slate) => edit(habit, -1, back, undefined, undefined, slate && { say: 'Try it', take: slate.put, then: back, at: slate.at, roomless: true, listed: true, ...(slate.own && { own: true }), ...(slate.real && { or: { say: 'Keep it for good', take: slate.real } }) }), done: () => refresh() });
const pair = new Pair({ game, session, open, where, edit: (habit, back, { at, put, over }) => edit(habit, -1, back, undefined, undefined, { say: 'Try it with the rest', take: put, then: back, at, over, roomless: true, own: true }), done: () => { showHabits(); refresh(); } });
session.spoils = (habits, ways) => nights.spoils(habits, ways);
/** The last line that stands there for whoever has just been given this life. */
let ours: HTMLElement | undefined;
const met = new Met({ game, session, open: () => opened(session.life).filter((p) => mine.isOpen(p)), shown: () => shown, show: (p) => { newest = opened(session.life).at(-1)!; show(p); }, deeds: (p, all) => {
    hush();
    quiet = 0;
    for (const { key, args } of all) doDeed(p, key, { ...args });
    refresh();
  }, may: () => mayStand(lines.top?.el === ours),
  stand: (text, p, ask) => {
    // Each takes the place of the one before it, which has been read.
    if (lines.top && lines.top.el === ours) letGo();
    stand(quoted(text), p !== shown && h('small', { 'data-of': p }, `${game.pastimes.get(p)!.name}: `), ask ?? (p === shown ? undefined : () => goTo(p)));
    ours = lines.top!.el;
  }, edit: (id) => { const x = session.life.habits.find((y) => y.id === id); if (x) edit(x, -1, () => sheet.close()); }, lead: (p, want) => leadTo(p, want) });
root.append(stage, picture, top, voice, offers.el, bar, met.el, sheet);
offers.beside(mine.laughs);
offers.beside(mine.el);
/** What a place has to begin has been seen once it has stood there for a while, in whichever life, and that is kept with the save. */
const isKnownWay = (name: string): boolean => `way ${name}` in session.said;
/** What those want who wait on this page for an answer and will not wait long, by its key, the first whose time is over first. */
let hasty: readonly string[] = [];
const fold = new Fold(root, stage, offers.el, bar, () => ({ ...offers.rest, hasty }), { has: isKnownWay, add: (name) => session.saying(`way ${name}`) });

let shown = '';
let instance: Instance | undefined;

const opened = (life: Life) => life.deal.filter((id) => life.pastimes[id]);

/** Every page there can be: those of the pastimes, and one that is none. */
const pages: Readonly<Record<string, View>> = { ...views, [still.id]: stillView(game.pastimes, () => getUp()) };
/** Where somebody was who sat down in the room, and goes back to. */
let from = '';
let satDown = 0;
const resting = () => shown === still.id;
/** A phone goes dark by itself, and nobody sits in the dark by themselves. Not every browser can be asked to leave it on. */
let awake: Promise<WakeLockSentinel | undefined> | undefined;
function sitDown() {
  from = shown;
  satDown = session.life.now;
  if (!session.send({ do: 'deed', p: still.id, key: 'sit' })) return;
  // Whatever was being said is said out there. What is large is there still when they get up.
  voice.replaceChildren();
  leaves(waiting.filter(stays));
  quiet = 0;
  show(still.id);
  refresh();
  awake = navigator.wakeLock?.request('screen').catch(() => undefined);
}
/** Of all that was told since then, the one thing that mattered most is said now, however long ago it was. */
function tellMissed(since: number) {
  // Nobody has heard what was said meanwhile.
  heardOf.unsays(since);
  const known = (t: Tale) => isStanding(t) || waiting.some((x) => isSame(x, t));
  const all = session.life.lately.filter((t) => t.at >= since && game.pastimes.get(t.p)!.no > 0 && !known(t)).flatMap(hear);
  // What waits on a page of its own is told there, and is none of this.
  const { news, left } = lookingUp(all.filter((t) => !isElsewhere(t)), (t) => earned.has(t), !!lines.top || unsaid().some(stays));
  waiting.push(...all.filter(isElsewhere));
  misses(...left);
  if (!news) return;
  waiting.push(Object.assign(news, { w: Math.max(news.w, GRAVE) }));
  whenever.add(news);
}
/** Milliseconds without a sign of anybody after which they were looking elsewhere, though the page was there all the while. */
const ELSEWHERE = 150_000;
let seen = { ms: performance.now(), at: session.life.now };
/** Somebody moved. */
function stirs() {
  const { ms, at } = seen;
  inSight();
  // Whoever is at a sheet is there still, and has not looked at it meanwhile.
  if (sheet.open) lines.top?.stands.stirs(performance.now());
  // Whoever only watches presses nothing, and their hand is on the mouse all the same. It goes unless that is on its way there.
  if (!sheet.open && lines.top?.stands.stirs(performance.now(), 2)) {
    const { el } = lines.top;
    setTimeout(() => { if (lines.top?.el === el && !el.matches(':hover')) letGo(); }, 1500);
  }
  seen = { ms: performance.now(), at: session.life.now };
  if (seen.ms - ms < ELSEWHERE || sheet.open || resting() || session.away > 0) return;
  // It may have been said to nobody.
  hush();
  quiet = 0;
  tellMissed(at);
}
/** Somebody has pressed something. That is when what they have read goes, and only once the press is over and answered, or what they are pressing would move under their finger. */
function pressed(on: Node) {
  if (!lines.top || sheet.open || lines.top.el.contains(on)) return;
  inSight();
  const { el, stands } = lines.top;
  if (stands.stirs(performance.now())) setTimeout(() => { if (lines.top?.el === el) letGo(); }, 20);
}
function getUp() {
  if (!resting()) return;
  void awake?.then((lock) => lock?.release());
  awake = undefined;
  session.catchUp();
  session.send({ do: 'deed', p: still.id, key: 'go' });
  hush();
  quiet = 0;
  tellMissed(satDown);
  seen = { ms: performance.now(), at: session.life.now };
  show(from || opened(session.life).at(-1)!);
  refresh();
  (tabs.querySelector<HTMLElement>(`[data-p="${still.id}"]`) ?? tabs.querySelector<HTMLElement>('[aria-current]'))?.focus({ preventScroll: true });
}

/** `about` is what they have come to see about, by its name on that page. */
function show(id: string, about?: string) {
  instance?.destroy();
  stage.replaceChildren();
  // What a pastime has called the stage means something else to the next one.
  stage.className = 'stage';
  shown = id;
  session.page = id;
  troubles = troubles.filter((t) => t.p !== id);
  root.dataset.pastime = id;
  arrives();
  whose();
  instance = pages[id]!.mount(stage, { ...(about && { about }), life: () => asNamed(game, session.life), deed: (key, args) => doDeed(id, key, args ?? {}),
    world: (key, otherwise) => game.look(session.life, id).world(key, otherwise),
    habits: (what, name) => handKey({ p: id, what, name }), harm, ebb, hinder: (why) => { hindered = why; },
    decide: (want) => { const it = pages[id]!.decides?.(asNamed(game, session.life)).find((x) => x.want === want); if (it) decide(id, it); },
    beside: () => game.look(session.life, id).beside, write: (draft) => {
      const mine = session.life.habits.find((x) => x.id === draft.id);
      // One of theirs keeps the name that they gave it, and what else it could say is only a beginning.
      edit(mine ?? { ...draft, name: nameOf(game.pastimes, draft) }, -1, () => sheet.close(), undefined, undefined, undefined, mine && mine.dos !== draft.dos ? draft : undefined);
    } });
  // Whatever it shows is there from the first moment, and not a frame later: on a slow phone that would be an empty page.
  instance.draw(asNamed(game, session.life), performance.now());
  drawn = '';
}

/** Whoever presses the name of the page they are on wants to know what is still open there. */
function askName(id: string) {
  // What a night has left here is told as well, one thing at each press.
  const stays = staysIn(session.life, game.pastimes, id);
  const say = (p: string) => pages[p]!.left?.(asNamed(game, session.life));
  const isAtRest = !!pages[id]!.over && say(id) === pages[id]!.over;
  const stay = stays[(session.said.names ?? 0) % Math.max(1, stays.length)] ?? '';
  const left = isAtRest ? sayMore(game.pastimes.get(id)!, session.life, pages[id]!.over!) : say(id);
  const text = [left, stay].filter(Boolean).join(' ');
  if (!text) return;
  session.saying('names');
  hush();
  aloud(text, 1200 + text.length * 35);
}
/** Whether nothing is being said, and somebody would see it if it were. */
const isSilent = () => !sheet.open && session.away === 0 && !lines.top && unsaid().length === 0 && performance.now() >= quiet && voice.checkVisibility();
/** What a page is about is the first thing that is said on it to whoever has the life from somebody else. */
function tellAbout() {
  if (sheet.open || session.away > 0 || resting()) return;
  const text = met.about(shown);
  if (!text) return;
  hush();
  aloud(quoted(text), readingTime(text.length, true));
}
/** That the name answers is said once, when nothing else is being said. */
function tellNames() {
  if (!pages[shown]!.left || tabs.childElementCount === 0 || knowsNames(session.said) || !isSilent() || !wondersAt(session.life, shown)) return;
  session.saying('names');
  const text = `“${game.pastimes.get(shown)!.name}”, up there, is a name that answers. Whoever presses it while they are here hears what is still open.`;
  aloud(text, 5000 + text.length * 35);
}
/** That something can be kept is said once as well, as soon as there is an end to keep it for. The line leads there. */
function tellKeeping() {
  if ((session.said.keeping ?? 0) > 0 || !isOver(session.life) || resting() || !isSilent()) return;
  session.saying('keeping');
  const text = `If this life ended now, you could keep ${NUMBERS[placesIn(session.life)]!} things out of it. Nothing ends by looking at what there is.`;
  aloud(text, 5000 + text.length * 35, false, showEnd);
}

const others = new Elsewhere(game);
/** The one of them that is named, and as it was last drawn. */
let caller: Waits | undefined;
let callsOut = '';
function tellWaits(open: readonly string[]) {
  const was = caller?.key;
  [caller] = met.isQuiet ? [] : others.all(session.life, shown, open);
  hasty = others.all(session.life, '', open.filter((p) => p === shown)).flatMap((x) => (x.left !== undefined && x.want !== undefined ? [x.want] : []));
  const print = caller ? JSON.stringify([caller.p, caller.say, caller.left, shown, innerWidth, mood.textContent, habitsButton.textContent]) : '';
  if (print === callsOut) return;
  callsOut = print;
  calling.hidden = !caller;
  if (!caller) return;
  const { p, left } = caller;
  const say = `${game.pastimes.get(p)!.name}: ${sayWaits(caller)}`;
  calling.setAttribute('aria-label', say);
  calling.title = say;
  // Where there is too little room it is what they want that is cut short, and never for how long they wait.
  const fits = (some: string) => { calling.textContent = sayWaits({ say: some, ...(left !== undefined && { left }) }); return calling.scrollHeight <= calling.clientHeight + 1 && calling.scrollWidth <= calling.clientWidth + 1; };
  calling.classList.remove('close');
  calling.classList.toggle('close', !fits(caller.say));
  // The last one that was tried stands there, so the one that fits is tried once more.
  fits(cutTo(caller.say, fits) || caller.say.split(' ')[0]!);
  if (caller.key !== was) callsAloud.textContent = `${say}.`;
}

const nothing = new Nothing();
/** Whether the last press has done something, or what was in the way. */
let did = false;
let because: string | undefined;
/** What the page itself knows was in the way of it, which it may show as well. */
let hindered: string | undefined;
/** The line that says that nothing came of a press. It is gone with the next one, or it would be read as the answer to that. */
let answer: HTMLElement | undefined;
/** Milliseconds that the line before it would have needed still, when it came. */
let cut = 0;
/** For as long as it is not known whether a press gets an answer nothing else is said, or that would be covered at once. */
let pressing = false;
/** What is being pressed at this moment. */
let key: HTMLElement | undefined;
function unsay() {
  if (!answer) return;
  // What has been said since has its own time.
  if (answer === voice.lastElementChild) quiet = performance.now() + cut;
  answer.remove();
  answer = undefined;
  fitVoice();
}
/** Milliseconds for which a line stands there at least, unless another one takes its place. */
const STANDS = 11_000;
/** What is on already, and is none the more so for being pressed again. */
const ON = '[aria-pressed="true"], [aria-selected="true"], [aria-current], .chosen';
/** The name of what was pressed: the one that it gives itself, or what is read out for it, or the first words on it. */
const nameOn = (el: HTMLElement): string => called(el.dataset.press || el.getAttribute('aria-label') || (el.querySelector('span') ?? el.firstChild ?? el).textContent!);
function refusedFor(p: string, key: string, args: Record<string, string>): string | undefined {
  const { life } = session;
  return life.pastimes[p] && game.pastimes.get(p)?.deeds[key]?.because?.(life.pastimes[p].s, args, game.look(life, p));
}
/** All that is to be seen, drawn at one and the same moment, so that what moves by itself makes no difference. How much of it is in sight (`beyond`) is no answer to a press. */
const seenAt = (ms: number): string => {
  instance?.draw(asNamed(game, session.life), ms);
  return root.innerHTML.replace(/ style="(clip-path:[^"]*)?"|<button class="(over|under)".*?<\/button>/g, '');
};
/** Whatever can be pressed answers, on every page: where neither the press nor the page has said or changed anything, that is said. */
root.addEventListener('click', (e) => {
  const on = (e.target as Element).closest<HTMLElement>('button, summary, [data-press]');
  const ms = performance.now();
  // What is on a sheet that has been closed does nothing any more, whoever presses it: what it offers may have been taken.
  if (!sheet.open && sheet.contains(e.target as Element)) return e.stopPropagation();
  // An open one answers for itself, and the second tap of two on its way out is no press on what lies under it.
  if (sheet.open) return void nothing.press(ms);
  // Going further down is seen a moment later.
  if (!on || on.matches('.over, .under') || resting()) return;
  if (met.isUp && !met.el.contains(on)) met.leaves();
  key = on;
  setTimeout(() => { if (key === on) key = undefined; });
  const own = nothing.press(ms);
  if (own) unsay();
  pressing = own;
  session.catchUp();
  refresh();
  [did, because, hindered] = [false, undefined, undefined];
  // Its name can be another one afterwards.
  const [name, held] = [nameOn(on), on.matches(ON)];
  const [page, before] = [shown, seenAt(ms)];
  setTimeout(() => {
    pressing = false;
    // Whatever waits on another page is there as soon as that is.
    if (shown !== page) return refresh();
    if (!own || sheet.open || did) return;
    // What could not be done is said in any case, whatever moves on the page because it is not on offer any more.
    if (because === undefined && seenAt(ms) !== before) return;
    const { nothing: words, held: still } = pages[page]!;
    const why = because ?? hindered;
    const text = why === undefined && held ? nothing.again(words, still, name) : nothing.say(words, why, name);
    const long = 1200 + (name.length + text.length) * 35;
    cut = Math.max(0, quiet - performance.now());
    const line = aloud(text, long);
    aside = false;
    line.insertBefore(h('small', {}, ` ${sayPressed(name, text)} `), line.querySelector('.before-that'));
    fitVoice();
    answer = line;
    setTimeout(() => { if (answer === line) unsay(); }, Math.max(STANDS, long));
  });
}, true);

/** What somebody has just said that they will pay for. */
let agreed = '';
/** What is dear is said before it is paid for: what there is for it, and what is left after that. Whoever agrees has pressed the same thing once more, and the page does whatever goes with it. */
function isAskedFirst(p: string, deed: string, args: Record<string, string>): boolean {
  const what = JSON.stringify([p, deed, args]);
  const known = agreed === what;
  agreed = '';
  // A sheet has said it already.
  const cost = !known && !sheet.open && dearly(game, session.life, { p, key: deed, args });
  if (!cost) return false;
  const [on, { ennui }] = [key, session.life];
  open(cost.later ? `About ${cost.n} ennui, later` : `${cost.n} of your ${ennui} ennui`, h('div', {},
    ...(cost.later ? [`It takes nothing now, and about ${cost.n} ennui on the day on which you keep it. You have ${ennui}.`, 'Until then you can take it back, and that takes no ennui.']
      : [`It takes ${cost.n} ennui${cost.what}.`, sayLeft(cost.n, ennui)]).map((x) => h('p', {}, x)),
    h('div', { class: 'row' },
      h('button', { class: 'main', onclick: () => {
        sheet.close();
        agreed = what;
        if (on?.isConnected) on.click();
        if (agreed === what) doDeed(p, deed, args);
      } }, cost.later ? 'Promise it' : `So be it (${cost.n} ennui)`),
      h('button', { onclick: () => sheet.close() }, 'Not now'))));
  return true;
}

function doDeed(p: string, key: string, args: Record<string, string>) {
  holds();
  session.catchUp();
  if (isAskedFirst(p, key, args)) return;
  takeIn();
  const { ennui } = session.life;
  const eager = rightOf(session.life)?.eager;
  const about = session.touches({ do: 'deed', p, key, args }).map((x) => x.say).join(' ');
  did = session.send({ do: 'deed', p, key, args });
  if (did) pressing = false;
  if (did) isSaid();
  if (did) speaker.did(p, key);
  else because = refusedFor(p, key, args);
  if (session.life.ennui > ennui) floats(`+${session.life.ennui - ennui} ${rightOf(session.life)?.eager !== eager ? 'and not there yet' : game.pastimes.get(p)?.deeds[key]?.thought ? 'for a thought' : sayTired(felt(session.life, `${p}.${key}`))}`);
  // What was still to be said of somebody may not be so any more, now that a hand has done something with them.
  if (did) [acted, actedOn] = [performance.now(), p];
  if (did) waiting.splice(0, waiting.length, ...waiting.filter((t) => isDue(t) || t.p !== p || !Object.values(t.d).some((x) => typeof x === 'string' && x !== '' && about.includes(x))));
  // What a hand does is answered at once, but only an answer cuts another line short.
  const news = takeIn();
  const said = news.filter((t) => t.p === p);
  if (said.length > 0) {
    // What came of the press before this one is an answer no more, and waits behind it.
    for (const t of [...waiting, ...onLines()]) if (!news.includes(t)) answers.delete(t);
    for (const t of said) answers.add(t);
    leaves(waiting.filter((t) => isDue(t) || said.includes(t)));
    quiet = 0;
  }
  // Whatever is done on a page behind which time stands still takes its second, or all of it would happen at the same moment: afterwards, since until then all is as it was read.
  if (did && session.held && !sheet.open) session.send({ do: 'pass', to: session.life.now + 1, here: true, at: shown, still: 0 });
  refresh();
}

let fading = 0;
/** The last thing that ennui was used up for, as far as somebody has seen it go, and what habits took of which nobody has been told yet. */
let paid = session.life.spent.at(-1);
let untold: Spent[] = [];
/** So much is told of before anything else that is still to be said. */
const DEAR = 10;
/** What a habit takes is seen to go, and then it is said whose doing that was and what for, for as long as it takes to read. The line leads to the habit. */
function tellSpent(least = 1) {
  const { life } = session;
  const all = tookSince(life, paid);
  paid = life.spent.at(-1);
  // Of an absence the morning tells.
  if (session.away > 0) return void (untold = []);
  if (all.length > 0) floats(`−${sumOf(all)}`, 6000);
  untold.push(...all);
  if (untold.length === 0 || sheet.open || pressing || resting() || performance.now() < quiet || (lines.top && !lines.top.stands.rested) || sumOf(untold) < least) return;
  const { text, of } = sayTook(game, life, untold);
  untold = [];
  aloud(text, readingTime(text.length, true), false, () => (of ? showTook(of) : showEnnui()), true);
}
/** When a habit was last right, as far as somebody has seen it. */
let righted = rightOf(session.life)?.last?.at;
/** What there is in that is seen to come. Of an absence the morning tells. */
function tellRight() {
  const last = rightOf(session.life)?.last;
  if (last && last.at !== righted && !last.away && session.away === 0) floats(`+${last.all.length * PAYS} for being right`, 6000);
  righted = last?.at;
}
/** Whoever has far more ennui than they need hears once what it could be for. Only what has to be said comes before it, or where there is always something to say it would never have its turn. */
function tellPlenty() {
  if (unsaid().some(isDue) || sheet.open || session.away > 0 || resting() || pressing || lines.top || performance.now() < quiet || !voice.checkVisibility()) return;
  const it = plenty(game, session);
  if (!it) return;
  for (const key of it.keys) session.saying(key);
  aloud(it.text, readingTime(it.text.length, true), false, showEnnui, true);
}
/** Doing it once more is what makes ennui, and it is seen to: the word off the key goes up to where ennui is counted. */
function floats(text: string, ms = 2200) {
  const gain = mood.querySelector<HTMLElement>('.gain')!;
  gain.textContent = text;
  gain.style.animationDuration = `${ms}ms`;
  gain.hidden = true;
  // Laid out anew, it begins again.
  void gain.offsetWidth;
  gain.hidden = false;
  clearTimeout(fading);
  fading = window.setTimeout(() => { gain.hidden = true; }, ms);
}

// The page is redrawn only when what it says has changed.
let drawn = '';
/** The buttons of what can be done now. Each stays the same one for as long as it is there: it keeps the focus, and a press ends where it began. */
const deeds = new Map<string, { el: HTMLElement; button: HTMLButtonElement; tired: HTMLElement; args: Record<string, string> }>();
/** A page that is opened again says the last thing over, and not all that was said before it. */
let spoken = session.life.lately.findLast((t, _, all) => t.at < all.at(-1)!.at);
let newest = '';
/** What there is to say aloud of something that has been told. Whoever has worked for it hears it, also in words that they have heard. */
function hear(t: Tale): Tale[] {
  const mine = session.earnedAs(t);
  const theirs = mine ?? session.theirs.of(t)?.t;
  const { quiet: _, ...said } = theirs ?? t;
  const all = tellers.hear(theirs ? said : t, GRAVE);
  if (mine) for (const x of all) earned.add(x);
  return all;
}
/** What has waited for somebody on the page of its place: however little it weighs, it stands there now. */
const kept = new Kept();
/** Whether it stands there until somebody has read it: what is large, what is their own concern, and what has waited for them. */
const stays = (t: Tale): boolean => t.w >= LARGE || !!session.theirs.of(t) || kept.has(t);
/** Whether it belongs on the page of another place, to be read there: whatever stays, and what is part of a story and is not to be seen there in any case. What a press has brought about is said at once. */
function belongsElsewhere(t: Tale): boolean {
  const { no, tales } = game.pastimes.get(t.p)!;
  return no > 0 && t.p !== shown && mine.isOpen(t.p) && !answers.has(t) && (stays(t) || (t.w >= STORY && !tales[t.kind]!.stays));
}
/** Whether it waits there until somebody comes, and is not said over what they are doing. What they can still help is said here first. */
const isElsewhere = (t: Tale): boolean => belongsElsewhere(t) && (helpAt(t) === undefined || kept.has(t));
/** What they have worked for is said where it has happened: to whoever is there or comes back in time, but for what a press or a look up asks for and what they can still help. */
const isForThere = (t: Tale): boolean => earned.has(t) && t.p !== shown && game.pastimes.get(t.p)!.no > 0 && !answers.has(t) && !whenever.has(t) && !helpOf(t);
/** What is still to be said here. */
const unsaid = () => waiting.filter((t) => !isElsewhere(t) && !isForThere(t));
/** Whether something waits there to be read. */
const waitsAt = (p: string): boolean => waiting.some((t) => t.p === p && isElsewhere(t));
/** Whether it is said in any case, however long that takes. */
const isDue = (t: Tale): boolean => t.w >= GRAVE || earned.has(t) || stays(t);
/** Where on its page something can still be done about it, for what is told as trouble. What only goes on, and is told again in passing, is none. */
const helpOf = (t: Tale) => (t.w >= GRAVE ? game.pastimes.get(t.p)!.tales[t.kind]?.help : undefined);
const helpAt = (t: Tale): string | undefined => helpOf(t)?.(session.life.pastimes[t.p]?.s, t.d);
/** What could be helped when it was told: it is not said any more once it cannot, or has been. */
const helpable = new WeakSet<Tale>();
/** The same of whatever was last told of another page. */
const helpIn = (p: string): string | undefined => troubles.flatMap((t) => (t.p === p ? helpAt(t) ?? [] : [])).at(-1);
/** To another page, and to where something can be done there, if that is why. */
function goTo(p: string, about = helpIn(p)) {
  // Whoever goes on somewhere else hears there of what is there.
  for (const t of [...waiting, ...onLines()]) if (t.p !== p && game.pastimes.get(t.p)!.no > 0) answers.delete(t);
  if (p !== shown) met.leaves();
  show(p, about);
  refresh();
}
/** To what there is to want there, by its key in `wantsOf`: whatever can be done about it is open. */
function leadTo(p: string, want: string) {
  const at = wantsOf(p, session.life.pastimes[p]!.s).all.find((x) => x.key === want)?.at;
  goTo(p, at);
  if (at !== undefined) return;
  const it = pages[p]!.decides?.(asNamed(game, session.life)).find((x) => x.want === want);
  if (it) return decide(p, it);
  // Where it lies behind something else that is opened first.
  fold.opens();
  let on: HTMLElement | undefined;
  for (let i = 0; i < 2; i++) {
    const next = [...stage.querySelectorAll<HTMLElement>(`[data-want~="${want}"]`)].findLast((x) => x !== on && x.checkVisibility());
    if (!next) break;
    next.click();
    on = next;
    instance?.draw(asNamed(game, session.life), performance.now());
  }
}
/** What is still to be said, and until when the last thing said needs the silence. */
const waiting: Tale[] = [];
let quiet = 0;
/** Until when what they have worked for is there to be read. Nothing new comes up beside it meanwhile, unless they press something. */
let theirMoment = 0;
const isTheirMoment = () => performance.now() < Math.min(quiet, theirMoment);
/** What was told and could not be read. */
const missed = new Missed();
/** Those of them that came of something that a hand had worked for. */
const earned = new WeakSet<Tale>();
/** What is said to whoever looks up, however long ago it was. */
const whenever = new WeakSet<Tale>();
/** Those that are the answer to a press. */
const answers = new WeakSet<Tale>();
/** The large line that stands there until somebody has read it. */
const lines = new Stack<{ tale?: Tale | undefined; el: HTMLElement; text: string; of: HTMLElement | false; ask: (() => void) | undefined; long: number; stands: Standing }>();
/** What those that stand there, or will again, tell of. */
const onLines = (): Tale[] => lines.all.flatMap((x) => x.tale ?? []);
/** Whether it stands there, or will again. */
const isStanding = (t: Tale): boolean => onLines().some((x) => isSame(x, t));
/** The last of those that was said. */
const unread = new Unread<{ text: string; long: number; of: HTMLElement | false; ask: (() => void) | undefined; until: number; tale?: Tale }>();
/** What was told of other pages that something can still be done about, until somebody has been there. */
let troubles: Tale[] = [];
/** What a line has to be worth to be left standing for a while. */
const GRAVE = 12;
/** Milliseconds for which the page on screen has to have been silent before another one says what is not grave, and between two such lines. */
const SILENT = 40_000;
/** Seconds after which what was not said is not news any more. It is in the Chronicle. */
const STALE = 60;
let lastSaid = -SILENT;
const affordsOf = onceFor(affordable);
/** Whether there are words for habits that are new, as that was when it was last looked at. */
let words: { life: Life; read: number | undefined; shown: string; fresh: boolean } | undefined;

function refresh() {
  const { life } = session;
  const open = opened(life);
  const latest = open.at(-1)!;
  if (latest !== newest) {
    newest = latest;
    // What has opened meanwhile is there when somebody gets up.
    if (resting()) from = latest;
    else show(latest);
  }
  if (!mine.isOpen(shown)) show(latest);
  tellHarm();
  tellEbb();
  tellRight();
  takeIn();
  tellAbout();
  met.tells();
  // What they have worked for goes before all that the page has to say of habits.
  if (!met.isQuiet && !unsaid().some((t) => answers.has(t) || earned.has(t) || comesOf.has(t))) for (const tell of [() => tellSpent(DEAR), tellVows, tellFirst, tellUndone]) tell();
  if (!met.isQuiet) tellPlenty();
  if (!met.isUp) speak();
  if (!met.isQuiet) for (const tell of [tellSpent, tellNames, tellKeeping]) tell();
  speaker.hear(life, shown, sheet.open);
  const spec = game.pastimes.get(shown)!;
  const doable = pages[shown]!.ownControls ? [] : game.offers(life, (p, key) => p === shown && !spec.deeds[key]!.slots);
  const rows = doable.map(({ key, args }) => {
    const deed = spec.deeds[key]!;
    return {
      key, args,
      called: life.heard.some((x) => x.key === `${shown}.${deed.answers}` && life.now - x.at < 7),
      say: sayDo(game, { p: shown, key, args }, life.pastimes[shown]!.s),
      // What it takes is read before it is gone, and how a hand feels about it after that.
      small: [deed.costs?.(life.pastimes[shown]!.s, args, game.look(life, shown)), !deed.light && sayFelt(life, shown, key, deed, isEmpty(game, life, shown, key))].filter(Boolean).join(', '),
    };
  });
  const laughs = mine.draw();
  root.toggleAttribute('data-laughs', laughs);
  /** Where one or two things can be done on a low screen the way to all that is on offer stands beside them, and has no row of its own. The first page has room for it, and there it is read for the first time. */
  const tells = () => {
    const low = LOW.matches && !fold.is;
    // A page may show some of what can be done in a place of its own, and hide it here.
    const n = low ? [...bar.children].filter((x) => [x, x.firstElementChild!].every((y) => getComputedStyle(y).display !== 'none')).length : 0;
    const beside = n > 0 && n < 3 && !laughs && mine.el.hidden && shown !== life.deal[0];
    root.classList.toggle('offers-beside', beside);
    root.classList.toggle('no-deeds', low && n === 0);
    offers.show(resting() ? [] : offered().map((o) => ({ ...o, hasty: hasty.some((want) => o.key === `${shown} ? ${want}`) })), shown, laughs || beside);
    fold.tell();
  };
  const look = pages[shown]!.describe(asNamed(game, life));
  cat.draw(game, life);
  // While a sheet is open nothing of that changes, and it takes long to go through all words.
  if (words?.life !== life || words.read !== session.read || words.shown !== shown) words = { life, read: session.read, shown, fresh: newWords(game, session, shown).length > 0 };
  const fresh = words.fresh && !met.isQuiet;
  const doors = [...open.filter((id) => mine.isOpen(id)), ...(hasRoom(life) ? [still.id] : [])];
  tellWaits(doors);
  // In the first minutes with somebody else's life nothing else calls for them.
  const isQuiet = met.isQuiet;
  const more = !isQuiet && affordsOf(life).some((x) => !wanted.includes(x));
  const eager = isEager(game, life);
  const print = JSON.stringify([isQuiet, knowsNames(session.said), fresh, more, eager, rows, doors.map((id) => [id, mine.leans(id)]), rows.map((r) => mine.leans(`${shown}.${r.key}`)), doors.filter(helpIn), doors.filter(waitsAt), caller?.p, shown, life.ennui, life.habits.length, cardsHeld(life), mind(life), look]);
  if (print === drawn) return tells();
  drawn = print;
  picture.textContent = look;
  mood.firstChild!.textContent = `Ennui ${life.ennui}`;
  mood.classList.toggle('fresh', more);
  mood.classList.toggle('counts', eager);
  mood.setAttribute('aria-label', `Ennui ${life.ennui}${more ? ', and something to want' : ''}${eager ? ', and what is new counts' : ''}`);
  mood.hidden = life.ennui === 0 && life.habits.length === 0;
  const isMissed = missed.isGrave && !isQuiet;
  if (chronicleButton.classList.toggle('fresh', isMissed) !== !!chronicleButton.firstElementChild) chronicleButton.replaceChildren('Chronicle', isMissed ? h('span', { class: 'unseen' }, ', something you may have missed') : '');
  habitsButton.hidden = life.habits.length === 0;
  habitsButton.classList.toggle('fresh', fresh);
  // How many there are, and nothing of their cards before there is hardly room for another one.
  const awake = life.habits.filter((x) => x.on).length;
  habitsButton.replaceChildren('Habits', h('span', { class: 'held' }, awake > 0 ? ` ${awake}${sayRoom(cardsHeld(life), mind(life))}` : ''), fresh ? h('span', { class: 'unseen' }, ', new words') : '');
  if (tabs.dataset.open !== doors.join(' ')) {
    tabs.dataset.open = doors.join(' ');
    tabs.replaceChildren(...(doors.length > 1 ? doors.map((id) => h('button', { 'data-p': id, onclick: () => { if (id === still.id) sitDown(); else if (id === shown) askName(id); else goTo(id); } }, game.pastimes.get(id)!.name, h('span', { class: 'unseen' }))) : []));
  }
  for (const tab of tabs.querySelectorAll<HTMLElement>('button')) {
    if (tab.dataset.p === shown) tab.setAttribute('aria-current', 'page');
    else tab.removeAttribute('aria-current');
    tab.classList.toggle('leans', mine.leans(tab.dataset.p!));
    const [calls, waits] = isQuiet ? [false, false] : [helpIn(tab.dataset.p!) !== undefined || tab.dataset.p === caller?.p, waitsAt(tab.dataset.p!)];
    // Whoever does not see the mark is told once that it has come.
    if (waits && !tab.classList.contains('calls')) callsAloud.textContent = `${game.pastimes.get(tab.dataset.p!)!.name}: something waits there to be read.`;
    tab.classList.toggle('calls', calls || waits);
    const answers = tab.dataset.p === shown && !!pages[shown]!.left && knowsNames(session.said);
    tab.classList.toggle('unfinished', answers && !isDone(life, shown));
    tab.querySelector('.unseen')!.textContent = answers ? ', press it to hear what is still open here' : calls ? ', where something can still be done' : waits ? ', where something waits to be read' : '';
  }
  const now = new Set(rows.map((r) => `${shown}.${r.key}`));
  for (const [id, { el }] of deeds) if (!now.has(id)) {
    el.remove();
    deeds.delete(id);
  }
  rows.forEach((r, i) => {
    const id = `${shown}.${r.key}`;
    let deed = deeds.get(id);
    if (!deed) {
      const [p, tired] = [shown, h('small', {})];
      // It may have gone at the very moment in which it is pressed, and then that is said.
      const button = h('button', { 'data-key': r.key, onclick: () => doDeed(p, r.key, (deeds.get(id) ?? r).args) }, '', tired);
      deeds.set(id, (deed = { el: h('div', { class: 'deed new' }, button), button, tired, args: r.args }));
    }
    const { el, button, tired } = deed;
    deed.args = r.args;
    if (button.firstChild!.textContent !== quoted(r.say)) button.firstChild!.textContent = quoted(r.say);
    tired.textContent = r.small;
    button.classList.toggle('called', r.called);
    button.classList.toggle('leans', mine.leans(id));
    button.setAttribute('aria-keyshortcuts', String(i + 1));
    if (bar.children[i] !== el) bar.insertBefore(el, bar.children[i] ?? null);
    // Up to three of them stand side by side, and more of them in two rows, in which an odd one is as high as both.
    button.classList.toggle('tall', rows.length > 3 && rows.length % 2 === 1 && i === rows.length - 1);
  });
  bar.dataset.n = String(rows.length);
  bar.dataset.rows = rows.length <= 3 ? '1' : '2';
  tells();
}

/** A phone whose browser keeps its bars. */
const LOW = matchMedia('(max-width: 40rem) and (max-height: 46rem)');
/** With less room than this for cards there is none for a habit that asks anything before it does something. */
const LEAST = 3;
/** What is on offer beside what there is to do, by and large the newest last: habits to be had, and what the rules of this life ask for, or the life before. */
function offered(): Offer[] {
  const { life } = session;
  const spec = game.pastimes.get(shown)!;
  const full = cardsHeld(life) >= mind(life) - 1;
  const all: Offer[] = Object.entries(spec.deeds).flatMap(([key, deed]) => {
    const cost = habitCost(life, `${shown}.${key}`, deed.tires);
    if (deed.handOnly || cost === Infinity) return [];
    // What cannot be paid for yet can be looked at and tried all the same, once somebody has a habit to know what that is.
    // One that has been laid to rest would do it, and is woken for nothing: whoever has just done that is not sold it again.
    const old = had(key);
    const short = cost > life.ennui && (!old || old.on);
    if (short && life.habits.length === 0) return [];
    // Nor is one offered to be woken that has just been found to do harm.
    if (old && !old.on && isKnownToHarm(game, session, old)) return [];
    const does = forming(life, spec, key);
    // Choosing among things is the view's business; growing sick of it is not.
    if (deed.slots ? does && has(does) : life.habits.some((x) => x.on && x.dos.some((d) => d.p === shown && d.key === key))) return [];
    // What stands right beside its button does not begin with the same words, where there are others for it. It stands there also while there is no such button, since what can be done for moments only is what a habit is good for.
    const say = deed.chore ? `Leave ${deed.chore} to habit` : `Never ${deed.say.replace(/( ?\{\w+\})+/g, ' …')} again`;
    // Of what there are many ways to do it says which one it would be.
    const it = forHabit({ cost, ...(short && { have: life.ennui }), ...(does && { cards: Array.from({ length: 1 + does.ifs.length }, (_, i) => sayCard(game, life, does, i)), ...(deed.slots && { name: nameOf(game.pastimes, does, life) }) }) });
    return [{ key: `${shown} ${key}${short ? ' yet' : ''}`, at: lastDone(`${shown}.${key}`), p: shown, say, ...(old && !old.on ? { note: `“${nameIn(game, life, old)}” would, and is resting` } : full ? { note: 'there is no room for the habit' } : it), ...(short && { later: true as const, odd: 'later' }), go: () => form(key) }];
  }).sort((a, b) => a.at - b.at).map(({ at: _, ...x }) => x);
  for (const x of life.pastimes[shown] ? pages[shown]!.decides?.(asNamed(game, life)) ?? [] : [])
    all.push({ key: `${shown} ? ${x.want}`, p: shown, say: x.say, note: x.note, goal: isGoal(life, shown, x.want), ...(x.fresh && !isKnownWay(`${shown} ? ${x.want}`) && { fresh: x.fresh }), ...(x.first && { first: true as const }), go: () => {
      const name = `${shown} ? ${x.want}`;
      if (x.fresh && !isKnownWay(name)) session.saying(`way ${name}`);
      if (x.once) doDeed(shown, x.deed, { ...x.choices[0]!.args });
      else decide(shown, x);
    } });
  // With no room for another habit there is something to save for all the same.
  const often = cardsHeld(life) + LEAST > mind(life) && natural(life);
  if (often) all.push({ key: ` nature ${often.id}`, p: '', say: 'Stop noticing a habit', note: `“${nameIn(game, life, often)}” would take no room: for ${natureCost(life)} ennui`, go: () => showNature(often) });
  all.push(...mine.offer(), ...nights.offer());
  // What there may be several of, one after another, is another offer for each.
  const ask = (key: string, say: string, note: string, go: () => void, p = '') => all.push({ key: ` ${key} ${note}`, p, say, note, go });
  const can = (p: string, key: string) => life.pastimes[p] && game.offers(life, (x, k) => x === p && k === key).length > 0;
  const latest = opened(life).at(-1);
  if (isOver(life) && shown === latest) ask('over', 'Look back on this life', 'it goes on until you end it', () => showEnd(), shown);
  if (shown === latest && can('past', 'go')) ask('go', 'Go on without this', 'you know how it ends', () => doDeed('past', 'go', {}), shown);
  if (session.ended) ask('back', 'Take it back', 'the life before is still warm', () => { session.takeBack(); renew(); });
  const [sad, ...more] = unthanked(life);
  // It is one offer however many they are, and no news when another of them joins in.
  if (sad) all.push({
    key: ' thank', p: '', say: 'Say thank you', note: `to “${nameIn(game, life, sad)}”${more.length > 0 ? ` and ${more.length === 1 ? 'one other' : `${more.length} others`}` : ''}`,
    go: () => (more.length > 0 ? showThanks() : doDeed('thanks', 'thank', { whom: `h${sad.id}` })),
  });
  // How long they wait still changes while they stand there, and it is one offer all the same.
  if (crowd(life).length > 0) all.push({ key: ' crowd', p: '', say: 'See who has come', note: `one of your old habits can stay. ${sayLeaves(life)}`, go: () => showDoor('section') });
  const names = callers(life).map((c) => `“${titleOf(game.pastimes, c.draft)}”`).join(', ');
  if (names) all.push({ key: ` door ${names}`, p: '', say: 'See who is at the door', note: `${names}. ${sayLeaves(life)}`, go: () => showDoor('article') });
  // One that has only ever been called says so where it is meant to work, until somebody has asked it why.
  for (const x of life.habits) if (placeOf(x) === shown && inVain(life, x, session) && !heardOut.has(`${x.id} ${x.made}`))
    all.push({ key: ` vain ${x.id}`, p: shown, say: `See what is in the way of “${nameIn(game, life, x)}”`, note: sayInVain(session, x), go: () => showHurdle(x) });
  // That a habit can be asked why is come upon with the first one that somebody would like to ask.
  const wonder = (session.said.why ?? 0) < KNOWN && life.habits.findLast((x) => placeOf(x) === shown && oddly(game, life, x));
  // It is one offer whichever it is about, and keeps its place where that is now one and now another.
  if (wonder) all.push({ key: ' why', p: shown, say: 'Ask it why', note: `${oddly(game, life, wonder)}: “${nameIn(game, life, wonder)}”`, asks: true, go: () => showWhy(wonder) });
  if (can('echo', 'still')) ask('still', 'Hold your hand still', `in this life whatever it does, it does again a little later. This is next: ${nameOf(game.pastimes, { when: coming(life)!, dos: [coming(life)!] }, life)}`, () => doDeed('echo', 'still', {}));
  return all;
}

/** What can be decided on a page: each choice with what would come of it, and with what it takes, if it takes anything. */
function decide(p: string, { deed, say, lead, choices, put }: Decision) {
  session.catchUp();
  const { life } = session;
  const spec = game.pastimes.get(p)!.deeds[deed]!;
  const [s, ctx] = [life.pastimes[p]!.s, game.look(life, p)];
  const price = (args: Args) => Number.parseInt(spec.costs?.(s, args, ctx) ?? '0', 10);
  const named = ({ args, say: what }: Decision['choices'][number]) => (price(args) > 0 ? `${what} (${price(args)} ennui)` : what);
  const all = choices.map((x) => price(x.args));
  const note = h('p', { class: 'note', role: 'status' }, sayChosen(all, life.ennui));
  const press = (key: string, args: Args) => () => { doDeed(p, key, { ...args }); sheet.close(); };
  open(say, h('div', {}, h('p', {}, lead),
    // What only a hand can do cannot be taken back, so the press that chooses it is not yet the one that does it.
    h('div', { class: 'on-offer' }, ...(spec.handOnly ? forLife(choices.map((x, i) => ({ value: String(i), say: named(x), then: x.note, not: !spec.can(s, x.args, ctx) })), 'wide', (i) => press(deed, choices[Number(i)]!.args)(), false, (i) => { note.textContent = sayChosen(all, life.ennui, all[Number(i)]); })
      : choices.map((x) => h('button', { class: 'wide', disabled: !spec.can(s, x.args, ctx), onclick: press(deed, x.args) }, h('span', {}, named(x)), h('small', {}, x.note))))),
    all.some((n) => n > 0) && note,
    h('div', { class: 'row' }, put && h('button', { onclick: press(put.deed, put.args) }, put.say), h('button', { onclick: () => sheet.close() }, 'Not now'))));
}

/** What becomes of a habit that nobody notices any more, for whoever has no room for another. */
function showNature(x: Habit) {
  const { life } = session;
  const cost = natureCost(life);
  open('Second nature', h('div', {},
    h('p', {}, `“${nameIn(game, life, x)}” has done this ${x.done} times. You could stop noticing it: it would go on, and take no room in your mind.`),
    cards(game, life, x),
    h('p', { class: 'note' }, `Nobody can change what they do not notice. It can be broken like any other habit, if there is room for it then.${life.ennui < cost ? ` It takes ${cost} ennui, and you have ${life.ennui}.` : isDear(cost, life.ennui) ? ` ${sayLeft(cost, life.ennui)}` : ''}`),
    h('div', { class: 'row' },
      h('button', { class: 'main', disabled: life.ennui < cost, onclick: () => { session.send({ do: 'nature', id: x.id, on: true }); sheet.close(); } }, `So be it (${cost} ennui)`),
      h('button', { onclick: () => sheet.close() }, 'Not yet'))));
}

/** What a habit was last called for, and what became of it. */
function showWhy(x: Habit) {
  session.knows('why');
  const { life } = session;
  const said = why(game, life, x, (at) => session.why.at(x.id, at));
  said.open = true;
  said.querySelector('summary')!.textContent = 'The last times it was called';
  open(`“${nameIn(game, life, x)}”`, h('div', {}, cards(game, life, x, x.calls.at(-1)?.card || -1), said,
    h('div', { class: 'row' },
      h('button', { class: 'main', onclick: () => edit(x, x.calls.at(-1)?.card || -1, () => sheet.close()) }, 'Rewrite it'),
      h('button', { onclick: () => sheet.close() }, 'Leave it as it is')),
    h('p', { class: 'note' }, 'Every habit can be asked. It stands with each of them, on the page of habits.')));
}

/** Habits that have said, as they are written now, that they do nothing. */
const heardOut = new Set<string>();
function showHurdle(x: Habit) {
  heardOut.add(`${x.id} ${x.made}`);
  const { life } = session;
  open('Called in vain', h('div', {},
    h('p', {}, `“${nameIn(game, life, x)}” was ${sayInVain(session, x)}.`),
    cards(game, life, x, hurdle(x) || -1),
    h('p', {}, sayHurdle(game, session, x)),
    h('div', { class: 'row' },
      h('button', { class: 'main', onclick: () => edit(x, hurdle(x) || -1, () => sheet.close()) }, 'Rewrite it'),
      h('button', { onclick: () => { session.send({ do: 'rest', id: x.id, on: false }); sheet.close(); } }, 'Let it rest'),
      h('button', { onclick: () => sheet.close() }, 'Leave it as it is'))));
}

/** One that something is to be done about: what that is, its cards, what was asked of it in the last night, and the keys for it. */
function showVerdict(x: Habit, back: () => void) {
  const { life } = session;
  const v = verdictOf(game, session, x);
  if (!v) return back();
  const key = (say: string, input: Input, main = false) => h('button', { class: main ? 'main' : undefined, onclick: () => { session.send(input); back(); refresh(); } }, say);
  const [book, at] = [bookOf(session), v.way?.at ?? (v.word === 'redo' && hurdle(x) || -1)];
  const [then, asked] = [book?.habits.find((y) => y.id === x.id && y.on), book?.asked.get(x.id)];
  open(`“${nameIn(game, life, x)}”`, h('div', { class: `to-do${isBad(v) ? ' harm' : ''}` },
    h('p', {}, h('b', { class: 'worth-number' }, numberOf(game, v)), sayVerdict(game, life, x, v, 2)),
    cards(game, life, x, at),
    then && asked && h('p', { class: 'note' }, sayAsked(game, life, then, asked, book!.why)),
    ...crossed(v).flatMap((id) => { const other = life.habits.find((y) => y.id === id); return other ? [h('button', { class: 'wide', onclick: () => showVerdict(other, () => showVerdict(x, back)) }, `Look at “${nameIn(game, life, other)}”`)] : []; }),
    h('div', { class: 'row foot' },
      v.way && (v.way.child ? canLet(game, life, x.id) ? key('Let it have its way', { do: 'deed', p: 'children', key: 'let', args: { which: `h${x.id}` } }, true) : h('span', { class: 'note' }, NO_ROOM) : h('button', { class: 'main', onclick: () => edit(x, at, back, back, undefined, undefined, v.way!.draft) }, 'Try it like that')),
      h('button', { class: v.word === 'redo' && 'main', onclick: () => edit(x, at, back, back) }, 'Rewrite it'),
      key('Let it rest', { do: 'rest', id: x.id, on: false }, v.word === 'rest'),
      h('button', { onclick: back }, 'Leave it as it is'))));
}

/** What could be had the last time that somebody looked at what there is to want. */
let wanted: readonly string[] = [];
function showEnnui() {
  session.catchUp();
  wanted = affordable(session.life);
  // Whoever has read what there is need not be told of it.
  for (const key of news(game, session)) session.saying(key);
  open('Ennui', ennuiSheet(game, session, shown, (p, want) => { sheet.close(); if (want === undefined) goTo(p); else leadTo(p, want); }, refresh, (x) => (isOpen(session.life, x) ? edit(x, -1, showEnnui) : showTook(x)), (x) => edit(x, -1, showEnnui), nights.worth()));
}
/** What a habit took of it, and what there is to do about that. */
function showTook({ id }: Habit) {
  const x = session.life.habits.find((y) => y.id === id);
  if (!x) return showEnnui();
  const redraw = () => showTook(x);
  open(`“${nameIn(game, session.life, x)}”`, tookSheet(game, session, x, { edit: (card) => edit(x, card, redraw), close: () => sheet.close(), redraw, lead: (p, want) => { sheet.close(); leadTo(p, want); } }));
}

/** When a hand last did it. */
const lastDone = (key: string): number => session.life.watched[key]?.at(-1)?.at ?? 0;

/** A line about something else than what is on screen says what it is about. */
function whose() {
  for (const el of voice.querySelectorAll<HTMLElement>('small')) el.hidden = el.dataset.of === shown;
}

/** A line in the words of its pastime. In one about somewhere else, people are introduced who have not been `met`. */
const sayHere = (tale: Tale, met?: Set<string>): string =>
  (tale.p === shown || game.pastimes.get(tale.p)!.no < 0 ? sayTale(tale, game.pastimes) : introduced(tale, sayTale(tale, game.pastimes), met));

/** What has been told after this. */
function since(tale: Tale | undefined): Tale[] {
  const { lately } = session.life;
  // Of two of a kind in one moment it is the very one that was said.
  const at = tale ? lately.lastIndexOf(tale) : -1;
  return lately.slice(at >= 0 || !tale ? at + 1 : lately.findIndex((t) => t.at === tale.at && t.kind === tale.kind) + 1);
}

const heardOf = new Spoken();
/** In its own words, whoever is named in it. */
const inWords = (t: Tale) => sayTale(t, game.pastimes);
/** Takes in what has been told since, and gives back what there is to say of it. */
function takeIn(): Tale[] {
  // What was told last before the game was closed may wait already.
  const news = met.hears(since(spoken)).filter((t) => !isStanding(t) && !waiting.some((x) => isSame(x, t)));
  if (news.length > 0) troubles = [...troubles, ...news.filter((t) => t.p !== shown)].filter((t) => helpAt(t) !== undefined);
  spoken = session.life.lately.at(-1) ?? spoken;
  const all = news.flatMap(hear);
  for (const t of all) {
    if (helpAt(t) !== undefined) helpable.add(t);
    // What a hand has kept from happening is an answer to it.
    if (t.p === 'foretold' && t.kind === 'crossed') answers.add(t);
    // How something has ended that they took part in, or what they had worked for here, is the next thing that they read: talk gives way to it.
    if (brief && (session.theirs.of(t)?.out || (earned.has(t) && t.p === shown))) quiet = 0;
    // A press is answered on its page before anything of another one is said, or goes on being said. So is whatever is part of a story there.
    if (answersPress(t, { on: actedOn, at: shown, ago: performance.now() - acted })) {
      comesOf.add(t);
      if (t.w >= STORY) answers.add(t);
    }
    if (aside && t.p === shown && (comesOf.has(t) || t.w >= STORY)) quiet = 0;
  }
  waiting.push(...all);
  return all;
}
/** Whether what it tells of was there to be seen, or was asked, or was so, and is not any more. */
function isPast(t: Tale): boolean {
  const place = session.life.pastimes[t.p];
  return !!place && isNoMore(t, game.pastimes.get(t.p)!, place.s);
}
/** What came of something that they had set going they hear of in any case, however often the page is closed over it. */
function tellUnread() {
  session.theirs.wakes(lastNight(session.life)?.from ?? -1);
  waiting.push(...session.theirs.unread.filter((t) => !isStanding(t) && !waiting.some((x) => isSame(x, t))).flatMap(hear));
}
/** Whether it is from before the last night. */
const isOld = (t: Pick<Tale, 'at'>): boolean => t.at <= (lastNight(session.life)?.from ?? -1);
/** It has been read, and nobody is told of it once more. */
function hasBeenRead(t: Tale) {
  session.theirs.reads(t);
  kept.reads(t);
}
/** Somebody has come to this page. What stands there of another place goes back to that, if they have not read it, and what has waited here has its turn at once. */
function arrives() {
  const now = performance.now();
  inSight();
  const gone = lines.takes(({ tale }) => !!tale && belongsElsewhere(tale));
  for (const { tale, el, text, stands } of gone) {
    el.remove();
    // What is from before the last night greets once, and is in the Chronicle for whoever went past it.
    if (stands.read || isOld(tale!)) {
      hasBeenRead(tale!);
      if (!stands.read) misses(tale!);
      continue;
    }
    kept.keeps(tale!, { text, stands });
    waiting.push(tale!);
  }
  if (gone.length > 0) lines.top?.stands.passes(now, false);
  // The same goes for a line that they have not had the time to read.
  const read = !!brief && hasRead(now - brief.until + brief.long, brief.long);
  if (brief && read) kept.reads(brief.tale);
  if (brief && now < brief.until && belongsElsewhere(brief.tale)) {
    if (!read) {
      kept.keeps(brief.tale, { text: brief.text, stands: new Standing(now, readingTime(brief.text.length, true), seen.ms) });
      waiting.push(brief.tale);
    }
    brief = undefined;
    quiet = 0;
    hush();
  }
  if (gone.length === 0 && !waiting.some((t) => t.p === shown && kept.has(t))) return;
  quiet = 0;
  hush();
}
/** Whether it has waited for so long that it is no news any more. What came of something that they had set going they hear of whenever that is. */
const isGone = (t: Tale): boolean => !whenever.has(t) && !kept.has(t) && !session.theirs.of(t)?.out && isStale(session.life.now - t.at, game.pastimes.get(t.p)!.tales[t.kind]!, stays(t));
/** Whether what the lines on the page say is so still, for those of which that can change, and until when each has had the time that it takes to read. */
const truths = new WeakMap<Element, { so(): boolean; until: number }>();
/** When a hand has last done something: what it has seen to is gone at once. */
let acted = -Infinity;
/** On which page that was. */
let actedOn = '';
/** What came of the last press a moment after it. */
const comesOf = new WeakSet<Tale>();
/** Whether the line that is being said is about something else than the page that they are on. */
let aside = false;
/** What has been done is not said to be still open, nor what is over to go on. */
function takesBack() {
  const now = performance.now();
  lines.takes((x) => x !== lines.top && truths.get(x.el)?.so() === false);
  for (const el of [...voice.children] as HTMLElement[]) {
    const truth = truths.get(el);
    if (!truth || (now < truth.until && now - acted > 1000) || truth.so()) continue;
    if (el === voice.lastElementChild) quiet = Math.min(quiet, now);
    if (brief?.text === el.dataset.text) brief = undefined;
    if (lines.top?.el === el) uncovers(el);
    else el.remove();
    fitVoice();
  }
}
/** They are for the Chronicle, but for what the morning has told. */
const misses = (...some: readonly Tale[]) => missed.add(...some.filter((t) => !isOfMorning(t, session.night()?.to)));
/** Only these are said yet. The others are in the Chronicle. */
function leaves(some: readonly Tale[]) {
  misses(...waiting.filter((t) => !some.includes(t)));
  waiting.splice(0, waiting.length, ...some);
}
function speak() {
  takeIn();
  takesBack();
  // Of an absence the morning tells.
  if (session.away === 0) for (const t of [...waiting]) {
    if (!isElsewhere(t) || kept.takes(t, () => heardOf.knows(t, game.pastimes.get(t.p)!.tales[t.kind]!, inWords))) continue;
    waiting.splice(waiting.indexOf(t), 1);
    session.theirs.reads(t);
  }
  // In the first minutes with somebody else's life they hear of the page that is before them, and the rest is in the Chronicle.
  if (met.isQuiet) waiting.splice(0, waiting.length, ...waiting.filter((t) => t.p === shown || (answers.has(t) && t.p !== 'foretold') || isElsewhere(t)));
  // What rewrites the rules is nowhere, and so it is here.
  const here = (t: Tale) => t.p === shown || (!resting() && game.pastimes.get(t.p)!.no < 0);
  // What is not so any more is not said, and what nobody can do anything about any more is no news on another page.
  const isOld = (t: Tale) => isPast(t) || isGone(t) || ((t.w < GRAVE || isForThere(t)) && !stays(t) && session.life.now - t.at > STALE) || (((!here(t) && !belongsElsewhere(t)) || helpable.has(t)) && !!helpOf(t) && helpAt(t) === undefined);
  waiting.splice(0, waiting.length, ...waiting.filter((t) => {
    // What is not so any more, or has been seen to, is no loss. What is over only since somebody in it has died meanwhile has been so all the same.
    const isLoss = !isPast(t) || (kept.has(t) && performance.now() - acted > 1000 && !asksItself(game.pastimes.get(t.p)!.tales[t.kind]!));
    if (isLoss && isOld(t) && !helpOf(t)) misses(t);
    return !isOld(t);
  }));
  // With too much to say, it leaves out what matters least, and what is not on screen first.
  const worth = (t: Tale) => t.w + (here(t) || helpOf(t) ? GRAVE : 0) + (earned.has(t) ? 2 * GRAVE : 0);
  leaves(atMost(enough(waiting, (t) => stays(t) || isElsewhere(t) || isForThere(t), worth), isElsewhere, (t) => t.w + (session.theirs.of(t) ? GRAVE : 0)));
  session.waits = [...lines.all.flatMap(({ tale: t, stands }) => (t && !stands.read && !isOld(t) ? [t] : [])), ...waiting.filter(stays)].map((t) => (session.theirs.of(t) && t.w < LARGE ? { ...t, w: LARGE } : t));
  inSight();
  // One thing at a time, each for as long as it takes to read.
  if (sheet.open || pressing || performance.now() < quiet) return;
  // Whatever was said beside it has had its time.
  if (lines.top && !resting() && voice.lastElementChild !== lines.top.el) hush();
  // What is on screen is spoken of first, but for what somebody has worked for and what they can still help. The rest is spoken of when it is grave, or when there has been nothing else for a while.
  const atOnce = (t: Tale) => answers.has(t) || !!session.theirs.of(t)?.out;
  const turn = (t: Tale) => ((resting() && !here(t)) || isElsewhere(t) || isForThere(t) || (met.isBusy && stays(t) && !answers.has(t)) ? Infinity
    // It may take the place of a large thing, which is there again after it. Two that have come of one press, or that nobody has pressed for, are one after the other.
    : atOnce(t) && !(stays(t) && lines.top && ((lines.under && !answers.has(t)) || (lines.top.tale && atOnce(lines.top.tale)))) ? AT_ONCE
    // One large thing after the other, and until there has been time to read it only what answers a press is said beside it.
    : lines.top && !resting() && (stays(t) || !(lines.top.stands.rested || answers.has(t) || earned.has(t) || comesOf.has(t))) ? Infinity
    : turnOf({ large: stays(t), earned: earned.has(t), answers: comesOf.has(t), help: !here(t) && !!helpOf(t), here: here(t), grave: t.w >= GRAVE, silent: performance.now() - lastSaid >= SILENT }));
  const { next: tale, rest = [] } = nextOf(waiting, turn, isDue) ?? {};
  if (!tale) return;
  leaves([tale, ...rest]);
  waiting.splice(waiting.indexOf(tale), 1);
  const theirs = session.theirs.of(tale);
  const by = (theirs?.by !== undefined || tale.p === RIGHT) && session.life.habits.find((x) => x.id === (theirs?.by ?? tale.h));
  // Whom they have to do with themselves nobody introduces to them.
  const spec = game.pastimes.get(tale.p)!.tales[tale.kind]!;
  const written = heardOf.comes(tale, spec, inWords);
  // It has been heard only as far as they had read it.
  const was = kept.begun(tale);
  const as = was ? tale : written !== undefined ? (tale.w >= GRAVE || answers.has(tale) ? tale : undefined) : heardOf.fresh(tale, spec, inWords) ?? ((answers.has(tale) && tale.p !== 'foretold') || theirs?.out ? tale : undefined);
  // Whoever has heard that in these words this evening knows it. Only a press has an answer each time, also where that comes later, and what is crossed out is none that has to be said.
  if (!as) return session.theirs.reads(tale);
  const plain = written ?? tellers.aloud(tale, theirs ? inWords(as) : sayHere(as));
  const told = byName(tale, plain);
  const more = by && tale.p !== RIGHT ? sayFor(`“${nameIn(game, session.life, by)}”`) : remind(tale, theirs?.want);
  const text = was?.text ?? (told && more ? `${told} ${more}` : told);
  if (!text || [...voice.children].some((x) => (x as HTMLElement).dataset.text === text)) return;
  heardOf.says(tale, inWords, session.life.now, as);
  missed.reads(tale);
  // What rewrites the rules is nowhere, and is not said to be anywhere.
  const { name, no } = game.pastimes.get(tale.p)!;
  const [mine, leads] = [earned.has(tale), !here(tale) && helpOf(tale)];
  const age = session.life.now - tale.at;
  // Whose place it is goes without saying there, and that it was a while ago does not.
  const of = h('span', {}, no > 0 && h('small', { 'data-of': tale.p }, `${name}: `), isLate(age, spec) && h('small', {}, `${sayTime(age)} ago: `));
  const long = readingTime(text.length, mine, tale.w);
  const ask = tale.p === 'foretold' ? undefined : theirs?.want !== undefined ? () => leadTo(tale.p, theirs.want!) : by ? () => edit(by, -1, () => sheet.close())
    : leads ? () => goTo(tale.p, helpAt(tale)) : matterFor(session, tale) ? () => askAbout(tale) : ofHabit(tale, plain);
  if (leads && belongsElsewhere(tale)) {
    // It goes by here, and waits there, but for whoever has gone there by it.
    aloud(text, long, of, () => { waiting.splice(0, waiting.length, ...waiting.filter((t) => t !== tale)); session.theirs.reads(tale); (ask || (() => goTo(tale.p)))(); }, mine);
    kept.keeps(tale, { text: theirs ? text : inWords(as), stands: new Standing(performance.now(), readingTime(text.length, true), seen.ms) });
    waiting.push(tale);
  } else if (stays(tale)) stand(text, of, ask || undefined, tale, was?.stands);
  else aloud(text, long, of, ask || undefined, mine, answers.has(tale) ? undefined : tale);
  aside = !here(tale);
  if (tale.p === TASKS && tale.kind === 'agreed') { voice.lastElementChild!.append(goodShoes()); fitVoice(); }
  if (tale.p === 'foretold') crossesOut(voice.lastElementChild as HTMLElement, String(as.d.text), tale.kind === 'crossed');
  if (mine) theirMoment = quiet;
  const want = theirs?.want;
  truths.set(voice.lastElementChild!, { until: performance.now() + long, so: () => !isPast(tale) && !(helpable.has(tale) && helpAt(tale) === undefined) && (want === undefined || wantsOf(tale.p, session.life.pastimes[tale.p]?.s).all.some((x) => x.key === want)) });
  // It takes the place of the next thing that would have been said of another page, or there would be more to read.
  if (leads) lastSaid += SILENT;
  // An absence makes no sound, and what has just happened is heard before it is written down.
  if (tale.w >= GRAVE && session.away === 0) speaker.say(own.said, 0.8);
}
/** What does not happen any more is struck out in the line that says so, and beside it is the way to who does that. What is still to come leads there as well, for whoever has never asked. */
function crossesOut(line: HTMLElement, words: string, isOut: boolean) {
  const all = quoted(`“${words}”`);
  const text = [...line.childNodes].find((x) => x instanceof Text && x.data.includes(all)) as Text | undefined;
  if (text && isOut) {
    const out = text.splitText(text.data.indexOf(all));
    out.splitText(all.length);
    out.replaceWith(h('s', {}, all));
  }
  voice.querySelector('.who-writes')?.remove();
  if (isOut || !session.said.foretold) line.append(' ', h('button', { class: 'ask who-writes', onclick: () => showForetold() }, isOut ? 'Who crosses things out?' : 'Who writes that?'));
  fitVoice();
}
/** A line that speaks of a habit, and does not say which, leads to it. */
function ofHabit({ h: id }: Tale, text: string): (() => void) | undefined {
  const x = id > 0 && /\bhabits?\b/.test(text) && session.life.habits.find((y) => y.id === id);
  return x ? () => edit(x, -1, () => sheet.close()) : undefined;
}
/** The same line with the name of the habit, where it says that one has done something: a pastime knows none by name. */
function byName({ h: id, at }: Tale, text: string): string {
  // What it was called then is not known any more once it has been rewritten, and then it is only a habit.
  const x = id > 0 && session.life.habits.find((y) => y.id === id && y.made <= at);
  return x ? withName(text, `“${nameIn(game, session.life, x)}”`) : text;
}
/** A habit of theirs has done for the first time what they have written it for. The line leads to it. */
function tellFirst() {
  const { theirs, life } = session;
  if (theirs.first.length === 0 || sheet.open || session.away > 0 || pressing || resting() || lines.top || performance.now() < quiet || !voice.checkVisibility()) return;
  const { first } = theirs;
  const all = first.flatMap(({ id }) => life.habits.find((x) => x.id === id) ?? []);
  theirs.first = [];
  const [one] = all;
  if (one) stand(quoted(sayFirst(all.map((x) => `“${nameIn(game, life, x)}”`), { id: one.id, anew: first.some((x) => x.anew) })), false, all.length > 1 ? () => { foldUp(); showHabits(); } : () => edit(one, -1, () => sheet.close()));
}
/** Whether something of its own can stand there at this moment: also over what has stood there for as long as it takes to read, which is back after it, unless that lies over something itself. With `over` it takes the place of that. */
const mayStand = (over = false): boolean => !sheet.open && session.away === 0 && !pressing && !resting() && (!lines.top || ((over || !lines.under) && lines.top.stands.rested)) && performance.now() >= quiet && voice.checkVisibility();
/** A night that they had solved for somebody is not any more: that and why stands there once, until it has been read, and leads to it. */
function tellUndone() {
  if (resting() || session.away > 0 || sheet.open) return;
  nights.watch(() => !sheet.open);
  const { news } = nights;
  if (!news || !mayStand()) return;
  stand(quoted(news), false, () => nights.show());
  nights.told();
}
/** What a habit has promised is said as it does so, on whatever page somebody is, and stands there until it has been read. The line leads to the habit, which can be laid to rest there. */
function tellVows() {
  const { vows, life } = session;
  const [vow] = vows;
  if (!vow || !mayStand()) return;
  vows.shift();
  const { text, of } = sayVow(game, life, vow);
  const { told } = vow;
  if (told) waiting.splice(0, waiting.length, ...waiting.filter((t) => t.at !== told.at || t.p !== told.p || t.kind !== told.kind));
  stand(quoted(text), false, () => (of ? showTook(of) : showEnnui()));
}
/** What somebody has said that they would do, as far as they have been reminded of it since it can be done. */
const reminded = new Set<string>();
/** With the first thing that is told of whomever it is about once something can be done, that is said as well: a line about a death does not know what had been promised. */
function remind(tale: Tale, key: string | undefined): string {
  const want = key !== undefined && wantsOf(tale.p, session.life.pastimes[tale.p]!.s).all.find((x) => x.key === key);
  if (!want || !want.say || want.at !== undefined || want.say.startsWith('to ') || reminded.has(want.say)) return '';
  reminded.add(want.say);
  return helpOf(tale) ? '' : `There is still ${want.say}.`;
}
/** Something is said that stands there alone until it has been read, and is there still after whatever is said beside it. What stood there before comes back once it has. */
function stand(text: string, of: HTMLElement | false, ask: (() => void) | undefined, tale?: Tale, stands = new Standing(performance.now(), readingTime(text.length, true), seen.ms)) {
  // That a habit was right asks nothing of anybody: it is not told a second time after this, and can be had back.
  if (lines.top?.tale?.p === RIGHT) letGo();
  const long = readingTime(text.length, true);
  stands.passes(performance.now(), false);
  voice.replaceChildren();
  // A press is as good as having read it.
  const goes = (e?: Event) => {
    // What was said before it is had back beside it.
    if ((e?.target as Element | undefined)?.closest('.before-that')) return;
    letGo();
    ask?.();
  };
  const el = aloud(text, long, of, ask && (() => goes()));
  el.classList.add('large');
  if (!el.querySelector('.ask')) el.addEventListener('click', goes);
  lines.puts({ tale, el, text, of, ask, long, stands });
  fitVoice();
}
/** For how long it could be seen. */
function inSight() {
  const { top } = lines;
  top?.stands.passes(performance.now(), !sheet.open && !document.hidden && top.el.isConnected && top.el.checkVisibility());
  if (top?.tale && (top.stands.rested || isOld(top.tale))) session.theirs.stands(top.tale);
}
/** The large line is over. What it had stood over is in its place again, and whatever has been said beside it stays there. */
function uncovers(el: HTMLElement) {
  const under = lines.goes(performance.now());
  if (!under) return el.remove();
  if (el.isConnected) el.replaceWith(under.el);
  else if (!resting()) voice.prepend(under.el);
}
/** It has been read. For a while it can be had back beside whatever is said next. */
function letGo() {
  if (!lines.top) return;
  const { tale, el, text, of, ask, long } = lines.top;
  if (tale) hasBeenRead(tale);
  if (voice.lastElementChild === el) quiet = 0;
  uncovers(el);
  unread.said({ text, long, of, ask, until: performance.now() });
  fitVoice();
}
/** That a word is enough is no news to whoever has just said it, and what comes of that is to be seen. */
function isSaid() {
  const { p, kind, d } = lines.top?.tale ?? {};
  if (p === HEART && kind === 'word' && linesOf(heartOf(session.life)).some(([, l]) => l.word === d?.word && l.said >= 0)) letGo();
}
/** It is of another day, or of another life. */
function forgets() {
  lines.top?.el.remove();
  lines.forget();
}
/** Nothing that was said is there any more, but for what is large and has not been read. */
function hush() {
  for (const x of [...voice.children]) if (x !== lines.top?.el) x.remove();
  if (lines.top && !lines.top.el.isConnected) voice.append(lines.top.el);
  fitVoice();
}
/** What somebody has worked for is said once more, for whoever has looked up too late. */
function sayAgain(was: NonNullable<ReturnType<typeof unread.beside>>) {
  unread.back(was, performance.now());
  if (was.tale) missed.reads(was.tale);
  hush();
  aloud(was.text, was.long, was.of, was.ask);
  aside = false;
}

/** Whoever presses a line that says what has just gone wrong wants to know what would have stopped it. */
function askAbout(tale: Tale) {
  session.catchUp();
  const matter = matterFor(session, tale);
  const habit = session.life.habits.find((x) => x.id === tale.h);
  // It was too long ago.
  if (!matter || !habit) return showStory();
  edit(habit, habit.made > tale.at ? -1 : tale.card, () => sheet.close(), undefined, matter);
}

/** The line that was said last, where it is one that somebody would be sorry to have missed: whoever goes on before they can have read it can have it back. */
let brief: (Parameters<typeof unread.said>[0] & { tale: Tale }) | undefined;
/** Puts a line on the page, and lets it have the silence for as long as it takes to read. One that somebody has worked for (`mine`) can be had back after that, and one that is worth it if it was cut short. `tale` is what it tells, where it is no answer to a press. */
function aloud(text: string, long: number, of: HTMLElement | false = false, ask?: () => void, mine = false, tale?: Tale): HTMLElement {
  if (brief && performance.now() < brief.until) {
    if (brief.tale.w >= EARNED) unread.said(brief);
    misses(brief.tale);
  } else if (brief) kept.reads(brief.tale);
  brief = undefined;
  const line = h('p', { style: `--said: ${Math.max(STANDS, long + 1000)}ms`, 'data-text': text }, ...(ask ? [h('button', { class: 'ask', onclick: ask }, of, text)] : [of, text]));
  voice.querySelector('.before-that')?.remove();
  const was = unread.beside(performance.now(), mine);
  if (was) line.append(' ', h('button', { class: 'before-that', 'aria-label': 'Hear again what was said before that', onclick: () => sayAgain(was) }, 'And before that?'));
  voice.append(line);
  whose();
  aside = true;
  quiet = performance.now() + long;
  lastSaid = quiet;
  const said = { text, long, of, ask, until: quiet };
  if (mine) unread.said(said);
  else if (tale) brief = { ...said, tale };
  while (voice.childElementCount > 3) [...voice.children].find((x) => x !== lines.top?.el)!.remove();
  fitVoice();
  return line;
}
/** A long line is read alone, and one before the last is there only where all of it can be read. */
function fitVoice() {
  const all = [...voice.children] as HTMLElement[];
  for (const el of all) el.classList.remove('cut');
  const { length } = all.at(-1)?.textContent ?? '';
  voice.classList.toggle('long', length > 130);
  voice.classList.toggle('longest', length > 200);
  voice.classList.remove('tall');
  const floor = offers.el.offsetTop - voice.offsetTop;
  const within = (el: HTMLElement) => (el.offsetParent === voice ? el.offsetTop : el.offsetTop - voice.offsetTop);
  for (const el of all.slice(0, -1)) {
    if (within(el) >= -1 && within(all.at(-1)!) + all.at(-1)!.offsetHeight <= Math.min(voice.clientHeight, floor) + 1) break;
    el.classList.add('cut');
  }
  // Where even one line would be cut off, it takes some of the picture for as long as it stands, and some pages let it lie over that.
  const last = all.at(-1);
  voice.classList.toggle('tall', !!last && getComputedStyle(voice).overflowY !== 'visible' && (within(last) < -1 || within(last) + last.offsetHeight > voice.clientHeight + 1));
}
new ResizeObserver(fitVoice).observe(voice);

/** Whether two do the same thing at the same time, whatever either asks before it. */
const alike = (x: Pick<HabitDraft, 'when' | 'dos'>, y: Pick<HabitDraft, 'when' | 'dos'>): boolean => JSON.stringify([x.when, x.dos]) === JSON.stringify([y.when, y.dos]);
/** Whether a habit in force does all that this one would. */
const has = ({ when, ifs, dos }: HabitDraft): boolean => session.life.habits.some((x) => x.on && alike(x, { when, dos }) && (x.ifs.length === 0 || JSON.stringify(x.ifs) === JSON.stringify(ifs)));

/** A habit there is already of what a hand would get if it said “never again”: one in force that does it at the same signal, or one that rests. */
function had(key: string): Habit | undefined {
  const { life } = session;
  const draft = guess(life, game.pastimes.get(shown)!, key);
  const does = (x: Habit) => JSON.stringify(x.dos) === JSON.stringify(draft!.dos);
  return draft && (life.habits.find((x) => x.on && does(x) && x.when.p === draft.when.p && x.when.key === draft.when.key) ?? life.habits.find((x) => !x.on && does(x)));
}

function form(key: string) {
  session.catchUp();
  const old = had(key);
  if (old && !old.on) {
    const wake = waking(old, () => sheet.close());
    // Nobody pays twice for the same thing.
    open('Never again', h('div', {},
      h('p', {}, 'You have said that before. That one is resting.'),
      cards(game, session.life, old),
      foretoldAlone(game, session, old, ASLEEP, (v) => { wake.textContent = sayWake(v); }),
      h('div', { class: 'row' }, wake, h('button', { onclick: () => buy(key) }, 'Write another'))));
    return;
  }
  buy(key);
}

/** A habit that does what a hand has done oftenest, for whoever is still to say when. */
function asDone(p: string, key: string): HabitDraft {
  const { life } = session;
  return asHabit(game, life, usual(life, p, key));
}
/** What a habit would do is read before it is paid for. */
function buy(key: string) {
  const { life } = session;
  const spec = game.pastimes.get(shown)!;
  const [p, draft] = [shown, forming(life, spec, key)];
  // Whoever comes back to an offer that has been taken meanwhile finds none.
  if (habitCost(life, `${shown}.${key}`, spec.deeds[key]!.tires) === Infinity) return sheet.close();
  if (cardsHeld(life) + roomFor(life, draft ?? asDone(p, key)) > mind(life)) { foldUp(); return showHabits(); }
  // Nothing ever called for it when a hand did it, and nobody can guess when it is to be done.
  if (!draft) {
    edit(asDone(p, key), -1, () => sheet.close(), undefined, undefined, { take: (as) => session.send({ do: 'form', p, key, habit: as }), then: () => sheet.close() });
    sheet.querySelector('.editor')!.before(h('p', {}, 'You have done this often, and nothing ever called for it. When is it to be done?'));
    return;
  }
  const cost = priceOf(life, game.pastimes, draft).n;
  const take = () => {
    // On a page that was left open time goes on, and what was read is what is paid for.
    if (JSON.stringify(forming(session.life, spec, key)) !== JSON.stringify(draft)) return buy(key);
    if (session.send({ do: 'form', p, key })) speaker.say(own.made);
    sheet.close();
    refresh();
  };
  /** Other words are tried on it before it is anybody's, and whoever leaves it as it was has it before them as it was. */
  const change = () => edit(draft, -1, () => buy(key), undefined, undefined, { take: (as) => session.send({ do: 'form', p, key, habit: as }), then: () => sheet.close() });
  const short = sayShort(life, cost);
  const [pays, { x, habits }] = [payLine(game, session), withIt(session, draft)];
  pays.ask(x, habits, cost);
  const ways = new Set(life.watched[`${shown}.${key}`]?.map((x) => JSON.stringify(x.args)));
  open('Never again', h('div', {},
    h('p', {}, ways.size > 1 ? 'You have done this in more ways than one, and this one oftenest. So that is how it will be done.'
      : 'You have been doing this the same way every time. So that is how it will be done.'),
    cards(game, life, draft),
    foretoldAlone(game, session, draft, NOT_YET),
    draft.ifs.length > 0 && h('p', { class: 'note' }, 'The middle card is only what happened to be true whenever you did it. It may matter. It may be a superstition.'),
    pays.el,
    h('div', { class: 'row' },
      h('button', { class: 'main', disabled: short !== '', onclick: take }, `So be it (${cost} ennui)`),
      h('button', { onclick: change }, 'Try other words'),
      h('button', { onclick: () => sheet.close() }, 'Not yet')),
    h('p', { class: 'note' }, `${short || (isDear(cost, life.ennui) && !saysLeft(game, life, draft) ? sayLeft(cost, life.ennui) : '')} Trying it out is free.`.trim())));
}

/** Letters of a title that go into two lines on a phone beside the way out. */
const LONG = 56;
/** Where somebody is on the open sheet, by what they have pressed there if that has a name of its own. */
function where(on?: Element): Place {
  const row = on?.closest<HTMLElement>('[data-row]');
  return { at: sheet.scrollTop, ...(row && { row: row.dataset.row, y: row.getBoundingClientRect().top }) };
}
/** `place` is where they were, for whoever is on the same sheet still: what they have pressed is under their finger again, however much has come to stand above it. */
function open(title: string, body: HTMLElement, { at, row, y = 0 }: Place = { at: 0 }) {
  sheet.replaceChildren(
    h('div', { class: 'head' }, h('h2', { class: title.length > LONG && 'long' }, title), h('button', { 'aria-label': 'Close', onclick: () => sheet.close() }, '×')), body);
  sheet.setAttribute('aria-label', title);
  if (!sheet.open) {
    byKeys = document.activeElement?.matches(':focus-visible') ?? false;
    openedAt = performance.now();
    sheet.showModal();
  }
  holds();
  keepsRows(body);
  sheet.scrollTop = at;
  moved = false;
  putBack({ at, row, y });
}
/** Whether somebody has done anything on the sheet since it was laid out: then it goes nowhere by itself. */
let moved = false;
for (const x of ['wheel', 'touchmove', 'pointerdown', 'keydown']) sheet.addEventListener(x, () => { moved = true; }, { passive: true });
/** Takes note of where on a sheet they were each time they press something there, for the way back to it. */
const notes = (body: HTMLElement, keep: (at: Place) => void) => body.addEventListener('click', (e) => keep(where(e.target as Element)), true);
/** Puts what they had pressed under their finger again, also once more when what stands there is known in full. */
function putBack({ row, y = 0 }: Place): void {
  const old = row && !moved && sheet.querySelector(`[data-row="${row}"]`);
  if (!old) return;
  const fold = old.closest('details');
  if (fold) fold.open = true;
  sheet.scrollTop += old.getBoundingClientRect().top - y;
}

/** `at` is how far down the list they were. */
function showHabits(at = 0) {
  looked = session.life.now;
  const redraw = () => { showHabits(sheet.scrollTop); refresh(); };
  const asked = nights.entry() || undefined;
  const ways = [pair.way(), ...nights.ways(), mine.way(), tellers.way()].filter((x) => x !== false);
  open('Habits', h('div', {}, habitList(game, session, shown, redraw, (habit, mark, as) => {
    const back = sheet.scrollTop;
    edit(habit, mark, () => showHabits(back), undefined, undefined, undefined, as);
  }, (these) => showTogether(undefined, these), undefined, { asked, open: !tasksOf(session.life)?.slate.lent, ways }), h('div', { class: 'at-foot' }, justNow(redraw), ofTonight(game, session), tollLine(game, session, true))));
  sheet.scrollTop = at;
  // What was rewritten stands somewhere else than before.
  (sheet.querySelector(':is(.first-calls, .by-place) .habit[open]') ?? sheet.querySelector('.habit.was-at'))?.querySelector('summary')!.scrollIntoView({ block: 'center' });
}

/** To whoever stands at the door (each an article), or to those who have come together (a section), and not to the habit that was read last. */
function showDoor(who: 'article' | 'section') {
  foldUp();
  showHabits();
  sheet.querySelector(`${who}.caller`)?.scrollIntoView({ block: 'nearest' });
}

/** For so many seconds everybody who looks there has it before their eyes. */
const JUST = 60;
/** What a habit has only just done to a thing, which nothing has been done to since. */
const justDone = ({ p, what }: Thing) => { const last = session.life.hands.all.findLast((x) => x.p === p && x.what === what); return last && session.life.now - last.at <= JUST && !session.worked.isMine(p, what) ? last : undefined; };
/** From a thing on the page to the habits that have a hand in it. */
function handKey(thing: Thing): HTMLElement | undefined {
  const cause = game.pastimes.get(thing.p)!.whose?.(session.life.pastimes[thing.p]!.s, thing.what);
  const itself = !!cause && cause.by === undefined;
  // Where a habit has changed what a hand had chosen, or has only just done it, it is named at once, unless something else has been at it since.
  const undone = itself ? undefined : session.worked.undone(session.life, thing.p, thing.what) ?? justDone(thing);
  if (undone) {
    const { name, h: by } = doneBy(game, session.life, undone);
    const say = `${name} ${undone.say}.`;
    return by || hasMany(session) ? h('button', { class: 'who-did', onclick: (e: Event) => { e.stopPropagation(); foldUp(); if (hasMany(session)) showHands(thing); else edit(by!, -1, () => sheet.close()); } }, say) : h('span', {}, say);
  }
  if (!hasMany(session)) return undefined;
  // A page that was closed since has forgotten who did what in the last absence, and goes through it again as soon as somebody wants to know.
  if (!isKnown(session) && !bookOf(session)) goThrough(game, session, () => !isKnown(session), () => {});
  const all = handsIn(game, session, thing);
  return all.length > 0 || itself
    ? h('button', { class: 'who-did', onclick: (e: Event) => { e.stopPropagation(); foldUp(); showHands(thing); } }, itself || !isKnown(session) || all.some((x) => x.did || x.yielded) ? 'Whose doing is this?' : 'Which habits could change this?') : undefined;
}
function showHands(thing: Thing, at = 0) {
  open(capital(thing.name), habitList(game, session, thing.p, () => { showHands(thing, sheet.scrollTop); refresh(); }, (habit, mark, as) => {
    const back = sheet.scrollTop;
    edit(habit, mark, () => showHands(thing, back), undefined, undefined, undefined, as);
  }, () => showTogether(), thing));
  sheet.scrollTop = at;
}

const harm = h('p', { class: 'brought', role: 'status', hidden: true });
const harms = new Harms((of, tell) => {
  const stretch = session.minutes.upTo(session.life);
  if (stretch) slowly(guilty(game, stretch, session.life.habits, of), () => true, () => sheet.open, (found, over) => { if (over) tell(found); });
});
/** What it is about, as it is by now: which habits those are changes less often than what each has done. */
let lately: Harm;
/** What habits have brought about here together is there for as long as it is so. Under a finger nothing is put anew that has not changed. */
function tellHarm() {
  const now = harms.now(game, session.life, shown);
  if (now) lately = now.harm;
  const print = now ? JSON.stringify([shown, now.aloud, now.harm.say, now.harm.all.map(({ h: x }) => x.id).sort()]) : '';
  if (harm.dataset.said === print || (now && harm.hidden && isTheirMoment())) return;
  harm.dataset.said = print;
  harm.hidden = !now;
  harm.toggleAttribute('data-quiet', now?.aloud === false);
  harm.dataset.what = now?.harm.what ?? '';
  if (!now) return harm.replaceChildren();
  const { how, named, more } = sayBrought(game, session.life, now.harm);
  const key = (say: string, go: () => void) => h('button', { class: 'who-did', onclick: (e: Event) => { e.stopPropagation(); go(); } }, say);
  const keys = [...named.map(({ id, say }) => key(say, () => mend(lately, id))), ...(more > 0 ? [key(`${more} more`, () => showHarm(lately))] : [])];
  // What stands after a name goes with it, or it would begin the next line.
  keys.forEach((x, i) => { if (i !== keys.length - 2) x.append(i === keys.length - 1 ? '.' : ','); });
  harm.replaceChildren(h('b', {}, now.harm.say), ` ${how} `, ...keys.flatMap((x, i) => (i === 0 ? [x] : [i === keys.length - 1 ? ' and ' : ' ', x])));
}
/** One of those that had a hand in it is opened where it can be rewritten, with what it did there. */
function mend(of: Harm, id: number, back = () => sheet.close()) {
  session.catchUp();
  const x = of.all.find((y) => y.h.id === id)!;
  const habit = session.life.habits.find((y) => y.id === id);
  if (!habit) return back();
  edit(habit, -1, back);
  sheet.querySelector('.editor')!.before(h('p', {}, sayTaker(session.life, of, x)));
}

const ebb = h('span', { class: 'ebb', role: 'status', hidden: true });
const ebbs = new Ebbs((life, of, alive, tell) => slowly<Behind | undefined>(whoseEbb(game, life, of), alive, () => sheet.open, (found, over) => { if (over) tell(found!); }));
/** Whose doing it is that there are fewer and fewer of them, for as long as that goes on. */
function tellEbb() {
  const found = ebbs.now(game, session.life, shown);
  const print = found ? JSON.stringify([shown, sayBehind(game, shown, found), found.who.map(({ h: x, c }) => x?.id ?? c!.key)]) : '';
  if ((ebb.dataset.said ?? '') === print || (found && ebb.hidden && isTheirMoment())) return;
  ebb.dataset.said = print;
  ebb.hidden = !found;
  if (!found) return ebb.replaceChildren();
  const [p, { who }] = [shown, found];
  ebb.toggleAttribute('data-nobody', who.length === 0);
  if (who.length === 0) return ebb.replaceChildren(sayNobody(session.life.habits));
  const key = (say: string, go: () => void) => h('button', { class: 'who-did', onclick: (e: Event) => { e.stopPropagation(); go(); } }, say);
  const keys = who.slice(0, NAMED).map(({ h: x, c }) => (x ? key(`“${nameIn(game, session.life, x)}”`, () => tendTo(found, x.id)) : c!.at ? key(capital(c!.say), () => show(p, c!.at)) : capital(c!.say)));
  const more = who.length > NAMED ? [key(`${who.length - NAMED} more`, () => showBehind(found))] : [];
  const all = [...keys, ...more];
  ebb.replaceChildren(...all.flatMap((x, i) => (i === 0 ? [x] : [i === all.length - 1 ? ' and ' : ', ', x])), ` ${sayBehind(game, p, found)}`);
}
/** One that has a hand in it is opened where it can be rewritten, with what the page has tried. */
function tendTo(of: Behind, id: number, back = () => sheet.close()) {
  session.catchUp();
  const habit = session.life.habits.find((y) => y.id === id);
  if (!habit) return back();
  edit(habit, -1, back);
  const draft = habit.nature ? undefined : of.gentler?.draft;
  const say = of.who.length > 1 ? `There are fewer of them than there were, and this has a hand in it, with ${of.who.length - 1} more. Without any one of them alone it is much the same.` : sayTried(of, draft && capital(sayCard(game, session.life, draft, draft.ifs.length)));
  sheet.querySelector('.editor')!.before(h('p', {}, say), draft ? h('button', { onclick: () => edit(habit, draft.ifs.length, back, back, undefined, undefined, draft) }, 'try it like that') : '');
}
/** All of them, where there are more than can be named. */
function showBehind(of: Behind) {
  open('A hand in it', h('div', { class: 'on-offer' }, h('p', {}, `These ${sayBehind(game, shown, of)}`),
    ...of.who.map(({ h: x, c }) => (x ? h('button', { class: 'wide', onclick: () => tendTo(of, x.id, () => showBehind(of)) }, h('span', {}, `“${nameIn(game, session.life, x)}”`)) : h('p', {}, `${capital(c!.say)}. ${c!.does}`)))));
}
/** All of them, where there are more than can be named. */
function showHarm(of: Harm) {
  open('A hand in it', h('div', { class: 'on-offer' }, h('p', {}, of.say),
    ...of.all.map((x) => h('button', { class: 'wide', onclick: () => mend(of, x.h.id, () => showHarm(of)) }, h('span', {}, `“${nameIn(game, session.life, x.h)}”`), h('small', {}, x.last.say)))));
}

/** Several wait to be thanked at once, and what there is to decide is whom not to thank. */
function showThanks() {
  const { life } = session;
  const thank = (whom: string) => () => {
    sheet.close();
    doDeed('thanks', 'thank', { whom });
  };
  // What the page of habits knows of each makes it a judgement and not a guess.
  const lines = new Map(unthanked(life).map((x) => [x.id, h('small', { class: 'worth' })]));
  const tell = () => {
    for (const x of unthanked(life)) {
      const v = verdictOf(game, session, x);
      lines.get(x.id)!.textContent = v ? `${numberOf(game, v)} ${sayVerdict(game, life, x, v)}`.trim() : '…';
    }
  };
  open('Say thank you', h('div', { class: 'on-offer' },
    h('p', {}, 'They have all stopped, and are looking at you.'),
    h('button', { class: 'wide', onclick: thank('@all') }, h('span', {}, 'To everybody'), h('small', {}, 'in one breath, and nobody in particular')),
    h('p', { class: 'note' }, 'Or to everybody but one, and they will all have noticed:'),
    ...unthanked(life).map((x) => {
      const { done, left, offended } = grievance(life, x);
      return h('button', { class: 'wide', onclick: thank(`but-h${x.id}`) }, h('span', {}, `Not to “${nameIn(game, life, x)}”`),
        h('small', {}, `${done > 0 ? `has done ${done} ${done === 1 ? 'thing' : 'things'} since it began to wait` : 'has only just begun to wait'}${offended ? ', and is offended' : left ? ', and was left out the last time' : ''}`), lines.get(x.id)!);
    })));
  tell();
  inFrames(judgeAll(game, session, tell, shown, (x) => lines.has(x.id)), () => [...lines.values()].some((x) => x.isConnected));
}

function showTogether(back: () => void = showHabits, these?: readonly number[]) {
  session.knows('several');
  open('Without several of them', together(game, session, shown, () => { back(); refresh(); }, these));
}

/**
 * `back` is where the player came from and returns to. With `leave`, what was written is tried on the last absence first,
 * and that is where they go from there. `price` is what one that is on offer is to be had for, and where somebody goes who has taken it. `as` is what they want to try on it.
 */
function edit(habit: HabitDraft, mark = -1, back: () => void = showHabits, leave?: () => void, matter?: Matter, price?: Price & { then(): void; at?: number; over?: Over }, as?: HabitDraft) {
  looked = session.life.now;
  const before = session.life.habits;
  // Whoever has begun to say it in other words goes on from there.
  const begun = price || as ? undefined : session.begun.find((x) => (habit.id === undefined ? x.from === habit : x.draft.id === habit.id));
  const asked: (Over & { tries?(habits: readonly Habit[]): ReturnType<Wanted> }) | undefined = price?.over ?? nights.over(habit.id, price?.at);
  open(habit.id === undefined ? 'Writing' : `“${nameIn(game, session.life, { id: habit.id, name: habit.name })}”`, editor(game, session, habit, mark, (saved) => {
    if (saved && habit.id === undefined) speaker.say(own.made);
    // The first habit written after an absence is what makes somebody think of living it again.
    const [then, made] = [leave ?? price?.then ?? back, session.life.habits.find((x) => x.id === (habit.id ?? session.life.nextHabit - 1))];
    // It is for something that the last absence knows nothing of where there was no such place yet.
    if (saved && made && price?.at === undefined && !notThen(game, session, made) && session.night() && hasSlept(session.life) && (leave || !canLookBack(session))) showAgain(then, before, made.id);
    else if (saved) then();
    else back();
    refresh();
  }, matter, (other, of) => edit(other, -1, back, leave, of), price, as ?? begun?.as, begun, price?.at === undefined && !pair.isFull ? (x) => pair.begins(x) : undefined,
  { show: leaveFor, wanted: asked && !asked.tries ? false : (x) => asked?.tries!(withDraft(session.life, x)) }));
  if (asked) {
    const box = sheet.querySelector('.editor')!;
    box.before(asked.el);
    const now = begun?.draft ?? as ?? habit;
    asked.live((habit.id === undefined || as || begun || price?.at !== undefined) && isWhole(game, session.life, now) ? withDraft(session.life, now) : session.life.habits);
    box.addEventListener('tries', (e) => asked.live((e as CustomEvent<Habit[]>).detail));
  }
  sheet.querySelector('.editor .marked')?.scrollIntoView({ block: 'nearest' });
}

/** What is said the first time an absence is lived again. */
const SLEEPLESS = 'You do not sleep. You lie there and go through it once more, from the moment you left, and this time you do what you would do now.';
/** The habits of the last night without what was changed in the evening before it, for as long as there is nothing newer to hold that night against. */
function besides(): readonly Habit[] | undefined {
  const { left, tried, life } = session;
  const undone = left && tried && undoAll(left.habits, tried);
  return undone && livedWith(undone) !== livedWith(left.habits) && livedWith(life.habits) === livedWith(left.habits) ? undone : undefined;
}
/** The last absence, lived again with the habits there are now, until the player has had enough of it. */
function showAgain(back: () => void, before?: readonly Habit[], id?: number) {
  const known = canLookBack(session);
  session.send({ do: 'lookBack' });
  const { life } = session;
  const habit = life.habits.find((x) => (id === undefined ? x.made >= session.night()!.to : x.id === id));
  const twice = panel(game, session);
  const left = h('div', {});
  const here = () => showAgain(back, before, id);
  const kept = keptNight(game, session, here);
  open(`${capital(nightOf(session.night()!))}, once more`, h('div', {},
    !known && h('p', {}, SLEEPLESS),
    h('p', { class: 'note' }, `It is the ${sayTime(session.night()!.to - session.night()!.from)} from which you came back ${sayTime(life.now - session.night()!.to)} ago, with nothing changed in them but your habits.`),
    twice.el, keepIt(session, () => here()), kept?.el, left,
    h('p', { class: 'note' }, 'Nothing that has happened stops having happened.'),
    h('div', { class: 'row foot' }, twice.sum,
      h('button', { class: 'main', onclick: back }, 'So be it'),
      habit && h('button', { onclick: () => edit(habit, -1, back, back) }, 'Rewrite it again'))));
  const p = habit ? placeOf(habit) : shown;
  // What was lent for that night is gone, whatever has been changed since.
  const own = before ? undefined : loanOf(session.left)?.own;
  const undone = before || own ? undefined : besides();
  twice.live({
    habits: undone ?? life.habits, before: before ?? own, ...(own && { lent: true }), p,
    ...(undone && { undone: true, names: ['as it was', 'without what you changed'], says: (was, other) => { const { better } = judge(was, other); return `Without what you changed ${nightOf(was)} ${better === 0 ? 'comes to the same' : `goes ${better > 0 ? 'better' : 'worse'}, by ${points(gain(was, other))}`}. ${sayChanges(game, changesOf(was, other), better)}`.trim(); } }),
    then: (other, why, was) => {
      const night = undone ? was : other;
      session.send({ do: 'lookBack', unanswered: night.unanswered });
      refresh();
      const stop = (x: Habit) => night.calls.findLast((c) => c.h === x.id && c.card > 0)?.card;
      cures = [];
      left.replaceChildren(...tellUnanswered({ unanswered: night.unanswered, stop, p, back: here, leave: back, why: (x, card, tell) => tell((undone ? bookOf(session)?.why : why)?.mostly(x.id, card) ?? FORGOTTEN) }));
    },
    last: () => slowly((function* (): Generator<void, void> { if (kept) yield* kept.ready; yield* cured(cures); })(), () => left.isConnected, () => false, () => {}),
  });
}

/** The habit and the card behind a moment, or behind a silence. The card opens the habit where it is to be rewritten. */
function behind(habit: Habit, card: number, how: string, back: () => void, leave?: () => void, reason?: HTMLElement, matter?: Matter): HTMLElement {
  return h('div', { class: 'behind' },
    h('p', { class: 'note' }, how),
    reason,
    h('button', { class: `card ${kindOf(habit, card)}`, onclick: () => edit(habit, card, back, leave, matter) },
      sayCard(game, session.life, habit, card), h('small', {}, matter ? sayAsk(matter) : 'rewrite it')));
}

/** That it was one of those that were lent for the night, by its name. */
const sayLent = (id: number): string => `Behind it was “${nameIn(game, session.left!, session.left!.habits.find((x) => x.id === id)!)}”, which had been lent to you for the night.`;
/** When it happened, and what was behind it. Of what is still going on nobody knows when it began, only how long ago something was. */
function tellBehind(tale: Tale, story: Story, back: () => void, leave?: () => void, matter?: Matter): HTMLElement {
  const at = capital(story === session.life.story ? `${sayTime(session.life.now - tale.at)} ago.` : `${sayTime(tale.at - story.from)} in.`);
  const by = game.pastimes.get(tale.p)?.tales[tale.kind]?.whose?.(tale.d);
  const plain = (why: string) => h('p', { class: 'note' }, `${at}${by ? ` Behind it was ${by}.` : why}`);
  // When it was says nothing by itself of a night that is over.
  if (tale.h === 0) return story === session.life.story || by ? plain('') : h('p', { class: 'note' });
  const habit = session.life.habits.find((x) => x.id === tale.h);
  if (tale.asked && (!habit || habit.made > tale.at)) return h('p', { class: 'note' }, `${at}${by ? ` Behind it was ${by}.` : ''} ${habit ? `“${nameIn(game, session.life, habit)}”, as it was before you rewrote it,` : 'A habit you have since forgotten'} was asked about it, and did no good.`);
  if (!habit) return plain(story === session.night() && wasLent(session.left, tale.h) ? ` ${sayLent(tale.h)}` : ' Behind it was a habit you have since forgotten.');
  if (habit.made > tale.at) return plain(` Behind it was ${story === session.night() ? thatNight(game, session, habit).name.replace(/,$/, '') : `“${nameIn(game, session.life, habit)}”, as it was before you rewrote it`}.`);
  // It is about the habit, and not about something that it did.
  if (tale.p === 'telling') return behind(habit, tale.card, '', back, leave);
  const deed = habit.dos[tale.card - habit.ifs.length - 1];
  const how = deed && isLeave(deed) ? 'left it be, and nobody after it was asked.' : tale.card === 0 ? 'did as it was told:' : tale.card <= habit.ifs.length ? 'was held back by this card:' : tale.asked ? 'was asked about it, and this did no good:' : 'had this to do with it:';
  // Of that one time, where it is one of the last of which that is remembered, or else what is in its way now.
  const call = tale.asked && habit.calls.findLast((c) => c.at <= tale.at && c.card === tale.card);
  const why = tale.asked && story === session.life.story && ((call && session.why.at(habit.id, call.at)) || sayNow(game, session.life, habit, deed!));
  return behind(habit, tale.card, `${at}${by ? ` Behind it was ${by}.` : ''} “${nameIn(game, session.life, habit)}” ${how}`, back, leave, why ? h('p', { class: 'note' }, why) : undefined, matter);
}

/** Wakes a habit that rests, if there is room for it. */
const waking = (habit: Habit, then: () => void) => h('button', {
  disabled: !habit.nature && cardsHeld(session.life) + roomFor(session.life, habit) > mind(session.life),
  onclick: () => { session.send({ do: 'rest', id: habit.id, on: true }); then(); refresh(); },
}, 'Wake it');

/** One of these, and what it is good for where it has been found to help. */
type Offered = Cure & { helps?: Tried };
/** What is offered on the sheet that is being laid out, and has not been tried yet. */
let cures: Offered[] = [];
/** One that rests, and what most nights would be if it were woken: whoever laid it to rest because it did harm is not told in the morning to wake it. */
function asleep(x: Habit, back: () => void): HTMLElement {
  const wake = waking(x, back);
  const tried = lateFold('Nobody has tried yet what comes of waking it.', 'cure two');
  const cure: Offered = { draft: x, wakes: true, other() {}, tell(odds, what, _, against) {
    if (!isAgainst(odds)) cure.helps = { draft: x, wakes: true, had: cure.had, by: odds.better * odds.by, wish: odds.wish };
    tried.tell(`${sayWaking(odds, what, 'it', against)} ${cure.had ?? ''}`.trim());
    wake.hidden = isAgainst(odds);
  } };
  cures.push(cure);
  const warns = spoilt(session);
  warns.ask(session.life.habits.map((y) => (y.id === x.id ? { ...y, on: true } : y)));
  return h('div', {}, warns.el, h('div', { class: 'row' }, h('span', { class: 'note' }, `“${nameIn(game, session.life, x)}” is resting.`), wake), h('p', { class: 'in-your-name' }, sayGivers(game, session.life, giversIn(game, session.life, [x]))), tried.el);
}
/** Offers to write a habit, or says why there cannot be one now. The game has thought of it, so it says as well what comes of it, or that nobody knows. */
function seeTo(draft: HabitDraft, back: () => void, leave?: () => void, matter?: Matter): HTMLElement {
  const { life } = session;
  const no = refusal(life, game.pastimes, draft);
  const own = blank(placeOf(draft), draft.when);
  const called = ({ ifs, dos }: HabitDraft) => `“${capital([...dos.map((c) => sayDo(game, c, life.pastimes[c.p]?.s)), ...ifs.map((c) => sayIf(game, c, life))].join(', '))}”`;
  let mine = draft;
  // It is looked at and tried for nothing, and what it takes is said by the button that keeps it.
  const key = h('button', { onclick: () => edit(mine, -1, back, leave, matter) }, 'See to it');
  const tried = lateFold(`A suggestion, ${called(draft)}. Nobody has tried yet what comes of it.`, 'cure two');
  /** Nobody is led to what spoils a night that they are working at without hearing of it. */
  const warns = spoilt(session);
  const warn = () => warns.ask(mine === own ? undefined : withDraft(session.life, mine));
  const offer = (it: HabitDraft, say: string) => { [mine, key.textContent] = [it, say]; warn(); };
  let did = 'did nothing';
  const cure: Offered = { draft, tell(odds, what, idle, against) {
    if (!isAgainst(odds) && !idle) cure.helps = { draft, had: cure.had, by: odds.better * odds.by, wish: odds.wish };
    did = idle ? 'did nothing' : isAgainst(odds) ? 'did harm' : odds.torn ? 'made some nights better, and some worse' : 'made little difference';
    tried.tell(idle ? `Nothing came of a suggestion, ${called(draft)}, when it was tried.` : `${sayCure(called(draft), odds, what, against)} ${cure.had ?? ''}`.trim());
    // What does harm is no cure, nor is what does nothing, and nobody is offered it.
    if (isAgainst(odds) || idle) offer(own, 'Write one yourself');
  }, other(found) {
    if (found) cure.helps = { draft: found.there ? own : found.draft, ...(found.there && { there: found.there }), had: found.had, by: found.odds.better * found.odds.by, wish: found.odds.wish };
    tried.tell(found ? sayFound(game, life, found) : `Nothing that the page tried did any good. The suggestion ${called(draft)} ${did}.`);
    offer(found?.there ? own : found?.draft ?? own, found && !found.there ? 'See to it' : 'Write one yourself');
  } };
  cures.push(cure);
  warn();
  return h('div', {}, tried.el, warns.el, h('div', { class: 'row' }, key, !!no && h('span', { class: 'note' }, no)));
}
/** Tries all that is offered, and then looks for something better than what did no good. */
function* cured(all: readonly Offered[]): Generator<void, void> {
  yield* tryCures(game, session, all);
  yield* findBetter(game, session, all);
}

interface Unanswered {
  unanswered: Readonly<Story['unanswered']>;
  /** The card that last stopped a habit or did no good, if one did. */
  stop(h: Habit): number | undefined;
  /** The pastime of which everything is told, and not only what some deed is meant for. */
  p?: string;
  /** Habits already told of. */
  told?: readonly number[];
  back(): void;
  leave?(): void;
  /** What need not be brought up. */
  cured?: readonly string[];
  /** How often each came up in the last few nights, the latest first, for whoever has been told of it then. */
  was?: readonly Readonly<Story['unanswered']>[];
  /** Is given a place for the reason why a habit did no good, which may take a moment to find out. */
  why?(h: Habit, card: number, tell: (say: string) => void): void;
}

/** Of a card that did no good, where that is all there is to know. */
const FORGOTTEN = 'Nobody remembers what was in its way.';
/** What kept coming up and was not answered. */
function tellUnanswered({ unanswered, stop, p, told = [], back, leave = back, was = [], cured = [], why }: Unanswered): HTMLElement[] {
  const { life } = session;
  /** Whoever has heard of it in the last few mornings has it in one line after what is new, and opens it if they like. */
  const heard = (name: string) => was.some((x) => (x[name] ?? 0) >= NAGGING);
  const all = Object.entries(unanswered).sort((a, b) => Number(heard(a[0])) - Number(heard(b[0])) || b[1] - a[1]).flatMap(([name, n]) => {
    const dot = name.indexOf('.');
    const when = { p: name.slice(0, dot), key: name.slice(dot + 1) };
    const draft = n >= NAGGING && answerTo(game, life, when, when.p === p);
    if (!draft || cured.includes(name)) return [];
    const all = life.habits.filter((x) => x.when.p === when.p && x.when.key === when.key);
    const mine = all.filter((x) => x.on);
    const stuck = mine.find(stop);
    const seen = mine.find((x) => sayDone(game, session, x) !== '');
    // Too long ago to know what stopped it, or told already.
    if (!stuck && mine.length > 0 && !seen) return [];
    if (stuck && told.includes(stuck.id)) return [];
    // One that does it already and waits for something else is named, and whoever has only just had it wait for that is not sold what they have taken away.
    const other = doesElsewhere(life, draft);
    const reason = lateFold('What was in its way is not known yet.', 'reason');
    if (stuck && stop(stuck)! > stuck.ifs.length) why?.(stuck, stop(stuck)!, reason.tell);
    const say = `${sayWhen(game, when, life).replace(/^When (.)/, (_, x: string) => `“${x.toUpperCase()}`)}.” ${n} times nothing ${stuck && stop(stuck)! > stuck.ifs.length ? 'came of it' : 'was done about it'}${(was[0]?.[name] ?? 0) >= NAGGING ? `, and ${was[0]![name]} the night before` : ''}.`;
    const what = stuck ? behind(stuck, stop(stuck)!, `“${nameIn(game, life, stuck)}” ${stop(stuck)! <= stuck.ifs.length ? 'was held back by this card' : 'tried this, and it did no good'}.`, back, leave, why && stop(stuck)! > stuck.ifs.length ? reason.el : undefined)
        : seen ? h('p', { class: 'note' }, wayIn(`“${nameIn(game, life, seen)}”`, () => edit(seen, -1, back, back)), ` waits for that, and ${quoted(sayDone(game, session, seen))}.`)
          : all[0] ? asleep(all[0], back)
          : other ? h('div', {}, behind(other, 0, `“${nameIn(game, life, other)}” does what there is to do about it, and waits for something else:`, back, leave), other.made < session.night()!.to && seeTo(draft, back, leave))
          : seeTo(draft, back, leave);
    return [{ say, what, old: heard(name), again: `${say.slice(0, say.indexOf('”') + 1)} Again, ${n} times.` }];
  }).slice(0, 3);
  const old = all.filter((x) => x.old);
  const fold = (say: string, ...more: HTMLElement[]) => h('details', { class: 'heard' }, h('summary', {}, h('span', {}, say)), ...more);
  const each = ({ say, what }: (typeof all)[number]) => h('article', {}, h('p', {}, say), what);
  return [...all.filter((x) => !x.old).map(each), ...(old.length > 1 ? [fold(`${old.length === 2 ? 'Two' : 'Three'} things kept coming up as before.`, ...old.map(each))] : old.map((x) => fold(x.again, h('p', {}, x.say), x.what)))];
}

/** What the numbers are of is said on so many mornings. */
const TAUGHT = 3;
/** The last absence with which it has been said: whatever is done on that sheet, it stays there. */
let explained: Life | undefined;
const numbers = () => ((session.said.scale ?? 0) < TAUGHT || (!!explained && explained === session.left)) && scale();
/** Some words that lead to a place. */
const leaveFor = (p: string, about?: string) => { sheet.close(); show(p, about); refresh(); };
const wayTo = (p: string, say: string) => h('button', { class: 'who-did', onclick: () => leaveFor(p) }, say);
/** The place of which it is said how it stands there: where the evening was spent, unless the morning begins with that place already. */
function toldOf(night: Story): string | undefined {
  const { news, became } = sheetOf(night);
  return [...news, ...became].some((x) => x.p === session.stayedAt) ? undefined : session.stayedAt;
}
/** How it stands now in the place where somebody spent the evening before this night. */
function howItStands(night: Story): HTMLElement | false {
  const [{ life }, p] = [session, toldOf(night) ?? ''];
  const say = life.pastimes[p] && pages[p]?.now?.(asNamed(game, life));
  return !!say && h('p', { class: 'stands' }, placed(p), say);
}

/** Of each of these there are no more than so many, or nobody would read them. */
const FEW = 2;
/** What came overnight of what a hand had paid for or promised in the evening before, place by place. */
function whatBecame(night: Story): Became[] {
  const { left, life } = session;
  const since = before(life, night)?.to ?? 0;
  // A break is still part of the evening, and what came of it is told once, when the night is over.
  const all = !left || lastNight(life)?.from !== night.from ? [] : opened(life).flatMap((p) => { const say = left.pastimes[p] && pages[p]?.became?.(asNamed(game, left), asNamed(game, life), since); return (typeof say === 'string' ? [say] : say ?? []).map((x) => ({ p, say: x })); });
  const places = [...new Set(all.map((x) => x.p))].slice(0, FEW);
  return all.filter((x) => places.includes(x.p));
}
/** What the morning after a night begins with, as it was found when somebody came back: whatever has happened since has nothing to do with that night. */
const sheetOf = (night: Story): Sheet => session.sheet(night.to, () => {
  const [news, became, heads] = [forGood(game.pastimes, session.life, night, FEW), whatBecame(night), headsOf(game, session)];
  return { news, became, better: tidings(game, session, news.length + became.length > 0 ? 0 : 1), ...(heads && { heads }) };
});
/** The name of a place before what is said of it, and the way there. */
const placed = (p: string) => h('small', { class: 'of' }, wayTo(p, game.pastimes.get(p)!.name), ': ');

/** By the name that it had that night, which is the way to its cards. */
function linkTo(x: Pick<Habit, 'id'>, go: (now: Habit) => void): { name: string; link: (string | HTMLElement)[]; now?: Habit | undefined } {
  const { name, now } = thatNight(game, session, x);
  const end = name.lastIndexOf('”') + 1 || name.length;
  return { name, now, link: now ? [wayIn(quoted(name.slice(0, end)), () => go(now)), name.slice(end)] : [quoted(name)] };
}
/** Whose doing the best of a morning was: the habit, and all of those that were changed for the same. */
function doers(m: Outcome, back: () => void): HTMLElement {
  const of = (x: Habit) => ({ ...linkTo(x, (y) => edit(y, -1, back, back)), also: sayBoth(game, session, x, 1) });
  const [first, ...others] = [m.h!, ...m.with].map(of);
  const say = quoted(sayDoer(first!.name, m));
  const also = (x: ReturnType<typeof of>) => (x.also ? ` ${x.also}` : '');
  const all = [first!, ...others].filter((x) => x.now);
  return all.length > 1 ? h('details', { class: 'doers' }, h('summary', {}, h('span', {}, say, also(first!))), h('ul', {}, ...all.map((x) => h('li', {}, ...x.link, x === first || !x.also ? '' : `.${also(x)}`))))
    : h('p', {}, h('span', {}, ...first!.link, say.slice(first!.name.length), also(first!)));
}
/** Milliseconds for which nobody can have read what they press. */
const UNSEEN = 700;
/** Letters that go into four lines of a phone: where there are fewer words for the same those are taken. And those that go into the three at the top of a sheet, below which nothing is to move. */
const [FOUR, THREE] = [160, 130];
/** What has been done with a press on the sheet of a morning, and the press that takes it back: it stands where the first one was, for as long as that is the last night. */
type At = 'against' | 'else';
let done: { night: number; at: At; say: string; key: string; undo: Input; back(): void } | undefined;
interface Remedy {
  el: HTMLElement;
  tell(ways: readonly string[], key: string, go: () => void): void;
  none(...ways: string[]): void;
  /** Has the same button as another one, which has been told. */
  as(other: Remedy, say: string): void;
  press(): readonly [name: string, go: () => void];
  /** How far the page has got, for as long as there is nothing else to say. */
  waits(say: string): void;
}
/** Under what the button stands that is being pressed: what came of it is said there. */
let pressedAt: At = 'else';
/** What there is to do about something, in a sentence that is read, and under it the button that does it. It is found out while the sheet is read, and has its room from the beginning. */
function remedy(waits: string, row: At, room: number): Remedy {
  let [go, soon] = [() => {}, 0];
  const say = h('p', { role: 'status' }, waits);
  const key = h('button', { class: 'main', onclick: () => { pressedAt = row; go(); } });
  const keys = h('div', { class: 'row waits' }, key);
  const tell = (ways: readonly string[]) => { say.textContent = quoted(ways.find((x) => x.length <= room) ?? ways.at(-1)!); clearTimeout(soon); };
  return { el: h('div', { class: 'remedy', 'data-row': row }, say, keys), tell(ways, name, press) {
    tell(ways);
    [go, key.textContent, key.disabled] = [press, name, true];
    keys.classList.remove('waits');
    keys.hidden = false;
    // What has only just come under a finger is not what it meant to press.
    soon = window.setTimeout(() => { key.disabled = false; }, UNSEEN);
  }, none(...ways) {
    tell(ways);
    // Its room stays where somebody is reading below it.
    keys.classList.add('waits');
    keys.hidden = isBelow(keys);
  }, as(other, now) { const [name, press] = other.press(); this.tell([now], name, press); }, press: () => [key.textContent!, go], waits: (now) => reword(say, now) };
}
/** Whether last night says the opposite of something by as much as would be worth doing something about, or it would have done nothing then. */
const speaksAgainst = ({ by, idle }: LastNight): boolean => idle || by <= -ACT;
/** Under a trouble, where what there is to do about it is what would help most as well: the button is here as well, for whoever is reading here. */
const ABOVE = 'What helps against this stands under “What would help most” as well.';
/** So many things that a hand can do are offered at a time, as on the page of their place. */
const EASES = 2;
/** Where on its page something can be done about what went wrong: at what is lacking, or where its tale says. */
const easedAt = ({ p, kinds, line, lack }: Outcome): string | undefined => lack ?? kinds.map((kind) => game.pastimes.get(p)!.tales[kind.slice(p.length + 1)]?.help?.(session.life.pastimes[p]!.s, line?.t.d ?? {})).find((x) => !!x);
/** What a hand can do at this moment about something that is lacking at a place on its page, by the words that its page has for it and with the same press. It is known at once. Undefined where there is nothing. Where it stands in several places on a sheet a press on one has the others look again. */
function byHandNow(p: string, at: string | undefined, most = EASES): HTMLElement | undefined {
  const now = () => (at ? game.pastimes.get(p)!.fares?.eases?.(session.life.pastimes[p]!.s, at, game.look(session.life, p)).slice(0, most) ?? [] : []);
  if (now().length === 0) return undefined;
  const el = h('div', { class: 'eases' });
  const draw = (said = '') => {
    const keys = now().map(({ key, args, say, guess, done }) => h('button', { class: 'wide', disabled: said !== '', onclick: () => { doDeed(p, key, { ...args }); draw(did ? done : because); for (const x of sheet.querySelectorAll('.eases')) if (x !== el) x.dispatchEvent(new Event('look')); } }, h('span', {}, capital(say)), h('small', {}, guess)));
    const status = said !== '' && h('p', { role: 'status', tabindex: -1 }, said);
    el.replaceChildren(...(status ? [status] : []), ...keys);
    if (!status) return;
    status.focus({ preventScroll: true });
    // What has only just come under a finger is not what it meant to press.
    window.setTimeout(() => { for (const x of keys) x.disabled = false; }, UNSEEN);
  };
  el.addEventListener('look', () => draw());
  draw();
  return el;
}
/** Whose doing the worst of it was, and what there is to do about it, which takes a moment to find: `ask` is given the habit, and says whether what it hears has gone to the `top` of the sheet, or whether something else might help more. */
function blamed(m: Outcome, night: Story, eased: boolean, thing: Remedy, topNow: () => Remedy, does: (say: string, key: string, input: Input, undo: Input) => () => void, back: () => void): { who: (string | HTMLElement)[]; els: HTMLElement[]; says?(doer: Doer): void; wait?: { h: Habit; card: number; tell(say: string): void } | undefined; prove?: { habits: readonly Habit[]; by?: Habit; isSpared?: boolean; known?: { rests?: Habit }; found(proof: Proof): boolean }; ask?: { h: Habit; shared: boolean; proven: boolean; spares: boolean; looks: boolean; found(doer: Doer): void; nobody(doer: Doer): void; tell(answer: Answer): boolean; over(by: Habit): void } } {
  const { life } = session;
  const [t, id] = [m.line?.t, m.line?.t.h ?? m.h?.id];
  // Where many had a hand in it all of them are asked, and any that can be stands for them until then: what is only lacking is told by nobody, and whoever told of it may rest by now.
  const [teller, isThere] = [life.habits.find((y) => y.id === id), (y: Habit) => !y.nature && !isSeenTo(session, night, y) && session.left!.habits.some((z) => z.id === y.id)];
  const x = isShared(game, m) && !(teller && isThere(teller)) ? life.habits.find(isThere) ?? teller : teller;
  const by = t && game.pastimes.get(t.p)?.tales[t.kind]?.whose?.(t.d);
  const behindIt = by ? `Behind it was ${by}.` : '';
  if (!x && m.lack) return { who: [], els: [] };
  if (!x) return { who: [wasLent(session.left, id) ? sayLent(id!) : t?.asked ? `${behindIt} A habit you have since forgotten was asked about it, and did no good.`.trim() : behindIt || 'Behind it was a habit you have since forgotten.'], els: [] };
  const card = t?.card ?? m.card ?? 0;
  const deed = x.dos[card - x.ifs.length - 1];
  const [name, { name: called, link }] = [`“${nameIn(game, life, x)}”`, linkTo(x, () => edit(x, card, back, back))];
  const since = isSeenTo(session, night, x);
  const seen = since ? ` It ${quoted(sayDone(game, session, x))}.` : '';
  const holds = !since && card > 0 && card <= x.ifs.length ? `${capital(sayCard(game, life, x, card))}` : '';
  const say = quoted(m.vain !== undefined ? sayVainly(called, m) : !t ? `${called} ${sayKeeps(game, m)}.` : `${called} ${deed && isLeave(deed) ? 'left it be, and nobody after it was asked.' : card === 0 || holds ? 'did as it was told.' : t?.asked ? 'was asked about it.' : 'had this to do with it.'}`);
  const who = [...link, `${say.slice(called.length)}${seen || (holds ? ` “${holds}” held it back.` : t?.asked && deed ? ` “${capital(sayCard(game, life, x, card))}” did no good.` : '')}${behindIt && ` ${behindIt}`}`];
  const reason = m.vain !== undefined && deed ? lateFold('What was in its way is not known yet.', 'reason two') : undefined;
  // What would have done it is said by the answer below.
  const wait = reason && { h: x, card, tell: (all: string) => reason.tell(bookOf(session)?.why.would(x.id, card)?.say ?? all) };
  // Where many had a hand in it the one that did most is only found out, and it is that one that something is to be done about.
  const mine = session.left!.habits.find((y) => y.id === x.id);
  const shared = isShared(game, m) && !!mine && !x.nature && !since;
  const list = h('div', {});
  // Whoever did it last is not to blame for it where it would have been as bad without them. Of whoever was there against it, and did nothing wrong, it is asked what was otherwise that night.
  const otherwise = !!loanOf(session.left) || changed(session.left!.habits, session.tried ?? {}).length > 0;
  const whose = shared || (mine && m.vain === undefined && (t ? !holds : !m.less && otherwise)) ? lateFold('The page looks for whose doing that was.', 'whose two four all', list) : undefined;
  /** Nobody can change what they do not notice, and of one that came in by itself overnight there is no night without it. */
  const isAsked = !since && !x.nature && !!mine;
  /** What the night would have been without whoever was there last, where that one was not behind it. */
  let left: Proof | undefined;
  /** What was lent for that night did it, or what was left out for it: that is over, and nothing is to be done about any habit. */
  const ofLoan = (proof: Proof): boolean => {
    const left = session.left!;
    const { struck } = loanOf(left)!;
    whose!.tell(quoted(sayProven(sayLoan(game, left), proof)), true);
    const [lent, out] = [left.habits.filter((y) => wasLent(left, y.id)), left.habits.filter((y) => struck.includes(y.id))];
    list.replaceChildren(h('ul', {}, ...lent.map((y) => h('li', {}, `“${nameIn(game, left, y)}” was lent.`)), ...out.map((y) => { const own = life.habits.find((z) => z.id === y.id); return h('li', {}, own ? wayIn(`“${nameIn(game, left, y)}”`, () => edit(own, -1, back, back)) : `“${nameIn(game, left, y)}”`, ' was left out.'); })));
    thing.none(`That was for the one night, and is over.${lentTonight(life) ? ' What is lent for tonight is on its slate.' : ''}`);
    return true;
  };
  const prove: ReturnType<typeof blamed>['prove'] = whose && { habits: shared || !t ? [] : [mine!], found(proof: Proof): boolean {
    if (proof.lent) return ofLoan(proof);
    const { h: by, c } = proof.by ?? {};
    // Nobody has found anything: the one that is there against it is all there is to name.
    if (!t && !shared && !c && !by && !proof.all) { whose.tell(say + seen, true); list.replaceChildren(h('ul', {}, h('li', {}, wayIn(name, () => edit(x, card, back, back))))); return false; }
    // Where neither that one nor anything that was won, chosen or changed did it, all the others are asked, and nobody is named before that.
    if (!c && !by && !proof.all) {
      left = proof;
      if (!isAsked) whose.tell(quoted(sayProven(name, proof)), true);
      return false;
    }
    const now = by && life.habits.find((y) => y.id === by.id);
    // One that was laid to rest or forgotten in the evening is so still, unless it is awake again.
    const done = by && ((proof.how !== 'rest' && proof.how !== 'forgotten') || now?.on) ? sayDone(game, session, by) : '';
    const how = by && changed(session.left!.habits, session.tried ?? {}).find((y) => y.id === by.id)?.how;
    whose.tell(`${quoted(sayProven(c ? c.say : !by ? name : proof.how ? sayName(game, life, by) : sinceWhen(sayName(game, life, by), by, how, night.to), proof))}${done && ` It ${quoted(done)}.`}`, true);
    // It may have been taken down since, or something else hangs there.
    const there = !!c && !!game.pastimes.get(m.p)!.chosen?.(life.pastimes[m.p]!.s).some((y) => y.key === c.key);
    list.replaceChildren(...(c ? [h('p', {}, c.does, ...(there && c.at ? [' ', wayIn('Look at it.', () => leaveFor(m.p, c.at))] : []))] : [h('ul', {}, h('li', {}, by && proof.how ? now ? wayIn(quoted(sayName(game, life, by)), () => edit(now, -1, back, back)) : quoted(sayName(game, life, by)) : wayIn(name, () => edit(x, card, back, back))))]));
    // What is to be done is to be done about that one.
    if (by && (proof.how ? now?.on && !now.nature : true)) [prove!.by, prove!.isSpared] = [now ?? by, !proof.how || proof.how === 'new' || proof.how === 'woken'];
    // What it comes of is no habit that is in force.
    else if (proof.how || proof.all) prove!.known = { ...(proof.how === 'rest' && now && !now.on && { rests: now }) };
    if (!c) return false;
    if (there && c.at) thing.tell([`${capital(c.say)}: ${c.does}`, `It is ${c.say}.`], 'Look at it', () => leaveFor(m.p, c.at));
    else thing.none(there ? c.does : 'It is not there any more.');
    return true;
  } };
  /** A habit as it is by now, and by its name the way to its cards. */
  const is = ({ id }: Habit) => life.habits.find((y) => y.id === id);
  const many = m.kinds[0] && game.pastimes.get(m.p)!.tales[m.kinds[0].slice(m.p.length + 1)]?.many;
  /** All that were at it, for whoever wants to know. */
  const listHands = ({ hands }: Doer) => list.replaceChildren(h('ul', {}, ...hands.map(({ x: y, did }) => h('li', {}, is(y) ? wayIn(quoted(sayName(game, life, y)), () => edit(is(y)!, -1, back, back)) : quoted(sayName(game, life, y)), `. ${sayHandIn(session, is(y) ?? y, did)}`)), ...(hands.length === 0 && t && x === teller ? [h('li', {}, wayIn(name, () => edit(x, card, back, back)))] : [])));
  /** Whoever is behind it, with what they did and how much less of it there is without them. */
  const says = (doer: Doer): void => {
    const by = doer.h!;
    const book = bookOf(session)!;
    const [take, how] = [game.pastimes.get(m.p)!.fares?.moves?.[lackedAt(book, m) ?? '']?.take, changed(session.left!.habits, session.tried ?? {}).find((y) => y.id === by.id)?.how];
    if (doer.hands.some((y) => y.x.id === by.id)) listHands(doer);
    else list.replaceChildren(h('ul', {}, h('li', {}, is(by) ? wayIn(quoted(sayName(game, life, by)), () => edit(is(by)!, -1, back, back)) : quoted(sayName(game, life, by)))));
    const did = didThere(game, book, m.p, { ...doer, h: by }, take);
    // What it did is what leads from the one to the other, so since when it does is left out first.
    const called = sayName(game, life, by);
    const ways = ([[sinceEvening(called, how), did], [called, did], [called, 'did most towards that']] as const).map(([x, what]) => quoted(sayDoerOf(x, what, doer, many ?? 'times that this happened')));
    if (!doer.hands.some((y) => y.x.id === by.id)) list.append(h('p', {}, `It ${did}.`));
    whose!.tell(ways.find((x) => x.length <= FOUR) ?? ways.at(-1)!, true);
  };
  if (since) return { who: whose ? [] : who, els: whose ? [whose.el] : [], ...(prove && { prove }), says };
  if (!isAsked) return { who: whose ? [] : who, els: [...(whose ? [whose.el] : []), ...(reason ? [reason.el] : [])], wait, ...(prove && { prove }), says };
  const [known, first] = [knownDoer(bookOf(session), m)?.h, x];
  const ask: NonNullable<ReturnType<typeof blamed>['ask']> = { h: (known && is(known)) ?? x, shared, proven: !!known, spares: !!known, looks: shared || (!!t && !!whose), found(doer) {
    ask.proven = ask.spares = true;
    ask.h = is(doer.h!) ?? doer.h!;
    says(doer);
  }, nobody(doer) {
    listHands(doer);
    // Whoever has done something about one of them meanwhile is not told that it was nobody: that one cannot be asked any more.
    const done = doer.hands.find((y) => isSeenTo(session, night, y.x));
    if (done) {
      const take = game.pastimes.get(m.p)!.fares?.moves?.[lackedAt(bookOf(session)!, m) ?? '']?.take;
      whose!.tell(quoted(`${sayName(game, life, done.x)} ${didThere(game, bookOf(session)!, m.p, { hands: doer.hands, h: done.x }, take)}, and ${sayDone(game, session, done.x)}.`), true);
      return void thing.none('What that is worth is seen on the nights to come.');
    }
    whose!.tell(quoted(left?.once ? sayProven(name, left) : sayNoDoer(doer)), list.querySelector('li') !== null);
    // Whoever has a habit that waits for this goes there, and whoever has none can write one.
    const occasions = occasionsOf(game, m);
    const there = life.habits.find((y) => y.on && y.when.p === m.p && occasions.includes(y.when.key));
    const [when] = occasions;
    // One that is new this morning, or another one, was not there that night.
    const now = there && (!session.left!.habits.some((y) => y.id === there.id && y.on) || isSeenTo(session, night, there)) ? 'waits for that from now on.' : 'is there against that, and it was not enough.';
    if (there) thing.tell([`“${nameIn(game, life, there)}” ${now}`, `One of your habits ${now}`], 'Look at it', () => edit(there, -1, back, back));
    else if (when) thing.tell(['No habit of yours does anything about that yet.'], 'Write about that', () => edit(blank(m.p, { p: m.p, key: when }), -1, back, back));
    else thing.none(eased ? 'What can be done about it now stands above.' : 'Nothing that a habit could wait for comes before that.');
  }, over(by: Habit) {
    const now = is(by);
    const say = quoted(`${sayName(game, life, by)}, which had a hand in it, ${sayDone(game, session, by)}.`);
    if (now) thing.tell([say], 'Look at it', () => edit(now, -1, back, back));
    else thing.none(say);
  }, tell(answer: Answer) {
    const [x, named] = [ask.h, first];
    const { word, way, of = x, once } = answer;
    // Beside what a hand can do nobody is told to leave it as it is.
    const ways = [false, true].map((brief) => sayAnswer(game, life, x, answer, m.vain !== undefined, brief)).map((say) => (eased ? say.replace(/^Leave it as it is\. /, '') : say));
    const idle = m.vain !== undefined && answer.worth.idle;
    // Where nothing helps, or only that night would have been better for it, there is nothing to press: its name leads to its cards.
    if ((word === 'leave' && !idle) || once) {
      // Whoever is known to be behind it can be laid to rest all the same, by whoever has read what that costs.
      const { own } = answer;
      if (ask.spares && own?.word === 'change' && own.way) thing.tell(ways, 'Try it like that', () => edit(x, own.way!.at, back, back, undefined, undefined, own.way!.draft));
      else if (ask.spares && is(x)?.on && !x.nature) thing.tell(own ? ways : [sayAllTheSame(game, life, answer.worth)], own || (answer.worth.odds.better <= 0 && (answer.worth.wish?.way ?? 0) <= 0) ? 'Let it rest' : 'Let it rest all the same', does(`“${nameIn(game, life, x)}” rests from now on.`, 'Wake it again', { do: 'rest', id: x.id, on: false }, { do: 'rest', id: x.id, on: true }));
      else thing.none(...ways);
      return false;
    }
    const which = `h${x.id}`;
    const [own, other] = [`“${nameIn(game, life, x)}”`, `“${nameIn(game, life, of)}”`];
    // One that only does nothing may rest, and that helps no night: its button stays with it.
    const top = topNow();
    const [at, say] = word === 'leave' || top === thing ? [thing, ways] : [top, sayAtTop(game, life, x, answer)];
    if (word === 'child' && game.offers(life, (p, k) => p === 'children' && k === 'let').some((o) => o.args.which === which)) at.tell(say, 'Let it have its way', does(`The child of ${own} has its way from now on, and ${own} rests.`, `Have ${own} back`, { do: 'deed', p: 'children', key: 'let', args: { which } }, { do: 'deed', p: 'children', key: 'home', args: { which: `h${life.nextHabit}` } }));
    else if (word === 'change') at.tell(say, 'Try it like that', () => edit(of, way!.at, back, back, undefined, undefined, way!.draft));
    else if (word === 'rest' || (word === 'leave' && idle)) at.tell(say, 'Let it rest', does(`${other} rests from now on.`, 'Wake it again', { do: 'rest', id: of.id, on: false }, { do: 'rest', id: of.id, on: true }));
    else at.tell(say, 'Rewrite it', () => edit(of, of === named ? card : -1, back, back));
    if (at === top && at !== thing) thing.as(at, ABOVE);
    return word !== 'leave';
  } };
  return { who: whose ? [] : who, els: [...(whose ? [whose.el] : []), ...(reason ? [reason.el] : [])], wait, ...(prove && { prove }), ask, says };
}

/** What the player wanted most when they left, as they said it. */
const sayYouWanted = (): string => (session.wished ? `You wanted ${sayWanted(game, subjectOf(session.wished))}.` : '');

/** Habits that have done in the night, for the first time, what the player had thought of. */
function wereRight(to: number, back: () => void): HTMLElement | false {
  const { life } = session;
  const last = rightOf(life)?.last;
  const all = last?.away && last.at === to ? last.all.flatMap(({ id, say }) => { const x = life.habits.find((y) => y.id === id); return x ? [{ x, say }] : []; }) : [];
  const each = ({ x, say }: (typeof all)[number], i: number) => [i === 0 ? '' : i === all.length - 1 ? ', and ' : ', ', wayIn(`“${nameIn(game, life, x)}”`, () => edit(x, -1, back, back)), sayAsOf(x, to), say && `${sayAsOf(x, to) && ','} ${say}`];
  return all.length > 0 && h('p', { class: 'were-right' }, `${all.length === 1 ? 'A habit' : `${all.length} habits`} did for the first time what you had written ${all.length === 1 ? 'it' : 'them'} for: `, ...all.flatMap(each),
    `. Nobody was there to be bored by it. That is ${last!.all.length * PAYS} ennui, now that you are.`);
}

/** Which parts of a morning somebody has opened or shut, by the night and their names: one that is laid out anew is as they had it. What happened is open where there is nothing else to say. */
const unfolded = new Set<string>();
/** Whoever wants the numbers of a night has them open the next morning as well: they were opened last if that was done an odd number of times. */
const OF_NIGHT = 'morning numbers';
const wantsNumbers = (): boolean => (session.said[OF_NIGHT] ?? 0) % 2 === 1;

/** `but` has been told already, and `more` is told with it. `lacks` is what places do without at this moment. */
function tellStory(story: Story, back: () => void, but: readonly Tale[] = [], more: readonly (HTMLElement | false)[] = [], lacks: readonly Lacks[] = []): HTMLElement {
  const night = session.night();
  const held = (x: Habit) => stoppedIn(x, story);
  // One that has opened since was not there to tell of.
  const newest = opened(session.life).findLast((id) => session.life.pastimes[id]!.opened < (story === session.life.story ? session.life.now : story.to));
  const all = tellers.tell(story);
  /** What is there for the first time and stays, and what came of something that a hand had paid for or promised. */
  const { news, became: paid, better, heads }: Sheet = story === night ? sheetOf(story) : { news: [], became: [], better: [] };
  const first = story === night ? foremost(game, session, [...news, ...[...paid, ...better].map(({ p }) => ({ p, kind: '' }))]) : undefined;
  // What a place lacks now goes before what is over, but for what somebody had been promised.
  const lacking = first && first.worst[0]?.promised === undefined ? lacks[0] : undefined;
  const [worst, best] = [(lacking && (ofLack(game, session, first!.worst, lacking.p, lacking.all) ?? first!.worst.find((x) => x.p === lacking.p))) ?? (lacking ? undefined : first?.worst[0]), first?.best[0]];
  const lost = first?.lost.find((x) => !worst?.kinds.includes(x.kinds[0]!));
  /** One part of the morning behind its heading, which says what it is about. */
  const part = (name: string, title: string, ...els: readonly (HTMLElement | false | undefined)[]): HTMLDetailsElement | false => {
    if (!els.some((x) => !!x)) return false;
    const key = `${story.to} ${name}`;
    const el = h('details', { class: 'part', 'data-row': `part ${name}`, open: name === 'numbers' ? wantsNumbers() : unfolded.has(key) !== (name === 'lines') }, h('summary', { onclick: () => { if (name === 'numbers') session.saying(OF_NIGHT); else unfolded[unfolded.has(key) ? 'delete' : 'add'](key); } }, title), ...els);
    return el;
  };
  /** The one sentence that the morning begins with, and whoever waits and will not wait long. Neither is told again further down. */
  const lead = story === night ? leadOf(game, session, paid) : undefined;
  const waits = story === night ? hastiest(session.life, others.all(session.life, '', opened(session.life)), paid) : undefined;
  const became = paid.filter((x) => x !== waits?.told && !(x.p === lead?.p && x.say === lead.say));
  const isLead = (t: Tale) => lead?.t?.p === t.p && lead.t.kind === t.kind;
  /** What is said about a trouble right under it, and the one thing that would help most, which is the first of all: what there is to do about that trouble, or else whatever most nights are best for. */
  const [thing, helpful] = [remedy('The page looks for what would have helped.', 'against', THREE), remedy('The page looks for something that would make most nights better.', 'else', THREE)];
  /** What a press does at once is said where it was, with the way back, on the same sheet laid out anew: all else on it goes by that. */
  const does = (say: string, key: string, input: Input, undo: Input) => () => {
    session.send(input);
    done = { night: story.to, at: pressedAt, say, key, undo, back: () => { done = undefined; session.send(undo); refresh(); back(); } };
    refresh();
    back();
  };
  /** The habit that the other one is about. */
  let about: number | undefined;
  /** What a hand can do about the trouble stands under it. What is lacking there beside another trouble comes after all that is said of that one, with what a hand can do about it. */
  const eased = worst && easedAt(worst);
  const ease = story === night && worst ? byHandNow(worst.p, eased) : undefined;
  const lackOf = (p: string) => { const place = session.life.pastimes[p]; return story === night && !(worst?.p === p && (worst.lack || eased)) && place ? game.pastimes.get(p)!.fares?.lacks?.(place.s)[0] : undefined; };
  /** What has only just been done here, and for which of the two. */
  const just = done?.night === story.to && isStill(game, session.life, done.undo) ? done : undefined;
  /** Whether something to do stands first already, and nobody is asked for a second thing there: what a press has just done, or whatever was found soonest. */
  let settled = just?.at === 'else';
  const top = () => (settled ? thing : helpful);
  const blame = worst && blamed(worst, story, !!ease, thing, top, does, back);
  const mine = story === night && morning(game, session, (x) => edit(x, -1, back, back), (x) => showVerdict(x, back), () => [blame?.ask?.proven ? blame.ask.h.id : undefined, about].flatMap((x) => x ?? []), best ? [best.h!, ...best.with].map((x) => x.id) : []);
  /** Where the player has changed something the best of that is named, and what else went best can wait. So it can where it is said how many there are of those whom somebody looks after, which is what they want to know first of all numbers. */
  const later = !!heads || (!!mine && !!mine.deeds);
  const reasons: { h: Habit; card: number; tell(say: string): void }[] = blame?.wait ? [blame.wait] : [];
  const why = (x: Habit, card: number, tell: (say: string) => void) => { reasons.push({ h: x, card, tell }); };
  const met = new Set<string>();
  const told = (tale: Tale) => tellBehind(tale, story, back, story === night ? back : undefined);
  /** One of the first things of a morning, with its place before it. */
  const outcome = (title: string, m: Outcome, way: 'worst' | 'best', who: readonly (string | HTMLElement)[], whose: readonly HTMLElement[], before: readonly HTMLElement[] = [], after: readonly HTMLElement[] = []) => part(way, `${title}: ${game.pastimes.get(m.p)!.name}`, h('section', { class: `foremost ${way}` }, ...before,
    h('p', {}, placed(m.p), m.line ? tellers.say(m.line, sayHere(m.line.t, met)) : m.say, ' ', ...who), ...whose, ...after));
  /** Whose doing the best was. What speaks against one of them can be known only later, and is said then where nobody loses their place over it. */
  let praise = best && doers(best, back);
  const praises = () => {
    if (!best || isSeen(praise)) return;
    const now = doers(best, back);
    if (now.textContent !== praise!.textContent) { praise!.replaceWith(now); praise = now; }
  };
  /** Something can be found to do where something went wrong for a habit, or where there are enough of them to look for the best. */
  const keyed = !!mine && (!!just || !!blame?.ask || !!blame?.prove || !!mine.finest);
  const against = just?.at === 'against' || (!!blame && (!!blame.ask || !!blame.prove));
  const asked = story === night && nights.morning(story.to, back);
  // What was lent has its line where it is said what went wrong, if anything did.
  const lent = asked && asked.lent;
  if (lent && !worst && lacks.length === 0) asked.el.append(lent);
  const lossOf = (m: Outcome | undefined) => (m?.line && m.h ? [h('p', { class: 'lost' }, m.p !== worst?.p && placed(m.p), tellers.say(m.line, sayHere(m.line.t, met)), ' ', ...linkTo(m.h, (x) => edit(x, m.line!.t.card, back, back)).link, ` did that. ${sayBoth(game, session, m.h, -1)}`.trimEnd())] : []);
  const sayLacking = ({ p, say }: Pick<Lacks, 'p' | 'say'>) => h('p', {}, p !== worst?.p && placed(p), wayIn(say, () => leaveFor(p)));
  const isAbout = ({ p }: Pick<Lacks, 'p'>) => p === worst?.p && !!worst.lack;
  /** Everything else that is lacking, first in the place of the trouble, also where that has been said on another morning: or what a hand can do there would be read as being about the trouble. */
  const alsoLacking = (): HTMLElement[] => {
    const here = worst && !lacks.some((x) => x.p === worst.p) ? lackOf(worst.p) : undefined;
    const key = here && byHandNow(worst!.p, here.what);
    const all = lacks.filter((x) => !isAbout(x)).sort((a, b) => Number(b.p === worst?.p) - Number(a.p === worst?.p));
    return [...(key ? [sayLacking({ p: worst!.p, say: here!.say }), key] : []), ...all.flatMap((x, i) => { const ease = i === 0 && !key ? byHandNow(x.p, lackOf(x.p)?.what) : undefined; return [sayLacking(x), ...(ease ? [ease] : [])]; })];
  };
  const [most, finest] = [
    worst ? outcome('What went most wrong', worst, 'worst', blame!.who, [...blame!.els, ...(ease ? [ease] : [])], lacks.filter(isAbout).map(sayLacking), [...(against ? [thing.el] : []), ...lossOf(lost), ...alsoLacking(), ...(lent ? [lent] : [])]) : lacks.length + (lost ? 1 : 0) > 0 && part('worst', 'What is wrong now', h('section', { class: 'foremost worst' }, ...lossOf(lost), ...alsoLacking(), lent)),
    best && outcome('What went best', best, 'best', [], [praise!]),
  ];
  // Behind all else it is one press away already.
  if (finest && later) finest.open = true;
  /** One of what the player wants said first of a night has its place there, and a sentence or two that nobody has heard. */
  const firsts = mine ? all.lines.filter((x) => x.first && !isLead(x.t) && ![worst, best].some((m) => m?.kinds.includes(`${x.t.p}.${x.t.kind}`))).slice(0, 1) : [];
  const sentences = (first?.sentences ?? []).filter((t) => !isLead(t));
  const lasting = (all: readonly Tale[]) => all.map((t, i) => (i > 0 && all[i - 1]!.p === t.p ? false : h('details', { class: 'brief for-good' }, h('summary', {}, h('span', {}, placed(t.p), all.slice(i).filter((x) => x.p === t.p).map((x) => sayHere(x, met)).join(' '))), ...all.slice(i).filter((x) => x.p === t.p && x.h > 0).map(told))));
  const sayBecame = (all: readonly { p: string; say: string }[]) => all.flatMap((x, i) => (all.findIndex((y) => y.p === x.p) < i ? [] : [h('p', { class: 'became' }, placed(x.p), all.filter((y) => y.p === x.p).map((y) => y.say).join(' '))]));
  /** One thing that is worth reading for itself has its place in front, whatever else there is. */
  const front = inFront(news.filter((t) => !isLead(t)), sentences, paid.length > 0);
  /** Where that is of a place in which somebody has waited, and nobody's doing, it is said with that. */
  const beside = front.news.filter((t) => t.h <= 0 && became.some((x) => x.p === t.p));
  const further = <T,>(all: readonly T[], some: readonly T[]) => all.filter((x) => !some.includes(x));
  const toFriends = (all: readonly Tale[]) => all.map((t) => h('p', { class: 'became' }, placed(t.p), sayHere(t, met)));
  const isTold = ({ t }: { t: Tale }) => [...news, ...sentences, ...firsts.map((x) => x.t), ...[worst, lost, best].flatMap((m) => m?.line?.t ?? [])].some((x) => x.p === t.p && x.kind === t.kind);
  const untold = all.lines.filter((x) => !isTold(x));
  const rest = all.rest.filter((x) => !isTold(x));
  const lines = untold.filter(({ t }) => !but.some((x) => x.at === t.at && x.p === t.p && x.kind === t.kind));
  const counts = Object.entries(story.counts).filter(([, n]) => n > 1).sort((a, b) => b[1] - a[1]).flatMap(([key, n]) => {
    const dot = key.indexOf('.');
    const tale = game.pastimes.get(key.slice(0, dot))?.tales[key.slice(dot + 1)];
    if (tale?.many) return [`${n} ${tale.many}.`];
    return tale?.say[0]?.length === 0 ? [`“${tale.say[0]({})}” ${n} times.`] : [];
  }).slice(0, 4);
  /** The line that the morning begins with is said once more behind all else, with how often that was and the card behind it. */
  const linesOf = (some = lines) => some.map((line) => tellers.line(line, sayHere(line.t, met), told(line.t)));
  const end = tellers.end({ ...all, rest }, told, story === (night ?? session.life.story));
  if (!mine) {
    return h('div', {},
      lines.length + but.length === 0 && h('p', {}, rest.length > 0 ? (tellers.asEver ? 'What happened has been told before, and the rest was not much.' : 'Nothing is said about it.') : 'Nothing happened. It took its time about it.'),
      ...linesOf(), ...more, counts.length > 0 && h('p', { class: 'note' }, 'And, less memorably: ' + counts.join(' ')), end);
  }
  const hands = ownHands(game, session);
  const bill = spending(game, session, (x) => edit(x, -1, back, back));
  const kin = family(game, session);
  // How every place went, also one of which there is no tale. It takes a moment to find out.
  const each = h('div', { class: 'each' });
  const tell = (book: Book) => {
    const every = sayEach(game, session.life, book);
    // Nobody is told of a place in the words of the night before.
    const was = session.went(story.to, Object.fromEntries(every.map((x) => [x.p, x.say])), before(session.life, story)?.to);
    each.replaceChildren(...every.filter((x) => was[x.p] !== x.say || x.p === newest).map((x) => x.el));
    for (const { h: x, card, tell: say } of reasons) say(book.why.mostly(x.id, card) ?? FORGOTTEN);
  };
  const offered = cures;
  let isAhead = !canLookAhead(session);
  /** How far the page has got with the habits. Once all numbers are known whoever has nothing to do begins with what is asked last of all, where nothing else helps. */
  const sayFar = (): void => {
    const [n, awake] = [judgedSoFar(game, session), session.life.habits.filter((x) => x.on).length];
    if (settled) return;
    helpful.waits((n >= awake && sayTrying(game, session)) || `The page looks for something that would make most nights better.${n < awake ? ` It has gone through ${n} of ${awake} habits.` : ''}`);
    if (isAhead || n < awake) return;
    isAhead = true;
    inFrames(anyWeak([], false), () => each.isConnected && !settled, BELOW);
  };
  /** All else that is asked takes minutes, and another evening may have begun meanwhile, or another habit: nothing is said of all of them before that is known as well. */
  const judgesRest = function* (): Generator<void, void> { if (!allJudged(game, session)) yield* judgeAll(game, session, sayFar, session.stayedAt); };
  // What is to be done about the habits is known last of all but one, and until then the sheet can be read.
  const after = function* (): Generator<void, void> {
    if (asked && asked.work) yield* asked.work;
    yield* mine.others();
    yield* judgeAll(game, session, sayFar, session.stayedAt);
    praises();
    if (asksAll) {
      const book = bookOf(session)!;
      const doer = yield* doerOfAll(game, session, book, worst!);
      if (doer.h) { blame!.ask!.found(doer); yield* helpAgainst(book); } else blame!.ask!.nobody(doer);
    }
    // What is to be done about a habit stands there at once. To look for a new one takes much longer.
    yield* helpMost();
    yield* judgesRest();
    mine.tell();
    yield* tryCures(game, session, offered);
    yield* findBetter(game, session, offered);
    yield* judgesRest();
    yield* helpMost(true);
    praises();
  };
  /** What helps most nights most of all, whatever that is about. */
  const helpMost = function* (last = false): Generator<void, void> {
    if (settled) return;
    const { life } = session;
    const room = (x: Tried) => { const old = x.wakes && life.habits.find((y) => y.id === x.draft.id); return !old || old.nature || cardsHeld(life) + roomFor(life, old) <= mind(life); };
    const held = yield* borneOut(game, session, bookOf(session)!, mostsOf(life.habits, (x) => verdictOf(game, session, x), offered.flatMap((x) => (x.helps && room(x.helps) ? [x.helps] : []))));
    if (settled) return;
    if (held) tellMost(held);
    else if (last && !(yield* tellIdea()) && !settled) {
      if (!allJudged(game, session)) {
        yield* judgesRest();
        return yield* helpMost(true);
      }
      settled = true;
      helpful.tell(['With the habits that you have now nothing that the page tried makes most nights better.'], 'Look at your habits', () => showHabits());
    }
  };
  /** Goes through what nobody sees to up to the first of it that something can be done about, for as long as nothing else has been told. */
  const anyWeak = function* (found: Weak[], isRead = true): Generator<void, void> {
    for (const _ of weakSpots(game, session, (all) => { found.push(...all.filter((x) => x.helps)); }, isRead)) { if (settled || found.length > 0) return; yield; }
  };
  /** Where nothing is to be done about those that there are, one could be written for what nobody sees to. How is not said, as on the page of habits. */
  const tellIdea = function* (): Generator<void, boolean> {
    const { life } = session;
    const found: Weak[] = [];
    if (canLookAhead(session)) yield* anyWeak(found);
    const [idea] = found;
    if (!idea || settled) return settled;
    writeAbout(idea, [idea, { ...idea, cause: undefined }].map((x) => `${sayWeak(game, life, x)} ${sayHelp(game, life, x)}`));
    return true;
  };
  const writeAbout = ({ when }: Weak, say: readonly string[]): void => {
    settled = true;
    helpful.tell(say, 'Write about that', () => edit(blank(when.p, when), -1, back, back));
  };
  /** Once there is a button nothing takes its place. */
  const tellMost = ({ most, last }: { most: Most; last?: LastNight }): void => {
    const { life } = session;
    settled = true;
    const [said, ofLast] = [sayMost(game, life, most), last && sayLastNight(last)];
    // That last night speaks against it is said in any case, once that is as much as would be worth doing something about.
    const isAgainst = !!last && speaksAgainst(last);
    const say = [...(ofLast && (isAgainst || last!.by > -MOVED) ? [`${said} ${ofLast}`] : []), ...(isAgainst ? [] : [said, ...sayBriefly(game, life, most)])];
    if (!('x' in most)) {
      const id = most.draft.id!;
      return most.wakes ? helpful.tell(say, 'Wake it', does(`“${nameIn(game, life, { id, name: most.draft.name })}” is awake from now on.`, 'Let it rest again', { do: 'rest', id, on: true }, { do: 'rest', id, on: false })) : helpful.tell(say, most.there ? 'Write it yourself' : 'See to it', () => edit(most.draft, -1, back, back));
    }
    const { x, v } = most;
    about = x.id;
    if (v.way?.child) kin.without(x.id);
    if (v.word === 'rest') helpful.tell(say, 'Let it rest', does(`“${nameIn(game, life, x)}” rests from now on.`, 'Wake it again', { do: 'rest', id: x.id, on: false }, { do: 'rest', id: x.id, on: true }));
    else helpful.tell(say, 'Try it like that', () => edit(x, v.way!.at, back, back, undefined, undefined, v.way!.draft));
  };
  /** The likeliest are asked beside all else that is found out, and before it, or whoever closes the sheet within a minute never reads any of it. An idea for a new habit is looked for meanwhile, and told once it is known that nothing is to be done about any of those: which of the two is found first is chance. */
  const soonest = (): void => {
    let [help, idea]: [Most | null | undefined, Weak | null | undefined] = [undefined, undefined];
    const alive = () => each.isConnected && !settled;
    /** What the habits are judged by is lived beside the rest whenever somebody has nothing to do, once both of these are over: nothing is to delay the first piece of advice. */
    const goesAhead = () => { if (help !== undefined && (idea !== undefined || !canLookAhead(session))) inFrames(livesAhead(game, session), () => each.isConnected, BELOW); };
    const ideaNow = () => { if (help === null && idea && alive()) writeAbout(idea, [`${sayWeak(game, session.life, idea)} Something can be done about it.`]); };
    inFrames((function* (): Generator<void, void> {
      const nights = new Map<Most, LastNight>();
      /** Whoever tries it is shown last night first of all, so one is told before that has nothing against it. */
      const bears = function* (most: Most): Generator<void, boolean> {
        const was = bookOf(session)?.was ?? ((yield* nightsOf(game, session.left!, story.to, [session.left!.habits])) as [Night])[0];
        const { last } = (yield* borneOut(game, session, { was }, [most]))!;
        if (last) nights.set(most, last);
        return !last || !speaksAgainst(last);
      };
      help = (yield* firstHelp(game, session, likeliest(session, worst?.h ? [worst.h] : []), bears)) ?? null;
      goesAhead();
      if (!help) return ideaNow();
      const last = nights.get(help);
      if (!settled) tellMost({ most: help, ...(last && { last }) });
    })(), alive, OPENED);
    if (canLookAhead(session)) inFrames((function* (): Generator<void, void> { idea = (yield* firstIdea(game, session)) ?? null; ideaNow(); goesAhead(); })(), alive, OPENED);
  };
  if (just) (just.at === 'against' ? thing : helpful).tell([just.say], just.key, just.back);
  const hear = (book: Book) => { if (book.was) { tell(book); bill?.tell(book); wanted?.tell(book); } mine.hear(book); hands?.tell(book); if (answered) kin.tell(book); };
  // Where there is nothing to begin with, as on a first morning, the story is told at once.
  const plainly = !worst && !best && lacks.length === 0;
  const said = !!mine.deeds || !!most || !!finest;
  /** What was wanted in the evening is the first of all numbers, and where it is not how many there are it has a line of its own. */
  const wanted = story === night && !heads?.wanted && !(mine && mine.answers) ? wantedLast(game, session, before(session.life, story)) : undefined;
  const meanwhile = h('p', {});
  const count = heads && lateDoor('heads', h('span', {}, !!heads.wanted && `${sayYouWanted()} `, wayTo(heads.p, game.pastimes.get(heads.p)!.name), sayHeads(heads)), meanwhile);
  let answered = false;
  /** Whether nobody is known yet to be behind the trouble, and all are to be asked. */
  let asksAll = false;
  /** What there is to do about whoever is behind it. */
  const helpAgainst = function* (book: Book): Generator<void, void> {
    const { ask, wait } = blame!;
    if (!ask) return;
    const those = byTurn(ask.h, knownDoer(book, worst!)?.hands.map((x) => x.x) ?? behindIt(book, worst!.kinds, session.left!.habits)).filter((x) => !wasLent(session.left, x.id));
    const seen = those.find((x) => isSeenTo(session, book.was!, x));
    if (seen) return ask.over(seen);
    const answer = yield* bestFor(game, session, book, ask.h, worst!.vain === undefined ? worst!.kinds : [], wait?.card, those);
    // What stands first is about that very habit, and has been said.
    const isSaid = settled && (answer.of ?? ask.h).id === about && answer.word !== 'leave';
    if (isSaid) thing.as(helpful, ABOVE);
    const helps = !isSaid && ask.tell(answer);
    // What a press has just done keeps its place there.
    settled ||= helps;
    if (helps && answer.word === 'child') kin.without(ask.h.id);
  };
  const soon = function* (book: Book): Generator<void, void> {
    const how = heads && between(game, heads, book);
    if (how) { meanwhile.textContent = how; count!.opens(true); }
    // Its two numbers are taken for somebody's doing by whoever reads them, so whether they are is said first of all.
    if (wanted) {
      const x = yield* wantedBy(game, session, book, session.wished!);
      const now = x?.by && session.life.habits.find((y) => y.id === x.by!.id);
      const name = x?.by && quoted(sayName(game, session.life, x.by));
      if (x) wanted.adds(quoted(x.brief(name ?? '')), ...(now ? [wayIn(name!, () => edit(now, -1, back, back)), '. '] : []), ...(x.full ? [x.full] : []));
    }
    const chosen = !!blame?.prove && blame.prove.found(yield* proofOf(game, session, book, worst!, blame.prove.habits, true));
    const { rests } = blame?.prove?.known ?? {};
    const woken = rests && (rests.nature || cardsHeld(session.life) + roomFor(session.life, rests) <= mind(session.life)) ? yield* ifWoken(game, session, rests, worst!.kinds) : undefined;
    // What has been done about it is all that is still to be said, and whose doing it was stays said.
    if (just?.at === 'against') { const doer = knownDoer(book, worst!); if (doer?.h && !blame?.prove?.by) blame?.says?.(doer); }
    else if (chosen) { /* It leads to whatever that comes of. */ }
    else if (woken !== undefined) {
      const at = top();
      settled = true;
      const name = sayName(game, session.life, rests!);
      at.tell([`There is less of what went most wrong with ${name} awake${woken >= ACT ? `, and most nights are better, by ${points(woken)}` : ''}.`], 'Wake it', does(`${name} is awake from now on.`, 'Let it rest again', { do: 'rest', id: rests!.id, on: true }, { do: 'rest', id: rests!.id, on: false }));
      if (at !== thing) thing.as(at, ABOVE);
    } else if (blame?.ask && !blame.prove?.known) {
      const { ask, prove } = blame;
      const [by, isGuard] = [prove?.by, !ask.looks];
      // What a change of the evening did is held against the habit as it was, and nobody knows what there is without it.
      if (by) [ask.h, ask.proven, ask.spares] = [by, true, prove!.isSpared!];
      const doer = by || isGuard ? undefined : ask.shared ? yield* doerOf(game, session, book, worst!) : knownDoer(book, worst!);
      if (doer?.h) ask.found(doer);
      if (by || isGuard || doer?.h) yield* helpAgainst(book);
      else if (doer?.asked) ask.nobody(doer);
      // All the others are asked once it is known what each of them is worth: those nights are lived in any case.
      else asksAll = true;
    // Something has been done about it since, or it comes of no habit that is in force: whose doing it was has said so.
    } else thing.el.hidden = true;
    // Nobody is told twice of the same child.
    answered = true;
    kin.tell(book);
    const hand = heads && (yield* handIn(game, session, heads, book));
    yield* mine.judge(hand, heads?.many);
    if (!hand) return void (how && hand === null && (meanwhile.textContent = `${how} ${NOBODY}`));
    const [now, name] = [session.life.habits.find((x) => x.id === hand.h.id), `“${nameIn(game, session.life, hand.h)}”`];
    const say = sayHand(how!, name, hand);
    const at = say.indexOf(name);
    meanwhile.replaceChildren(say.slice(0, at), now ? wayIn(name, () => edit(now, -1, back, back)) : name, say.slice(at + name.length), ' So it is on nights to come as well.');
  };
  // The two nights beside each other are what whoever writes habits comes for.
  const sides = canLookBack(session) ? [h('button', { class: 'wide', onclick: () => showAgain(back) }, loanOf(session.left) ? 'See it without what was lent' : besides() ? 'See it without what you changed' : 'Go through it again')] : [];
  /** By what a sentence is told from one of another place, and the way to whatever it is about. */
  const about_ = lead && h('p', { class: 'about-it' }, wayTo(lead.p, game.pastimes.get(lead.p)!.name), ...(lead.h ? [': ', wayIn(`“${nameIn(game, session.life, lead.h)}”`, () => edit(lead.h!, -1, back, back))] : []));
  /** What is lacking that a hand can do something about at once, first in the place of the trouble. */
  const lacksNow = () => {
    for (const p of new Set([...(worst ? [worst.p] : []), ...lacks.map((x) => x.p)])) for (const { say, what } of game.pastimes.get(p)!.fares?.lacks?.(session.life.pastimes[p]!.s) ?? []) {
      const key = byHandNow(p, what, 1);
      if (key) return h('section', { class: 'wants-you' }, h('p', {}, placed(p), say), key);
    }
    return undefined;
  };
  /** The one thing that wants the player now: whoever waits and will not wait long, or else the night that was asked for, or else what is lacking and a hand can see to, or else what would help most. */
  const wants = (say: string, name: string, go: () => void) => h('section', { class: 'wants-you' }, h('p', {}, say), h('div', { class: 'row' }, h('button', { class: 'main', onclick: go }, name)));
  const askedFor = asked && part('asked', asked.title, asked.el);
  const now = waits ? wants(waits.say, `Go to ${thePlace(game.pastimes.get(waits.who.p)!.name)}`, () => { sheet.close(); if (waits.who.want === undefined) goTo(waits.who.p, waits.who.at); else leadTo(waits.who.p, waits.who.want); })
    : asked && askedFor ? wants(asked.said, asked.go ? 'See what was in the way' : 'See what came of it', asked.go ?? (() => { askedFor.open = true; askedFor.scrollIntoView({ block: 'start' }); })) : story === night ? lacksNow() : undefined;
  if (asked && waits) asked.el.prepend(h('p', {}, asked.said));
  const helps = keyed && h('section', { class: 'foremost helps-most' }, helpful.el);
  const theirs = [...became, ...beside.map((t) => ({ p: t.p, say: sayHere(t, met) }))];
  const fresh = [...lasting(further(front.news, beside)), ...sayBecame(better),
    ...firsts.map((x) => h('details', { class: 'brief' }, h('summary', {}, h('span', {}, placed(x.t.p), tellers.say(x, sayHere(x.t, met)))), told(x.t))),
    ...toFriends(front.sentences)];
  const inPlaces = (all: readonly { p: string }[]) => listed([...new Set(all.map((x) => thePlace(game.pastimes.get(x.p)!.name)))]);
  const changes = changed(loanOf(session.left)?.own ?? session.left!.habits, session.tried ?? {}).length;
  const page = h('div', { class: 'first-things' },
    lead && h('div', { class: 'lead' }, h('p', {}, lead.t ? sayHere(lead.t, met) : lead.say), about_),
    now ?? (helps && h('section', { class: 'wants-you' }, h('h3', {}, 'What would help most'), helps)),
    // All else is behind its heading, in the order in which it was wanted: what they had been asked for, whom they had to do with, what they have changed.
    now && helps && part('helps', 'What would help most', helps), askedFor,
    theirs.length > 0 && part('theirs', `What you had left in ${inPlaces(theirs)}`, ...sayBecame(theirs)),
    part('numbers', `In numbers: the night${changes > 0 ? `, and ${changes === 1 ? 'what you changed' : `your ${changes} changes`}` : ''}`, story === night && wereRight(story.to, back), (count || mine.deeds) && h('section', { class: 'morning own' }, count?.el, ...(mine.deeds || []), ...sides, mine.deeds && numbers()),
      ...(count || mine.deeds ? [] : sides), wanted?.el, !later && !finest && mine.finest, !later && !finest && mine.finest && numbers(), !!bill && session.used * 2 >= session.left!.ennui && bill.el),
    most, !later && finest,
    plainly && lines.some((x) => !isLead(x.t)) && part('lines', 'What happened', ...linesOf(lines.filter((x) => !isLead(x.t)))),
    fresh.length > 0 && part('news', `What is new in ${inPlaces([...further(front.news, beside), ...better, ...firsts.map((x) => x.t), ...front.sentences])}`, ...fresh),
    !lead && !said && news.length + paid.length + better.length + sentences.length + lines.length === 0 && h('p', {}, rest.length > 0 ? 'What happened has been told before, and the rest was not much.' : 'Nothing happened. It took its time about it.'),
    ...(keyed ? [] : more),
    h('details', { class: 'part the-rest' }, h('summary', {}, 'All else of the night'),
      ...toFriends(further(sentences, front.sentences)), ...lasting(further(news.filter((t) => !isLead(t)), front.news)), later && (finest || mine.finest), ...(lead?.t && lead.t.h > 0 && !lines.some((x) => isLead(x.t)) ? lasting([lead.t]) : []), ...linesOf(plainly ? lines.filter((x) => isLead(x.t)) : lines), howItStands(story),
      // What does harm is named before anything that nobody has done.
      mine.count, ...(keyed ? more : []), hands?.el, bill && session.used * 2 < session.left!.ennui && bill.el, kin.el,
      ...tellUnanswered({ unanswered: story.unanswered, was: nightsBefore(session.life, story).map((x) => x.unanswered), cured: session.cured(story.to), stop: held, told: [...(worst?.h ? [worst.h.id] : []), ...lines.filter((x) => (!x.short || x.again) && x.t.p !== 'telling' && x.t.card > 0).map((x) => x.t.h)], back, why }),
      each, !unnamed() && end, h('div', { class: 'row' }, keepKey(session))),
    // Who it is that tells all this is asked by whoever has read to the end.
    unnamed() && end);
  // What has been read by the time that somebody comes back takes less room, and all that is below it is under their finger again.
  for (const [i, el] of [...page.children].entries()) (el as HTMLElement).dataset.row ??= `morning ${i}`;
  const book = goThrough(game, session, () => each.isConnected, hear, { first: soon, ways: kin.ways, tried: after() });
  if (book) hear(book);
  if (keyed) soonest();
  return page;
}
/** Whether it can be asked by whom a story is told. */
const unnamed = () => isFound(tellingOf(session.life));

/** So many things that have just gone wrong are told of. */
const JUST_NOW = 3;
/** What has gone wrong in the last few minutes, for as long as it can still be asked what another habit would have made of it. */
function tellJustNow(back: () => void): { tale?: Tale | undefined; el: HTMLElement }[] {
  const { life } = session;
  return matters(game, session).flatMap((matter) => {
    const { tale, call } = matter;
    const habit = tale ? life.habits.find((x) => x.id === tale.h && x.made <= tale.at) : life.habits.findLast((x) => x.on && x.when.p === call.p && x.when.key === call.key);
    const draft = call && !habit && answerTo(game, life, call, false);
    const rests = draft && life.habits.find((x) => !x.on && x.when.p === call.p && x.when.key === call.key);
    if (!habit && !draft) return [];
    const last = habit?.calls.findLast((c) => c.card > 0)?.card;
    if (call && habit && !last) return [];
    // Where it had better rest on that is all there is to say, and no key says anything else.
    const wake = rests && waking(rests, back);
    return [{ tale, rests: !!rests, el: h('article', {}, h('p', {}, !!tale && tale.p !== shown && h('small', { class: 'of' }, `${game.pastimes.get(tale.p)!.name}: `), tale ? sayHere(tale) : sayMatter(game, life, matter)),
      tale ? tellBehind(tale, life.story, back, undefined, matter)
        : habit ? behind(habit, last!, `“${nameIn(game, life, habit)}” ${last! <= habit.ifs.length ? 'was held back by this card' : 'tried this, and it did no good'}.`, back, undefined, undefined, matter)
          : rests ? h('div', {}, h('div', { class: 'row' }, h('span', { class: 'note' }, `“${nameIn(game, life, rests)}” does something about it, and is resting.`), wake || ''), foretoldAlone(game, session, rests, ASLEEP, (v) => { if (wake) wake.hidden = v.word === 'rest'; }))
            : seeTo(draft as HabitDraft, back, undefined, matter)) }];
  }).sort((a, b) => Number(a.rests) - Number(b.rests)).slice(0, JUST_NOW);
}

/** So many of what is worth reading twice are in sight. */
const TWICE = 2;
/** And of those that are about somebody whom they have picked out, and what is beside them. */
const THEIRS = 3;
/** What was large, what came of what somebody has worked for, and of those whom they have done something with: the narrator goes on to the next thing, and here it can be read again. What nobody could read (`gone`) stands by itself, before all else. */
function tellKept(gone: readonly Tale[]): { missed: HTMLElement | false; twice: HTMLElement | false } {
  const { life } = session;
  type Kept = Pick<Tale, 'at' | 'p' | 'kind' | 'd' | 'way'> & { first?: true };
  const list = (all: readonly Kept[]) => h('ul', { class: 'kept-told' }, ...all.map((t) => h('li', {}, t.p !== shown && game.pastimes.get(t.p)!.no > 0 && placed(t.p), sayTale({ w: 0, h: 0, card: 0, ...t }, game.pastimes), h('span', { class: 'note' }, ` ${capital(sayTime(life.now - t.at))} ago.`))));
  const told: Kept[] = opened(life).flatMap((id) => pages[id]?.kept?.(asNamed(game, life)) ?? []);
  const all = ([...told, ...session.earned.filter((t) => !told.some((x) => isSame(x, t)))] as Kept[]).filter((t) => !gone.some((x) => isSame(x, t))).sort((a, b) => Number(!!b.first) - Number(!!a.first) || b.at - a.at);
  // Two of one place read like one another, but not of those whom they have picked out.
  const front = all.filter((x, i) => x.first || all.findIndex((y) => y.p === x.p) === i).slice(0, Math.max(TWICE, all.filter((x) => x.first).length && THEIRS));
  const more = all.filter((x) => !front.includes(x));
  return { missed: gone.length > 0 && h('section', {}, h('h3', {}, 'What you may have missed'), list(gone)),
    twice: all.length > 0 && h('section', {}, h('h3', {}, 'Worth reading twice'), list(front), more.length > 0 && h('details', { class: 'by-place' }, h('summary', {}, `${more.length} more like that`), list(more))) };
}

/** What each of these is called on the page of what is written beforehand. */
const HOWS: readonly [How, string][] = [['all', 'Everything'], ['bad', 'Only what goes wrong'], ['none', 'Nothing']];
/** Who crosses out what the Chronicle has written, and what can be done about it. */
function showForetold() {
  session.catchUp();
  const { life } = session;
  const s = foretoldOf(life);
  if (!s) return;
  session.saying('foretold');
  const ill = 'signal:foretold.ill' in life.firsts || 'signal:foretold.ill' in life.known;
  open('Written before it happens', h('div', {},
    h('p', {}, 'In this life the Chronicle writes down what it will have to tell within the next minute, if nobody does anything. Mostly it is right.'),
    h('p', {}, 'Whatever you do in the meantime can keep that from happening. Then it is crossed out. Nobody but you ever does that.'),
    h('p', { class: 'note' }, s.written.length > 0 ? 'What is written at this moment:' : 'Nothing is written at this moment.'),
    ...s.written.map((w) => h('p', {}, h('small', { class: 'of' }, `${game.pastimes.get(w.p)!.name}: `), quoted(`“${w.text}”`))),
    h('p', { class: 'note' }, 'So much of it is written beforehand:'),
    h('div', { class: 'row' }, ...HOWS.map(([how, say]) => h('button', { 'aria-pressed': String(s.how === how), class: s.how === how && 'main', onclick: () => { doDeed('foretold', 'pencil', { how }); showForetold(); } }, say))),
    ill && life.habits.length > 0 && h('p', { class: 'note' }, 'A habit can read it as well, and do something before it happens. ', h('button', { class: 'who-did', onclick: () => edit(blank(shown, { p: 'foretold', key: 'ill' }), -1, () => sheet.close()) }, 'Write one'))));
}

/** Those of the older stories that somebody has opened, by when they ended. */
const reopened = new Set<number>();
/** A story that is older than the last night: when it was, and the best line of it. The rest is behind that, and laid out once somebody wants to read it. */
function olderOne(s: Story, best: Line | undefined, back: () => void): HTMLElement {
  const lay = () => { if (el.childElementCount < 2) el.append(tellStory(s, back)); };
  const el: HTMLDetailsElement = h('details', { class: 'older', 'data-row': `story ${s.to}`, open: reopened.has(s.to), ontoggle: () => { reopened[el.open ? 'add' : 'delete'](s.to); if (el.open) lay(); } },
    h('summary', {}, h('span', {}, h('small', {}, `${capital(sayTime(session.life.now - s.to))} ago, over ${sayTime(s.to - s.from)}${best && game.pastimes.get(best.t.p)!.no > 0 ? `. ${game.pastimes.get(best.t.p)!.name}:` : '.'}`), best ? tellers.say(best) : 'Nothing much.')));
  if (el.open) lay();
  return el;
}
/** `at` is where on it they were. What nobody could read comes first, then what can still be asked about, and then one story after the other: of what is older than the last night the best line is enough. */
function showStory(at?: Place) {
  cures = [];
  const { life } = session;
  let place = at;
  const back = () => showStory(place);
  const now = tellJustNow(back);
  const told = now.flatMap((x) => x.tale ?? []);
  const gone = missed.show().filter((t) => !told.some((x) => isSame(x, t)));
  const { missed: unheard, twice } = tellKept(gone);
  const past = life.past.filter((s) => s.best.length > 0).slice(-8).reverse();
  const since = session.night()?.to ?? past[0]?.to ?? 0;
  const [near, far] = [past.filter((s) => s.to >= since), past.filter((s) => s.to < since)];
  const best = bestOf(game.pastimes, far.map((s) => tellers.tell(s).lines));
  open('Chronicle', h('div', { class: 'chronicle' },
    unheard,
    ...(now.length > 0 ? [h('h3', {}, 'Just now'), ...now.map((x) => x.el)] : []),
    h('h3', {}, 'Since you sat down'), tellStory(life.story, back, [...told, ...gone]),
    twice,
    ...near.flatMap((s) => [h('h3', {}, `${capital(sayTime(life.now - s.to))} ago, over ${sayTime(s.to - s.from)}`), tellStory(s, back)]),
    far.length > 0 && h('h3', {}, 'Before that'), ...far.map((s, i) => olderOne(s, best[i], back)),
    !!foretoldOf(life) && h('p', { class: 'note' }, 'It is written before it happens. ', h('button', { class: 'who-did', onclick: () => showForetold() }, 'Who crosses things out?'))), at);
  notes(sheet.querySelector('.chronicle')!, (x) => { place = x; });
}

function welcomeBack() {
  if (session.away === 0) return;
  const away = session.away;
  session.away = 0;
  spoken = session.life.lately.at(-1);
  // After a break what was large is there still. After a night there is the story of it, and what was before it is in the Chronicle.
  leaves(waiting.filter((t) => stays(t) && away < 3600));
  if (away >= 3600) {
    misses(...onLines().filter((t) => t.at <= session.life.now - away));
    forgets();
    heardOf.forget();
  }
  tellUnread();
  const { unbored } = session;
  if (unbored) session.told();
  const ready = readyFor(session.life, session.night()!, session.said);
  if (ready) session.saying(ready.what);
  const lacks = session.lacks();
  /** It stands there until somebody has done it, whatever else of the sheet is gone into. */
  const hint = () => {
    if (ready?.what === 'again' && !canLookBack(session)) {
      return h('p', { class: 'ready' }, 'The same night can be lived again, with one word changed. ', h('button', { onclick: () => {
        session.send({ do: 'lookBack' });
        edit(session.life.habits.find((x) => x.id === ready.habit.id) ?? ready.habit, -1, tell, tell);
        sheet.querySelector('.editor')!.before(h('p', {}, SLEEPLESS));
      } }, `Try it on “${nameIn(game, session.life, ready.habit)}”`));
    }
    return ready?.what === 'several' && session.said.several !== KNOWN
      && h('p', { class: 'ready' }, 'Many of your habits were at work, and it might have gone better without some of them. ', h('button', { onclick: () => showTogether(tell) }, 'Leave out several, and see'));
  };
  let place: Place | undefined;
  const tell = () => {
    cures = [];
    // After what happened, and before how each place went.
    const story = tellStory(session.night()!, tell, [], [unbored && h('p', { class: 'note' }, 'You have not been bored once in all that time. It is being here that does it.'), hint() || false], lacks);
    notes(story, (x) => { place = x; });
    open(`You were gone for ${sayTime(away)}`, story, place);
  };
  tell();
  if (sheet.querySelector('.scale')) {
    session.saying('scale');
    explained = session.left;
  }
}

/** Another life is on the page than a moment ago. */
function renew() {
  sheet.close();
  forgets();
  missed.forget();
  heardOf.forget();
  wanted = [];
  voice.replaceChildren();
  waiting.length = 0;
  unread.forget();
  brief = undefined;
  reminded.clear();
  righted = rightOf(session.life)?.last?.at;
  troubles = [];
  quiet = 0;
  newest = '';
  spoken = session.ended ? undefined : session.life.lately.at(-1);
  refresh();
}

function showEnd() {
  session.catchUp();
  session.knows('keeping');
  open('What you will remember', choosing(game, session, (keep) => { session.end(keep); renew(); }, () => sheet.close()));
}

function showLife() {
  const text = h('textarea', { 'aria-label': 'This life, as text', rows: 5, spellcheck: 'false' });
  text.value = btoa(unescape(encodeURIComponent(session.text())));
  const status = h('p', { class: 'note', role: 'status' }, 'This is your whole life. Keep a copy, or paste one from elsewhere.');
  const end = h('button', {
    onclick: () => {
      if (end.dataset.sure) {
        session.restart();
        waiting.length = 0;
        forgets();
        location.reload();
      }
      end.dataset.sure = 'yes';
      end.textContent = 'Really forget everything';
    },
  }, 'Start from nothing');
  const rules = session.life.twists.slice(1).filter((id) => Object.keys(session.life.firsts).some((k) => k.startsWith(`rule:${id}.`)));
  open(session.life.no === 1 ? 'This life' : `This life, which is number ${session.life.no}`, h('div', {},
    rules.length > 0 && h('div', {}, h('p', {}, 'What is so in this one:'), h('ul', {}, ...rules.map((id) => h('li', {}, twists.find((t) => t.id === id)!.rule)))),
    isOver(session.life) && h('button', { class: 'wide', onclick: () => showEnd() }, 'Look back on this life'),
    session.ended && h('button', { class: 'wide', onclick: () => { session.takeBack(); renew(); } }, 'Take the end of the last one back'),
    text, status, h('div', { class: 'row' },
    h('button', {
      onclick: async () => {
        text.select();
        await navigator.clipboard.writeText(text.value).catch(() => document.execCommand('copy'));
        status.textContent = 'Copied.';
      },
    }, 'Copy'),
    h('button', {
      onclick: () => {
        try {
          session.bring(decodeURIComponent(escape(atob(text.value.trim()))));
          waiting.length = 0;
          forgets();
          location.reload();
        } catch {
          status.textContent = 'That is nobody’s life. Nothing was changed.';
        }
      },
    }, 'Live this one instead'),
    end),
    h('p', { class: 'note' }, h('a', { href: './devlog.html' }, 'What was played, and what was dull'))));
}

document.addEventListener('keydown', (e) => {
  // Enter and the space bar press the way out themselves, and what is meant for the browser is not meant for the chair.
  if (resting() && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && !/^(Shift|Control|Alt|Meta|AltGraph|Enter| |F\d+)$/.test(e.key)) {
    e.preventDefault();
    return getUp();
  }
  if (sheet.open || e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement).matches('input, textarea, select')) return;
  const n = Number(e.key);
  const key = n >= 1 && bar.querySelectorAll<HTMLElement>(':scope > .deed > button')[n - 1];
  // What a page has put away behind something of its own is not there to be pressed.
  if (key && key.checkVisibility({ visibilityProperty: true })) key.click();
});
addEventListener('wheel', () => getUp(), { passive: true });
// A screen reader or a switch only ever clicks.
for (const sign of ['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchmove', 'click', 'input'])
  addEventListener(sign, () => { session.stir(); stirs(); }, { passive: true });
addEventListener('click', (e) => pressed(e.target as Node), true);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    session.catchUp();
    // Nobody looks at a page that is not on the screen.
    session.page = '';
    session.keep();
  } else {
    // Until now nobody could see it.
    lines.top?.stands.passes(performance.now(), false);
    session.catchUp();
    // It is there before anything is found out for the morning: how the nights of this evening begin goes by it.
    session.page = shown;
    tick();
  }
});
addEventListener('pagehide', () => session.keep());

// What nobody had read when the page was closed waits there still.
for (const t of session.waits) {
  kept.keeps(t);
  if (helpAt(t) !== undefined) helpable.add(t);
}
waiting.push(...session.waits);
function tick() {
  holds();
  session.catchUp();
  // Whoever has nodded off or was gone is not sitting there any more.
  if (resting() && !sitting(session.life)) getUp();
  refresh();
  welcomeBack();
}
/** Whether what can wait was folded up when that was last looked at. */
let folded = false;
function frame(ms: number) {
  instance?.draw(asNamed(game, session.life), ms);
  fold.look();
  // What stands beside what there is to do is somewhere else then, and at once. A press may have turned it since the last frame.
  if (fold.is !== folded) {
    folded = fold.is;
    refresh();
  }
  // The story of an absence is told before anything that is on offer, and what is folded up is told of when it is back.
  if (!sheet.open && session.away === 0 && fold.shows) offers.tell();
  requestAnimationFrame(frame);
}
if (session.trouble) open('Something is wrong with your past', h('p', {}, `${session.trouble} It has been set aside untouched, and this is a new life.`));
// A page that is opened anew is opened by a hand.
if (sitting(session.life)) session.send({ do: 'deed', p: still.id, key: 'go' });
met.begins();
tick();
tellUnread();
setInterval(() => { if (!document.hidden) tick(); }, 500);
setInterval(() => { if (!document.hidden) session.keepSoon(); }, 10_000);
requestAnimationFrame(frame);
