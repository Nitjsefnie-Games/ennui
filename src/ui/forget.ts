import type { Game } from '../core/game.ts';
import { HEART, MIND, OWN } from '../core/habits.ts';
import { comesAgain, goesAlong, MEMORIES, placesIn } from '../core/lives.ts';
import { mix } from '../core/rand.ts';
import type { Habit, Keepsake, Life } from '../core/types.ts';
import { buttonsOf, ownOf } from '../twists/own.ts';
import { h } from './dom.ts';
import { byHeart, NUMBERS } from './ennui.ts';
import { CAT } from '../twists/cat.ts';
import { cards } from './habits.ts';
import type { Session } from './session.ts';
import { inFrames } from './frames.ts';
import { clashes, judgeOne, numberOf, sayFacts, sayNeither, sayUndone, settled, side, type Verdict } from './verdict.ts';
import { capital, cut, listed, sayNever, sayTime } from './words.ts';

const KINDS: readonly [string, readonly Keepsake['kind'][]][] = [
  ['Habits', ['habit']], ['People', ['person']], ['Words', ['word']], ['Rest', ['law', 'thing']],
];
const ABOUT: Record<string, string> = {
  '': 'All that you have chosen so far.',
  Habits: 'There from the first moment, and takes no room.',
  People: 'They turn up again, with everything they know.',
  Words: 'Known from the start, and takes no room on a card.',
  Rest: 'What you keep of this will be so again.',
};
/** Letters that take more than a line or two on a phone. */
const LONG = 60;
/** How many of those left behind say something. */
const PARTINGS = 5;

const same = (a: Keepsake, b: Keepsake) => a.kind === b.kind && a.p === b.p && a.key === b.key;

/** What nights are with a habit and without it, for whoever may take it along: the same number and the same facts as in the list, and nothing of what is to be done about it. */
export function sayKept(game: Game, life: Life, x: Habit, v: Verdict): string {
  if (side(game, v) === 0 && !v.purpose?.differs) return sayUndone(game, life, x.id, v) || sayNeither(game, life, x, v);
  return `${numberOf(game, v)} ${sayFacts(game, life, x, v)}`.trim();
}

/** The end of a life: everything there is to keep, how much of it has been chosen, and what the rest has to say. */
export function choosing(game: Game, session: Session, end: (keep: Keepsake[]) => void, close: () => void): HTMLElement {
  let { life } = session;
  const all = game.keepable(life);
  const along = goesAlong(life, game.pastimes);
  const chosen: Keepsake[] = [];
  const box = h('div', { class: 'forget' });
  const list = h('div', { class: 'keepsakes' });
  /** How many there is room for, and what has been chosen. It leads to that. */
  const places = h('button', { class: 'chosen-ones', onclick: () => look('') });
  const go = h('button', { onclick: () => leave() });
  const status = h('p', { class: 'note', role: 'status' });
  const kinds = KINDS.map(([name, of]) => ({ name, all: all.filter((k) => of.includes(k.kind)) })).filter((k) => k.all.length > 0);
  let kind = kinds[0]?.name;
  const tiles = new Map<Keepsake, HTMLElement>();

  const called = (k: Keepsake) => (k.kind === 'word' ? `“${k.say}”` : k.say);
  const toggle = (k: Keepsake) => {
    const at = chosen.findIndex((x) => same(x, k));
    if (at >= 0) chosen.splice(at, 1);
    else if (chosen.length < placesIn(life)) chosen.push(k);
    else {
      status.textContent = `You can keep ${NUMBERS[placesIn(life)]!}. Let go of one first.`;
      return;
    }
    mark();
  };

  function mark() {
    for (const [k, el] of tiles) {
      const on = chosen.some((x) => same(x, k));
      el.classList.toggle('kept', on);
      const button = el.querySelector<HTMLElement>('.keep')!;
      button.setAttribute('aria-pressed', String(on));
      button.textContent = on ? 'Kept' : 'Keep it';
    }
    const most = NUMBERS[placesIn(life)]!;
    const text = h('span', {});
    places.replaceChildren(h('span', { class: 'goes', 'aria-hidden': 'true' }, ...Array.from({ length: placesIn(life) }, (_, i) => h('i', { class: i < chosen.length && 'done' }))), text);
    places.disabled = chosen.length === 0;
    const say = chosen.length === 0 ? `Nothing yet, of ${most} things. All else goes.` : `${capital(NUMBERS[chosen.length]!)} of ${most}: ${listed(chosen.map(called))}`;
    places.setAttribute('aria-label', say);
    text.textContent = cut(say, (some) => { text.textContent = some; return text.scrollHeight <= text.clientHeight + 1; });
    const those = (all: readonly { name: string }[]) => listed(all.map((p) => `to the ${p.name}`));
    const { sure, others, room } = comesAgain([...game.pastimes.values()].filter((p) => p.no > 0), life, chosen, along);
    status.textContent = [
      sure.length > 0 && `So you will come ${those(sure)} again${others.length > 0 ? `, and ${room ? 'perhaps' : 'not'} ${those(others)}` : ''}.`,
      chosen.length > MEMORIES && 'More than usual will not be as it was.',
    ].filter(Boolean).join(' ');
    go.classList.toggle('main', chosen.length > 0);
    go.textContent = chosen.length === 0 ? 'Keep nothing' : chosen.length === 1 ? 'Keep only this' : `Keep these ${NUMBERS[chosen.length]!}`;
  }

  function tile(k: Keepsake): HTMLElement {
    const keep = h('button', { class: 'keep', 'aria-label': `Keep ${k.say}`, onclick: () => toggle(k) });
    const habit = k.kind === 'habit' ? life.habits.find((x) => String(x.id) === k.key) : undefined;
    const el = h('article', { class: 'keepsake', 'data-key': `${k.kind}:${k.p}:${k.key}` },
      h('div', { class: 'headline' }, h('b', {}, called(k)), keep),
      // What it did is one line, or nobody would see more than one of them at a time.
      habit && h('details', {}, h('summary', {}, h('b', { class: 'worth-number' }), h('span', { class: 'note' }, habit.done === 0 ? `It ${sayNever(habit)}.` : `It has done this ${habit.done} ${habit.done === 1 ? 'time' : 'times'}, in ${sayTime(life.now - habit.made)}.${habit.nature ? ' You had stopped noticing.' : ''}`)),
        cards(game, life, habit), h('div', { class: 'without' })),
      // Of somebody who knows a great deal the beginning will do, for whoever is still looking around.
      k.more && (k.more.length > LONG ? h('details', {}, h('summary', {}, h('span', { class: 'note begun' }, k.more))) : h('p', { class: 'note' }, k.more)));
    tiles.set(k, el);
    return el;
  }

  /** What most nights are for each, as far as that is known. */
  const known = new Map<string, string>();
  /** Shows that, once it is on the page. */
  function tell(id: string) {
    const el = [...tiles].find(([k]) => k.kind === 'habit' && k.key === id)?.[1];
    const say = known.get(id);
    if (!el || say === undefined) return;
    el.querySelector('.without')!.textContent = say;
    el.querySelector('.worth-number')!.textContent = /^[+−]\d+/.exec(say)?.[0] ?? '';
  }

  /** To one of the tabs, or with '' to what has been chosen, which stays there while somebody lets go of it. */
  function look(name: string) {
    kind = name;
    show();
    box.closest('dialog')?.scrollTo(0, 0);
  }
  function show() {
    tiles.clear();
    const mine = kind === '' ? { all: [...chosen] } : kinds.find((x) => x.name === kind);
    const of = new Map<string, Keepsake[]>();
    for (const k of mine?.all ?? []) of.set(k.p, [...(of.get(k.p) ?? []), k]);
    const done = (k: Keepsake) => life.habits.find((x) => String(x.id) === k.key)?.done ?? 0;
    const order = [...life.deal, ...life.twists, MIND, OWN, HEART, CAT].filter((p) => of.has(p));
    list.replaceChildren(
      h('div', { class: 'row kinds', role: 'group', 'aria-label': 'What to look through' }, ...kinds.map((x) => h('button', {
        'aria-pressed': String(x.name === kind),
        'data-kind': x.name,
        onclick: () => { look(x.name); list.querySelector<HTMLElement>(`[data-kind="${x.name}"]`)?.focus({ preventScroll: true }); },
      }, x.name, ' ', h('small', {}, String(x.all.length))))),
      h('p', { class: 'note' }, ABOUT[kind ?? '']!),
      beside,
      ...order.flatMap((p) => [
        h('h3', {}, game.pastimes.get(p)!.name),
        ...(kind === 'Habits' ? of.get(p)!.toSorted((a, b) => done(b) - done(a)) : of.get(p)!).map(tile)]));
    mark();
    for (const id of known.keys()) tell(id);
  }

  /** There can be room for more, for whoever has learnt this life by heart, and some things go along without having been chosen. What has been chosen stays chosen. */
  const beside = h('details', { class: 'more-room' });
  const heart = byHeart(game, session, () => {
    life = session.life;
    room();
    show();
  });
  const summary = h('span', {});
  const alone = [...(buttonsOf(ownOf(life)).length > 0 ? ['The buttons that are your own stay yours, with what is written on them.'] : []), ...along.map((k) => k.more ?? `${k.say} goes along by itself.`)];
  beside.append(h('summary', {}, summary), ...alone.map((x) => h('p', {}, x)), heart.el);
  function room() {
    const more = heart.draw();
    heart.el.hidden = !more;
    beside.hidden = !more && alone.length === 0;
    summary.textContent = capital([more && (placesIn(life) < NUMBERS.length - 1 ? `keep more than ${NUMBERS[placesIn(life)]!}` : 'what you know by heart'), alone.length > 0 && 'what goes along'].filter(Boolean).join(', and '));
  }

  /** What is not kept goes, and some of it says something. */
  function leave() {
    const gone = all.filter((k) => k.parting && !chosen.some((x) => same(x, k)));
    // The loudest of them, and then whoever the moment picks, so that no two ends are told alike.
    const most = gone.toSorted((a, b) => (life.habits.find((x) => a.kind === 'habit' && String(x.id) === a.key)?.done ?? 0) < (life.habits.find((x) => b.kind === 'habit' && String(x.id) === b.key)?.done ?? 0) ? 1 : -1);
    const others = most.slice(1).map((k, i) => ({ k, by: mix(life.seed, life.now, i) })).sort((a, b) => a.by - b.by).map((x) => x.k);
    const said = [...most.slice(0, 1), ...others.filter((k, i) => others.findIndex((x) => x.parting === k.parting) === i && k.parting !== most[0]?.parting)].slice(0, PARTINGS);
    const rest = gone.length - said.length;
    box.replaceChildren(
      h('div', { class: 'partings' },
        ...said.map((k, i) => h('p', { style: `--late:${i * 1.6}s` }, h('b', {}, k.kind === 'habit' ? `“${called(k)}”. ` : `${k.say}. `), k.parting)),
        rest > 0 && h('p', { class: 'note', style: `--late:${said.length * 1.6}s` }, `${rest} more ${rest === 1 ? 'goes' : 'go'} without a word.`)),
      h('div', { class: 'row foot' },
        h('p', { class: 'note' }, 'In the next life some things will not be as they were. Nobody is going to say which. Until you have done something there you can take all of this back.'),
        h('button', { class: 'main', onclick: () => end(chosen) }, 'Blow out the candle'),
        h('button', { onclick: () => { box.replaceChildren(list, foot); show(); } }, 'Not yet')));
    box.closest('dialog')?.scrollTo(0, 0);
    box.querySelector<HTMLElement>('.main')?.focus();
  }

  const foot = h('div', { class: 'foot' }, places, status, h('div', { class: 'row' }, go, h('button', { onclick: close }, 'Go on living')));
  box.append(list, foot);
  inFrames((function* (): Generator<void, void> {
    const clash = yield* clashes(game, session, life.habits);
    for (const x of life.habits) if (x.on) {
      known.set(String(x.id), sayKept(game, life, x, settled({ ...(yield* judgeOne(game, session, life.habits, x)), ...clash.get(x.id), word: 'leave' })));
      tell(String(x.id));
    }
  })(), () => box.isConnected);
  room();
  show();
  return box;
}
