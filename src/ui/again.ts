import { again, firstWrong, judge, LOOKS, onAverage, parting, type Night } from '../core/again.ts';
import { quoted, sayTale } from '../core/chronicle.ts';
import type { Game } from '../core/game.ts';
import { livedWith } from '../core/habits.ts';
import type { Habit, Life } from '../core/types.ts';
import { h } from './dom.ts';
import type { Session } from './session.ts';
import { Reasons } from './why.ts';
import { capital, nameIn, sayDo, sayIf, sayTime } from './words.ts';

/** Milliseconds of each frame that may go into living. */
export const BUDGET = 12;

/** Nights lived so far of one absence, by what they were lived with, so that each is worked out once. */
const lived = new WeakMap<Life, Map<string, Night>>();
const KEPT = 6;
/** What kept the habits of a night from doing any good, where somebody was listening. */
const reasons = new WeakMap<Night, Reasons>();

export interface Trial {
  habits: readonly Habit[];
  /** What it is held against, if not the night that was. */
  before?: readonly Habit[] | undefined;
  /** The pastime it is mostly about. */
  p: string;
  /** What the two that are held against each other are called. */
  names?: [string, string];
  /** What there is to say about them, if not only which is better. */
  says?: (was: Night, night: Night) => string;
  /** The absence as it was, where that is known already. */
  was?: Night | undefined;
  /** `why` is what kept its habits from doing any good, unless the panel is brief. */
  then?: (night: Night, why?: Reasons) => void;
}

export interface Panel {
  el: HTMLElement;
  /** Whether it was worth it, in a line that belongs where it is always in sight. When `brief`, with the strips above it. */
  sum: HTMLElement;
  /** Lives the last absence again, and says how that went. */
  live(trial: Trial): void;
  /** Nobody wants to know any more. */
  stop(): void;
}

/** What of a night is drawn. */
export type Lived = Pick<Night, 'fared' | 'wrong'>;

/** Two nights under each other, a word beside each of them, and one where they part. `between` is what makes the difference. */
export function strips(between?: HTMLElement) {
  const row = () => ({ word: h('small'), canvas: h('canvas', { class: 'strip', 'aria-hidden': 'true' }) });
  const rows = [row(), row()] as const;
  const mark = h('i', {});
  const said = h('small', { class: 'parted' });
  return {
    el: h('div', { class: `strips${between ? ' apart' : ''}` }, ...rows.flatMap((r, i) => [i === 1 && between, r.word, r.canvas]), said, h('div', { class: 'at', 'aria-hidden': 'true' }, mark)),
    name(...words: [string, string]) { rows.forEach((r, i) => { r.word.textContent = words[i]!; }); },
    draw(nights: readonly Lived[], p: string) { rows.forEach((r, i) => draw(r.canvas, nights[i]!, p)); },
    /** `share` is how far into the night they part, if they do. */
    part(share: number | undefined, say = '') {
      mark.hidden = share === undefined;
      mark.style.left = `${(share ?? 0) * 100}%`;
      said.textContent = say;
      // The word stands beside the line, on the side where there is room for it.
      const right = (share ?? 0) > 0.5;
      said.style.cssText = share === undefined ? '' : right ? `text-align:right;padding-right:${(1 - share) * 100}%` : `padding-left:${share * 100}%`;
    },
  };
}

/**
 * The last absence as it was, as it was the last time it was lived again, and as it would be now. When `brief`, only the
 * two that are held against each other, small enough to stay in sight while cards are changed.
 */
export function panel(game: Game, session: Session, brief = false): Panel {
  const row = (label: string) => {
    const canvas = h('canvas', { class: 'strip', 'aria-hidden': 'true' });
    const how = h('span', { class: 'how' });
    return { canvas, how, el: h('div', {}, h('p', { class: 'night' }, h('span', {}, label), how), canvas) };
  };
  const [was, last, now] = [row('That night'), row('The last time'), row('This time')];
  const verdict = h('p', { role: 'status' });
  const line = h('p', { role: 'status' });
  const two = strips();
  const sum = h('div', { class: 'sum' }, brief && two.el, line);
  const tally = h('div', {});
  const hows = h('p', { class: 'note' });
  const parted = h('small', { class: 'parted' });
  const el = h('section', { class: 'again', 'aria-label': 'That night, again' }, ...(brief ? [] : [was.el, last.el, now.el, parted,
    h('p', { class: 'ends', 'aria-hidden': 'true' }, h('span', {}, 'you left'), h('span', {}, 'you came back'))]), verdict, brief && hows, tally);
  let turn = 0;

  function live({ habits, before, p, names, says: sentence, was: lately, then }: Trial) {
    const mine = ++turn;
    const [left, night] = [session.left, session.night()];
    if (!left || !night) return;
    const known = lived.get(left) ?? new Map<string, Night>();
    lived.set(left, known);
    if (lately) known.set(livedWith(left.habits), lately);
    const between = before && ![livedWith(left.habits), livedWith(habits)].includes(livedWith(before));
    last.el.hidden = !between;
    const shown = [{ row: was, with: left.habits }, ...(between ? [{ row: last, with: before }] : []), { row: now, with: habits }]
      .map((x) => ({ ...x, key: livedWith(x.with), night: undefined as Night | undefined }));
    const latest = shown.at(-1)!.key;
    const why = brief || (known.has(latest) && reasons.has(known.get(latest)!)) ? undefined : new Reasons(game, () => left);
    const living = new Map(shown.filter((x) => !known.has(x.key) || (why && x.key === latest)).map((x) => [x.key, again(game, left, x.with, night.to, x.key === latest ? why : undefined)]));
    el.classList.add('living');
    sum.classList.add('living');
    if (brief) two.name(...(names ?? [between ? 'as you had it' : 'as it was', 'like this'] as [string, string]));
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
      for (const x of shown) x.night = so.get(x.key)!;
      if (brief) two.draw(shown.slice(-2).map((x) => x.night!), p);
      else for (const x of shown) draw(x.row.canvas, x.night!, p);
      if (!done) return void requestAnimationFrame(frame);
      for (const key of living.keys()) known.set(key, so.get(key)!);
      if (why) reasons.set(known.get(latest)!, why);
      for (const key of [...known.keys()].slice(1)) if (known.size > KEPT && !shown.some((x) => x.key === key)) known.delete(key);
      el.classList.remove('living');
      sum.classList.remove('living');
      const nights = shown.map((x) => x.night!);
      // Two of them are drawn as the pastime went that decided between them, which may be another than the habit is for.
      const at = (brief && judge(nights.at(-2)!, nights.at(-1)!).p) || p;
      if (at !== p) two.draw(nights.slice(-2), at);
      const how = shown.map((x) => game.pastimes.get(at)?.fares?.say(onAverage(x.night!.fared[at] ?? [])) ?? '');
      shown.forEach((x, i) => { x.row.how.textContent = how[i]!; });
      const [a, b] = nights.slice(-2) as [Night, Night];
      const called = (names ?? ['before', 'now']).map(capital) as [string, string];
      const e = parting(a, b);
      const share = e && (e.at - a.from) / (a.to - a.from);
      const says = e ? `they part after ${sayTime(e.at - a.from)}` : 'the same night, to the second';
      if (brief) {
        two.part(share, says);
        const [then, so] = how.slice(-2) as [string, string];
        hows.textContent = then === so ? so : `${called[0]}: ${then} ${called[1]}: ${so}`;
      } else if (share !== undefined) for (const x of shown.slice(-2)) mark(x.row.canvas, share);
      parted.textContent = e ? `The bright line is where they part, after ${sayTime(e.at - a.from)}.` : '';
      verdict.textContent = quoted(sayDifference(game, session.life, a, b, new Map(habits.map((x) => [x.id, nameIn(game, session.life, x)])), called));
      line.textContent = sentence ? sentence(a, b) : sayVerdict(game, a, b);
      tally.replaceChildren(count(game, nights));
      then?.(b, reasons.get(b));
    };
    requestAnimationFrame(frame);
  }
  return { el, sum, live, stop: () => { turn += 1; } };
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
export function draw(canvas: HTMLCanvasElement, night: Lived, p: string) {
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

function mark(canvas: HTMLCanvasElement, at: number) {
  const { g, w, height } = brush(canvas);
  g.fillStyle = '#e8d9c3';
  g.fillRect(Math.min(w - 2, Math.round(at * w)), 0, 2, height);
}

/** Where the two nights parted, by which card, and what came of it. `ways` is what the two are called. */
export function sayDifference(game: Game, life: Life, a: Night, b: Night, names: ReadonlyMap<number, string>, [before, now] = ['Before', 'Now']): string {
  const e = parting(a, b);
  if (!e) {
    if (livedWith(a.habits) === livedWith(b.habits)) return 'The same night, to the second. You do nothing differently now.';
    const only = (x: Night, y: Night) => x.habits.filter((h) => !y.habits.some((z) => livedWith([h]) === livedWith([z]))).map((h) => h.id);
    const [gone, changed] = [only(a, b), only(b, a)];
    return `The same night, to the second. What you have changed ${b.calls.some((c) => changed.includes(c.h)) || a.calls.some((c) => gone.includes(c.h)) ? 'came up, and nothing came of it' : 'never came up'}.`;
  }
  const said: string[] = [`The same night for ${sayTime(e.at - a.from)}. Then ${game.pastimes.get(e.when.p)?.signals[e.when.key]?.say}.`];
  // One that no longer answers goes by the name it had when it did.
  const was = a.habits.find((x) => x.id === e.h);
  const then = was && life.habits.some((x) => x.id === was.id && x.name === was.name) ? nameIn(game, life, was) : was?.name;
  const name = `“${(e.how === 'held' ? then : names.get(e.h)) ?? 'A habit since forgotten'}”`;
  const card = e.card && `“${sayIf(game, e.card)}”`;
  // Whoever left it be did so on the night on which the other was not asked.
  const by = e.by !== undefined && `“${(e.how === 'freed' ? a : b).habits.filter((x) => x.id === e.by).map((x) => nameIn(game, life, x))[0] ?? 'a habit since forgotten'}”`;
  const does = (c: typeof e.before) => c && `“${sayDo(game, c, life.pastimes[c.p]?.s)}”`;
  if (e.how === 'freed')
    said.push(by ? `${before}, ${e.by === e.h ? 'it had left it be, and' : `${by} left it be, and`} ${name} was not asked. ${now} it answers.` : card ? `${before}, ${card} kept ${name} from answering. ${now} it answers.` : e.none ? `${before}, there was nobody and nothing for ${name}. ${now} there is.` : e.others ? `${now} ${name} answers as well.` : `${before}, that was all. ${now} ${name} answers.`);
  else if (e.how === 'held')
    said.push(by ? `${before}, ${name} answered. ${now} ${e.by === e.h ? 'it has left it be' : `${by} leaves it be`}, and nobody else is asked.` : card ? `${before}, ${name} answered. ${now} ${card} keeps it from answering.` : e.none ? `${before}, ${name} answered. ${now} there is nobody and nothing for it.` : `${before}, ${name} answered. ${now} it is not asked.`);
  else if (e.before && e.after) said.push(`${before}, it was ${does(e.before)}. ${now} it is ${does(e.after)}.`);
  else said.push(e.after ? `${now} it goes on to ${does(e.after)}.` : `${now} it leaves out ${does(e.before)}.`);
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
export function sayVerdict(game: Game, a: Night, b: Night): string {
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
