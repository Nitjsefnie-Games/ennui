import type { judge, Night, parting } from './again.ts';
import type { Variant } from './vary.ts';

/** Seconds since the life began. The core never reads a clock: callers say how far to go. */
export type Tick = number;

export type Value = number | string | boolean;
export type Args = Readonly<Record<string, string>>;

/** One choice for a deed's slot. A habit may also hold selectors such as "@youngest", which the pastime resolves. */
export interface Option {
  value: string;
  say: string;
  /** Where there are many: which of them it goes with, as the heading they stand under in the editor. “By what they are like”. */
  sort?: string;
}

/** `S` is the state that what it is called can depend on. */
export interface SignalSpec<S = unknown> {
  /** Completes "When …". */
  say: string;
  /** It comes once and then waits for an answer, so it can be left be for the moment and no longer: nobody would ask about it again. */
  once?: true;
  /** The same in the words of this life, where a player has a say in them. Undefined while there is no such thing, and then no card is offered for it. */
  now?(s: S): string | undefined;
  /** Nothing is wrong when nobody does anything about it, and the Chronicle does not bring it up. */
  quiet?: true;
  /** It never comes by itself, and nothing signals it: whoever waits for it is asked, about the same, whenever something that is not quiet has come and no habit did anything about it. There is one at the most. */
  otherwise?: true;
  /**
   * The tales of this pastime that tell how it went with that, by their keys: whoever has a habit wait for it wants to know of these before anything else. They are counted together,
   * by what a lot of the first is called (`many`), which has to be true of the others as well. Without them nothing is said of how it went: how often the signal came is no answer.
   */
  shows?: readonly string[];
  /** In the place of those the part of `fares` that tells it, by its key: how much of it there is on average. `fares.counted` says what one of them is. */
  part?: string;
}

export interface SenseSpec<S> {
  /** Completes "if …", before the comparison. */
  say: string;
  /** What it measures, and whose doing counts, in a sentence or two, for whoever has only its name before them: where the name does not say so by itself, or counts in something of its own. It says what is so, and never what to do about it. */
  means?: string;
  /** What it goes by, in a word, where `say` is about something else: “who is on the list”. It is for whoever asks who changes that. */
  thing?: string;
  /** As in `SignalSpec`. */
  now?(s: S): string | undefined;
  read(s: S, ctx: Ctx): Value;
  /** Thresholds the editor offers for a number; a number sense without steps is offered no comparison. */
  steps?: readonly number[];
  show?(v: Value): string;
  /** Values the editor offers for a word. */
  options?(s: S): readonly Option[];
}

export interface SlotSpec<S> {
  name: string;
  options(s: S, forHabit: boolean): readonly Option[];
}

export interface DeedSpec<S> {
  /** An order: "trim the wick". `{slot}` is replaced by the chosen option. */
  say: string;
  slots?: readonly SlotSpec<S>[];
  /**
   * What a new habit begins with, where the first option of a slot can do nothing about the signal it waits for.
   * No signal means one of another pastime.
   */
  starts?(signal?: string): Args;
  /** What a deed is called by somebody sick of it: “deciding where people stand”. One with slots has it, and one without where its button would say nearly the same as the offer beside it. */
  chore?: string;
  /** How often it is done before its first habit can be had: 3 unless it says more, for a deed that is fun for longer. */
  tires?: number;
  /** Done over and over in one go, as a finger drawn along does: the whole go tires, and is remembered, once. */
  goes?: boolean;
  /**
   * What a habit that does this is called, when many of them would otherwise be named after the same signal. With the state it goes by
   * the names of those it is about, as they are now. Without one it says what stays so whoever they are: that is the name that is kept.
   */
  called?(args: Args, s?: S): string;
  /** The signal a hand usually answers with this deed. */
  answers?: string;
  /** Senses this deed is plainly about: a new habit does not take them for a superstition. */
  about?: readonly string[];
  /** It says how a habit goes about it, and is nothing that is done: whoever made the card looks for it on the habit. */
  aside?: true;
  /** Only a hand can do it: following a crack, looking away. */
  handOnly?: boolean;
  /** Doing it again is not tiresome, so it earns no Ennui and forms no habit. */
  light?: boolean;
  /**
   * Whether it is more of the same to do it like this, asked just before a hand does it. What has something new in it bores nobody, and does not count towards
   * its habit. Without it every time counts.
   */
  dull?(s: S, args: Args, ctx: Ctx): boolean;
  /** It takes a thought. A hand that was right with it, which is what `act` says, has some ennui of that, as much each time, and one that was wrong has none: see `THOUGHT` in `habits.ts`. */
  thought?: true;
  /**
   * What it takes, for whoever writes it on a card or is about to do it: as things stand now, and what that depends on. Completes “It takes …”, and names what is taken: “12 ennui”,
   * “20 sacks”. Nothing where it takes nothing.
   */
  costs?(s: S, args: Args, ctx: Ctx): string | undefined;
  /**
   * Which selectors the hand's choice would also have answered to, best first, as "slot=selector": a hand says "p12",
   * a habit has to say "@youngest". Asked before the deed is done.
   */
  fits?(s: S, args: Args, ctx: Ctx): readonly string[];
  can(s: S, args: Args, ctx: Ctx): boolean;
  /**
   * Something without which it cannot be done, and that is seen at a glance, as whether there is ennui enough for it at all. Nobody can do most deeds yet, and each of those is asked after everything that happens in its pastime:
   * deeds next to each other that share this, the very same function, are asked it once for all of them, and `can` only where it is so. It only spares questions: `can` says no without it as well.
   */
  needs?(s: S, ctx: Ctx): boolean;
  /**
   * What is in the way, where `can` has just said no to a habit. Completes “It could not be done, because …”, in the words of the
   * pastime, and as something that was so then: “nobody stood at the table”. Of several reasons it is the one that somebody could do something about.
   */
  because?(s: S, args: Args, ctx: Ctx): string;
  /**
   * What on its page this does something to, so that a player gets from a thing they press to the habits that had a hand in it. Asked just before it is
   * done, and also when it cannot be: then it names what is meant as things stand, or nothing. The core and the page ask, never a rule.
   */
  touches?(s: S, args: Args, ctx: Ctx): readonly Touch[];
  /** Changes `s`. Returns whether it did any good. */
  act(s: S, args: Args, ctx: Ctx): boolean;
  /**
   * What comes of it later, by the keys of the tales that tell of that: somebody was sent out, something was left somewhere. A hand that has done it waits to hear, so the first of them
   * stands on the page until somebody has read it, whichever page that is. Asked right after it was done.
   */
  comes?(args: Args): readonly string[];
}

/** One thing that a deed does something to. */
export interface Touch {
  /** The name by which the view asks about it: see `Host.habits`. */
  what: string;
  /** What was done, seen from there. Completes “It …”: “put Osk there”. */
  say: string;
  /** It leaves that with less. This names what was taken, in whatever way lets a `Lack` tell later whether it is missing still. */
  less?: string;
  /** It breaks something off there that nobody else could go on with: whoever writes a habit is told so before it is theirs. Left out where it breaks off nothing. */
  breaks?: Break;
}
/** What is broken off by something that a habit does. */
export interface Break {
  /** With the names of those who are there at that moment. Completes “It would …”: “take Greta from the School, who is the last to know how to make candles”. */
  say: string;
  /** What it is, whoever it happens to, as a night can be counted by it: “the last who knows something away from where somebody could learn it”. Completes “It takes …”. */
  ever: string;
}

/** Somebody or something in a pastime that waits for an answer of a hand. */
export interface Waiting {
  /** Tells it from all else that has ever waited there: whoever has seen it is not told of it as if it were new. */
  key: string;
  /** Who, and for what, in no more than 30 letters and without a full stop: “Una would like your word”. */
  say: string;
  /** How long it waits yet, as the place counts that: “8 days”. Without it that is for as long as anybody likes, and then nobody is told of it any more who has been there. */
  left?: string;
  /** In about how many seconds that is, as things go now: of several the one that is over first is named. */
  within?: Tick;
  /** Where on its page the answers are, where they are not on the page itself: by a name in `Touch.what`, or by the key of what there is to want there (`pastimes/wants.ts`). */
  at?: string;
  want?: string;
}

/** Something that comes to a pastime from outside, whoever sends it. In a player's own life nobody can. */
export interface VisitSpec<S> {
  /** What it is, by itself: “a gale”. */
  say: string;
  /** Whether it can come at this moment. */
  can(s: S, ctx: Ctx): boolean;
  /** It comes, by the same code as when it does so by itself, so that the same is signalled and told. */
  come(s: S, ctx: Ctx): void;
}

export interface TaleSpec<S = unknown> {
  /** Something went wrong: Hindsight counts these. */
  bad?: boolean;
  /** Of what is no harm in itself, but shows how it went with a signal: which there had better be of it. What is `bad`, or `dear` to whoever looks after the place, says so already. */
  better?: 'more' | 'fewer';
  /** It says that somebody has seen the habit behind it do the same too often: until its cards say something else that does less good, or none. */
  stale?: true;
  /** Several tellings; which one is used depends on the moment, never on chance. */
  say: readonly ((d: TaleData) => string)[];
  /** What a lot of these are called: "strangers" in "137 strangers". A telling that needs no data can do without. */
  many?: string;
  /**
   * Whether what it tells of is there to be seen still: a wall that is empty, a custom, somebody who waits. When it has been told in an absence for the first time in a life, and it is, the
   * morning begins with it, whatever the cards say of how a night is told. What is not so any more when its turn comes to be said on the page is not said.
   */
  stays?(s: S): boolean;
  /**
   * Whether what it says is so still, of what may be over before its turn comes to be said on the page: somebody who is the last to know something, a sky that is out. What is not so any more is not said. Unlike
   * `stays` it puts nothing at the beginning of a morning. Asked for as long as the tale waits or stands there, and never in a night.
   */
  so?(s: S, d: TaleData): boolean;
  /**
   * Where on its page something can still be done about what it tells of: a name as in `touches`, or '' for the page itself. Nothing once it is too late, or has been seen to.
   * Said on another page the line leads there, and for as long as nobody has been there the name of the page is marked. That is so of what is
   * told with 12 or more: trouble that goes on, and is told again with less, is not announced again.
   */
  help?(s: S, d: TaleData): string | undefined;
  /** What was behind what it tells of, where that was no habit and the tale knows it. Completes “Behind it was …”: “an order on a nail”. Whoever was only asked about it is then not taken for the one that did it. */
  whose?(d: TaleData): string | undefined;
}

export type TaleData = Readonly<Record<string, string | number>>;

/** Which of its tellings a tale is told in, and whether that has been heard only just now: then nobody says it aloud, and a morning only counts it. */
export interface How {
  way: number;
  quiet?: true;
}

/**
 * A pastime touches the game only through this contract. Its state is plain JSON, its rules are integer arithmetic,
 * and its only chance is `ctx.roll`.
 */
export interface Pastime<S = unknown> {
  id: string;
  /** What players and commits call it. */
  no: number;
  name: string;
  /**
   * The version of its state. A change to the state's shape raises it and adds `migrations[old]`. That gets the life as well:
   * a rule that has changed the player's habits is the only one to know how to change them back.
   */
  v: number;
  migrations?: Readonly<Record<number, (s: unknown, life: Life) => unknown>>;
  begin(ctx: Ctx): S;
  /** Lives through one beat. Returns how many ticks until the next one, at least 1. */
  beat(s: S, ctx: Ctx): number;
  /**
   * The ticks of a beat once it has folded, with somebody there: while they look at its page, and while they look at another. What is left of
   * a beat when the page is turned is then as large a part of the other one, so that turning pages hurries nothing. Without it the beat is
   * finished as it was begun.
   */
  beats?: { looked: Tick; folded: Tick };
  signals: Readonly<Record<string, SignalSpec<S>>>;
  senses: Readonly<Record<string, SenseSpec<S>>>;
  deeds: Readonly<Record<string, DeedSpec<S>>>;
  tales: Readonly<Record<string, TaleSpec<S>>>;
  /**
   * What has brought a thing on its page to where it is at this moment, by its name in `DeedSpec.touches`: the place knows that for as long as it is so, also once nobody remembers which habit did what. Whoever asks whose doing it is reads this first.
   * Undefined where there is nothing to say of that. Only the page asks, and never in a night.
   */
  whose?(s: S, what: string): Cause | undefined;
  /** Who waits at this moment for an answer that is on its page. Whoever is on another page is told so for as long as it is so. Asked twice a second, and never in a night. */
  waits?(s: S, ctx: Ctx): readonly Waiting[];
  /** What can be sent to it, in a life beside this one alone: see `Beside`. */
  visits?: Readonly<Record<string, VisitSpec<S>>>;
  /** What other pastimes may read through `ctx.world`, folded or not. The names are listed in `pastimes/gifts.ts`. */
  gives?: Readonly<Record<string, (s: S) => unknown>>;
  /** What it sends elsewhere through `ctx.send`, by the same name, for whoever has too much of that there and does not know where it comes from. */
  sends?: Readonly<Record<string, Source>>;
  /** What other pastimes may send here through `ctx.send`. */
  takes?: Readonly<Record<string, (s: S, n: number, ctx: Ctx) => void>>;
  /** How it goes here, so that one stretch of time can be held against another. */
  fares?: {
    /**
     * What there is to be seen at this moment that it goes well by, and how much each comes to. Together they are how well it goes, 0 … 1000: the player
     * is never told that number, only how far two nights are apart by it. How large a part is depends on the thing itself and on no other part.
     */
    parts(s: S): readonly Part[];
    /** Each part by its key, for whoever saw more of it come of one night than of another, and for whoever saw less: “more light”, “less light”. */
    words: Readonly<Record<string, readonly [more: string, less: string]>>;
    /** Those parts of which anybody can say how many there are, by their keys: what each one adds to the part, and what a lot of them are called, as in `TaleSpec.many`. */
    counted?: Readonly<Record<string, {
      each: number;
      many: string;
      /** Whether there are fewer and fewer of them at this moment, with the page saying so. For as long as it is so it is found out by trial whose doing that is. Asked twice a second, and never in a night. */
      wanes?(s: S): boolean;
    }>>;
    /** A sentence about a stretch of time that went this well on average, or about the moment at which it ended. */
    say(mean: number): string;
    /** What all of it goes by. Completes “This is the better night, going by …”. */
    by: string;
    /**
     * What there is none of at this moment although it is needed, each by a name of its own, and in a sentence for whoever comes back: `say` can be content all
     * the same. The page has to show it to whoever goes and looks.
     */
    lacks?(s: S): readonly Lack[];
    /** What a hand can do at this moment about what is lacking at a place on the page (`at`, as in `Lack.what`), what helps most first: the answers that the page itself has there, so that nobody reads anything else about it elsewhere. */
    eases?(s: S, at: string, ctx: Ctx): readonly Ease[];
    /** What habits take away from a thing here and add to it, by its name in `touches`, so that it can be said of all of them together. */
    moves?: Readonly<Record<string, Moves>>;
    /** What somebody who looks after this place minds more than any number, the dearest first. A habit without which there is less good of it is not said to do harm, whatever all the rest comes to. */
    dear?: readonly Dear[];
    /** What has become well between two states of it, in a sentence each that is true of the second, for whoever comes back. What was well before is no news. */
    mended?(was: S, now: S): readonly string[];
  };
  /**
   * What can be arranged here that goes on standing once the hand has gone: where somebody is, what a line says. What of it a hand has changed in an evening, and nothing else since, is put
   * back as it was before the hand, and the night is lived once more like that. Without it a place says nothing about what was done there by hand.
   */
  stands?: {
    /** The deeds that arrange it. */
    by: readonly string[];
    /**
     * Each thing that can be arranged, by a name of its own, and how it is now, as short as can be put back: the save keeps it for an evening. What is not there is left out.
     * Undefined while nothing of it is anybody's to arrange, and then whatever a hand had arranged is forgotten.
     */
    read(s: S): Readonly<Record<string, string>> | undefined;
    /** Puts these back as they were, '' for what was not there, and takes away what is only there because of them. */
    back(s: S, was: Readonly<Record<string, string>>): void;
    /** What a hand did to these, as it left them. Completes “With your own hands you …”: “told Osk to hold on”. */
    say(s: S, was: Readonly<Record<string, string>>): string;
  };
  /**
   * What a player has won or chosen here that goes on working by itself: something that hangs over a table, an answer that people live by. Where something goes wrong it is lived again without each of them, like without a habit,
   * and the one without which it would not have is named.
   */
  chosen?(s: S): readonly Chosen<S>[];
  /**
   * What a hand has settled here for as long as the life lasts, put into the state as it was when an absence began: whoever goes through that night again wants to know what their habits
   * make of things as they are by now. Undefined where nothing has been settled since. Asked after each deed of a hand.
   */
  settled?(then: S, now: S): S | undefined;
  /** Dealt to later lives only: a first life never opens it. */
  later?: boolean;
  /** Every later life ends with it: it comes after those that the seed deals, and takes the place of none of them. One that began without it gets it when somebody comes back. */
  last?: true;
  /** It wants `ctx.beside`. */
  asks?: true;
  /** Nights that somebody here asks for, and that only habits can bring about, by a name of their own. One is asked for at a time, of all places together. */
  tasks?: Readonly<Record<string, TaskSpec<S>>>;
  /** What of it can be kept when a life ends, beside habits and words, which are not its to offer. */
  memories?: {
    offer(s: S): readonly Memory[];
    /** What goes along by itself, and takes none of the places there are for that. It brings its pastime with it, or nobody would find it. */
    along?(s: S): readonly Memory[];
    /** Takes in what was kept or went along, right after `begin` in the next life. */
    take(s: S, memory: Memory, ctx: Ctx): void;
  };
}

/**
 * One thing that has to be so of a night. The core counts it, so that a night that is only tried and the one that comes are told by the same measure. `say` names it beside its
 * number, with the limit in it: “matches, twelve at most”.
 */
export type Need = { say: string } & (
  /** So often at least, or at most, a tale is told, or habits do a deed, whatever comes of that: `name` is `pastime.key`. */
  | { of: 'tale' | 'deed'; name: string; least?: number; most?: number }
  /** So many habits at most do anything in a place, however often. */
  | { of: 'hands'; p: string; most: number }
  /**
   * For so many of a thousand looks, one each minute, all of this is so. With `every` only each second, each third time counts that the first of these has come to be so, whichever of them that begins with:
   * the best of the ways to count them is what it came to. With `after` only what there is to see once so many seconds of the night are over, and it is a share of that: what the evening before has brought about is nobody's fault by then.
   */
  | { of: 'time'; so: readonly IfCard[]; least: number; every?: number; after?: Tick }
  /** It is so as somebody leaves, so that no hand can see to it beforehand, or when they are back. */
  | { of: 'evening' | 'morning'; so: IfCard });

/**
 * A night that somebody asks for. One obvious habit does not bring it about, nor does luck: a good set does so on nine nights of ten, and what a player has anyway on next to none.
 * There is more than one way to do it. Nothing is lost by a night that is none.
 */
export interface TaskSpec<S = unknown> {
  /** How often it can be had, once if it does not say: each time it asks for something else. */
  times?: number;
  /** Nobody asks for it once this page has folded, and it is none of those that are still to be had. One that was asked for before stays. */
  untilFolded?: true;
  /** Who asks and what else it is about, where somebody could ask just now, with every word there that it takes. `done` is how often they have had it, which is less than there are `times`. */
  asks(s: S, done: number, ctx: Ctx): TaleData | undefined;
  /** What it is called: “a night on twelve matches”. */
  called(d: TaleData): string;
  /** What they say when they ask for it, in the voice of the place: what is wanted and why, and never how it is done. */
  say(d: TaleData): string;
  needs(d: TaleData): readonly Need[];
  /** Told in the morning after it was so. */
  well(d: TaleData): string;
  /** Told in the morning after it was not, by the first of its needs that was not met, one for each: how it went, as something to laugh at or to learn from. `n` is the number that it came to, and `told` says how often anything was told that night, by `pastime.tale`: the same number can come about in more than one way. */
  amiss: readonly ((d: TaleData, n: number, told: Told) => string)[];
  /**
   * What there is of it from then on, in this life and those after it, for whoever has had it so often: something small that nobody can do anything with. It is said in the morning after it, and by
   * the name of the place it is in when that is pressed.
   */
  stays?(times: number): Stay;
}
/** How often something was told in a night, by `pastime.tale`. */
export type Told = (tale: string) => number;
/** What a night that somebody had asked for has left in a place. `say` is a sentence or two in the voice of that place, true on any day. */
export interface Stay {
  p: string;
  say: string;
}

/** Something that a player has won or chosen, and that goes on working without them. */
export interface Chosen<S = unknown> {
  /** Tells it from all else that there could be: another prize, another answer. */
  key: string;
  /** What it is, by itself, for a sentence that goes on after it: “the ladder over the table”. */
  say: string;
  /** What it does, in a sentence of its own: whoever reads that it is behind something has to see why. */
  does: string;
  /** Where on its page it is, by a name as in `Touch.what`, or '' for the page itself: the line leads there. */
  at: string;
  /** Takes it away, with nothing in its place. */
  without(s: S): void;
}

/** What has brought something to where it is. */
export interface Cause {
  /** The habit that did it, by its number, 0 for a hand, or -1 for a hand that nobody told to. Left out where it was none of these. */
  by?: number;
  /** As in `Touch.say`: “put them at the School”. Where it was neither a habit nor a hand it is a sentence of its own: “They went there by themselves.” */
  say: string;
  /** It was no later than this, where that is known: a habit that was rewritten since did it as it was then. */
  until?: Tick;
}

/** One of the things that a pastime fares well or badly by. Without a key it is what a limit takes from the others, or what is added to all of them alike, and is never named. */
export interface Part {
  key?: string;
  n: number;
}

/** Something that somebody minds: how often one of the `tales` is told, by its key, or how much there is of one of the parts of `fares`. */
export type Dear = { tale: string; bad?: true } | { part: string };

/** Something that there is none of although it is needed. */
export interface Lack {
  /** Tells it from everything else that can be lacking there. */
  key: string;
  /** A sentence that says so. */
  say: string;
  /** Where on the page it is lacking, by a name in `touches`: the habits that had a hand in it are among those that have left that with `less`. */
  what: string;
  /** Whether what was taken from there, by its name in `Touch.less`, is missing still. */
  still(less: string): boolean;
  /** The signal that a habit would wait for to do something about it. */
  when?: string;
}

/** Something that a hand can do about what is lacking: a deed, by the words that it has on its page. */
export interface Ease {
  key: string;
  args: Readonly<Record<string, string>>;
  /** What is pressed, without a capital: “send Osk to the Field”. */
  say: string;
  /** What anybody there could guess would come of it. */
  guess: string;
  /** What is so once it is done, in a sentence. */
  done: string;
}

/** What a pastime sends elsewhere, seen from where there is too much of it. */
export interface Source {
  /** Where on its page that is made, by a name in `touches`. */
  what: string;
  /** Says so in a sentence, as a cause and never as what to do about it: “It is made at the Chandlery, by whoever stands there.” */
  say: string;
  /** Deeds of this pastime that leave less of it to be sent. They are tried, with every choice of a slot that has few, and nobody is told which they are. */
  less: readonly Omit<DoCard, 'p'>[];
}
/** What there is at a thing that habits can take away and add. */
export interface Moves {
  /** Completes “Seven of your habits take …”, and “… put …”: “people out of the Field”, “people there”. */
  take: string;
  put: string;
  /** Whether that is what was taken, by its name in `Touch.less`: whatever else was taken there is not counted. */
  is(less: string): boolean;
}

/** Something that can be kept from one life to the next. */
export interface Memory {
  kind: 'person' | 'law' | 'thing';
  /** Tells it from all else the pastime offers. */
  key: string;
  /** What it is called: “Oda”. */
  say: string;
  /** What it was in the life that ends, in a sentence. */
  more?: string;
  /** What is said as it is left behind. */
  parting?: string;
  /** Whatever the pastime needs to take it back in: plain JSON, like its state. */
  data?: unknown;
}

/** One of the `visits` of a pastime. */
export interface Visit {
  p: string;
  visit: string;
}
/** Something done by hand, or sent, so many seconds into a night that is only looked at. */
export type Doing = (DoCard | Visit) & { after: Tick };

/** An input that was given so many seconds into a stretch of time that is lived again, or in its place only the ennui that it took. */
export type Done = ({ input: Input } | { cost: number }) & { after: Tick };

/** A small life: what is dealt to it is all open from its first moment, and was finished in a life before. */
export interface House {
  seed: number;
  deal: readonly string[];
  /** For how long the habits of the plan have looked after it before the night begins. Without it the night is its first. */
  age?: Tick;
  /** Who has looked after it for so long, where it was not the habits of the plan: they begin with the night. */
  until?: readonly HabitDraft[];
}

/** A night that never was, in plain JSON: whoever keeps this can live it again. */
export interface Plan {
  /** Where it is lived. Without one, it is lived here: in the life the pastime is in, from this moment on. */
  house?: House;
  /** What looks after it: in a house nothing else does, and here it is what the player has, unless this says otherwise. */
  habits?: readonly (HabitDraft | Habit)[];
  /** Which rules it has. None unless this says so, and here only those that this life has. */
  twists?: readonly string[];
  seconds: Tick;
  doings?: readonly Doing[];
  /** Everything that there is to draw of the night is kept as well: `seen` and `heard`. */
  closely?: true;
}

/** A night that never was, as it went. */
export interface Lived extends Night {
  /** For each sense of the pastimes in it, as `pastime.sense`, what it was at each look. The lists all end at the last look: one of a pastime
   * that opened on the way is shorter. Only of a night lived `closely`. */
  seen?: Record<string, Value[]>;
  /** Everything that was signalled, answered or not, and what the senses of its pastime were just then. Only of a night lived `closely`. */
  heard?: (WhenCard & { at: Tick; saw: Readonly<Record<string, Value>> })[];
}

/**
 * Lives beside the one a pastime is in, for one that `asks`. The pastime itself is in none of them, and nothing done in them
 * reaches this one. The same plan gives the same night, and what comes back is read and never changed or kept.
 */
export interface Beside {
  /** What is dealt to this life besides the pastime that asks, in order: what a house can be made of. */
  readonly deal: readonly string[];
  /**
   * The night, once all of it is asked for. With `upTo` only so many seconds of it are lived, the `age` of its house first, and the next
   * call goes on from there: that is how a night in a house is spread over beats. Here it is always lived at one go, each time it is
   * asked for: hold on to it for as long as the beat lasts.
   */
  live(plan: Plan, upTo?: Tick): Lived | undefined;
  /** What a hand could do at the end of such a night, and after that what could be sent (`visit`), and what each is called. */
  offers(plan: Plan): readonly ((DoCard | Visit) & { say: string })[];
  /** Every way in which a habit can differ by one card, for whoever lives where this night ends. */
  variants(plan: Plan, h: HabitDraft): readonly Variant[];
  /** Whether the second of two nights went better, and where and by which card they first parted. */
  judge: typeof judge;
  parting: typeof parting;
  /** What a card says. */
  say(card: WhenCard | IfCard | DoCard): string;
}

/** What a rule of a whole life may do to it. Only a `Twist` gets one. */
export interface Mind {
  /** Its story, what has been met and the states of places are shared with the life before this one: put something else in their place, and never write into them. */
  readonly life: Life;
  readonly pastimes: ReadonlyMap<string, Pastime>;
  /** Beats again at this moment, if it would not before. */
  wake(at: Tick): void;
  /** Does something as a hand that nobody told to, or as this habit. Undefined when it cannot be done. */
  act(card: DoCard, as?: Habit, subject?: string): boolean | undefined;
  /** Calls a habit as if what it waits for had come, about this subject, and no rule is asked whether it may. Says whether it did anything. */
  ask(id: number, subject?: string): boolean;
  /** Puts a habit in that nobody has paid for, in the place after another one, or last. */
  write(draft: HabitDraft, after?: number): Habit;
  forget(id: number): void;
  rest(id: number, on: boolean): void;
  /** A word that belongs to no pastime comes into the language. */
  meet(card: DoCard): void;
  /** What a pastime that is open has before it when it is asked something. It is only to be read. */
  look(p: string): Ctx;
  /** What will be told in the seconds to come if nobody does anything, of what is worth at least so much. */
  ahead(seconds: number, worth: number): { tale: Tale; text: string; bad: boolean }[];
  /** The player goes on from the newest pastime, which stays open, and the next one opens. */
  go(): void;
}

/**
 * Rewrites one rule for a whole life. It has words, deeds and tales like a pastime, whose name it never needs to know,
 * no place on the page, and a few more hooks. Its `no` is below 0.
 */
export interface Twist<S = unknown> extends Pastime<S> {
  /** The rule, for whoever has met it. */
  rule: string;
  /** Another rule that is not dealt to the same life. */
  apart?: string;
  /** Asked before a hand does something: true, and it is no longer a hand's to do. Habits do it all the same. */
  bars?(s: S, card: DoCard): boolean;
  /** Asked when what a habit waits for has come: false, and it does not look at its cards. */
  may?(s: S, h: Readonly<Habit>, ctx: Ctx): boolean;
  /** `may` picks one of all who wait for the same thing: it is asked before any other rule, and nobody is held back by whoever leaves something be. */
  single?: true;
  /** Something was done, by a habit or, when there is none, by a hand. `fits` is as in `DeedSpec`, and `touches` is what a habit did to things that has not been right yet (`Habit.owed`). */
  did?(s: S, what: { h?: Habit; cards: readonly DoCard[]; good: boolean; fits: readonly string[]; touches: readonly Touch[] }, ctx: Ctx): void;
  /** Something was signalled, and no habit did anything about it. True says that it has been seen to, or will be, and is not to be brought up. */
  unanswered?(s: S, signal: WhenCard, subject: string, ctx: Ctx): boolean | void;
  /** Something is about to be told. False keeps it from being said aloud. */
  told?(s: S, tale: Readonly<Tale>, text: () => string, ctx: Ctx): boolean;
}

/**
 * A place that is no pastime and is dealt to nobody: it opens for whoever comes upon it, in any life, and nothing waits for that.
 * From then on it hears of everything that a rule of a life hears of. Its `no` is below 0 as well.
 */
export interface Room<S = unknown> extends Twist<S> {
  /** Whether somebody who is there and has touched nothing for so many seconds comes upon it, in the life as it is. */
  found(still: Tick, life: Readonly<Life>): boolean;
  /** Nobody has to find it: `found` always says so, that it is there is no first, it goes at its own pace however long nobody was there, and a night lived here has it. */
  always?: true;
  /** Somebody goes: asked before anything is told of the time without them. Habits that are written, forgotten or laid to rest here are nobody's change of the evening. */
  leaves?(s: S, ctx: Ctx): void;
  /** Somebody is back, and the story of that time is over. */
  returns?(s: S, ctx: Ctx): void;
  /** What of it goes on into the next life, from its state at the end of this one. Without this it is found anew. */
  goesOn?(s: S): S;
}

export type FirstKind = 'signal' | 'sense' | 'deed' | 'place' | 'failure' | 'tale' | 'rule' | 'habit' | 'pastime';

export interface Ctx {
  readonly now: Tick;
  /** When somebody was last there, whether or not they did anything. */
  readonly here: Tick;
  /** When a habit was last written, or -1 while there is none: one that waits for what is already so has to be told of it. */
  readonly written: Tick;
  /** True once the pastime has become a working part of the next one. */
  readonly folded: boolean;
  /** Whether somebody is looking at its page, by the last time that passed: up to a second behind the hand, so it is for a beat and not for a `can`. */
  readonly looked: boolean;
  /** How many lives before this one have finished this pastime. What is known by heart can be shorter, or begin further on. */
  readonly again: number;
  /** The habits of the life before, as they were when it ended. None in a first life. */
  readonly before: readonly Habit[];
  /** The player's habits as they are at this moment. Read them, never change them. */
  readonly habits: readonly Habit[];
  /** Only for what rewrites the rules of a life, never for a pastime. */
  readonly mind?: Mind;
  /** Only for a pastime that `asks`. */
  readonly beside?: Beside;
  /** What the signal being answered was about, such as a person's id. */
  readonly subject: string;
  /** How much ennui the player has. */
  readonly ennui: number;
  /**
   * Ennui is used up, by a deed whose `can` has seen that there is enough of it. A hand is not bored by what it pays for, and gets none for it.
   * `what` says on whom and for what, so that it can be read afterwards. Completes “12 ennui …”: “to tell Rook about Corrie”.
   */
  spend(n: number, what: string): void;
  /** The habit doing this, or on whose card a sense is asked, 0 for a hand or the world itself, or -1 for a hand that nobody told to. */
  readonly habit: number;
  /** Chance: 0 … n-1, the same for the same life, moment and salt whatever the player did. */
  roll(salt: number, n: number): number;
  /** Tells the habits that something happened. */
  signal(key: string, subject?: string): void;
  /**
   * Puts something in the Chronicle. `about` names the signal whose handling led to it, so the Chronicle can point at
   * the habit and card behind it. A rule of a life can name the habit itself, by its number. `how` is for a pastime that remembers what it has said.
   */
  tell(kind: string, weight: number, data?: TaleData, about?: string | number, how?: How): void;
  /** Meets something new. True the first time. */
  first(kind: FirstKind, key: string): boolean;
  /** What another pastime gives under this name, or `otherwise` while none does. Read it, never change it. */
  world<T>(key: string, otherwise: T): T;
  /** Hands an amount to whichever open pastimes take it. True when one did. */
  send(key: string, n: number): boolean;
  /**
   * Said once at the beginning of a round that comes by itself (a day, a raid), of which there is one in so many ticks once it has folded
   * and nobody looks. Whether what this round sends is to be sent: of those that only come because somebody looks, it is not. Asked again it
   * is another round, so one that takes longer than a beat keeps the answer.
   */
  counts(round: Tick): boolean;
  /** The crack has been followed: this pastime folds and the next one opens. */
  crack(): void;
}

export type Op = 'atLeast' | 'under' | 'is' | 'isNot';

export interface WhenCard {
  p: string;
  key: string;
}
export interface IfCard {
  p: string;
  key: string;
  op: Op;
  v: Value;
}
export interface DoCard {
  p: string;
  key: string;
  args: Args;
}

/** How a card has answered: at first, and lately. Both are 0 … 1024. */
export interface Wear {
  n: number;
  base: number;
  now: number;
}

/** One time a habit was called. */
export interface Call {
  at: Tick;
  /** Which card stopped it or did no good, or 0 if none did. */
  card: number;
  /** What the if-card that stopped it saw. */
  saw?: Value;
  /** It was not asked at all: this habit had left it be, and had done so until somebody is back if `back`. */
  by?: number;
  back?: true;
  /** What it waits for had not come: a rule of this life asked it. That says nothing about how well its cards fit. */
  asked?: true;
}

export interface Habit {
  id: number;
  name: string;
  on: boolean;
  /** When its cards were last written. */
  made: Tick;
  when: WhenCard;
  ifs: IfCard[];
  dos: DoCard[];
  /** One entry per card after the first: the ifs, then the dos. */
  wear: Wear[];
  heard: number;
  /** How often it did something, for good or ill. */
  done: number;
  /** Of one that has been rewritten: how often it had done something until then, in whatever words, and 0 where it never had. In a save from before anybody counted that it is missing. */
  before?: number;
  /** The last few times it was called, newest last. */
  calls: Call[];
  /** Second nature: it takes no room in the mind, and cannot be changed until it is broken. */
  nature?: true;
  /**
   * Of one that has been paid for and has not been right yet: the words that the page had put on it, and whether there is another on it. That is found out when it is written, since it would be asked at
   * everything that the habit does. See `src/twists/right.ts`.
   */
  owed?: { page: readonly string[]; own: boolean };
  /** Of one that was had for less than any other: how much that was, and the deeds, as `pastime.key`, that a hand was tired of. Once it does none of them any more the rest is due. */
  paid?: { n: number; by: readonly string[] };
}

/** Something that has been left be until somebody is back: until then no habit is asked about it again. */
export interface Hush extends WhenCard {
  subject: string;
  at: Tick;
  /** The habit that left it be. It holds for as long as that one stands as it did. */
  by: number;
}

/** Ennui that was used up by a deed. */
export interface Spent {
  at: Tick;
  n: number;
  /** As in `Ctx.spend`. */
  what: string;
  /** The habit that did it, or 0 for a hand. */
  by: number;
  /** As in `Touched`. */
  as?: string;
}

/** Something that a habit did to a thing of a pastime: see `Touch`. */
export interface Touched {
  p: string;
  what: string;
  say: string;
  by: number;
  at: Tick;
  /** What the habit was called then, once it is another one or has been forgotten. In a save from before anybody wrote that down it is missing. */
  as?: string;
}
/** Something that it took from there: see `Touch.less`. */
export interface Taken extends Touched {
  less: string;
}

export interface Tale {
  at: Tick;
  p: string;
  kind: string;
  d: TaleData;
  /** Which of its tellings it is told in. Without it that goes by the moment. */
  way?: number;
  /** It was heard in these words only just now: see `How`. */
  quiet?: true;
  /** What it was worth when it happened: less for each like it before in the same story. */
  w: number;
  /** Behind it: a habit and a card of that habit, 0 for the when. */
  h: number;
  card: number;
  /** That habit was the last to be asked about it, and this card did no good: it was not this card that did it. A save from before that was written down does not say so. */
  asked?: true;
}

/** What happened between two times the player looked. */
export interface Story {
  from: Tick;
  to: Tick;
  counts: Record<string, number>;
  /** Signals, as `pastime.key`, and how often no habit did anything about them. */
  unanswered: Record<string, number>;
  best: Tale[];
  /** Something that went wrong with a habit behind it, picked from all of them, and what they weigh together. */
  fault?: { sum: number; tale: Tale };
}

export interface Sample {
  at: Tick;
  when: string;
  /** What that signal was about. */
  subject: string;
  args: Args;
  sees: Record<string, Value>;
  fits?: readonly string[];
}

/** What a player may keep when a life ends: of a pastime, a rule of that life, a habit, or a word off their cards. */
export interface Keepsake extends Omit<Memory, 'kind'> {
  kind: Memory['kind'] | 'habit' | 'word';
  /** Whose it is: a pastime or a rule. */
  p: string;
}

export interface Life {
  /** The save version this shape belongs to. */
  v: number;
  seed: number;
  /** Which life this is, the first being 1. */
  no: number;
  /** What rewrites the rules of this life. */
  twists: string[];
  /** What was kept of the life before. */
  kept: Keepsake[];
  /** Everything that was met in any life before, by its name in `firsts`. It never changes while a life lasts. */
  known: Readonly<Record<string, true>>;
  /** How many lives before have finished each pastime. */
  finished: Record<string, number>;
  /** The habits of the life before, as they were when it ended. They never change either. */
  before: readonly Habit[];
  now: Tick;
  /** When somebody was last there. */
  here: Tick;
  /** The page that somebody is looking at, or '' when nobody is there. */
  at: string;
  deal: string[];
  /**
   * `left` is a pastime known from another life that the player has gone on from: it stays as open as it was. `round` is the last one it
   * has asked about since it folded, and whether anybody has looked since then.
   */
  pastimes: Record<string, { v: number; opened: Tick; folded: boolean; next: Tick; s: unknown; left?: true; round?: { at: Tick; looked: boolean } }>;
  habits: Habit[];
  nextHabit: number;
  /** What is left be until somebody is back. */
  quiet: Hush[];
  /** What habits took from something, where its pastime says what it lacks: of each thing taken the last time, the oldest first. */
  taken: Taken[];
  /**
   * What habits did with somebody there, who may ask whose doing it was: the last of each habit to each thing, the oldest first. Whatever was done from `since` on and is not
   * replaced by something later is among them. It begins anew after a time with nobody there.
   */
  hands: { since: Tick; all: Touched[] };
  firsts: Record<string, Tick>;
  wonder: number;
  ennui: number;
  /** The player has said that no habit may use any of it. */
  shut: boolean;
  /** How many moments of each pastime are known by heart, so that more than usual can be kept of this life, and when the last was learnt. The last of them stands last. */
  learnt: Readonly<Record<string, { n: number; at: Tick }>>;
  /** The last few times that a deed has used some of it up, the oldest first. What habits were bought with is not among them. */
  spent: Spent[];
  /** How often a hand has done each deed since it last became a habit. */
  tired: Record<string, number>;
  /** How many of those times a long absence has made a hand forget. What a habit costs goes by all of them. */
  rested: Record<string, number>;
  watched: Record<string, Sample[]>;
  /** The last signals heard, newest first, for guessing what a hand is answering. `own` are those that a deed of its own has brought about at once. */
  heard: { at: Tick; key: string; subject: string; own?: true }[];
  story: Story;
  past: Story[];
  /** The habits an absence was last lived again with, as `livedWith` tells them apart. */
  looked: string;
  lately: Tale[];
}

export type Input =
  /** `here` says that somebody was there to see it, `at` which page they were looking at, and `still` for how many seconds they have touched nothing. */
  | { do: 'pass'; to: Tick; here?: boolean; at?: string; still?: Tick }
  | { do: 'deed'; p: string; key: string; args?: Args }
  /** The habit that a hand has been following, or another one: whoever has tried other words on it before it was theirs. What it takes goes by what it is by then: see `priceOf`. */
  | { do: 'form'; p: string; key: string; habit?: HabitDraft }
  /** `offer` is what the page had put on its cards, if it had: whoever keeps that as it is has not thought of it. */
  | { do: 'write'; habit: Habit | HabitDraft; offer?: HabitDraft }
  /** With `back` it gives its work back to the hand, and what there is of ennui in that. */
  | { do: 'forget'; id: number; back?: true }
  | { do: 'rest'; id: number; on: boolean }
  /** From now on a habit has its turn directly before this one, whatever either waits for, or last of all with 0. */
  | { do: 'turn'; id: number; before: number }
  /** Makes a habit second nature, or breaks it again. */
  | { do: 'nature'; id: number; on: boolean }
  /** From now on no habit uses up any ennui, or they may again. */
  | { do: 'shut'; on: boolean }
  /**
   * An absence is lived again: the first time, that is something new. Once it has been lived to its end, `unanswered` is
   * what was left so in it, as in `Story`. With `lately` it is the last few minutes and no absence, and with `ahead` the night to come: each is something new of its own.
   */
  | { do: 'lookBack'; unanswered?: Readonly<Record<string, number>>; lately?: true; ahead?: true }
  /** The player goes: what happens from here on is another story. */
  | { do: 'leave' }
  /** A finished life ends, and the next one begins with what is kept of it: what counts most comes first. */
  | { do: 'end'; keep: readonly Pick<Keepsake, 'kind' | 'p' | 'key'>[] }
  | { do: 'return' };

export type HabitDraft = Pick<Habit, 'name' | 'when' | 'ifs' | 'dos'> & { id?: number };
