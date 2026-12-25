import type { Args, Beside, HabitDraft, Life, Tale, Tick } from '../core/types.ts';

/** What a pastime's view may ask of the page around it. */
export interface Host {
  life(): Life;
  /** What somebody has come to see about, by its name in `DeedSpec.touches`, where a line on another page has led them here: the page opens with that asked about. */
  about?: string;
  deed(key: string, args?: Args): void;
  /** What another pastime gives under this name, for drawing its effect here. */
  world<T>(key: string, otherwise: T): T;
  /**
   * A button that leads to the habits that have a hand in a thing, by its name in `DeedSpec.touches`, for the line that says what the thing is. `name` is what it is
   * called: “the Field”. Nothing where no habit has, or where there are so few that nobody loses their way among them.
   */
  habits(what: string, name: string): HTMLElement | undefined;
  /**
   * What the place lacks (`fares.lacks`) and would not lack without some habits, in a sentence that names them. Hidden while there is nothing to say. `data-what` is the
   * thing on the page that it is about, and with `data-quiet` it has been said lately, and is for whoever asks about that thing. The view of a pastime
   * that can lack something puts it where the eye is, into room that is there in any case: nothing may move for it.
   */
  harm: HTMLElement;
  /**
   * Whose doing it is that there are fewer and fewer of those whom the place counts (`fares.counted`), or that it is none of the player's, in a sentence or two. Hidden for as long as nobody knows, and some
   * minutes after it is over. The view puts it right after what it says of that itself, and where somebody asks why there are fewer.
   */
  ebb: HTMLElement;
  /** What is in the way of this press, in a sentence, where the view knows it and the rules are not asked. It is said where the page shows nothing new for the press. */
  hinder(why: string): void;
  /** Lives beside this one, for a pastime that `asks`. */
  beside(): Beside | undefined;
  /** Opens the sheet of something that can be decided here (`View.decides`), by its key there. */
  decide?(want: string): void;
  /** Opens the editor with a habit that the pastime has found, for the player to write down or not. With the `id` of one that there is it is that one, with these cards on it. */
  write?(draft: HabitDraft): void;
}

/** Something that can be decided here, mostly for ennui, among a few choices. It stands among what is on offer, and opens on a sheet on which each choice says what would come of it before anybody pays. A deed without `costs` takes nothing. */
export interface Decision {
  /** Its key in `wantsOf`. */
  want: string;
  deed: string;
  /** What it is called where it is on offer, and what it is about, in a few words. */
  say: string;
  note: string;
  /** What is read before the choices, and what each of them is called and does. */
  lead: string;
  choices: readonly { args: Args; say: string; note: string }[];
  /** There is only one answer to it, and a press on the offer gives it. */
  once?: true;
  /** Nobody has done it yet, in this life or in another. Until it has stood there for a while it is not put behind anything else, and this is what it is called where it is all the same: “the bench”. */
  fresh?: string | undefined;
  /** Somebody waits there for an answer, and not for long: it stands before everything else that is on offer. */
  first?: true;
  /** For whoever has not enough yet: the deed that puts by what it takes, or takes that back, and what its key says. */
  put?: { deed: string; args: Args; say: string };
}
export interface Instance {
  /** Draws one frame. `ms` is for motion only: nothing in the game depends on it. */
  draw(life: Life, ms: number): void;
  destroy(): void;
}

/** How a pastime looks. It lives in the pastime's folder and only draws state and sends deeds. */
export interface View {
  /** Leave out the shared row of deed buttons: the view brings its own controls for every deed. */
  ownControls?: boolean;
  /** One plain sentence for people who cannot see the picture. */
  describe(life: Life): string;
  /**
   * One sentence for whoever asks what is still open here: that something is, in the voice of the place, and never how it is done. It names
   * only what this player has met. Once the place is finished it says that nothing waits there. Without it the name of the page does not answer.
   */
  left?(life: Life): string;
  /** That sentence as it is where nothing waits there at all any more. Whoever has heard it of one place is not told the same of each of the others. */
  over?: string;
  /** What it says of a press that came to nothing, where nothing better is known: a few sentences that are true of any of them, in the voice of the place. */
  nothing?: readonly string[];
  /** What it says of a press on what is chosen already and stays so. It stands after its name: “Osk: Chosen already.” */
  held?: string;
  /** What can be decided here for ennui on a sheet of its own. Nothing while there is nothing to choose from. */
  decides?(life: Life): readonly Decision[];
  /** What was told of those whom the player has done something with, the oldest first. It can be read again in the Chronicle, whatever was said after it. */
  kept?(life: Life): readonly (Pick<Tale, 'at' | 'p' | 'kind' | 'd' | 'way'> & { /** It is about somebody whom the player has picked out, and is read before the rest. */ first?: true })[];
  /**
   * How it stands at this moment, in a sentence or two of no more than 120 letters, for whoever spent the evening here and comes back in the morning: first what they are waiting for, if there is
   * anything, and nothing of what is still to be found.
   */
  now?(life: Life): string;
  /**
   * What a morning tells of the place, and may begin with: what became, while nobody was there, of somebody or something that the player had to do with by hand in the evening, that a hand had paid for, promised, asked for or put somewhere, in one sentence of no more than
   * 140 letters, or 180 with whoever has waited before it: who has it now, or that it waits, or who has waited for the player. Nothing where nothing has, and nothing is made up. `left` is the life as it was when they went, and `since` when that evening had begun: what was done before it has had its morning. What is about several of them is a list,
   * all of it together no longer than that: the most telling one may stand by itself above all else.
   */
  became?(left: Life, life: Life, since: Tick): string | readonly string[] | undefined;
  mount(stage: HTMLElement, host: Host): Instance;
}
