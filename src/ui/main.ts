import './style.css';
import { createGame } from '../core/game.ts';
import { ALOUD, moments, sayTale } from '../core/chronicle.ts';
import { cardsHeld, guess, habitCost, mind, cardsIn } from '../core/habits.ts';
import type { HabitDraft, Life, Story, Tale } from '../core/types.ts';
import { pastimes } from '../pastimes/index.ts';
import { views } from '../pastimes/views.ts';
import { h } from './dom.ts';
import { cards, editor, habitList } from './habits.ts';
import { Session } from './session.ts';
import type { Instance } from './view.ts';
import { sayDo, sayTime, sayTired } from './words.ts';

const game = createGame(pastimes);
const session = new Session(game);
const root = document.getElementById('game')!;

const stage = h('div', { class: 'stage' });
const picture = h('p', { class: 'unseen', id: 'picture' });
const voice = h('div', { class: 'voice', role: 'log', 'aria-live': 'polite', 'aria-label': 'What happens' });
const bar = h('div', { class: 'bar', role: 'group', 'aria-label': 'What you can do' });
const tabs = h('nav', { class: 'tabs', 'aria-label': 'Pastimes' });
const mood = h('span', { class: 'mood' });
const habitsButton = h('button', { onclick: () => showHabits() }, 'Habits');
const top = h('header', {}, tabs, mood,
  habitsButton,
  h('button', { onclick: () => showStory() }, 'Chronicle'),
  h('button', { 'aria-label': 'Keep, move or end this life', onclick: () => showLife() }, '⋯'));
const sheet = h('dialog', { class: 'sheet' });
sheet.addEventListener('click', (e) => { if (e.target === sheet) sheet.close(); });
const end = h('p', { class: 'end', hidden: true }, 'This is as far as the game has been written. What you made goes on without you, and so will this save.');
root.append(stage, picture, top, voice, end, bar, sheet);

let shown = '';
let instance: Instance | undefined;

const opened = (life: Life) => life.deal.filter((id) => life.pastimes[id]);

function show(id: string) {
  instance?.destroy();
  stage.replaceChildren();
  shown = id;
  root.dataset.pastime = id;
  instance = views[id]!.mount(stage, { life: () => session.life, deed: (key, args) => doDeed(id, key, args ?? {}),
    world: (key, otherwise) => game.look(session.life, id).world(key, otherwise) });
  drawn = '';
}

function doDeed(p: string, key: string, args: Record<string, string>) {
  session.catchUp();
  // What a hand does is answered at once.
  waiting.length = 0;
  quiet = 0;
  spoken = session.life.lately.at(-1) ?? spoken;
  session.send({ do: 'deed', p, key, args });
  refresh();
}

// The page is redrawn only when what it says has changed.
let drawn = '';
let spoken: Tale | undefined;
let newest = '';
/** What is still to be said, and until when the last thing said needs the silence. */
const waiting: Tale[] = [];
let quiet = 0;

function refresh() {
  const { life } = session;
  const open = opened(life);
  const latest = open.at(-1)!;
  if (latest !== newest) {
    newest = latest;
    show(latest);
  }
  speak(life);
  const spec = game.pastimes.get(shown)!;
  const offers = views[shown]!.ownControls ? [] : game.offers(life).filter((o) => o.p === shown && !spec.deeds[o.key]!.slots);
  const full = cardsHeld(life) >= mind(life) - 1;
  const rows = offers.map(({ key, args }) => {
    const deed = spec.deeds[key]!;
    const id = `${shown}.${key}`;
    const cost = habitCost(life, id);
    const called = life.heard.some((x) => x.key === `${shown}.${deed.answers}` && life.now - x.at < 7);
    return {
      key, args, called,
      say: sayDo(game, { p: shown, key, args }, life.pastimes[shown]!.s),
      tired: deed.light ? '' : sayTired(life.tired[id] ?? 0),
      never: !deed.handOnly && cost <= life.ennui && !life.habits.some((x) => x.on && x.dos.some((d) => d.p === shown && d.key === key)),
      cost,
    };
  });
  // Choosing among things is the view's business; growing sick of it is not.
  const sick = Object.entries(spec.deeds).flatMap(([key, deed]) => {
    const cost = habitCost(life, `${shown}.${key}`);
    return deed.slots && !deed.handOnly && cost <= life.ennui ? [{ key, cost, say: deed.chore ?? deed.say.replace(/( ?\{\w+\})+/g, ' …') }] : [];
  });
  const look = views[shown]!.describe(life);
  const print = JSON.stringify([rows, sick, open, shown, life.ennui, cardsHeld(life), mind(life), look, full]);
  if (print === drawn) return;
  drawn = print;
  picture.textContent = look;
  mood.textContent = life.ennui > 0 || life.habits.length > 0 ? `Ennui ${life.ennui}` : '';
  habitsButton.hidden = life.habits.length === 0;
  habitsButton.textContent = `Habits ${cardsHeld(life)}/${mind(life)}`;
  tabs.replaceChildren(...(open.length > 1 ? open.map((id) => h('button', {
    'aria-current': id === shown ? 'page' : undefined,
    onclick: () => { show(id); refresh(); },
  }, game.pastimes.get(id)!.name)) : []));
  const over = life.pastimes[latest]!.folded && life.deal.at(-1) === latest;
  end.hidden = !over;
  const focus = (document.activeElement as HTMLElement | null)?.dataset?.key;
  const known = new Set([...bar.querySelectorAll<HTMLElement>('[data-key]')].map((x) => x.dataset.key));
  const never = (key: string, note: string) => h('button', { class: 'never', 'data-key': `never-${key}`, onclick: () => form(key) },
    full ? 'No room to forget this' : 'Never again', h('small', {}, note));
  bar.replaceChildren(...sick.map((r) => h('div', { class: known.has(`never-${r.key}`) ? 'deed' : 'deed new' },
    never(r.key, `${r.say}, ${r.cost} ennui`))), ...rows.map((r, i) => h('div', { class: known.has(r.key) ? 'deed' : 'deed new' },
    r.never && never(r.key, `${r.cost} ennui`),
    h('button', {
      class: r.called ? 'called' : undefined, 'data-key': r.key, 'aria-keyshortcuts': String(i + 1),
      onclick: () => doDeed(shown, r.key, r.args),
    }, r.say, h('small', {}, r.tired)))));
  if (focus) bar.querySelector<HTMLElement>(`[data-key="${focus}"]`)?.focus();
}

function speak(life: Life) {
  const { lately } = life;
  const from = spoken ? lately.findIndex((t) => t.at === spoken!.at && t.kind === spoken!.kind) + 1 : 0;
  waiting.push(...lately.slice(from).filter((t) => t.w >= ALOUD));
  spoken = lately.at(-1) ?? spoken;
  // With too much to say, it leaves out what matters least.
  while (waiting.length > 3) waiting.splice(waiting.indexOf(waiting.reduce((a, b) => (b.w < a.w ? b : a))), 1);
  // One thing at a time, each for as long as it takes to read.
  if (performance.now() < quiet) return;
  const text = waiting.length > 0 ? sayTale(waiting.shift()!, game.pastimes) : '';
  if (!text || [...voice.children].some((x) => x.textContent === text)) return;
  // A long line is read alone.
  voice.classList.toggle('long', text.length > 130);
  voice.append(h('p', {}, text));
  quiet = performance.now() + 1200 + text.length * 35;
  while (voice.childElementCount > 3) voice.firstElementChild!.remove();
}

function form(key: string) {
  session.catchUp();
  const before = session.life.habits.length;
  const { life } = session;
  const draft = guess(life, game.pastimes.get(shown)!, key);
  if (!session.send({ do: 'form', p: shown, key }) || session.life.habits.length === before) {
    if (draft && cardsHeld(life) + cardsIn(draft) - draft.ifs.length > mind(life)) showHabits();
    return;
  }
  const made = session.life.habits.at(-1)!;
  open('Never again', h('div', {},
    h('p', {}, 'You have been doing this the same way every time. So that is how it will be done.'),
    cards(game, session.life, made),
    made.ifs.length > 0 && h('p', { class: 'note' }, 'The middle card is only what happened to be true whenever you did it. It may matter. It may be a superstition.'),
    h('div', { class: 'row' },
      h('button', { class: 'main', onclick: () => sheet.close() }, 'So be it'),
      h('button', { onclick: () => edit(made) }, 'Rewrite it'))));
  refresh();
}

function open(title: string, body: HTMLElement) {
  sheet.replaceChildren(
    h('div', { class: 'head' }, h('h2', {}, title), h('button', { 'aria-label': 'Close', onclick: () => sheet.close() }, '×')), body);
  sheet.setAttribute('aria-label', title);
  if (!sheet.open) sheet.showModal();
  sheet.scrollTop = 0;
}

function showHabits() {
  open('Habits', habitList(game, session, () => { showHabits(); refresh(); }, edit));
}

function edit(habit: HabitDraft, mark = -1) {
  open('Rewriting', editor(game, session, habit, mark, () => { showHabits(); refresh(); }));
}

function tellStory(story: Story): HTMLElement {
  const { life } = session;
  const best = moments(story);
  const counts = Object.entries(story.counts).filter(([, n]) => n > 1).sort((a, b) => b[1] - a[1]).flatMap(([key, n]) => {
    const dot = key.indexOf('.');
    const tale = game.pastimes.get(key.slice(0, dot))?.tales[key.slice(dot + 1)];
    if (tale?.many) return [`${n} ${tale.many}.`];
    return tale?.say[0]?.length === 0 ? [`“${tale.say[0]({})}” ${n} times.`] : [];
  }).slice(0, 4);
  return h('div', {},
    best.length === 0 && h('p', {}, 'Nothing happened. It took its time about it.'),
    ...best.map((tale) => {
      const habit = life.habits.find((x) => x.id === tale.h);
      return h('article', {},
        h('p', {}, sayTale(tale, game.pastimes)),
        h('p', { class: 'note' }, `${sayTime(tale.at - story.from)} in.`),
        habit && h('details', {},
          h('summary', {}, `Behind it: ${habit.name}`),
          cards(game, life, habit, tale.card),
          h('button', { onclick: () => edit(habit, tale.card) }, 'Rewrite it')));
    }),
    counts.length > 0 && h('p', { class: 'note' }, 'And, less memorably: ' + counts.join(' ')));
}

function showStory() {
  const { life } = session;
  open('Chronicle', h('div', {},
    h('h3', {}, 'Since you sat down'), tellStory(life.story),
    ...life.past.filter((s) => s.best.length > 0).slice(-5).reverse().flatMap((s) => [
      h('h3', {}, `${sayTime(life.now - s.to)} ago, over ${sayTime(s.to - s.from)}`), tellStory(s)])));
}

function welcomeBack() {
  if (session.away === 0) return;
  const away = session.away;
  session.away = 0;
  spoken = session.life.lately.at(-1);
  waiting.length = 0;
  open(`You were gone for ${sayTime(away)}`, tellStory(session.life.story));
}

function showLife() {
  const text = h('textarea', { 'aria-label': 'This life, as text', rows: 5, spellcheck: 'false' });
  text.value = btoa(unescape(encodeURIComponent(session.text())));
  const status = h('p', { class: 'note', role: 'status' }, 'This is your whole life. Keep a copy, or paste one from elsewhere.');
  const end = h('button', {
    onclick: () => {
      if (end.dataset.sure) {
        session.restart();
        location.reload();
      }
      end.dataset.sure = 'yes';
      end.textContent = 'Really forget everything';
    },
  }, 'Start from nothing');
  open('This life', h('div', {}, text, status, h('div', { class: 'row' },
    h('button', {
      onclick: async () => {
        text.select();
        await navigator.clipboard.writeText(text.value).catch(() => document.execCommand('copy'));
        status.textContent = 'Copied.';
      },
    }, 'Copy'),
    h('button', {
      onclick: () => {
        try {
          session.bring(decodeURIComponent(escape(atob(text.value.trim()))));
          location.reload();
        } catch {
          status.textContent = 'That is nobody’s life. Nothing was changed.';
        }
      },
    }, 'Live this one instead'),
    end)));
}

document.addEventListener('keydown', (e) => {
  if (sheet.open || e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement).matches('input, textarea, select')) return;
  const n = Number(e.key);
  if (n >= 1) bar.querySelectorAll<HTMLElement>('.deed > button:not(.never)')[n - 1]?.click();
});
for (const sign of ['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchmove'])
  addEventListener(sign, () => session.stir(), { passive: true });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) session.keep();
  else tick();
});
addEventListener('pagehide', () => session.keep());

function tick() {
  session.catchUp();
  refresh();
  welcomeBack();
}
function frame(ms: number) {
  instance?.draw(session.life, ms);
  requestAnimationFrame(frame);
}
if (session.trouble) open('Something is wrong with your past', h('p', {}, `${session.trouble} It has been set aside untouched, and this is a new life.`));
tick();
setInterval(() => { if (!document.hidden) tick(); }, 500);
setInterval(() => { if (!document.hidden) session.keep(); }, 10_000);
requestAnimationFrame(frame);
