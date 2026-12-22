import { BLANK_COST, fray, type Game } from '../core/game.ts';
import { cardsHeld, cardsIn, mind, MOST_CARDS, refusal } from '../core/habits.ts';
import type { DoCard, Habit, HabitDraft, IfCard, Life, Op, Value } from '../core/types.ts';
import { h } from './dom.ts';
import type { Session } from './session.ts';
import { OPS, sayDo, sayIf, sayTime, sayWhen } from './words.ts';

const FRAY = ['', 'fraying: this used to go differently', 'worn through: this hardly ever goes the way it did when you wrote it'];

/** A habit as cards to read. `mark` puts a finger on one of them. */
export function cards(game: Game, life: Life, habit: Pick<Habit, 'when' | 'ifs' | 'dos'> & Partial<Habit>, mark = -1): HTMLElement {
  const card = (kind: string, text: string, at: number) => {
    const worn = at > 0 && habit.wear?.[at - 1] ? fray(habit.wear[at - 1]!) : 0;
    return h('li', { class: `card ${kind} worn${worn}${at === mark ? ' marked' : ''}` }, text,
      worn > 0 && h('small', {}, FRAY[worn]!));
  };
  return h('ol', { class: 'cards' },
    card('when', sayWhen(game, habit.when), 0),
    ...habit.ifs.map((c, i) => card('if', sayIf(game, c), i + 1)),
    ...habit.dos.map((c, i) => card('do', sayDo(game, c, life.pastimes[c.p]?.s), habit.ifs.length + i + 1)));
}

export function habitList(game: Game, session: Session, redraw: () => void, edit: (h: HabitDraft, mark?: number) => void): HTMLElement {
  const { life } = session;
  const tell = (habit: Habit) => {
    if (habit.heard === 0) return 'Nothing has asked it for anything yet.';
    const stopped = habit.last.card === 0 ? '' : ' The last time, the marked card stopped it.';
    const times = (n: number) => (n === 1 ? 'once' : n === 0 ? 'never' : `${n} times`);
    return `Called ${times(habit.heard)}, acted ${times(habit.done)}. Last called ${sayTime(life.now - habit.last.at)} ago.${stopped}`;
  };
  return h('div', {},
    h('p', { class: 'note' }, `You can keep ${mind(life)} cards in mind. ${cardsHeld(life)} are taken. Meeting something new makes room.`),
    life.habits.length === 0 && h('p', {}, 'You have no habits yet. Do something until you are sick of it.'),
    ...life.habits.map((habit) => h('section', { class: `habit${habit.on ? '' : ' resting'}` },
      h('h3', {}, habit.name),
      cards(game, life, habit, habit.last.card > 0 ? habit.last.card : -1),
      h('p', { class: 'note' }, habit.on ? tell(habit) : 'Resting.'),
      h('div', { class: 'row' },
        h('button', { onclick: () => edit(habit) }, 'Rewrite'),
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
        }, 'Forget it')))),
    life.habits.length > 0 && h('button', {
      class: 'wide',
      disabled: life.ennui < BLANK_COST,
      onclick: () => edit(blank(game, life)),
    }, `Write one from nothing (${BLANK_COST} ennui)`));
}

const metOf = (life: Life, kind: string): { p: string; key: string }[] =>
  Object.keys(life.firsts).filter((k) => k.startsWith(kind + ':')).map((k) => {
    const name = k.slice(kind.length + 1);
    const dot = name.indexOf('.');
    return { p: name.slice(0, dot), key: name.slice(dot + 1) };
  });

function firstDo(game: Game, life: Life, at: { p: string; key: string }): DoCard {
  const args: Record<string, string> = {};
  for (const slot of game.pastimes.get(at.p)!.deeds[at.key]!.slots ?? [])
    args[slot.name] = slot.options(life.pastimes[at.p]!.s, true)[0]?.value ?? '';
  return { ...at, args };
}

function firstIf(game: Game, life: Life, at: { p: string; key: string }): IfCard {
  const sense = game.pastimes.get(at.p)!.senses[at.key]!;
  if (sense.steps) return { ...at, op: 'atLeast', v: sense.steps[Math.floor(sense.steps.length / 2)]! };
  return { ...at, op: 'is', v: sense.options?.(life.pastimes[at.p]!.s)[0]?.value ?? '' };
}

const handless = (game: Game, life: Life) =>
  metOf(life, 'deed').filter((d) => !game.pastimes.get(d.p)!.deeds[d.key]!.handOnly);

const NEW = 'A new habit';
const title = (game: Game, c: { p: string; key: string }): string => {
  const say = game.pastimes.get(c.p)?.signals[c.key]?.say ?? '';
  return say.charAt(0).toUpperCase() + say.slice(1);
};

const blank = (game: Game, life: Life): HabitDraft => ({
  name: NEW, when: metOf(life, 'signal')[0]!, ifs: [], dos: [firstDo(game, life, handless(game, life)[0]!)],
});

/** Where a habit is rewritten: every word on a card that can change is a choice. */
export function editor(game: Game, session: Session, from: HabitDraft, mark: number, close: () => void): HTMLElement {
  const draft: HabitDraft = structuredClone({
    id: from.id, name: from.name, when: from.when, ifs: from.ifs, dos: from.dos,
  }) as HabitDraft;
  if (draft.id === undefined) delete draft.id;
  const box = h('div', { class: 'editor' });

  const choose = (label: string, value: string, options: [string, string][], set: (v: string) => void) => {
    const el = h('select', { 'aria-label': label, onchange: () => { set(el.value); draw(); } },
      ...options.map(([v, say]) => h('option', { value: v, selected: v === value }, say)));
    return el;
  };
  const name = (c: { p: string; key: string }) => `${c.p}.${c.key}`;
  const split = (v: string) => ({ p: v.slice(0, v.indexOf('.')), key: v.slice(v.indexOf('.') + 1) });
  const drop = (list: unknown[], i: number) =>
    h('button', { class: 'drop', 'aria-label': 'Throw this card away', onclick: () => { list.splice(i, 1); draw(); } }, '×');

  function ifCard(c: IfCard, i: number) {
    const life = session.life;
    const sense = game.pastimes.get(c.p)!.senses[c.key]!;
    const ops: Op[] = sense.steps ? ['atLeast', 'under'] : ['is', 'isNot'];
    const values: [string, string][] = sense.steps
      ? sense.steps.map((v) => [String(v), sense.show?.(v) ?? String(v)])
      : (sense.options?.(life.pastimes[c.p]!.s) ?? []).map((o) => [o.value, o.say]);
    const asValue = (v: string): Value => (sense.steps ? Number(v) : v);
    return h('li', { class: `card if${mark === i + 1 ? ' marked' : ''}` }, 'if ',
      choose('What to check', name(c), metOf(life, 'sense').map((s) => [name(s), game.pastimes.get(s.p)!.senses[s.key]!.say]),
        (v) => { draft.ifs[i] = firstIf(game, life, split(v)); }),
      choose('How', c.op, ops.map((o) => [o, OPS[o]]), (v) => { c.op = v as Op; }),
      choose('Against what', String(c.v), values, (v) => { c.v = asValue(v); }),
      drop(draft.ifs, i));
  }

  function doCard(c: DoCard, i: number) {
    const life = session.life;
    const deed = game.pastimes.get(c.p)!.deeds[c.key]!;
    return h('li', { class: `card do${mark === draft.ifs.length + i + 1 ? ' marked' : ''}` }, 'then ',
      choose('What to do', name(c),
        handless(game, life).map((d) => [name(d), game.pastimes.get(d.p)!.deeds[d.key]!.say.replace(/( ?\{\w+\})+/g, ' …')]),
        (v) => { draft.dos[i] = firstDo(game, life, split(v)); }),
      ...(deed.slots ?? []).map((slot) => choose(slot.name, c.args[slot.name] ?? '',
        slot.options(life.pastimes[c.p]!.s, true).map((o) => [o.value, o.say]),
        (v) => { draft.dos[i] = { ...c, args: { ...c.args, [slot.name]: v } }; })),
      draft.dos.length > 1 && drop(draft.dos, i));
  }

  function draw() {
    const { life } = session;
    const no = refusal(life, game.pastimes, draft) ?? (draft.id === undefined && life.ennui < BLANK_COST ? 'You are not bored enough.' : '');
    const full = cardsIn(draft) >= MOST_CARDS;
    const field = h('input', { value: draft.name, maxlength: 40, 'aria-label': 'Its name', oninput: () => { draft.name = field.value; } });
    box.replaceChildren(
      field,
      h('ol', { class: 'cards' },
        h('li', { class: 'card when' }, 'When ',
          choose('What to wait for', name(draft.when),
            metOf(life, 'signal').map((s) => [name(s), game.pastimes.get(s.p)!.signals[s.key]!.say]),
            (v) => {
              // A name nobody chose goes with the card it was taken from.
              const plain = [title(game, draft.when), NEW].includes(draft.name);
              draft.when = split(v);
              if (plain) draft.name = title(game, draft.when);
            })),
        ...draft.ifs.map(ifCard),
        ...draft.dos.map(doCard)),
      h('div', { class: 'row' },
        h('button', { disabled: full, onclick: () => { draft.ifs.push(firstIf(game, life, metOf(life, 'sense')[0]!)); draw(); } }, '+ if'),
        h('button', { disabled: full, onclick: () => { draft.dos.push(firstDo(game, life, handless(game, life)[0]!)); draw(); } }, '+ then')),
      h('p', { class: 'note', role: 'status' }, no || `${cardsIn(draft)} cards.`),
      h('div', { class: 'row' },
        h('button', {
          class: 'main', disabled: no !== '',
          onclick: () => { if (session.send({ do: 'write', habit: draft })) close(); },
        }, 'So be it'),
        h('button', { onclick: close }, 'Leave it as it was')));
  }
  draw();
  return box;
}
