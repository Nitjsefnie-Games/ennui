import type { TaskSpec } from '../../core/types.ts';
import type { Hamlet } from './rules.ts';

/** Shares of a night, of a thousand. Over two saves a village comes to some 400 by the habits that it has, to 700 with one more that fills the Watch, to 830 with two that see to it together, and to 920 at best. */
const STOOL = [800, 900] as const;
/** How long it is dark and how long it is light, of a thousand. Whoever strikes a match a while after each time that it goes out has about half of each, and no light in the morning: that takes one long dark, and a count of how many there have been. */
const [DARK, LIGHT] = [300, 550];
/** With so many matches it cannot go out every few minutes either. */
const STARS = 16;
/** The Watch and the candle together: how long it is dark with nobody there, and light with somebody there. Whoever sees only to the one has the other by luck, for some 100 of a thousand. */
const [ASLEEP, AWAKE] = [200, 400];
const candle = (v: 'lit' | 'out') => ({ p: 'ember', key: 'lit', op: 'is', v }) as const;
const at = (key: string, op: 'atLeast' | 'under', v: number) => ({ p: 'hamlet', key, op, v }) as const;
const puts = (habits: readonly { on: boolean; dos: readonly { p: string; key: string }[] }[]) => habits.filter((h) => h.on && h.dos.some((d) => d.p === 'hamlet' && d.key === 'put')).length;

/** Nights that the village asks for. */
export const tasks: Readonly<Record<string, TaskSpec<Hamlet>>> = {
  /** One habit that fills the Watch when it is empty fills it twice over, and one that empties it empties it altogether. Everybody else’s habits send people there as well. */
  stool: {
    asks: (s, done, ctx) => (s.open.includes('watch') && puts(ctx.habits) >= 2 && done < STOOL.length ? { n: STOOL[done]! } : undefined),
    called: ({ n }) => (Number(n) > STOOL[0] ? 'a night with one of them at the Watch, and hardly ever two' : 'a night with one of them at the Watch'),
    say: ({ n }) => (Number(n) > STOOL[0]
      ? 'The one with the stool has been back. It was a good night. There were hours in it, though, and they have them written down. They would like it again without those.'
      : 'There is one stool at the Watch. When nobody sits on it, everybody lies awake and listens. When there are two, one of them stands, and they talk, and everybody lies awake and listens to that. They would like a night with one.'),
    needs: ({ n }) => [{ say: `one of them at the Watch, and no more, for ${Math.round(Number(n) / 10)} of a hundred hours at least`, of: 'time', so: [at('at-watch', 'atLeast', 1), at('at-watch', 'under', 2)], least: Number(n) }],
    well: () => 'There was somebody on the stool at the Watch, and nobody beside it. The village has slept so well that two of them were late for their own funeral.',
    amiss: [(_, came) => `The stool was right for ${Math.round(came / 10)} of a hundred hours. In the others there was nobody on it, or somebody on somebody. They have discussed it, at the Watch, all of them.`],
    stays: () => ({ p: 'hamlet', say: 'There is a notch in the stool at the Watch, for the night on which nobody sat beside it. It is the only thing there that has ever been watched.' }),
  },
  /** Nobody has a habit that leaves it dark, and one that waits a little is at it all night. */
  stars: {
    asks: (_, done, ctx) => (['chalk', 'egg'].every((x) => ctx.world<readonly string[]>('left', []).includes(x)) && done < 2 ? { n: done } : undefined),
    called: ({ n }) => (n ? 'a night with stars in it, and hardly any matches' : 'a night with stars in it'),
    say: ({ n }) => (n
      ? 'They have seen the stars, and cannot agree on how many there were. Half of them were looking at the matches. They would like the same sky again, and nobody striking anything at it every few minutes.'
      : 'Somebody has told them about the stars. There are said to be a good many, and they come out when it is dark, and here it never is, thanks to you. They would like some dark to look at them in. They would also like to read, and to find the door in the morning.'),
    needs: ({ n }) => [
      { say: `dark for ${DARK / 10} of a hundred hours at least`, of: 'time', so: [candle('out')], least: DARK },
      { say: `light for ${LIGHT / 10} of a hundred hours at least`, of: 'time', so: [candle('lit')], least: LIGHT },
      { say: 'a light when you are back', of: 'morning', so: candle('lit') },
      ...(n ? [{ say: `matches, ${STARS} at most`, of: 'deed' as const, name: 'ember.light', most: STARS }] : []),
    ],
    well: ({ n }) => (n
      ? 'It was dark once, and for long enough, and nobody struck anything. They have counted the stars together and out loud, and have come to one more than there are. It was you, at the window, with a match in your hand and no idea what to do with it.'
      : 'They have seen the stars. Somebody was disappointed that they do nothing, and has stayed up until the end in case they did. Then it was light again, and everybody has read half a page and gone to sleep over it.'),
    amiss: [
      (_, came) => came < 5 ? 'It was never dark. They have stood at the window all night, and have seen a candle in it, and themselves.' : `It was dark for ${Math.round(came / 10)} of a hundred hours. Each time that somebody had found the Bear, or the Goose, or whatever it was, one of your habits was so kind as to put the light on.`,
      (_, came) => `They have had their stars. They have had them for so long that somebody has begun to give them names, and has run out of relatives. It was light for ${Math.round(came / 10)} of a hundred hours, and nobody has got to the end of a page.`,
      () => 'There were stars, and there was light to read by, and in the morning it was dark. Somebody has gone out by the window. They say that the door is not where it was.',
      (_, came) => `The stars were there, and in between somebody struck a match, ${came} times. They have the names of eleven stars now, and nine of those were you.`,
    ],
    stays: (times) => ({ p: 'ember', say: `When the candle goes out there are stars in the window. ${times > 1 ? 'They have been counted twice now, and there is one that comes and goes. It has your habits.' : 'They were there before, it is said, but nobody had ever left it dark for long enough.'}` }),
  },
  /** It takes the stars, and somebody who goes home and comes back by them: whatever is still putting people at the Watch does so in the dark as well. */
  shift: {
    asks: (s, done, ctx) => ((ctx.world<Readonly<Record<string, number>>>('had', {})['hamlet.stars'] ?? 0) > 0 && s.open.includes('watch') && done < 1 ? { n: 0 } : undefined),
    called: () => 'a night on which the Watch goes home when it is dark',
    say: () => 'It is about the stars. The one at the Watch has seen them every time, and says that they are nothing much, and has a cold. They would like to go home when it gets dark, as there is nothing to be seen from there then. But when it is light somebody has to be there, or who would see that it is light?',
    needs: () => [
      { say: `dark, and nobody at the Watch, for ${ASLEEP / 10} of a hundred hours at least`, of: 'time', so: [candle('out'), at('at-watch', 'under', 1)], least: ASLEEP },
      { say: `light, and somebody there, for ${AWAKE / 10} of a hundred hours at least`, of: 'time', so: [candle('lit'), at('at-watch', 'atLeast', 1)], least: AWAKE },
      { say: 'a light when you are back', of: 'morning', so: candle('lit') },
    ],
    well: () => 'When it got dark the Watch went home, and when it got light it came back. Somebody has asked what it has been watching for all these years, if it can go home when it gets dark. The question has been put on the list.',
    amiss: [
      (_, came) => `It was dark with nobody at the Watch for ${Math.round(came / 10)} of a hundred hours. In all the others it was light, or somebody sat there and watched the dark. They cannot say any more which of the two it was.`,
      (_, came) => `The Watch has gone home, and it was so nice there that hardly anybody came back. It was light with somebody there for ${Math.round(came / 10)} of a hundred hours. In the others it may have been light. Nobody has seen it.`,
      () => 'They went home in the dark, and came back in the light, and in the morning it was dark again. The Watch has gone home. It would like to know whether that is what you had meant.',
    ],
    stays: () => ({ p: 'hamlet', say: 'On a nail at the Watch hangs a card: “Back when it is light”. Somebody has written below it: “When what is?”' }),
  },
};
