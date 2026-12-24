import { nightsHad } from '../../core/tasks.ts';
import type { TaleData, TaskSpec } from '../../core/types.ts';
import { POST, type Hamlet } from './rules.ts';

/** Shares of a night, of a thousand. Over two saves a village comes to some 400 by the habits that it has, to 700 with one more that fills the Watch, to 830 with two that see to it together, and to 920 at best. */
const STOOL = 800;
/** The second time there are to be two of them in the snow, of which there is 250, and one at any other time. Whatever did it the first time has nobody there twice, and by what goes by the season as well it is 670 and 150. That night is asked for under a number of its own. */
const [BENCH, WARM, SNOW] = [900, 600, 120];
const benched = (d: TaleData) => Number(d.n) > STOOL;
/** How long it is dark and how long it is light, of a thousand. Whoever strikes a match a while after each time that it goes out has about half of each, and no light in the morning: that takes one long dark, and a count of how many there have been. */
const [DARK, LIGHT] = [300, 550];
/** The second time it is to be dark in the snow and at no other time, and no timer knows when that is. A match for any other season has it dark for 45 while it snows, since nothing puts it out just then, and scissors alone for none: both together for all of it. */
const [LONG, READ] = [150, 600];
/** The Watch and the candle together: how long it is dark with nobody there, and light with somebody there. Whoever sees only to the one has the other by luck, for some 100 of a thousand. */
const [ASLEEP, AWAKE] = [200, 400];
/** How often each of the three things that can be had for something on the post. Twenty things lie there in a night: by a card for each, one after the other, the goat never goes, and by cards that never leave the same twice it is ten of two of them and next to nothing of the third. In turn it is four to six of each. */
const EACH = 3;
/** Of so many people one can always be spared for the post, and there is mostly grain. */
const ENOUGH = 9;
/** Light for whoever is out and dark once all are in, of a thousand. Whoever lets it burn only then has 750 of dark and next to none of light, since hardly anybody is ever out: somebody has to go. */
const [OUT, HOME] = [240, 300];
const often = (n: number) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`);
const candle = (v: 'lit' | 'out') => ({ p: 'ember', key: 'lit', op: 'is', v }) as const;
const snows = (op: 'is' | 'isNot') => ({ p: 'hamlet', key: 'season', op, v: 'winter' }) as const;
const at = (key: string, op: 'atLeast' | 'under', v: number) => ({ p: 'hamlet', key, op, v }) as const;
const puts = (habits: readonly { on: boolean; dos: readonly { p: string; key: string }[] }[]) => habits.filter((h) => h.on && h.dos.some((d) => d.p === 'hamlet' && d.key === 'put')).length;

/** Nights that the village asks for. */
export const tasks: Readonly<Record<string, TaskSpec<Hamlet>>> = {
  /** One habit that fills the Watch when it is empty fills it twice over, and one that empties it empties it altogether. Everybody else’s habits send people there as well. */
  stool: {
    asks: (s, done, ctx) => (s.open.includes('watch') && puts(ctx.habits) >= 2 && done < 2 ? { n: done ? BENCH : STOOL } : undefined),
    called: (d) => (benched(d) ? 'a night with one of them at the Watch, and two in the snow' : 'a night with one of them at the Watch'),
    say: (d) => (benched(d)
      ? 'The one with the stool has been back. It was a good night, but for the winters. In the snow nobody can sit there alone: first the feet go to sleep, then the rest, and there is nobody to say so. So they have found a second stool, and it is only for the snow, which is a quarter of the time. Once that has gone they would like to be one again. They have begun to tell each other things.'
      : 'There is one stool at the Watch. When nobody sits on it, everybody lies awake and listens. When there are two, one of them stands, and they talk, and everybody lies awake and listens to that. They would like a night with one.'),
    needs: (d) => (benched(d) ? [
      { say: `no snow, and one of them at the Watch, for ${WARM / 10} of a hundred hours at least`, of: 'time', so: [snows('isNot'), at('at-watch', 'atLeast', 1), at('at-watch', 'under', 2)], least: WARM },
      { say: `snow, and two of them there or more, for ${SNOW / 10} of a hundred hours at least`, of: 'time', so: [snows('is'), at('at-watch', 'atLeast', 2)], least: SNOW },
    ] : [{ say: `one of them at the Watch, and no more, for ${STOOL / 10} of a hundred hours at least`, of: 'time', so: [at('at-watch', 'atLeast', 1), at('at-watch', 'under', 2)], least: STOOL }]),
    well: (d) => (benched(d)
      ? 'In the snow there were two of them, back to back, and when it had gone there was one. The other has taken the second stool home, and has sat on it there until autumn, watching the wall.'
      : 'There was somebody on the stool at the Watch, and nobody beside it. The village has slept so well that two of them were late for their own funeral.'),
    amiss: [
      (d, came) => (benched(d) ? `Without snow the stool was right for ${Math.round(came / 10)} of a hundred hours. In the others there was nobody, or there were two of them and it was spring, and everybody else has heard all of it.` : `The stool was right for ${Math.round(came / 10)} of a hundred hours. In the others there was nobody on it, or somebody on somebody. They have discussed it, at the Watch, all of them.`),
      (_, came) => `${came < 5 ? 'Whoever sat there in the snow sat there alone, each winter' : `For ${Math.round(came / 10)} of a hundred hours there were two of them there in the snow. In the rest of it one sat there alone`}. In spring they have been carried down as they were, and put on a chair.`,
    ],
    stays: (times) => ({ p: 'hamlet', say: times > 1 ? 'There are two stools at the Watch by now. In summer one of them stands upside down on the other, so that nobody gets ideas.' : 'There is a notch in the stool at the Watch, for the night on which nobody sat beside it. It is the only thing there that has ever been watched.' }),
  },
  /** What is had for something goes by what was left there the last time, and there is a word for that. The goat is not always there, and grain not either. */
  rounds: {
    asks: (s, done, ctx) => (nightsHad(ctx) >= 1 && s.way >= POST && s.left >= 4 && s.people.length >= ENOUGH && s.people.some((p) => p.trait === 'goat') && done < 1 ? { n: EACH } : undefined),
    called: () => 'a night on which the post has had some of everything',
    say: () => 'It is about the post, and about whoever is on the other side of it. Things have come from over there for years, and from here there has gone back whatever stood nearest. That is not how one treats neighbours. For one night they would like it to go round: grain, and somebody comes for it. Wood, and it comes back as good earth. And the goat, which would also like to have been asked.',
    needs: () => [
      { say: 'people who come for grain, three at least', of: 'tale', name: 'hamlet.leave-grain', least: EACH },
      { say: 'heaps of good earth for wood, three at least', of: 'tale', name: 'hamlet.leave-wood', least: EACH },
      { say: 'nights that the goat is away and comes back, three at least', of: 'tale', name: 'hamlet.leave-goat', least: EACH },
    ],
    well: () => 'Some have come, and there was good earth, and the goat has been away so often that it has luggage. Over there somebody has swept before the post. One could hear it from here, very faintly, and then somebody here has swept as well.',
    amiss: [
      (_, n) => `${n === 0 ? 'Nobody has come over for any grain.' : `Somebody has come over for the grain ${often(n)}.`} The other times there was none, or there was some for the second time running, and that one takes along over there without a word, as one takes a thing that somebody has forgotten.`,
      (_, n) => `${n === 0 ? 'There was no good earth.' : `There was good earth ${often(n)}.`} The rest of the wood stands about over there, or here. Nobody says thank you for the same thing twice running.`,
      (_, n) => (n === 0 ? 'Nobody has asked the goat. It has stood at the post all night, with its hat on, and each time something else had gone in its place.' : `The goat has been over there ${often(n)}. They have kept a bed for it all night, and there was a card on the pillow.`),
    ],
    stays: () => ({ p: 'hamlet', say: 'On the post at the Edge hangs a list in two hands, of who has had what from whom. Both sides have put down the goat under what they gave away.' }),
  },
  /** Nobody has a habit that leaves it dark, and one that waits a little is at it all night. */
  stars: {
    asks: (_, done, ctx) => (['chalk', 'egg'].every((x) => ctx.world<readonly string[]>('left', []).includes(x)) && done < 2 ? { n: done } : undefined),
    called: ({ n }) => (n ? 'a night with stars in it whenever there is snow' : 'a night with stars in it'),
    say: ({ n }) => (n
      ? 'They have seen the stars, and cannot agree on how many there were, since it was spring, and they had to be up. In winter nobody has to be up. They would like it to be dark whenever there is snow, which is a quarter of the time, and light in between, to do in all the other things what one does by light.'
      : 'Somebody has told them about the stars. There are said to be a good many, and they come out when it is dark, and here it never is, thanks to you. They would like some dark to look at them in. They would also like to read, and to find the door in the morning.'),
    needs: ({ n }) => [
      // There may be snow as well when somebody is back, so nothing is said of the morning.
      ...(n ? [
        { say: `snow, and dark, for ${LONG / 10} of a hundred hours at least`, of: 'time' as const, so: [snows('is'), candle('out')], least: LONG },
        { say: `no snow, and light, for ${READ / 10} of a hundred hours at least`, of: 'time' as const, so: [snows('isNot'), candle('lit')], least: READ },
      ] : [
        { say: `dark for ${DARK / 10} of a hundred hours at least`, of: 'time' as const, so: [candle('out')], least: DARK },
        { say: `light for ${LIGHT / 10} of a hundred hours at least`, of: 'time' as const, so: [candle('lit')], least: LIGHT },
        { say: 'a light when you are back', of: 'morning' as const, so: candle('lit') },
      ]),
    ],
    well: ({ n }) => (n
      ? 'Each winter it was dark, and they lay on their backs in the snow and counted. Each spring somebody struck a match, and they got up, and there were the shapes of all of them. They have come to one star more than there are. It was you, at the window.'
      : 'They have seen the stars. Somebody was disappointed that they do nothing, and has stayed up until the end in case they did. Then it was light again, and everybody has read half a page and gone to sleep over it.'),
    amiss: [
      ({ n }, came) => (n ? `There was snow and it was dark for ${Math.round(came / 10)} of a hundred hours. In the rest of the snow there was a light in the window, and they have all put on their boots and come in, to ask what the matter was.`
        : came < 5 ? 'It was never dark. They have stood at the window all night, and have seen a candle in it, and themselves.' : `It was dark for ${Math.round(came / 10)} of a hundred hours. Each time that somebody had found the Bear, or the Goose, or whatever it was, one of your habits was so kind as to put the light on.`),
      ({ n }, came) => (n ? `They have had their stars in the snow, and then they have had them in the hay as well. It was light without snow for ${Math.round(came / 10)} of a hundred hours, and nobody has got to the end of a row.`
        : `They have had their stars. They have had them for so long that somebody has begun to give them names, and has run out of relatives. It was light for ${Math.round(came / 10)} of a hundred hours, and nobody has got to the end of a page.`),
      () => 'There were stars, and there was light to read by, and in the morning it was dark. Somebody has gone out by the window. They say that the door is not where it was.',
    ],
    stays: (times) => ({ p: 'ember', say: `When the candle goes out there are stars in the window. ${times > 1 ? 'They have been counted twice now, once lying down, and there is one that comes and goes. It has your habits.' : 'They were there before, it is said, but nobody had ever left it dark for long enough.'}` }),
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
  /** It takes somebody who goes: for as long as all of them are in there is nobody whom a light would be for. They are out for four days, and nothing says that they are back. */
  lamp: {
    asks: (s, done, ctx) => (nightsHad(ctx) >= 5 && s.way >= POST && s.people.length >= ENOUGH && done < 1 ? { n: 0 } : undefined),
    called: () => 'a night with a light for whoever is still out',
    say: () => 'Somebody has come home from the Edge, and has said that one sees your candle from out there, all the way, very small, and that one goes by it. After that they have not said anything for a while. They would like it to burn whenever one of them is out. And when nobody is, they would like it to be dark. Then they would know that all of them are in, and nobody would have to get up and count.',
    needs: () => [
      { say: `somebody at the Edge, and a light, for ${OUT / 10} of a hundred hours at least`, of: 'time', so: [at('at-edge', 'atLeast', 1), candle('lit')], least: OUT },
      { say: `nobody at the Edge, and dark, for ${HOME / 10} of a hundred hours at least`, of: 'time', so: [at('at-edge', 'under', 1), candle('out')], least: HOME },
    ],
    well: () => 'Whenever one of them was out there was a light. When the last of them was in it went out, and somebody said good night, down the whole street. Nobody had ever said that here before. They had never known when.',
    amiss: [
      (_, n) => (n < 10 ? 'There was nobody out there with a light to go by. They were all in, or they were out and it was dark. A light for nobody is only a candle.' : `There was somebody out there and a light for ${Math.round(n / 10)} of a hundred hours. In the others whoever was out has come home by ear, or nobody had gone.`),
      (_, n) => `They were all in, and it was dark, for ${Math.round(n / 10)} of a hundred hours. In the others it went on burning for somebody who had long had their boots off, and each time somebody has got up again to see who was missing.`,
    ],
    stays: () => ({ p: 'hamlet', say: 'Beside the last door before the Edge there is a row of nails, one for each of them. Whoever comes home hangs up their hat, and whoever hangs up the last one knocks on the wall, for you.' }),
  },
};
