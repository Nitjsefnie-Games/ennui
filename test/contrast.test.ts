import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { BLACK, DARK, paper } from '../src/pastimes/hamlet/paper.ts';

/** Small text can be read by whoever sees no better than most: 4.5 to 1, in every light a page can stand in. It is worked out from the colours themselves. */
const ENOUGH = 4.5;

type Rgb = readonly [number, number, number];
const css = (file: string) => readFileSync(new URL(`../src/${file}`, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const shared = css('ui/style.css');

/** The colours by name that hold for a selector: those of its own rule, and below them those of the rules it goes over. */
function inks(file: string, ...selectors: string[]): Record<string, string> {
  return Object.assign({}, ...selectors.map((selector) => {
    const at = file.indexOf(`${selector} {`);
    expect(at, selector).toBeGreaterThanOrEqual(0);
    return Object.fromEntries([...file.slice(at, file.indexOf('}', at)).matchAll(/(--[\w-]+):\s*([^;]+);/g)].map(([, name, value]) => [name, value]));
  }));
}

function rgb(color: string): Rgb {
  const hex = /^#([0-9a-f]{6})$/i.exec(color)?.[1];
  const parts = hex ? [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)) : /^rgb\((\d+) (\d+) (\d+)/.exec(color)?.slice(1).map(Number);
  if (!parts) throw new Error(`No colour: ${color}`);
  return parts as unknown as Rgb;
}
/** So much of one colour over another. */
const over = (top: Rgb, much: number, below: Rgb) => top.map((v, i) => v * much + below[i]! * (1 - much)) as unknown as Rgb;
const light = (color: Rgb) => color.map((v) => v / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i]!, 0);
const contrast = (a: Rgb, b: Rgb) => {
  const [hi, lo] = [light(a), light(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
};
/** How much of a line in the narrator's voice there is, by the style sheet. */
const share = (file: string, selector: string) => Number(new RegExp(`${selector.replace(/[\\[\]().*>+]/g, '\\$&')} \\{[^}]*opacity: ([\\d.]+)`).exec(file)![1]);

test('the measure is the one everybody uses', () => {
  expect(contrast(rgb('#000000'), rgb('#ffffff'))).toBeCloseTo(21);
  expect(contrast(rgb('#777777'), rgb('#ffffff'))).toBeCloseTo(4.48, 2);
});

/** What is written on a page, and everything it can be written on, in one light. */
interface Light {
  names: Record<string, string>;
  grounds: readonly Rgb[];
  /** Colours of their own beside `--paper`, `--dim` and `--light`. */
  more?: readonly string[];
}
const page = (id: string) => `[data-pastime='${id}']`;
const [hamlet, bazaar, tide, skirmish, statute, cipher, understudy, still] = [...['hamlet', 'bazaar', 'tide', 'skirmish', 'statute', 'cipher', 'understudy'].map((id) => css(`pastimes/${id}/view.css`)), css('still/view.css')] as [string, string, string, string, string, string, string, string];
const lit = (l: number) => { const { tones, cover } = paper(l); return tones.map((tone) => over(tone, cover, BLACK)); };
const all = (...colors: string[]) => colors.map(rgb);

const LIGHTS: Record<string, Light> = {
  // The room itself, and the glow around a tall flame where the names are.
  'pastime 1': { names: inks(shared, ':root'), grounds: all('#0b0806', '#2e1a10') },
  // Below the wall, while somebody holds up their hands: what is said, what they felt, and what they know already.
  'pastime 1 with hands up': { names: inks(shared, ':root'), grounds: all('#0b0806'), more: ['#b09c82', '#ecd6b6', '#9c8a72'] },
  'pastime 2 by day': { names: inks(hamlet, page('hamlet')), grounds: [1, 0.775, 0.4, DARK].flatMap(lit) },
  'pastime 2 in the dark': { names: inks(hamlet, page('hamlet'), `${page('hamlet')}.dark`), grounds: [0, 0.07, DARK - 0.001].flatMap(lit) },
  'pastime 3 by day': { names: inks(bazaar, page('bazaar')), grounds: all('#bfe3d3', '#fbe3bd', '#f3c190', '#fffaf0') },
  'pastime 3 in the dark': { names: inks(bazaar, page('bazaar'), `${page('bazaar')}.dark`), grounds: all('#141735', '#2b2d5c', '#3c3358', '#29233f') },
  'pastime 4 by day': { names: inks(tide, page('tide')), grounds: all('#e4e7de') },
  'pastime 4 in the dark': { names: inks(tide, page('tide'), `${page('tide')}.dark`), grounds: all('#0d1a22') },
  // Two sets of threads are drawn over the linen, and lie on each other where they cross.
  'pastime 5': { names: inks(skirmish, page('skirmish')), grounds: [rgb('#e6dcc4'), over(rgb('#5a4628'), 0.14, rgb('#e6dcc4'))], more: ['#2a5322'] },
  'pastime 6': { names: { ...inks(statute, page('statute')), '--paper': '#eef0e4', '--light': '#f6dc72' }, grounds: all('#24332f'), more: ['#f4a3b8', '#a3d0ec', '#b3d99a', '#cfd6cb', '#b8c4bb'] },
  'pastime 7 by the fire': { names: inks(cipher, page('cipher')), grounds: [rgb('#d3c29f'), over(rgb('#785c34'), 0.05, rgb('#d3c29f')), over(rgb('#967c52'), 0.18, rgb('#d3c29f'))] },
  'pastime 7 by the moon': { names: inks(cipher, page('cipher'), `${page('cipher')}.moon`), grounds: [rgb('#a9b8c4'), over(rgb('#967c52'), 0.18, rgb('#a9b8c4'))] },
  'pastime 7 at night': { names: inks(cipher, page('cipher'), `${page('cipher')}.night`), grounds: [rgb('#1d1812'), over(rgb('#3c3224'), 0.7, rgb('#1d1812')), rgb('#3a3124')] },
  // Wallpaper in two stripes, a paler one under whatever is read, and cards of two kinds.
  'pastime 8': { names: inks(understudy, page('understudy')), grounds: [...all('#c6d2bb', '#b9c7ae', '#fffaf0', '#f3f6ef'), over(rgb('#dbe3cf'), 0.93, rgb('#b9c7ae'))], more: ['#1a5234', '#1f4a6b'] },
  'the names of the pages over pastime 8': { names: { '--paper': '#fffaf0', '--dim': '#c9bfd2', '--light': '#ffc46b' }, grounds: all('#2a1c36'), more: ['#e6d3a8'] },
  'the sheets': { names: inks(shared, ':root'), grounds: all('#17100a', '#0f0a06', '#0a0705') },
};

describe.each(Object.entries(LIGHTS))('%s', (_, { names, grounds, more = [] }) => {
  test('names, tabs and small text can be read', () => {
    for (const ink of [names['--paper']!, names['--dim']!, names['--light']!, ...more]) for (const ground of grounds)
      expect(contrast(rgb(ink), ground), `${ink} on rgb(${ground.map(Math.round).join(' ')})`).toBeGreaterThanOrEqual(ENOUGH);
  });
  test('so can what the narrator said before', () => {
    const least = share(shared, '.voice p');
    for (const ground of grounds) expect(contrast(over(rgb(names['--paper']!), least, ground), ground)).toBeGreaterThanOrEqual(ENOUGH);
  });
});

test('so can what stands on something of its own', () => {
  const header = /> header \{[^}]*--dim: (#\w+)/.exec(statute)![1]!;
  for (const [ink, ground] of [[inks(bazaar, page('bazaar'))['--paper']!, '#5fb7ba'], [header, '#3b2a1c'], ['#eef0e4', '#3b2a1c'], ['#1f3a40', '#e4e7de'], ['#3a2c22', '#f2c14e'], ['#2c1b3d', '#ecca92'], ['#fff4da', '#1d5f5e']] as const)
    expect(contrast(rgb(ink), rgb(ground)), `${ink} on ${ground}`).toBeGreaterThanOrEqual(ENOUGH);
});

test('what lies on the table of pastime 3 at night, and what stands over it, is as easy to read as by day', () => {
  const dark = [...bazaar.matchAll(/\.dark \.(cloth|signs)[^{]*\{([^}]*)\}/g)];
  expect(dark.length).toBeGreaterThan(1);
  // A filter would darken the words together with what they stand on.
  for (const [, , rule] of dark) expect(rule).not.toContain('filter');
  const [, a, b] = /\.dark \.cloth \{[^}]*linear-gradient\((#\w+), (#\w+)\) 0 0/.exec(bazaar)!;
  const [, c, d] = /\.dark \.signs \.pencil[^{]*\{[^}]*?(#\w+) 0 9px, (#\w+)/.exec(bazaar)!;
  for (const [ink, ground] of [['#fff4da', a], ['#fff4da', b], ['#2c1b3d', c], ['#2c1b3d', d], ['#2c1b3d', '#f2ab27']] as const) expect(contrast(rgb(ink!), rgb(ground!)), `${ink} on ${ground}`).toBeGreaterThanOrEqual(7);
});

test('the narrator is never paler than that where a page says so itself, nor in the room without a page', () => {
  expect(share(hamlet, `${page('hamlet')} > .voice p`)).toBeGreaterThanOrEqual(share(shared, '.voice p'));
  expect(share(tide, `${page('tide')} > .voice p`)).toBeGreaterThanOrEqual(share(shared, '.voice p'));
  const [, said] = /\.voice \{[^}]*color: (#\w+)/.exec(still)!;
  expect(contrast(rgb(said!), rgb('#1f262b'))).toBeGreaterThanOrEqual(ENOUGH);
});

test('what cannot be had yet is written in one of these colours, and no paler', () => {
  for (const sheet of [shared, ...['ember', 'hamlet', 'bazaar', 'tide', 'skirmish', 'statute', 'cipher', 'understudy'].map((id) => css(`pastimes/${id}/view.css`))])
    for (const [rule] of sheet.matchAll(/[^{}]*:?disabled(?:='true')?\]?[^{}]*\{[^}]*\}/g)) if (!/svg \{/.test(rule)) expect(rule).not.toMatch(/opacity: 0?\.\d/);
});

test('what stands on cards can be read, worn or not', () => {
  const card = /\.card small \{[^}]*color: (#\w+)/.exec(shared)![1]!;
  const lost = /\.card \.lost \{ color: (#\w+)/.exec(shared)![1]!;
  const grounds = ['', '.worn1', '.worn2'].map((x) => new RegExp(`\\.card${x.replace('.', '\\.')} \\{[^}]*background: (#\\w+)`).exec(shared)![1]!);
  for (const ground of grounds) for (const ink of ['#2b1d10', card, lost]) expect(contrast(rgb(ink), rgb(ground)), `${ink} on ${ground}`).toBeGreaterThanOrEqual(ENOUGH);
});
