import { spawnSync, type SpawnSyncReturns } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';

/** Milliseconds that thirty days away may take in a later life. It is as strict as half a second was while the test runner's own share was measured with it. */
const LIMIT = 425;
// The first is the dearest of all pairs, and together the four have every rule in them.
const PAIRS = [['foretold', 'nudge'], ['echo', 'nudge'], ['children', 'foretold'], ['turns', 'thanks']] as const;

/** All of them are lived once, one after the other in one process, for whichever test comes first. */
let ran: SpawnSyncReturns<string> | undefined;
function lived() {
  if (!ran) {
    ran = spawnSync(process.execPath, [fileURLToPath(new URL('./month.ts', import.meta.url)), String(LIMIT), ...PAIRS.map((x) => x.join())], { encoding: 'utf8' });
    console.log(ran.stdout);
  }
  return ran;
}

test.each(PAIRS)('thirty days away catch up quickly in a later life, where the rules are %s and %s', (...rules) => {
  const { status, signal, stdout, stderr, error } = lived();
  const ms = Number(new RegExp(`^${rules.join()} ([\\d.]+)$`, 'm').exec(stdout ?? '')?.[1] ?? NaN);
  expect(status === 0 && ms > 0, `It has said no number, but this: ${error ?? signal ?? ''}\n${stdout}\n${stderr}`).toBe(true);
  expect(ms).toBeLessThan(LIMIT);
});
