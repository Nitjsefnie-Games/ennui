import type { Beside, Lived, Tick } from '../../core/types.ts';
import { asked, effect, LONG, SPAN, STEP, type Blame, type Card } from './hour.ts';
import { refuses } from './own.ts';
import { nameOn } from './rules.ts';
import { SENSE } from './words.ts';

/** How it came to it: what a changed card did otherwise, what had become of the candle by then, and the card that gave way. One leads to the other, so a card that nobody has touched is never named first. */

export interface Chain {
  id: number;
  at: Tick;
  /** It said no, did nothing where it had done something since it waits for something else, or did something where it had not. `waits`: nobody does what it did, since it waits for something else now. */
  how: 'no' | 'left' | 'more' | 'waits';
  /** What it said no to, and what it saw. */
  key?: Blame['key'];
  saw?: number;
  /** What is otherwise by the time it matters: a number, with what it would have been, or that it has gone out. */
  what?: { key: 'wick' | 'wax'; by: Tick; now: number; was: number } | { key: 'out'; by: Tick };
  /** What gave way at last, unless that is the card itself. */
  gave?: Blame;
}

/** What differs by less than this is the same: no flame burns twice alike to the last grain. */
const ALIKE = 30;
/** What only follows from something that gave way. */
const FOLLOWS = ['out', 'empty', 'lent'];
const cardOf = (b: Blame) => Number(b.finger.split('.')[0]);
type Turn = Pick<Chain, 'id' | 'at' | 'how' | 'key' | 'saw'>;

/** `next` is the wall with the changed cards on it, `changed` which those are, and `why` what gave way (see `blame`). Nothing where that says of one of them already what it said no to. */
export function chainOf(was: Lived, night: Lived, wall: readonly Card[], next: readonly Card[], changed: readonly number[], why: readonly Blame[]): Chain | undefined {
  if (why.some((b) => changed.includes(cardOf(b)) && !FOLLOWS.includes(b.why))) return undefined;
  const hung = (all: readonly Card[], id: number) => all.find((c) => c.id === id)!;
  const { spans, outs: gone } = effect(was, night);
  const [longest] = spans.toSorted((a, b) => b[1] - b[0] - (a[1] - a[0]));
  const fails = longest && longest[1] - longest[0] >= LONG * STEP ? longest[0] : why.find((b) => b.why === 'out')?.at ?? gone[0];
  if (fails === undefined) return undefined;
  const main = why.find((b) => !FOLLOWS.includes(b.why)) ?? why[0];
  const waits = main?.why === 'nobody' && changed.find((id) => hung(wall, id).when.key === main.key && hung(next, id).when.key !== main.key);
  if (waits) return { id: waits, at: main.at, how: 'waits', gave: main };

  const at = (n: Lived, key: string, t: Tick) => n.seen![`ember.${key}`]![Math.max(0, Math.min(SPAN / STEP - 1, Math.floor(t / STEP)))];
  const differs = (t: Tick) => at(was, 'lit', t) !== at(night, 'lit', t) || (['wick', 'wax'] as const).some((k) => Math.abs((at(was, k, t) as number) - (at(night, k, t) as number)) > ALIKE);
  // Since when it has been another evening, without a break until it mattered.
  let since = fails - STEP;
  while (since > 0 && differs(since)) since -= STEP;
  const turns = changed.flatMap((id): Turn[] => {
    const [h, on] = [hung(wall, id), hung(next, id)];
    const noes = on.when.key === h.when.key ? asked(night, on).filter((saw) => refuses(on, saw) && !refuses(h, saw)) : [];
    if (noes.length > 0) return noes.map((saw) => { const { key } = on.ifs.find((c) => refuses({ ifs: [c] }, saw))!; return { id, at: saw.at, how: 'no', key, saw: saw[key as 'wick'] }; });
    const acts = (n: Lived) => n.calls.filter((c) => c.h === id && c.did.length > 0).map((c) => c.at - n.from);
    const [before, after] = [acts(was), acts(night)];
    return [...before.filter((t) => !after.includes(t)).map((t) => ({ id, at: t, how: 'left' as const })), ...after.filter((t) => !before.includes(t)).map((t) => ({ id, at: t, how: 'more' as const }))];
  }).filter((x) => x.at <= fails + 2 * STEP).sort((a, b) => a.at - b.at);
  // A hand that is missing just then is missed at once, whatever was otherwise before.
  const missing = turns.findLast((x) => x.at < fails && fails - x.at <= SOON && hung(wall, x.id).dos[0]?.key === 'shield');
  const turn = missing ?? turns.findLast((x) => x.at <= since + 2 * STEP) ?? turns[0];
  if (!turn) return undefined;

  const out = gone.find((t) => t >= turn.at);
  /** Whether that card would have said no then in any case: then it has nothing to do with it. */
  const always = (b: Blame) => { const c = wall.find((x) => x.id === cardOf(b)); return !!c && b.why === 'refused' && asked(was, c).some((saw) => saw.at === b.at && refuses(c, saw)); };
  const later = why.filter((b) => b.at > turn.at && b.why !== 'out' && !(b.why === 'nobody' && b.key === 'draught') && !always(b));
  const last = later.find((b) => !FOLLOWS.includes(b.why)) ?? later[0];
  // Of what gives way as it goes out nothing comes after that: it is told before it, or not at all.
  const atOnce = !!last && !FOLLOWS.includes(last.why) && out !== undefined && Math.abs(last.at - out) <= 2 * STEP;
  const gave = atOnce && out - turn.at <= SOON ? undefined : last;
  if (out !== undefined && out - turn.at <= SOON && (!gave || gave.at >= out)) return { ...turn, what: { key: 'out', by: out }, ...(gave && { gave }) };
  const by = gave?.at ?? fails;
  // What was there to be seen just before.
  const now = (key: 'wick' | 'wax') => ({ key, by, now: at(night, key, by - STEP) as number, was: at(was, key, by - STEP) as number });
  const isOther = (x: ReturnType<typeof now>) => Math.abs(x.now - x.was) > ALIKE;
  const [wick, wax] = [now('wick'), now('wax')];
  const wants = gave?.key === 'wick' ? wick : gave?.key === 'wax' || gave?.key === 'low' || gave?.why === 'empty' || gave?.why === 'drown' ? wax : undefined;
  const what: Chain['what'] = wants && isOther(wants) ? wants : gave && !atOnce && out !== undefined && out <= by ? { key: 'out', by: out } : [wax, wick].filter(isOther).sort((a, b) => Math.abs(b.now - b.was) - Math.abs(a.now - a.was))[0] ?? (out === undefined ? undefined : { key: 'out', by: out });
  return { ...turn, ...(what && { what }), ...(gave && !(atOnce && what?.key === 'out') && { gave }) };
}
/** Within so many seconds of what a card has not done it goes out for that. */
const SOON = 90;

export const clock = (t: number) => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
export const DRAUGHT = ['', 'a sigh', 'a gust', 'a gale'];
/** As it is written on the cards, and with a fraction where there is one. Never rounded up: what reads 3 is at least 3 tenths. */
export const tenths = (v: number) => String(Math.floor(v / 10) / 10);
export const inTenths = (v: number) => `${tenths(v)} tenth${tenths(v) === '1' ? '' : 's'}`;
export const valueSaid = (key: string, v: number) => (key === 'force' ? DRAUGHT[v] || 'nothing yet' : key === 'stale' ? `${v} breaths old` : `at ${inTenths(v)}`);
/** What it goes out of. */
export const WENT: Readonly<Record<string, string>> = { blown: ' in the draught', smothered: ' for want of air', starved: ' for want of tallow', drowned: ' in too much tallow', snipped: ' for want of wick' };
/** What a card does where it did not before. */
const MORE: Readonly<Record<string, string>> = { light: 'strikes a match', feed: 'feeds it', shield: 'puts a hand up', trim: 'trims the wick' };
/** What gives way at last, where nothing has to be told of the card. */
const THEN = {
  early: () => 'Then a hand goes up, and is gone when the draught arrives.', full: () => 'Then there is a hand round it already, and that lets go too soon.', air: () => 'Then there is no air left in the hand.',
  empty: () => 'Then a match is struck over an empty dish.', lent: () => 'Then it is to be lit again, and there is no match in the house.', late: () => 'Then it is fed, and that is not enough.',
  drown: () => 'Then there is more tallow in the dish than a flame can stand in.', out: () => 'Then it goes out.',
};
const lower = (x: string) => x[0]!.toLowerCase() + x.slice(1);

/** How it came to that, from the card that was changed on: what it did otherwise and what had come of it by then, and in a second sentence the card that gave way. */
export function sayChain(on: readonly Card[], night: Lived, x: Chain, changed: readonly number[], whose: string, say: Beside['say']): string[] {
  const its = nameOn(on, x.id, changed, whose);
  const comes = (key: string) => lower(say({ p: 'ember', key })).replace(/^when /, '');
  const goes = (t: number) => `it goes out${WENT[night.wrongs.find((w) => w.at - night.from >= t && w.at - night.from <= t + 2 * STEP && w.kind in WENT)?.kind ?? ''] ?? ''}`;
  if (x.how === 'waits') return [`${its} waits for something else now: at ${clock(x.at)} ${comes(x.gave!.key!)}, and nobody does anything.`];
  const { what, gave } = x;
  const did = x.how === 'no' ? `${SENSE[x.key!]} is ${valueSaid(x.key!, x.saw!)}, so ${lower(its)} says no` : `${lower(its)} ${x.how === 'left' ? 'waits for something else' : `${MORE[on.find((c) => c.id === x.id)!.dos[0]!.key]} where it did not before`}`;
  const then = !what ? '' : what.key === 'out' ? `, and ${clock(what.by) === clock(x.at) ? '' : `at ${clock(what.by)} `}${goes(what.by)}` : `, and by ${clock(what.by)} ${SENSE[what.key]} is at ${tenths(what.now)} and not at ${inTenths(what.was)}`;
  const last = (): string => {
    if (!gave) return !what || what.key === 'out' ? '' : `Then ${goes(what.by - STEP)}.`;
    const card = () => { const [id, i] = gave.finger.split('.').map(Number) as [number, number]; return `${lower(nameOn(on, id, changed, whose))} says: ${say(on.find((c) => c.id === id)!.ifs[i - 1]!)}`; };
    const known = what && what.key === gave.key && what.by === gave.at;
    return { ...THEN, refused: () => `Then ${comes(on.find((c) => c.id === Number(gave.finger.split('.')[0]))!.when.key)}${known ? '' : `, ${SENSE[gave.key!]} is ${valueSaid(gave.key!, gave.saw as number)}`}, and ${card()}.`, nobody: () => `Then ${comes(gave.key!)}, and nobody does anything.` }[gave.why]();
  };
  return [`At ${clock(x.at)} ${did}${then}.`, last()].filter(Boolean);
}
