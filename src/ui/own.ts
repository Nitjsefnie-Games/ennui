import type { Game } from '../core/game.ts';
import { HEART, OWN, placeOf, UNNAMED, usual } from '../core/habits.ts';
import type { DoCard, Habit, HabitDraft, Life } from '../core/types.ts';
import { heartOf, laughing, wordsOf, type Slot } from '../twists/heart.ts';
import { buttonsOf, FAST, GATHERED, isDown, isGone, isMeant, LONGEST_NAME, ownOf, sayButton, sayWas, STAYS, users, type Button, type Which } from '../twists/own.ts';
import { h, reduced } from './dom.ts';
import { isDear, sayLeft } from './ennui.ts';
import { blank } from './habits.ts';
import type { Offer } from './offers.ts';
import type { Session } from './session.ts';
import { whole } from './whole.ts';
import { begun, capital, nameIn, sayDo } from './words.ts';

/** Seconds for which nobody has touched the page before anything on it moves by itself. */
const UNTOUCHED = 5;
const SAY: Record<string, string> = {
  0: 'comes up at once', 60: 'stays down for a minute', 600: 'stays down for ten minutes', 3600: 'stays down for an hour', 28800: 'stays down for eight hours',
  [FAST]: 'stays down until it is pressed again',
};

export interface Around {
  game: Game;
  session: Session;
  shown(): string;
  /** Of the player's own buttons, unless it says whose. */
  deed(key: string, args?: Record<string, string>, p?: string): void;
  open(title: string, body: HTMLElement): void;
  close(): void;
  /** Opens the editor, and what the player came from after that. */
  edit(draft: HabitDraft, back: () => void): void;
  /** Says something on the page. */
  say(text: string): void;
}

/**
 * How far what is bored has gone on the page, as `what mood`, when it has gone as far as `now` by the rules. Whatever moves by itself waits
 * until nobody has touched the page for a while. What has been answered goes at once.
 */
export const follow = (shown: string, now: string, untouched: number): string => (now === '' || untouched >= UNTOUCHED ? now : shown);

/** What a habit does on this page. A word that is known by heart is said in the place that it is from. */
const doesOn = ({ dos }: Pick<Habit, 'dos'>, life: Life, p: string): DoCard[] => dos.filter((d) => (d.p === HEART ? heartOf(life)?.lines[d.args.which as Slot]?.p : d.p) === p);
/** What habits that are awake do on this page when a button is pressed. */
const doneBy = (life: Life, which: Which, p: string): DoCard[] => life.habits.filter((x) => x.on && x.when.p === OWN && x.when.key === which).flatMap((x) => doesOn(x, life, p));
/** Whether a button lies on this page: one with a name where the player has put it, and one without only where something comes of it, be it that a habit there looks whether it is down, or waits for it to come up. */
export const liesOn = (life: Life, which: Which, b: Pick<Button, 'name' | 'on'>, p: string): boolean =>
  (b.on === '' ? life.deal.includes(p) : b.on === p) && isMeant(life, which, b) && (b.name !== '' || users(life, which).some((x) => x.on && doesOn(x, life, p).length > 0));
/** So many words of what it does are read on one without a name. */
const FEW = 4;
/** What can be read on a button: where the player has written nothing on it, what it does on this page. */
export function sayKey(game: Pick<Game, 'pastimes'>, life: Life, which: Which, { name }: Pick<Button, 'name'>, p: string): string {
  const [first] = doneBy(life, which, p);
  if (name || !first) return name || sayButton(which);
  const say = capital(sayDo(game, first, life.pastimes[p]?.s));
  return say.split(' ').length > FEW ? begun(say.split(' '), FEW) : say;
}

/** So many of the things that were done are named, and the rest counted. */
const NAMED = 4;
/** What came of a press: what habits did, those included that they called by pressing in turn. */
export function sayPress(game: Pick<Game, 'pastimes'>, life: Life, name: string, called: Session['called']): string {
  if (called.length === 0) return '';
  const deeds = (all: readonly DoCard[]) => all.filter((d) => d.p !== OWN);
  const did = called.flatMap((c) => deeds(c.did));
  const all = called.reduce((n, c) => n + deeds(c.h.dos).length, 0);
  if (did.length === 0) return `${name} was pressed, and just now there was nothing in it to do.`;
  const said = did.slice(0, NAMED).map((d) => sayDo(game, d, life.pastimes[d.p]?.s));
  return `${name}: ${said.join(', ')}${did.length > NAMED ? `, and ${did.length - NAMED} more` : ''}.${did.length < all ? ' There was nothing in the rest of it just now.' : ''}`;
}

/** Seconds between two things that a hand does in a row, at most, and since the last of them. */
const ROW = 20;
/** So often it has to have done the same before. */
const BEFORE = 2;
/** Two things that a hand has just done one after the other on this page, as it has several times before. As a habit would do them, and only where habits can. */
export function inARow(game: Pick<Game, 'pastimes'>, life: Life, p: string): DoCard[] | undefined {
  const spec = game.pastimes.get(p)!;
  const all = Object.entries(life.watched).filter(([id]) => id.startsWith(`${p}.`)).flatMap(([id, some]) => some.map(({ at }) => ({ at, key: id.slice(p.length + 1) }))).sort((a, b) => a.at - b.at);
  const [a, b] = [all.at(-2), all.at(-1)];
  if (!a || !b || a.key === b.key || life.now - b.at > ROW || spec.deeds[a.key]?.handOnly || spec.deeds[b.key]?.handOnly) return undefined;
  const pairs = all.filter((x, i) => { const next = all[i + 1]; return x.key === a.key && next?.key === b.key && next.at - x.at <= ROW; });
  return pairs.length > BEFORE ? [a, b].reduce<DoCard[] | undefined>((dos, { key }) => { const card = dos && uncalled(game, life, p, key); return card && [...dos, card]; }, []) : undefined;
}
/** What a hand does, as a habit would do it that nothing has called about anybody: whoever “it is about” is nobody then. */
function uncalled(game: Pick<Game, 'pastimes'>, life: Life, p: string, key: string): DoCard | undefined {
  const { card, fits } = usual(life, p, key);
  const args: Record<string, string> = {};
  for (const { name, options } of game.pastimes.get(p)!.deeds[key]!.slots ?? []) {
    const known = options(life.pastimes[p]!.s, true).filter((o) => !o.say.includes('it is about'));
    const value = [...fits.filter((f) => f.startsWith(`${name}=`)).map((f) => f.slice(name.length + 1)), card.args[name]].find((v) => known.some((o) => o.value === v));
    if (value === undefined) return undefined;
    args[name] = value;
  }
  return { p, key, args };
}
/** Whether a habit has just done something here, where a hand was at work as well. */
function crosses(life: Life, p: string): boolean {
  const hand = Math.max(-Infinity, ...Object.entries(life.watched).filter(([id]) => id.startsWith(`${p}.`)).map(([, some]) => some.at(-1)?.at ?? -Infinity));
  return life.now - hand <= AT_WORK && life.hands.all.some((x) => x.p === p && x.at >= hand && life.now - x.at <= ROW);
}
const AT_WORK = 60;
/** Seconds for which they laugh at the most. */
const LONGEST = 60;
const LONG: Readonly<Record<number, string>> = { 60: 'for a minute', 30: 'for half a minute' };

/** The buttons that are the player's own, and what becomes of the others on the way there. */
export class Mine {
  readonly #to: Around;
  /** Those that lie on this page. They have their place in the row of what is on offer, which is there anyway. */
  readonly el = h('div', { class: 'mine', role: 'group', 'aria-label': 'Your own buttons', hidden: true });
  /** Seen where the newest offer is, for as long as they laugh on this page and no habit does anything. */
  readonly laughs = h('p', { class: 'laughs', hidden: true }, 'They are laughing', h('small', {}), h('i', { 'aria-hidden': 'true' }));
  readonly #keys = new Map<Which, { el: HTMLButtonElement; left: HTMLElement }>();
  /** How far what is bored has gone, as far as the page shows it: it only moves while nobody touches anything. */
  #mood = '';

  constructor(to: Around) {
    this.#to = to;
  }

  get #life(): Life { return this.#to.session.life; }

  /** Whether a page can still be opened by hand. */
  isOpen(p: string): boolean {
    return !isGone(ownOf(this.#life), p);
  }

  /** Whether this deed, or this page, is the one that has nothing to do. */
  leans(what: string): boolean {
    return this.#mood !== '' && ownOf(this.#life)?.bored?.what === what;
  }

  /** What is out of its place, or has something to ask, lies where things are offered. Nothing that is there already is moved for it. */
  offer(): Offer[] {
    return [...this.#words(), ...this.#blank(), ...this.#stray()];
  }

  /** One that is for nothing yet is offered where a hand has just done several things in a row, as it does again and again: it could do all of that at one press. */
  #blank(): Offer[] {
    const { game } = this.#to;
    const life = this.#life;
    const blankOne = buttonsOf(ownOf(life)).find(([w, b]) => !isMeant(life, w, b));
    const row = blankOne && inARow(game, life, this.#to.shown());
    if (!row) return [];
    const say = row.map((d) => `“${sayDo(game, d, life.pastimes[d.p]?.s)}”`).join(' and ');
    return [{ key: ' blank', p: this.#to.shown(), say: 'One button for all of that', note: `${say}, as you have just done once more`,
      go: () => this.#to.edit({ name: UNNAMED, when: { p: OWN, key: blankOne[0] }, ifs: [], dos: row }, () => this.#to.close()) }];
  }

  /** What is enough to have them laugh here. It is the first thing on offer where habits have just been at something that a hand had been at. */
  #words(): Offer[] {
    const [life, p] = [this.#life, this.#to.shown()];
    if (laughing(life, p) > 0) return [];
    const idle = !life.habits.some((x) => x.on && placeOf(x) === p);
    const now = crosses(life, p);
    return wordsOf(life, p).filter((x) => x.news || !idle).map(({ word, long, news, card }) => ({ key: ` word ${card.args.which}`, p, say: `Say “${word}”`, note: long === 0 ? 'they have heard it too often just now' : `they laugh, and ${LONG[long] ?? 'for a moment'} no habit does anything here`, ...(news ? { first: true as const } : (!now || long === 0) && { later: true as const }),
      go: () => this.#to.deed(card.key, { ...card.args }, card.p) }));
  }

  #stray(): Offer[] {
    const { bored } = ownOf(this.#life) ?? {};
    this.#mood = follow(this.#mood, bored ? `${bored.what} ${bored.mood}` : '', this.#to.session.still);
    if (!bored || this.#mood === '') return [];
    const seen = Number(this.#mood.split(' ')[1]);
    if (seen === 1) return [];
    const what = sayWas(this.#to.game.pastimes, bored.what);
    if (seen === 4) return [{ key: ' asks', p: '', say: `${what} would like a word`, note: 'it has something to ask', go: () => this.#ask() }];
    return [{
      key: ' stray', p: '', say: what.slice(1, -1), note: seen === 2 ? 'it has no business here' : 'it was only trying to help', odd: seen === 2 ? 'stray' : 'stray itself',
      // It may have gone further than the page has been able to show.
      go: () => (ownOf(this.#life)?.bored?.mood === 4 ? this.#ask() : this.#to.deed('pat')),
    }];
  }

  #ask(): void {
    const { pastimes } = this.#to.game;
    const { what } = ownOf(this.#life)!.bored!;
    const [p, key] = what.split('.') as [string, string?];
    const page = pastimes.get(p)!.name;
    const answer = (deed: string, then: () => void) => () => { this.#to.deed(deed); then(); };
    this.#to.open(sayWas(pastimes, what), h('div', { class: 'asks' },
      h('p', {}, key === undefined
        ? '“You never look in any more. That is all right. Your habits see to everything, and I hang up there with my name on. I should like to be something else, if it is the same to you.”'
        : '“You used to press me. I know that it was only for the one thing. Your habit does it now, and does it well, and I stand there. I should like to be something else, if it is the same to you.”'),
      h('p', { class: 'note' }, key === undefined
        ? `Let it go, and there is no page “${page}” any more to look at or to do anything on. All that goes on there goes on, and your habits still do whatever they do there.`
        : `Let it go, and no hand of yours does this any more: only habits do. What it leaves behind on the page “${page}” is a gap.`),
      h('p', { class: 'note' }, `It leaves you the ${GATHERED} ennui that it has gathered. It can be had back for as long as you have not given it anything else to do, and then it takes them along.`),
      h('div', { class: 'row' },
        h('button', { class: 'main', onclick: answer('release', () => this.write()) }, 'Let it go'),
        h('button', { onclick: answer('keep', () => this.#to.close()) }, 'It stays where it is'))));
  }

  /** The way back to what is written on them, for the top of the page of habits. */
  entry(): HTMLElement | false {
    const all = buttonsOf(ownOf(this.#life));
    return all.length > 0 && h('div', { class: 'row' }, h('button', { onclick: () => this.write() }, all.length > 1 ? 'Your own buttons' : 'Your own button'),
      h('span', { class: 'note' }, all.map(([w, b]) => sayButton(w, b)).join(', ')));
  }

  /** The sheet on which a button gets what is written on it, its place, and its habits. */
  write(): void {
    const { game, session } = this.#to;
    const life = this.#life;
    const s = ownOf(life)!;
    const pages = life.deal.filter((id) => life.pastimes[id] && !isGone(s, id));
    const again = () => this.write();
    /** Draws the sheet anew where it is, with the focus where it was. */
    const redraw = () => {
      const [at, top] = [(document.activeElement as HTMLElement | null)?.dataset.at, document.querySelector('dialog')!.scrollTop];
      this.write();
      document.querySelector('dialog')!.scrollTop = top;
      if (at) document.querySelector<HTMLElement>(`.owned [data-at="${at}"]`)?.focus();
    };
    const one = ([which, b]: [Which, Button]) => {
      const set = (more: Partial<Record<'name' | 'on' | 'stays', string>>) => {
        const is = ownOf(this.#life)!.buttons[which]!;
        this.#to.deed('set', { which, name: is.name, on: is.on, stays: String(is.stays), ...more });
      };
      const name = h('input', { value: b.name, maxlength: LONGEST_NAME, placeholder: 'nothing yet', onchange: () => {
        // Nothing else on the sheet goes by it, and whatever is pressed next has to stay under the finger.
        set({ name: name.value.replace(/[“”]/g, '').trim() });
      } });
      const pick = (label: string, value: string, all: [string, string][], change: (v: string) => void) => {
        const el = h('select', { 'data-at': `${which} ${label}`, onchange: () => { change(el.value); redraw(); } }, ...all.map(([v, say]) => h('option', { value: v, selected: v === value }, say)));
        return h('label', {}, h('span', {}, label), whole(el));
      };
      const all = users(life, which);
      const waits = all.filter((x) => x.when.p === 'own' && x.when.key === which);
      return h('article', {},
        h('label', {}, h('span', {}, 'What is written on it'), name),
        pick('Where it lies', b.on, [['', 'on every page'], ...pages.map((id): [string, string] => [id, game.pastimes.get(id)!.name])], (on) => set({ on })),
        s.stay && pick('What it does when it is pressed', String(b.stays), STAYS.map((x) => [String(x), SAY[x]!]), (stays) => set({ stays })),
        h('p', { class: 'note' }, all.length === 0 ? 'When it is pressed, nothing happens yet.' : `It is on the cards of ${all.map((x) => `“${nameIn(game, life, x)}”`).join(', ')}.`),
        h('div', { class: 'row' },
          h('button', { class: waits.length === 0 ? 'main' : undefined, onclick: () => this.#to.edit(blank(game, session.life, this.#to.shown(), { p: 'own', key: which }), again) }, waits.length === 0 ? 'Say what happens when it is pressed' : 'Say what else happens'),
          waits.length > 0 && h('button', { onclick: () => this.#to.edit({ ...blank(game, session.life, this.#to.shown()), dos: [{ p: OWN, key: 'press', args: { which } }] }, again) }, 'Have a habit press it'),
          all.length === 0 && b.was !== '' && life.ennui < GATHERED ? h('span', { class: 'note' }, `${sayWas(game.pastimes, b.was)} would come back for the ${GATHERED} ennui that it left you, and you have ${life.ennui}.`) : all.length === 0 && b.was !== '' && isDear(GATHERED, life.ennui) && h('span', { class: 'note' }, sayLeft(GATHERED, life.ennui)),
          all.length === 0 && (b.was === '' || life.ennui >= GATHERED) && h('button', { onclick: () => { this.#to.deed('back', { which }); if (buttonsOf(ownOf(this.#life)).length > 0) again(); else this.#to.close(); } }, b.was === '' ? 'Throw it away' : `Have ${sayWas(game.pastimes, b.was)} back (${GATHERED} ennui)`)));
    };
    this.#to.open('Your own', h('div', { class: 'owned' },
      h('p', { class: 'note' }, `What a button does is whatever your habits do when it is pressed, by you or by another habit.${s.stay ? ' One that stays down is something they can remember by: one habit presses it, and others look whether it is down, or wait for it to come up.' : ''} A habit that presses hands on whoever it was called about.`),
      ...buttonsOf(s).map(one), h('p', { class: 'note' }, 'All this can be found again at the top of your habits.')));
    // It is the first thing anybody would like to do with it.
    [...document.querySelectorAll<HTMLInputElement>('.owned input')].find((x) => x.value === '')?.focus();
  }

  /** Says that they laugh on this page, and for how long yet. */
  #drawLaughs(): boolean {
    const left = laughing(this.#life, this.#to.shown());
    if (this.laughs.hidden !== (left === 0)) this.laughs.hidden = left === 0;
    if (left === 0) return false;
    const [note, bar] = [this.laughs.querySelector('small')!, this.laughs.querySelector('i')!];
    const say = `no habit stirs for ${left} ${left === 1 ? 'second' : 'seconds'} yet`;
    if (note.textContent !== say) note.textContent = say;
    bar.style.width = `${Math.min(100, (100 * left) / LONGEST)}%`;
    return true;
  }

  /** Draws those that lie on the page, and gives back whether they laugh there. */
  draw(): boolean {
    const life = this.#life;
    // A page that is no pastime's is left as it is.
    const here = buttonsOf(ownOf(life)).filter(([which, b]) => liesOn(life, which, b, this.#to.shown()));
    if (this.el.hidden !== (here.length === 0)) this.el.hidden = here.length === 0;
    for (const [which, { el }] of this.#keys) if (!here.some(([w]) => w === which)) { el.remove(); this.#keys.delete(which); }
    for (const [i, [which, b]] of here.entries()) {
      let key = this.#keys.get(which);
      if (!key) {
        const [name, left] = [h('span', {}), h('i', { 'aria-hidden': 'true' })];
        const el = h('button', { class: 'own', onclick: () => this.#press(which) }, name, left);
        this.#keys.set(which, (key = { el, left }));
      }
      const { el, left } = key;
      const say = sayKey(this.#to.game, life, which, b, this.#to.shown());
      if (el.firstChild!.textContent !== say) el.firstChild!.textContent = say;
      el.classList.toggle('bare', b.name === '');
      if (b.name === '') el.setAttribute('aria-label', `${say}, a button of your own`);
      else el.removeAttribute('aria-label');
      if (b.stays === 0) el.removeAttribute('aria-pressed');
      else el.setAttribute('aria-pressed', String(isDown(b)));
      left.style.width = b.down > 0 ? `${Math.min(100, (100 * (b.down - life.now)) / b.stays)}%` : '0';
      if (this.el.children[i] !== el) this.el.insertBefore(el, this.el.children[i] ?? null);
    }
    return this.#drawLaughs();
  }

  #press(which: Which): void {
    const b = ownOf(this.#life)!.buttons[which]!;
    const { el } = this.#keys.get(which)!;
    // A hand takes back what it has pressed.
    this.#to.deed(isDown(b) ? 'up' : 'press', { which });
    const { called } = this.#to.session;
    if (!reduced()) el.animate([{ translate: '0 3px' }, {}], 180);
    const said = sayPress(this.#to.game, this.#life, sayButton(which, b), called);
    if (said) this.#to.say(said);
    // Where nothing comes of it, and nothing is written on it either, somebody is looking for the place to do that.
    if (users(this.#life, which).length === 0 || (b.name === '' && !isDown(b) && called.every(({ did }) => did.length === 0))) this.write();
  }
}
