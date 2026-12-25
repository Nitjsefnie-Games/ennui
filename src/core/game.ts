import { createBeside, withoutPast } from './beside.ts';
import { BLANK_COST, bores, canLeave, fresh, forming, habitCost, inTurn, isAsked, isLeave, isOutdated, isSpoiling, leaves, livedWith, meetsNews, mind, mindful, nameOf, cardsHeld, giveBack, givesBack, backFor, NATURAL, natureCost, owing, passes, pay, priceOf, refusal, REST, rest, roomFor, spoils, titleOf, wasRight, watch, wordsOn, written } from './habits.ts';
import { remember as rememberTaken, witnessed } from './harm.ts';
import { dealAfter, goesAlong, isDone, isJustBack, isOver, keepable, MEMORIES, placesIn, reserved, twistsAfter } from './lives.ts';
import { below, mix } from './rand.ts';
import { titles } from './vary.ts';
import { closeStory, keepLast, LATELY, newStory, record, sayTale, type Stood } from './chronicle.ts';
import type { Args, Call, Ctx, DeedSpec, DoCard, Doing, Done, FirstKind, Habit, HabitDraft, House, How, Hush, IfCard, Input, Keepsake, Life, Memory, Mind, Option, Pastime, Room, SenseSpec, Tale, TaleData, Tick, Touch, Twist, Visit, Wear, WhenCard } from './types.ts';

export { fresh } from './habits.ts';

export const VERSION = 13;
/** Signals answered in one moment before the game decides that habits are chasing each other. */
const KNOT = 64;
/** What a habit from a blank page costs. */
export { BLANK_COST };

/** How often something comes up in one story before it cannot be overheard. */
export const NAGGING = 3;
/** How many of the last times it was called a habit remembers. */
const CALLS = 5;
/** How many of the last signals are remembered. */
const HEARD = 8;
/** How many things are left be at a time. Whoever is asked again about the oldest of more than that can leave it be again. */
const HUSHED = 40;
/** How many of the last things that ennui was used up for are remembered. */
export const SPENT = 8;
/** For so many seconds after they were last there somebody may have seen what habits do. */
const SEEING = 60;
/** Once nobody has been there for this long, everything goes this many times slower: a month away stays short to live. */
const DESERTED = 3 * 86_400;
const SLOWER = 4;

/** Watches a life being lived without having any part in it. */
export interface Witness {
  /** `did` are the deeds that could be done, whether or not they did any good. One that was held back by another is heard of as well. */
  call(h: Habit, call: Call, did: readonly DoCard[]): void;
  /** A habit is about to look at its cards, and has done nothing yet. `look` gives what each pastime has before it: with that whoever watches can read senses here and in `call`, and so know what this habit has changed. */
  asks?(h: Habit, look: (p: string) => Ctx): void;
  /** Nobody asks this life for its story afterwards, only for its tales as they are told: they are counted, and nothing else is kept of them. */
  unkept?: true;
  /** `worth` is what it weighs before a rule of the life has kept it from being said aloud, and `name` its kind in full, `pastime.kind`: one that is put together anew each time is looked up far more slowly. */
  tale(t: Tale, worth: number, name: string): void;
  /** Something was signalled, whether or not any habit waits for it. Nothing has been done about it yet. `name` is what it is in full, `pastime.key`. */
  signal?(at: Tick, p: string, key: string, s: unknown, ctx: Ctx, name: string): void;
  /** A card of a habit could not be done, or did no good when it was (`tried`). The state is as it is at that moment, and only to be read. */
  stuck?(h: Habit, card: number, tried: boolean, s: unknown, ctx: Ctx): void;
  /** What a hand did cannot be done this time, and what is in the way, where the pastime has a word for it. Only heard of by `along`. */
  late?(at: Tick, card: DoCard, because?: string): void;
  /** A habit has used up so much ennui, and for what: as in `Ctx.spend`. */
  spent?(h: Habit, n: number, what: string): void;
  /** A habit has done something to these things of a pastime. */
  touched?(h: Habit, at: Tick, p: string, all: readonly Touch[]): void;
  /** One pastime has sent something to another. Whatever is signalled there in that moment comes of it. */
  sent?(at: Tick, from: string, key: string, to: string): void;
}

export interface Game {
  readonly pastimes: ReadonlyMap<string, Pastime>;
  begin(seed: number, deal?: readonly string[]): Life;
  /** The whole game. Never changes `life`. An input that is not possible changes nothing. */
  step(life: Life, input: Input, witness?: Witness): Life;
  /**
   * Time passing, with a stop at each of these moments, as cheap as one pass. It is the same life each time and goes on
   * changing: whoever wants to keep something of it copies it. With `doings`, however few, it is a life that is only looked at,
   * unless there are inputs among them: then it is lived as it was when they were given.
   */
  along(life: Life, stops: Iterable<Tick>, witness?: Witness, doings?: readonly (Doing | Done)[]): Generator<Readonly<Life>, void>;
  /** What a hand can do now. `of` picks the deeds that are asked about: some have thousands of ways to do them. */
  offers(life: Life, of?: (p: string, key: string) => boolean): { p: string; key: string; args: Args }[];
  /** The deeds among those, each once: far quicker than every way to do them. */
  doable(life: Life): { p: string; key: string }[];
  /** Reads a pastime's senses and amounts without changing anything. */
  look(life: Life, p: string): Ctx;
  /** Everything that could be kept of a life. */
  keepable(life: Life): Keepsake[];
}

type Passing = Extract<Input, { do: 'pass' }>;

/** For whoever did nothing, and for a tale without any names. So many are asked for in a month that they are not made anew. */
const NONE: readonly never[] = [];
const NOTHING: TaleData = {};
const NO_ARGS: Args = {};

/** One thing that can be signalled, by its full name, and whether it has been heard in this step. */
interface Signalled extends WhenCard {
  name: string;
  home: Home;
  met: boolean;
  /** As in `SignalSpec`. */
  quiet: boolean;
  /** The habits that wait for it, of this list. Whoever changes which habits there are puts another list there or makes it longer. */
  waiting: Habit[];
  of: readonly Habit[] | undefined;
  among: number;
}

/** A pastime or rule that is open, with what is asked of it again and again. */
interface Home {
  id: string;
  place: Life['pastimes'][string];
  spec: Pastime;
  /** Its `beat` and whether it says what it lacks, at hand: no two specs are alike, and to look anything up in one of ten takes as long as a beat. */
  beat: Pastime['beat'];
  lacks: boolean;
  ctx: Ctx;
  /** How many times slower it goes once everybody has long been gone. */
  slower: number;
  /** Whether its state is this life's alone. Until something happens there it is that of the life before, and only to be read: whoever changes it asks `mine` for it. */
  own: boolean;
  /** The deeds that nobody could do yet, in their order, once that has been asked: those next to each other that share what they need are together. */
  unmet: { needs: DeedSpec<unknown>['needs']; deeds: (Able & { key: string })[] }[] | undefined;
}

/** What is asked of a deed all the time. No two specs have the same fields, and to look one up among all of them takes as long as what it answers. */
type Able = { [K in 'slots' | 'can' | 'act' | 'touches' | 'aside']: DeedSpec<unknown>[K] | undefined } & Pick<DeedSpec<unknown>, 'can' | 'act'>;
const ableOf = ({ slots, can, act, touches, aside }: DeedSpec<unknown>): Able => ({ slots, can, act, touches, aside });

/** What a card is about, so that it is not looked up by its names at every call. */
interface Meant {
  home: Home | undefined;
  leave: boolean;
  deed: Able | undefined;
  read: SenseSpec<unknown>['read'] | undefined;
}

/** What the cards of a habit are about, and whether how they have answered is written down for this life alone yet: until it is called that is the same as in the life before. */
interface Meaning {
  h: Habit;
  ifs: Meant[];
  dos: Meant[];
  /** Whether any of the deeds leaves something be. */
  leaves: boolean;
  own: boolean;
  /** Whether a rule has asked it, so that its words are known. */
  worded: boolean;
}

/** Who is doing what just now: a habit with one of its cards, or else a hand, and what the signal being answered is about. */
interface Turn {
  actor: Habit | undefined;
  card: number;
  /** A hand is doing something that nobody told it to. */
  astray: boolean;
  subject: string;
}

/**
 * The part of a `Ctx` that changes from moment to moment. These are getters of a class and not of an object written out for
 * each pastime, because the engine shares the shape of the former alone, and looks everything up by name in the latter.
 */
class Moment {
  readonly life: Life;
  readonly place: Life['pastimes'][string] | undefined;
  readonly doing: Turn;
  readonly id: string;
  constructor(life: Life, id: string, doing: Turn) {
    this.life = life;
    this.id = id;
    this.place = life.pastimes[id];
    this.doing = doing;
  }
  get now() { return this.life.now; }
  get here() { return this.life.here; }
  get written() {
    let at = -1;
    for (const { made } of this.life.habits) if (made > at) at = made;
    return at;
  }
  get habits() { return this.life.habits; }
  get folded() { return this.place!.folded; }
  get looked() { return this.life.at === this.id; }
  get subject() { return this.doing.subject; }
  get ennui() { return this.life.ennui; }
  get habit() { return this.doing.actor?.id ?? (this.doing.astray ? -1 : 0); }
}

/** The first of `twists` belongs to every life after the first. The others are dealt. */
export function createGame(list: readonly Pastime[], twists: readonly Twist[] = [], rooms: readonly Room[] = []): Game {
  const pastimes = new Map([mindful, ...list, ...twists, ...rooms].map((p) => [p.id, p]));
  const firstDeal = list.filter((p) => !p.later).map((p) => p.id);
  /** Rooms that nobody has to find. */
  const always = rooms.filter((x) => x.always).map((x) => x.id);
  /** What is asked about whatever nobody has done anything about, by its place and its name there. */
  const [lastResort] = rooms.flatMap((x) => Object.entries(x.signals).flatMap(([key, { otherwise }]) => (otherwise ? [{ p: x.id, key }] : [])));
  /** Whatever can be open in a life. */
  const placesOf = (life: Life) => [...life.deal, ...life.twists, ...rooms.map((x) => x.id)];

  /** `ahead` is a life that is only looked at: nobody asks what else could be done in it. */
  function run(life: Life, witness?: Witness, ahead = false) {
    /** What has been signalled and not answered yet, and whether that came of what somebody did who waits for all that nobody else sees to: so many of these. What is over is written over, since there are a hundred thousand in a month. */
    const queue: { what: Signalled; subject: string; ofRest: boolean }[] = [];
    let queued = 0;
    /** Whoever sees to all that nobody else does is at it. What comes of that at once is nothing that they are asked about, or they would be after themselves all night. */
    let resting = false;
    /** The pastimes in which something has just happened, as many as that. */
    const touched: Home[] = [];
    let marked = 0;
    /** What a habit that has not been right yet has just done to things. */
    let traces: Touch[] = [];
    const doing: Turn = { actor: undefined, card: 0, astray: false, subject: '' };
    let answered = 0;
    /** When it is the turn of another than the one that beats now. */
    let soonest = 0;
    /** When each of those that are open beats next, in their order. Whoever changes that, or opens another, says so with `moved`: to ask each of them every time takes longer than their beats. */
    let nexts: Tick[] = [];
    let moved = true;
    /** What has been read through `world`, and when: what is not of this moment is forgotten, and that is over whenever the state changes. To clear a list each time takes longer than to read from it. */
    const gifts = new Map<string, { of: number; gift: unknown }>();
    let moment = 0;
    let gifted = false;
    function forgetGifts() {
      moment += 1;
      gifted = false;
    }
    function keepGift(key: string, gift: unknown) {
      const known = gifts.get(key);
      if (known) {
        known.of = moment;
        known.gift = gift;
      } else gifts.set(key, { of: moment, gift });
      gifted = true;
    }
    /**
     * The last signals of a stretch of time, each written over the one so many before it, and the last tales. The life gets them when it is
     * over: nobody asks for them meanwhile, and to move up all that are kept for each new one takes longer than the rest of it.
     */
    const last = Array.from({ length: HEARD }, () => ({ at: 0, key: '', subject: '', own: false }));
    let sounded = 0;
    /** A hand has just done something, and all that is signalled comes of that. */
    let handled = false;
    /** A habit has done something good about that. */
    let righted = false;
    /** The page on which that was. */
    let spoiltOn = '';
    const untold: Tale[] = [];
    let spoken = 0;
    let passing = false;
    const homes = new Map<string, Home>();
    /** What the cards of each habit are about, by its number: to look it up by the habit itself takes ten times as long, and is done at every call. */
    const meant: (Meaning | undefined)[] = [];

    const opened = () => placesOf(life).flatMap((id) => homeOf(id) ?? []);
    /** Nothing while it has not opened. What has opened is there for good. */
    function homeOf(id: string): Home | undefined {
      const known = homes.get(id);
      const place = life.pastimes[id];
      if (known || !place) return known;
      // What nobody has to find counts seconds and has next to nothing to do: it goes at its own pace however long nobody was there.
      const spec = pastimes.get(id)!;
      const home = { id, place, spec, beat: spec.beat, lacks: !!spec.fares?.lacks, ctx: ctxOf(id), slower: always.includes(id) ? 1 : SLOWER, own: place.s === undefined, unmet: undefined };
      homes.set(id, home);
      return home;
    }
    /** Its state, for whoever changes it. */
    function mine(home: Home): unknown {
      if (!home.own) takeOver(home);
      return home.place.s;
    }
    function takeOver(home: Home) {
      const s = (home.place.s = copy(home.place.s));
      home.own = true;
      // What others have read of it in this moment hangs on this one from now on, or it would depend on where a step begins whether they see what becomes of it.
      if (gifted) for (const [key, known] of gifts) {
        const give = known.of === moment && typeof known.gift === 'object' ? home.spec.gives?.[key] : undefined;
        if (give) known.gift = give(s);
      }
    }
    /** The story that goes on, for whoever adds to it. */
    let ownStory = false;
    function mineStory(): Life['story'] {
      if (!ownStory) life.story = copy(life.story);
      ownStory = true;
      return life.story;
    }
    /** What rewrites the rules, as far as it has begun, by what it wants to be asked: this is gone through thousands of times in a month. */
    const ruling = () => {
      const all = (going as (Home & { spec: Twist })[]).filter((x) => x.spec.no < 0 && x.place.s !== undefined);
      // Each with its answer at hand: no two rules are alike, and to look it up in them takes as long as many an answer.
      const who = <K extends 'may' | 'did' | 'unanswered' | 'told' | 'bars'>(hook: K) => all.flatMap((home) => {
        const { spec, ctx } = home;
        return spec[hook] ? [{ home, spec, ctx, ask: spec[hook] as NonNullable<Twist[K]> }] : [];
      });
      // Whether a habit is meant at all comes before whether it would rather not, whatever order the rules were dealt in.
      return { may: who('may').sort((a, b) => Number(!!b.spec.single) - Number(!!a.spec.single)), did: who('did'), unanswered: who('unanswered'), told: who('told'), bars: who('bars') };
    };

    /** Whether what has been met is a list of this life alone yet. There are a thousand, and in most steps nothing is added to them. */
    let ownFirsts = false;
    const first = (kind: FirstKind, key: string): boolean => {
      const id = `${kind}:${key}`;
      if (id in life.firsts) return false;
      if (!ownFirsts) life.firsts = { ...life.firsts };
      ownFirsts = true;
      life.firsts[id] = life.now;
      life.wonder += 1;
      if (!(id in life.known)) meetsNews(life);
      return true;
    };

    const contexts = new Map<string, Ctx>();
    const ctxOf = (id: string): Ctx => {
      let ctx = contexts.get(id);
      if (ctx) return ctx;
      const { no, tales, asks } = pastimes.get(id)!;
      /** Each kind of tale that has been told: its full name, and what `record` wants to know of it. */
      const told = new Map<string, { name: string; bad: boolean; ways: number; stood: Stood }>();
      /** As what each word was last met. */
      const known = new Map<string, FirstKind>();
      /** `first` for this pastime, without building the full name of what is long known. */
      const meet = (kind: FirstKind, key: string): boolean => {
        if (known.get(key) === kind) return false;
        known.set(key, kind);
        return first(kind, `${id}.${key}`);
      };
      const signals = new Map<string, Signalled>();
      const signalled = (key: string): Signalled => {
        const what: Signalled = { p: id, key, name: `${id}.${key}`, home: homeOf(id)!, met: false, quiet: !!pastimes.get(id)!.signals[key]?.quiet, waiting: [], of: undefined, among: 0 };
        signals.set(key, what);
        return what;
      };
      ctx = Object.assign(new Moment(life, id, doing), {
        again: life.finished[id] ?? 0,
        before: life.before,
        roll: (salt: number, n: number) => below(n, life.seed, no, life.now, salt),
        signal: (key: string, about = '') => {
          const what = signals.get(key) ?? signalled(key);
          const over = queue[queued];
          if (over) {
            over.what = what;
            over.subject = about;
            over.ofRest = resting;
          } else queue.push({ what, subject: about, ofRest: resting });
          queued += 1;
        },
        ...(no < 0 && { mind: mindOf(id) }),
        ...(asks && { beside: beside(life, id) }),
        tell: (kind: string, w: number, d: TaleData = NOTHING, about?: string | number, how?: How) => {
          let like = told.get(kind);
          if (!like) {
            const spec = tales[kind];
            told.set(kind, (like = { name: `${id}.${kind}`, bad: !!spec?.bad, ways: spec?.many ? spec.say.length : 1, stood: { story: undefined, at: -1 } }));
            first('tale', like.name);
          }
          const { name } = like;
          let h = doing.actor?.id ?? 0;
          let card = doing.actor ? doing.card : 0;
          let asked = false;
          if (typeof about === 'number') {
            h = about;
            card = habitOf(life, about)?.calls.at(-1)?.card ?? 0;
          } else if (!doing.actor && about !== undefined) {
            // Whoever was called last.
            let at = -1;
            for (const x of waitingFor(signals.get(about) ?? signalled(about))) {
              const call = x.on ? x.calls[x.calls.length - 1] : undefined;
              if (!call) continue;
              if (call.at > at) {
                at = call.at;
                h = x.id;
                card = call.card;
                asked = card > x.ifs.length;
              }
              // If that one was not asked, it is the doing of whoever left it be.
              const by = call.by !== undefined && call.at === at && habitOf(life, call.by);
              if (by) {
                h = by.id;
                card = by.ifs.length + by.dos.findIndex(isLeave) + 1;
                asked = false;
              }
            }
          }
          const story = mineStory();
          // One telling after the other, so that nobody hears the same one again while there is another, and not from the same one each time.
          const at = life.now;
          const n = (story.counts[name] ?? 0) + 1;
          const way = how?.way ?? n - 1 + (story.from + kind.length) % 7;
          // Each written out: to spread the one that is mostly not there takes longer than all the rest of it.
          const tale: Tale = how?.quiet ? { at, p: id, kind, d, way, quiet: true, w, h, card } : { at, p: id, kind, d, way, w, h, card };
          if (asked) tale.asked = true;
          if (no > 0 && rules.told.length > 0 && !aloud(tale)) tale.w = Math.min(w, 1);
          witness?.tale(tale, w, name);
          if (witness?.unkept) {
            story.counts[name] = n;
            return;
          }
          untold[spoken++ % LATELY] = record(life, tale, like.bad, name, !witness, how ? 0 : like.ways, n, like.stood);
        },
        first: meet,
        spend: (n: number, what: string) => {
          life.ennui = Math.max(0, life.ennui - n);
          keepLast(life.spent, { at: life.now, n, what, by: doing.actor?.id ?? 0 }, SPENT);
          if (doing.actor) witness?.spent?.(doing.actor, n, what);
        },
        world: <T>(key: string, otherwise: T): T => {
          // It belongs to no place.
          if (key === 'reserved') return (isJustBack(life) ? life.ennui : reserved(life)) as T;
          const known = gifts.get(key);
          if (known?.of === moment && known.gift !== undefined) return known.gift as T;
          for (const { place, give } of givers.get(key) ?? giversOf(key)) {
            if (place.s === undefined) continue;
            const gift = give(place.s);
            keepGift(key, gift);
            return gift as T;
          }
          return otherwise;
        },
        send: (key: string, n: number) => {
          let taken = false;
          for (const home of going) {
            const take = home.spec.takes?.[key];
            if (!take) continue;
            witness?.sent?.(life.now, id, key, home.id);
            take(mine(home), n, home.ctx);
            taken = true;
          }
          return taken;
        },
        counts: (round: Tick) => {
          const place = life.pastimes[id]!;
          if (!place.folded) return true;
          const [last, looked] = [place.round, life.at === id];
          place.round = { at: life.now, looked };
          // A round that somebody has looked at any part of comes sooner than it would by itself. Of those, one counts in each stretch of a round.
          return !last || !(looked || last.looked) || Math.floor(life.now / round) > Math.floor(last.at / round);
        },
        crack: () => {
          const place = life.pastimes[id]!;
          if (place.folded) return;
          place.folded = true;
          onward(id);
        },
      });
      contexts.set(id, ctx);
      return ctx;
    };

    /** What is about to be told, for whoever asks for its words while they hear of it. */
    let telling: Tale | undefined;
    const text = () => sayTale(telling!, pastimes);
    /** Whether no rule of this life keeps it from being said aloud. */
    function aloud(tale: Tale): boolean {
      const was = telling;
      let all = true;
      for (const x of rules.told) {
        // Whoever hears of it may tell something themselves.
        telling = tale;
        if (x.ask(mine(x.home), tale, text, x.ctx) === false) all = false;
      }
      telling = was;
      return all;
    }

    const mindOf = (id: string): Mind => ({
      life, pastimes,
      wake(at) {
        const place = life.pastimes[id]!;
        place.next = Math.min(place.next, Math.max(life.now + 1, at));
        soonest = Math.min(soonest, place.next);
        moved = true;
      },
      act(card, as, about = '') {
        const was = { ...doing, astray: false };
        Object.assign(doing, { actor: as, card: as ? as.ifs.length + 1 : 0, astray: !as, subject: about });
        const done = act(card.p, card.key, card.args);
        Object.assign(doing, was);
        if (as && done !== undefined) as.done += 1;
        return done;
      },
      ask(of, about = '') {
        const h = habitOf(life, of);
        if (!h?.on) return false;
        // Its signal no longer says that there is something to do, so its cards need the words for that.
        const cards = meaning(h);
        if (!cards.worded) {
          for (const c of h.dos) for (const key of pastimes.get(c.p)?.deeds[c.key]?.about ?? []) first('sense', `${c.p}.${key}`);
          cards.worded = true;
        }
        const { actor, card, astray, subject } = doing;
        // Mostly nothing of it is any different, and to write down again what is there already takes time as well.
        if (actor) doing.actor = undefined;
        doing.card = 0;
        doing.astray = false;
        if (subject !== about) doing.subject = about;
        const did = answer(h, true, cards).length > 0;
        if (actor) doing.actor = actor;
        doing.card = card;
        doing.astray = astray;
        if (subject !== about) doing.subject = subject;
        return did;
      },
      write(draft, after) {
        const h = settled(draft, life);
        meetWords(h);
        const at = life.habits.findIndex((x) => x.id === after);
        // Another list, not a longer one: habits may be answering just now.
        life.habits = at < 0 ? written(life.habits, h) : life.habits.toSpliced(at + 1, 0, h);
        return h;
      },
      forget(gone) {
        for (const h of life.habits) if (h.id === gone) h.on = false;
        life.habits = life.habits.filter((h) => h.id !== gone);
      },
      rest(of, on) {
        const h = life.habits.find((x) => x.id === of);
        if (h) h.on = on;
      },
      meet(card) { first('deed', `${card.p}.${card.key}`); },
      look: ctxOf,
      ahead(seconds, worth) {
        const twin = twinOf(withoutPast(life));
        twin.twists = twin.twists.filter((x) => x !== id);
        const seen: ReturnType<Mind['ahead']> = [];
        run(twin, {
          unkept: true,
          call() {},
          tale(tale) { if (tale.w >= worth && pastimes.get(tale.p)!.no > 0) seen.push({ tale, text: sayTale(tale, pastimes), bad: !!pastimes.get(tale.p)!.tales[tale.kind]?.bad }); },
        }, true).pass(life.now + seconds);
        return seen;
      },
      go() {
        const id = newestOf(life);
        life.pastimes[id]!.left = true;
        onward(id);
      },
    });
    /** Whoever has a habit has the words on its cards. */
    function meetWords(h: Pick<Habit, 'when' | 'ifs' | 'dos'>) {
      first('signal', `${h.when.p}.${h.when.key}`);
      for (const c of h.ifs) first('sense', `${c.p}.${c.key}`);
      for (const c of h.dos) first('deed', `${c.p}.${c.key}`);
    }
    let going = opened();
    let rules = ruling();
    /** Of those that are open, who gives what others read through `world`, once it has been asked for: to look for it in all of them each time takes longer than the answer. */
    const givers = new Map<string, readonly { place: Home['place']; give: NonNullable<Pastime['gives']>[string] }[]>();
    function giversOf(key: string) {
      const all = going.flatMap(({ place, spec }) => { const give = spec.gives?.[key]; return give ? [{ place, give }] : []; });
      givers.set(key, all);
      return all;
    }

    function open(id: string) {
      const spec = pastimes.get(id)!;
      life.pastimes[id] = { v: spec.v, opened: life.now, folded: false, next: life.now + 1, s: undefined };
      if (!always.includes(id)) first('pastime', id);
      going = opened();
      givers.clear();
      meant.length = 0;
      moved = true;
      soonest = Math.min(soonest, life.now + 1);
      const s = (life.pastimes[id].s = spec.begin(ctxOf(id)));
      rules = ruling();
      for (const k of life.kept) if (k.p === id && k.kind !== 'habit' && k.kind !== 'word') spec.memories?.take(s, k as Memory, ctxOf(id));
      noticeDeeds(homeOf(id)!);
      if (!passing) remember();
    }

    /** Whether something is still a hand's to do. What only a hand can do always is, or nobody could. */
    const isHands = (card: DoCard): boolean => !!pastimes.get(card.p)?.deeds[card.key]?.handOnly || !rules.bars.some((x) => x.ask(x.home.place.s, card));

    /** Opens whatever comes after this one. */
    function onward(id: string) {
      const next = life.deal[life.deal.indexOf(id) + 1];
      if (next !== undefined && !life.pastimes[next]) open(next);
    }

    /** A deed is a new decision the first time it can be done. */
    function noticeDeeds(home: Home) {
      if (ahead) return;
      const { id, ctx, place: { s } } = home;
      const unmet = (home.unmet ??= unmetIn(home));
      for (let i = 0; i < unmet.length; i++) {
        const { needs, deeds } = unmet[i]!;
        if (needs && !needs(s, ctx)) continue;
        for (let k = 0; k < deeds.length; k++) {
          const deed = deeds[k]!;
          // Most have nothing to choose, and are asked thousands of times in a month before they can be done.
          if (!(deed.slots ? canSomehow(deed, s, ctx) : deed.can(s, NO_ARGS, ctx))) continue;
          first('deed', `${id}.${deed.key}`);
          home.unmet = undefined;
        }
      }
    }
    function unmetIn({ id, spec }: Home) {
      const all: NonNullable<Home['unmet']> = [];
      for (const [key, deed] of Object.entries(spec.deeds)) {
        if (`deed:${id}.${key}` in life.firsts) continue;
        const last = all.at(-1);
        if (last && last.needs === deed.needs) last.deeds.push({ key, ...ableOf(deed) });
        else all.push({ needs: deed.needs, deeds: [{ key, ...ableOf(deed) }] });
      }
      return all;
    }

    function sound(key: string, subject: string) {
      const x = last[sounded % HEARD]!;
      x.at = life.now;
      x.key = key;
      x.subject = subject;
      x.own = handled;
      sounded += 1;
    }
    /** The life gets the last of both, the signals newest first. */
    function remember() {
      if (spoken > 0) {
        // Of more than there is room for the oldest stands where the next would.
        const from = spoken > LATELY ? spoken % LATELY : 0;
        life.lately = [...life.lately, ...untold.slice(from), ...untold.slice(0, from)].slice(-LATELY);
      }
      untold.length = spoken = 0;
      const mine: Life['heard'] = [];
      for (let i = sounded - 1; i >= 0 && mine.length < HEARD; i--) {
        const { own, ...x } = last[i % HEARD]!;
        mine.push(own ? { ...x, own } : x);
      }
      if (mine.length > 0) life.heard = [...mine, ...life.heard].slice(0, HEARD);
      sounded = 0;
    }

    function touch(home: Home | undefined) {
      if (!home) return;
      for (let i = 0; i < marked; i++) if (touched[i] === home) return;
      touched[marked++] = home;
    }

    /** The habits that wait for this, in their order. There may be a hundred that do not. */
    function waitingFor(what: Signalled): readonly Habit[] {
      const { habits } = life;
      if (what.of !== habits || what.among !== habits.length) {
        what.waiting = habits.filter((h) => h.when.key === what.key && h.when.p === what.p);
        what.of = habits;
        what.among = habits.length;
      }
      return what.waiting;
    }

    function act(id: string, key: string, args: Args): boolean | undefined {
      if (isLeave({ p: id, key })) return leaveBe({ p: id, key, args });
      const place = life.pastimes[id];
      const deed = pastimes.get(id)?.deeds[key];
      if (!place || !deed) return undefined;
      return perform(homeOf(id)!, ableOf(deed), args);
    }
    function perform(home: Home, deed: Able, args: Args): boolean | undefined {
      const { id, place, lacks: needs, ctx } = home;
      if (!deed.can(place.s, args, ctx)) return undefined;
      if (gifted) forgetGifts();
      // What nobody has a use for is not asked, and nobody has one for what was taken in a life that is only looked at.
      const kept = doing.actor && deed.touches && !ahead;
      const lacks = kept && needs;
      const there = kept && life.now - life.here <= SEEING;
      if (kept && !there) {
        life.hands.since = life.now;
        if (life.hands.all.length > 0) life.hands.all = [];
      }
      const owes = rules.did.length > 0 && !!doing.actor?.owed?.own;
      const touches = doing.actor && (lacks || there || owes || witness?.touched) && deed.touches?.(place.s, args, ctx);
      if (owes && touches) traces.push(...touches);
      const good = deed.act(mine(home), args, ctx);
      if (touches) {
        witness?.touched?.(doing.actor!, life.now, id, touches);
        if (there) for (const { what, say } of touches) witnessed(life.hands, { p: id, what, say, by: doing.actor!.id, at: life.now });
        if (lacks) for (const { what, less, say } of touches) if (less !== undefined) rememberTaken(life.taken, { p: id, what, less, say, by: doing.actor!.id, at: life.now });
      }
      return good;
    }

    /** What the cards of a habit are about. What they say never changes, and what has opened once is there for good. It is read before the first card is done, so no deed of a habit may open anything. */
    function meaning(h: Habit): Meaning {
      const known = meant[h.id];
      if (known?.h === h) return known;
      const of = (card: DoCard | IfCard): Meant => {
        const spec = pastimes.get(card.p);
        const deed = spec?.deeds[card.key];
        return { home: homeOf(card.p), leave: isLeave(card), deed: deed && ableOf(deed), read: spec?.senses[card.key]?.read };
      };
      return (meant[h.id] = { h, ifs: h.ifs.map(of), dos: h.dos.map(of), leaves: leaves(h), own: false, worded: false });
    }

    /** Whoever is called writes down how that went. */
    function called(h: Habit, about: Meaning, call: Call) {
      if (!about.own) {
        h.wear = h.wear.map(({ n, base, now }) => ({ n, base, now }));
        h.calls = [...h.calls];
        about.own = true;
      }
      const { calls } = h;
      // To move all of them up takes longer than another list, written out for as many as `CALLS`.
      if (calls.length === CALLS) h.calls = [calls[1]!, calls[2]!, calls[3]!, calls[4]!, call];
      else keepLast(calls, call, CALLS);
    }

    /** The habit whose turn it is leaves be what it was asked about. */
    function leaveBe(card: DoCard): boolean | undefined {
      if (!canLeave(card, life)) return undefined;
      const { actor, subject } = doing;
      // One that a rule has asked was not asked about anything that has come.
      if (!actor || actor.calls.at(-1)?.asked || card.args.long !== 'back' || pastimes.get(actor.when.p)?.signals[actor.when.key]?.once) return true;
      keepLast(life.quiet, { ...actor.when, subject, at: life.now, by: actor.id }, HUSHED);
      return true;
    }

    /** Whether this has been left be until somebody is back. What is over is forgotten. */
    function hushed(p: string, key: string, subject: string): Hush | undefined {
      if (life.quiet.length === 0) return undefined;
      life.quiet = life.quiet.filter((x) => life.here <= x.at && life.habits.some((h) => h.id === x.by && h.on));
      return life.quiet.find((x) => x.key === key && x.p === p && x.subject === subject);
    }

    /** Something done by hand. False when it cannot be done, and then nothing has changed. */
    function hand({ p, key, args }: DoCard): boolean {
      const spec = pastimes.get(p);
      const deed = spec?.deeds[key];
      const place = life.pastimes[p];
      if (!spec || !deed || !place || !isHands({ p, key, args }) || !deed.can(place.s, args, ctxOf(p))) return false;
      const id = `${p}.${key}`;
      wake(life);
      life.here = life.now;
      const dull = !deed.light && (deed.dull?.(place.s, args, ctxOf(p)) ?? true);
      // What a hand does is remembered also when it is something new, or its habit would know only half of it.
      const asked = isAsked(life, p, key, deed.answers, args);
      const tires = !deed.light && watch(life, spec, key, args, ctxOf(p), place.s) && dull;
      const fits = life.twists.length > 0 ? (deed.fits?.(place.s, args, ctxOf(p)) ?? []) : [];
      const { ennui } = life;
      const good = act(p, key, args) === true;
      // Where there is something to choose it can have been worth it for all that.
      const spoilt = !good && !deed.slots;
      if (tires) bores(life, id, asked, !!deed.thought || life.ennui < ennui || (spoilt && isSpoiling(life, p)));
      if (good && deed.thought) wasRight(life, p);
      if (!deed.handOnly) did({ cards: [{ p, key, args }], good, fits, touches: NONE });
      first('deed', id);
      [handled, righted, spoiltOn] = [true, false, p];
      settle();
      handled = false;
      if (spoilt && righted) spoils(life, p);
      noticeDeeds(homeOf(p)!);
      return true;
    }

    /** Something comes from outside, if it can. Nobody was there, and no hand did it. */
    function come({ p, visit }: Visit) {
      const spec = pastimes.get(p)?.visits?.[visit];
      const place = life.pastimes[p];
      if (!spec || !place || !spec.can(place.s, ctxOf(p))) return;
      if (gifted) forgetGifts();
      spec.come(mine(homeOf(p)!), ctxOf(p));
      settle();
    }

    /** Lets the rules of this life hear of what was done. */
    function did(what: Parameters<NonNullable<Twist['did']>>[1]) {
      // Written out, since it is done a hundred thousand times in a month.
      for (let i = 0; i < rules.did.length; i++) {
        const { home, ask, ctx } = rules.did[i]!;
        if (!home.own) takeOver(home);
        ask(home.place.s, what, ctx);
      }
    }

    /** Returns the deeds that could be done, as `carryOut` does. One that is `asked` by a rule of this life does not get to say that it would rather not. */
    function answer(h: Habit, asked = false, about = meaning(h)): readonly DoCard[] {
      if (!asked) for (const x of rules.may) if (x.ask(mine(x.home), h, x.ctx) === false) return NONE;
      h.heard += 1;
      const call: Call = asked ? { at: life.now, card: 0, asked } : { at: life.now, card: 0 };
      called(h, about, call);
      if (h.owed?.own) traces = [];
      witness?.asks?.(h, ctxOf);
      const cards = carryOut(h, call, about);
      witness?.call(h, call, cards);
      if (handled && cards.length > 0 && call.card === 0 && h.when.p === spoiltOn) righted = true;
      if (cards.length > 0 && rules.did.length > 0) did({ h, cards, good: call.card === 0, fits: NONE, touches: h.owed?.own ? traces : NONE });
      return cards;
    }

    /** Returns the deeds that could be done. */
    function carryOut(h: Habit, call: Call, { ifs, dos }: Meaning): readonly DoCard[] {
      doing.actor = h;
      for (let i = 0; i < h.ifs.length; i++) {
        const card = h.ifs[i]!;
        const { home, read } = ifs[i]!;
        const saw = home && read?.(home.place.s, home.ctx);
        const ok = saw !== undefined && passes(card, saw);
        if (!call.asked) wearDown(h, i, ok);
        if (!ok) {
          call.card = i + 1;
          if (saw !== undefined) call.saw = saw;
          doing.actor = undefined;
          return NONE;
        }
      }
      /** Mostly it is all of them, and then nobody makes a list of its own for that. */
      let some: DoCard[] | undefined;
      for (let i = 0; i < h.dos.length; i++) {
        const card = h.dos[i]!;
        const { home, deed, leave } = dos[i]!;
        if (deed?.aside) {
          some ??= before(h.dos, i);
          continue;
        }
        doing.card = h.ifs.length + i + 1;
        const done = leave ? leaveBe(card) : home && deed && perform(home, deed, card.args);
        if (done === undefined) some ??= before(h.dos, i);
        else some?.push(card);
        const good = done === true;
        // What means nothing to whoever is there has not failed them.
        if (!call.asked && (done !== undefined || !leave)) wearDown(h, h.ifs.length + i, good);
        if (!good) {
          call.card = doing.card;
          witness?.stuck?.(h, doing.card, done === false, life.pastimes[card.p]?.s, ctxOf(card.p));
        }
      }
      doing.actor = undefined;
      const did = some ?? h.dos;
      if (did.length === 0) return NONE;
      h.done += 1;
      return did;
    }

    /** Who sees to that, once it has been asked. */
    let others: Signalled | undefined;
    /** Whether whoever sees to all that nobody else does has done anything about this. */
    function byRest(about: string): boolean {
      const { p, key } = lastResort!;
      if (!others) {
        const home = homeOf(p);
        if (!home) return false;
        others = { p, key, name: `${p}.${key}`, home, met: false, quiet: true, waiting: [], of: undefined, among: 0 };
      }
      let any = false;
      for (const h of waitingFor(others)) {
        if (!h.on) continue;
        doing.subject = about;
        resting = true;
        const did = answer(h);
        resting = false;
        any ||= did.length > 0;
        for (const { home } of meaning(h).dos) touch(home);
        if (did.length > 0 && leaves({ dos: did })) break;
      }
      doing.subject = '';
      return any;
    }

    /** Lets the habits answer everything that has happened, in order. */
    function settle() {
      for (let at = 0; at < queued; at++) {
        const { what, subject: about, ofRest } = queue[at]!;
        const { p, key, name, home } = what;
        touch(what.home);
        if (!what.met) first('signal', name);
        what.met = true;
        witness?.signal?.(life.now, p, key, home.place.s, home.ctx, name);
        sound(name, about);
        if (++answered > KNOT) {
          first('failure', 'mind.knot');
          break;
        }
        const hush = hushed(p, key, about);
        /** Who has left it be, so that nobody after them is asked. */
        let by = hush?.by;
        let answers = !!hush;
        for (const h of waitingFor(what)) {
          if (!h.on) continue;
          if (by !== undefined) {
            if (!hush && rules.may[0]?.spec.single) continue;
            const call: Call = { at: life.now, card: 0, by, ...(hush && { back: true }) };
            called(h, meaning(h), call);
            witness?.call(h, call, []);
            continue;
          }
          doing.subject = about;
          const cards = meaning(h);
          const did = answer(h, false, cards);
          answers ||= did.length > 0;
          if (did.length > 0 && cards.leaves && leaves({ dos: did })) by = h.id;
          for (const { home } of cards.dos) touch(home);
        }
        doing.subject = '';
        if (answers) continue;
        let seen = false;
        for (const x of rules.unanswered) if (x.ask(mine(x.home), what, about, x.ctx) === true) seen = true;
        if (seen || what.quiet || (!ofRest && lastResort && byRest(about))) continue;
        const { unanswered } = mineStory();
        unanswered[name] = (unanswered[name] ?? 0) + 1;
      }
      queued = 0;
      answered = 0;
      for (let i = 0; i < marked; i++) noticeDeeds(touched[i]!);
      marked = 0;
      if (!passing) remember();
    }

    function pass(to: Tick) {
      passing = true;
      moved = true;
      for (;;) {
        if (moved) nexts = going.map((home) => home.place.next);
        moved = false;
        // At hand, or each look at it would fetch the list anew.
        const all = nexts;
        let whose = 0;
        let least = all[0]!;
        let second = to;
        for (let i = 1; i < all.length; i++) {
          const next = all[i]!;
          if (next < least) {
            if (least < second) second = least;
            least = next;
            whose = i;
          } else if (next < second) second = next;
        }
        if (least > to) break;
        soonest = second;
        const home = going[whose]!;
        const { place, beat, ctx, slower } = home;
        const s = mine(home);
        const { here } = life;
        // The quickest beats many times before it is anybody else's turn, and nobody is asked whose it is meanwhile.
        do {
          const at = place.next;
          life.now = at;
          if (gifted) forgetGifts();
          const said = beat(s, ctx);
          const ticks = said > 1 ? said : 1;
          place.next = at + (at - here > DESERTED ? slower * ticks : ticks);
          if (queued > 0) settle();
        } while (place.next < soonest);
        nexts[whose] = place.next;
      }
      life.now = Math.max(life.now, to);
      passing = false;
      remember();
    }

    /** Somebody goes, or is back, and the rooms hear of it. */
    function tellRooms(what: 'leaves' | 'returns') {
      for (const { id } of rooms) {
        const home = homeOf(id);
        if (home && home.place.s !== undefined) (home.spec as Room)[what]?.(mine(home), home.ctx);
      }
      settle();
    }

    return { first, meetWords, open, isHands, hand, come, settle, pass, tellRooms, ctxOf, forgetGifts };
  }

  /** A life as it is before anything in it has opened. */
  const blank = (seed: number, deal: readonly string[]): Life => ({
    v: VERSION, seed, no: 1, twists: [], kept: [], known: {}, finished: {}, before: [],
    now: 0, here: 0, at: '', deal: [...deal], pastimes: {}, habits: [], nextHabit: 1, quiet: [], taken: [], hands: { since: 0, all: [] }, firsts: {}, wonder: 0,
    ennui: 0, shut: false, learnt: {}, spent: [], tired: {}, rested: {}, watched: {}, heard: [], story: newStory(0), past: [], looked: '', lately: [],
  });

  /** The page is turned to this one, or to none. What is left of a beat keeps its share of it, rounded up, so that nothing comes sooner for it. */
  function turn(life: Life, to: string) {
    if (to === life.at) return;
    for (const id of [life.at, to]) {
      const place = life.pastimes[id];
      const beats = pastimes.get(id)?.beats;
      // However short it is, a look brings the next round nearer.
      if (id === to && place?.round) place.round.looked = true;
      if (!place?.folded || !beats) continue;
      const [was, is] = id === to ? [beats.folded, beats.looked] : [beats.looked, beats.folded];
      const left = Math.max(1, Math.ceil(((place.next - life.now) * is) / was));
      // After an absence there can be more left than a whole one.
      place.next = life.now + (id === to ? Math.min(left, is) : left);
    }
    life.at = to;
  }

  /** The life after this one, which keeps so much of it. `wanted` is the same, by what counts most. */
  function follow(old: Life, chosen: Keepsake[], wanted: Keepsake[]): Life {
    const seed = mix(old.seed, old.no, old.now);
    const along = goesAlong(old, pastimes);
    const kept = [...chosen, ...along];
    const life = blank(seed, dealAfter(list, seed, old, wanted, along));
    life.no = old.no + 1;
    life.twists = twistsAfter(twists, seed, old, kept, Math.max(0, chosen.length - MEMORIES));
    life.known = { ...old.known, ...Object.fromEntries(Object.keys(old.firsts).map((k) => [k, true as const])) };
    life.finished = { ...old.finished };
    for (const id of old.deal) if (isDone(old, id)) life.finished[id] = (life.finished[id] ?? 0) + 1;
    life.before = old.habits;
    life.kept = kept.map((k) => (k.kind === 'habit' ? { ...k, data: life.nextHabit++ } : { ...k }));
    const r = run(life);
    // A habit brings its words along. It is done without thinking, and so takes no room until somebody thinks about it.
    for (const k of life.kept) {
      if (k.kind === 'word') r.first(...(k.key.split(/:(.*)/) as [FirstKind, string]));
      const h = k.kind === 'habit' && old.habits.find((x) => String(x.id) === k.key);
      if (!h) continue;
      life.habits.push({ ...fresh({ ...copy(h), name: titleOf(pastimes, h) }, k.data as number, 0), nature: true });
      r.meetWords(h);
    }
    for (const id of life.twists) r.open(id);
    for (const { id, goesOn } of rooms) if (goesOn && old.pastimes[id]) {
      r.open(id);
      life.pastimes[id]!.s = goesOn(copy(old.pastimes[id].s));
    }
    r.open(life.deal[0]!);
    r.settle();
    return life;
  }

  function step(old: Life, input: Input, witness?: Witness): Life {
    const life = twinOf(old);
    return take(life, run(life, witness), input) ?? old;
  }

  /** Before time passes: whether somebody is there for it, and which page they look at. */
  function attend(life: Life, { to, here, at }: Passing) {
    if (here) {
      wake(life);
      life.here = Math.max(life.here, to);
    }
    turn(life, (here && at) || '');
  }
  /** After it has: whoever was there may have come upon a room. */
  function comeUpon(life: Life, r: ReturnType<typeof run>, { here, still = 0 }: Passing) {
    if (here) for (const { id, found } of rooms) if (!life.pastimes[id] && found(still, life)) r.open(id);
  }

  /** A habit is about to be another one, or none: what it has done was done by the one that it is now, and is told by that name. */
  function namesOld(life: Life, { id }: Pick<Habit, 'id'>) {
    const as = titles(pastimes, life).get(id);
    if (as === undefined) return;
    const named = <T extends { by: number; as?: string }>(all: T[]) => all.map((x) => (x.by === id && x.as === undefined ? { ...x, as } : x));
    [life.hands.all, life.spent] = [named(life.hands.all), named(life.spent)];
  }

  /** One that goes by what other cards would do is called by what these do. Any other name stays. */
  const named = (draft: HabitDraft, life: Life): HabitDraft => (isOutdated(pastimes, draft, life) ? { ...draft, name: nameOf(pastimes, draft) } : draft);

  /** Changes the life by an input, and gives back the one that goes on from there. Undefined when it is not possible, and then nothing has changed. */
  function take(life: Life, r: ReturnType<typeof run>, input: Input): Life | undefined {
    switch (input.do) {
      case 'pass':
        attend(life, input);
        r.pass(input.to);
        comeUpon(life, r, input);
        break;
      case 'deed':
        if (!r.hand({ p: input.p, key: input.key, args: input.args ?? {} })) return undefined;
        break;
      case 'form': {
        const spec = pastimes.get(input.p);
        const id = `${input.p}.${input.key}`;
        const draft = spec && forming(life, spec, input.key);
        // Where nothing ever called for it while a hand did it, somebody has to say when.
        const chosen = input.habit ?? draft;
        if (!spec || !chosen || habitCost(life, id, spec.deeds[input.key]?.tires) === Infinity || spec.deeds[input.key]?.handOnly) return undefined;
        // It is a new one, whatever it was tried as.
        const { id: _, ...mine } = chosen;
        const price = priceOf(life, pastimes, mine);
        if (price.n > life.ennui || cardsHeld(life) + roomFor(life, mine) > mind(life) || (input.habit && refusal(life, pastimes, mine))) return undefined;
        const kept = pay(life, price);
        r.first('habit', price.by ?? 'blank');
        if (!draft || JSON.stringify([mine.when, mine.ifs, mine.dos]) !== JSON.stringify([draft.when, draft.ifs, draft.dos])) r.first('habit', 'edited');
        life.habits = written(life.habits, { ...settled(named(mine, life), life), ...kept, owed: owing(mine, draft ? wordsOn(draft) : []) });
        break;
      }
      case 'write': {
        const draft = input.habit;
        const offer = input.offer ? wordsOn(input.offer) : [];
        const at = life.habits.findIndex((h) => h.id === draft.id);
        if (refusal(life, pastimes, draft)) return undefined;
        const price = priceOf(life, pastimes, draft);
        if (price.n > life.ennui) return undefined;
        if (price.by) r.first('habit', price.by);
        if (at < 0) {
          life.habits = written(life.habits, { ...settled(named(draft, life), life), ...pay(life, price), owed: owing(draft, offer) });
          r.first('habit', 'blank');
        } else {
          const was = life.habits[at]!;
          // Whoever keeps the cards has changed nothing: what it has done was done by this very one, whatever it is called now.
          if (JSON.stringify([was.when, was.ifs, was.dos]) === JSON.stringify([draft.when, draft.ifs, draft.dos])) {
            was.name = named(draft, life).name;
            break;
          }
          namesOld(life, was);
          const kept = price.n > 0 || price.by ? pay(life, price, was) : was.paid && { paid: was.paid };
          life.habits = written(life.habits, { ...settled(named(draft, life), life), ...kept, id: was.id, on: was.on, before: (was.before ?? 0) + was.done, ...(was.owed && { owed: owing(draft, [...was.owed.page, ...offer.filter((w) => !wordsOn(was).includes(w))]) }) }, was);
          // Whoever is rewritten is somebody else, and has left nothing be.
          life.quiet = life.quiet.filter((x) => x.by !== was.id);
          r.first('habit', 'edited');
        }
        break;
      }
      case 'forget': {
        const h = life.habits.find((x) => x.id === input.id);
        if (input.back) {
          if (!h || !givesBack(h) || backFor(life) === 0) return undefined;
          giveBack(life);
          r.first('rule', 'mind.back');
        }
        if (h) namesOld(life, h);
        life.habits = life.habits.filter((x) => x !== h);
        break;
      }
      case 'rest': {
        const h = life.habits.find((x) => x.id === input.id);
        // Second nature is not put to rest by hand, but one that something else has laid aside can be had back, and takes no room.
        if (!h || (h.nature ? !input.on : input.on && !h.on && cardsHeld(life) + roomFor(life, h) > mind(life))) return undefined;
        h.on = input.on;
        break;
      }
      case 'turn': {
        const h = life.habits.find((x) => x.id === input.id);
        const before = life.habits.find((x) => x.id === input.before);
        // Nobody can move what they do not notice doing.
        if (!h || h.nature || before === h || (!before && input.before !== 0)) return undefined;
        life.habits = inTurn(life.habits, h, before);
        break;
      }
      case 'nature': {
        const h = life.habits.find((x) => x.id === input.id);
        if (!h || !h.on || input.on === !!h.nature) return undefined;
        if (input.on) {
          const cost = natureCost(life);
          if (h.done < NATURAL || life.ennui < cost) return undefined;
          life.ennui -= cost;
          h.nature = true;
          r.first('rule', 'mind.nature');
        } else {
          delete h.nature;
          // There may be no room for it any more.
          h.on = cardsHeld(life) <= mind(life);
        }
        break;
      }
      case 'shut':
        life.shut = input.on;
        break;
      case 'lookBack':
        r.first('rule', input.ahead ? 'mind.ahead' : input.lately ? 'mind.lately' : 'mind.again');
        if (input.unanswered && life.looked !== livedWith(life.habits)) {
          life.looked = livedWith(life.habits);
          nag(life, input.unanswered);
        }
        break;
      case 'leave':
        turn(life, '');
        r.tellRooms('leaves');
        closeStory(life);
        break;
      case 'end': {
        if (!isOver(life)) return undefined;
        const all = keepable(life, pastimes);
        const wanted = [...new Set(input.keep.flatMap((x) => all.find((k) => x.kind === k.kind && x.p === k.p && x.key === k.key) ?? []))];
        return wanted.length > placesIn(life) ? undefined : follow(life, all.filter((k) => wanted.includes(k)), wanted);
      }
      case 'return':
        wake(life);
        if (life.here <= life.story.from) nag(life, life.story.unanswered);
        life.here = life.now;
        closeStory(life);
        r.tellRooms('returns');
        // A first life goes on into whatever has been written since it was last played, and a later one only into what every one of them ends with.
        if (life.no > 1 || life.deal.every((id) => firstDeal.includes(id) || life.pastimes[id])) {
          const last = life.deal.findLast((id) => life.pastimes[id]);
          life.deal = life.no > 1
            ? [...life.deal, ...list.filter((p) => p.last && !life.deal.includes(p.id)).map((p) => p.id)]
            : list.map((p) => p.id).filter((id) => firstDeal.includes(id) || life.pastimes[id]);
          const next = life.deal.find((id) => !life.pastimes[id]);
          if (last && isDone(life, last) && next) r.open(next);
        }
        break;
    }
    return life;
  }

  /**
   * A small life in which all that is dealt to it is open at once, and was finished before. Whoever lives there knows every
   * word that was met in the lives before this one.
   */
  function house(life: Life, { seed, deal }: House, habits: readonly Habit[], rules: readonly string[]): Life {
    const small = blank(seed, deal);
    small.no = life.no;
    small.twists = [...rules];
    small.known = life.known;
    small.finished = Object.fromEntries(deal.map((id) => [id, Math.max(1, life.finished[id] ?? 0)]));
    small.habits = [...habits];
    const r = run(small, undefined, true);
    for (const id of [...rules, ...deal]) r.open(id);
    for (const id of deal) small.pastimes[id]!.folded = true;
    r.settle();
    // A house is lived in thousands of times over, and what is said of a place that is not in it only makes that slower. It is another list than the one that has been gone through meanwhile.
    small.firsts = { ...small.firsts };
    for (const word of Object.keys(life.known)) {
      const [, p] = /^(?:signal|sense|deed):([^.]+)/.exec(word) ?? [];
      if (p !== undefined && p in small.pastimes) small.firsts[word] ??= 0;
    }
    return small;
  }

  function* along(old: Life, stops: Iterable<Tick>, witness?: Witness, doings?: readonly (Doing | Done)[]): Generator<Readonly<Life>, void> {
    const life = twinOf(old);
    const r = run(life, witness, !!doings && !doings.some((x) => 'input' in x));
    const todo = (doings ?? []).toSorted((a, b) => a.after - b.after);
    /** Time that is passing. It stops at every look, however long it took at one go. */
    let passing: Passing | undefined;
    const upTo = (to: Tick) => {
      r.pass(to);
      if (!passing || passing.to > to) return;
      comeUpon(life, r, passing);
      passing = undefined;
    };
    for (const stop of stops) {
      while (todo[0] && old.now + todo[0].after <= stop) {
        const next = todo.shift()!;
        upTo(old.now + next.after);
        if ('visit' in next) r.come(next);
        else if ('cost' in next) life.ennui = Math.max(0, life.ennui - next.cost);
        else if (!('input' in next)) r.hand(next);
        else if (next.input.do === 'pass') attend(life, (passing = next.input));
        else if (!take(life, r, next.input) && next.input.do === 'deed') {
          const { input } = next;
          const card = { p: input.p, key: input.key, args: input.args ?? {} };
          const place = life.pastimes[card.p];
          witness?.late?.(life.now, card, place && pastimes.get(card.p)!.deeds[card.key]?.because?.(place.s, card.args, r.ctxOf(card.p)));
        }
      }
      upTo(stop);
      yield life;
    }
  }

  function offers(life: Life, of: (p: string, key: string) => boolean = () => true) {
    const r = run(life);
    return placesOf(life).flatMap((id) => {
      const place = life.pastimes[id];
      if (!place) return [];
      return Object.entries(pastimes.get(id)!.deeds).flatMap(([key, deed]) =>
        // Whose it is to do is a matter of the deed, and there may be thousands of ways to do it.
        (of(id, key) && r.isHands({ p: id, key, args: {} }) ? choices(deed.slots ?? [], place.s) : [])
          .filter((args) => deed.can(place.s, args, r.ctxOf(id)))
          .map((args) => ({ p: id, key, args })));
    });
  }

  function doable(life: Life) {
    const r = run(life);
    return placesOf(life).flatMap((id) => {
      const place = life.pastimes[id];
      if (!place) return [];
      return Object.entries(pastimes.get(id)!.deeds)
        .filter(([key, deed]) => r.isHands({ p: id, key, args: {} }) && canSomehow(deed, place.s, r.ctxOf(id)))
        .map(([key]) => ({ p: id, key }));
    });
  }

  const look = (life: Life, p: string) => run(life).ctxOf(p);
  const onlook = (life: Life) => {
    const { ctxOf, forgetGifts } = run(life);
    return (p: string) => (forgetGifts(), ctxOf(p));
  };
  const beside = createBeside({ pastimes, always, along, offers, look, onlook, house, turn });

  return {
    pastimes,
    step,
    begin(seed, deal = firstDeal) {
      const life = blank(seed, deal);
      const r = run(life);
      if (deal[0] !== undefined) r.open(deal[0]);
      r.settle();
      return life;
    },
    along,
    offers,
    doable,
    look,
    keepable: (life) => keepable(life, pastimes),
  };
}

/**
 * A deep copy of plain data. Unlike `structuredClone` it shares the strings, so comparing them stays a comparison of
 * pointers, and thirty days away stay cheap.
 */
export function copy<T>(value: T): T {
  if (typeof value !== 'object' || value === null) return value;
  if (Array.isArray(value)) {
    // Not `slice`: once the engine has seen a list with gaps there it says of every other that it may have some as well, and all code that reads one of them is thrown away and compiled anew.
    const twin = value.toSpliced(0, 0);
    // Most hold nothing but numbers, and no call is made for those.
    for (let i = 0; i < twin.length; i++) if (typeof twin[i] === 'object') twin[i] = copy(twin[i]);
    return twin as T;
  }
  const twin = { ...value } as Record<string, unknown>;
  // To go through the values is many times quicker than to look each up by its name: that is only for what has something inside it.
  const values = Object.values(twin);
  let keys: string[] | undefined;
  for (let i = 0; i < values.length; i++) if (typeof values[i] === 'object' && values[i] !== null) twin[(keys ??= Object.keys(twin))[i]!] = copy(values[i]);
  return twin as T;
}

/**
 * A life that can be changed without changing this one. What never changes while it lasts is shared, and so is what whoever changes
 * it puts another in the place of: what has been met, what a hand was seen to do, the cards of a habit. The state of a pastime, the story and how
 * a habit has answered are shared until they are changed, as `run` sees to: in most steps next to nothing of a life is.
 */
const twinOf = (life: Life): Life => ({
  ...life,
  pastimes: Object.fromEntries(Object.entries(life.pastimes).map(([id, place]) => [id, place.round ? { ...place, round: { ...place.round } } : { ...place }])),
  habits: life.habits.map((h) => ({ ...h })),
  tired: { ...life.tired }, rested: { ...life.rested },
  // More is added to these, or taken from them, and what is in them stays as it was.
  quiet: [...life.quiet], taken: [...life.taken], hands: { ...life.hands, all: [...life.hands.all] }, spent: [...life.spent], past: [...life.past], lately: [...life.lately],
});

function habitOf({ habits }: Life, id: number): Habit | undefined {
  for (const h of habits) if (h.id === id) return h;
  return undefined;
}

/** So many of them, in a new list. Mostly it is none. */
const before = (dos: readonly DoCard[], n: number): DoCard[] => (n === 0 ? [] : dos.slice(0, n));

const newestOf = (life: Life): string => life.deal.findLast((id) => life.pastimes[id])!;

/** Whoever comes back after long has a rested hand, and does not sit through the rest of a slow beat. */
function wake(life: Life) {
  if (life.now - life.here >= REST) rest(life);
  if (life.now - life.here <= DESERTED) return;
  for (const place of Object.values(life.pastimes)) place.next = Math.min(place.next, life.now + 1);
}

function choices(slots: NonNullable<Pastime['deeds'][string]['slots']>, s: unknown): Args[] {
  // The first slot by itself, since most deeds have no other.
  const [first, ...rest] = slots;
  let all: Args[] = first ? first.options(s, false).map(({ value }) => ({ [first.name]: value })) : [{}];
  for (const slot of rest) {
    if (all.length === 0) break;
    const options = slot.options(s, false);
    const more: Args[] = [];
    for (const args of all) for (const { value } of options) more.push({ ...args, [slot.name]: value });
    all = more;
  }
  return all;
}

/**
 * Whether a deed can be done with any of its `choices`. Most of the time with none, so all are tried on the same `args`, which no `can` may keep, and nothing is
 * made for a deed that has nothing to choose from: that is asked a hundred thousand times in a month.
 */
function canSomehow(deed: Pick<DeedSpec<unknown>, 'can'> & { slots?: DeedSpec<unknown>['slots'] | undefined }, s: unknown, ctx: Ctx): boolean {
  const slots = deed.slots ?? NONE;
  let all: (readonly Option[])[] | undefined;
  for (let i = 0; i < slots.length; i++) {
    const values = slots[i]!.options(s, false);
    if (values.length === 0) return false;
    if (all) all.push(values);
    else all = [values];
  }
  return canWith(deed, s, ctx, all ?? NONE, {}, 0);
}
/** The same with whatever has been chosen in `args` for the slots before the `i`th. */
function canWith(deed: Parameters<typeof canSomehow>[0], s: unknown, ctx: Ctx, all: readonly (readonly Option[])[], args: Record<string, string>, i: number): boolean {
  const values = all[i];
  if (!values) return deed.can(s, args, ctx);
  const { name } = deed.slots![i]!;
  for (const { value } of values) {
    args[name] = value;
    if (canWith(deed, s, ctx, all, args, i + 1)) return true;
  }
  return false;
}

/** Whatever kept coming up with nobody to answer it is tiresome enough to write a habit about. */
function nag(life: Life, unanswered: Readonly<Record<string, number>>) {
  if (Object.values(unanswered).some((n) => n >= NAGGING)) life.ennui = Math.max(life.ennui, BLANK_COST);
}

/** Its cards are its own: whoever tried words on them may go on doing so. */
const settled = (draft: HabitDraft, life: Life): Habit => fresh(copy(draft), life.nextHabit++, life.now);

const LEARNING = 12;

/** Remembers how a card answered when it was young, to compare with how it answers now. */
function wearDown(h: Habit, i: number, ok: boolean) {
  const w = h.wear[i]!;
  const v = ok ? 1024 : 0;
  if (w.n < LEARNING) {
    w.n += 1;
    w.base += Math.trunc((v - w.base) / w.n);
    w.now = w.base;
  } else {
    w.now += Math.trunc((v - w.now) / 16);
  }
}

/** What a card that has been asked often has answered every single time, if it has only ever had one answer. */
export const always = (w: Wear): boolean | undefined =>
  w.n < LEARNING ? undefined : w.now === 1024 ? true : w.now === 0 ? false : undefined;

/** 0 sound, 1 frayed, 2 worn through. A deed that comes to more than it used to is not worn. */
export function fray({ ifs, wear }: Pick<Habit, 'ifs' | 'wear'>, i: number): number {
  const w = wear[i]!;
  const off = i < ifs.length ? Math.abs(w.now - w.base) : w.base - w.now;
  return off < 256 ? 0 : off < 512 ? 1 : 2;
}
