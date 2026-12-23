import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { createGame } from '../src/core/game.ts';
import { read } from '../src/core/save.ts';
import type { Life } from '../src/core/types.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { twists } from '../src/twists/index.ts';
import type { Past } from '../src/twists/past.ts';
import { took } from './speed.ts';

/**
 * What a month away costs in a later life. By itself in a process, as a player has it: after sixty other lives, some of them of games made up for
 * a test, the same month takes a quarter longer, and says more about those than about itself.
 */

const game = createGame(pastimes, twists);
const old = read(readFileSync(new URL('./saves/v4-finished.json', import.meta.url), 'utf8'), game.pastimes).life;
const kept = ['Strike a match', 'Cup a hand round it', 'Feed it tallow'].map((n) => game.keepable(old).find((k) => k.kind === 'habit' && k.say === n)!);
/** The next life with these rules, whatever the seed would have dealt. */
function under(rules: readonly string[]): Life {
  for (let seed = old.seed; seed < old.seed + 1000; seed++) {
    const life = game.step({ ...old, seed }, { do: 'end', keep: kept });
    if (rules.every((r) => life.twists.includes(r))) return life;
  }
  throw new Error(`No seed deals a life under ${rules.join(' and ')}.`);
}

// The first is the dearest of all pairs, and together the four have every rule in them.
test.each([['foretold', 'nudge'], ['echo', 'nudge'], ['children', 'foretold'], ['turns', 'thanks']])('thirty days away catch up quickly in a later life, where the rules are %s and %s', (...rules) => {
  let life = under(rules);
  // Everything is open and nothing is left out: whoever goes on at once has the least to show for it.
  for (const next of life.deal.slice(1)) {
    for (const to = life.now + 30; life.now < to;) life = game.step(life, { do: 'pass', to: life.now + 5, here: true });
    const last = life.deal.findLast((id) => life.pastimes[id])!;
    life = { ...life, pastimes: { ...life.pastimes, past: { ...life.pastimes.past!, s: { ...(life.pastimes.past!.s as Past), told: last } } } };
    life = game.step(life, { do: 'deed', p: 'past', key: 'go' });
    expect(Object.keys(life.pastimes), `${last} was not left for ${next}`).toContain(next);
  }
  const written = { name: 'x', when: { p: 'foretold', key: 'ill' }, ifs: [], dos: [{ p: 'ember', key: 'shield', args: {} }] };
  if (rules.includes('foretold')) life = game.step({ ...life, ennui: 100, wonder: 1000, firsts: { ...life.firsts, 'signal:foretold.ill': 0 } }, { do: 'write', habit: written });
  expect(life.habits.length).toBeGreaterThan(2);
  expect(took(`thirty days under ${rules.join(' and ')}`, () => game.step(life, { do: 'pass', to: life.now + 30 * 86_400 }))).toBeLessThan(500);
}, 30_000);
