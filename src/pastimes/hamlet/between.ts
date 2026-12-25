import type { Args, Ctx, DeedSpec, TaleSpec } from '../../core/types.ts';
import { breadIn, elsewhere, find, grown, hamlet, isAble, isHeld, kin, mayStand, midway, MOST, nobody, PLACE_SAY, rooted, saved, sayWho, spelt, suits, TRAIT_SAY, who as whoIs, WHO, whoCan, YEAR, type Hamlet, type Person, type Place, type Trait } from './rules.ts';
import type { Remedy } from './short.ts';
import { seesTo } from './plight.ts';
import { inDays } from './since.ts';
import { nears } from './signs.ts';
import { either, has, tell } from './tongue.ts';

/**
 * What two people have between them who do not go home together, and what a hand can do about it. Where a village of a first life falls by half there is mostly bread for a child, and among those who go home alone are several couples that have only never met, or are busy with a grudge.
 */

/** An evening of holding the candle for two is dull, and every further one within the same year is duller. */
const [DULL, DULLER] = [10, 5];
/** So many days it takes two who have been put side by side for it. */
const NEAR = 2;
/** Whoever has no more days than that is not named by the page: it would be over before it had begun. */
const [SOON, LATE] = [5, 9];

/** Evenings with a candle: how many there were in which year, and those of a couple who have a child as soon as there is bread for one. */
export interface Courts { year: number; n: number; wait: number[] }
const held = (s: Hamlet): number => (s.courts?.year === Math.floor(s.day / YEAR) ? s.courts.n : 0);
export const sitting = (s: Hamlet): number => DULL + DULLER * held(s);

/** Whoever goes home with nobody, and could. */
export const single = (s: Hamlet, p: Person): boolean => p.love === 0 && grown(s, p) && p.trait !== 'goat' && p.name !== s.soul && p.wish !== 'edge' && p.at !== 'edge' && !elsewhere(s, p);
/** Whether they would take to each other, whatever is between them today. */
export const would = (s: Hamlet, a: Person, b: Person): boolean => a !== b && single(s, a) && single(s, b) && !kin(a, b) && suits(a, b);
const left = (s: Hamlet, p: Person): number => p.till - s.day;
/** Whether they have been put beside each other for it, and it is only a matter of days. */
const meant = (a: Person, b: Person): boolean => a.at === b.at && a.hate === 0 && b.hate === 0 && (a.beside === b.id || b.beside === a.id);
/** Two who have been put beside each other, and it is only a matter of days. */
export const courting = (s: Hamlet): readonly [Person, Person] | undefined => { for (const p of s.people) { const other = p.beside === undefined ? undefined : find(s, p.beside); if (other && p.love === 0 && meant(p, other)) return [p, other]; } return undefined; };
const underway = (s: Hamlet, p: Person): boolean => s.people.some((x) => x !== p && meant(p, x));
/** How much time two of them have for it. A grudge weighs as much as some days. */
const worth = (s: Hamlet, a: Person, b: Person): number => Math.min(left(s, a), left(s, b)) - 4 * Number(a.hate !== 0 || b.hate !== 0);
/** Whom somebody would take to: whoever has the most time for it, and rather nobody who is busy with a grudge. */
export function partner(s: Hamlet, p: Person, least = 0): Person | undefined {
  if (!single(s, p)) return undefined;
  let best: Person | undefined;
  for (const x of s.people) if (would(s, p, x) && left(s, x) > least && (meant(p, x) || !underway(s, x)) && (!best || worth(s, p, x) > worth(s, p, best))) best = x;
  return best;
}
/** Beside whom it would be of use to put them today: nobody comes to it while either is busy with a grudge. */
export const beside = (s: Hamlet, p: Person): Person | undefined => { const x = partner(s, p); return x && p.hate === 0 && x.hate === 0 ? x : undefined; };
/** The two for whom it would be most worth it. */
export function pair(s: Hamlet): [Person, Person] | undefined {
  let best: [Person, Person] | undefined;
  for (const a of s.people) {
    const b = left(s, a) > SOON && !underway(s, a) ? partner(s, a, SOON) : undefined;
    if (b && (!best || worth(s, a, b) > worth(s, ...best))) best = [a, b];
  }
  return best;
}
/** Whether it is couples that they lack: there is bread for a child today and room for one, and two of them have nobody. */
export const lonely = (s: Hamlet, light = 700): [Person, Person] | undefined => (s.day >= YEAR && s.people.length < MOST && s.hunger.why !== 'mouths' && breadIn(s, light) === 0 ? pair(s) : undefined);

/** What keeps somebody from opening their mouth. */
const SHY: Record<Trait, (a: string, b: string) => string> = {
  looks: (a, b) => `${a} looks up whenever ${b} comes in, and down again.`,
  thrifty: (a, b) => `${a} has been saving up something to say to ${b}, and does not want to waste it.`,
  counts: (a, b) => `${a} has worked out how likely ${b} is to say yes, and is checking it once more.`,
  afraid: (a, b) => `${a} would go over to ${b}’s, if it were not dark on the way.`,
  hungry: (a, b) => `${a} has set out twice with a loaf for ${b}, and has eaten it on the way.`,
  gentle: (a, b) => `${a} has not wanted to disturb ${b}. That has been going on for a while.`,
  sings: (a, b) => `${a} has a song about ${b}, and stops whenever ${b} comes near.`,
  why: (a, b) => `${a} has asked everybody why ${b} never says anything. Everybody but ${b}.`,
  tells: (a, b) => `${a} has told everybody. Only ${b} has not heard about it.`,
  restless: (a, b) => `${a} walks past ${b}’s door every evening, and is past it before anything can be said.`,
  stubborn: (a, b) => `${a} is not going to be the first to say anything to ${b}.`,
  goat: () => '',
};
const ats = (p: Person): string => (p.at === '' ? 'by the doors' : `at ${PLACE_SAY[p.at]}`);
/** What stands between two people, for whoever asks: what they are like, and what keeps them apart today. */
export function between(s: Hamlet, a: Person, b: Person): string {
  if (a.love === b.id) return `${a.name} and ${b.name} go home together already.`;
  for (const p of [a, b]) {
    const other = find(s, p.love);
    if (other) return `${p.name} goes home with ${other.name}, and is not looking round.`;
    if (p.trait === 'goat') return 'The goat has views on this as well, and nobody has asked for them.';
    if (!grown(s, p)) return `${p.name} is still a child.`;
    if (!single(s, p)) return p.at === 'edge' ? `${p.name} has gone to the Edge, and nothing can be said to them until they are back.` : `${p.name} has something else to wait for.`;
  }
  if (kin(a, b)) return `${a.name} and ${b.name} are of one family. They know each other quite well enough.`;
  const say = TRAIT_SAY[a.trait];
  if (!suits(a, b)) return `${a.name} ${say}, and ${b.name} ${a.trait === b.trait ? 'is just like that. Two of a kind' : `${TRAIT_SAY[b.trait]}. Those two`} would have fallen out by the evening.${s.asks.ever ? ' It would be otherwise if one of them had been told about somebody else, and took after them.' : ''}`;
  const [foe, other] = [find(s, a.hate), find(s, b.hate)];
  const busy = (p: Person, x: Person) => `${p.name} is busy not speaking to ${x.name}`;
  const now = meant(a, b) ? 'They have been put beside each other, and it can only be a day or two.' : foe === b ? 'They are not speaking, and it was not even they who began it.' : foe && other ? `Besides, ${busy(a, foe)}, and ${busy(b, other)}. That takes up the evenings.`
    : foe || other ? `Besides, ${foe ? busy(a, foe) : busy(b, other!)}, and that takes up the evenings.` : a.at === b.at ? `They stand beside each other ${ats(a)} every day.` : `${a.name} is ${ats(a)} all day, and ${b.name} ${ats(b)}.`;
  const old = [a, b].find((p) => left(s, p) <= LATE);
  return `${SHY[a.trait](a.name, b.name)} ${now}${old ? ` ${old.name} has not long left for it.` : ''}`;
}
/** When there would be a child. It is said before anybody pays for it. */
function childAt(s: Hamlet, light: number): string {
  if (s.people.length >= MOST) return `There are ${spelt(MOST)} of them, so a child waits until there is room.`;
  if (s.hunger.why === 'mouths') return 'You had said that there are too many of them, so a child waits until a bowl is over.';
  // Today they have eaten already, and from tomorrow on there is one child a day for those who had a candle.
  const [days, before] = [breadIn(s, light, 1), s.courts?.wait.length ?? 0];
  return days === undefined ? 'There is no bread for a child in sight, so it would wait.' : days > 1 ? `A child waits for bread, for ${inDays(days + before)} or so.`
    : before > 0 ? `There is bread for a child, and others who come first: it would be there in ${inDays(1 + before)} or so.` : 'There is bread for a child, and if nothing comes between there is one tomorrow.';
}
/** Which of the two could go and stand beside the other: rather not whoever digs, nor whoever a hand has just put somewhere. */
function mover(s: Hamlet, a: Person, b: Person): [Person, Person] | undefined {
  const can = ([p, to]: readonly [Person, Person]) => to.at !== '' && isAble(s, p) && isAble(s, to) && !rooted(p) && p.hate === 0 && to.hate === 0 && mayStand(s, p, to.at as Place);
  const missed = ([p]: readonly [Person, Person]) => Number(p.at === 'field') + 2 * Number(isHeld(s, p));
  return ([[a, b], [b, a]] as [Person, Person][]).filter(can).sort((x, y) => missed(x) - missed(y))[0];
}
/** Two others who could be put beside each other today, with nothing else between them: those who have the most time. */
function others(s: Hamlet, a: Person, b: Person): [Person, Person] | undefined {
  const all = s.people.filter((p) => single(s, p) && p.hate === 0 && left(s, p) > SOON && !underway(s, p));
  const pairs = all.flatMap((p, i) => all.slice(i + 1).filter((q) => !(p === a || p === b) || !(q === a || q === b)).filter((q) => would(s, p, q) && mover(s, p, q)).map((q): [Person, Person] => [p, q]));
  return pairs.sort((x, y) => worth(s, ...y) - worth(s, ...x))[0];
}
/** What a hand can do about it, for two who would take to each other. A key that is no deed (`two`) only asks about two others. */
export function ways(s: Hamlet, a: Person, b: Person, light: number, ennui: number): Remedy[] {
  if (!would(s, a, b) || meant(a, b)) return [];
  const [n, go] = [sitting(s), mover(s, a, b)];
  // Nobody pays for an evening without knowing that there will hardly be another one.
  const soon = [a, b].filter((p) => nears(s, p)).map((p) => ` ${p.name} ${nears(s, p)}.`).join('');
  const all: Remedy[] = [
    { key: 'candle', args: { who: `p${a.id}`, with: `p${b.id}` }, say: `hold the candle for ${a.name} and ${b.name} (${n} ennui${ennui < n ? `, and you have ${ennui}` : ''})`, guess: `You would be the third one, all evening. They go home together tonight. ${childAt(s, light)}${soon}`, ...(soon && { cost: soon.trim() }) },
    ...(go ? [{ key: 'put', args: { who: `p${go[0].id}`, to: `@by-p${go[1].id}` }, say: `put ${go[0].name} beside ${go[1].name}`, guess: `It costs nothing, and takes them ${spelt(NEAR)} days. ${go[0].at === '' ? '' : `${go[0].name} leaves ${PLACE_SAY[go[0].at]} for it.`}`.trim(), cost: `${spelt(NEAR).replace(/^./, (x) => x.toUpperCase())} days.${go[0].at === '' ? '' : ` ${go[0].name} leaves ${PLACE_SAY[go[0].at]} for it.`}` }] : []),
    ...((a.hate !== 0 || b.hate !== 0) && hamlet.deeds.feast!.can(s, {}, {} as Ctx) ? [{ key: 'feast', args: {}, say: 'call a feast', guess: 'It takes 20 sacks, and ends every grudge. The rest is up to them.', cost: '20 sacks.' }] : []),
  ];
  const else_ = all.length < 2 ? others(s, a, b) : undefined;
  return else_ ? [...all, { key: 'two', args: { who: `p${else_[0].id}`, with: `p${else_[1].id}` }, say: `look at ${else_[0].name} and ${else_[1].name}`, guess: 'Those two could be put beside each other, and it would cost nothing.' }] : all;
}

/** They go home together from now on, whoever else they were busy with. */
export function couple(s: Hamlet, a: Person, b: Person): void {
  for (const p of [a, b]) {
    const foe = find(s, p.hate);
    if (foe?.hate === p.id) foe.hate = 0;
    p.hate = 0;
    delete p.beside;
  }
  [a.love, b.love] = [b.id, a.id];
}
/** They have come to it by standing beside each other. Whoever has put them there hears of it. */
function comeTo(s: Hamlet, ctx: Ctx, a: Person, b: Person): void {
  couple(s, a, b);
  tell(s, ctx, 'beside-love', a.by === 0 || b.by === 0 ? 12 : 4, { a: a.name, b: b.name, ta: a.trait, tb: b.trait, at: PLACE_SAY[a.at as Place] });
}
/** Whether two who have just met have been put there for it, or for somebody else: then they have no eyes for each other, to like or to dislike. */
export function meets(s: Hamlet, ctx: Ctx, a: Person, b: Person): boolean {
  if (meant(a, b)) comeTo(s, ctx, a, b);
  return a.love === b.id || underway(s, a) || underway(s, b);
}
/** Those who have been put beside each other for it come to it, and those who had a candle have their child. `birth` is asked for one at a time. */
export function courts(s: Hamlet, ctx: Ctx, fed: () => boolean, birth: (a: Person, b: Person) => void): void {
  for (const p of s.people) {
    if (p.beside === undefined) continue;
    const other = find(s, p.beside);
    if (!other || other.at !== p.at || !would(s, p, other)) delete p.beside;
    else if (s.day - p.since >= NEAR && p.hate === 0 && other.hate === 0) comeTo(s, ctx, p, other);
  }
  if (!s.courts || s.courts.wait.length === 0) return;
  s.courts.wait = s.courts.wait.filter((id) => find(s, find(s, id)?.love ?? 0));
  const [first] = s.courts.wait;
  if (first === undefined || !fed()) return;
  s.courts.wait.shift();
  const a = find(s, first)!;
  birth(a, find(s, a.love)!);
}

const said = (id = ''): number => Number(id.slice(1));
/** Whom it is about. Only a hand says with whom: a habit that has been made of that finds somebody each time. */
const both = (s: Hamlet, args: Args, ctx: Ctx) => { const a = whoIs(s, args.who ?? '', ctx); return { a, b: a && (args.with && ctx.habit === 0 ? find(s, said(args.with)) : partner(s, a)) }; };
/** What the page asks for a hand of: that they are fewer, or that nobody has a child. */
const wanted = (s: Hamlet): boolean => s.day >= YEAR && (s.short.heads || (s.people.length * 4 <= s.most.n * 3 && lonely(s) !== undefined));
export const betweenDeeds: Readonly<Record<string, DeedSpec<Hamlet>>> = {
  candle: {
    say: 'hold the candle for {who}', chore: 'holding the candle for two people', answers: 'ebb', about: ['purse', 'cradle', 'people'],
    comes: () => ['born'],
    called: ({ who = '' }) => `hold the candle for ${who.startsWith('@') ? sayWho(who) : 'two of them'}`,
    starts: (signal = ''): Args => ({ who: ['grown', 'quarrel', 'wish'].includes(signal) ? '@it' : '@youngest' }),
    needs: (s, ctx) => s.day >= YEAR && ctx.ennui >= sitting(s),
    slots: [{ name: 'who', options: (s, forHabit) => (forHabit ? whoCan(s) : wanted(s) ? s.people.filter((p) => partner(s, p)).map((p) => ({ value: `p${p.id}`, say: p.name })) : []) }],
    fits(s, args, ctx) {
      const p = whoIs(s, args.who ?? '', ctx);
      return p ? [...Object.keys(WHO).filter((k) => WHO[k]!.pick(s, ctx) === p).map((k) => `who=${k}`), `who=@is-${p.trait}`] : [];
    },
    costs: (s) => `${sitting(s)} ennui, and ${DULLER} more each time within a year`,
    can(s, args, ctx) {
      if (s.day < YEAR || ctx.habit < 0 || ctx.ennui < sitting(s) + (ctx.habit === 0 ? 0 : saved(s, ctx).n)) return false;
      const { a, b } = both(s, args, ctx);
      return !!a && !!b && would(s, a, b);
    },
    because(s, args, ctx) {
      const { a, b } = both(s, args, ctx);
      if (!a) return nobody(s, args.who ?? '', ctx);
      if (a.love !== 0) return `${midway(a)} had somebody to go home with already`;
      if (!b || !would(s, a, b)) return `there was nobody whom ${midway(a)} would have taken to`;
      return ctx.ennui < sitting(s) ? `it takes ${sitting(s)} ennui to be the third one all evening, and there was less than that` : `what there was had been put by for ${saved(s, ctx).say}`;
    },
    touches(s, args, ctx) {
      const { a, b } = both(s, args, ctx);
      return a && b ? [{ what: `p${a.id}`, say: `held the candle for them and ${b.name}` }, { what: `p${b.id}`, say: `held the candle for them and ${a.name}` }] : [];
    },
    act(s, args, ctx) {
      const { a, b } = both(s, args, ctx) as { a: Person; b: Person };
      ctx.spend(sitting(s), `to hold the candle for ${a.name} and ${b.name}`);
      if (ctx.habit === 0) s.hand = ctx.now;
      const [own, foe] = [a.hate === b.id, find(s, a.hate) ?? find(s, b.hate)];
      const busy = foe && (foe.id === a.hate ? a : b);
      s.courts = { year: Math.floor(s.day / YEAR), n: held(s) + 1, wait: [...(s.courts?.wait ?? []), a.id] };
      couple(s, a, b);
      if (ctx.habit === 0) seesTo(s, ctx.world('light', 700));
      ctx.first('rule', 'candle');
      tell(s, ctx, 'candle', 12, { a: a.name, b: b.name, ta: a.trait, tb: b.trait, ...(own ? { feud: 1 } : busy && { foe: foe.name, busy: busy.name, calm: busy === a ? b.name : a.name }), ...(s.courts.n > 1 && { again: 1 }) });
      return true;
    },
  },
};

export const betweenTales: Readonly<Record<string, TaleSpec<Hamlet>>> = {
  candle: { many: 'evenings of being the third one', say: [
    (d) => `You have held the candle for ${d.a} and ${d.b}. They talked about the weather until it was a finger shorter, and then about something else. Nobody has said a word to you, and that is how one can tell.`,
    (d) => `${d.a} and ${d.b} have sat in your light all evening. Late in the night ${d.b} asked whether you were still there. It was meant kindly.`,
    (d) => `An evening with ${d.a} and ${d.b}, and you were the third. You have looked at the wall, and at the ceiling, and at the wall. They have gone home the same way.`,
    has('feud', (d) => `${d.a} and ${d.b} were not speaking when you sat down with the candle, and they were not speaking when it had burnt low. By then it was a different sort of not speaking.`),
    has('foe', (d) => `${d.busy} had come to talk about ${d.foe}, and did, for an hour. ${d.calm} listened, and you held the candle. Then ${d.busy} could not remember what it was that ${d.foe} had done.`),
    has('again', (d) => `Another evening with a candle, this time for ${d.a} and ${d.b}. You know by now where one looks. They have not noticed when you left.`),
    either('thrifty', (x, y) => `${x} had saved up a sentence for ${y}, and has said it tonight, in your light. It was “Good evening”. ${y} has asked for it again.`),
    either('counts', (x, y) => `You have held the candle for ${x} and ${y}. ${x} had counted on being home by nine, and has lost count.`),
    either('afraid', (x, y) => `Since it was you who held the light, ${x} dared to come. ${y} is afraid of nothing, and held on to ${x}’s sleeve all the way home.`),
    either('hungry', (x, y) => `${x} has set out for ${y}’s with a loaf, and this time it got there. You have held the candle over the crumbs.`),
    either('gentle', (x, y) => `${x} had not wanted to disturb ${y}. You have disturbed both of them, with a candle, for a whole evening, and they have thanked you separately.`),
    either('sings', (x, y) => `${x} has sung it to the end, with ${y} sitting there and you holding the light. It has nine verses. ${y} liked the seventh.`),
    either('why', (x, y) => `“Why,” said ${x}, with the candle between them, “do you never say anything?” ${y} said that nobody had ever let them finish. That took until midnight.`),
    either('tells', (x, y) => `${x} had told everybody but ${y}. Tonight, in your light, ${x} has told ${y}. The whole village has acted surprised.`),
    either('restless', (x, y) => `${x} was about to leave eleven times. You held the candle, and ${y} held the door shut. In the end they went out of it together.`),
    either('stubborn', (x, y) => `${x} was not going to be the first to say it. You held the candle until it hurt. Then ${y} said it, and ${x} said that that was all that had been wanted.`),
  ] },
  beside: { many: 'people who were put beside somebody', say: [
    (d) => `${d.who} has been put beside ${d.with}. Nobody has said what for. Both of them are working very hard, and looking the other way.`,
    (d) => `${d.who} is ${d.at} now, next to ${d.with}. The others have found something to do further off.`,
    (d) => `They have made room for ${d.who} beside ${d.with}. “What a chance,” says everybody, one after the other.`,
    (d) => `${d.who} was told to stand beside ${d.with}, and has combed their hair for it.`,
  ] },
  'beside-love': { many: 'couples who had only been standing in the wrong places', say: [
    (d) => `A day or two of standing side by side at ${d.at}, and that was all it took. ${d.a} and ${d.b} go home together, and say that it was their own idea.`,
    (d) => `${d.a} has handed ${d.b} a tool that ${d.b} was holding already. They have both kept hold of it. That is settled, then.`,
    (d) => `${d.a} and ${d.b} have found out that they have lived two doors apart all their lives. They think that it is a sign. It was you.`,
    either('tells', (x, y) => `${x} and ${y} are a couple. One has it from ${x}, who has it from ${x}.`),
    either('counts', (x, y) => `Since yesterday ${x} has counted everything in twos. ${y} has noticed.`),
  ] },
};
