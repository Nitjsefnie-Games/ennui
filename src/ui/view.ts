import type { Args, Life } from '../core/types.ts';

/** What a pastime's view may ask of the page around it. */
export interface Host {
  life(): Life;
  deed(key: string, args?: Args): void;
  /** What another pastime gives under this name, for drawing its effect here. */
  world<T>(key: string, otherwise: T): T;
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
  mount(stage: HTMLElement, host: Host): Instance;
}
