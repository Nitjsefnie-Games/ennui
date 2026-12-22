import { again, judge, type Night } from '../core/again.ts';
import type { Game } from '../core/game.ts';
import { MEMORIES } from '../core/lives.ts';
import { mix } from '../core/rand.ts';
import type { Habit, Keepsake } from '../core/types.ts';
import { BUDGET, draw } from './again.ts';
import { h } from './dom.ts';
import { cards } from './habits.ts';
import type { Session } from './session.ts';
import { sayTime } from './words.ts';

const KINDS: readonly [string, readonly Keepsake['kind'][]][] = [
  ['Habits', ['habit']], ['People', ['person']], ['Words', ['word']], ['Rest', ['law', 'thing']],
];
const ABOUT: Record<string, string> = {
  Habits: 'A habit you keep is there from the first moment, and takes no room in your mind. The hand remembers it.',
  People: 'Somebody you keep turns up again, with everything they know.',
  Words: 'A word you keep is known from the start, and takes no room on any card.',
  Rest: 'What you keep of this will be so again.',
};
/** How many of those left behind say something. */
const PARTINGS = 5;

const same = (a: Keepsake, b: Keepsake) => a.kind === b.kind && a.p === b.p && a.key === b.key;

/** How the last absence would have gone without each habit, one after the other. `then` hears of each. */
function without(game: Game, session: Session, all: readonly Habit[], alive: () => boolean, then: (h: Habit, was: Night, night: Night) => void) {
  const [left, night] = [session.left, session.night()];
  if (!left || !night) return;
  const todo = all.filter((x) => left.habits.some((y) => y.id === x.id && y.on));
  let was: Night | undefined;
  let at = -1;
  let going = again(game, left, left.habits, night.to);
  const frame = () => {
    if (!alive()) return;
    const until = performance.now() + BUDGET;
    do {
      const next = going.next();
      if (!next.done) continue;
      if (at < 0) was = next.value;
      else then(todo[at]!, was!, next.value);
      const following = todo[++at];
      if (!following) return;
      going = again(game, left, left.habits.filter((x) => x.id !== following.id), night.to);
    } while (performance.now() < until);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

function verdict(game: Game, was: Night, night: Night): string {
  const { better, p } = judge(was, night);
  const more = night.wrongs.length - was.wrongs.length;
  if (better === 0) return 'Your last absence would have gone the same without it.';
  const by = p && game.pastimes.get(p)?.fares?.by;
  if (better < 0) return `Without it, your last absence goes worse${by ? `, going by ${by}` : ''}.${more > 0 ? ` ${more} more ${more === 1 ? 'thing goes' : 'things go'} wrong.` : ''}`;
  return `Without it, your last absence goes better${by ? `, going by ${by}` : ''}. It would rather you had not looked.`;
}

/** The end of a life: everything there is to keep, three places to put it, and what the rest has to say. */
export function choosing(game: Game, session: Session, end: (keep: Keepsake[]) => void, close: () => void): HTMLElement {
  const { life } = session;
  const all = game.keepable(life);
  const chosen: Keepsake[] = [];
  const box = h('div', { class: 'forget' });
  const list = h('div', { class: 'keepsakes' });
  const places = h('div', { class: 'places3', role: 'group', 'aria-label': 'What you keep' });
  const go = h('button', { onclick: () => leave() });
  const status = h('p', { class: 'note', role: 'status' });
  const kinds = KINDS.map(([name, of]) => ({ name, all: all.filter((k) => of.includes(k.kind)) })).filter((k) => k.all.length > 0);
  let kind = kinds[0]?.name;
  const tiles = new Map<Keepsake, HTMLElement>();
  /** What is known by now of how it would have gone without each habit. */
  const nights = new Map<string, { was: Night; night: Night }>();

  const called = (k: Keepsake) => (k.kind === 'word' ? `“${k.say}”` : k.say);
  const toggle = (k: Keepsake) => {
    const at = chosen.findIndex((x) => same(x, k));
    if (at >= 0) chosen.splice(at, 1);
    else if (chosen.length < MEMORIES) chosen.push(k);
    else {
      status.textContent = 'You can keep three. Let go of one first.';
      return;
    }
    mark();
  };

  function mark() {
    const at = [...places.children].indexOf(document.activeElement!);
    for (const [k, el] of tiles) {
      const on = chosen.some((x) => same(x, k));
      el.classList.toggle('kept', on);
      const button = el.querySelector<HTMLElement>('.keep')!;
      button.setAttribute('aria-pressed', String(on));
      button.textContent = on ? 'Kept' : 'Keep it';
    }
    places.replaceChildren(...Array.from({ length: MEMORIES }, (_, i) => {
      const k = chosen[i];
      return k ? h('button', { class: 'holder taken-up', 'aria-label': `Let go of ${called(k)}`, onclick: () => toggle(k) }, called(k)) : h('span', { class: 'holder' }, 'nothing yet');
    }));
    // Whoever has just let go of one stays where they were.
    if (at >= 0) (places.children[at] as HTMLElement).matches('button') ? (places.children[at] as HTMLElement).focus() : go.focus();
    const from = [...new Set(chosen.map((k) => k.p))].filter((p) => life.deal.indexOf(p) > 1).slice(0, 2).map((p) => game.pastimes.get(p)!.name);
    status.textContent = from.length > 0 ? `So you will come to the ${from.join(' and the ')} again.` : '';
    go.classList.toggle('main', chosen.length > 0);
    go.textContent = chosen.length === 0 ? 'Keep nothing' : chosen.length === 1 ? 'Keep only this' : `Keep these ${chosen.length === 2 ? 'two' : 'three'}`;
  }

  function tile(k: Keepsake): HTMLElement {
    const keep = h('button', { class: 'keep', 'aria-label': `Keep ${k.say}`, onclick: () => toggle(k) });
    const habit = k.kind === 'habit' ? life.habits.find((x) => String(x.id) === k.key) : undefined;
    const el = h('article', { class: 'keepsake', 'data-key': `${k.kind}:${k.p}:${k.key}` },
      h('div', { class: 'headline' }, h('b', {}, called(k)), keep),
      habit && h('p', { class: 'note' }, habit.done === 0 ? 'It has never done anything.' : `It has done this ${habit.done} ${habit.done === 1 ? 'time' : 'times'}, over ${sayTime(life.now - habit.made)}.${habit.nature ? ' You had stopped noticing.' : ''}`),
      habit && cards(game, life, habit),
      habit && h('div', { class: 'without' }),
      k.more && h('p', { class: 'note' }, k.more));
    tiles.set(k, el);
    return el;
  }

  /** Shows what is known of the last absence without it, once it is on the page. */
  function tell(id: string) {
    const known = nights.get(id);
    const el = known && [...tiles].find(([k]) => k.kind === 'habit' && k.key === id)?.[1].querySelector('.without');
    const p = life.habits.find((x) => String(x.id) === id)?.dos[0]?.p;
    if (!known || !el || !p) return;
    const [one, two] = [known.was, known.night].map((night) => ({ night, canvas: h('canvas', { class: 'strip', 'aria-hidden': 'true' }) })) as [{ night: Night; canvas: HTMLCanvasElement }, { night: Night; canvas: HTMLCanvasElement }];
    el.replaceChildren(h('p', {}, verdict(game, known.was, known.night)),
      ...(judge(known.was, known.night).better === 0 ? [] : [h('small', {}, 'with it'), one.canvas, h('small', {}, 'without it'), two.canvas]));
    for (const { canvas, night } of [one, two]) if (canvas.isConnected) draw(canvas, night, p);
  }

  function show() {
    tiles.clear();
    const mine = kinds.find((x) => x.name === kind);
    const of = new Map<string, Keepsake[]>();
    for (const k of mine?.all ?? []) of.set(k.p, [...(of.get(k.p) ?? []), k]);
    const done = (k: Keepsake) => life.habits.find((x) => String(x.id) === k.key)?.done ?? 0;
    const order = [...life.deal, ...life.twists].filter((p) => of.has(p));
    list.replaceChildren(
      h('div', { class: 'row kinds', role: 'group', 'aria-label': 'What to look through' }, ...kinds.map((x) => h('button', {
        'aria-pressed': String(x.name === kind),
        'data-kind': x.name,
        onclick: () => { kind = x.name; show(); list.querySelector<HTMLElement>(`[data-kind="${x.name}"]`)?.focus(); box.closest('dialog')?.scrollTo(0, 0); },
      }, `${x.name} ${x.all.length}`))),
      h('p', {}, 'You keep three things. Everything else goes: what you wrote, everybody, and every place as it stands. Until you have done something in the next life, you can take it back.'),
      h('p', { class: 'note' }, ABOUT[kind ?? ''] ?? ''),
      ...order.flatMap((p) => [
        h('h3', {}, game.pastimes.get(p)!.name),
        ...(kind === 'Habits' ? of.get(p)!.toSorted((a, b) => done(b) - done(a)) : of.get(p)!).map(tile)]));
    mark();
    for (const id of nights.keys()) tell(id);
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
        h('p', { class: 'note' }, 'In the next life some things will not be as they were. Nobody is going to say which.'),
        h('button', { class: 'main', onclick: () => end(chosen) }, 'Blow out the candle'),
        h('button', { onclick: () => { box.replaceChildren(list, foot); show(); } }, 'Not yet')));
    box.closest('dialog')?.scrollTo(0, 0);
    box.querySelector<HTMLElement>('.main')?.focus();
  }

  const foot = h('div', { class: 'foot' }, places, status, h('div', { class: 'row' }, go, h('button', { onclick: close }, 'Go on living')));
  box.append(list, foot);
  show();
  without(game, session, life.habits, () => box.isConnected, (habit, was, night) => {
    // Who was called when is of no more use, and there is a lot of it.
    nights.set(String(habit.id), { was: { ...was, calls: [], told: {} }, night: { ...night, calls: [], told: {} } });
    tell(String(habit.id));
  });
  return box;
}
