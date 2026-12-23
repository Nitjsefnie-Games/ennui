import type { Game } from '../core/game.ts';
import { MIND, OWN, placeOf } from '../core/habits.ts';
import { CHOSEN, goesAlong, MEMORIES, placesIn } from '../core/lives.ts';
import { mix } from '../core/rand.ts';
import type { Habit, Keepsake } from '../core/types.ts';
import { buttonsOf, ownOf } from '../twists/own.ts';
import { h } from './dom.ts';
import { byHeart, NUMBERS } from './ennui.ts';
import { cards } from './habits.ts';
import type { Session } from './session.ts';
import { inFrames, judgeOne, numberOf, reasons, sayLittle, type Worth } from './verdict.ts';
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

/** What a habit was good for, for whoever may take it along. */
export function sayKept(game: Game, x: Habit, worth: Worth): string {
  const [number, [why]] = [numberOf(worth), reasons(game, worth, 1, placeOf(x))];
  return why ? `${number && `${number}: `}${number ? why : why.charAt(0).toUpperCase() + why.slice(1)}.` : sayLittle(worth);
}

/** The end of a life: everything there is to keep, as many places to put it as it has room for, and what the rest has to say. */
export function choosing(game: Game, session: Session, end: (keep: Keepsake[]) => void, close: () => void): HTMLElement {
  let { life } = session;
  const all = game.keepable(life);
  const along = goesAlong(life, game.pastimes);
  const chosen: Keepsake[] = [];
  const box = h('div', { class: 'forget' });
  const list = h('div', { class: 'keepsakes' });
  const places = h('div', { class: 'places3', role: 'group', 'aria-label': 'What you keep' });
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
    const at = [...places.children].indexOf(document.activeElement!);
    for (const [k, el] of tiles) {
      const on = chosen.some((x) => same(x, k));
      el.classList.toggle('kept', on);
      const button = el.querySelector<HTMLElement>('.keep')!;
      button.setAttribute('aria-pressed', String(on));
      button.textContent = on ? 'Kept' : 'Keep it';
    }
    places.replaceChildren(...Array.from({ length: placesIn(life) }, (_, i) => {
      const k = chosen[i];
      return k ? h('button', { class: 'holder taken-up', 'aria-label': `Let go of ${called(k)}`, onclick: () => toggle(k) }, called(k)) : h('span', { class: 'holder' }, 'nothing yet');
    }));
    // Whoever has just let go of one stays where they were.
    if (at >= 0) (places.children[at] as HTMLElement).matches('button') ? (places.children[at] as HTMLElement).focus() : go.focus();
    const of = (all: readonly Keepsake[]) => [...new Set(all.map((k) => k.p))].filter((p) => life.deal.indexOf(p) > 1);
    const those = (all: readonly string[]) => all.map((p) => `to the ${game.pastimes.get(p)!.name}`).join(' and ');
    const from = [...new Set([...of(chosen).slice(0, CHOSEN), ...of(along)])];
    // Only so many places come again for what was kept of them, in the order in which it was chosen.
    const doubted = of(chosen).filter((p) => !from.includes(p));
    const more = chosen.length - MEMORIES;
    status.textContent = [
      from.length > 0 && `So you will come ${those(from)} again${doubted.length > 0 ? `, and perhaps ${those(doubted)}` : ''}.`,
      more > 0 && `${more === 1 ? 'One more thing' : 'Two more things'} will not be as ${more === 1 ? 'it was' : 'they were'}.`,
    ].filter(Boolean).join(' ');
    go.classList.toggle('main', chosen.length > 0);
    go.textContent = chosen.length === 0 ? 'Keep nothing' : chosen.length === 1 ? 'Keep only this' : `Keep these ${NUMBERS[chosen.length]!}`;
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

  /** What most nights are for each, as far as that is known. */
  const known = new Map<string, string>();
  /** Shows that, once it is on the page. */
  function tell(id: string) {
    const el = [...tiles].find(([k]) => k.kind === 'habit' && k.key === id)?.[1].querySelector('.without');
    if (el && known.has(id)) el.textContent = known.get(id)!;
  }

  function show() {
    tiles.clear();
    const mine = kinds.find((x) => x.name === kind);
    const of = new Map<string, Keepsake[]>();
    for (const k of mine?.all ?? []) of.set(k.p, [...(of.get(k.p) ?? []), k]);
    const done = (k: Keepsake) => life.habits.find((x) => String(x.id) === k.key)?.done ?? 0;
    const order = [...life.deal, ...life.twists, MIND, OWN].filter((p) => of.has(p));
    list.replaceChildren(
      h('div', { class: 'row kinds', role: 'group', 'aria-label': 'What to look through' }, ...kinds.map((x) => h('button', {
        'aria-pressed': String(x.name === kind),
        'data-kind': x.name,
        onclick: () => { kind = x.name; show(); list.querySelector<HTMLElement>(`[data-kind="${x.name}"]`)?.focus(); box.closest('dialog')?.scrollTo(0, 0); },
      }, `${x.name} ${x.all.length}`))),
      h('p', {}, `You keep ${NUMBERS[placesIn(life)]!} things. Everything else goes: what you wrote, everybody, and every place as it stands. Until you have done something in the next life, you can take it back.`),
      learn,
      ...(buttonsOf(ownOf(life)).length > 0 ? [h('p', {}, 'The buttons that are your own stay yours, with what is written on them.')] : []),
      ...along.map((k) => h('p', {}, k.more ?? `${k.say} goes along by itself.`)),
      h('p', { class: 'note' }, ABOUT[kind ?? ''] ?? ''),
      ...order.flatMap((p) => [
        h('h3', {}, game.pastimes.get(p)!.name),
        ...(kind === 'Habits' ? of.get(p)!.toSorted((a, b) => done(b) - done(a)) : of.get(p)!).map(tile)]));
    mark();
    for (const id of known.keys()) tell(id);
  }

  /** There can be room for more, for whoever has learnt this life by heart. What has been chosen stays chosen. */
  const learn = h('details', { class: 'more-room' });
  function room() {
    const heart = byHeart(game, session, () => {
      life = session.life;
      room();
      show();
      (learn.hidden ? go : learn.querySelector<HTMLElement>('[data-key="learn"]:enabled') ?? learn.querySelector('summary'))?.focus();
    }, true);
    learn.replaceChildren(h('summary', {}, h('span', {}, `Keep more than ${NUMBERS[placesIn(life)]!}`)), ...(heart ? [heart] : []));
    learn.hidden = !heart || placesIn(life) >= NUMBERS.length - 1;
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
  inFrames((function* (): Generator<void, void> {
    for (const x of life.habits) if (x.on) {
      known.set(String(x.id), sayKept(game, x, yield* judgeOne(game, session, life.habits, x)));
      tell(String(x.id));
    }
  })(), () => box.isConnected);
  room();
  show();
  return box;
}
