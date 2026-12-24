import { expect, test } from 'vitest';
import { createGame } from '../src/core/game.ts';
import type { Life, Pastime, Room } from '../src/core/types.ts';

/** A room hears that somebody goes and that they are back, each once, and may see to its habits meanwhile. */

const pond: Pastime<{ n: number }> = {
  id: 'pond', no: 1, name: 'Pond', v: 1, begin: () => ({ n: 0 }), beat: () => 60,
  signals: {}, senses: {}, tales: {}, deeds: { throw: { say: 'throw a stone', can: () => true, act: (s) => (s.n += 1, true) } },
};
interface Porch { heard: string[]; stories: number[]; guest: number }
const porch: Room<Porch> = {
  id: 'porch', no: -90, name: 'Porch', v: 1, rule: '', always: true, found: () => true,
  begin: () => ({ heard: [], stories: [], guest: 0 }), beat: () => 60, signals: {}, senses: {}, tales: {}, deeds: {},
  leaves(s, ctx) {
    s.heard.push(`leaves ${ctx.now}`);
    s.stories.push(ctx.mind!.life.story.from);
    s.guest = ctx.mind!.write({ name: 'guest', when: { p: 'pond', key: 'frog' }, ifs: [], dos: [{ p: 'pond', key: 'throw', args: {} }] }).id;
  },
  returns(s, ctx) {
    s.heard.push(`returns ${ctx.now}`);
    s.stories.push(ctx.mind!.life.story.from);
    ctx.mind!.forget(s.guest);
  },
};
const game = createGame([pond as unknown as Pastime], [], [porch as unknown as Room]);
const of = (life: Life) => life.pastimes.porch!.s as Porch;
const home = game.step(game.begin(1), { do: 'pass', to: 100, here: true, at: 'pond' });

test('a room hears that somebody goes before the story without them begins, and that they are back once it is over', () => {
  expect(of(home).heard).toEqual([]);
  const gone = game.step(home, { do: 'leave' });
  expect(of(gone).heard).toEqual(['leaves 100']);
  const back = game.step(game.step(gone, { do: 'pass', to: 5000 }), { do: 'return' });
  expect(of(back)).toMatchObject({ heard: ['leaves 100', 'returns 5000'], stories: [0, 5000] });
});

test('what it has written for that time is there for as long as nobody is, and the life before is left as it was', () => {
  const gone = game.step(home, { do: 'leave' });
  expect(gone.habits.map((x) => x.name)).toEqual(['guest']);
  const back = game.step(game.step(gone, { do: 'pass', to: 5000 }), { do: 'return' });
  expect(back.habits).toEqual([]);
  expect([home.habits, of(home).heard]).toEqual([[], []]);
});
