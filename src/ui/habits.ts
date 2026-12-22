import { withDraft } from '../core/again.ts';
import { always, BLANK_COST, fray, type Game } from '../core/game.ts';
import { cardsHeld, cardsIn, mind, MOST_CARDS, nameOf, NATURAL, natureCost, refusal } from '../core/habits.ts';
import type { Call, DoCard, Habit, HabitDraft, IfCard, Life, Op, Value, WhenCard } from '../core/types.ts';
import { panel } from './again.ts';
import { h } from './dom.ts';
import type { Session } from './session.ts';
import { capital, OPS, sayDo, sayIf, sayTime, sayValue, sayWhen } from './words.ts';

const FRAY = ['', 'fraying', 'worn through'];
const OFTEN = ['hardly ever', 'now and then', 'about half the time', 'most of the time', 'nearly every time'];
/** A share of 1024, in words that differ for any two shares that make a card worn. */
const often = (share: number) => OFTEN[Math.floor((share + 130) / 256)]!;

/** What there is to say about how a card has answered. */
function record({ ifs, wear }: Pick<Habit, 'ifs'> & Partial<Habit>, at: number): string {
  const w = wear?.[at - 1];
  if (!w || !wear) return '';
  const only = always(w);
  const worn = fray({ ifs, wear }, at - 1);
  if (only === undefined)
    return worn > 0 ? `${FRAY[worn]}: ${at > ifs.length ? 'did some good' : 'said yes'} ${often(w.base)} when you wrote it, now ${often(w.now)}` : '';
  if (at > ifs.length) return only ? '' : 'has never done any good';
  return only ? 'has never once said no' : 'has never once said yes';
}

/** One card of a habit, as words. */
export function sayCard(game: Game, life: Life, habit: Pick<Habit, 'when' | 'ifs' | 'dos'>, at: number): string {
  if (at === 0) return sayWhen(game, habit.when);
  const check = habit.ifs[at - 1];
  if (check) return sayIf(game, check);
  const deed = habit.dos[at - habit.ifs.length - 1];
  return deed ? sayDo(game, deed, life.pastimes[deed.p]?.s) : '';
}

export const kindOf = (habit: Pick<Habit, 'ifs'>, at: number): string => (at === 0 ? 'when' : at <= habit.ifs.length ? 'if' : 'do');

/** A habit as cards to read. `mark` puts a finger on one of them. */
export function cards(game: Game, life: Life, habit: Pick<Habit, 'when' | 'ifs' | 'dos'> & Partial<Habit>, mark = -1): HTMLElement {
  return h('ol', { class: 'cards' }, ...Array.from({ length: cardsIn(habit) }, (_, at) => {
    const worn = habit.wear?.[at - 1] ? fray({ ifs: habit.ifs, wear: habit.wear }, at - 1) : 0;
    const said = record(habit, at);
    return h('li', { class: `card ${kindOf(habit, at)} worn${worn}${at === mark ? ' marked' : ''}` }, sayCard(game, life, habit, at),
      said !== '' && h('small', {}, said));
  }));
}

/** The last times it was called, and what became of each. */
function why(game: Game, life: Life, habit: Habit): HTMLElement {
  const because = ({ card, saw }: Call) => {
    if (card === 0) return 'It did as it was told.';
    const check = habit.ifs[card - 1];
    if (!check) return `It tried to ${sayCard(game, life, habit, card)}. It did no good.`;
    if (saw === undefined) return 'It let that pass.';
    const text = `${game.pastimes.get(check.p)?.senses[check.key]?.say ?? 'something'} was ${sayValue(game, { ...check, v: saw })}. It let that pass.`;
    return capital(text);
  };
  const lines: { at: number; n: number; say: string }[] = [];
  for (const call of [...habit.calls].reverse()) {
    const say = because(call);
    const last = lines.at(-1);
    if (last?.say === say) last.n += 1;
    else lines.push({ at: call.at, n: 1, say });
  }
  return h('details', {}, h('summary', {}, 'Ask it why'), h('ul', { class: 'why' }, ...lines.map(({ at, n, say }) =>
    h('li', {}, h('span', { class: 'note' }, `${sayTime(life.now - at)} ago${n > 1 ? `, and ${n === 2 ? 'once' : `${n - 1} times`} before that` : ''}. `), say))));
}

type Word = 'signal' | 'sense' | 'deed';
type Reader = Pick<Session, 'life' | 'read'>;

/** Whether a word was met since the player last looked through them. To who never has, all are alike. */
const isNew = ({ read, life }: Reader, kind: Word, at: { p: string; key: string }): boolean =>
  read !== undefined && life.firsts[`${kind}:${at.p}.${at.key}`]! > read;

const sayDeed = (game: Game, { p, key }: { p: string; key: string }): string =>
  game.pastimes.get(p)!.deeds[key]!.say.replace(/( ?\{\w+\})+/g, ' …');

/** The words for habits that the player has not looked through yet, those of `own` first. */
export function newWords(game: Game, session: Reader, own: string): string[] {
  const { life } = session;
  const fresh = (kind: Word, all: { p: string; key: string }[]) => all.filter((x) => isNew(session, kind, x));
  return [
    ...fresh('signal', metOf(life, 'signal', own)).map((x) => `when ${game.pastimes.get(x.p)!.signals[x.key]!.say}`),
    ...fresh('sense', metOf(life, 'sense', own)).map((x) => `if ${game.pastimes.get(x.p)!.senses[x.key]!.say}`),
    ...fresh('deed', handless(game, life, own)).map((x) => sayDeed(game, x)),
  ];
}

/** The habits a player has open to read; more than a few are folded up, or there is no finding one. */
const unfolded = new Set<number>();
const FEW = 4;
/** So many new words are named, and the rest counted. */
const SOME = 4;

/** `own` is the pastime the player is looking at: what does something there comes first. */
export function habitList(game: Game, session: Session, own: string, redraw: () => void, edit: (h: HabitDraft, mark?: number) => void): HTMLElement {
  const { life } = session;
  const tell = (habit: Habit) => {
    if (habit.heard === 0) return 'Nothing has asked it for anything yet.';
    const last = habit.calls.at(-1)!;
    const stopped = last.card === 0 ? '' : ` The last time, the marked card ${last.card <= habit.ifs.length ? 'stopped it' : 'did no good'}.`;
    const times = (n: number) => (n === 1 ? 'once' : n === 0 ? 'never' : `${n} times`);
    return `Called ${times(habit.heard)}, acted ${times(habit.done)}. Last called ${sayTime(life.now - last.at)} ago.${stopped}`;
  };
  /** Its cards in one line, without the one it is named after. */
  const brief = (habit: Habit) => {
    const said = Array.from({ length: cardsIn(habit) }, (_, at) => sayCard(game, life, habit, at).replace(/^When /, 'when '))
      .filter((x) => x.replace(/^when /, '').toLowerCase() !== habit.name.toLowerCase());
    const worn = Math.max(0, ...habit.wear.map((_, i) => fray(habit, i)));
    return capital(said.join(', ')) + (!habit.on ? '. Resting' : habit.nature ? '. Second nature' : worn > 0 ? `. ${capital(FRAY[worn]!)}` : '');
  };
  const places = [...new Set([own, ...life.deal, ...life.habits.map((x) => x.dos[0]!.p)])]
    .map((p) => ({ p, all: life.habits.filter((x) => x.dos[0]!.p === p) })).filter((x) => x.all.length > 0);
  const few = life.habits.length <= FEW;
  const words = newWords(game, session, own);
  const natures = life.habits.filter((x) => x.nature).length;
  // Nobody needs it while there is room.
  const canBe = (x: Habit) => x.on && !x.nature && x.done >= NATURAL && (natures > 0 || cardsHeld(life) + MOST_CARDS > mind(life));
  const say = (habit: Habit, on: boolean) => () => {
    session.send({ do: 'nature', id: habit.id, on });
    redraw();
  };
  return h('div', {},
    h('p', { class: 'note' }, `You can keep ${mind(life)} cards in mind. ${cardsHeld(life)} are taken. Meeting something new makes room.`),
    (natures > 0 || life.habits.some(canBe)) && h('p', { class: 'note' }, 'What you have done often enough can become second nature. You stop noticing it, so it takes no room, and nobody can change what they do not notice.'),
    words.length > 0 && h('p', {}, `New words to write with: ${words.slice(0, SOME).map((x) => `“${x}”`).join(', ')}${words.length > SOME ? `, and ${words.length - SOME} more` : ''}.`),
    life.habits.length === 0 && h('p', {}, 'You have no habits yet. Do something until you are sick of it.'),
    ...places.flatMap(({ p, all }) => [places.length > 1 && h('h3', {}, game.pastimes.get(p)?.name ?? ''), ...all.map((habit) => h('details', {
      class: `habit${habit.on ? '' : ' resting'}`, open: few || unfolded.has(habit.id),
      ontoggle: (e: Event) => { unfolded[(e.currentTarget as HTMLDetailsElement).open ? 'add' : 'delete'](habit.id); },
    },
      h('summary', {}, h('span', {}, habit.name, h('small', {}, brief(habit)))),
      cards(game, life, habit, habit.calls.at(-1)?.card || -1),
      h('p', { class: 'note' }, habit.on ? tell(habit) : 'Resting.'),
      habit.on && habit.calls.some((c) => c.card > 0) && why(game, life, habit),
      canBe(habit) && h('div', { class: 'row' },
        h('button', { disabled: life.ennui < natureCost(life), onclick: say(habit, true) }, `Make it second nature (${natureCost(life)} ennui)`)),
      habit.nature ? h('div', { class: 'row' }, h('button', { onclick: say(habit, false) }, 'Break the habit')) : h('div', { class: 'row' },
        h('button', { onclick: () => edit(habit, habit.calls.at(-1)?.card || -1) }, 'Rewrite'),
        h('button', { onclick: () => edit({ name: nameOf(game.pastimes, habit), when: habit.when, ifs: habit.ifs, dos: habit.dos }) }, 'Copy'),
        h('button', {
          onclick: () => {
            session.send({ do: 'rest', id: habit.id, on: !habit.on });
            redraw();
          },
          disabled: !habit.on && cardsHeld(life) + cardsIn(habit) > mind(life),
        }, habit.on ? 'Let it rest' : 'Wake it'),
        h('button', {
          onclick: (e: Event) => {
            const button = e.currentTarget as HTMLElement;
            if (button.dataset.sure) {
              session.send({ do: 'forget', id: habit.id });
              redraw();
            }
            button.dataset.sure = 'yes';
            button.textContent = 'Really forget it';
          },
        }, 'Forget it'))))]),
    life.habits.length > 0 && h('button', {
      class: 'wide',
      disabled: life.ennui < BLANK_COST,
      onclick: () => edit(blank(game, life, own)),
    }, `Write one from nothing (${BLANK_COST} ennui)`));
}

/** What of a kind has been met, in that order, but the words of the pastime it is wanted for come first. */
const metOf = (life: Life, kind: string, own: string): { p: string; key: string }[] =>
  Object.keys(life.firsts).filter((k) => k.startsWith(kind + ':')).map((k) => {
    const name = k.slice(kind.length + 1);
    const dot = name.indexOf('.');
    return { p: name.slice(0, dot), key: name.slice(dot + 1) };
  }).sort((a, b) => Number(b.p === own) - Number(a.p === own));

function firstDo(game: Game, life: Life, at: { p: string; key: string }, when: WhenCard): DoCard {
  const deed = game.pastimes.get(at.p)!.deeds[at.key]!;
  const args: Record<string, string> = {};
  for (const slot of deed.slots ?? []) args[slot.name] = slot.options(life.pastimes[at.p]!.s, true)[0]?.value ?? '';
  return { ...at, args: { ...args, ...deed.starts?.(when.p === at.p ? when.key : undefined) } };
}

function firstIf(game: Game, life: Life, at: { p: string; key: string }): IfCard {
  const sense = game.pastimes.get(at.p)!.senses[at.key]!;
  if (sense.steps) return { ...at, op: 'atLeast', v: sense.steps[Math.floor(sense.steps.length / 2)]! };
  return { ...at, op: 'is', v: sense.options?.(life.pastimes[at.p]!.s)[0]?.value ?? '' };
}

const handless = (game: Game, life: Life, own: string) =>
  metOf(life, 'deed', own).filter((d) => !game.pastimes.get(d.p)!.deeds[d.key]!.handOnly);

const NEW = 'A new habit';

const blank = (game: Game, life: Life, own: string): HabitDraft => {
  const when = metOf(life, 'signal', own)[0]!;
  return { name: NEW, when, ifs: [], dos: [firstDo(game, life, handless(game, life, own)[0]!, when)] };
};

/** The deed a signal asks for, if it asks for any the player knows. With `any`, one that it does not ask for will do. */
export function answerTo(game: Game, life: Life, when: WhenCard, any: boolean): HabitDraft | undefined {
  // What only a hand can answer is no habit's fault.
  if (Object.values(game.pastimes.get(when.p)!.deeds).some((d) => d.answers === when.key && d.handOnly)) return undefined;
  const known = handless(game, life, when.p).filter((d) => d.p === when.p);
  const deed = known.find((d) => game.pastimes.get(d.p)!.deeds[d.key]!.answers === when.key) ?? (any ? known[0] : undefined);
  if (!deed) return undefined;
  const dos = [firstDo(game, life, deed, when)];
  return { name: nameOf(game.pastimes, { when, dos }), when, ifs: [], dos };
}

/** Whether an absence can be, and has been, lived again. */
export const canLookBack = (session: Session): boolean => 'rule:mind.again' in session.life.firsts && session.night() !== undefined;

/** Where a habit is rewritten: every word on a card that can change is a choice. */
export function editor(game: Game, session: Session, from: HabitDraft & Partial<Habit>, mark: number, close: (saved: boolean) => void): HTMLElement {
  const draft: HabitDraft = structuredClone({
    id: from.id, name: from.name, when: from.when, ifs: from.ifs, dos: from.dos,
  }) as HabitDraft;
  if (draft.id === undefined) delete draft.id;
  const box = h('div', { class: 'editor' });
  const night = canLookBack(session) ? panel(game, session) : undefined;
  // Cards move about while they are rewritten, so what is known of one is kept by the card and not by its place.
  const all = [draft.when, ...draft.ifs, ...draft.dos];
  let marked: object | undefined = all[mark];
  const notes = new Map<object, string>(all.map((c, at) => [c, record(from, at)]));
  const looks = (kind: string, c: object) => ({ class: `card ${kind}${marked === c ? ' marked' : ''}` });
  const note = (c: object) => !!notes.get(c) && h('small', {}, notes.get(c));

  /** The pastime it does something in. */
  const own = () => (draft.dos[0] ?? draft.when).p;
  /** Changes the cards. A name nobody chose goes with the cards it was taken from. */
  const change = (how: () => void) => {
    const plain = [nameOf(game.pastimes, draft), NEW].includes(draft.name);
    how();
    if (plain) draft.name = nameOf(game.pastimes, draft);
  };
  /** `at` finds the same choice again once the cards have been laid out anew. */
  const choose = (at: string, label: string, value: string, options: [string, string][], set: (v: string) => void, kind?: Word) => {
    const option = ([v, say]: [string, string]) => h('option', { value: v, selected: v === value }, say);
    const fresh = kind ? options.filter(([v]) => isNew(session, kind, split(v))) : [];
    const rest = options.filter((o) => !fresh.includes(o));
    const places = kind ? [...new Set(rest.map(([v]) => split(v).p))] : [];
    const groups = [{ label: 'New', of: fresh }, ...places.map((p) => ({ label: game.pastimes.get(p)!.name, of: rest.filter(([v]) => split(v).p === p) }))]
      .filter((g) => g.of.length > 0);
    const el = h('select', { 'data-at': at, 'aria-label': label, onchange: () => { change(() => set(el.value)); draw(); } },
      ...(groups.length > 1
        ? groups.map((g) => h('optgroup', { label: g.label }, ...g.of.map(option)))
        : options.map(option)));
    return el;
  };
  const name = (c: { p: string; key: string }) => `${c.p}.${c.key}`;
  const split = (v: string) => ({ p: v.slice(0, v.indexOf('.')), key: v.slice(v.indexOf('.') + 1) });
  const drop = (list: unknown[], i: number) =>
    h('button', { class: 'drop', 'aria-label': 'Throw this card away', onclick: () => { change(() => list.splice(i, 1)); draw('add'); } }, '×');

  /** Moves a card among its like: dragged, with the arrow keys, or up by one when only pressed. */
  function grip(kind: string, list: unknown[], i: number) {
    if (list.length < 2) return false;
    const move = (to: number) => {
      if (to < 0 || to >= list.length) return;
      change(() => list.splice(to, 0, ...list.splice(i, 1)));
      draw(`${kind}${to}-grip`);
    };
    let start: number | undefined;
    let dragged = false;
    let at = i;
    const el = h('button', {
      class: 'grip', 'data-at': `${kind}${i}-grip`, 'aria-label': `Move this card, number ${i + 1} of ${list.length}. The arrow keys move it up and down.`,
      onclick: () => { if (!dragged) move(i === 0 ? list.length - 1 : i - 1); },
      onkeydown: (e: KeyboardEvent) => {
        if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
        e.preventDefault();
        move(e.key === 'ArrowUp' ? i - 1 : i + 1);
      },
      onpointerdown: (e: PointerEvent) => {
        el.setPointerCapture(e.pointerId);
        [start, dragged] = [e.clientY, false];
      },
      onpointermove: (e: PointerEvent) => {
        if (start === undefined || (!dragged && Math.abs(e.clientY - start) < 8)) return;
        dragged = true;
        const card = el.parentElement!;
        card.classList.add('held');
        // The others step aside: taking the held card itself out of the page would drop it.
        const middle = (other: Element) => other.getBoundingClientRect().top + other.getBoundingClientRect().height / 2;
        const [above, below] = [card.previousElementSibling, card.nextElementSibling];
        if (at > 0 && above && e.clientY < middle(above)) {
          card.after(above);
          at -= 1;
        } else if (at < list.length - 1 && below && e.clientY > middle(below)) {
          card.before(below);
          at += 1;
        }
      },
      onpointerup: () => {
        start = undefined;
        if (dragged) at === i ? draw(`${kind}${i}-grip`) : move(at);
      },
      onpointercancel: () => draw(),
    }, '⠿');
    return el;
  }

  function ifCard(c: IfCard, i: number) {
    const life = session.life;
    const sense = game.pastimes.get(c.p)!.senses[c.key]!;
    const ops: Op[] = sense.steps ? ['atLeast', 'under'] : ['is', 'isNot'];
    const values: [string, string][] = sense.steps
      ? sense.steps.map((v) => [String(v), sense.show?.(v) ?? String(v)])
      : (sense.options?.(life.pastimes[c.p]!.s) ?? []).map((o) => [o.value, o.say]);
    const asValue = (v: string): Value => (sense.steps ? Number(v) : v);
    return h('li', looks('if', c), grip('if', draft.ifs, i), 'if ',
      choose(`if${i}`, 'What to check', name(c), metOf(life, 'sense', own()).map((s) => [name(s), game.pastimes.get(s.p)!.senses[s.key]!.say]),
        (v) => { draft.ifs[i] = firstIf(game, life, split(v)); }, 'sense'),
      choose(`if${i}-op`, 'How', c.op, ops.map((o) => [o, OPS[o]]), (v) => { c.op = v as Op; notes.delete(c); }),
      choose(`if${i}-v`, 'Against what', String(c.v), values, (v) => { c.v = asValue(v); notes.delete(c); }),
      drop(draft.ifs, i), note(c));
  }

  function doCard(c: DoCard, i: number) {
    const life = session.life;
    const deed = game.pastimes.get(c.p)!.deeds[c.key]!;
    return h('li', looks('do', c), grip('do', draft.dos, i), 'then ',
      choose(`do${i}`, 'What to do', name(c),
        handless(game, life, own()).map((d) => [name(d), sayDeed(game, d)]),
        (v) => { draft.dos[i] = firstDo(game, life, split(v), draft.when); }, 'deed'),
      ...(deed.slots ?? []).map((slot) => choose(`do${i}-${slot.name}`, slot.name, c.args[slot.name] ?? '',
        slot.options(life.pastimes[c.p]!.s, true).map((o) => [o.value, o.say]),
        (v) => { draft.dos[i] = { ...c, args: { ...c.args, [slot.name]: v } }; })),
      draft.dos.length > 1 && drop(draft.dos, i), note(c));
  }

  function draw(at = (document.activeElement as HTMLElement | null)?.dataset?.at) {
    const { life } = session;
    const no = refusal(life, game.pastimes, draft) ?? (draft.id === undefined && life.ennui < BLANK_COST ? 'You are not bored enough.' : '');
    const full = cardsIn(draft) >= MOST_CARDS;
    const field = h('input', { value: draft.name, maxlength: 40, 'aria-label': 'Its name', oninput: () => { draft.name = field.value; } });
    box.replaceChildren(
      field,
      h('ol', { class: 'cards' },
        h('li', looks('when', draft.when), 'When ',
          choose('when', 'What to wait for', name(draft.when),
            metOf(life, 'signal', own()).map((s) => [name(s), game.pastimes.get(s.p)!.signals[s.key]!.say]),
            (v) => { draft.when = split(v); }, 'signal')),
        ...draft.ifs.map(ifCard),
        ...draft.dos.map(doCard)),
      h('div', { class: 'row' },
        h('button', { 'data-at': 'add', disabled: full, onclick: () => { draft.ifs.push(firstIf(game, life, metOf(life, 'sense', own())[0]!)); draw(); } }, '+ if'),
        h('button', { 'data-at': 'add-do', disabled: full, onclick: () => { draft.dos.push(firstDo(game, life, handless(game, life, own())[0]!, draft.when)); draw(); } }, '+ then')),
      h('p', { class: 'note', role: 'status' }, no || `${cardsIn(draft)} cards.${from.on === false ? ' It is resting, and does nothing until you wake it.' : ''}`),
      night?.el ?? '',
      h('div', { class: 'row foot' }, night?.sum ?? '',
        h('button', {
          class: 'main', disabled: no !== '',
          onclick: () => { if (session.send({ do: 'write', habit: draft })) close(true); },
        }, draft.id === undefined ? `So be it (${BLANK_COST} ennui)` : 'So be it'),
        h('button', { onclick: () => close(false) }, 'Leave it as it was')));
    if (at) box.querySelector<HTMLElement>(`[data-at="${at}"]`)?.focus();
    night?.live({ habits: withDraft(life, structuredClone(draft)), before: life.habits, p: draft.dos[0]!.p });
  }
  draw();
  return box;
}
