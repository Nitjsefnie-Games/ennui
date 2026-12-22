import { again, firstWrong, judge, LOOKS, onAverage, parting, type Night } from '../core/again.ts';
import { sayTale } from '../core/chronicle.ts';
import type { Game } from '../core/game.ts';
import { livedWith } from '../core/habits.ts';
import type { Habit, Life } from '../core/types.ts';
import { h } from './dom.ts';
import type { Session } from './session.ts';
import { capital, sayDo, sayIf, sayTime } from './words.ts';

/** Milliseconds of each frame that may go into living. */
export const BUDGET = 12;

/** Nights lived so far of one absence, by what they were lived with, so that each is worked out once. */
const lived = new WeakMap<Life, Map<string, Night>>();
const KEPT = 6;

export interface Trial {
  habits: readonly Habit[];
  /** What it is held against, if not the night that was. */
  before?: readonly Habit[] | undefined;
  /** The pastime it is mostly about. */
  p: string;
  then?: (night: Night) => void;
}

export interface Panel {
  el: HTMLElement;
  /** Whether it was worth it, in a line that belongs where it is always in sight. */
  sum: HTMLElement;
  /** Lives the last absence again, and says how that went. */
  live(trial: Trial): void;
}

/** The last absence as it was, as it was the last time it was lived again, and as it would be now. */
export function panel(game: Game, session: Session): Panel {
  const row = (label: string) => {
    const canvas = h('canvas', { class: 'strip', 'aria-hidden': 'true' });
    const how = h('span', { class: 'how' });
    return { canvas, how, el: h('div', {}, h('p', { class: 'night' }, h('span', {}, label), how), canvas) };
  };
  const [was, last, now] = [row('That night'), row('The last time'), row('This time')];
  const verdict = h('p', { role: 'status' });
  const sum = h('p', { class: 'sum', role: 'status' });
  const tally = h('div', {});
  const el = h('section', { class: 'again', 'aria-label': 'That night, again' }, was.el, last.el, now.el,
    h('p', { class: 'ends', 'aria-hidden': 'true' }, h('span', {}, 'you left'), h('span', {}, 'you came back')), verdict, tally);
  let turn = 0;

  function live({ habits, before, p, then }: Trial) {
    const mine = ++turn;
    const [left, night] = [session.left, session.night()];
    if (!left || !night) return;
    const known = lived.get(left) ?? new Map<string, Night>();
    lived.set(left, known);
    const between = before && ![livedWith(left.habits), livedWith(habits)].includes(livedWith(before));
    last.el.hidden = !between;
    const shown = [{ row: was, with: left.habits }, ...(between ? [{ row: last, with: before }] : []), { row: now, with: habits }]
      .map((x) => ({ ...x, key: livedWith(x.with), night: undefined as Night | undefined }));
    const living = new Map(shown.filter((x) => !known.has(x.key)).map((x) => [x.key, again(game, left, x.with, night.to)]));
    el.classList.add('living');
    sum.classList.add('living');
    const frame = () => {
      if (mine !== turn || !el.isConnected) return;
      const until = performance.now() + BUDGET;
      const so = new Map(known);
      let done: boolean;
      do {
        done = true;
        for (const [key, nights] of living) {
          const next = nights.next();
          so.set(key, next.value);
          if (!next.done) done = false;
        }
      } while (!done && performance.now() < until);
      for (const x of shown) draw(x.row.canvas, (x.night = so.get(x.key)!), p);
      if (!done) return void requestAnimationFrame(frame);
      for (const key of living.keys()) known.set(key, so.get(key)!);
      for (const key of [...known.keys()].slice(1)) if (known.size > KEPT && !shown.some((x) => x.key === key)) known.delete(key);
      el.classList.remove('living');
      sum.classList.remove('living');
      const nights = shown.map((x) => x.night!);
      const fares = game.pastimes.get(p)?.fares;
      for (const x of shown) x.row.how.textContent = fares?.say(onAverage(x.night!.fared[p] ?? [])) ?? '';
      const [a, b] = nights.slice(-2) as [Night, Night];
      const parted = parting(a, b);
      if (parted) for (const x of shown.slice(-2)) line(x.row.canvas, (parted.at - a.from) / (a.to - a.from));
      verdict.textContent = sayDifference(game, session.life, a, b, new Map(habits.map((x) => [x.id, x.name])));
      sum.textContent = sayVerdict(game, a, b);
      tally.replaceChildren(count(game, nights));
      then?.(b);
    };
    requestAnimationFrame(frame);
  }
  return { el, sum, live };
}

function brush(canvas: HTMLCanvasElement) {
  const g = canvas.getContext('2d')!;
  const ratio = Math.min(devicePixelRatio || 1, 2);
  const [w, height] = [canvas.clientWidth, canvas.clientHeight];
  const [wide, high] = [Math.round(w * ratio), Math.round(height * ratio)];
  if (canvas.width !== wide) canvas.width = wide;
  if (canvas.height !== high) canvas.height = high;
  g.setTransform(ratio, 0, 0, ratio, 0, 0);
  return { g, w, height };
}

/** How it fared as light, and what went wrong as marks along the foot of it. */
export function draw(canvas: HTMLCanvasElement, night: Night, p: string) {
  const { g, w, height } = brush(canvas);
  g.clearRect(0, 0, w, height);
  const foot = 7;
  const step = w / LOOKS;
  for (let i = 0; i < LOOKS; i++) {
    const well = (night.fared[p]?.[i] ?? 0) / 1000;
    const tall = well * (height - foot - 2);
    g.fillStyle = `rgb(255 180 94 / ${0.25 + well * 0.75})`;
    g.fillRect(i * step, height - foot - tall, step + 0.5, tall);
    const n = night.wrong[p]?.[i] ?? 0;
    if (n === 0) continue;
    g.fillStyle = `rgb(224 92 62 / ${Math.min(1, 0.35 + n * 0.25)})`;
    g.fillRect(i * step, height - foot + 2, Math.max(2, step - 0.7), foot - 2);
  }
}

function line(canvas: HTMLCanvasElement, at: number) {
  const { g, w, height } = brush(canvas);
  g.fillStyle = '#e8d9c3';
  g.fillRect(Math.min(w - 2, Math.round(at * w)), 0, 2, height);
}

/** Where the two nights parted, by which card, and what came of it. */
function sayDifference(game: Game, life: Life, a: Night, b: Night, names: ReadonlyMap<number, string>): string {
  const e = parting(a, b);
  if (!e) {
    if (livedWith(a.habits) === livedWith(b.habits)) return 'The same night, to the second. You do nothing differently now.';
    const changed = b.habits.filter((x) => !a.habits.some((y) => livedWith([x]) === livedWith([y]))).map((x) => x.id);
    return `The same night, to the second. What you have changed ${b.calls.some((c) => changed.includes(c.h)) ? 'came up, and nothing came of it' : 'never came up'}.`;
  }
  const said: string[] = [`The same night for ${sayTime(e.at - a.from)}. Then ${game.pastimes.get(e.when.p)?.signals[e.when.key]?.say}.`];
  // One that no longer answers goes by the name it had when it did.
  const name = `“${(e.how === 'held' ? a.habits.find((x) => x.id === e.h)?.name : names.get(e.h)) ?? 'A habit since forgotten'}”`;
  const card = e.card && `“${sayIf(game, e.card)}”`;
  const does = (c: typeof e.before) => c && `“${sayDo(game, c, life.pastimes[c.p]?.s)}”`;
  if (e.how === 'freed')
    said.push(card ? `Before, ${card} kept ${name} from answering. Now it answers.` : e.others ? `Now ${name} answers as well.` : `Before, that was all. Now ${name} answers.`);
  else if (e.how === 'held')
    said.push(card ? `Before, ${name} answered. Now ${card} keeps it from answering.` : `Before, ${name} answered. Now it is not asked.`);
  else if (e.before && e.after) said.push(`Before, it was ${does(e.before)}. Now it is ${does(e.after)}.`);
  else said.push(e.after ? `Now it goes on to ${does(e.after)}.` : `Now it leaves out ${does(e.before)}.`);
  const wrong = firstWrong(a, b);
  if (wrong) {
    const at = sayTime(wrong.tale.at - a.from);
    const after = at === sayTime(e.at - a.from) ? 'Soon after' : `After ${at}`;
    const tale = `“${sayTale(wrong.tale, game.pastimes)}”`;
    said.push(wrong.again ? `${after}, something goes wrong that did not: ${tale}` : `${after}, something does not happen: ${tale}`);
  }
  return said.join(' ');
}

/** Whether it was worth it, and going by what. */
function sayVerdict(game: Game, a: Night, b: Night): string {
  if (!parting(a, b)) return '';
  const { better, mixed, p } = judge(a, b);
  if (better === 0) return 'By the morning it makes no difference.';
  const by = `This is the ${better > 0 ? 'better' : 'worse'} night, going by ${(p && game.pastimes.get(p)?.fares?.by) ?? 'what went wrong'}.`;
  return mixed ? `${by} ${better > 0 ? 'More goes wrong in it. There is more of it to go wrong.' : 'Less goes wrong in it. There is less left to go wrong.'}` : by;
}

/** What happened more or less often on the last of these nights than on the others, what goes wrong first. */
function count(game: Game, nights: readonly Night[]): HTMLElement | string {
  const kinds = [...new Set(nights.flatMap((n) => Object.keys(n.counts)))].flatMap((key) => {
    const tale = nights.findLast((n) => n.told[key])?.told[key];
    const times = nights.map((n) => n.counts[key] ?? 0);
    const by = Math.max(...times) - Math.min(...times);
    if (!tale || by === 0) return [];
    const spec = game.pastimes.get(tale.p)!.tales[tale.kind]!;
    return [{ times, by, bad: spec.bad === true, say: spec.many ? capital(spec.many) : sentence(spec.say[0]!(tale.d)) }];
  }).sort((p, q) => q.by - p.by);
  const rows = [...kinds.filter((k) => k.bad).slice(0, 3), ...kinds.filter((k) => !k.bad).slice(0, 2)];
  if (rows.length === 0) return '';
  const heads = nights.length === 3 ? ['then', 'last', 'now'] : ['then', 'now'];
  return h('table', { class: 'tally' },
    h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'How often'), ...heads.map((x) => h('th', { scope: 'col' }, x)))),
    h('tbody', {}, ...rows.map((r) => h('tr', { class: r.bad ? 'bad' : undefined },
      h('th', { scope: 'row' }, r.say, r.bad && h('span', { class: 'unseen' }, ' This went wrong.')), ...r.times.map((n) => h('td', {}, String(n)))))));
}

const sentence = (text: string) => /^.{12,}?[.?!](?=\s|$)/.exec(text)?.[0] ?? text;
