import type { Ctx, DeedSpec, TaleSpec } from '../../core/types.ts';
import { keptElsewhere } from '../gifts.ts';
import { DEEP, WIDE } from './fight.ts';
import type { Foe, Skirmish } from './rules.ts';
import { tell } from './tongue.ts';
import { BANNER_SAY, type Banner } from './words.ts';

/**
 * One of theirs is told about the player's life, from the beginning, and does not get up any more. So there is one fewer of that band, for as long as it takes. Then it is back, and has told the others, and somebody else would
 * like to hear it as well.
 */
export interface Listener {
  banner: Banner;
  foe: Foe;
  /** How many more visits of that band it sits out. */
  left: number;
}
const [LEAST, MORE, MOST] = [25, 5, 45];
/** Visits that it sits out. */
const SITS = 5;
/** Raids after which anybody has thought of it, once there are two bands to choose from. */
const FROM = 5;
/** The story is longer each time. */
export const telling = ({ bores }: Skirmish): number => Math.min(MOST, LEAST + MORE * bores);
const ready = (s: Skirmish): boolean => s.bores >= 0;
const sits = (s: Skirmish): Listener | undefined => (s.listens && s.listens.banner !== s.supper.friend ? s.listens : undefined);
/** The bands of which somebody could be made to sit down. */
export const listeners = (s: Skirmish): Banner[] => (ready(s) && !sits(s) && s.phase !== 'fight' ? s.clans.filter((c) => c.past && c.line.length > 1 && c.banner !== 'light' && c.banner !== 'match' && c.banner !== s.supper.friend).map((c) => c.banner) : []);
/** Which of them: the large one, if there is one, or whoever stands nearest. */
const whom = (line: readonly Foe[]): Foe => line.find((f) => f.large) ?? line.reduce((a, b) => (b.y > a.y ? b : a));

/** With somebody there, after each visit. */
export function occurs(s: Skirmish, ctx: Ctx): void {
  if (ready(s) || s.raids < FROM || s.clans.filter((c) => c.past && c.line.length > 1).length < 2) return;
  s.bores = 0;
  ctx.tell('bore', 12);
}
/** A band comes, and whoever sat by the wall may be with it again. `ours`: how many it has to do with. */
export function backAgain(s: Skirmish, ctx: Ctx, banner: Banner, ours: number): void {
  const it = sits(s);
  if (it?.banner !== banner || --it.left >= 0) return;
  s.listens = null;
  const clan = s.clans.find((c) => c.banner === banner)!;
  const free = (x: number, y: number) => !clan.line.some((f) => f.x === x && f.y === y);
  const put = (foe: Foe) => {
    const cell = [foe.y * WIDE + foe.x, 2, 7, 1, 3, 6, 8, 0, 4, 5, 9].find((c) => free(c % WIDE, Math.floor(c / WIDE)));
    if (cell !== undefined && Math.floor(cell / WIDE) < DEEP) clan.line = [...clan.line, { ...foe, x: cell % WIDE, y: Math.floor(cell / WIDE) }];
  };
  put(it.foe);
  const more = clan.line.length <= ours;
  if (more) put({ x: 2, y: 0, order: { ...it.foe.order }, read: it.foe.read });
  tell(s, ctx, 'bored-back', 14, { banner: BANNER_SAY[banner], ...(more && { more: 1 }) });
}

export const boreDeeds: Readonly<Record<string, DeedSpec<Skirmish>>> = {
  bore: {
    say: 'tell one of those with {of} about your life', chore: 'talking about yourself', answers: 'held', light: true, needs: ready,
    called: ({ of = '' }) => `tell one of ${of === '@it' ? 'those it is about' : `those with ${BANNER_SAY[of as Banner] ?? 'a banner'}`} about your life`,
    slots: [{ name: 'of', options: (s, forHabit) => (!ready(s) ? [] : [...(forHabit ? [{ value: '@it', say: 'the band it is about' }] : []), ...(forHabit ? s.clans.map((c) => c.banner).filter((b) => b !== 'light' && b !== 'match') : listeners(s)).map((value) => ({ value, say: BANNER_SAY[value] }))]) }],
    fits: (_, { of }, ctx) => (of === ctx.subject ? ['of=@it'] : []),
    costs: (s) => `${telling(s)} ennui`,
    can: (s, { of = '' }, ctx) => ready(s) && ctx.ennui >= telling(s) + (ctx.habit === 0 ? 0 : keptElsewhere(ctx)) && listeners(s).includes((of === '@it' ? ctx.subject : of) as Banner),
    because: (s, _, ctx) => (!ready(s) ? 'nobody had thought of that yet' : sits(s) ? 'one of them was sitting there already' : ctx.ennui < telling(s) ? `it takes ${telling(s)} ennui to tell all of it, and there was less than that`
      : s.phase === 'fight' ? 'they were in the middle of a fight' : listeners(s).length === 0 ? 'no band had anybody to spare for it' : 'there was only one of those, or none, or what there was had been put by'),
    comes: () => ['bored-back'],
    act(s, { of }, ctx) {
      const banner = (of === '@it' ? ctx.subject : of) as Banner;
      const clan = s.clans.find((c) => c.banner === banner)!;
      const foe = whom(clan.line);
      ctx.spend(telling(s), `to tell one of those with ${BANNER_SAY[banner]} about your life`);
      clan.line = clan.line.filter((f) => f !== foe);
      // Nor does it stand there when they go back to how they once stood.
      clan.easy = clan.easy.filter((f) => f.x !== foe.x || f.y !== foe.y).slice(0, clan.line.length);
      s.listens = { banner, foe: { ...foe }, left: SITS };
      s.bores += 1;
      ctx.first('rule', 'bored');
      tell(s, ctx, 'bored-down', 12, { banner: BANNER_SAY[banner], ...(foe.large && { large: 1 }) });
      return true;
    },
  },
};

export const boreTales: Readonly<Record<string, TaleSpec<Skirmish>>> = {
  bore: { say: [() => 'One of them has asked, on the way out, what you do here all day. You have told them. It took them until the door to get away. It has occurred to you that you had only got to your third birthday, and that there are some others.'] },
  'bored-down': { many: 'people who were told about your life', say: [
    (d) => `You have begun at the beginning. ${d.large ? 'The large one' : 'One of those'} with ${d.banner} has said “oh” four times, and then sat down. By the second century their eyes were open, and that was all. They will not be shoving anybody for a while.`,
    (d) => `“That reminds me,” you have said, to ${d.large ? 'the large one' : 'one of those'} with ${d.banner}. They are still sitting there. Somebody has put a blanket round them.`,
    (d) => `${d.large ? 'The large one' : 'One of those'} with ${d.banner} wanted to know the time. You have told them about time.`,
  ] },
  'bored-back': { bad: true, many: 'people who had heard all of it', say: [
    (d) => `Whoever had sat with you is with those with ${d.banner} again, and has told the others all of it, on the way.${d.more ? ' There is somebody new with them, who would like to hear it from the beginning.' : ' They are in a great hurry not to be told again.'}`,
    (d) => `The one who had listened to you is back, with ${d.banner}, and has a look in their eyes as if they had been alive for a very long time.${d.more ? ' They have brought a friend, since it is easier to bear for two.' : ''}`,
    (d) => `They have got as far as your four hundredth year, and have said that they have to go now, there is a raid.${d.more ? ' With ' : ' It is by those with '}${d.banner}${d.more ? ' there is one more than there was, who has heard that you tell stories' : ''}.`,
  ] },
};
