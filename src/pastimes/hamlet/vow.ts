import type { Ctx, TaleSpec } from '../../core/types.ts';
import { lasting, isAble, season, THIN_SKY, type Hamlet, type Person } from './rules.ts';
import { cap } from './tales.ts';
import { ALONE, has, is, tell } from './tongue.ts';

/** What the page says of the winter from autumn on holds unless something happens, and then it is said what has happened: for as long as it does, this is how things stood on the last day on which it did. */
export interface Vow {
  /** The grain was going to last. */
  holds: boolean;
  /** Who was there, and who was fit to dig in the Field. */
  all: number[];
  dug: number[];
  /** Their sky was out. */
  dark: boolean;
  /** What has taken sacks since then: a feast, the post, a river. */
  took: string;
  /** What it was that broke it, until the snow goes. Completes “It would have lasted, but …”. */
  why: string;
}
export const noVow = (): Vow => ({ holds: false, all: [], dug: [], dark: false, took: '', why: '' });

const diggers = (s: Hamlet): Person[] => s.people.filter((p) => p.at === 'field' && isAble(s, p));
/** Sacks have gone for something, whoever has said so. */
export function took(s: Hamlet, what: string) {
  if (season(s.day) >= 2) s.vow.took = what;
}
/** What is otherwise than on the last day on which it was going to last: what has taken the most first. */
function broken(s: Hamlet, dark: boolean): { why: string; who?: string; kind: string } | undefined {
  const { vow } = s;
  if (vow.took) return { why: vow.took, kind: 'took' };
  if (dark && !vow.dark) return { why: 'their sky has gone out', kind: 'dark' };
  const gone = vow.dug.filter((id) => !diggers(s).some((p) => p.id === id));
  const p = s.people.find((x) => gone.includes(x.id));
  if (p) return { why: p.at === 'field' ? `${p.name} cannot work` : `${p.name} is not in the Field any more`, who: p.name, kind: p.at === 'field' ? 'down' : 'left' };
  const dead = s.just.day === s.day ? s.just.died[0] : undefined;
  if (gone.length > 0) return { why: dead ? `${dead.who} has died` : 'somebody has died who dug', ...(dead && { who: dead.who }), kind: 'dead' };
  const more = s.people.find((x) => !vow.all.includes(x.id));
  return more && { why: `${more.name} has come, and eats as well`, who: more.name, kind: 'more' };
}
/** Looks once a day whether it will still last, and says to whoever is there what has come in between, once a winter. */
export function keeps(s: Hamlet, ctx: Ctx) {
  const lasts = lasting(s, 'grain');
  if (!lasts) {
    if (s.vow.holds || s.vow.why) s.vow = noVow();
    return;
  }
  const dark = ctx.world('light', 700) < THIN_SKY;
  if (lasts.short === 0) {
    s.vow = { holds: true, all: s.people.map((p) => p.id), dug: diggers(s).map((p) => p.id), dark, took: '', why: '' };
    return;
  }
  if (!s.vow.holds) return;
  const it = broken(s, dark);
  s.vow = { ...noVow(), why: it?.why ?? '' };
  if (it && ctx.now - ctx.here <= ALONE) tell(s, ctx, 'broke', 12, { why: it.why, kind: it.kind, ...(it.who && { who: it.who }), ...(season(s.day) === 3 && { winter: 1 }) });
}

export const vowTales: Readonly<Record<string, TaleSpec<Hamlet>>> = {
  broke: { many: 'winters that were going to be long enough, and then were not', help: (s) => (s.vow.why ? 'field' : undefined), say: [
    (d) => `There was going to be grain until the snow goes. Now ${d.why}, and there is not.`,
    (d) => `They had done the sum, and it had come out. Then something happened that is not in a sum: ${d.why}. The grain does not last the winter any more.`,
    is('kind', 'took', (d) => `${cap(String(d.why))}. It was a good deal of grain, and the winter had been counting on it.`),
    is('kind', 'dead', (d) => `${cap(String(d.why))}, and the winter has got longer than the grain. It had been the other way about yesterday.`),
    is('kind', 'more', (d) => `The grain was going to last for all who were there. Now ${d.why}. Nobody has mentioned it to ${d.who}. They have only counted once more.`),
    is('kind', 'left', (d) => `It had been enough grain for the winter with ${d.who} in the Field. ${d.who} is somewhere else now, and so is the end of the grain.`),
    has('winter', (d) => `The snow is here, and the grain was going to last as long as it does. Now ${d.why}. They have drawn a new line in the barn, further down.`),
  ] },
};
