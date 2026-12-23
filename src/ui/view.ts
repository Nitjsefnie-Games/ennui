import type { Args, Beside, HabitDraft, Life } from '../core/types.ts';

/** What a pastime's view may ask of the page around it. */
export interface Host {
  life(): Life;
  deed(key: string, args?: Args): void;
  /** What another pastime gives under this name, for drawing its effect here. */
  world<T>(key: string, otherwise: T): T;
  /**
   * A button that leads to the habits that have a hand in a thing, by its name in `DeedSpec.touches`, for the line that says what the thing is. `name` is what it is
   * called: “the Field”. Nothing where no habit has, or where there are so few that nobody loses their way among them.
   */
  habits(what: string, name: string): HTMLElement | undefined;
  /** Lives beside this one, for a pastime that `asks`. */
  beside(): Beside | undefined;
  /** Opens the editor with a habit that the pastime has found, for the player to write down or not. */
  write?(draft: HabitDraft): void;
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
  mount(stage: HTMLElement, host: Host): Instance;
}
