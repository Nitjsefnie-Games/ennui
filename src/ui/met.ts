import { sayTale } from '../core/chronicle.ts';
import type { Game } from '../core/game.ts';
import type { Life, Tale } from '../core/types.ts';
import { ABOUT, meetingsIn, MET, type Meeting } from '../pastimes/meet.ts';
import { wantsOf } from '../pastimes/wants.ts';
import { namesIn } from '../twists/right.ts';
import { h } from './dom.ts';
import { BROUGHT, type Session } from './session.ts';
import { nameIn } from './words.ts';

/**
 * The first minutes of whoever has been given a life by somebody else. They have eighty habits, six pages and nobody whom they know, and are met by one of those who live there, with something at stake and what they
 * can do about it. Then a habit does something before their eyes, and they hear whose that was, and at last there is something to want. Whoever does anything else instead goes their own way, and is told no more of that.
 */

/** Seconds within which something has to come of what they do, or it is no first thing to do, and how often it is looked at in that time. */
const [SOON, LOOK] = [150, 3];
/** So many of those that are to be met in one place are tried, and milliseconds after which only those are that need no trying. */
const [TRIED, PATIENT] = [6, 1200];
/** Milliseconds after which nothing is quieter for them any more, whatever has come of it. */
const QUIET = 240_000;
/** Milliseconds after what they have done before a habit of the life is pointed out, and after which nobody waits for one to do anything on that page. */
const [FIRST, LONG] = [9000, 45_000];
/** Milliseconds after which nothing is going to come of it. */
const LATE = 200_000;
const WHOSE = 'Whoever was here before you wrote that down one evening, and it goes on by itself.';

/** Everything that is to be met in a life, what there is most at stake for first. */
export function meetings(game: Pick<Game, 'look'>, life: Life, open: readonly string[]): { p: string; m: Meeting }[] {
  return MET.filter((p) => open.includes(p)).flatMap((p) => meetingsIn(p, life.pastimes[p]!.s, game.look(life, p)).map((m) => ({ p, m }))).sort((a, b) => b.m.w - a.m.w);
}
/** The best of them of which something good will come. */
export function best(game: Pick<Game, 'look' | 'step'>, life: Life, open: readonly string[]): { p: string; m: Meeting } | undefined {
  const [tried, since] = [new Map<string, number>(), performance.now()];
  return meetings(game, life, open).find(({ p, m }) => {
    const n = tried.get(`${p} ${m.w}`) ?? 0;
    tried.set(`${p} ${m.w}`, n + 1);
    return n < TRIED && (!m.came || performance.now() - since < PATIENT) && goesWell(game, life, p, m);
  });
}
/** The life with that done in it, or nothing where it cannot be. */
export function done(game: Pick<Game, 'step'>, life: Life, p: string, { does }: Pick<Meeting, 'does'>): Life | undefined {
  return does.deeds.reduce<Life | undefined>((now, deed) => { const next = now && game.step(now, { do: 'deed', p, ...deed }); return next === now ? undefined : next; }, life);
}
/** Whether it can be done, and something good comes of it soon, as things go now. What comes between once is seen to. */
export function goesWell(game: Pick<Game, 'step'>, life: Life, p: string, m: Meeting): boolean {
  const told: Tale[] = [];
  let now = done(game, life, p, m);
  if (!now || !m.came) return !!now;
  told.push(...now.lately.filter((t) => t.at >= life.now && !life.lately.includes(t)));
  let seenTo = false;
  for (let at = 0; at <= SOON; at += LOOK) {
    const came = m.came(now.pastimes[p]!.s, told);
    if (came?.does && !seenTo) {
      [now, seenTo] = [done(game, now, p, { does: came.does }) ?? now, true];
      continue;
    }
    if (came) return came.well;
    now = game.step(now, { do: 'pass', to: now.now + LOOK, here: true, at: p, still: 0 }, { call: () => {}, tale: (t, w) => told.push({ ...t, w }), stuck: () => {}, touched: () => {} });
  }
  return false;
}

interface Around {
  game: Game;
  session: Session;
  /** The pages that can be turned to, and the one that is shown. */
  open(): readonly string[];
  shown(): string;
  show(p: string): void;
  /** Does this, one after the other. Whatever is being said gives way to what comes of it. */
  deeds(p: string, all: Meeting['does']['deeds']): void;
  /** Whether something can stand on the page now, and puts it there until it has been read, as something about that place. The line leads somewhere. */
  may(): boolean;
  stand(text: string, p: string, ask?: () => void): void;
  edit(id: number): void;
  lead(p: string, want: string): void;
}

export class Met {
  readonly #to: Around;
  /** Lies over the foot of the page for as long as nobody has done anything. */
  readonly el = h('section', { class: 'met-first', role: 'group', 'aria-label': 'Somebody here', 'aria-live': 'polite', hidden: true });
  #m: { p: string; m: Meeting } | undefined;
  #began = -Infinity;
  /** When it was done, by the clock of the life and by that of the page, and what has been told since. */
  #did: { at: number; ms: number } | undefined;
  #told: Tale[] = [];
  /** What came of it, whose doing something else was, and what there is to want: each is said once. */
  #left = new Set<'then' | 'came' | 'whose' | 'want'>();
  #came = 0;
  /** Something has come between once, and has been put to them. */
  #between = false;
  #names = new Set<string>();

  constructor(to: Around) { this.#to = to; }

  /** Whether somebody stands there and waits for them. Time does as well. */
  get isUp(): boolean { return !this.el.hidden; }
  /** Whether there is something that they are still to hear on this page, and other large things wait for that. */
  get isBusy(): boolean { return this.isUp || this.#left.has('want'); }
  /** Whether whatever else calls for them is to be quieter still. */
  get isQuiet(): boolean { return this.isUp || (performance.now() - this.#began < QUIET && this.#began >= 0); }

  /** Whoever has just been given this life is met. */
  begins(): void {
    const { session, game } = this.#to;
    if (session.said[BROUGHT] !== 1 || session.away > 0) return this.#ends();
    const { life } = session;
    const it = best(game, life, this.#to.open());
    if (!it) return this.#ends();
    const { p, m } = (this.#m = it);
    this.#began = performance.now();
    for (const name of m.who) this.#names.add(name);
    this.#to.show(p);
    this.#asks(m.say, m.does.say, 'Look round first', () => this.#does());
  }
  /** They stand there until somebody has pressed something. */
  #asks(say: string, does: string, not: string, then: () => void): void {
    this.el.replaceChildren(h('p', {}, say), h('div', { class: 'row' }, h('button', { class: 'main', onclick: () => { this.el.hidden = true; then(); } }, does), h('button', { class: 'other', onclick: () => this.leaves() }, not)));
    this.el.hidden = false;
  }
  #ends(): void {
    if (BROUGHT in this.#to.session.said) this.#to.session.knows(BROUGHT);
  }
  #does(): void {
    const { p, m } = this.#m!;
    const { life } = this.#to.session;
    this.#ends();
    this.#did = { at: life.now, ms: performance.now() };
    this.#left = new Set(['then', 'came', 'whose', 'want']);
    this.#to.deeds(p, m.does.deeds);
  }
  /** They go their own way. What comes of what they have done they hear all the same, unless they have just let it be. */
  leaves(): void {
    if (this.isUp) this.#left.clear();
    this.el.hidden = true;
    this.#ends();
    for (const x of ['then', 'whose', 'want'] as const) this.#left.delete(x);
  }
  /** Something has been told: what says that it has come to something is said here, and the rest is given back. */
  hears(news: readonly Tale[]): readonly Tale[] {
    if (!this.#did || !this.#left.has('came') || news.length === 0) return news;
    this.#told.push(...news);
    const mine = this.#m!.m.came?.(this.#to.session.life.pastimes[this.#m!.p]?.s, this.#told)?.tale;
    return news.filter((t) => t !== mine);
  }

  /** Says the next thing, if there is one and nothing else is being said. */
  tells(): void {
    const { session, game, shown } = this.#to;
    if (!this.#did || this.#left.size === 0 || !this.#to.may()) return;
    const [{ life }, { p, m }, ms] = [session, this.#m!, performance.now()];
    if (this.#left.delete('then') && m.then) return this.#to.stand(m.then, p);
    // What nobody has heard of after so long nobody waits for any more.
    const came = this.#left.has('came') && (m.came ? m.came(life.pastimes[p]?.s, this.#told) ?? (ms - this.#did.ms > LATE && { well: false }) : { well: true });
    if (came && came.does && shown() === p && !this.#between) {
      this.#between = true;
      const { does, by = 0 } = came;
      const h = life.habits.find((x) => x.id === by);
      if (h) this.#left.delete('whose');
      return this.#asks(`${came.say}${h ? ` That was “${nameIn(game, life, h)}”. ${WHOSE}` : ''}`, does.say, 'Let it be', () => this.#to.deeds(p, does.deeds));
    }
    if (came) {
      this.#left.delete('came');
      this.#came = ms;
      const text = [came.tale && sayTale(came.tale, game.pastimes), came.say].filter(Boolean).join(' ');
      if (text) return this.#to.stand(text, p);
    }
    if (this.#left.has('whose') && ms - this.#did.ms > FIRST) {
      const it = this.#whose(ms - this.#did.ms > LONG);
      if (it) {
        this.#left.delete('whose');
        return this.#to.stand(it.text, p, () => this.#to.edit(it.id));
      }
    }
    if (this.#left.has('came') || (this.#left.has('whose') && ms - this.#came < LONG) || !this.#left.delete('want')) return;
    this.#left.clear();
    this.#began = -Infinity;
    const want = shown() === p && this.#want();
    if (!want) return;
    session.saying('ennui');
    this.#to.stand(want.text, p, () => this.#to.lead(want.p, want.key));
  }
  /** What a habit has just done here, and that it was somebody else's. */
  #whose(any: boolean): { id: number; text: string } | undefined {
    const { session: { life }, game, shown } = this.#to;
    const since = this.#did!.at;
    const mine = (id: number) => life.habits.find((x) => x.id === id && x.on);
    const last = life.hands.all.findLast((x) => x.by > 0 && x.p === shown() && x.at > since && mine(x.by));
    const h = last ? mine(last.by) : any ? life.habits.filter((x) => x.on && x.calls.some((c) => c.at > since && c.card === 0)).at(-1) : undefined;
    if (!h) return undefined;
    // Whom it was done to is said, by name, and where.
    const same = last ? life.hands.all.filter((x) => x.by === last.by && x.at === last.at) : [];
    const [who] = same.flatMap((x) => namesIn(x.say));
    const say = same.find((x) => /\bthem\b/.test(x.say))?.say;
    const did = who && say ? say.replace(/\bthem\b/, who) : undefined;
    if (who && did) this.#names.add(who);
    const more = life.habits.filter((x) => x.on).length - 1;
    const name = `“${nameIn(game, life, h)}”`;
    return { id: h.id, text: `${did ? `${name} ${did} just now` : `That was ${name} just now`}, and not you. ${WHOSE}${more > 0 ? ` There ${more === 1 ? 'is one more' : `are ${more} more`}, and the next can be yours.` : ''}` };
  }
  /** What there is to want, rather for somebody whom they have met by now. */
  #want(): { p: string; key: string; text: string } | undefined {
    const { session: { life }, open } = this.#to;
    // Of somebody whom they do not know yet it had better be said who that is.
    const rank = (say: string) => (namesIn(say).some((x) => this.#names.has(x)) ? 4 : namesIn(say).length > 0 ? 2 : 0) + Number(/, who /.test(say));
    const [it] = open().flatMap((p) => wantsOf(p, life.pastimes[p]!.s).all.flatMap((x) => (x.say ? [{ p, x, by: rank(x.say) }] : []))).sort((a, b) => b.by - a.by || Number(b.p === this.#m!.p) - Number(a.p === this.#m!.p) || a.x.n - b.x.n);
    if (!it) return undefined;
    const { p, x } = it;
    return { p, key: x.key, text: `And there is something to want: ${x.say}. It takes ${x.n} ennui${x.most && x.most > x.n ? ' or more' : ''}, and you have ${life.ennui}: that is how bored you are of doing by hand what you have done before, and all the money there is.` };
  }

  /** What the page is about, once, for whoever turns to it for the first time in a life that somebody else has begun. */
  about(p: string): string | undefined {
    const { said } = this.#to.session;
    if (!(BROUGHT in said) || !ABOUT[p] || said[`about ${p}`]) return undefined;
    this.#to.session.saying(`about ${p}`);
    return ABOUT[p];
  }
}
