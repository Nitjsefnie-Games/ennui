import type { Game } from '../src/core/game.ts';
import { habitCost } from '../src/core/habits.ts';
import type { Life, Tick } from '../src/core/types.ts';

/** Answers what a deed is for, turns whatever has become dull into a habit, and follows cracks. */
export function playsWell(game: Game, start: Life, until: Tick, done: (l: Life) => boolean = () => false): Life {
  let life = start;
  while (life.now < until && !done(life)) {
    life = game.step(life, { do: 'pass', to: life.now + 2, here: true });
    for (const { p, key, args } of game.offers(life)) {
      const spec = game.pastimes.get(p)!.deeds[key]!;
      const news = life.heard.some((h) => h.key === `${p}.${spec.answers}` && life.now - h.at < 2);
      const minded = life.habits.some((h) => h.dos.some((d) => d.p === p && d.key === key));
      const curious = key === 'look' && life.habits.length >= 3;
      if ((news && !minded) || curious) life = game.step(life, { do: 'deed', p, key, args });
      if (habitCost(life, `${p}.${key}`) <= life.ennui) life = game.step(life, { do: 'form', p, key });
    }
  }
  return life;
}
