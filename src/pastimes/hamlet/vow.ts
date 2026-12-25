import type { Ctx, TaleSpec } from '../../core/types.ts';
import { custom, isAble, lasting, PLACE_SAY, season, THIN_SKY, type Hamlet, type Person, type Place } from './rules.ts';
import { cap } from './tales.ts';
import { ALONE, has, is, tell } from './tongue.ts';

/** What the page says of the winter from autumn on holds unless something happens, and then it is said what has happened: for as long as it does, this is how things stood on the last day on which it did. */
export interface Vow {
  /** The grain was going to last. */
  holds: boolean;
  /** Who was there, and who brought in something to eat, and where. */
  all: number[];
  fed: { id: number; at: Place }[];
  /** Their sky was out. */
  dark: boolean;
  /** What has taken sacks since then: a feast, the post, a river. */
  took: string;
  /** What it was that broke it, until the snow goes. Completes “It would have lasted, but …”. */
  why: string;
}
export const noVow = (): Vow => ({ holds: false, all: [], fed: [], dark: false, took: '', why: '' });

/** Three in the Wood find enough for one. */
const feeds = (s: Hamlet, p: Person): boolean => (p.at === 'field' || p.at === 'wood') && isAble(s, p);
/** Sacks have gone for something, whoever has said so. */
export function took(s: Hamlet, what: string) {
  if (season(s.day) >= 2) s.vow.took = what;
}
/** What is otherwise than on the last day on which it was going to last: what has taken the most first. */
function broken(s: Hamlet, dark: boolean, light: number): { why: string; who?: string; at?: string; kind: string } | undefined {
  const { vow } = s;
  if (vow.took) return { why: vow.took, kind: 'took' };
  if (dark && !vow.dark) return { why: DARK, kind: 'dark' };
  const gone = vow.fed.filter(({ id, at }) => !s.people.some((p) => p.id === id && p.at === at && isAble(s, p)));
  // Somebody who has gone from the Wood to the Field has taken nothing from anybody, unless it would be more with them back there.
  const short = (as: Hamlet): number => lasting(as, 'grain', 0, light)?.short ?? 0;
  const now = short(s);
  const [left] = gone.flatMap(({ id, at }) => { const p = s.people.find((x) => x.id === id); return p ? [{ p, at, less: now - short({ ...s, people: s.people.map((x) => (x === p ? { ...p, at, hurt: 0, ill: 0, sulks: false } : x)) }) }] : []; }).filter((x) => x.less > 0).sort((a, b) => b.less - a.less);
  if (left) return { why: left.p.at === left.at ? DOWN(left.p) : AWAY(left.p, left.at), who: left.p.name, at: PLACE_SAY[left.at], kind: left.p.at === left.at ? 'down' : 'left' };
  const dead = s.dead.find((d) => gone.some((x) => x.id === d.id));
  if (gone.some((x) => !s.people.some((p) => p.id === x.id))) return { why: dead ? `${dead.name} has died` : 'somebody has died who brought something in', ...(dead && { who: dead.name }), kind: 'dead' };
  const more = s.people.find((x) => !vow.all.includes(x.id));
  return more && { why: `${more.name} has come, and eats as well`, who: more.name, kind: 'more' };
}
/** What has come between, where it was going to last yesterday and does not any more, or did not some days ago and does not since: nobody has to wait for the evening to read it. */
export function broke(s: Hamlet, light = 700): string {
  return (s.vow.why && since(s, light)) || (s.vow.holds && (lasting(s, 'grain', 0, light)?.short ?? 0) > 0 ? broken(s, out(s, light), light)?.why ?? '' : '');
}
const [AWAY, DOWN, DARK] = [(p: Person, at: Place) => `${p.name} is not at ${PLACE_SAY[at]} any more`, (p: Person) => `${p.name} cannot work`, 'their sky has gone out'];
/** What broke it as it is by now: somebody may be back there since, or well again, and the grain is as short as it was. */
function since(s: Hamlet, light: number): string {
  const { why } = s.vow;
  if (why === DARK && !out(s, light)) return 'their sky was out for a while';
  const p = s.people.find((x) => (x.at !== '' && why === AWAY(x, x.at)) || (why === DOWN(x) && isAble(s, x)));
  return !p ? why : why === DOWN(p) ? `${p.name} could not work for a while` : `${p.name} was not at ${PLACE_SAY[p.at as Place]} for a while`;
}
const out = (s: Hamlet, light: number): boolean => !custom(s, 'lantern') && light < THIN_SKY;
/** Looks once a day whether it will still last, and says to whoever is there what has come in between, once a winter. */
export function keeps(s: Hamlet, ctx: Ctx, lasts: ReturnType<typeof lasting>) {
  if (!lasts) {
    if (s.vow.holds || s.vow.why) s.vow = noVow();
    return;
  }
  const dark = out(s, ctx.world('light', 700));
  if (lasts.short === 0) {
    s.vow = { holds: true, all: s.people.map((p) => p.id), fed: s.people.filter((p) => feeds(s, p)).map((p) => ({ id: p.id, at: p.at as Place })), dark, took: '', why: '' };
    return;
  }
  if (!s.vow.holds) return;
  const it = broken(s, dark, ctx.world('light', 700));
  s.vow = { ...noVow(), why: it?.why ?? '' };
  if (it && ctx.now - ctx.here <= ALONE) tell(s, ctx, 'broke', 12, { why: it.why, kind: it.kind, ...(it.who && { who: it.who }), ...(it.at && { at: it.at }), ...(season(s.day) === 3 && { winter: 1 }) });
}

export const vowTales: Readonly<Record<string, TaleSpec<Hamlet>>> = {
  // By the time that somebody can read it they may be back there, or well again.
  broke: { so: (s, d) => s.vow.why !== '' && since(s, 0) === d.why, many: 'winters that were going to be long enough, and then were not', help: (s) => (s.vow.why ? 'field' : undefined), say: [
    (d) => `There was going to be grain until the snow goes. Now ${d.why}, and there is not.`,
    (d) => `They had done the sum, and it had come out. Then something happened that is not in a sum: ${d.why}. The grain does not last the winter any more.`,
    is('kind', 'took', (d) => `${cap(String(d.why))}. It was a good deal of grain, and the winter had been counting on it.`),
    is('kind', 'dead', (d) => `${cap(String(d.why))}, and the winter has got longer than the grain. It had been the other way about yesterday.`),
    is('kind', 'more', (d) => `The grain was going to last for all who were there. Now ${d.why}. Nobody has mentioned it to ${d.who}. They have only counted once more.`),
    is('kind', 'left', (d) => `It had been enough grain for the winter with ${d.who} at ${d.at}. ${d.who} is somewhere else now, and so is the end of the grain.`),
    has('winter', (d) => `The snow is here, and the grain was going to last as long as it does. Now ${d.why}. They have drawn a new line in the barn, further down.`),
  ] },
};
